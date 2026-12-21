// Topic list of one book (ici.java): search + filter popup + saveable cards.
// On wide screens the chosen plant opens in a reader pane on the right instead of a new screen.
import { store } from '../store.js';
import { t, tf } from '../i18n.js';
import { loadContent, normalize, roman } from '../data.js';
import { renderCards } from '../cards.js';
import { icons } from '../icons.js';
import { backButton, searchField, debounce, esc, openModal } from '../ui.js';
import { mountReader } from './topic.js';
import { placeSearchInHeader } from '../nav.js';

let currentTitle = '';
export const title = () => currentTitle || t('Kitaplar');

/** Wide enough for the list and a reader side by side (must match the CSS breakpoint). */
export const SPLIT_QUERY = '(min-width: 1100px)';

export function render(root, bookId, topicKey) {
  const id = Number(bookId);
  const split = window.matchMedia(SPLIT_QUERY);

  // A plant link opened on a narrow screen goes to the full-screen reader.
  if (topicKey && !split.matches) {
    location.replace(`#/topic/${topicKey}`);
    return;
  }

  currentTitle = `${t('book')} ${roman(id)}`;
  document.title = `${currentTitle} · ${t('app_name')}`;
  root.innerHTML = `
    <div class="page"><div class="wrap">
      ${backButton(t('allBooks'))}
      <div class="page-head">
        <h1>${esc(currentTitle)}</h1>
        <p id="book-count">&nbsp;</p>
      </div>
      <div class="book-split">
        <div class="book-list">
          <div class="search-row">
            ${searchField({ id: 'book-search', value: store.get('search') })}
            <button class="icon-btn" type="button" id="book-search-filter" aria-label="${esc(t('Boýunça_süzüň'))}" title="${esc(t('Boýunça_süzüň'))}">${icons.filter}</button>
          </div>
          <div class="card-list" id="cards" aria-live="polite"></div>
          <p class="empty" id="book-empty" hidden></p>
        </div>
        <aside class="reader-pane" aria-label="${esc(t('Tema'))}">
          <div class="reader-pane-scroll" id="pane-scroll">
            <p class="pane-empty" id="pane-empty">${esc(t('choosePlant'))}</p>
            <div class="reader pane-reader" id="pane-reader" hidden></div>
          </div>
        </aside>
      </div>
    </div></div>`;

  const input = root.querySelector('#book-search');
  const list = root.querySelector('#cards');
  const empty = root.querySelector('#book-empty');
  const paneScroll = root.querySelector('#pane-scroll');
  const paneEmpty = root.querySelector('#pane-empty');
  const paneReader = root.querySelector('#pane-reader');
  let items = [];
  let alive = true;
  let selected = null; // key of the plant open in the pane
  let reader = null;

  function markSelected() {
    list.querySelectorAll('.topic-card').forEach((card) => {
      const on = card.dataset.key === selected;
      card.classList.toggle('is-selected', on);
      card.querySelector('.topic-card-link').toggleAttribute('aria-current', on);
    });
  }

  function syncCardSave(key, nowSaved) {
    const btn = list.querySelector(`[data-save="${key}"]`);
    if (!btn) return;
    btn.setAttribute('aria-pressed', String(nowSaved));
    btn.innerHTML = nowSaved ? icons.bookmarkFilled : icons.bookmark;
  }

  // ---- expand the pane over the page (desktop) ----
  const pane = root.querySelector('.reader-pane');
  let expanded = false;
  let busy = false; // a zoom is running
  let backdrop = null;
  const OPEN_MS = 420;
  const CLOSE_MS = 340;
  // Cubic ease-in-out: y = x³ on the way in, mirrored on the way out, so the zoom starts and lands softly.
  const easeIO = () => getComputedStyle(document.documentElement).getPropertyValue('--ease-io').trim() || 'cubic-bezier(.65, 0, .35, 1)';
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  /** Transform that makes an element laid out at `to` look like it sits at `from`. */
  const invert = (from, to) =>
    `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width}, ${from.height / to.height})`;

  function lockScroll(on) {
    const html = document.documentElement;
    if (on) {
      const bar = window.innerWidth - html.clientWidth; // keep the page from shifting when the scrollbar hides
      html.style.overflow = 'hidden';
      document.body.style.paddingRight = bar ? `${bar}px` : '';
    } else {
      html.style.overflow = '';
      document.body.style.paddingRight = '';
    }
  }

  const onKey = (e) => {
    if (e.key === 'Escape' && expanded) {
      e.preventDefault();
      collapse();
    }
  };

  async function expand() {
    if (busy || expanded || !split.matches) return;
    busy = true;
    const first = pane.getBoundingClientRect();
    lockScroll(true);
    backdrop = document.createElement('div');
    backdrop.className = 'pane-backdrop';
    backdrop.addEventListener('click', collapse);
    document.body.appendChild(backdrop);
    pane.classList.add('is-expanded');
    const last = pane.getBoundingClientRect();
    expanded = true;
    reader?.setExpanded(true);
    document.addEventListener('keydown', onKey);
    if (!reduced()) {
      const opts = { duration: OPEN_MS, easing: easeIO() };
      backdrop.animate([{ opacity: 0 }, { opacity: 1 }], opts);
      await pane.animate([{ transformOrigin: '0 0', transform: invert(first, last) }, { transformOrigin: '0 0', transform: 'none' }], opts).finished.catch(() => {});
    }
    busy = false;
  }

  async function collapse() {
    if (busy || !expanded) return;
    busy = true;
    const first = pane.getBoundingClientRect();
    pane.classList.remove('is-expanded');
    pane.classList.add('is-collapsing'); // stays above the backdrop while it flies home
    const last = pane.getBoundingClientRect();
    expanded = false;
    reader?.setExpanded(false);
    document.removeEventListener('keydown', onKey);
    if (!reduced()) {
      const opts = { duration: CLOSE_MS, easing: easeIO() };
      backdrop?.animate([{ opacity: 1 }, { opacity: 0 }], { ...opts, fill: 'forwards' });
      await pane.animate([{ transformOrigin: '0 0', transform: invert(first, last) }, { transformOrigin: '0 0', transform: 'none' }], opts).finished.catch(() => {});
    }
    pane.classList.remove('is-collapsing');
    backdrop?.remove();
    backdrop = null;
    lockScroll(false);
    busy = false;
  }

  function select(key, { focus = true } = {}) {
    if (!split.matches) return;
    reader?.destroy();
    selected = key;
    paneEmpty.hidden = true;
    paneReader.hidden = false;
    paneScroll.scrollTop = 0;
    reader = mountReader(paneReader, key, {
      pane: true,
      query: input.value.trim(),
      scroller: paneScroll,
      onSaveChange: syncCardSave,
      onTitle: () => focus && paneReader.querySelector('.reader-title')?.focus({ preventScroll: true }),
      onExpand: () => (expanded ? collapse() : expand()),
    });
    // a quick crossfade so swapping plants doesn't flash
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      paneReader.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150, easing: 'cubic-bezier(.2, .8, .2, 1)' });
    }
    markSelected();
    // keep the address in step (no new history entry, no re-render)
    history.replaceState(history.state, '', `#/book/${id}/${key}`);
  }

  function apply() {
    const q = normalize(input.value);
    const { header, topic, key } = store.get('filters');
    const shown = q ? items.filter((it) => (header && it.nh.includes(q)) || (topic && it.nt.includes(q)) || (key && it.nk.includes(q))) : items;
    renderCards(list, shown, input.value.trim(), (k, nowSaved) => {
      if (k === selected) reader?.refreshSave();
    });
    markSelected();
    empty.hidden = shown.length > 0;
    empty.textContent = items.length ? t('noResults') : t('emptyBook');
  }

  // On wide screens a plant opens in the pane; on narrow ones the link navigates as usual.
  list.addEventListener('click', (e) => {
    const link = e.target.closest('.topic-card-link');
    if (!link || !split.matches || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    select(link.closest('.topic-card').dataset.key);
  });

  loadContent()
    .then(({ list: all }) => {
      if (!alive) return;
      items = all.filter((it) => it.book === id);
      root.querySelector('#book-count').textContent = items.length ? tf('topicsCount', { n: items.length }) : '';
      apply();
      if (topicKey && items.some((it) => it.key === topicKey)) select(topicKey, { focus: false });
    })
    .catch((err) => {
      empty.hidden = false;
      empty.textContent = err.message;
    });

  const onInput = debounce(() => {
    store.set('search', input.value);
    apply();
  }, 120);
  input.addEventListener('input', onInput);
  root.querySelector('#book-search-filter').addEventListener('click', () => showFilterPopup(apply));
  const unplaceSearch = placeSearchInHeader(root.querySelector('.book-list .search-row'));

  return () => {
    currentTitle = '';
    alive = false;
    if (expanded || backdrop) {
      backdrop?.remove();
      lockScroll(false);
      document.removeEventListener('keydown', onKey);
    }
    reader?.destroy();
    onInput.cancel();
    store.set('search', input.value);
    unplaceSearch();
  };
}

function showFilterPopup(onApply) {
  const f = store.get('filters');
  const box = (name, label) => `
    <label class="check"><input type="checkbox" name="${name}" ${f[name] ? 'checked' : ''}><span>${esc(label)}</span></label>`;
  const { el, close } = openModal(`
    <h2 class="modal-title">${esc(t('Boýunça_süzüň'))}</h2>
    <form class="modal-form">
      ${box('header', t('Temaň_ady'))}
      ${box('topic', t('Tema'))}
      ${box('key', t('Temaň_belgisi'))}
      <button class="btn btn--primary" type="submit">${esc(t('Bolýar'))}</button>
    </form>`);
  el.querySelector('form').addEventListener('submit', (e) => {
    e.preventDefault();
    const form = e.target;
    store.set('filters', {
      header: form.header.checked,
      topic: form.topic.checked,
      key: form.key.checked,
    });
    onApply();
    close();
  });
}
