// App shell: boot, hash router and global actions.
import { store } from './store.js';
import { loadUI, t, htmlLang } from './i18n.js';
import { loadContent } from './data.js';
import { applyTheme, applySeasonIcon } from './appearance.js';
import { maybeShowWhatsNew } from './whats-new.js';
import { initNav, renderNav, closeMenu } from './nav.js';
import { esc } from './ui.js';

import * as home from './pages/home.js';
import * as book from './pages/book.js';
import * as topic from './pages/topic.js';
import * as savedPage from './pages/saved.js';
import * as settings from './pages/settings.js';
import * as aboutApp from './pages/about-app.js';
import * as aboutUs from './pages/about-us.js';
import * as ai from './pages/ai.js';

const ROUTES = [
  [/^$/, home],
  [/^book\/(\d+)(?:\/(K\d+T\d+))?$/, book], // the optional key opens a plant in the desktop pane
  [/^topic\/(K\d+T\d+)$/, topic],
  [/^saved$/, savedPage],
  [/^settings$/, settings],
  [/^about-app$/, aboutApp],
  [/^about-us$/, aboutUs],
  [/^ai$/, ai],
];

const view = document.getElementById('view');
let cleanup = null;

// Paths visited in this tab, so the in-app back button knows whether
// there is an earlier screen to return to (otherwise it goes home).
const trail = JSON.parse(sessionStorage.getItem('kitaphana.trail') || '[]');
function track(path) {
  if (trail.length > 1 && trail[trail.length - 2] === path) trail.pop();
  else if (trail[trail.length - 1] !== path) trail.push(path);
  if (trail.length > 50) trail.splice(0, trail.length - 50);
  sessionStorage.setItem('kitaphana.trail', JSON.stringify(trail));
}

function currentPath() {
  return decodeURIComponent(location.hash.replace(/^#\/?/, '')).replace(/\/$/, '');
}

function render() {
  const path = currentPath();
  let page = null;
  let params = [];
  for (const [re, mod] of ROUTES) {
    const m = path.match(re);
    if (m) {
      page = mod;
      params = m.slice(1);
      break;
    }
  }
  if (!page) {
    location.replace('#/');
    return;
  }
  track(path);

  if (typeof cleanup === 'function') cleanup();
  cleanup = null;
  closeMenu();

  document.documentElement.lang = htmlLang();
  document.title = page.title ? `${page.title()} · ${t('app_name')}` : t('app_name');
  renderNav(path.split('/')[0]);

  view.className = `view page-${(path.split('/')[0] || 'home')}`;
  view.innerHTML = '';
  // fade_in / fade_out transition between screens
  view.classList.remove('fade-in');
  void view.offsetWidth;
  view.classList.add('fade-in');
  window.scrollTo(0, 0);
  cleanup = page.render(view, ...params) || null;
}

/** Re-render the current screen (after a language or theme change). */
export function rerender() {
  render();
}

function setupGlobalActions() {
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const action = btn.dataset.action;
    if (action === 'back') {
      if (trail.length > 1) history.back();
      else location.hash = '#/';
    }
  });
  window.addEventListener('hashchange', render);
}

/**
 * Opening screen (SplashActivity). It is already painted from index.html; this removes it once
 * it has played 3 s from page start and the app underneath is ready (never a half-built page).
 * A tap skips it. Returns a promise that settles when it is gone.
 */
function finishSplash() {
  const el = document.getElementById('splash');
  if (!el) return Promise.resolve();
  if (document.documentElement.classList.contains('no-splash')) {
    el.remove();
    return Promise.resolve();
  }
  const total = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1200 : 3000;
  return new Promise((resolve) => {
    const done = () => {
      clearTimeout(timer);
      el.classList.add('is-leaving');
      setTimeout(() => {
        el.remove();
        resolve();
      }, 400);
    };
    const timer = setTimeout(done, Math.max(0, total - performance.now()));
    el.addEventListener('click', done, { once: true });
  });
}

async function boot() {
  applyTheme();
  applySeasonIcon();
  await loadUI();
  initNav();
  setupGlobalActions();
  render();
  // Parse the 1.2 MB plant data only after the opening screen, so it never competes with it.
  const warm = () => loadContent().catch(() => {});
  finishSplash().then(maybeShowWhatsNew);
  finishSplash().then(() => ('requestIdleCallback' in window ? requestIdleCallback(warm, { timeout: 2000 }) : setTimeout(warm, 200)));

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
}

store.on('lang', () => {
  loadContent().catch(() => {});
  render();
});
store.on('theme', applyTheme);
store.on('seasonIcon', () => {
  applySeasonIcon();
  render();
});

boot().catch((err) => {
  console.error(err);
  view.innerHTML = `<p class="empty">Failed to start: ${esc(err.message)}</p>`;
});
