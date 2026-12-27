#!/usr/bin/env python3
"""The files the web UI offers: CSV, XLSX, JSON, TXT and the rows for a spreadsheet. Offline."""
import csv, io, json, os, sys, unittest, zipfile
import xml.etree.ElementTree as ET

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import export, jobs  # noqa: E402
import test_engine  # noqa: E402

NS = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"


def stored(*rows):
    return jobs.to_csv(list(rows), jobs.fields({"socials": True}))


def row(**extra):
    base = jobs.to_row(test_engine.place(1, title='=HYPERLINK("x") & <Café>', phone="+55 41 3333-4444"), "k")
    return dict(base, review_rating="4.8", review_count="212", emails="noreply@cafe.com, oi@cafe.com",
                instagram="https://instagram.com/cafe", **extra)


def sheet(data):
    """The XLSX's rows as [(type, text)] lists; every part must be well-formed XML."""
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        assert z.testzip() is None
        parts = {n: ET.fromstring(z.read(n)) for n in z.namelist()}
    out = []
    for r in parts["xl/worksheets/sheet1.xml"].iter(NS + "row"):
        cells = []
        for c in r.findall(NS + "c"):
            assert c.find(NS + "f") is None  # never a formula
            if c.get("t") == "inlineStr":
                cells.append(("s", "".join(t.text or "" for t in c.iter(NS + "t"))))
            else:
                v = c.find(NS + "v")
                cells.append(("n", v.text) if v is not None else ("s", ""))
        out.append(cells)
    return out


class Formats(unittest.TestCase):
    def test_csv_opens_in_brazilian_excel(self):
        body, ctype, ext = export.export(stored(row()), "csv")
        self.assertEqual((ctype, ext), ("text/csv; charset=utf-8", "csv"))
        self.assertTrue(body.startswith(b"\xef\xbb\xbf"))
        head, first = list(csv.reader(io.StringIO(body.decode("utf-8-sig"), newline=""), delimiter=";"))
        self.assertEqual(head[:4], ["Nome", "Telefone", "E-mails", "Site"])
        got = dict(zip(head, first))
        self.assertEqual((got["Nota"], got["Avaliações"], got["E-mails"]), ("4,8", "212", "oi@cafe.com"))
        self.assertEqual(got["Nome"], '\'=HYPERLINK("x") & <Café>')  # never run as a formula
        self.assertEqual(got["Telefone"], "+55 41 3333-4444")

    def test_xlsx_keeps_text_as_text_and_numbers_as_numbers(self):
        body, ctype, ext = export.export(stored(row(address="rua\x01 A")), "xlsx")
        self.assertEqual((ctype, ext), (export.XLSX, "xlsx"))
        head, first = sheet(body)
        got = {h[1]: v for h, v in zip(head, first)}
        self.assertEqual(got["Nome"], ("s", '=HYPERLINK("x") & <Café>'))
        self.assertEqual(got["Telefone"], ("s", "+55 41 3333-4444"))
        self.assertEqual((got["Nota"], got["Avaliações"]), (("n", "4.8"), ("n", "212")))
        self.assertEqual(got["Endereço"], ("s", "rua A"))  # a control character XML cannot hold is dropped

    def test_json_keeps_the_column_names(self):
        body, ctype, ext = export.export(stored(row()), "json")
        self.assertEqual((ctype, ext), ("application/json; charset=utf-8", "json"))
        (got,) = json.loads(body)
        self.assertEqual((got["title"], got["emails"]), ('=HYPERLINK("x") & <Café>', "oi@cafe.com"))

    def test_txt_is_one_block_per_business_without_empty_fields(self):
        body, ctype, ext = export.export(stored(row(address="linha 1\nlinha 2"), row()), "txt")
        self.assertEqual((ctype, ext), ("text/plain; charset=utf-8", "txt"))
        text = body.decode("utf-8-sig")
        self.assertIn('1. =HYPERLINK("x") & <Café>\r\n   Telefone: +55 41 3333-4444\r\n', text)
        self.assertIn("\r\n\r\n2. ", text)
        self.assertIn("Endereço: linha 1 linha 2", text)
        self.assertNotIn("Facebook", text)

    def test_all_columns(self):
        body = export.export(stored(row()), "csv", everything=True)[0]
        head = next(csv.reader(io.StringIO(body.decode("utf-8-sig")), delimiter=";"))
        self.assertIn("place_id", head)
        self.assertIn("Nome", head)

    def test_rows_for_a_spreadsheet(self):
        got = json.loads(export.export(stored(row()), "rows")[0])
        self.assertEqual(got["headers"][0], "Nome")
        self.assertEqual(len(got["rows"]), 1)
        self.assertEqual(got["numeric"], [got["headers"].index("Nota"), got["headers"].index("Avaliações")])


class Route(test_engine.Server):
    def test_export_route(self):
        jid = self.store.create("Cafés em Curitiba", jobs.validate(test_engine.GOOD)[1])
        self.store.append(jid, [row()], jobs.fields({}))
        code, body, r = self.call("GET", f"/api/v1/jobs/{jid}/download?export=xlsx")
        self.assertEqual((code, r.getheader("Content-Type")), (200, export.XLSX))
        self.assertIn(f'filename="cafes-em-curitiba-{jid[:8]}-leads.xlsx"', r.getheader("Content-Disposition"))
        r = self.call("GET", f"/api/v1/jobs/{jid}/download?export=txt&columns=all")[2]
        self.assertIn(f'filename="cafes-em-curitiba-{jid[:8]}.txt"', r.getheader("Content-Disposition"))
        self.assertEqual(self.call("GET", f"/api/v1/jobs/{jid}/download?export=pdf")[0], 400)
        unknown = "00000000-0000-0000-0000-000000000000"
        self.assertEqual(self.call("GET", f"/api/v1/jobs/{unknown}/download?export=csv")[0], 404)


if __name__ == "__main__":
    unittest.main()
