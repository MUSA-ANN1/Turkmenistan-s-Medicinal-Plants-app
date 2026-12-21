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

export const APP_ICON = 'assets/img/icon_app.png';
