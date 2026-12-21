// About the app (AboutApp.java).
import { t } from '../i18n.js';
import { esc } from '../ui.js';

export const title = () => t('about_app');

export function render(root) {
  root.innerHTML = `
    <div class="page"><div class="wrap">
      <div class="about-hero">
        <img class="about-flag" src="assets/img/baydak.jpg" alt="">
        <img class="about-author" src="assets/img/awtor.jpg" alt="Gurbanguly Berdimuhamedow">
        <img class="about-emblem" src="assets/img/gerp.png" alt="">
      </div>
      <div class="page-head"><h1>${esc(t('about_app'))}</h1></div>
      <div class="prose">${esc(t('about_app_ex'))}</div>
    </div></div>`;
}
