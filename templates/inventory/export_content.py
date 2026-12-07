#!/usr/bin/env python3
"""Exports every published WordPress item WITH its full content, for the page converters (migration/convert).

The inventory (build_inventory.py) lists what exists; this script saves what the converters read: one JSON file
per content type in --out (default migration/export/), each a list of
  {databaseId, uri, title, modified, contentTypeName, content, seo{...}}
`content` is the block HTML WordPress renders (Gutenberg). pages.mjs splits it into sections.

Run (read-only on the site):
  python3 -I export_content.py --graphql https://cms.example.com/graphql --out site/migration/export

ADAPT:
  --seo rankmath (default) or none, as in build_inventory.py.
  If your pages keep content in custom fields (ACF), add those fields to EXTRA_FIELDS below. Free ACF fields
  appear in GraphQL only with the "WPGraphQL for ACF" plugin.
  The export holds published items only. Export drafts by hand if you want them.

Written for this guide from the export step of a real move; tested against a fake GraphQL server only
(test_build_inventory.py), not yet against a second real site.
"""
import argparse, json, sys, time, urllib.request
from pathlib import Path

SEO_PRESETS = {
    "rankmath": "... on NodeWithRankMathSeo { seo { title description canonicalUrl robots focusKeywords breadcrumbTitle } }",
    "none": "",
}
EXTRA_FIELDS = ""  # ADAPT: e.g. "... on Page { pageFields { heroTitle } }"

FIELDS = """
  databaseId uri status modified contentTypeName
  ... on NodeWithTitle { title }
  ... on NodeWithContentEditor { content }
  ... on NodeWithFeaturedImage { featuredImage { node { sourceUrl altText mediaDetails { width height } } } }
"""


def gql(url, query, variables):
    body = json.dumps({"query": query, "variables": variables}).encode()
    for attempt in range(3):
        req = urllib.request.Request(url, data=body, headers={"Content-Type": "application/json",
                                                              "User-Agent": "content-export/1.0"})
        try:
            with urllib.request.urlopen(req, timeout=120) as r:
                d = json.loads(r.read().decode("utf-8", "replace"))
        except Exception as e:
            print(f"  retry after: {e}", file=sys.stderr)
            time.sleep(2 * (attempt + 1))
            continue
        if d.get("errors"):
            raise RuntimeError(f"GraphQL error (fix the field it names, then re-run): {json.dumps(d['errors'])[:600]}")
        return d.get("data") or {}
    raise RuntimeError("GraphQL failed three times")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--graphql", required=True)
    ap.add_argument("--seo", choices=sorted(SEO_PRESETS), default="rankmath")
    ap.add_argument("--out", default="migration/export")
    a = ap.parse_args()
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    fields = FIELDS + SEO_PRESETS[a.seo] + EXTRA_FIELDS
    q = ("query($a:String){ contentNodes(first:50, after:$a, where:{status:PUBLISH}){ "
         f"pageInfo{{hasNextPage endCursor}} nodes{{ {fields} }} }} }}")
    by_type, after = {}, None
    while True:
        d = gql(a.graphql, q, {"a": after}).get("contentNodes") or {}
        for n in d.get("nodes") or []:
            t = n.get("contentTypeName") or "unknown"
            if t != "attachment":
                by_type.setdefault(t, []).append(n)
        pi = d.get("pageInfo") or {}
        if not pi.get("hasNextPage"):
            break
        after = pi["endCursor"]
    for t, nodes in sorted(by_type.items()):
        nodes.sort(key=lambda n: n.get("uri") or "")
        (out / f"{t}.json").write_text(json.dumps(nodes, indent=1, ensure_ascii=False) + "\n")
        print(f"{t}: {len(nodes)} -> {out / (t + '.json')}")


if __name__ == "__main__":
    main()
