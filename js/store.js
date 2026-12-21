// Persistent settings, the web counterpart of the Android app's SharedPreferences.
const PREFIX = 'kitaphana.';

const DEFAULTS = {
  lang: 'TM',                                   // language_prefs/current_language
  search: '',                                   // search_prefs/saved_search_text
  filters: { header: true, topic: true, key: true }, // filter_prefs
  saved: [],                                    // saved_topics/saved_keys
  textScale: 1,                                 // ui_prefs/text_scale
  theme: 'system',                              // system | light | dark
  aiModel: 'gemini',                            // model_prefs/selected_model
  chat: [],                                     // chat_cache/messages
  seasonIcon: false,                            // auto_season_icon
  updateSeen: '',                               // update_prefs/last_seen_update_text
};

const listeners = new Map();

function read(key) {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw === null ? structuredClone(DEFAULTS[key]) : JSON.parse(raw);
  } catch {
    return structuredClone(DEFAULTS[key]);
  }
}

export const store = {
  get(key) {
    return read(key);
  },
  set(key, value) {
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify(value));
    } catch {
      /* storage full or disabled: keep working in memory-less mode */
    }
    (listeners.get(key) || []).forEach((fn) => fn(value));
  },
  on(key, fn) {
    if (!listeners.has(key)) listeners.set(key, []);
    listeners.get(key).push(fn);
    return () => listeners.set(key, listeners.get(key).filter((f) => f !== fn));
  },
};

// ---- Saved topics (SaveManager) ----
export const saved = {
  has(key) {
    return store.get('saved').includes(key);
  },
  toggle(key) {
    const list = store.get('saved');
    const i = list.indexOf(key);
    if (i >= 0) list.splice(i, 1);
    else list.push(key);
    store.set('saved', list);
    return i < 0;
  },
  all() {
    return store.get('saved');
  },
};
