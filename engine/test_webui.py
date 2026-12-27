#!/usr/bin/env python3
"""The web UI's files and the page the engine serves. Offline: no network, no Chrome."""
import json, os, re, sys, unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import serve  # noqa: E402
import test_engine  # noqa: E402 - its Server base class: a real engine on a free local port


class Assets(test_engine.Server):
    def test_assets_are_served_with_fixed_types(self):
        for path, ctype in (("/ui/js/main.js", "text/javascript; charset=utf-8"),
                            ("/ui/css/tokens.css", "text/css; charset=utf-8"),
                            ("/ui/fonts/inter-latin.woff2", "font/woff2")):
            code, body, r = self.call("GET", path)
            self.assertEqual((code, r.getheader("Content-Type")), (200, ctype), path)
            self.assertTrue(body)

    def test_only_listed_files_are_served(self):
        for path in ("/ui/../serve.py", "/ui/%2e%2e/serve.py", "/ui/index.html", "/ui/fonts/OFL.txt", "/ui/"):
            self.assertEqual(self.call("GET", path)[0], 404, path)

    def test_page_has_no_inline_code(self):
        code, body, r = self.call("GET", "/")
        page = body.decode()
        self.assertIn('<script type="module" src="/ui/js/main.js">', page)
        self.assertNotIn("<style", page)
        self.assertNotIn('style="', page)
        self.assertNotIn("__", re.sub(r'<script type="application/json".*?</script>', "", page, flags=re.S))
        csp = r.getheader("Content-Security-Policy")
        self.assertIn("script-src 'self';", csp)
        self.assertNotIn("unsafe", csp)

    def test_no_sponsor_github_or_docs_links(self):
        code, body, r = self.call("GET", "/")
        shown = body.decode() + "".join(self.call("GET", path)[1].decode() for path in serve.webui.ASSETS
                                        if path.endswith((".js", ".css")))
        for gone in ("Supported by", "sponsor", "github.com/Mahanaicoach", "Star on GitHub", "/api/docs",
                     "releases/latest"):
            self.assertNotIn(gone, shown)
        self.assertIn("connect-src 'self' https://raw.githubusercontent.com;", r.getheader("Content-Security-Policy"))
        self.assertEqual(self.call("GET", "/api/docs")[0], 200)


    def test_css_uses_inter_and_the_tokens(self):
        tokens = self.call("GET", "/ui/css/tokens.css")[1].decode()
        for decl in ("--color-bg: #0A0A0B", "--color-primary: #D4232D", "--radius-lg: 16px", "--space-xl: 24px"):
            self.assertIn(decl, tokens)
        self.assertIn('font-family: "Inter"', self.call("GET", "/ui/css/base.css")[1].decode())


class Portuguese(test_engine.Server):
    def test_portuguese_types_match_the_english_list(self):
        pt = serve.load_types(name="business-types.pt-BR.json")
        self.assertEqual(len(pt), len(serve.load_types()))
        self.assertEqual(len({t.lower() for t in pt}), len(pt))
        self.assertTrue(all(t == t.strip() and 0 < len(t) <= 80 for t in pt))
        self.assertIn("Dentistas", pt)

    def test_cities_by_country(self):
        code, body, _ = self.call("GET", "/api/v1/cities?q=&country=br")
        self.assertEqual(code, 200)
        self.assertEqual({c["country"] for c in json.loads(body)}, {"BR"})
        for path in ("/api/v1/cities?q=", "/api/v1/cities?q=&country=../x", "/api/v1/cities?q=&country="):
            self.assertEqual(json.loads(self.call("GET", path)[1])[0]["country"], "US", path)

    def test_page_is_portuguese(self):
        page = self.call("GET", "/")[1].decode()
        for text in ('<html lang="pt-BR">', "Nova busca", "Iniciar busca", "Minhas buscas", 'id="lang" value="pt"',
                     '"Dentistas"'):
            self.assertIn(text, page)


class Fork(unittest.TestCase):
    """This repository, not the project it came from: updates, CI and licences."""

    def read(self, *path):
        kit = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        with open(os.path.join(kit, *path), encoding="utf-8") as f:
            return f.read()

    def test_updates_come_from_this_repository(self):
        for path in (("scripts", "engine.py"), ("scripts", "update.sh")):
            text = self.read(*path)
            self.assertIn("z-Dimi/SearchingMaps", text, path)
            self.assertNotIn("Mahanaicoach", text, path)

    def test_ci_does_not_look_for_removed_links(self):
        for name in ("tests.yml", "engine-live.yml"):
            self.assertNotIn("Mahanaicoach", self.read(".github", "workflows", name), name)

    def test_the_copied_spec_comes_with_its_licence(self):
        self.assertIn("Apache License", self.read("LICENSES", "Apache-2.0.txt"))

    def test_placeholders_use_the_muted_colour(self):
        self.assertIn("::placeholder { color: var(--color-muted)", self.read("engine", "ui", "css", "base.css"))


class AssetsWithKey(test_engine.Server):
    key = "s3cret"

    def test_assets_need_no_key(self):
        self.assertEqual(self.call("GET", "/ui/js/main.js")[0], 200)
        self.assertEqual(self.call("GET", "/ui/fonts/inter-latin.woff2")[0], 200)
        self.assertEqual(self.call("GET", "/api/v1/jobs")[0], 401)


if __name__ == "__main__":
    unittest.main()
