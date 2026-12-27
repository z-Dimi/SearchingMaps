"""The files the web UI offers for a job: CSV (for a Brazilian Excel), XLSX, JSON, TXT and the rows the
page copies into a spreadsheet. Standard library only. `?format=` (scripts/scrape.py) is not touched."""
import csv, io, json, re, zipfile
from xml.sax.saxutils import escape

import jobs

XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
KINDS = ("csv", "xlsx", "json", "txt", "rows")
LABELS = {"title": "Nome", "phone": "Telefone", "emails": "E-mails", "website": "Site", "category": "Categoria",
          "address": "Endereço", "review_rating": "Nota", "review_count": "Avaliações", "instagram": "Instagram",
          "facebook": "Facebook", "linkedin": "LinkedIn", "tiktok": "TikTok", "youtube": "YouTube", "x": "X",
          "email_host": "Servidor de e-mail"}
NUMBERS = ("review_rating", "review_count")
DECIMALS = NUMBERS + ("latitude", "longtitude", "longitude")  # written with a comma in the CSV
NUMBER = re.compile(r"^-?\d+(\.\d+)?$")
NOT_XML = re.compile("[^\t\n\r\x20-\ud7ff\ue000-\ufffd\U00010000-\U0010ffff]")


def table(data, everything=False):
    """(column names, rows as dicts of strings) from a stored CSV: the lead list, or every column."""
    reader = csv.DictReader(io.StringIO(data.decode("utf-8", "replace"), newline=""))
    rows = list(reader)
    for r in rows:
        r["emails"] = ", ".join(e for e in (r.get("emails") or "").split(", ") if jobs.real_email(e))
    have = reader.fieldnames or []
    cols = have if everything else jobs.LEAD + [c for c in jobs.SOCIALS + ["email_host"] if c in have]
    return cols, [{c: r.get(c) or "" for c in cols} for r in rows]


def label(col):
    return LABELS.get(col, col)


def _csv(cols, rows):
    def cell(col, value):
        if col in DECIMALS and NUMBER.match(value):
            return value.replace(".", ",")
        return jobs.csv_safe(value)

    buf = io.StringIO()
    w = csv.writer(buf, delimiter=";")
    w.writerow([label(c) for c in cols])
    w.writerows([cell(c, r[c]) for c in cols] for r in rows)
    return buf.getvalue().encode("utf-8-sig")


def _txt(cols, rows):
    blocks = [f"{len(rows)} empresa" + ("" if len(rows) == 1 else "s")]
    for i, r in enumerate(rows, 1):
        lines = [f"{i}. {' '.join(r.get('title', '').split())}"]
        lines += [f"   {label(c)}: {' '.join(r[c].split())}" for c in cols if c != "title" and r[c].strip()]
        blocks.append("\r\n".join(lines))
    return ("\r\n\r\n".join(blocks) + "\r\n").encode("utf-8-sig")


def _column(n):  # 0 -> A, 25 -> Z, 26 -> AA
    name = ""
    n += 1
    while n:
        n, r = divmod(n - 1, 26)
        name = chr(65 + r) + name
    return name


def _cell(ref, value, numeric=False, style=""):
    if numeric and NUMBER.match(value):
        return f'<c r="{ref}"{style}><v>{value}</v></c>'
    text = escape(NOT_XML.sub("", value)[:32767])  # Excel's cell limit; inline text is never a formula
    return f'<c r="{ref}" t="inlineStr"{style}><is><t xml:space="preserve">{text}</t></is></c>'


MAIN = "http://schemas.openxmlformats.org/spreadsheetml/2006/main"
RELS = "http://schemas.openxmlformats.org/package/2006/relationships"
DOC = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
PARTS = {
    "[Content_Types].xml": '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
        '<Default Extension="xml" ContentType="application/xml"/>'
        '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
        '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'
        '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'
        '</Types>',
    "_rels/.rels": f'<Relationships xmlns="{RELS}"><Relationship Id="rId1" Type="{DOC}/officeDocument" Target="xl/workbook.xml"/></Relationships>',
    "xl/workbook.xml": f'<workbook xmlns="{MAIN}" xmlns:r="{DOC}"><sheets><sheet name="Empresas" sheetId="1" r:id="rId1"/></sheets></workbook>',
    "xl/_rels/workbook.xml.rels": f'<Relationships xmlns="{RELS}"><Relationship Id="rId1" Type="{DOC}/worksheet" Target="worksheets/sheet1.xml"/>'
        f'<Relationship Id="rId2" Type="{DOC}/styles" Target="styles.xml"/></Relationships>',
    "xl/styles.xml": f'<styleSheet xmlns="{MAIN}"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font>'
        '<font><b/><sz val="11"/><name val="Calibri"/></font></fonts>'
        '<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>'
        '<borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs>'
        '<cellXfs count="2"><xf xfId="0"/><xf xfId="0" fontId="1" applyFont="1"/></cellXfs>'
        '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>',
}


def _xlsx(cols, rows):
    lines = ['<row r="1">' + "".join(_cell(f"{_column(i)}1", label(c), style=' s="1"') for i, c in enumerate(cols)) + "</row>"]
    for n, r in enumerate(rows, 2):
        lines.append(f'<row r="{n}">' + "".join(_cell(f"{_column(i)}{n}", r[c], c in NUMBERS) for i, c in enumerate(cols)) + "</row>")
    widths = [min(max([len(label(c))] + [len(r[c]) for r in rows]) + 2, 60) for c in cols]
    sheet = (f'<worksheet xmlns="{MAIN}">'
             '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>'
             "<cols>" + "".join(f'<col min="{i}" max="{i}" width="{w}" customWidth="1"/>' for i, w in enumerate(widths, 1)) + "</cols>"
             "<sheetData>" + "".join(lines) + "</sheetData>"
             f'<autoFilter ref="A1:{_column(len(cols) - 1)}{len(rows) + 1}"/></worksheet>')
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as z:
        for name, part in PARTS.items():
            z.writestr(name, HEAD + part)
        z.writestr("xl/worksheets/sheet1.xml", HEAD + sheet)
    return buf.getvalue()


def export(data, kind, everything=False):
    """(bytes, content type, file extension) of a stored CSV as `kind`, one of KINDS."""
    cols, rows = table(data, everything)
    if kind == "csv":
        return _csv(cols, rows), "text/csv; charset=utf-8", "csv"
    if kind == "xlsx":
        return _xlsx(cols, rows), XLSX, "xlsx"
    if kind == "txt":
        return _txt(cols, rows), "text/plain; charset=utf-8", "txt"
    if kind == "rows":  # for the clipboard: the page builds the table a spreadsheet pastes
        body = {"headers": [label(c) for c in cols], "rows": [[r[c] for c in cols] for r in rows],
                "numeric": [i for i, c in enumerate(cols) if c in NUMBERS]}
    else:
        body = rows
    return json.dumps(body, ensure_ascii=False).encode("utf-8"), "application/json; charset=utf-8", "json"
