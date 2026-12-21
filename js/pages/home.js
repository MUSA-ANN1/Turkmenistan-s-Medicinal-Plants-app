// Home (MainActivity): all books, TakykAI band, footer.
import { store } from '../store.js';
import { t, tf } from '../i18n.js';
import { BOOKS, loadContent, normalize, roman } from '../data.js';
import { renderCards } from '../cards.js';
import { icons } from '../icons.js';
import { esc, searchField, debounce } from '../ui.js';
import { APP_ICON } from '../appearance.js';
import { SPLIT_QUERY } from './book.js';
import { placeSearchInHeader } from '../nav.js';

const RESULT_LIMIT = 50;

export const title = () => t('Kitaplar');

export function render(root) {
  const footerLinks = [['', 'Kitaplar'], ['saved', 'saved'], ['ai', null], ['settings', 'settings'], ['about-app', 'about_app'], ['about-us', 'about_us']];
  root.innerHTML = `
    <section class="page" id="books" aria-labelledby="books-h">
      <div class="wrap">
        <div class="page-head home-head">
          <h1 id="books-h">${esc(t('Kitaplar'))}</h1>
          <form class="home-search" role="search" id="home-search-form">
            ${searchField({ id: 'home-search', value: store.get('search'), placeholder: t('searchHint') })}
          </form>
        </div>
        <div class="results" id="results" hidden aria-live="polite">
          <p class="results-meta" id="results-meta"></p>
          <div class="card-list" id="result-cards"></div>
        </div>
        <div class="book-grid" id="book-grid">
          ${BOOKS.map(
            (b, i) => `
            <a class="book" href="#/book/${b.id}" style="--i: ${Math.min(i, 11)}">
              <img src="${b.cover}" alt="${esc(t('book'))} ${roman(b.id)}" width="459" height="651"${i < 6 ? '' : ' loading="lazy"'}>
            </a>`,
          ).join('')}
        </div>
      </div>
    </section>

    <section class="band" aria-labelledby="ai-band-h">
      <div class="wrap">
        <h2 id="ai-band-h">${esc(t('aiBandTitle'))}</h2>
        <p>${esc(t('aiBandLead'))}</p>
        <a class="btn" href="#/ai">${esc(t('aiBandButton'))}${icons.arrow}</a>
      </div>
    </section>

    <footer class="site-footer">
      <div class="wrap">
        <div class="footer-top">
          <a class="brand" href="#/"><img src="${APP_ICON}" alt="" width="32" height="32"><span>${esc(t('shortName'))}</span></a>
          <nav class="footer-nav" aria-label="${esc(t('menu'))}">
            ${footerLinks.map(([r, k]) => `<a class="nav-link" href="#/${r}">${esc(k ? t(k) : 'TakykAI')}</a>`).join('')}
          </nav>
        </div>
      </div>
    </footer>`;

  // The covers stagger in once a visit; coming back home later shows them at once.
  if (!sessionStorage.getItem('kitaphana.booksIn')) {
    sessionStorage.setItem('kitaphana.booksIn', '1');
    root.querySelector('.book-grid').classList.add('books-enter');
  }

  // ---- search across every plant in every book ----
  const input = root.querySelector('#home-search');
  const grid = root.querySelector('#book-grid');
  const results = root.querySelector('#results');
  const meta = root.querySelector('#results-meta');
  const cards = root.querySelector('#result-cards');
  let alive = true;

  async function apply() {
    const raw = input.value.trim();
    const q = normalize(raw);
    if (!q) {
      results.hidden = true;
      grid.hidden = false;
      return;
    }
    const { list } = await loadContent();
    if (!alive || normalize(input.value.trim()) !== q) return; // a newer keystroke won
    const matches = list.filter((it) => it.nh.includes(q) || it.nt.includes(q));
    grid.hidden = true;
    results.hidden = false;
    meta.textContent = matches.length
      ? tf('resultsCount', { n: matches.length }) + (matches.length > RESULT_LIMIT ? ' ' + tf('resultsMore', { n: RESULT_LIMIT }) : '')
      : t('noResults');
    renderCards(cards, matches.slice(0, RESULT_LIMIT), raw);
  }

  // On wide screens a result opens inside its book, in the reader pane.
  cards.addEventListener('click', (e) => {
    const link = e.target.closest('.topic-card-link');
    if (!link || !window.matchMedia(SPLIT_QUERY).matches || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    const key = link.closest('.topic-card').dataset.key;
    location.hash = `#/book/${key.match(/^K(\d+)/)[1]}/${key}`;
  });

  const onInput = debounce(() => {
    store.set('search', input.value);
    apply();
  }, 120);
  input.addEventListener('input', onInput);
  root.querySelector('#home-search-form').addEventListener('submit', (e) => {
    e.preventDefault();
    onInput.cancel();
    store.set('search', input.value);
    apply();
    input.blur(); // closes the phone keyboard so the results are visible
  });
  apply();
  const unplaceSearch = placeSearchInHeader(root.querySelector('#home-search-form'));

  return () => {
    alive = false;
    onInput.cancel();
    store.set('search', input.value);
    unplaceSearch();
  };
}
