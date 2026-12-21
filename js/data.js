// Book list, plant topics and accent-insensitive search/highlighting.
import { lang } from './i18n.js';

// 16 books, as in activity_main.xml (books 13 and 15 reuse the first cover there too).
const COVERS = { 13: 1, 15: 1 };
export const BOOKS = Array.from({ length: 16 }, (_, i) => {
  const id = i + 1;
  return { id, cover: `assets/img/kitap${COVERS[id] || id}.png` };
});

const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI'];
export const roman = (n) => ROMAN[n] || String(n);

// ---- Normalization (same idea as Normalizer.normalize(NFD) + strip marks) ----
const MARKS = /\p{M}/gu;

/** Lowercase and remove accents: "Ýaprakly" -> "yaprakly". */
export function normalize(s) {
  return (s || '').normalize('NFD').replace(MARKS, '').toLowerCase();
}

/** Stricter variant used by the home screen: also drops punctuation and trims. */
export function normalizeStrict(s) {
  return normalize(s).replace(/[^\p{L}\p{N}\s]/gu, '').trim();
}

// ---- Content loading ----
const cache = new Map();

/**
 * Topics of a language as an ordered array:
 * { key, book, num, h, t, nh, nt, nk } (n* = normalized, for search).
 */
export function loadContent(code = lang()) {
  if (!cache.has(code)) {
    const p = fetch(`data/content-${code}.json`)
      .then((r) => {
        if (!r.ok) throw new Error(`content-${code}: HTTP ${r.status}`);
        return r.json();
      })
      .then((obj) => {
        const list = Object.entries(obj).map(([key, v]) => {
          const [, book, num] = key.match(/^K(\d+)T(\d+)$/);
          return {
            key,
            book: Number(book),
            num: Number(num),
            h: v.h,
            t: v.t,
            nh: normalize(v.h),
            nt: normalize(v.t),
            nk: normalize(key),
          };
        });
        const byKey = new Map(list.map((x) => [x.key, x]));
        return { list, byKey };
      });
    p.catch(() => cache.delete(code));
    cache.set(code, p);
  }
  return cache.get(code);
}

/** Find a topic in the current language, falling back to Turkmen. */
export async function getTopic(key) {
  const cur = await loadContent();
  if (cur.byKey.has(key)) return cur.byKey.get(key);
  if (lang() !== 'TM') return (await loadContent('TM')).byKey.get(key) || null;
  return null;
}

// ---- Highlighting ----
export function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

/**
 * Builds the normalized form of `text` and a map from every normalized
 * index back to the index in the original string.
 */
function normalizedWithMap(text) {
  let norm = '';
  const map = [];
  let i = 0;
  for (const ch of text) {
    const n = normalize(ch);
    for (let k = 0; k < n.length; k++) map.push(i);
    norm += n;
    i += ch.length;
  }
  map.push(text.length);
  return { norm, map };
}

/** Ranges [start, end) in the original text that match `query` accent-insensitively. */
export function findMatches(text, query) {
  const q = normalize(query).trim();
  if (!q || !text) return [];
  const { norm, map } = normalizedWithMap(text);
  const ranges = [];
  let from = 0;
  for (;;) {
    const at = norm.indexOf(q, from);
    if (at < 0) break;
    ranges.push([map[at], map[at + q.length]]);
    from = at + q.length;
  }
  return ranges;
}

/** HTML-escaped text with matches wrapped in <mark>. */
export function highlight(text, query) {
  const ranges = findMatches(text, query);
  if (!ranges.length) return escapeHtml(text);
  let out = '';
  let last = 0;
  for (const [s, e] of ranges) {
    out += escapeHtml(text.slice(last, s)) + '<mark>' + escapeHtml(text.slice(s, e)) + '</mark>';
    last = e;
  }
  return out + escapeHtml(text.slice(last));
}

/** A short excerpt of `text`, centred on the first match of `query` if it is not near the start. */
export function snippet(text, query, lead = 60) {
  const flat = text.replace(/\s+/g, ' ');
  const ranges = findMatches(flat, query);
  if (!ranges.length || ranges[0][0] < 90) return highlight(flat.slice(0, 400), query);
  const start = flat.lastIndexOf(' ', ranges[0][0] - lead) + 1;
  return '…' + highlight(flat.slice(start, start + 400), query);
}

/** Topic text as paragraphs (blank line = new paragraph, single newline = <br>). */
export function paragraphs(text, query) {
  return text
    .split(/\n{2,}/)
    .map((p) => `<p>${highlight(p, query).replace(/\n/g, '<br>')}</p>`)
    .join('');
}
