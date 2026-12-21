# Türkmenistanyň Dermanlyk Ösümlikleri — Web

The web version of the Android app (the `main` branch of this repository): an offline reference of
Turkmenistan's medicinal plants in Turkmen, English, Russian, Japanese and Spanish.

## Run it

Needs only Python 3.9+ (no Node, no build step, no packages).

```bash
python3 server.py
```

Open http://127.0.0.1:8000. Set `PORT` / `HOST` to change where it listens.

### AI assistant (TakykAI)

Copy `.env.example` to `.env` and add your keys:

```
GEMINI_API_KEY=...
GEMINI_API_KEY_BACK_UP=...   # optional, tried if the first key fails
QAMAR_API_KEY=...            # optional, for the Qamar model
```

`server.py` sends chat requests to Gemini/Qamar itself, so the keys never reach the browser.
The full system prompt (with the developer's contact details) is in `server/system-prompt.txt`
and is not served publicly.

## Design

Built with the taste-skill system (`~/.claude/skills/design-taste-frontend`), applied by hand because
its checker needs Node:

- One neutral interface: paper ground, near-black green ink, and the app icon's green as the only
  accent (main buttons, links, focus, one brand band). The book covers carry the colour.
- Type: Source Serif 4 for headings and reading, Libre Franklin (the open revival of the Android
  app's Franklin Gothic) for the interface. Both are self-hosted in `assets/fonts` so the app works
  offline, including Turkmen letters and Cyrillic.
- A fixed header with up to six plain nav words; on phones a full-screen menu sheet.
- Every contrast pair checked (text 4.5:1 or more, in light and dark), 44px tap targets, nothing
  wider than a 320px screen.
- Motion: the home hero enters once a visit; buttons, cards and covers answer hover (mouse only)
  and press; popups scale in from 96%. Reduced-motion settings are respected.

## Features

- 16 books, topic lists, and a reading screen with highlighted search terms
- Accent-insensitive search (`yaprakly` finds `ÝAPRAKLY`) and the filter popup
  (topic name / text / number)
- Saved topics, 5 languages, light/dark/system theme
- Text size: pinch on touch screens, Ctrl + scroll / trackpad pinch, or the A− / A+ buttons
- Works offline after the first visit (service worker), and can be installed as an app

## Project layout

| Path | What it is |
| --- | --- |
| `index.html`, `css/`, `js/` | The app (plain ES modules). `js/pages/` has one file per screen. |
| `data/` | Content generated from the Android `strings.xml` |
| `assets/` | Book covers, icons, photos, fonts |
| `server.py`, `server/` | Static file server + AI proxy |
| `sw.js`, `manifest.webmanifest` | Offline support and install metadata |
| `scripts/extract_strings.py` | Rebuilds `data/` from the Android sources |

### Updating the content

Edit the Android `strings.xml`, then run:

```bash
python3 scripts/extract_strings.py
```

After changing any app file, bump `VERSION` in `sw.js` so installed copies update.

## Deploying

Serve the whole folder with `python3 server.py` behind HTTPS (offline mode and installing require
HTTPS everywhere except `localhost`). Only `index.html`, `manifest.webmanifest`, `sw.js`, `css/`,
`js/`, `assets/` and `data/` are public; `server.py` refuses everything else.

The content is from the book series *Türkmenistanyň Dermanlyk Ösümlikleri* by Gurbanguly
Berdimuhamedow. It is for education and reference, not a substitute for medical advice.
