// About us (AboutUs.java): description + team cards.
import { t } from '../i18n.js';
import { icons } from '../icons.js';
import { esc } from '../ui.js';

export const title = () => t('about_us');

const TEAM = [
  { img: 'moses.png', name: 'Musa Annagulyýew', roles: ['Android Software Engineer', 'UI/UX designer'], github: 'MUSA-ANN1', link: true },
  { img: 'surai.png', name: 'Suraý Annagulyýewa', roles: ['Creative UI / UX Designer', 'Visual Design Architect'] },
  { img: 'smile.png', name: 'Ysmaýyl Mämmetgeldiýew', roles: ['Network & Systems Engineer', 'Infrastructure Specialist'], github: 'smile-web-tech' },
];

export function render(root) {
  const linkify = (s) =>
    esc(s)
      .replace(/([\w.+-]+@[\w-]+\.[\w.]+)/g, '<a href="mailto:$1">$1</a>')
      .replace(/(\+993[\d ]+\d)/g, (m) => `<a href="tel:${m.replace(/\s/g, '')}">${m}</a>`);

  root.innerHTML = `
    <div class="page"><div class="wrap">
      <div class="page-head"><h1>${esc(t('about_us'))}</h1></div>
      <div class="prose">${linkify(t('about_us_ex'))}</div>
      <div class="team">
        ${TEAM.map(
          (p) => `
          <div class="team-card">
            <img src="assets/img/${p.img}" alt="${esc(p.name)}" loading="lazy">
            <div class="team-name">${esc(p.name)}</div>
            <ul class="team-roles">${p.roles.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>
            ${
              p.github
                ? p.link
                  ? `<a class="team-gh" href="https://github.com/${p.github}" target="_blank" rel="noopener noreferrer">${icons.github}${p.github}</a>`
                  : `<span class="team-gh">${icons.github}${p.github}</span>`
                : ''
            }
          </div>`,
        ).join('')}
      </div>
    </div></div>`;
}
