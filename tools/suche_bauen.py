#!/usr/bin/env python3
"""Baut suche-de.json und suche-en.json aus den HTML-Seiten und bindet suche.js ein.
Nach neuen oder geänderten Seiten (Buch, App, Preis): python3 tools/suche_bauen.py"""
import json, re, pathlib
from html.parser import HTMLParser

ROOT = pathlib.Path(__file__).resolve().parent.parent
V = "1"
AUS = re.compile(r"^(entwurf|admin|karten-werkzeug|tipp-werkzeug|404|danke|paket-danke|kompass-en-thanks|google)|-thanks|-danke")
SKIP = {"script", "style", "nav", "header", "footer", "noscript", "svg", "form", "select", "button", "template"}
VOID = {"br", "img", "input", "meta", "link", "hr", "source", "area", "base", "col", "embed", "wbr", "track", "param"}
BLOCK = {"p", "div", "li", "section", "article", "td", "th", "tr", "h1", "h2", "h3", "h4", "br", "ul", "ol", "table", "main", "aside", "figure", "figcaption", "blockquote", "summary", "details", "dt", "dd", "a", "span"}

class P(HTMLParser):
    def __init__(s):
        super().__init__()
        s.stack = []; s.skip = 0; s.title = ""; s.desc = ""; s.lang = "de"; s.noindex = False; s.redirect = False
        s.secs = [["", "", []]]; s.anchor = ""; s.in_title = False; s.head = None; s.h1 = ""
    def handle_starttag(s, t, a):
        a = dict(a)
        if t == "html": s.lang = (a.get("lang") or "de")[:2]
        if t == "meta":
            if a.get("name") == "description": s.desc = a.get("content") or ""
            if a.get("name") == "robots" and "noindex" in (a.get("content") or ""): s.noindex = True
            if (a.get("http-equiv") or "").lower() == "refresh": s.redirect = True
        if t in VOID:
            if t == "br": s.text(" ")
            return
        cls = (a.get("class") or "")
        sk = t in SKIP or "hidden" in a or "display:none" in (a.get("style") or "").replace(" ", "") or "site-nav" in cls or "site-switcher" in cls
        s.stack.append((t, sk)); s.skip += sk
        if t == "title": s.in_title = True
        if s.skip: return
        if a.get("id") and t not in ("body", "html", "main"): s.anchor = a["id"]
        if t in ("h1", "h2", "h3"):
            s.head = []; s.secs.append(["", a.get("id") or s.anchor, []])
        if t in BLOCK: s.text(" ")
    def handle_endtag(s, t):
        if t in VOID: return
        if t == "title": s.in_title = False
        if t in ("h1", "h2", "h3") and s.head is not None:
            h = clean(s.head); s.secs[-1][0] = h; s.head = None
            if t == "h1" and not s.h1: s.h1 = h
        if not any(n == t for n, _ in s.stack): return
        while s.stack:
            n, sk = s.stack.pop(); s.skip -= sk
            if n == t: break
        if t in BLOCK and not s.skip: s.text(" ")
    def text(s, d):
        if s.head is not None: s.head.append(d)
        else: s.secs[-1][2].append(d)
    def handle_data(s, d):
        if s.in_title: s.title += d
        elif not s.skip: s.text(d)

def clean(parts):
    return re.sub(r"\s+([.,;:!?])", r"\1", re.sub(r"\s+", " ", "".join(parts))).strip()

PREIS = re.compile(r"\d{1,3}(?:\.\d{3})*,\d{2}\s?€|€\s?\d{1,3}(?:[.,]\d{2})?|\d{1,3},–\s?€")

def main():
    out = {"de": [], "en": []}; dateien = []
    for f in sorted(ROOT.rglob("*.html")):
        rel = f.relative_to(ROOT).as_posix()
        if rel.startswith((".", "node_modules", "downloads", "tools", "geschenk/")) or AUS.search(f.name) or f.stem.endswith("-mail"): continue
        p = P(); p.feed(f.read_text(encoding="utf-8", errors="ignore"))
        if p.redirect: continue
        dateien.append(f)
        if p.noindex and not re.match(r"(agb|widerruf|legal-notice|privacy|datenschutz)", f.name): continue
        secs = []
        for h, anc, x in p.secs:
            x = clean(x)
            if h or x: secs.append([h, anc, x[:2500]])
        kurz = re.split(r"\s[–|]\s", p.title.strip())[0] if p.title else rel
        if rel.startswith(("mittel/", "remedies/")):  # Mittelbilder: nur der Name, sonst wird der Index riesig
            out["en" if p.lang == "en" else "de"].append({"u": rel, "t": (p.h1 or p.title).split(":")[0].strip(), "k": "Mittel", "d": p.title.split(":")[-1].strip(), "s": []}); continue
        art = "Buch" if rel.startswith("buch/") else "App" if re.search(r"-app(-en)?\.html$|-app/index\.html$", rel) else "Seite"
        titel = p.h1 if (p.h1 and art != "Seite") else (p.title.strip() or p.h1 or rel)
        if art == "Seite": titel = kurz if len(kurz) > 3 else titel
        e = {"u": "" if rel == "index.html" else rel, "t": titel, "k": art, "d": p.desc[:200], "s": secs}
        if art != "Seite":
            m = PREIS.search(" ".join(s[2] for s in secs))
            if m: e["pr"] = m.group()
        out["en" if p.lang == "en" else "de"].append(e)
    for lang, lst in out.items():
        (ROOT / f"suche-{lang}.json").write_text(json.dumps(lst, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        print(lang, len(lst), "Seiten,", (ROOT / f"suche-{lang}.json").stat().st_size // 1024, "KB")
    n = 0
    for f in dateien:
        s = f.read_text(encoding="utf-8")
        if 'suche.js?v=' in s or not re.search(r'class="[^"]*\b(site-nav|site-header)\b', s) or "</body>" not in s: continue
        pre = "../" * (len(f.relative_to(ROOT).parts) - 1)
        i = s.rindex("</body>")
        f.write_text(s[:i] + f'<script src="{pre}suche.js?v={V}" defer></script>\n' + s[i:], encoding="utf-8"); n += 1
    print("eingebunden in", n, "Seiten")

main()
