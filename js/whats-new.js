// "What's new" popup: shown once whenever UPDATE_TEXT changes (MainActivity.CURRENT_UPDATE_TEXT).
import { store } from './store.js';
import { esc, openModal } from './ui.js';

const UPDATE_TITLE = 'Täze mümkinçilikler';
const UPDATE_TEXT = '1. 7-nji kitap goşuldy.\n2. Näsazlyklar düzedildi.\n3. Programma has-da çaltlandyryldy.';

export function maybeShowWhatsNew() {
  if (store.get('updateSeen') === UPDATE_TEXT) return;
  const { close } = openModal(
    `<h2 class="modal-title">${esc(UPDATE_TITLE)}</h2>
     <div class="modal-form">
       <p style="white-space:pre-line;margin:0 0 16px">${esc(UPDATE_TEXT)}</p>
       <button class="btn btn--primary" type="button" id="whats-new-ok">OK</button>
     </div>`,
    { onClose: () => store.set('updateSeen', UPDATE_TEXT) },
  );
  document.getElementById('whats-new-ok')?.addEventListener('click', close);
}
