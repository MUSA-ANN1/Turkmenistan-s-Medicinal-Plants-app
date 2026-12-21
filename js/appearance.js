// Theme (light/dark).
import { store } from './store.js';

const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');

export function applyTheme() {
  const pref = store.get('theme');
  const dark = pref === 'dark' || (pref === 'system' && darkQuery.matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  const green = getComputedStyle(document.documentElement).getPropertyValue('--green').trim();
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', green || '#567D5D');
}
darkQuery.addEventListener('change', applyTheme);

const DEFAULT_ICON = 'assets/img/icon_app.png';
/** The icon shown in the header, drawer, opening screen and browser tab (a live binding). */
export let APP_ICON = DEFAULT_ICON;

/** Ramadan is month 9 of the Islamic calendar (SeasonIconWorker.java). */
function isRamadan(date) {
  try {
    const part = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { month: 'numeric' })
      .formatToParts(date)
      .find((p) => p.type === 'month');
    return part?.value === '9';
  } catch {
    return false;
  }
}

/** Seasonal icon name: Ramadan first, then winter (Dec-Feb), spring, summer, autumn. */
export function seasonIconFor(date = new Date()) {
  if (isRamadan(date)) return 'r';
  const m = date.getMonth();
  if (m === 11 || m <= 1) return 'w';
  if (m <= 4) return 's';
  if (m <= 7) return 'su';
  return 'a';
}

/** Applies the "Season Icon" setting to the tab icon and the opening-screen logo. */
export function applySeasonIcon() {
  APP_ICON = store.get('seasonIcon') ? `assets/img/icon_app_${seasonIconFor()}.png` : DEFAULT_ICON;
  document.getElementById('favicon')?.setAttribute('href', APP_ICON);
  document.querySelector('link[rel="apple-touch-icon"]')?.setAttribute('href', APP_ICON);
  const logo = document.querySelector('#splash .splash-logo img');
  if (logo && logo.getAttribute('src') !== APP_ICON) logo.setAttribute('src', APP_ICON);
  document.querySelectorAll('img[data-app-icon]').forEach((img) => img.setAttribute('src', APP_ICON));
}
