#!/usr/bin/env python3
"""Full, read-only inventory of an existing WordPress site, before it moves to Markstage.

Sources
  1. The public sitemaps of the live site (what Google is told about).
  2. WordPress GraphQL (the WPGraphQL plugin), if it is open: every published item of every content type with its
     SEO fields, plus menus, categories, tags, authors, redirects (Rank Math) and the media library.
  3. A crawl of every URL from 1 and 2 on the live site: status, redirects, title, description, canonical, robots,
     H1, headings, JSON-LD types, links, images, word count.

Writes into --out:
  inventory.json        everything, machine readable
  urls.csv              one row per URL: in sitemap? in WordPress? live status and SEO
  wp-content.csv        one row per WordPress item
  redirects.csv, menus.json, taxonomies.csv, media.csv
  INVENTORY.md          a plain summary

Python standard library only. Examples:
  python3 -I build_inventory.py --site https://www.example.com --graphql https://cms.example.com/graphql
  python3 -I build_inventory.py --site https://www.example.com --no-graphql          (sitemaps and crawl only)

ADAPT:
  --seo rankmath (default) reads Rank Math's GraphQL fields; use --seo none for another SEO plugin, or edit
  SEO_PRESETS below (Yoast, for example, names its fields differently).
  Drafts and private items are not visible to GraphQL without a login: count them in the WordPress admin and
  add them to INVENTORY.md by hand (step 02 of the guide).

Origin: the script used on a real ~150-page move, made general. The general version has been run against a
small fake site in its own test (test_build_inventory.py), not yet against a second real site.
"""
import argparse, csv, html, json, re, sys, time, urllib.error, urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlparse

UA = "Mozilla/5.0 (compatible; site-inventory/1.0)"

SEO_PRESETS = {
    "rankmath": "... on NodeWithRankMathSeo { seo { title description canonicalUrl robots focusKeywords breadcrumbTitle } }",
    "none": "",
}

# Fields asked of every content item. Interface fragments keep the query valid for any content type: a type that
# has no author simply returns none.
CONTENT_FIELDS = """
  __typename databaseId uri status date modified link contentTypeName
  ... on NodeWithTitle { title }
  ... on NodeWithAuthor { author { node { name slug } } }
  ... on NodeWithFeaturedImage { featuredImage { node { sourceUrl } } }
  ... on NodeWithTemplate { template { templateName } }
  ... on HierarchicalContentNode { parentDatabaseId }
  ... on Post { categories(first: 50) { nodes { name slug } } tags(first: 50) { nodes { name slug } } }
"""

CFG = {}


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a, **k):
        return None


def http(url, data=None, follow=True, timeout=60):
    """Returns (status, final_url, headers, body, redirect_chain)."""
    chain = []
    for _ in range(10):
        req = urllib.request.Request(url, data=data, headers={"User-Agent": UA,
                                     **({"Content-Type": "application/json"} if data else {})})
        opener = urllib.request.build_opener(NoRedirect)
        try:
            with opener.open(req, timeout=timeout) as r:
                return r.status, url, dict(r.headers), r.read().decode("utf-8", "replace"), chain
        except urllib.error.HTTPError as e:
            if e.code in (301, 302, 303, 307, 308) and follow:
                nxt = urljoin(url, e.headers.get("Location", ""))
                chain.append({"from": url, "status": e.code, "to": nxt})
                url, data = nxt, None
                continue
            return e.code, url, dict(e.headers or {}), (e.read() or b"").decode("utf-8", "replace"), chain
        except Exception as e:  # network error
            return 0, url, {}, f"ERROR {e}", chain
    return 0, url, {}, "ERROR too many redirects", chain


def gql(query, variables=None, required=True):
    """Runs a GraphQL query. A required query that errors stops the run (a silent empty answer would hide content)."""
    st, body = 0, ""
    for attempt in range(3):
        st, _, _, body, _ = http(CFG["graphql"], json.dumps({"query": query, "variables": variables or {}}).encode())
        try:
            d = json.loads(body)
        except Exception:
            time.sleep(2 * (attempt + 1))
            continue
        if d.get("errors"):
            msg = json.dumps(d["errors"])[:600]
            if required:
                raise RuntimeError(f"GraphQL error (remove or fix the field it names, then re-run): {msg}")
            print("  GraphQL errors (skipped):", msg, file=sys.stderr)
        return d.get("data") or {}
    raise RuntimeError(f"GraphQL failed: HTTP {st} {body[:200]}")


def paged(field, fields, args="", required=True):
    out, after = [], None
    while True:
        q = f"query($a:String){{ {field}(first:100, after:$a {args}){{ pageInfo{{hasNextPage endCursor}} nodes{{ {fields} }} }} }}"
        d = gql(q, {"a": after}, required).get(field) or {}
        out += d.get("nodes") or []
        pi = d.get("pageInfo") or {}
        if not pi.get("hasNextPage"):
            return out
        after = pi["endCursor"]


# ---------- 1. sitemaps ----------
def sitemaps():
    rows = []
    _, _, _, idx, _ = http(f"{CFG['site']}/sitemap.xml")
    if "<sitemapindex" not in idx:
        found = [(f"{CFG['site']}/sitemap.xml", idx)]  # a single sitemap, no index
    else:
        found = [(sm, http(sm)[3]) for sm in re.findall(r"<loc>([^<]+)</loc>", idx)]
    for sm, body in found:
        group = re.sub(r"^.*/|\.xml$|^sitemap[-_]?", "", sm) or "sitemap"
        for block in re.findall(r"<url>(.*?)</url>", body, re.S):
            loc = re.search(r"<loc>([^<]+)</loc>", block)
            lm = re.search(r"<lastmod>([^<]+)</lastmod>", block)
            if loc:
                rows.append({"url": html.unescape(loc.group(1).strip()), "sitemap": group,
                             "lastmod": lm.group(1) if lm else ""})
    return rows


# ---------- 2. WordPress ----------
def wordpress():
    wp = {"content": [], "counts": {}}
    seo = SEO_PRESETS[CFG["seo"]]
    nodes = paged("contentNodes", CONTENT_FIELDS + seo, ", where:{status:PUBLISH}")
    for n in nodes:
        if n.get("contentTypeName") == "attachment":
            continue
        n["type"] = n.get("contentTypeName") or n.get("__typename")
        wp["counts"][n["type"]] = wp["counts"].get(n["type"], 0) + 1
        wp["content"].append(n)
    for t, c in sorted(wp["counts"].items()):
        print(f"  {t}: {c}")
    wp["categories"] = paged("categories", "databaseId name slug uri count")
    wp["tags"] = paged("tags", "databaseId name slug uri count")
    wp["users"] = paged("users", "databaseId name slug uri", required=False)
    wp["menus"] = paged("menus", "databaseId name slug "
                        "menuItems(first:200){nodes{databaseId label url uri path parentDatabaseId order target cssClasses}}",
                        required=False)
    wp["redirects"] = []
    if CFG["seo"] == "rankmath":
        wp["redirects"] = paged("redirections", "databaseId status redirectToUrl type sources{pattern comparison ignore}",
                                required=False)
    wp["media"] = paged("mediaItems", "databaseId sourceUrl mimeType title altText date fileSize "
                        "mediaDetails{width height} parentDatabaseId", required=False)
    wp["settings"] = gql("{ generalSettings{ title description url language timezone } "
                         "readingSettings{ showOnFront pageOnFront pageForPosts } }", required=False)
    return wp


# ---------- 3. crawl ----------
class Page(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.title, self.meta, self.links, self.imgs = "", {}, [], []
        self.canonical, self.h, self.jsonld = "", [], []
        self._in, self._buf, self._skip, self.text = None, [], 0, []

    def handle_starttag(self, tag, a):
        a = dict(a)
        if tag in ("script", "style", "noscript"):
            self._skip += 1
            if tag == "script" and a.get("type") == "application/ld+json":
                self._in, self._buf = "ld", []
        if tag == "title":
            self._in, self._buf = "title", []
        elif tag in ("h1", "h2", "h3"):
            self._in, self._buf = tag, []
        elif tag == "meta":
            k = a.get("name") or a.get("property")
            if k:
                self.meta[k.lower()] = a.get("content", "")
        elif tag == "link" and "canonical" in (a.get("rel") or ""):
            self.canonical = a.get("href", "")
        elif tag == "a" and a.get("href"):
            self.links.append(a["href"])
        elif tag == "img":
            self.imgs.append({"src": a.get("src") or a.get("data-src") or "", "alt": a.get("alt")})

    def handle_endtag(self, tag):
        if tag in ("script", "style", "noscript"):
            self._skip = max(0, self._skip - 1)
            if self._in == "ld" and tag == "script":
                self.jsonld.append("".join(self._buf))
                self._in = None
        if tag == "title" and self._in == "title":
            self.title = "".join(self._buf).strip()
            self._in = None
        elif tag in ("h1", "h2", "h3") and self._in == tag:
            self.h.append((tag, re.sub(r"\s+", " ", "".join(self._buf)).strip()))
            self._in = None

    def handle_data(self, d):
        if self._in:
            self._buf.append(d)
        if not self._skip:
            self.text.append(d)


def ld_types(blobs):
    types = set()

    def walk(x):
        if isinstance(x, dict):
            t = x.get("@type")
            if t:
                types.update(t if isinstance(t, list) else [t])
            for v in x.values():
                walk(v)
        elif isinstance(x, list):
            for v in x:
                walk(v)
    for b in blobs:
        try:
            walk(json.loads(b))
        except Exception:
            types.add("INVALID_JSON")
    return sorted(types)


def is_internal(u):
    return urlparse(u).netloc in CFG["hosts"]


def crawl(url):
    st, final, hdr, body, chain = http(url)
    r = {"url": url, "status": st, "final_url": final, "redirects": chain}
    if st != 200 or "html" not in hdr.get("Content-Type", hdr.get("content-type", "")):
        return r
    p = Page()
    try:
        p.feed(body)
    except Exception as e:
        r["parse_error"] = str(e)
    absl = [urljoin(final, l) for l in p.links]
    internal = sorted({l.split("#")[0] for l in absl if is_internal(l)})
    r.update({
        "title": p.title, "description": p.meta.get("description", ""),
        "robots": p.meta.get("robots", ""), "canonical": p.canonical,
        "og_title": p.meta.get("og:title", ""), "og_image": p.meta.get("og:image", ""),
        "h1": [t for h, t in p.h if h == "h1"], "h2_count": sum(h == "h2" for h, _ in p.h),
        "h3_count": sum(h == "h3" for h, _ in p.h), "headings": p.h,
        "jsonld_types": ld_types(p.jsonld), "word_count": len(re.findall(r"\w+", " ".join(p.text))),
        "internal_links": internal, "internal_link_count": len(internal),
        "external_link_count": len({l for l in absl if l.startswith("http") and not is_internal(l)}),
        "images": len(p.imgs), "images_no_alt": sum(1 for i in p.imgs if not i["alt"]),
        "html_bytes": len(body),
    })
    return r


def norm(u):
    """Any address of the site (live host, WordPress host, bare domain, a path) as one live URL."""
    u = (u or "").strip()
    if u.startswith("/"):
        u = CFG["site"] + u
    p = urlparse(u)
    if p.netloc in CFG["hosts"]:
        u = CFG["site"] + (p.path or "/") + (f"?{p.query}" if p.query else "")
    return u.split("#")[0]


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--site", required=True, help="the live site, e.g. https://www.example.com")
    ap.add_argument("--graphql", help="WordPress GraphQL endpoint, e.g. https://cms.example.com/graphql")
    ap.add_argument("--no-graphql", action="store_true", help="sitemaps and crawl only")
    ap.add_argument("--seo", choices=sorted(SEO_PRESETS), default="rankmath")
    ap.add_argument("--also-host", action="append", default=[], help="another host name of the same site (repeatable)")
    ap.add_argument("--out", default="inventory-output", help="output folder (default: ./inventory-output)")
    ap.add_argument("--workers", type=int, default=6, help="parallel page fetches (be gentle: default 6)")
    a = ap.parse_args()
    site = a.site.rstrip("/")
    host = urlparse(site).netloc
    bare = re.sub(r"^www\.", "", host)
    hosts = {host, bare, f"www.{bare}", *a.also_host}
    if a.graphql:
        hosts.add(urlparse(a.graphql).netloc)
    CFG.update(site=site, graphql=None if a.no_graphql else a.graphql, seo=a.seo, hosts=hosts, out=Path(a.out))
    CFG["out"].mkdir(parents=True, exist_ok=True)

    started = datetime.now(timezone.utc).isoformat(timespec="seconds")
    print("1/3 sitemaps")
    sm = sitemaps()
    print(f"  {len(sm)} URLs")
    wp = {"content": [], "counts": {}, "categories": [], "tags": [], "users": [], "menus": [], "redirects": [],
          "media": [], "settings": {}}
    if CFG["graphql"]:
        print("2/3 WordPress GraphQL")
        wp = wordpress()
    else:
        print("2/3 WordPress GraphQL skipped")

    urls = {}
    for r in sm:
        urls.setdefault(norm(r["url"]), {}).update(in_sitemap=True, sitemap=r["sitemap"], lastmod=r["lastmod"])
    for n in wp["content"]:
        u = norm(n.get("uri") or n.get("link") or "")
        if not u:
            continue
        s = n.get("seo") or {}
        urls.setdefault(u, {}).update(in_wp=True, wp_type=n["type"], wp_id=n["databaseId"], wp_title=n.get("title"),
                                      wp_modified=n.get("modified"), seo_title=s.get("title", ""),
                                      seo_description=s.get("description", ""), seo_robots=",".join(s.get("robots") or []),
                                      seo_canonical=s.get("canonicalUrl", ""), focus_keywords=s.get("focusKeywords", ""))
    for kind, items in (("category", wp["categories"]), ("author", wp["users"])):
        for c in items:
            if c.get("uri") and (kind != "category" or c.get("count")):
                urls.setdefault(norm(c["uri"]), {}).update(in_wp=True, wp_type=kind, wp_id=c["databaseId"], wp_title=c["name"])

    print(f"3/3 crawling {len(urls)} URLs on the live site")
    with ThreadPoolExecutor(a.workers) as ex:
        for u, c in zip(urls, ex.map(crawl, urls)):
            urls[u]["crawl"] = c

    inv = {"generated": started, "site": site, "wordpress": CFG["graphql"], "sitemap": sm, "urls": urls, "wp": wp}
    (CFG["out"] / "inventory.json").write_text(json.dumps(inv, indent=1, ensure_ascii=False))
    write_csvs(inv)
    write_summary(inv)
    print("done ->", CFG["out"])


def write_csvs(inv):
    out = CFG["out"]
    cols = ["url", "in_sitemap", "sitemap", "lastmod", "in_wp", "wp_type", "wp_id", "wp_title", "wp_modified",
            "status", "final_url", "redirect_hops", "title", "description", "canonical", "robots", "h1", "h1_count",
            "h2_count", "h3_count", "jsonld_types", "word_count", "internal_link_count", "external_link_count",
            "images", "images_no_alt", "og_image", "seo_title", "seo_description", "seo_robots", "seo_canonical",
            "focus_keywords"]
    with open(out / "urls.csv", "w", newline="") as f:
        w = csv.DictWriter(f, cols, extrasaction="ignore")
        w.writeheader()
        for u, d in sorted(inv["urls"].items()):
            c = d.get("crawl", {})
            w.writerow({**d, **c, "url": u, "in_sitemap": d.get("in_sitemap", False), "in_wp": d.get("in_wp", False),
                        "redirect_hops": len(c.get("redirects") or []), "h1": " | ".join(c.get("h1") or []),
                        "h1_count": len(c.get("h1") or []), "jsonld_types": " ".join(c.get("jsonld_types") or [])})
    with open(out / "wp-content.csv", "w", newline="") as f:
        w = csv.writer(f)
        w.writerow(["type", "id", "status", "title", "uri", "date", "modified", "author", "categories",
                    "featured_image", "seo_title", "seo_description", "focus_keywords", "seo_robots", "template",
                    "live_status"])
        for n in sorted(inv["wp"]["content"], key=lambda n: (n["type"], n.get("uri") or "")):
            s = n.get("seo") or {}
            w.writerow([n["type"], n["databaseId"], n.get("status"), n.get("title"), n.get("uri"),
                        n.get("date"), n.get("modified"), ((n.get("author") or {}).get("node") or {}).get("name", ""),
                        ", ".join(c["name"] for c in ((n.get("categories") or {}).get("nodes") or [])),
                        ((n.get("featuredImage") or {}).get("node") or {}).get("sourceUrl", ""),
                        s.get("title"), s.get("description"), s.get("focusKeywords"), ",".join(s.get("robots") or []),
                        (n.get("template") or {}).get("templateName", ""),
                        (inv["urls"].get(norm(n.get("uri") or ""), {}).get("crawl") or {}).get("status")])
    with open(out / "redirects.csv", "w", newline="") as f:
        w = csv.writer(f)
        w.writerow(["id", "status", "type", "sources", "to"])
        for r in inv["wp"]["redirects"]:
            w.writerow([r.get("databaseId"), r.get("status"), r.get("type"),
                        " ; ".join(f"{s.get('comparison')}:{s.get('pattern')}" for s in (r.get("sources") or [])),
                        r.get("redirectToUrl")])
    with open(out / "taxonomies.csv", "w", newline="") as f:
        w = csv.writer(f)
        w.writerow(["taxonomy", "id", "name", "slug", "uri", "count"])
        for k in ("categories", "tags"):
            for t in inv["wp"][k]:
                w.writerow([k, t["databaseId"], t["name"], t["slug"], t.get("uri"), t.get("count")])
    with open(out / "media.csv", "w", newline="") as f:
        w = csv.writer(f)
        w.writerow(["id", "mime", "url", "title", "alt", "width", "height", "bytes", "date", "attached_to"])
        for m in inv["wp"]["media"]:
            md = m.get("mediaDetails") or {}
            w.writerow([m["databaseId"], m.get("mimeType"), m.get("sourceUrl"), m.get("title"), m.get("altText"),
                        md.get("width"), md.get("height"), m.get("fileSize"), m.get("date"), m.get("parentDatabaseId")])
    (out / "menus.json").write_text(json.dumps(inv["wp"]["menus"], indent=1, ensure_ascii=False))


def write_summary(inv):
    U = inv["urls"]
    rows = [(u, d, d.get("crawl", {})) for u, d in sorted(U.items())]
    st = {}
    for _, _, c in rows:
        st[c.get("status")] = st.get(c.get("status"), 0) + 1
    in_both = [u for u, d, _ in rows if d.get("in_sitemap") and d.get("in_wp")]
    sm_only = [u for u, d, _ in rows if d.get("in_sitemap") and not d.get("in_wp")]
    wp_only = [u for u, d, _ in rows if d.get("in_wp") and not d.get("in_sitemap")]
    broken = [(u, c.get("status")) for u, _, c in rows if c.get("status") != 200]
    redirected = [(u, c.get("final_url")) for u, _, c in rows if c.get("redirects")]
    noindex = [u for u, _, c in rows if "noindex" in (c.get("robots") or "")]
    no_desc = [u for u, _, c in rows if c.get("status") == 200 and not c.get("description")]
    h1_bad = [(u, len(c.get("h1") or [])) for u, _, c in rows if c.get("status") == 200 and len(c.get("h1") or []) != 1]
    canon_off = [(u, c.get("canonical")) for u, _, c in rows
                 if c.get("status") == 200 and c.get("canonical") and norm(c["canonical"]).rstrip("/") != u.rstrip("/")]
    titles = {}
    for u, _, c in rows:
        if c.get("title"):
            titles.setdefault(c["title"], []).append(u)
    dup_titles = {t: us for t, us in titles.items() if len(us) > 1}
    wp = inv["wp"]
    media_bytes = sum(m.get("fileSize") or 0 for m in wp["media"])
    media_used = sum(1 for m in wp["media"] if m.get("parentDatabaseId"))
    menu_items = sum(len((m.get("menuItems") or {}).get("nodes") or []) for m in wp["menus"])
    by_sm = {}
    for r in inv["sitemap"]:
        by_sm[r["sitemap"]] = by_sm.get(r["sitemap"], 0) + 1
    gs = (wp.get("settings") or {}).get("generalSettings") or {}

    def lst(items, fmt=lambda x: f"- {x}"):
        return "\n".join(fmt(i) for i in items) if items else "- none"

    md = f"""# Inventory of the existing site

Generated {inv['generated']} by `build_inventory.py` (read-only; nothing on the site was changed).

- Live site: {inv['site']}
- WordPress GraphQL: {inv['wordpress'] or 'not used'}
- WordPress title: {gs.get('title', '(unknown)')}

## Totals

| What | Count |
|---|---|
| URLs in the public sitemap | {len(inv['sitemap'])} |
| URLs known to WordPress (published items, categories in use, authors) | {sum(1 for d in U.values() if d.get('in_wp'))} |
| All unique URLs checked on the live site | {len(U)} |
| In both sitemap and WordPress | {len(in_both)} |
| In sitemap only | {len(sm_only)} |
| In WordPress only (not in sitemap) | {len(wp_only)} |
| Live status | {', '.join(f'{k}: {v}' for k, v in sorted(st.items(), key=lambda x: str(x[0])))} |
| Categories / tags / authors | {len(wp['categories'])} / {len(wp['tags'])} / {len(wp['users'])} |
| Menus / menu items | {len(wp['menus'])} / {menu_items} |
| Redirects (from the SEO plugin) | {len(wp['redirects'])} |
| Media library files | {len(wp['media'])} ({media_bytes/1e6:.0f} MB; {media_used} attached) |

## Sitemap groups

| Sitemap | URLs |
|---|---|
{chr(10).join(f'| {k} | {v} |' for k, v in by_sm.items()) or '| none | 0 |'}

## WordPress content (published)

| Type | Items |
|---|---|
{chr(10).join(f'| {k} | {v} |' for k, v in sorted(wp['counts'].items())) or '| none | 0 |'}

## In WordPress but not in the sitemap ({len(wp_only)})

{lst(wp_only, lambda u: f"- {u} ({U[u].get('wp_type')}, live {U[u].get('crawl', {}).get('status')})")}

## In the sitemap but not in WordPress ({len(sm_only)})

{lst(sm_only)}

## Not 200 on the live site ({len(broken)})

{lst(broken, lambda x: f"- {x[0]} -> {x[1]}")}

## Redirected ({len(redirected)})

{lst(redirected, lambda x: f"- {x[0]} -> {x[1]}")}

## SEO checks on live pages

- noindex: {len(noindex)}
- missing meta description: {len(no_desc)}
- not exactly one H1: {len(h1_bad)}
- canonical points elsewhere: {len(canon_off)}
- duplicate titles: {len(dup_titles)}

### Not exactly one H1
{lst(h1_bad, lambda x: f"- {x[0]} ({x[1]} H1)")}

### Canonical points elsewhere
{lst(canon_off, lambda x: f"- {x[0]} -> {x[1]}")}

### Duplicate titles
{lst(dup_titles.items(), lambda x: f"- {x[0]}: " + ", ".join(x[1]))}

### Missing meta description
{lst(no_desc)}

### noindex
{lst(noindex)}

## Still to add by hand

- Drafts, private items and the bin: count them in the WordPress admin (GraphQL shows only published items).
- Content shown on live pages but not stored in WordPress (compare a few pages with their WordPress item).

## Files

- `urls.csv`: every URL with sitemap / WordPress / live status and SEO fields
- `wp-content.csv`: every published WordPress item with its SEO fields
- `redirects.csv`, `taxonomies.csv`, `media.csv`, `menus.json`
- `inventory.json`: all of the above plus headings and internal links per page
"""
    (CFG["out"] / "INVENTORY.md").write_text(md)


if __name__ == "__main__":
    main()
