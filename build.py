#!/usr/bin/env python3
"""Збирає статичні сторінки сайту з src/ у корінь репозиторію.

Сторінка src/pages/<name>.html починається з блоку метаданих:
<!--meta {"title": "...", "description": "...", "path": "/kursy/", "nav": "kursy"} -->
Далі — вміст <main>. Підтримується:
  {{> partial key=value ...}}  — вставка src/partials/partial.html, параметри як {{@key}}
  {{base}}                     — відносний шлях до кореня сайту
  {{current:key}}              — aria-current для активного пункту меню
Запуск: python3 build.py
"""
import json
import pathlib
import re

ROOT = pathlib.Path(__file__).parent
SRC = ROOT / "src"
PARTIAL_RE = re.compile(r"\{\{>\s*([\w-]+)([^}]*)\}\}")


def render_partials(text, depth=0):
    if depth > 8:
        raise RuntimeError("Partial recursion too deep")

    def repl(m):
        name, raw = m.group(1), m.group(2).strip()
        body = (SRC / "partials" / f"{name}.html").read_text(encoding="utf-8")
        params = {k: (q if q or v.startswith('"') else v) for k, v, q in re.findall(r'(\w+)=("([^"]*)"|\S*)', raw)}
        body = re.sub(r"\{\{@(\w+)\}\}", lambda mm: params.get(mm.group(1), ""), body)
        return render_partials(body, depth + 1)

    return PARTIAL_RE.sub(repl, text)


def build():
    layout = (SRC / "layout.html").read_text(encoding="utf-8")
    for page in sorted((SRC / "pages").glob("*.html")):
        raw = page.read_text(encoding="utf-8")
        m = re.match(r"\s*<!--meta\s*(\{.*?\})\s*-->", raw, re.S)
        meta = json.loads(m.group(1))
        content = raw[m.end():].strip()
        path = meta["path"]
        out = ROOT / (path.strip("/") or ".") / "index.html" if path.endswith("/") else ROOT / path.lstrip("/")
        depth = len([p for p in path.strip("/").split("/") if p]) if path.endswith("/") else 0
        base = "" if meta.get("absolute") else ("../" * depth if depth else "./")

        jsonld = ""
        if meta.get("jsonld"):
            jsonld = '<script type="application/ld+json">' + json.dumps(meta["jsonld"], ensure_ascii=False) + "</script>"

        html = layout.replace("{{content}}", content).replace("{{jsonld}}", jsonld)
        if meta.get("absolute"):
            # 404 віддається з будь-якої адреси: база рахується від кореня сайту (і від /magistral/ на GitHub Pages)
            html = html.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<script>document.write(\'<base href="\' + (location.pathname.indexOf("/magistral/") === 0 ? "/magistral/" : "/") + \'">\')</script>', 1)
        html = render_partials(html)
        html = html.replace("{{title}}", meta["title"]).replace("{{description}}", meta["description"])
        html = html.replace("{{path}}", path).replace("{{base}}", base)
        nav = meta.get("nav", "")
        html = re.sub(r"\{\{current:(\w+)\}\}", lambda mm: ' aria-current="page"' if mm.group(1) == nav else "", html)
        if "{{" in html:
            raise RuntimeError(f"Unresolved placeholder in {page.name}: " + html[html.index("{{"):][:60])
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(html, encoding="utf-8")
        print(f"built {out.relative_to(ROOT)}")


if __name__ == "__main__":
    build()
