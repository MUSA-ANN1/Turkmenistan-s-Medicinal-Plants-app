// Settings (Settings.java): language, theme and the seasonal icon.
import { store } from '../store.js';
import { t, LANGS } from '../i18n.js';
import { icons } from '../icons.js';
import { esc, openModal } from '../ui.js';

export const title = () => t('settings');

export function render(root) {
  const theme = store.get('theme');
  const currentLang = LANGS.find((l) => l.code === store.get('lang')) || LANGS[0];
  root.innerHTML = `
    <div class="page"><div class="wrap">
      <div class="page-head"><h1>${esc(t('settings'))}</h1></div>

      <div class="settings-group">
        <h2 class="settings-heading">${esc(t('general'))}</h2>

        <button class="settings-row" type="button" id="language">
          <span class="settings-icon">${icons.globe}</span>
          <span class="settings-label">${esc(t('Diller'))}</span>
          <span class="settings-value">${esc(t(currentLang.nameKey))}</span>
          <span class="settings-value">${icons.chevron}</span>
        </button>

        <div class="settings-row">
          <span class="settings-label">${esc(t('theme'))}</span>
          <div class="segmented" role="radiogroup" aria-label="${esc(t('theme'))}">
            ${['system', 'light', 'dark']
              .map(
                (v) => `
              <label><input type="radio" name="theme" value="${v}" ${theme === v ? 'checked' : ''}>
              <span>${esc(t('theme' + v[0].toUpperCase() + v.slice(1)))}</span></label>`,
              )
              .join('')}
          </div>
        </div>

        <label class="settings-row check" for="season-icon">
          <span class="settings-label">Season Icon</span>
          <input id="season-icon" type="checkbox" ${store.get('seasonIcon') ? 'checked' : ''}>
        </label>
      </div>
    </div></div>`;

  root.querySelector('#language').addEventListener('click', showLanguagePopup);
  root.querySelector('#season-icon').addEventListener('change', (e) => store.set('seasonIcon', e.target.checked));
  root.querySelectorAll('input[name="theme"]').forEach((r) =>
    r.addEventListener('change', (e) => store.set('theme', e.target.value)),
  );
}

function showLanguagePopup() {
  const cur = store.get('lang');
  const { el, close } = openModal(`
    <h2 class="modal-title">${esc(t('Diller'))}</h2>
    <div class="modal-form" role="radiogroup">
      ${LANGS.map(
        (l) => `
        <label class="check"><input type="radio" name="lang" value="${l.code}" ${l.code === cur ? 'checked' : ''}>
        <span>${esc(t(l.nameKey))}</span></label>`,
      ).join('')}
    </div>`);
  el.querySelectorAll('input[name="lang"]').forEach((r) =>
    r.addEventListener('change', (e) => {
      close();
      store.set('lang', e.target.value); // re-renders the screen in the new language
    }),
  );
}
