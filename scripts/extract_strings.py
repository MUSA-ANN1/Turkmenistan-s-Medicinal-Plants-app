#!/usr/bin/env python3
"""Convert the Android app's strings.xml into JSON files for the web app.

Outputs (relative to the project root):
  data/ui.json             UI strings: { "<key>": { "TM": "...", "EN": "...", ... } }
  data/content-<LANG>.json Plant topics: { "K1T1": { "h": header, "t": text }, ... }
  data/index.json          Which topics/books exist in which language

Run again whenever the Android app's strings.xml changes (pass its path, or keep a copy of the
Android project in android-src/):
  python3 scripts/extract_strings.py [path/to/app/src/main/res/values/strings.xml]
"""
import json
import re
import sys
import xml.etree.ElementTree as ET
from collections import OrderedDict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "android-src/app/src/main/res/values/strings.xml"
OUT = ROOT / "data"
LANGS = ["TM", "EN", "RU", "JP", "ES"]

TOPIC_RE = re.compile(r"^K(\d+)T(\d+)(H?)(TM|EN|RU|JP|ES)$")
UI_RE = re.compile(r"^(.+?)(TM|EN|RU|JP|ES)$")


def android_unescape(raw: str) -> str:
    """Approximate how Android's resource compiler reads a <string> value."""
    out = []
    in_quotes = False
    i = 0
    while i < len(raw):
        c = raw[i]
        if c == "\\" and i + 1 < len(raw):
            n = raw[i + 1]
            out.append({"n": "\n", "t": "\t"}.get(n, n))
            i += 2
            continue
        if c == '"':
            in_quotes = not in_quotes  # unescaped quotes are dropped
            i += 1
            continue
        if not in_quotes and c.isspace():
            # collapse runs of whitespace outside quotes into one space
            while i + 1 < len(raw) and raw[i + 1].isspace():
                i += 1
            out.append(" ")
            i += 1
            continue
        out.append(c)
        i += 1
    text = "".join(out)
    # trim spaces around the newlines produced by \n escapes
    text = re.sub(r"[ \t]*\n[ \t]*", "\n", text)
    # "%%" is the format-string escape for a literal percent sign
    text = text.replace("%%", "%")
    return text.strip()


def main() -> int:
    root = ET.parse(SRC).getroot()
    ui: dict = OrderedDict()
    content = {lang: OrderedDict() for lang in LANGS}

    for el in root.findall("string"):
        name = el.get("name")
        value = android_unescape("".join(el.itertext()))
        m = TOPIC_RE.match(name)
        if m:
            book, topic, is_header, lang = m.groups()
            key = f"K{book}T{topic}"
            entry = content[lang].setdefault(key, {"h": "", "t": ""})
            entry["h" if is_header else "t"] = value
            continue
        m = UI_RE.match(name)
        if m:
            ui.setdefault(m.group(1), {})[m.group(2)] = value
        else:
            ui.setdefault(name, {})["*"] = value

    def sort_key(k: str):
        b, t = re.match(r"K(\d+)T(\d+)", k).groups()
        return int(b), int(t)

    OUT.mkdir(exist_ok=True)
    index = {"languages": {}}
    for lang in LANGS:
        # keep only complete topics (both header and text), sorted by book/topic
        topics = OrderedDict(
            (k, content[lang][k])
            for k in sorted(content[lang], key=sort_key)
            if content[lang][k]["h"] and content[lang][k]["t"]
        )
        (OUT / f"content-{lang}.json").write_text(
            json.dumps(topics, ensure_ascii=False, separators=(",", ":")), encoding="utf-8"
        )
        books: dict = {}
        for k in topics:
            books.setdefault(str(sort_key(k)[0]), 0)
            books[str(sort_key(k)[0])] += 1
        index["languages"][lang] = {"topics": len(topics), "books": books}
        print(f"{lang}: {len(topics)} topics in books {books}")

    (OUT / "ui.json").write_text(json.dumps(ui, ensure_ascii=False, indent=1), encoding="utf-8")
    (OUT / "index.json").write_text(json.dumps(index, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"ui: {len(ui)} keys")
    return 0


if __name__ == "__main__":
    sys.exit(main())
