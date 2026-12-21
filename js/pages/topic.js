// Reading screen (Tema.java): highlighted search text, adjustable text size (pinch, Ctrl+wheel or buttons).
// mountReader() is shared by this full-screen page and the reader pane on desktop book pages.
import { store, saved } from '../store.js';
import { t } from '../i18n.js';
import { getTopic, highlight, paragraphs } from '../data.js';
import { icons } from '../icons.js';
import { backButton, esc, toast } from '../ui.js';
import { popOnSave } from '../cards.js';
import { placeInHeader } from '../nav.js';

let currentTitle = '';
export const title = () => currentTitle || t('Tema');

const MIN = 0.7;
const MAX = 1.6;

const toolButtons = (expandable = false) => `
  <div class="reader-tools">
    ${expandable ? `<button class="icon-btn" type="button" data-tool="expand" aria-expanded="false" aria-label="${esc(t('expand'))}" title="${esc(t('expand'))}">${icons.expand}</button>` : ''}
    <button class="icon-btn" type="button" data-tool="smaller" aria-label="${esc(t('textSize'))} −" title="${esc(t('textSize'))} −">${icons.textSmaller}</button>
    <button class="icon-btn" type="button" data-tool="bigger" aria-label="${esc(t('textSize'))} +" title="${esc(t('textSize'))} +">${icons.textBigger}</button>
    <button class="icon-btn save-btn" type="button" data-tool="save" aria-pressed="false" aria-label="${esc(t('save'))}" title="${esc(t('save'))}"></button>
  </div>`;

/**
 * Fills `article` with one topic and wires its tools.
 * @param {HTMLElement} article  receives the .reader content; its scale variable lives here
 * @param {string} key           e.g. "K1T1"
 * @param {{pane?: boolean, query?: string, scroller?: HTMLElement, onSaveChange?: (key: string, saved: boolean) => void,
 *          onTitle?: (title: string) => void, onExpand?: () => void}} opts  onExpand adds the expand button (pane only)
 * @returns {{destroy: () => void, refreshSave: () => void, setExpanded: (on: boolean) => void}}
 */
export function mountReader(article, key, opts = {}) {
  const { pane = false, query = store.get('search').trim(), scroller = null, onSaveChange, onTitle, onExpand } = opts;

  article.innerHTML = pane
    ? `
      <div class="reader-bar">${toolButtons(Boolean(onExpand))}</div>
      <h2 class="reader-title" tabindex="-1"></h2>
      <div class="reader-body"></div>`
    : `
      <div class="reader-bar">${backButton()}${toolButtons()}</div>
      <h1 class="reader-title" tabindex="-1"></h1>
      <div class="reader-body"></div>`;

  const titleEl = article.querySelector('.reader-title');
  const body = article.querySelector('.reader-body');
  const saveBtn = article.querySelector('[data-tool="save"]');
  const expandBtn = article.querySelector('[data-tool="expand"]');
  expandBtn?.addEventListener('click', () => onExpand());
  const setExpanded = (on) => {
    if (!expandBtn) return;
    expandBtn.setAttribute('aria-expanded', String(on));
    expandBtn.setAttribute('aria-label', t(on ? 'collapse' : 'expand'));
    expandBtn.title = t(on ? 'collapse' : 'expand');
    expandBtn.innerHTML = on ? icons.collapse : icons.expand;
  };

  // ---- text scale ----
  let scale = store.get('textScale');
  const applyScale = (announce) => {
    scale = Math.min(MAX, Math.max(MIN, scale));
    article.style.setProperty('--text-scale', scale.toFixed(3));
    titleEl.style.setProperty('--text-scale', scale.toFixed(3));
    store.set('textScale', scale);
    if (announce) toast(`${Math.round(scale * 100)}%`, 900);
  };
  applyScale(false);
  article.querySelector('[data-tool="smaller"]').addEventListener('click', () => {
    scale -= 0.1;
    applyScale(true);
  });
  article.querySelector('[data-tool="bigger"]').addEventListener('click', () => {
    scale += 0.1;
    applyScale(true);
  });

  // Pinch with two fingers (touch screens)
  let pinch = null;
  const dist = (e) => Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
  const onTouchStart = (e) => {
    if (e.touches.length === 2) pinch = { d: dist(e), s: scale };
  };
  const onTouchMove = (e) => {
    if (!pinch || e.touches.length !== 2) return;
    e.preventDefault();
    scale = pinch.s * (dist(e) / pinch.d);
    applyScale(true);
  };
  const onTouchEnd = (e) => {
    if (e.touches.length < 2) pinch = null;
  };
  // Trackpad pinch / Ctrl + mouse wheel (desktop). In a pane, only while the pointer is over it.
  const wheelTarget = pane ? article : window;
  const onWheel = (e) => {
    if (!e.ctrlKey) return;
    e.preventDefault();
    scale *= Math.exp(-e.deltaY * 0.01);
    applyScale(true);
  };
  article.addEventListener('touchstart', onTouchStart, { passive: true });
  article.addEventListener('touchmove', onTouchMove, { passive: false });
  article.addEventListener('touchend', onTouchEnd, { passive: true });
  wheelTarget.addEventListener('wheel', onWheel, { passive: false });

  // ---- bookmark ----
  const refreshSave = () => {
    const on = saved.has(key);
    saveBtn.setAttribute('aria-pressed', String(on));
    saveBtn.innerHTML = on ? icons.bookmarkFilled : icons.bookmark;
  };
  refreshSave();
  saveBtn.addEventListener('click', () => {
    const now = saved.toggle(key);
    refreshSave();
    popOnSave(saveBtn, now);
    onSaveChange?.(key, now);
  });

  // ---- content ----
  let alive = true;
  getTopic(key).then((item) => {
    if (!alive) return;
    if (!item) {
      titleEl.textContent = key;
      body.innerHTML = `<p class="empty">${esc(t('noResults'))}</p>`;
      return;
    }
    titleEl.innerHTML = highlight(item.h, query);
    body.innerHTML = paragraphs(item.t, query);
    onTitle?.(item.h);
    const mark = body.querySelector('mark');
    if (!mark) return;
    if (scroller) scroller.scrollTop = Math.max(0, mark.offsetTop - scroller.clientHeight / 3);
    else mark.scrollIntoView({ block: 'center' });
  });

  return {
    refreshSave,
    setExpanded,
    destroy() {
      alive = false;
      wheelTarget.removeEventListener('wheel', onWheel);
    },
  };
}

/** The full-screen reading page (phones and narrow windows). */
export function render(root, key) {
  root.innerHTML = `<article class="page reader"><div class="wrap"></div></article>`;
  // The scale variable is set on the inner element; the title and body inherit it from there.
  const reader = mountReader(root.querySelector('.reader .wrap'), key, {
    onTitle: (h) => {
      currentTitle = h;
      document.title = `${h} · ${t('app_name')}`;
    },
  });

  // On phones the plant's name sits in the green header, like the Android plant screen.
  const unplaceTitle = placeInHeader(root.querySelector('.reader-title'));

  return () => {
    currentTitle = '';
    unplaceTitle();
    reader.destroy();
  };
}
