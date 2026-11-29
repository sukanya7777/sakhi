// Sakhi's offline understanding of Hindi, English and Hinglish commands.
// Works with romanised text ("kal wali photo sunita ko bhejo") and with the
// Devanagari text that Chrome's hi-IN recogniser returns ("कल वाली फोटो सुनीता को भेजो").
import { CONTACTS, PHOTOS, VIDEOS, APPS, HOME_APPS } from './data.js';

const DEV_DIGITS = '०१२३४५६७८९';

export function normalize(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/़/g, '')          // nukta: फ़ोन -> फोन
    .replace(/ँ/g, 'ं')    // chandrabindu -> anusvara: हाँ -> हां
    .replace(/[०-९]/g, d => String(DEV_DIGITS.indexOf(d)))
    .replace(/[।,.!?;:'"“”‘’()\[\]]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const isDevanagari = s => /[ऀ-ॿ]/.test(s);

// Does the text contain this word or phrase? Roman words of 4+ letters also
// match as prefixes ("bhej" matches "bhejo", "bhejna").
function hasTerm(norm, term) {
  const t = normalize(term);
  if (!t) return false;
  if (t.includes(' ')) return (' ' + norm + ' ').includes(' ' + t + ' ');
  const tokens = norm.split(' ');
  return tokens.some(tok => tok === t || (t.length >= 4 && tok.startsWith(t)));
}
const hasAny = (norm, list) => list.some(w => hasTerm(norm, w));

function lev(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 9;
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
  }
  return dp[a.length][b.length];
}

export const WORDS = {
  stop: ['ruko', 'ruk jao', 'stop', 'cancel', 'रुको', 'रुक जाओ', 'रुकिए', 'बस करो'],
  rescue: ['phas', 'phans', 'fas gaya', 'fas gayi', 'fans', 'फंस', 'फस', 'stuck', 'help', 'madad', 'मदद', 'bachao', 'बचाओ',
    'wapas', 'वापस', 'go home', 'home le', 'ghar le', 'घर ले', 'nikalo', 'निकालो', 'samajh nahi aa', 'समझ नहीं आ', 'kya ho gaya', 'क्या हो गया'],
  yes: ['haan', 'han', 'ha', 'haa', 'haanji', 'yes', 'ji', 'jee', 'ok', 'okay', 'theek', 'thik', 'sahi', 'kar do', 'bhej do',
    'हां', 'हा', 'जी', 'ठीक', 'सही', 'ओके', 'कर दो', 'भेज दो'],
  no: ['nahi', 'nahin', 'nai', 'na', 'no', 'mat', 'galat', 'नहीं', 'नही', 'ना', 'मत', 'गलत'],
  photo: ['photo', 'foto', 'photu', 'tasveer', 'tasvir', 'picture', 'pic', 'image', 'फोटो', 'तस्वीर', 'पिक्चर', 'चित्र'],
  send: ['bhejo', 'bhej', 'send', 'share', 'forward', 'भेजो', 'भेज', 'भेजिए', 'शेयर'],
  number: ['number', 'nambar', 'numbar', 'contact', 'नंबर', 'नम्बर', 'कांटेक्ट', 'संपर्क'],
  save: ['save', 'sev', 'सेव', 'naam se', 'नाम से', 'jod do', 'जोड़ दो', 'जोड दो', 'add kar'],
  call: ['call', 'phone karo', 'phone lagao', 'phone milao', 'fone', 'baat karao', 'baat karwao', 'कॉल', 'काल',
    'फोन लगाओ', 'फोन करो', 'फोन मिलाओ', 'बात कराओ', 'बात करवाओ'],
  play: ['sunao', 'suna do', 'lagao', 'chalao', 'dikhao', 'bajao', 'play', 'सुनाओ', 'सुना दो', 'लगाओ', 'चलाओ', 'दिखाओ', 'बजाओ', 'प्ले'],
  video: ['video', 'youtube', 'gaana', 'gana', 'song', 'bhajan', 'वीडियो', 'यूट्यूब', 'गाना', 'भजन'],
  install: ['install', 'download', 'dalo', 'daal do', 'chahiye', 'इंस्टॉल', 'इनस्टॉल', 'डाउनलोड', 'डालो', 'डाल दो', 'चाहिए'],
  open: ['kholo', 'khol do', 'open', 'खोलो', 'खोल दो'],
  money: ['paisa', 'paise', 'rupaye', 'rupees', 'payment', 'pay', 'bhugtan', 'upi', 'पैसे', 'पैसा', 'रुपये', 'रुपए', 'पेमेंट', 'भुगतान'],
  secret: ['otp', 'pin', 'password', 'ओटीपी', 'पिन', 'पासवर्ड', 'cvv'],
  today: ['aaj', 'today', 'आज', 'abhi wali', 'अभी वाली', 'latest', 'aakhri', 'आखिरी', 'nayi', 'नई'],
  yesterday: ['kal', 'yesterday', 'कल'],
};

// Words that are never part of a name or a search query.
const FILLER = new Set(['is', 'iss', 'ye', 'yeh', 'ise', 'isko', 'number', 'nambar', 'ko', 'ka', 'ki', 'ke', 'se', 'naam', 'name',
  'save', 'karo', 'kar', 'do', 'dena', 'please', 'plz', 'sakhi', 'mera', 'meri', 'mere', 'mujhe', 'muje', 'hamein', 'pe', 'par',
  'video', 'youtube', 'sunao', 'lagao', 'chalao', 'dikhao', 'bajao', 'play', 'wala', 'wali', 'waala', 'waali', 'koi', 'ek', 'zara',
  'jara', 'na', 'to', 'the', 'a', 'this', 'as', 'contact', 'add', 'jod', 'hai', 'hain', 'h', 'aur', 'and', 'on', 'in', 'my', 'me',
  'इस', 'ये', 'यह', 'इसे', 'इसको', 'नंबर', 'को', 'का', 'की', 'के', 'से', 'नाम', 'सेव', 'करो', 'कर', 'दो', 'दीजिए', 'सखी', 'मेरा',
  'मेरी', 'मुझे', 'पे', 'पर', 'वीडियो', 'यूट्यूब', 'सुनाओ', 'लगाओ', 'चलाओ', 'दिखाओ', 'बजाओ', 'वाला', 'वाली', 'कोई', 'एक', 'ज़रा',
  'जरा', 'है', 'हैं', 'और', 'में', 'प्लीज']);

const NORM_CONTACTS = CONTACTS.map(c => ({ ...c, nAliases: c.aliases.map(normalize), nTags: (c.tag || []).map(normalize) }));

// Find every contact mentioned. Contacts sharing a spoken name (two Meenas)
// come back as one group with several candidates, so Sakhi can ask which one.
export function findContacts(text) {
  const norm = normalize(text);
  const tokens = norm.split(' ');
  const groups = new Map();
  for (const c of NORM_CONTACTS) {
    for (const a of c.nAliases) {
      let pos = -1;
      if (a.includes(' ')) pos = (' ' + norm + ' ').indexOf(' ' + a + ' ');
      else {
        const i = tokens.findIndex(tok => tok === a || (!isDevanagari(a) && a.length >= 5 && lev(tok, a) <= 1));
        if (i >= 0) pos = tokens.slice(0, i).join(' ').length + (i ? 1 : 0);
      }
      if (pos >= 0) {
        // Contacts that share a spoken name (two Meenas) form one group.
        const sharedKey = NORM_CONTACTS.filter(o => o.nAliases.includes(a)).length > 1 ? 'alias:' + a : c.id;
        const g = groups.get(sharedKey) || { pos, candidates: [] };
        if (!g.candidates.includes(c)) g.candidates.push(c);
        g.pos = Math.min(g.pos, pos);
        groups.set(sharedKey, g);
        break;
      }
    }
  }
  // Narrow a shared name with words like "didi" / "aunty".
  for (const g of groups.values()) {
    if (g.candidates.length > 1) {
      const tagged = g.candidates.filter(c => c.nTags.some(t => hasTerm(norm, t)));
      if (tagged.length) g.candidates = tagged;
    }
    // What follows the name: "ko" marks the receiver, "ka/ki/ke" the subject.
    const next = norm.slice(g.pos).split(' ').slice(1, 4);
    g.role = next.some(w => ['ko', 'को'].includes(w)) ? 'to'
      : next.some(w => ['ka', 'ki', 'ke', 'का', 'की', 'के'].includes(w)) ? 'of' : null;
  }
  return [...groups.values()].sort((a, b) => a.pos - b.pos);
}

export function findNumber(text) {
  const norm = normalize(text);
  const m = norm.match(/\d[\d\s-]{8,}\d/);
  if (!m) return null;
  const digits = m[0].replace(/\D/g, '');
  return digits.length >= 10 ? digits.slice(-10) : null;
}

export function findPhoto(text) {
  const norm = normalize(text);
  const byTag = PHOTOS.find(p => p.tags.some(t => hasTerm(norm, t)));
  if (byTag) return byTag;
  if (hasAny(norm, WORDS.yesterday)) return PHOTOS.find(p => p.when === 'kal');
  if (hasAny(norm, WORDS.today)) return PHOTOS.find(p => p.when === 'aaj');
  return null;
}

export function findVideo(text) {
  const norm = normalize(text);
  return VIDEOS.find(v => v.aliases.some(a => hasTerm(norm, a))) || null;
}

export function findApp(text) {
  const norm = normalize(text);
  return APPS.find(a => a.aliases.some(x => hasTerm(norm, x))) || null;
}

function findHomeApp(text) {
  const norm = normalize(text);
  const map = { phone: ['phone', 'dialer', 'फोन'], contacts: ['contacts', 'contact list', 'संपर्क'], whatsapp: ['whatsapp', 'व्हाट्सएप'],
    gallery: ['gallery', 'photos', 'गैलरी', 'फोटो'], youtube: ['youtube', 'यूट्यूब'], playstore: ['play store', 'playstore', 'प्ले स्टोर'] };
  const id = Object.keys(map).find(k => map[k].some(w => hasTerm(norm, w)));
  return id ? HOME_APPS.find(a => a.id === id) : null;
}

// Left-over meaningful words, for names and free search queries.
export function leftover(text, extraDrop = []) {
  const drop = new Set([...FILLER, ...extraDrop.map(normalize)]);
  return normalize(text).split(' ')
    .filter(w => w && !drop.has(w) && !/^\d+$/.test(w))
    .join(' ');
}

export function findSaveName(text) {
  const norm = normalize(text);
  const patterns = [
    /(?:ko|as)\s+(.+?)\s+(?:ke|ki|ka)?\s*naam\s+se/,
    /^(.+?)\s+(?:ke|ki|ka)?\s*naam\s+se/,
    /save\s+(?:this\s+)?(?:number\s+)?as\s+(.+)$/,
    /को\s+(.+?)\s+(?:के|की|का)?\s*नाम\s+से/,
    /^(.+?)\s+(?:के|की|का)?\s*नाम\s+से/,
  ];
  for (const p of patterns) {
    const m = norm.match(p);
    if (m) {
      const name = leftover(m[1]);
      if (name) return titleCase(name);
    }
  }
  const rest = leftover(text, [...WORDS.save, 'jodo', 'जोड़ो', 'जोड़', 'जोड']);
  return rest ? titleCase(rest) : null;
}

const titleCase = s => s.split(' ').map(w => (isDevanagari(w) ? w : w[0].toUpperCase() + w.slice(1))).join(' ');

export const isYes = t => { const n = normalize(t); return !hasAny(n, WORDS.no) && hasAny(n, WORDS.yes); };
export const isNo = t => hasAny(normalize(t), WORDS.no);

// Pick one option by spoken name, tag word or position ("pehli", "doosri", "2").
export function pickChoice(text, options) {
  const norm = normalize(text);
  const ordinals = [['pehla', 'pehli', 'pahla', 'pahli', 'first', 'ek', '1', 'पहला', 'पहली', 'एक'],
    ['doosra', 'doosri', 'dusra', 'dusri', 'second', 'do', '2', 'दूसरा', 'दूसरी', 'दो'],
    ['teesra', 'teesri', 'tisra', 'third', 'teen', '3', 'तीसरा', 'तीसरी', 'तीन'],
    ['chautha', 'chauthi', 'fourth', 'char', '4', 'चौथा', 'चौथी', 'चार']];
  for (const o of options) {
    const words = [...(o.aliases || []), ...(o.tag || []), ...(o.tags || []), o.name, o.title, o.hi].filter(Boolean);
    const specific = words.filter(w => !(o.shared || []).includes(normalize(w)));
    if (specific.some(w => hasTerm(norm, w))) return o;
  }
  const idx = ordinals.findIndex(list => list.some(w => hasTerm(norm, w)));
  if (idx >= 0 && options[idx]) return options[idx];
  return null;
}

// Main entry: text -> { intent, slots }.
export function understand(text) {
  const norm = normalize(text);
  const slots = {};
  if (!norm) return { intent: 'empty', slots };

  if (hasAny(norm, WORDS.stop)) return { intent: 'stop', slots };
  if (hasAny(norm, WORDS.rescue)) return { intent: 'rescue', slots };
  if (hasAny(norm, WORDS.secret)) return { intent: 'secret', slots };

  const groups = findContacts(text);
  const number = findNumber(text);
  const app = findApp(text);
  const video = findVideo(text);

  if (hasAny(norm, WORDS.money) && !hasAny(norm, WORDS.install)) return { intent: 'money', slots };

  // "Pappu ka number Meena ko bhejo"
  if (hasAny(norm, WORDS.number) && hasAny(norm, WORDS.send) && groups.length >= 1 && !hasAny(norm, WORDS.photo)) {
    slots.subject = groups.find(g => g.role === 'of') || (groups.length > 1 ? groups[0] : null);
    slots.to = groups.find(g => g.role === 'to' && g !== slots.subject) || groups.find(g => g !== slots.subject) || null;
    return { intent: 'share_contact', slots };
  }

  if (hasAny(norm, WORDS.photo) && (hasAny(norm, WORDS.send) || groups.some(g => g.role === 'to'))) {
    slots.to = groups.find(g => g.role === 'to') || groups[0] || null;
    slots.photo = findPhoto(text);
    return { intent: 'send_photo', slots };
  }

  if (hasAny(norm, WORDS.save)) {
    slots.number = number;
    slots.name = findSaveName(text);
    return { intent: 'save_contact', slots };
  }

  if (hasAny(norm, WORDS.call) || (groups.length && /\b(phone|fone)\b|फोन/.test(norm) && !app)) {
    slots.to = groups[0] || null;
    slots.number = number;
    return { intent: 'call', slots };
  }

  if (app && (hasAny(norm, WORDS.install) || !hasAny(norm, [...WORDS.play, ...WORDS.open]))) {
    slots.app = app;
    return { intent: 'install_app', slots };
  }
  if (hasAny(norm, WORDS.install) && !video) {
    slots.app = null;
    return { intent: 'install_app', slots };
  }

  if (hasAny(norm, WORDS.open)) {
    const home = findHomeApp(text);
    if (home) return { intent: 'open_app', slots: { app: home } };
  }

  if (video || hasAny(norm, WORDS.play) || hasAny(norm, WORDS.video)) {
    slots.video = video;
    slots.query = video ? video.q : leftover(text, [...WORDS.play, ...WORDS.video, 'gaana', 'sunna', 'dekhna', 'सुनना', 'देखना']);
    return { intent: 'play_video', slots };
  }

  if (groups.length && hasAny(norm, WORDS.send)) {
    slots.to = groups[0];
    return { intent: 'send_photo', slots };
  }

  return { intent: 'unknown', slots };
}
