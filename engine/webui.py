"""The web UI: builds the page from ui/index.html and hands out the files under ui/.

Only the files listed when this module is imported can be served; a requested path is looked up in that
list and never joined to a folder. Content types are fixed here, not read from the system (a Windows
registry can map .js to text/plain, which a browser refuses to run as a module)."""
import json, os

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "ui")
TYPES = {".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".woff2": "font/woff2"}


def _listed():
    found = {}
    for folder, _dirs, names in os.walk(ROOT):
        for name in names:
            ctype = TYPES.get(os.path.splitext(name)[1])
            if ctype:
                path = os.path.join(folder, name)
                found["/ui/" + os.path.relpath(path, ROOT).replace(os.sep, "/")] = (path, ctype)
    return found


ASSETS = _listed()


def asset(path):
    """(bytes, content type) of a listed file, or None."""
    entry = ASSETS.get(path)
    if not entry:
        return None
    with open(entry[0], "rb") as f:
        return f.read(), entry[1]


def render_page(config):
    """index.html with the page's configuration (a JSON block the scripts read) and the version filled in."""
    with open(os.path.join(ROOT, "index.html"), encoding="utf-8") as f:
        page = f.read()
    data = json.dumps(config, ensure_ascii=False).replace("<", "\\u003c")  # no </script> inside the block
    return page.replace("__VERSION__", str(config.get("version", ""))).replace("__CONFIG__", data)
