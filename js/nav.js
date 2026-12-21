// Site header and navigation.
// Desktop: a top bar with the logo and nav words.
// Phone/tablet (≤960px): the Android layout — a green header with only the burger at the top-left
// (and the page's search inside it, like activity_main.xml), and a NavigationView-style drawer
// that slides in from the left with the round app icon and name on top.
import { t } from './i18n.js';
import { esc } from './ui.js';
import { icons } from './icons.js';
import { APP_ICON } from './appearance.js';

// Desktop top bar
const ITEMS = [
  { route: '', key: 'Kitaplar' },
  { route: 'saved', key: 'saved' },
  { route: 'ai', key: 'TakykAI', label: 'TakykAI' },
  { route: 'settings', key: 'settings' },
  { route: 'about-app', key: 'about_app' },
  { route: 'about-us', key: 'about_us' },
];
// Phone drawer: drawer_menu.xml, same order and the same divider before the "about" group
const DRAWER_ITEMS = [
  { route: '', key: 'home' },
  { route: 'settings', key: 'settings' },
  { route: 'saved', key: 'saved' },
  { divider: true },
  { route: 'about-app', key: 'about_app' },
  { route: 'about-us', key: 'about_us' },
];

export const PHONE_QUERY = '(max-width: 960px)';

// Which nav item a route belongs to (a book and a topic sit under "Books").
const SECTION = { book: '', topic: '' };

let header, drawer, scrim, menuBtn, aiFab;

export function initNav() {
  header = document.getElementById('site-header');
  drawer = document.getElementById('sheet');
  drawer.classList.add('drawer');
  scrim = document.createElement('div');
  scrim.className = 'drawer-scrim';
  document.body.appendChild(scrim);
  scrim.addEventListener('click', closeMenu);
  // AI floating button (phones), like btn_ai on the Android main screen
  aiFab = document.createElement('a');
  aiFab.className = 'ai-fab';
  aiFab.href = '#/ai';
  aiFab.innerHTML = icons.chat;
  document.body.appendChild(aiFab);
  drawer.addEventListener('click', (e) => {
    if (e.target.closest('a')) closeMenu();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && drawer.classList.contains('open')) {
      closeMenu();
      menuBtn?.focus();
    }
  });
  window.matchMedia(PHONE_QUERY).addEventListener('change', (m) => !m.matches && closeMenu());
  // The phone header grows with what it holds (a search, a plant name): keep the page just below it.
  new ResizeObserver(() => {
    document.documentElement.style.setProperty('--header-h', `${header.getBoundingClientRect().height}px`);
  }).observe(header);
}

const label = (it) => it.label || t(it.key);

export function renderNav(route) {
  const active = route in SECTION ? SECTION[route] : route;
  aiFab.setAttribute('aria-label', 'TakykAI');
  aiFab.title = 'TakykAI';
  aiFab.classList.toggle('is-hidden', route === 'ai'); // no button to the page you are on
  aiFab.inert = route === 'ai';
  const link = (it, cls) =>
    `<a class="${cls}" href="#/${it.route}"${it.route === active ? ' aria-current="page"' : ''}>${esc(label(it))}</a>`;

  header.innerHTML = `
    <div class="wrap">
      <a class="skip-link" href="#view">${esc(t('skip'))}</a>
      <button class="icon-btn menu-btn" type="button" aria-expanded="false" aria-controls="sheet" aria-label="${esc(t('menu'))}">${icons.burger}</button>
      <a class="brand" href="#/" aria-label="${esc(t('app_name'))}">
        <img src="${APP_ICON}" alt="" width="32" height="32"><span>${esc(t('shortName'))}</span>
      </a>
      <nav class="site-nav" aria-label="${esc(t('menu'))}">${ITEMS.map((it) => link(it, 'nav-link')).join('')}</nav>
      <div class="header-search" id="header-search"></div>
    </div>`;

  drawer.innerHTML = `
    <div class="drawer-header">
      <img class="drawer-logo" src="${APP_ICON}" alt="">
      <span class="drawer-title">${esc(t('app_name'))}</span>
    </div>
    <nav class="drawer-nav" aria-label="${esc(t('menu'))}">
      ${DRAWER_ITEMS.map((it) => (it.divider ? '<hr>' : link(it, ''))).join('')}
    </nav>`;

  menuBtn = header.querySelector('.menu-btn');
  menuBtn.addEventListener('click', () => (drawer.classList.contains('open') ? closeMenu() : openMenu()));
  header.querySelector('.skip-link').addEventListener('click', (e) => {
    e.preventDefault();
    document.getElementById('view').focus();
  });
}

/**
 * On phones the element (a page's search, a plant's name) goes into the green header, as in the
 * Android app; on wider screens it stays where the page put it. Returns a cleanup function.
 */
export function placeInHeader(el) {
  const slot = document.getElementById('header-search');
  const phone = window.matchMedia(PHONE_QUERY);
  const marker = document.createComment('search');
  el.before(marker);
  const place = () => {
    if (phone.matches) {
      slot.appendChild(el);
      document.body.classList.add('has-header-search');
    } else {
      marker.after(el);
      document.body.classList.remove('has-header-search');
    }
  };
  place();
  phone.addEventListener('change', place);
  return () => {
    phone.removeEventListener('change', place);
    document.body.classList.remove('has-header-search');
    if (slot.contains(el)) el.remove();
  };
}

function openMenu() {
  drawer.classList.add('open');
  scrim.classList.add('open');
  drawer.inert = false;
  menuBtn.setAttribute('aria-expanded', 'true');
  document.documentElement.style.overflow = 'hidden';
  drawer.querySelector('a')?.focus();
}

export function closeMenu() {
  if (!drawer) return;
  drawer.classList.remove('open');
  scrim?.classList.remove('open');
  drawer.inert = true;
  menuBtn?.setAttribute('aria-expanded', 'false');
  document.documentElement.style.overflow = '';
}

export const placeSearchInHeader = placeInHeader;
