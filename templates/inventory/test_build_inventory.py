#!/usr/bin/env python3
"""Runs build_inventory.py and export_content.py against a small fake site on 127.0.0.1 (no network).

  python3 -I -m unittest discover -s templates/inventory -p 'test_*.py'
"""
import json, subprocess, sys, tempfile, threading, unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

HERE = Path(__file__).resolve().parent

PAGES = {
    "/": "<html><head><title>Home</title><meta name='description' content='Welcome'>"
         "<link rel='canonical' href='{site}/'></head><body><h1>Home</h1><a href='/about/'>About</a>"
         "<img src='/a.png' alt=''></body></html>",
    "/about/": "<html><head><title>About</title></head><body><h1>About</h1><h2>Team</h2></body></html>",
    "/hidden/": "<html><head><title>Thanks</title><meta name='robots' content='noindex'></head><body><h1>Thanks</h1></body></html>",
}

NODES = [
    {"__typename": "Page", "databaseId": 1, "uri": "/", "status": "publish", "contentTypeName": "page", "title": "Home",
     "content": "<div class='sec'><h2>Hi</h2></div>", "seo": {"title": "Home", "description": "Welcome", "robots": ["index"]}},
    {"__typename": "Page", "databaseId": 2, "uri": "/about/", "status": "publish", "contentTypeName": "page", "title": "About",
     "content": "<p>About</p>", "seo": {"title": "About", "description": "", "robots": ["index"]}},
    {"__typename": "Page", "databaseId": 3, "uri": "/hidden/", "status": "publish", "contentTypeName": "page", "title": "Thanks",
     "content": "<p>Thanks</p>", "seo": {"title": "Thanks", "description": "", "robots": ["noindex"]}},
    {"__typename": "MediaItem", "databaseId": 9, "uri": "/a/", "status": "inherit", "contentTypeName": "attachment"},
]


def conn(nodes):
    return {"pageInfo": {"hasNextPage": False, "endCursor": None}, "nodes": nodes}


class Fake(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def send(self, code, body, ctype="text/html"):
        b = body.encode()
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(b)))
        self.end_headers()
        self.wfile.write(b)

    def do_GET(self):
        site = f"http://{self.headers['Host']}"
        if self.path == "/sitemap.xml":
            return self.send(200, f"<sitemapindex><sitemap><loc>{site}/sitemap-page.xml</loc></sitemap></sitemapindex>", "application/xml")
        if self.path == "/sitemap-page.xml":
            return self.send(200, f"<urlset><url><loc>{site}/</loc><lastmod>2026-01-01</lastmod></url>"
                                  f"<url><loc>{site}/about/</loc></url></urlset>", "application/xml")
        if self.path in PAGES:
            return self.send(200, PAGES[self.path].replace("{site}", site))
        return self.send(404, "not found")

    def do_POST(self):
        q = json.loads(self.rfile.read(int(self.headers["Content-Length"])))["query"]
        if "contentNodes" in q:
            d = {"contentNodes": conn(NODES)}
        elif "categories" in q:
            d = {"categories": conn([])}
        elif "tags" in q:
            d = {"tags": conn([])}
        elif "users" in q:
            d = {"users": conn([])}
        elif "menus" in q:
            d = {"menus": conn([{"databaseId": 5, "name": "Main", "slug": "main", "menuItems": {"nodes": [{"label": "About"}]}}])}
        elif "redirections" in q:
            d = {"redirections": conn([{"databaseId": 7, "status": "active", "redirectToUrl": "/about/", "type": 301,
                                        "sources": [{"pattern": "old-about", "comparison": "exact"}]}])}
        elif "mediaItems" in q:
            d = {"mediaItems": conn([{"databaseId": 9, "sourceUrl": "/a.png", "fileSize": 1000, "parentDatabaseId": 1}])}
        else:
            d = {"generalSettings": {"title": "Fake site"}, "readingSettings": {}}
        self.send(200, json.dumps({"data": d}), "application/json")


class InventoryTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.srv = ThreadingHTTPServer(("127.0.0.1", 0), Fake)
        threading.Thread(target=cls.srv.serve_forever, daemon=True).start()
        cls.site = f"http://127.0.0.1:{cls.srv.server_address[1]}"

    @classmethod
    def tearDownClass(cls):
        cls.srv.shutdown()
        cls.srv.server_close()

    def run_script(self, *args):
        r = subprocess.run([sys.executable, "-I", *args], capture_output=True, text=True, timeout=120)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        return r.stdout

    def test_inventory(self):
        with tempfile.TemporaryDirectory() as out:
            self.run_script(str(HERE / "build_inventory.py"), "--site", self.site, "--graphql", f"{self.site}/graphql",
                            "--out", out, "--workers", "2")
            inv = json.loads((Path(out) / "inventory.json").read_text())
            self.assertEqual(len(inv["sitemap"]), 2)
            self.assertEqual(len(inv["urls"]), 3)  # the hidden page comes from WordPress only
            self.assertEqual(inv["wp"]["counts"], {"page": 3})  # attachments are left out
            md = (Path(out) / "INVENTORY.md").read_text()
            self.assertIn("| In WordPress only (not in sitemap) | 1 |", md)
            self.assertIn("| Redirects (from the SEO plugin) | 1 |", md)
            self.assertIn("- noindex: 1", md)
            for f in ("urls.csv", "wp-content.csv", "redirects.csv", "media.csv", "taxonomies.csv", "menus.json"):
                self.assertTrue((Path(out) / f).exists(), f)

    def test_inventory_without_graphql(self):
        with tempfile.TemporaryDirectory() as out:
            self.run_script(str(HERE / "build_inventory.py"), "--site", self.site, "--no-graphql", "--out", out)
            inv = json.loads((Path(out) / "inventory.json").read_text())
            self.assertEqual(len(inv["urls"]), 2)
            self.assertTrue(all(u["crawl"]["status"] == 200 for u in inv["urls"].values()))

    def test_export(self):
        with tempfile.TemporaryDirectory() as out:
            self.run_script(str(HERE / "export_content.py"), "--graphql", f"{self.site}/graphql", "--out", out)
            pages = json.loads((Path(out) / "page.json").read_text())
            self.assertEqual([p["uri"] for p in pages], ["/", "/about/", "/hidden/"])
            self.assertFalse((Path(out) / "attachment.json").exists())


if __name__ == "__main__":
    unittest.main()
