#!/usr/bin/env python3
"""The web UI in a real headless Chrome, against a real engine whose worker is not started (jobs stay
queued, nothing is scraped). Skipped when this machine has no Chrome."""
import json, os, shutil, sys, tempfile, threading, time, unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import browser, jobs, serve  # noqa: E402
import test_engine  # noqa: E402
from cdp import Page  # noqa: E402

COLLECT_ERRORS = """window.__errors = [];
addEventListener('error', e => __errors.push(String(e.message || e.target.src || e.target.href)), true);
addEventListener('unhandledrejection', e => __errors.push(String(e.reason)));
addEventListener('securitypolicyviolation', e => __errors.push('CSP ' + e.violatedDirective + ' ' + e.blockedURI));"""


@unittest.skipUnless(browser.find_chrome(), "no Chrome on this machine")
class Live(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.browser = browser.Browser(lang="pt-BR")

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()

    def setUp(self):
        self.dir = tempfile.mkdtemp()
        self.store = jobs.Store(os.path.join(self.dir, "data"))
        worker = jobs.Worker(self.store, lambda _m: None)
        self.servers = serve.make_servers(0, self.store, worker)
        for s in self.servers:
            s.handle_error = lambda *_: None  # the browser drops idle connections when a tab closes
            threading.Thread(target=s.serve_forever, daemon=True).start()
        self.page = Page(self.browser.cdp)
        self.page.send("Page.addScriptToEvaluateOnNewDocument", {"source": COLLECT_ERRORS})

    def tearDown(self):
        self.page.send("Page.close")
        for s in self.servers:
            s.shutdown()
            s.server_close()
        self.store.db.close()
        shutil.rmtree(self.dir, ignore_errors=True)

    # helpers

    def create_job(self, name):
        name, data = jobs.validate({"name": name, "keywords": ["k"], "lang": "en", "max_time": 60})
        return self.store.create(name, data)

    def fail_job(self, jid, error):
        self.store.update(jid, "failed", error)

    def open(self):
        self.page.navigate(f"http://localhost:{self.servers[0].server_address[1]}/")

    def js(self, expression):
        return self.page.eval(expression)

    def wait(self, expression):
        self.assertTrue(self.page.wait_for(expression), expression)

    def type_and_pick(self, selector, text):
        opts = f"document.querySelector('{selector}-opts')"
        self.js(f"(() => {{ const i = document.querySelector('{selector}'); i.focus(); i.value = {json.dumps(text)};"
                " i.dispatchEvent(new Event('input', {bubbles: true})); })()")
        self.wait(f"!{opts}.hidden && {opts}.firstChild.textContent.startsWith({json.dumps(text)})")
        self.press_enter(selector)

    def pick(self, what, where):
        self.type_and_pick("#what", what)
        self.type_and_pick("#where", where)

    def press_enter(self, selector):
        self.js(f"document.querySelector('{selector}').focus()")
        for kind in ("keyDown", "keyUp"):
            event = {"type": kind, "key": "Enter", "code": "Enter", "windowsVirtualKeyCode": 13}
            if kind == "keyDown":
                event["text"] = "\r"
            self.page.send("Input.dispatchKeyEvent", event)

    # tests

    def test_page_boots_and_lists_jobs(self):
        self.create_job("dentists in Austin")
        self.open()
        self.wait("document.querySelector('#jobs').textContent.includes('dentists in Austin')")
        self.assertEqual(self.js("__errors"), [])

    def test_picking_and_starting_creates_one_job_per_city(self):
        self.open()
        self.wait("document.querySelector('#jobs').childElementCount > 0")
        self.pick("Dentistas", "Austin")
        self.js("document.querySelector('#go').click()")
        self.wait("document.querySelector('#msg').className === 'ok'")
        (job,) = self.store.all()
        self.assertEqual(job["Data"]["keywords"], ["Dentistas em Austin, Texas, US"])
        self.assertEqual(self.js("__errors"), [])

    def test_no_horizontal_scroll_at_375px(self):
        jid = self.create_job("x" * 200)
        self.fail_job(jid, "y" * 400)
        self.page.send("Emulation.setDeviceMetricsOverride",
                       {"width": 375, "height": 812, "deviceScaleFactor": 1, "mobile": True})
        self.open()
        self.wait("!!document.querySelector('.job-card')")
        self.assertLessEqual(self.js("document.documentElement.scrollWidth"), 375)

    def test_refresh_keeps_keyboard_focus(self):
        self.create_job("busca A")
        self.open()
        self.wait("!!document.querySelector('.job-card button')")
        self.js("window.__button = document.querySelector('.job-card button'); __button.focus()")
        time.sleep(3.5)  # one refresh of the list
        self.assertTrue(self.js("document.activeElement === __button"))

    def test_enter_in_modal_does_not_start_a_search(self):
        self.open()
        self.pick("Dentistas", "Austin")
        self.js("document.querySelector('[data-open=dlg-advanced]').click()")
        self.js("document.querySelector('[data-tab=panel-advanced]').click()")
        self.press_enter("#depth")
        self.assertFalse(self.js("document.querySelector('#dlg-advanced').open"))
        time.sleep(0.5)
        self.assertEqual(self.store.all(), [])

    def test_invalid_field_opens_the_modal(self):
        self.open()
        self.pick("Dentistas", "Austin")
        self.js("document.querySelector('#depth').value = ''; document.querySelector('#go').click()")
        self.wait("document.querySelector('#dlg-advanced').open")
        self.assertFalse(self.js("document.querySelector('#panel-advanced').hidden"))
        self.assertEqual(self.store.all(), [])

    def test_confirm_deletes_the_clicked_job(self):
        self.create_job("busca A")
        self.open()
        self.wait("!!document.querySelector('.job-card button')")
        self.js("document.querySelector('.job-card [data-action=delete]').click()")
        other = self.create_job("busca B")
        time.sleep(3.5)  # the list redraws under the open modal
        self.js("document.querySelector('#dlg-confirm [data-confirm]').click()")
        self.wait("!document.querySelector('#jobs').textContent.includes('busca A')")
        self.assertEqual([j["ID"] for j in self.store.all()], [other])

    def test_cancel_keeps_the_job(self):
        self.create_job("busca A")
        self.open()
        self.wait("!!document.querySelector('.job-card button')")
        self.js("document.querySelector('.job-card [data-action=delete]').click()")
        self.js("document.querySelector('#dlg-confirm [data-close]').click()")
        time.sleep(0.5)
        self.assertEqual(len(self.store.all()), 1)

    def test_a_key_is_asked_in_a_modal_that_stays_closed_once_closed(self):
        for s in self.servers:
            s.api_key = "s3cret"
        self.open()
        self.wait("document.querySelector('#dlg-key').open")
        self.js("document.querySelector('#dlg-key [data-close]').click()")
        time.sleep(3.5)  # the next poll is refused again
        self.assertFalse(self.js("document.querySelector('#dlg-key').open"))
        self.create_job("busca A")
        self.js("document.querySelector('[data-open=dlg-key]').click()")
        self.js("const k = document.querySelector('#key'); k.value = 's3cret'; k.dispatchEvent(new Event('change'))")
        self.wait("document.querySelector('#jobs').textContent.includes('busca A')")

    def test_job_cards_are_portuguese(self):
        jid = self.create_job("busca A")
        self.fail_job(jid, "stopped at max_time; the rows found so far are kept")
        self.open()
        self.wait("!!document.querySelector('.job-card button')")
        card = self.js("document.querySelector('.job-card').textContent")
        for text in ("Erro", "parou no tempo limite", "Excluir"):
            self.assertIn(text, card)

    def test_modal_tabs_fit_a_375px_screen(self):
        self.page.send("Emulation.setDeviceMetricsOverride",
                       {"width": 375, "height": 812, "deviceScaleFactor": 1, "mobile": True})
        self.open()
        self.wait("document.querySelector('#jobs').childElementCount > 0")
        self.js("document.querySelector('[data-open=dlg-advanced]').click()")
        self.assertTrue(self.js("(t => t.scrollWidth <= t.clientWidth)(document.querySelector('.tabs'))"))

    def test_engine_down_says_so_in_portuguese_and_clears_when_it_is_back(self):
        self.create_job("busca A")
        self.open()
        self.wait("!!document.querySelector('.job-card button')")
        self.js("window.__fetch = fetch; window.fetch = () => Promise.reject(new TypeError('Failed to fetch'))")
        self.wait("document.querySelector('#msg').textContent.includes('não respondeu')")
        self.js("window.fetch = __fetch")
        self.wait("document.querySelector('#msg').textContent === ''")

    def test_failed_delete_says_so(self):
        self.create_job("busca A")
        self.open()
        self.wait("!!document.querySelector('.job-card button')")
        self.js("window.fetch = () => Promise.reject(new TypeError('Failed to fetch'))")
        self.js("document.querySelector('.job-card [data-action=delete]').click()")
        self.js("document.querySelector('#msg').textContent = ''")
        self.js("document.querySelector('#dlg-confirm [data-confirm]').click()")
        self.wait("document.querySelector('#msg').textContent.includes('não respondeu')")
        self.assertEqual(self.js("__errors"), [])

    def test_key_modal_focuses_the_key_box(self):
        for s in self.servers:
            s.api_key = "s3cret"
        self.open()
        self.wait("document.querySelector('#dlg-key').open")
        self.assertEqual(self.js("document.activeElement.id"), "key")

    def job_with_a_place(self):
        jid = self.create_job("Cafés em Curitiba")
        place = jobs.to_row(test_engine.place(1, title="Café <Um>", phone="+55 41 3333-4444"), "k")
        self.store.append(jid, [place], jobs.fields({}))
        self.fail_job(jid, "")
        self.open()
        self.wait("!!document.querySelector('.job-card [data-action=download]')")
        return jid

    def test_a_picked_suggestion_stays_marked_and_a_second_click_unpicks_it(self):
        self.open()
        for box, text in (("#what", "Dentistas"), ("#where", "Curitiba")):
            self.type_and_pick(box, text)
            first = f"document.querySelector('{box}-opts').firstChild"
            self.assertFalse(self.js(f"document.querySelector('{box}-opts').hidden"), box)
            self.assertEqual(self.js(f"{first}.getAttribute('aria-selected')"), "true", box)
            self.assertIn("✓", self.js(f"getComputedStyle({first}, '::after').content"))
            self.assertEqual(self.js(f"document.querySelector('{box}').value"), text)
            self.js(f"{first}.dispatchEvent(new MouseEvent('mousedown', {{bubbles: true, cancelable: true}}))")
            self.assertEqual(self.js(f"{first}.getAttribute('aria-selected')"), "false", box)
            self.assertEqual(self.js(f"document.querySelector('{box}s').childElementCount"), 0, box)
            self.press_enter(box)
            self.assertIn("✓", self.js(f"document.querySelector('{box}s').textContent"))
            self.js(f"document.querySelector('{box}').blur()")
            self.assertEqual(self.js(f"document.querySelector('{box}').value"), "", box)

    def test_download_modal_saves_each_format(self):
        jid = self.job_with_a_place()
        folder = os.path.join(self.dir, "downloads")
        self.browser.cdp.send("Browser.setDownloadBehavior", {"behavior": "allow", "downloadPath": folder})
        for ext, start in (("csv", b"\xef\xbb\xbfNome;"), ("xlsx", b"PK"), ("json", b"["), ("txt", b"\xef\xbb\xbf1 empresa")):
            self.js("document.querySelector('[data-action=download]').click()")
            self.wait("document.querySelector('#dlg-download').open")
            self.js(f"document.querySelector('#dlg-download [data-format={ext}]').click()")
            path = os.path.join(folder, f"cafes-em-curitiba-{jid[:8]}-leads.{ext}")
            for _ in range(100):
                if os.path.exists(path):
                    break
                time.sleep(0.1)
            with open(path, "rb") as f:
                self.assertTrue(f.read().startswith(start), ext)
            self.assertFalse(self.js("document.querySelector('#dlg-download').open"))

    def test_open_in_sheets_copies_the_rows_and_opens_a_new_sheet(self):
        self.job_with_a_place()
        self.js("""window.__opened = []; window.open = url => { __opened.push(url); return null; };
            navigator.clipboard.write = async items => {
              window.__html = await (await items[0].getType('text/html')).text();
              window.__plain = await (await items[0].getType('text/plain')).text(); };""")
        self.js("document.querySelector('[data-action=sheet]').click()")
        self.wait("document.querySelector('#dlg-sheet').open")
        self.assertIn("Ctrl+V", self.js("document.querySelector('#dlg-sheet').textContent"))
        self.js("document.querySelector('#sheet-go').click()")
        self.wait("__opened.length === 1")
        self.assertEqual(self.js("__opened"), ["https://sheets.new"])
        self.assertIn("Café &lt;Um&gt;", self.js("__html"))
        self.assertIn("data-sheets-value", self.js("__html"))
        self.assertEqual(self.js("__plain.split('\\n').length"), 2)
        self.assertIn("\t+55 41 3333-4444\t", self.js("__plain"))

    def test_download_sheet_rests_on_the_bottom_edge(self):
        self.job_with_a_place()
        for width, height in ((1280, 900), (375, 812), (375, 420)):
            self.page.send("Emulation.setDeviceMetricsOverride",
                           {"width": width, "height": height, "deviceScaleFactor": 1, "mobile": width < 600})
            self.js("document.querySelector('[data-action=download]').click()")
            self.js("document.querySelector('#dlg-download').getAnimations().forEach(a => a.finish())")
            top, bottom, view = self.js("(r => [r.top, r.bottom, innerHeight])(document.querySelector('#dlg-download').getBoundingClientRect())")
            self.assertGreaterEqual(top, 0, (width, height))
            self.assertAlmostEqual(bottom, view, delta=1, msg=(width, height))
            self.js("document.querySelector('#dlg-download').close()")

    def mouse_over(self, selector):
        x, y = self.js(f"(r => [r.x + r.width / 2, r.y + r.height / 2])(document.querySelector('{selector}').getBoundingClientRect())")
        self.page.send("Input.dispatchMouseEvent", {"type": "mouseMoved", "x": x, "y": y})

    def shown(self, selector):
        return self.js(f"document.querySelector('{selector}').getClientRects().length > 0")

    def test_help_icon_sits_in_its_chip_and_shows_the_text_on_hover(self):
        self.open()
        for box, text in (("socials", "Instagram"), ("browser-sites", "Playwright")):
            icon, tip = f"label.chip:has(#{box}) .help", f"#{box}-help"
            self.assertTrue(self.js(f"!!document.querySelector('{icon}')"), box)
            self.assertFalse(self.shown(tip), box)
            self.mouse_over(icon)
            self.assertTrue(self.shown(tip), box)
            self.assertIn(text, self.js(f"document.querySelector('{tip}').textContent"))
            self.mouse_over("h1")
            self.assertFalse(self.shown(tip), box)
            checked = self.js(f"document.querySelector('#{box}').checked")
            self.js(f"document.querySelector('{icon}').click()")
            self.assertEqual(self.js(f"document.querySelector('#{box}').checked"), checked, "the icon never toggles")

    def test_help_text_fits_a_narrow_screen(self):
        for width in (375, 620, 768):
            self.page.send("Emulation.setDeviceMetricsOverride",
                           {"width": width, "height": 812, "deviceScaleFactor": 1, "mobile": width < 600})
            self.open()
            for box in ("socials", "browser-sites"):
                self.js(f"document.querySelector('label.chip:has(#{box}) .help').focus()")
                left, right = self.js(f"(r => [r.left, r.right])(document.querySelector('#{box}-help').getBoundingClientRect())")
                self.assertGreaterEqual(left, 0, (width, box))
                self.assertLessEqual(right, width, (width, box))
                self.js("document.activeElement.blur()")
                self.assertFalse(self.shown(f"#{box}-help"))

    def test_suggestions_have_space_between_them(self):
        self.open()
        self.type_and_pick("#what", "Dent")
        gap = self.js("(([a, b]) => b.getBoundingClientRect().top - a.getBoundingClientRect().bottom)(document.querySelectorAll('#what-opts li'))")
        self.assertGreaterEqual(gap, 8)

    def test_open_in_sheets_button_is_red(self):
        self.job_with_a_place()
        self.assertIn("rgb(212, 35, 45)",
                      self.js("getComputedStyle(document.querySelector('[data-action=sheet]')).backgroundImage"))

    def test_status_badges_have_an_icon_and_a_word(self):
        done, broken, running = self.create_job("a"), self.create_job("b"), self.create_job("c")
        self.create_job("d")
        self.store.update(done, "ok", "")
        self.fail_job(broken, "x")
        self.store.update(running, "working", "")
        self.open()
        self.wait("document.querySelectorAll('.job-card').length === 4")
        badges = self.js("[...document.querySelectorAll('.state')].map(b => b.textContent)")
        self.assertEqual(sorted(badges), sorted(["✅Concluído", "❌Erro", "⏸️Processando...", "⏳Na fila"]))


if __name__ == "__main__":
    unittest.main()
