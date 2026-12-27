#!/usr/bin/env python3
"""The web UI in a real headless Chrome, against a real engine whose worker is not started (jobs stay
queued, nothing is scraped). Skipped when this machine has no Chrome."""
import json, os, shutil, sys, tempfile, threading, time, unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import browser, jobs, serve  # noqa: E402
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
        for text in ("Falhou", "parou no tempo limite", "Excluir"):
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


if __name__ == "__main__":
    unittest.main()
