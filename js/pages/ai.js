// TakykAI chat (AI_activity.java).
import { store } from '../store.js';
import { t } from '../i18n.js';
import { icons } from '../icons.js';
import { renderMarkdown } from '../markdown.js';
import { askAI } from '../ai-client.js';
import { esc, openModal } from '../ui.js';

export const title = () => 'TakykAI';

const SLOGANS = [
  'TakykAI,\nTiz, Takyk, Düşnükli jogaplar berýär.',
  'TakykAI,\nAkylly kömekçiňiz, hemişe taýyn.',
  'TakykAI,\nMaglumaty çalt tapyň, wagt ýitirmäň.',
  'TakykAI,\nSoragyňyz bar bolsa, TakykAI şu ýerde.',
  'TakykAI,\nBilim bilen güýçlendirilen kömekçi.',
  'TakykAI,\nHer soraga dogry jogap.',
];

const MODELS = [
  { id: 'gemini', icon: icons.sparkle, label: 'Gemini (Google)' },
  { id: 'qamar', icon: icons.moon, label: 'Qamar AI' },
];

const CACHE_LIMIT = 50;

// Emoji (and the joiners/variation selectors that glue them together) are removed from answers.
const EMOJI = /[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u{1F3FB}-\u{1F3FF}\u200D\uFE0F\u20E3]/gu;
const stripEmoji = (text) => text.replace(EMOJI, '').replace(/[ \t]{2,}/g, ' ');

export function render(root) {
  root.innerHTML = `
    <div class="ai-page">
      <div class="wrap ai-head">
        <h1>TakykAI ${icons.leaf}</h1>
        <button class="icon-btn" type="button" id="clear" aria-label="${esc(t('clearChat'))}" title="${esc(t('clearChat'))}">${icons.trash}</button>
      </div>
      <div class="chat" id="chat" aria-live="polite">
        <div class="slogan" id="slogan" aria-hidden="true"></div>
      </div>
      <form class="chat-input" id="chat-form">
        <div class="loading-bar" id="loading" hidden></div>
        <div class="chat-input-inner">
          <button class="icon-btn model-btn" type="button" id="model" aria-label="${esc(t('aiModel'))}" title="${esc(t('aiModel'))}"></button>
          <textarea id="question" rows="1" placeholder="${esc(t('aiHint'))}" aria-label="${esc(t('aiHint'))}"></textarea>
          <button class="btn btn--primary send-btn" type="submit" id="send" aria-label="Send">${icons.send}</button>
        </div>
      </form>
    </div>`;

  const chat = root.querySelector('#chat');
  const slogan = root.querySelector('#slogan');
  const form = root.querySelector('#chat-form');
  const input = root.querySelector('#question');
  const sendBtn = root.querySelector('#send');
  const loading = root.querySelector('#loading');
  const modelBtn = root.querySelector('#model');

  const timers = new Set();
  const later = (fn, ms) => {
    const id = setTimeout(() => {
      timers.delete(id);
      fn();
    }, ms);
    timers.add(id);
    return id;
  };
  const clearTimers = () => {
    timers.forEach(clearTimeout);
    timers.clear();
  };

  let messages = [];
  let sloganVisible = true;
  let typing = null; // { el, text, finish }
  let alive = true;

  // ---- model selector ----
  const paintModel = () => {
    const m = MODELS.find((x) => x.id === store.get('aiModel')) || MODELS[0];
    modelBtn.innerHTML = m.icon;
    modelBtn.title = `${t('aiModel')}: ${m.label}`;
  };
  paintModel();
  modelBtn.addEventListener('click', () => {
    const cur = store.get('aiModel');
    const { el, close } = openModal(`
      <h2 class="modal-title">${esc(t('aiModel'))}</h2>
      <div class="modal-form" role="radiogroup">
        ${MODELS.map(
          (m) => `<label class="check"><input type="radio" name="model" value="${m.id}" ${m.id === cur ? 'checked' : ''}><span class="model-option">${m.icon}${m.label}</span></label>`,
        ).join('')}
        <button class="btn btn--secondary" type="button" data-close>${esc(t('close'))}</button>
      </div>`);
    el.querySelector('[data-close]').addEventListener('click', close);
    el.querySelectorAll('input[name="model"]').forEach((r) =>
      r.addEventListener('change', (e) => {
        store.set('aiModel', e.target.value);
        paintModel();
        close();
      }),
    );
  });

  // ---- slogan typing loop ----
  let sloganIndex = 0;
  function animateSlogan() {
    if (!sloganVisible) return;
    const full = SLOGANS[sloganIndex];
    const hasDot = full.endsWith('.');
    const body = hasDot ? full.slice(0, -1) : full;
    let i = 0;
    const step = () => {
      if (!sloganVisible) return;
      if (i <= body.length) {
        slogan.textContent = body.slice(0, i++);
        later(step, 40);
      } else if (hasDot) blinkDot(body, 0);
      else nextSlogan();
    };
    step();
  }
  function blinkDot(body, count) {
    if (!sloganVisible) return;
    if (count >= 3) {
      slogan.textContent = body + '.';
      nextSlogan();
      return;
    }
    slogan.textContent = body;
    later(() => {
      if (!sloganVisible) return;
      slogan.textContent = body + '.';
      later(() => blinkDot(body, count + 1), 600);
    }, 600);
  }
  function nextSlogan() {
    later(() => {
      sloganIndex = (sloganIndex + 1) % SLOGANS.length;
      animateSlogan();
    }, 800);
  }
  animateSlogan();

  function hideSlogan() {
    if (!sloganVisible) return;
    sloganVisible = false;
    clearTimers();
    slogan.classList.add('fade-out');
    later(() => slogan.remove(), 400);
    // restore the cached conversation
    messages = store.get('chat');
    messages.forEach((m) => chat.appendChild(bubble(m)));
    scrollDown();
  }

  // ---- messages ----
  function bubble(m) {
    const el = document.createElement('div');
    el.className = `msg ${m.isUser ? 'msg-user' : 'msg-ai'}${m.error ? ' msg-error' : ''}`;
    if (m.isUser) el.textContent = m.text;
    else if (m.error) el.innerHTML = `${icons.alert}<span>${esc(stripEmoji(m.text).trim())}</span>`;
    else el.innerHTML = renderMarkdown(stripEmoji(m.text));
    return el;
  }

  function scrollDown() {
    chat.scrollTop = chat.scrollHeight;
  }

  function saveCache() {
    store.set('chat', messages.slice(-CACHE_LIMIT));
  }

  function typeOut(el, text) {
    typing?.finish();
    let i = 0;
    const finish = () => {
      clearTimeout(typing?.timer);
      el.innerHTML = renderMarkdown(text);
      typing = null;
      scrollDown();
    };
    typing = { finish };
    const stick = () => chat.scrollHeight - chat.scrollTop - chat.clientHeight < 40;
    const step = () => {
      if (!alive || !typing) return;
      if (i >= text.length) return finish();
      i = Math.min(text.length, i + 2);
      const atBottom = stick();
      el.innerHTML = renderMarkdown(text.slice(0, i));
      if (atBottom) scrollDown();
      typing.timer = setTimeout(step, 15);
    };
    el.addEventListener('click', () => typing?.finish(), { once: true });
    step();
  }

  function addMessage(text, isUser, animate = false, error = false) {
    const m = error ? { text, isUser, error } : { text, isUser };
    messages.push(m);
    const el = bubble(animate ? { ...m, text: '' } : m);
    chat.appendChild(el);
    scrollDown();
    saveCache();
    if (animate) typeOut(el, text);
  }

  // ---- input ----
  const autosize = () => {
    input.style.height = 'auto';
    input.style.height = Math.min(input.scrollHeight, 140) + 'px';
  };
  input.addEventListener('input', autosize);
  input.addEventListener('focus', hideSlogan);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      form.requestSubmit();
    }
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const query = input.value.trim();
    if (!query || sendBtn.disabled) return;
    hideSlogan();
    addMessage(query, true);
    input.value = '';
    autosize();
    loading.hidden = false;
    sendBtn.disabled = true;
    let answer;
    let failed = false;
    try {
      answer = stripEmoji(await askAI(store.get('aiModel'), messages)).trim();
      if (!answer) {
        answer = t('aiEmpty');
        failed = true;
      }
    } catch (err) {
      console.warn('AI error:', err);
      answer = t('aiError');
      failed = true;
    }
    if (!alive) return;
    loading.hidden = true;
    sendBtn.disabled = false;
    addMessage(answer, false, !failed, failed);
  });

  root.querySelector('#clear').addEventListener('click', () => {
    hideSlogan();
    typing?.finish();
    messages = [];
    saveCache();
    chat.querySelectorAll('.msg').forEach((el) => el.remove());
  });

  return () => {
    alive = false;
    sloganVisible = false;
    clearTimers();
    if (typing) clearTimeout(typing.timer);
  };
}
