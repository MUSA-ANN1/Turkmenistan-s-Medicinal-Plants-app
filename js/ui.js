// Small UI helpers shared by the pages.
import { icons } from './icons.js';
import { t } from './i18n.js';
import { escapeHtml } from './data.js';

export const esc = escapeHtml;

export function debounce(fn, ms) {
  let id;
  const wrapped = (...args) => {
    clearTimeout(id);
    id = setTimeout(() => fn(...args), ms);
  };
  wrapped.cancel = () => clearTimeout(id);
  return wrapped;
}

/** Back link: browser history when there is in-app history, otherwise home. */
export const backButton = (label = t('back')) =>
  `<button class="back-link" type="button" data-action="back">${icons.back}${esc(label)}</button>`;

/** The one search field style. */
export function searchField({ id, value = '', placeholder = t('Gözle') }) {
  return `
    <label class="field">
      ${icons.search}
      <input id="${id}" type="search" autocomplete="off" spellcheck="false" enterkeyhint="search"
             placeholder="${esc(placeholder)}" aria-label="${esc(placeholder)}" value="${esc(value)}">
    </label>`;
}

// ---- Toast ----
let toastTimer;
export function toast(message, ms = 1600) {
  const el = document.getElementById('toast');
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), ms);
}

// ---- Modal (the Android PopupWindow with a dimmed background) ----
export function openModal(html, { onClose, className = '' } = {}) {
  const root = document.getElementById('modal-root');
  const wrap = document.createElement('div');
  wrap.className = 'modal-scrim';
  wrap.innerHTML = `<div class="modal ${className}" role="dialog" aria-modal="true">${html}</div>`;
  root.appendChild(wrap);
  const previouslyFocused = document.activeElement;
  requestAnimationFrame(() => wrap.classList.add('open'));

  const close = () => {
    if (!wrap.isConnected) return;
    document.removeEventListener('keydown', onKey);
    wrap.classList.remove('open');
    setTimeout(() => wrap.remove(), 180);
    previouslyFocused?.focus?.();
    onClose?.();
  };
  const onKey = (e) => {
    if (e.key === 'Escape') close();
  };
  document.addEventListener('keydown', onKey);
  wrap.addEventListener('click', (e) => {
    if (e.target === wrap) close();
  });
  const modal = wrap.firstElementChild;
  modal.querySelector('input, button, select, textarea')?.focus();
  return { el: modal, close };
}
