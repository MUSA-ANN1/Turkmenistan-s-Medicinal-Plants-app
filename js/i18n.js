// UI strings. Most come from the Android strings.xml (data/ui.json);
// labels that were hard-coded or are new in the web version live in EXTRA.
import { store } from './store.js';

export const LANGS = [
  { code: 'TM', html: 'tk', nameKey: 'Türkmen_dili' },
  { code: 'EN', html: 'en', nameKey: 'Iňlis_dili' },
  { code: 'RU', html: 'ru', nameKey: 'Rus_dili' },
  { code: 'JP', html: 'ja', nameKey: 'Ýapon_dili' },
  { code: 'ES', html: 'es', nameKey: 'Ispan_dili' },
];

const EXTRA = {
  general: { TM: 'Umumy dolandyryş', EN: 'General management', RU: 'Общие настройки', JP: '一般設定', ES: 'Configuración general' },
  theme: { TM: 'Tema reňki', EN: 'Theme', RU: 'Тема оформления', JP: 'テーマ', ES: 'Tema de color' },
  themeSystem: { TM: 'Ulgam', EN: 'System', RU: 'Системная', JP: 'システム', ES: 'Sistema' },
  themeLight: { TM: 'Ýagty', EN: 'Light', RU: 'Светлая', JP: 'ライト', ES: 'Claro' },
  themeDark: { TM: 'Garaňky', EN: 'Dark', RU: 'Тёмная', JP: 'ダーク', ES: 'Oscuro' },
  textSize: { TM: 'Ýazgynyň ölçegi', EN: 'Text size', RU: 'Размер текста', JP: '文字サイズ', ES: 'Tamaño del texto' },
  back: { TM: 'Yza', EN: 'Back', RU: 'Назад', JP: '戻る', ES: 'Atrás' },
  noResults: { TM: 'Hiç zat tapylmady', EN: 'Nothing found', RU: 'Ничего не найдено', JP: '見つかりませんでした', ES: 'No se encontró nada' },
  emptyBook: {
    TM: 'Bu kitap entek goşulmady',
    EN: 'This book is not available in this language yet',
    RU: 'Эта книга пока недоступна на этом языке',
    JP: 'この本はまだこの言語では利用できません',
    ES: 'Este libro aún no está disponible en este idioma',
  },
  emptySaved: {
    TM: 'Saklanan tema ýok. Temany saklamak üçin {icon} düwmä basyň.',
    EN: 'No saved topics yet. Tap {icon} on a topic to save it.',
    RU: 'Сохранённых тем нет. Нажмите {icon}, чтобы сохранить тему.',
    JP: '保存されたトピックはありません。{icon} をタップして保存します。',
    ES: 'Aún no hay temas guardados. Toca {icon} para guardar uno.',
  },
  save: { TM: 'Sakla', EN: 'Save', RU: 'Сохранить', JP: '保存', ES: 'Guardar' },
  aiHint: { TM: 'Sorag ýaz...', EN: 'Ask a question...', RU: 'Задайте вопрос...', JP: '質問を入力...', ES: 'Escribe una pregunta...' },
  aiModel: { TM: 'AI Model saýla', EN: 'Choose AI model', RU: 'Выберите модель ИИ', JP: 'AIモデルを選択', ES: 'Elige el modelo de IA' },
  close: { TM: 'Ýap', EN: 'Close', RU: 'Закрыть', JP: '閉じる', ES: 'Cerrar' },
  clearChat: { TM: 'Söhbeti arassala', EN: 'Clear chat', RU: 'Очистить чат', JP: 'チャットを消去', ES: 'Borrar chat' },
  aiError: {
    TM: 'Haýyş edýäs, internediňizi barlaň, modeli çalşyp görüň ýa-da soňrak täzeden synanyşyň',
    EN: 'Please check your internet connection, try switching the model, or try again later',
    RU: 'Проверьте подключение к интернету, смените модель или повторите попытку позже',
    JP: 'インターネット接続を確認するか、モデルを切り替えるか、後でもう一度お試しください',
    ES: 'Revisa tu conexión a internet, cambia de modelo o inténtalo más tarde',
  },
  aiEmpty: { TM: 'Jogap boş geldi.', EN: 'The answer was empty.', RU: 'Пустой ответ.', JP: '応答が空でした。', ES: 'La respuesta llegó vacía.' },
  book: { TM: 'Kitap', EN: 'Book', RU: 'Книга', JP: '本', ES: 'Libro' },
  topicsCount: { TM: '{n} ösümlik', EN: '{n} plants', RU: 'Растений: {n}', JP: '{n}種の植物', ES: '{n} plantas' },
  searchHint: {
    TM: 'Ösümlik ýa-da kesel gözle',
    EN: 'Search a plant or an illness',
    RU: 'Найти растение или болезнь',
    JP: '植物や症状を検索',
    ES: 'Busca una planta o dolencia',
  },
  resultsCount: {
    TM: '{n} ösümlik tapyldy.',
    EN: '{n} plants found.',
    RU: 'Найдено растений: {n}.',
    JP: '{n}件の植物が見つかりました。',
    ES: '{n} plantas encontradas.',
  },
  resultsMore: {
    TM: 'Ilkinji {n} sanysy görkezilýär. Gözlegi takyklaşdyryň.',
    EN: 'Showing the first {n}. Add a word to narrow it down.',
    RU: 'Показаны первые {n}. Уточните запрос.',
    JP: '最初の{n}件を表示しています。語を追加して絞り込んでください。',
    ES: 'Se muestran las primeras {n}. Añade una palabra para afinar.',
  },
  expand: { TM: 'Giňelt', EN: 'Expand', RU: 'Развернуть', JP: '拡大', ES: 'Ampliar' },
  collapse: { TM: 'Kiçelt', EN: 'Collapse', RU: 'Свернуть', JP: '元に戻す', ES: 'Reducir' },
  choosePlant: {
    TM: 'Okamak üçin çepden ösümligi saýlaň.',
    EN: 'Choose a plant on the left to read about it.',
    RU: 'Выберите растение слева, чтобы прочитать о нём.',
    JP: '左の一覧から植物を選ぶと、ここに表示されます。',
    ES: 'Elige una planta a la izquierda para leer sobre ella.',
  },
  allBooks: { TM: 'Ähli kitaplar', EN: 'All books', RU: 'Все книги', JP: 'すべての本', ES: 'Todos los libros' },
  aiBandTitle: { TM: 'TakykAI-dan soraň', EN: 'Ask TakykAI', RU: 'Спросите TakykAI', JP: 'TakykAIに質問', ES: 'Pregunta a TakykAI' },
  aiBandLead: {
    TM: 'Ösümlik, kesel ýa-da programma barada soragyňyzy ýazyň. Jogap siz ýazan dilde gelýär.',
    EN: 'Write a question about a plant, an illness or the app. It answers in the language you write in.',
    RU: 'Напишите вопрос о растении, болезни или приложении. Ответ придёт на языке вопроса.',
    JP: '植物、症状、アプリについて質問を書いてください。質問と同じ言語で答えます。',
    ES: 'Escribe una pregunta sobre una planta, una dolencia o la app. Responde en el idioma en que escribas.',
  },
  aiBandButton: { TM: 'Sorag ber', EN: 'Ask a question', RU: 'Задать вопрос', JP: '質問する', ES: 'Hacer una pregunta' },
  skip: { TM: 'Esasy mazmuna geç', EN: 'Skip to content', RU: 'Перейти к содержанию', JP: '本文へ移動', ES: 'Saltar al contenido' },
  shortName: { TM: 'Dermanlyk ösümlikler', EN: 'Medicinal plants', RU: 'Лекарственные растения', JP: '薬用植物', ES: 'Plantas medicinales' },
  menu: { TM: 'Menýu', EN: 'Menu', RU: 'Меню', JP: 'メニュー', ES: 'Menú' },
};

let UI = {};

export async function loadUI() {
  const res = await fetch('data/ui.json');
  UI = await res.json();
}

export function lang() {
  return store.get('lang');
}

export function t(key) {
  const l = lang();
  const entry = UI[key] || EXTRA[key];
  if (!entry) return key;
  return entry[l] ?? entry.TM ?? entry['*'] ?? key;
}

/** t() with {placeholders} filled in: tf('topicsCount', { n: 12 }). */
export function tf(key, vars) {
  return t(key).replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
}

export function htmlLang() {
  return (LANGS.find((x) => x.code === lang()) || LANGS[0]).html;
}
