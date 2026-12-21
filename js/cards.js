// Topic cards (item_card.xml + CardAdapter).
import { icons } from './icons.js';
import { highlight, snippet } from './data.js';
import { saved } from './store.js';
import { t } from './i18n.js';
import { esc } from './ui.js';

function card(item, query) {
  const isSaved = saved.has(item.key);
  return `
    <article class="topic-card" data-key="${item.key}">
      <a class="topic-card-link" href="#/topic/${item.key}">
        <h2 class="topic-card-title">${highlight(item.h, query)}</h2>
        <p class="topic-card-text">${snippet(item.t, query)}</p>
      </a>
      <div class="topic-card-foot">
        <button class="icon-btn save-btn" type="button" data-save="${item.key}" aria-pressed="${isSaved}"
                aria-label="${esc(t('save'))}" title="${esc(t('save'))}">
          ${isSaved ? icons.bookmarkFilled : icons.bookmark}
        </button>
      </div>
    </article>`;
}

/** A short pop on the filled bookmark, only at the moment something is saved. */
export function popOnSave(btn, nowSaved) {
  btn.classList.remove('pop');
  if (!nowSaved) return;
  void btn.offsetWidth; // restart the animation on quick repeat taps
  btn.classList.add('pop');
  btn.addEventListener('animationend', () => btn.classList.remove('pop'), { once: true });
}

/** Renders `items` into `container`; `onToggle(key, nowSaved)` runs after a bookmark change. */
export function renderCards(container, items, query = '', onToggle) {
  container.innerHTML = items.map((it) => card(it, query)).join('');
  container._onToggle = onToggle;
  if (container.dataset.bound) return;
  container.dataset.bound = '1';
  container.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-save]');
    if (!btn) return;
    e.preventDefault();
    const key = btn.dataset.save;
    const now = saved.toggle(key);
    btn.setAttribute('aria-pressed', String(now));
    btn.innerHTML = now ? icons.bookmarkFilled : icons.bookmark;
    popOnSave(btn, now);
    container._onToggle?.(key, now);
  });
}
