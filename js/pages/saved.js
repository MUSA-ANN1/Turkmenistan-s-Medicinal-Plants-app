// Saved topics (Saved.java).
import { saved } from '../store.js';
import { t, lang } from '../i18n.js';
import { loadContent } from '../data.js';
import { renderCards } from '../cards.js';
import { icons } from '../icons.js';
import { esc } from '../ui.js';

export const title = () => t('saved');

export function render(root) {
  root.innerHTML = `
    <div class="page"><div class="wrap">
      <div class="page-head"><h1>${esc(t('saved'))}</h1></div>
      <div class="card-list" id="cards"></div>
      <p class="empty" id="saved-empty" hidden>${esc(t('emptySaved')).replace('{icon}', `<span class="inline-icon">${icons.bookmark}</span>`)}</p>
    </div></div>`;

  const list = root.querySelector('#cards');
  const empty = root.querySelector('#saved-empty');
  let alive = true;

  (async () => {
    const keys = saved.all();
    const cur = await loadContent();
    // Topics that are not translated into the current language are shown in Turkmen.
    const tm = lang() !== 'TM' && keys.some((k) => !cur.byKey.has(k)) ? await loadContent('TM') : null;
    if (!alive) return;
    const items = keys
      .map((k) => cur.byKey.get(k) || tm?.byKey.get(k))
      .filter(Boolean)
      .sort((a, b) => a.book - b.book || a.num - b.num);
    renderCards(list, items, '', async (key, nowSaved) => {
      if (nowSaved) return;
      const card = list.querySelector(`[data-key="${key}"]`);
      if (!card) return;
      await collapse(card);
      card.remove();
      empty.hidden = list.children.length > 0;
    });
    empty.hidden = items.length > 0;
  })();

  return () => {
    alive = false;
  };
}

/**
 * Takes an unsaved card out without the list snapping: it fades and settles (150ms),
 * then its space closes (200ms) so the cards below slide up. Height is the one
 * property with no transform equivalent here, as with an accordion.
 */
async function collapse(card) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const ease = getComputedStyle(document.documentElement).getPropertyValue('--ease').trim() || 'ease-out';
  const gap = parseFloat(getComputedStyle(card.parentElement).rowGap) || 0;
  card.style.pointerEvents = 'none';
  card.style.overflow = 'hidden';
  await card.animate(
    [{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(.98)' }],
    { duration: 150, easing: ease, fill: 'forwards' },
  ).finished;
  await card.animate(
    [
      { height: `${card.offsetHeight}px`, marginBottom: '0px' },
      { height: '0px', marginBottom: `${-gap}px`, paddingTop: '0px', paddingBottom: '0px', borderWidth: '0px' },
    ],
    { duration: 200, easing: ease, fill: 'forwards' },
  ).finished;
}
