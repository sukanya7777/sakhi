// Sakhi: voice agent that operates a (simulated or real) smartphone for people who cannot read.
import { CONTACTS, PHOTOS, APPS, RECENT_CALL } from './data.js';
import * as S from './screens.js';
import { understand, findContacts, findPhoto, findVideo, findApp, findSaveName, findNumber, leftover, isYes, isNo, pickChoice, normalize } from './nlu.js';

const $ = s => document.querySelector(s);
const sleep = ms => new Promise(r => setTimeout(r, ms));

const state = {
  lang: localStorage.getItem('sakhi.lang') || 'hi',
  mode: localStorage.getItem('sakhi.mode') || (/android|iphone/i.test(navigator.userAgent) ? 'real' : 'sim'),
  scamDemo: localStorage.getItem('sakhi.scam') !== 'off',
  screen: 'home',
  popup: false,
  pending: null,   // waiting for a missing detail: { intent, slots, need, choices }
  confirm: null,   // waiting for haan / nahi: { intent, slots }
  run: 0,          // increments to abort a running task
  busy: false,
  lastSaid: null,
  lastInputVoice: false,
  misses: 0,
  ai: false,
  savedContacts: [],
};

// ---------- Speaking -------------------------------------------------------
let voices = [];
const loadVoices = () => { voices = window.speechSynthesis ? speechSynthesis.getVoices() : []; };
if (window.speechSynthesis) { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; }

function pickVoice(lang) {
  const want = lang === 'hi' ? ['hi-IN', 'hi'] : ['en-IN', 'en-GB', 'en'];
  for (const w of want) {
    const female = voices.find(v => v.lang.replace('_', '-').startsWith(w) && /female|lekha|swara|neerja|heera|veena|google/i.test(v.name));
    if (female) return female;
    const any = voices.find(v => v.lang.replace('_', '-').startsWith(w));
    if (any) return any;
  }
  return null;
}

function speakText(text, lang) {
  return new Promise(resolve => {
    if (!window.speechSynthesis || $('#mute').checked) return resolve();
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';
    const v = pickVoice(lang);
    if (v) u.voice = v;
    u.rate = 0.9;
    const done = () => { clearTimeout(t); resolve(); };
    const t = setTimeout(done, 3000 + text.length * 120); // some browsers never fire onend
    u.onend = done; u.onerror = done;
    speechSynthesis.speak(u);
  });
}

// Say something: big caption on the phone, entry in the log, spoken aloud.
async function say(msg, { listenAfter = false } = {}) {
  state.lastSaid = msg;
  const main = state.lang === 'hi' ? msg.hi : msg.en;
  $('#caption').innerHTML = `<b>${escapeHtml(main)}</b>${state.lang === 'hi' ? `<small>${escapeHtml(msg.en)}</small>` : ''}`;
  logLine('sakhi', main, state.lang === 'hi' ? msg.en : '');
  await speakText(main, state.lang);
  if (listenAfter && state.lastInputVoice && recSupported) startListening();
}

const escapeHtml = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------- Listening -------------------------------------------------------
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const recSupported = !!SR;
let rec = null, silenceTimer = null, capTimer = null, heard = '';

function startListening() {
  if (!recSupported) { say(T.noMic()); return; }
  if (rec) return stopListening(true);
  if (window.speechSynthesis) speechSynthesis.cancel();
  heard = '';
  rec = new SR();
  rec.lang = state.lang === 'hi' ? 'hi-IN' : 'en-IN';
  rec.continuous = true;      // elders pause mid-sentence: we decide when they are done
  rec.interimResults = true;
  rec.maxAlternatives = 1;
  rec.onresult = e => {
    let finalText = '', interim = '';
    for (let i = 0; i < e.results.length; i++) {
      const r = e.results[i];
      if (r.isFinal) finalText += r[0].transcript + ' '; else interim += r[0].transcript;
    }
    heard = (finalText + interim).trim();
    $('#caption').innerHTML = `<span class="heard">“${escapeHtml(heard)}”</span>`;
    clearTimeout(silenceTimer);
    silenceTimer = setTimeout(() => stopListening(false), 1800); // 1.8 s of quiet = finished
  };
  rec.onerror = e => {
    const err = e.error;
    finishListening();
    if (err === 'not-allowed' || err === 'service-not-allowed') { showMicHelp(); say(T.micDenied()); }
    else if (err === 'network') say(T.offline());
    else if (err === 'no-speech') missed();
  };
  rec.onend = () => {
    const text = heard;
    finishListening();
    if (text) { state.lastInputVoice = true; handle(text, 'voice'); }
  };
  try { rec.start(); } catch { finishListening(); return; }
  document.body.classList.add('listening');
  $('#caption').innerHTML = `<b>${state.lang === 'hi' ? 'बोलिए, मैं सुन रही हूं…' : 'Go ahead, I am listening…'}</b>`;
  capTimer = setTimeout(() => stopListening(false), 15000);
}

function stopListening(discard) {
  if (!rec) return;
  if (discard) heard = '';
  try { rec.stop(); } catch { /* already stopped */ }
}

function finishListening() {
  clearTimeout(silenceTimer); clearTimeout(capTimer);
  rec = null;
  document.body.classList.remove('listening');
}

function missed() {
  state.misses++;
  if (state.misses >= 2) { state.misses = 0; say(T.pickPicture()); showQuickChoices(); }
  else say(T.again(), { listenAfter: true });
}

// ---------- Replies (Hindi in Devanagari so the Hindi voice sounds natural) --
const nm = c => ({ hi: c.hi || c.name, en: c.name });
const T = {
  greet: () => ({ hi: 'नमस्ते! मैं सखी हूं। बड़ा बटन दबाकर बोलिए, क्या करना है।', en: 'Namaste! I am Sakhi. Press the big button and tell me what to do.' }),
  again: () => ({ hi: 'माफ़ कीजिए, फिर से बोलिए।', en: 'Sorry, please say that again.' }),
  pickPicture: () => ({ hi: 'कोई बात नहीं। नीचे तस्वीर दबाकर चुनिए।', en: 'No problem. Tap a picture below to choose.' }),
  notUnderstood: () => ({ hi: 'मैं समझ नहीं पाई। आप कह सकते हैं: फोटो भेजो, नंबर सेव करो, या भजन सुनाओ।', en: "I didn't understand. You can say: send a photo, save a number, or play a bhajan." }),
  noMic: () => ({ hi: 'इस ब्राउज़र में माइक नहीं चलता। क्रोम में खोलिए, या नीचे लिखकर आज़माइए।', en: 'The mic does not work in this browser. Open it in Chrome, or type below.' }),
  micDenied: () => ({ hi: 'माइक की इजाज़त नहीं मिली। ऊपर ताले वाले निशान पर दबाकर माइक चालू कीजिए।', en: 'Mic permission is off. Tap the lock icon in the address bar and allow the microphone.' }),
  offline: () => ({ hi: 'इंटरनेट नहीं है। थोड़ी देर में फिर कोशिश कीजिए। आपका फोन सुरक्षित है।', en: 'No internet. Please try again in a while. Your phone is safe.' }),
  stopped: () => ({ hi: 'ठीक है, रुक गई।', en: 'Okay, I stopped.' }),
  cancelled: () => ({ hi: 'ठीक है, नहीं किया। बताइए क्या बदलना है?', en: 'Okay, I did not do it. What should I change?' }),
  yesOrNo: () => ({ hi: 'हां या नहीं बोलिए।', en: 'Please say yes or no.' }),
  whoTo: () => ({ hi: 'किसको भेजूं?', en: 'Who should I send it to?' }),
  whoCall: () => ({ hi: 'किसको फोन लगाऊं?', en: 'Who should I call?' }),
  whichOne: (names) => ({ hi: `कौन सी? ${names.map(c => c.hi).join(' या ')}?`, en: `Which one? ${names.map(c => c.name).join(' or ')}?` }),
  whichPhoto: () => ({ hi: 'कौन सी फोटो? कल वाली, आज वाली, या कोई और?', en: "Which photo? Yesterday's, today's, or another one?" }),
  whatName: () => ({ hi: 'किस नाम से सेव करूं?', en: 'What name should I save it as?' }),
  whatPlay: () => ({ hi: 'क्या सुनना या देखना है?', en: 'What would you like to watch or hear?' }),
  whichApp: () => ({ hi: 'कौन सा ऐप चाहिए?', en: 'Which app do you need?' }),
  whoseNumber: () => ({ hi: 'किसका नंबर भेजूं?', en: 'Whose number should I send?' }),
  confirmPhoto: (p, c) => ({ hi: `मैं ${p.hi} की फोटो ${c.hi} को व्हाट्सएप पर भेज रही हूं। ठीक है?`, en: `I will send the ${p.title} photo to ${c.name} on WhatsApp. Okay?` }),
  confirmSave: (name, ph) => ({ hi: `मैं नंबर ${spellDigits(ph)} को ${name} के नाम से सेव कर रही हूं। ठीक है?`, en: `I will save ${spellDigits(ph)} as ${name}. Okay?` }),
  confirmCall: (c, ph) => ({ hi: `मैं ${c ? c.hi : spellDigits(ph)} को फोन लगा रही हूं। ठीक है?`, en: `I will call ${c ? c.name : spellDigits(ph)}. Okay?` }),
  confirmInstall: (a) => ({ hi: `मैं असली ${a.name} ऐप डाउनलोड कर रही हूं। ठीक है?`, en: `I will install the genuine ${a.name} app. Okay?` }),
  confirmShare: (s, t) => ({ hi: `मैं ${s.hi} का नंबर ${t.hi} को भेज रही हूं। ठीक है?`, en: `I will send ${s.name}'s number to ${t.name}. Okay?` }),
  usingRecent: () => ({ hi: `${RECENT_CALL.whenHi} बजे जिस नए नंबर से फोन आया था, वही ले रही हूं।`, en: `I am using the new number that called today at ${RECENT_CALL.when}.` }),
  donePhoto: (c) => ({ hi: `फोटो ${c.hi} को चली गई।`, en: `The photo has been sent to ${c.name}.` }),
  doneSave: (name) => ({ hi: `${name} का नंबर सेव हो गया।`, en: `${name}'s number is saved.` }),
  doneCall: (c, ph) => ({ hi: `${c ? c.hi : spellDigits(ph)} को फोन लग रहा है।`, en: `Calling ${c ? c.name : spellDigits(ph)}.` }),
  donePlay: (t) => ({ hi: `अब सुनिए: ${t}। रोकना हो तो "रुको" बोलिए।`, en: `${t} is playing. Say "stop" to stop.` }),
  doneInstall: (a) => ({ hi: `${a.name} डाउनलोड हो गया और खुल गया है।`, en: `${a.name} is installed and open.` }),
  doneShare: (s, t) => ({ hi: `${s.hi} का नंबर ${t.hi} को भेज दिया।`, en: `${s.name}'s number was sent to ${t.name}.` }),
  moneyApp: () => ({ hi: 'यह पैसे वाला ऐप है। इसमें पैसे भेजने से पहले घर वालों से बात कर लीजिए।', en: 'This is a money app. Talk to your family before sending money with it.' }),
  money: () => ({ hi: 'पैसों के काम के लिए मैं पहले घर वालों से पूछूंगी। अभी मैं यह नहीं करूंगी।', en: 'For anything involving money, I will check with your family first. I will not do it now.' }),
  secret: () => ({ hi: 'ओटीपी, पिन या पासवर्ड मैं कभी किसी को नहीं बताती। आप भी किसी को मत बताइए, बैंक कभी नहीं पूछता।', en: 'I never share OTPs, PINs or passwords. Do not tell anyone either: banks never ask for them.' }),
  tapToFinish: (label) => ({ hi: `अब हरे बटन "${label.hi}" को दबाइए।`, en: `Now press the green "${label.en}" button.` }),
  opening: (a) => ({ hi: `${a.hi || a.label} खोल रही हूं।`, en: `Opening ${a.label}.` }),
  rescueScam: () => ({ hi: 'यह एक नकली इनाम वाला विज्ञापन है। इसे मत छुइए, इसमें धोखा है। मैं इसे बंद कर रही हूं।', en: 'This is a fake prize advert. Do not touch it, it is a scam. I am closing it.' }),
  popupClosed: () => ({ hi: 'पॉप-अप बंद हो गया। ऐसे इनाम वाले विज्ञापन हमेशा धोखा होते हैं।', en: 'The pop-up is closed. Prize adverts like this are always scams.' }),
  rescueWhere: (n) => ({ hi: `आप अभी ${n.hi} पर हैं।`, en: `You are now on ${n.en}.` }),
  rescueHome: () => ({ hi: 'मैं आपको होम स्क्रीन पर ले आई। सब ठीक है। बोलिए, क्या करना है?', en: 'I brought you back to the home screen. Everything is fine. What would you like to do?' }),
  aiThinking: () => ({ hi: 'एक पल, समझ रही हूं…', en: 'One moment, understanding…' }),
};

function spellDigits(ph) { return String(ph).split('').join(' '); }

// ---------- Log -------------------------------------------------------------
function logLine(who, text, sub = '', tag = '') {
  const el = document.createElement('div');
  el.className = 'log-line ' + who;
  el.innerHTML = `<span class="who">${who === 'user' ? (tag || '🧓') : '🌸 Sakhi'}</span><p>${escapeHtml(text)}${sub ? `<small>${escapeHtml(sub)}</small>` : ''}</p>`;
  $('#log').appendChild(el);
  $('#log').scrollTop = 1e9;
}

// ---------- Phone screen helpers --------------------------------------------
function show(name, html) {
  state.screen = name;
  $('#app').innerHTML = html;
  $('#app').querySelectorAll('[data-t="back"]').forEach(b => b.addEventListener('click', goHome));
}

function goHome() { show('home', S.home(state.lang)); bindHome(); }

function bindHome() {
  $('#app').querySelectorAll('[data-t^="app-"]').forEach(el => el.addEventListener('click', () => {
    const id = el.dataset.t.slice(4);
    handle({ phone: 'phone kholo', contacts: 'contacts kholo', whatsapp: 'whatsapp kholo', gallery: 'gallery kholo', youtube: 'youtube kholo', playstore: 'play store kholo' }[id], 'tap');
  }));
}

// Show Sakhi "tapping" an element: a ring pulses over it.
async function tap(sel, run) {
  const el = $('#app').querySelector(`[data-t="${sel}"]`) || $('#popup').querySelector(`[data-t="${sel}"]`);
  if (el) {
    el.scrollIntoView({ block: 'nearest' });
    el.classList.add('tapping');
    await sleep(650);
    el.classList.remove('tapping');
  }
  check(run);
}

async function typeInto(name, render, text, run) {
  for (let i = 1; i <= text.length; i++) { show(name, render(text.slice(0, i))); await sleep(55); check(run); }
}

class Aborted extends Error {}
function check(run) { if (run !== state.run) throw new Aborted(); }

// Progress strip: the steps Sakhi is taking, ticked off one by one.
function steps(list) {
  $('#steps').innerHTML = list.map((s, i) => `<li data-i="${i}">${escapeHtml(state.lang === 'hi' ? s[0] : s[1])}</li>`).join('');
  let i = -1;
  return () => {
    if (i >= 0) $('#steps').querySelector(`[data-i="${i}"]`)?.classList.replace('now', 'done');
    i++;
    $('#steps').querySelector(`[data-i="${i}"]`)?.classList.add('now');
    if (list[i]) $('#caption').innerHTML = `<b>${escapeHtml(state.lang === 'hi' ? list[i][0] : list[i][1])}…</b>`;
  };
}
const clearSteps = () => { $('#steps').innerHTML = ''; };

// ---------- Choice cards & yes/no -------------------------------------------
function showChoices(kind, options) {
  const box = $('#choices');
  box.innerHTML = options.map((o, i) => {
    if (kind === 'contact') return `<button data-i="${i}">${S.avatar(o, 52)}<span>${escapeHtml(o.name)}</span><small>${escapeHtml(o.rel)}</small></button>`;
    if (kind === 'photo') return `<button data-i="${i}" class="ph">${S.photoTile(o)}</button>`;
    if (kind === 'app') return `<button data-i="${i}"><span class="icon" style="background:${o.color}">${o.emoji}</span><span>${escapeHtml(o.name)}</span></button>`;
    if (kind === 'quick') return `<button data-i="${i}"><span class="icon" style="background:${o.color}">${o.emoji}</span><span>${escapeHtml(state.lang === 'hi' ? o.hi : o.en)}</span></button>`;
    return '';
  }).join('');
  box.hidden = false;
  box.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
    const o = options[+b.dataset.i];
    hideChoices();
    state.lastInputVoice = false;
    if (kind === 'quick') { handle(o.cmd, 'tap'); return; }
    logLine('user', o.name || o.title, '', '👆');
    fillPending(o);
  }));
}
const hideChoices = () => { $('#choices').hidden = true; $('#choices').innerHTML = ''; };

const QUICK = [
  { emoji: '🖼️', color: '#f4b400', hi: 'फोटो भेजो', en: 'Send photo', cmd: 'photo bhejo' },
  { emoji: '👤', color: '#1a73e8', hi: 'नंबर सेव करो', en: 'Save number', cmd: 'is number ko save karo' },
  { emoji: '🙏', color: '#ff0000', hi: 'भजन सुनाओ', en: 'Play bhajan', cmd: 'hanuman chalisa sunao' },
  { emoji: '🆘', color: '#d62828', hi: 'मैं फंस गया', en: "I'm stuck", cmd: 'main phas gaya' },
];
const showQuickChoices = () => showChoices('quick', QUICK);

function askYesNo(intent, slots, msg) {
  state.confirm = { intent, slots };
  $('#yesno').hidden = false;
  return say(msg, { listenAfter: true });
}
const hideYesNo = () => { $('#yesno').hidden = true; };

// ---------- Real-phone action button ----------------------------------------
function offerRealAction(label, run) {
  const btn = $('#action');
  btn.innerHTML = `${escapeHtml(state.lang === 'hi' ? label.hi : label.en)} ➜`;
  btn.hidden = false;
  btn.onclick = async () => { btn.hidden = true; try { await run(); } catch (e) { console.warn(e); } };
  return say(T.tapToFinish(label));
}

// ---------- Main dialogue ---------------------------------------------------
async function handle(text, source = 'type') {
  text = String(text || '').trim();
  if (!text) return;
  logLine('user', text, '', source === 'voice' ? '🎤' : source === 'tap' ? '👆' : '⌨️');
  state.misses = 0;
  hideChoices();
  $('#action').hidden = true;
  const u = understand(text);

  if (u.intent === 'stop') return stopAll(true);
  if (u.intent === 'rescue') return rescue();

  if (state.confirm) {
    const c = state.confirm;
    if (isYes(text)) { state.confirm = null; hideYesNo(); return execute(c.intent, c.slots); }
    if (isNo(text)) { state.confirm = null; hideYesNo(); return say(T.cancelled(), { listenAfter: true }); }
    if (u.intent === 'unknown') return say(T.yesOrNo(), { listenAfter: true });
    state.confirm = null; hideYesNo();
  }

  if (state.pending) {
    if (isNo(text) && u.intent === 'unknown') { state.pending = null; hideChoices(); return say(T.cancelled(), { listenAfter: true }); }
    if (fillPendingFromText(text)) return;
    if (u.intent === 'unknown') return reAsk();
    state.pending = null;
  }

  if (u.intent === 'unknown' || u.intent === 'empty') return aiFallback(text);
  return start(u.intent, u.slots);
}

function stopAll(speak) {
  state.run++;
  state.pending = null; state.confirm = null; state.busy = false;
  hideYesNo(); hideChoices(); clearSteps();
  $('#action').hidden = true;
  if (window.speechSynthesis) speechSynthesis.cancel();
  stopListening(true);
  if (speak) say(T.stopped());
}

// A contact "group" may hold several people with the same name.
function resolveGroup(g) { return !g ? null : g.candidates.length === 1 ? g.candidates[0] : g; }

async function start(intent, slots) {
  switch (intent) {
    case 'secret': return say(T.secret());
    case 'money': return say(T.money());
    case 'open_app': return execute('open_app', slots);
    case 'send_photo': slots.to = resolveGroup(slots.to); break;
    case 'call': slots.to = resolveGroup(slots.to); break;
    case 'share_contact': slots.to = resolveGroup(slots.to); slots.subject = resolveGroup(slots.subject); break;
    case 'save_contact':
      if (!slots.number) { slots.number = RECENT_CALL.phone; slots.usedRecent = true; }
      break;
  }
  return proceed(intent, slots);
}

// Ask for whatever is missing, then confirm, then act.
async function proceed(intent, slots) {
  const ask = (need, msg, kind, choices) => {
    state.pending = { intent, slots, need, kind, choices };
    if (choices) showChoices(kind, choices);
    return say(msg, { listenAfter: true });
  };
  const needContact = (key, msg) => {
    const v = slots[key];
    if (!v) return ask(key, msg, 'contact', CONTACTS);
    if (v.candidates) return ask(key, T.whichOne(v.candidates), 'contact', v.candidates);
    return null;
  };

  if (intent === 'send_photo') {
    const r = needContact('to', T.whoTo()); if (r) return r;
    if (!slots.photo) return ask('photo', T.whichPhoto(), 'photo', PHOTOS);
    return askYesNo(intent, slots, T.confirmPhoto(slots.photo, slots.to));
  }
  if (intent === 'share_contact') {
    const r1 = needContact('subject', T.whoseNumber()); if (r1) return r1;
    const r2 = needContact('to', T.whoTo()); if (r2) return r2;
    return askYesNo(intent, slots, T.confirmShare(slots.subject, slots.to));
  }
  if (intent === 'save_contact') {
    if (slots.usedRecent && !slots.toldRecent) { slots.toldRecent = true; await say(T.usingRecent()); }
    if (!slots.name) return ask('name', T.whatName());
    return askYesNo(intent, slots, T.confirmSave(slots.name, slots.number));
  }
  if (intent === 'call') {
    if (!slots.number) { const r = needContact('to', T.whoCall()); if (r) return r; }
    return askYesNo(intent, slots, T.confirmCall(slots.to, slots.number || slots.to.phone));
  }
  if (intent === 'play_video') {
    if (!slots.video && !slots.query) return ask('query', T.whatPlay());
    return execute(intent, slots); // low risk: no confirmation needed
  }
  if (intent === 'install_app') {
    if (!slots.app) return ask('app', T.whichApp(), 'app', APPS);
    return askYesNo(intent, slots, T.confirmInstall(slots.app));
  }
}

function reAsk() {
  const p = state.pending;
  if (p.choices) showChoices(p.kind, p.choices);
  return say(T.again(), { listenAfter: true });
}

// Fill the missing detail from what the user said.
function fillPendingFromText(text) {
  const p = state.pending;
  let value = null;
  if (p.kind === 'contact') {
    const opts = p.choices;
    value = pickChoice(text, opts.map(o => ({ ...o, shared: sharedAliases(o, opts) })));
    if (value) value = opts.find(o => o.id === value.id);
    if (!value) { const g = findContacts(text)[0]; if (g) value = resolveGroup(g); }
  } else if (p.kind === 'photo') {
    value = findPhoto(text) || pickChoice(text, PHOTOS);
  } else if (p.kind === 'app') {
    value = findApp(text) || pickChoice(text, APPS);
  } else if (p.need === 'name') {
    value = findSaveName(text) || null;
  } else if (p.need === 'query') {
    const v = findVideo(text);
    if (v) { p.slots.video = v; p.slots.query = v.q; value = v.q; } else value = leftover(text) || null;
  }
  if (!value) return false;
  fillPending(value);
  return true;
}

function sharedAliases(o, opts) {
  return (o.aliases || []).map(normalize).filter(a => opts.some(x => x !== o && (x.aliases || []).map(normalize).includes(a)));
}

function fillPending(value) {
  const p = state.pending;
  if (!p) return;
  state.pending = null;
  hideChoices();
  p.slots[p.need] = value;
  proceed(p.intent, p.slots);
}

// ---------- Optional AI understanding (only when a key is set on the server) -
async function aiFallback(text) {
  if (!state.ai) { showQuickChoices(); return say(T.notUnderstood(), { listenAfter: true }); }
  $('#caption').innerHTML = `<b>${escapeHtml(state.lang === 'hi' ? T.aiThinking().hi : T.aiThinking().en)}</b>`;
  try {
    const r = await fetch('api/understand', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text }) });
    if (!r.ok) throw new Error('AI ' + r.status);
    const j = await r.json();
    const slots = {};
    if (j.contact) slots.to = findContacts(j.contact)[0] || null;
    if (j.subject) slots.subject = findContacts(j.subject)[0] || null;
    if (j.number) slots.number = findNumber(j.number);
    if (j.name) slots.name = j.name;
    if (j.photo) slots.photo = findPhoto(j.photo);
    if (j.query) { slots.video = findVideo(j.query); slots.query = slots.video ? slots.video.q : j.query; }
    if (j.app) slots.app = findApp(j.app);
    const known = ['send_photo', 'save_contact', 'call', 'play_video', 'install_app', 'share_contact', 'rescue', 'money', 'secret'];
    if (!known.includes(j.intent)) throw new Error('unknown');
    logLine('sakhi', '🤖 AI: ' + j.intent);
    if (j.intent === 'rescue') return rescue();
    return start(j.intent, slots);
  } catch {
    showQuickChoices();
    return say(T.notUnderstood(), { listenAfter: true });
  }
}

// ---------- Doing the task --------------------------------------------------
async function execute(intent, slots) {
  if (state.mode === 'real' && intent !== 'open_app') return executeReal(intent, slots);
  const run = ++state.run;
  state.busy = true;
  try {
    await SIM[intent](slots, run);
  } catch (e) {
    if (!(e instanceof Aborted)) { console.error(e); say(T.again()); }
  } finally {
    if (run === state.run) state.busy = false;
  }
}

const SIM = {
  async send_photo({ photo, to }, run) {
    const next = steps([['गैलरी खोली', 'Open Gallery'], ['फोटो चुनी', 'Pick photo'], ['शेयर दबाया', 'Tap Share'], ['व्हाट्सएप चुना', 'Choose WhatsApp'],
      [`${to.hi} चुनी`, `Choose ${to.name}`], ['भेज दी', 'Send']]);
    goHome(); next(); await tap('app-gallery', run);
    show('gallery', S.gallery()); await sleep(400); next(); await tap('photo-' + photo.id, run);
    show('gallery', S.gallery(photo.id)); next(); await tap('share', run);
    show('gallery', S.shareSheet(photo.id)); next(); await tap('share-whatsapp', run);
    show('whatsapp', S.waChats()); next(); await tap('chat-' + to.id, run);
    show('whatsapp', S.waChat(to, [], S.photoTile(photo, 'mini'))); next(); await tap('wa-send', run);
    show('whatsapp', S.waChat(to, [{ me: true, html: S.photoTile(photo, 'mini') }]));
    next(); await say(T.donePhoto(to));
  },
  async share_contact({ subject, to }, run) {
    const next = steps([['व्हाट्सएप खोला', 'Open WhatsApp'], [`${to.hi} चुनी`, `Choose ${to.name}`], ['नंबर भेजा', 'Send number']]);
    goHome(); next(); await tap('app-whatsapp', run);
    show('whatsapp', S.waChats('WhatsApp')); next(); await tap('chat-' + to.id, run);
    const card = `<div class="vcard">${S.avatar(subject, 36)}<b>${escapeHtml(subject.name)}</b><small>+91 ${subject.phone}</small></div>`;
    show('whatsapp', S.waChat(to, [], card)); next(); await tap('wa-send', run);
    show('whatsapp', S.waChat(to, [{ me: true, html: card }]));
    next(); await say(T.doneShare(subject, to));
  },
  async save_contact({ name, number }, run) {
    const next = steps([['संपर्क खोले', 'Open Contacts'], ['नया संपर्क', 'New contact'], ['नाम लिखा', 'Type name'], ['नंबर लिखा', 'Type number'], ['सेव किया', 'Save']]);
    goHome(); next(); await tap('app-contacts', run);
    show('contacts', S.contactsList()); next(); await tap('add-contact', run);
    show('contacts', S.newContact()); next(); await tap('field-name', run);
    await typeInto('contacts', t => S.newContact(t), name, run); next(); await tap('field-phone', run);
    await typeInto('contacts', t => S.newContact(name, t), number, run); next(); await tap('save', run);
    show('contacts', S.contactCard(name, number));
    state.savedContacts.push({ name, number });
    next(); await say(T.doneSave(name));
  },
  async call({ to, number }, run) {
    const ph = number || to.phone;
    const next = steps([['फोन खोला', 'Open Phone'], ['नंबर मिलाया', 'Dial number'], ['फोन लगाया', 'Call']]);
    goHome(); next(); await tap('app-phone', run);
    show('phone', S.dialer()); next();
    await typeInto('phone', t => S.dialer(t), ph, run); next(); await tap('dial-call', run);
    show('phone', S.calling(to, ph));
    next(); await say(T.doneCall(to, ph));
  },
  async play_video({ video, query }, run) {
    const title = video ? video.title : query;
    const titleHi = video ? video.hi : query;
    const next = steps([['यूट्यूब खोला', 'Open YouTube'], ['खोजा', 'Search'], ['वीडियो चुना', 'Pick video'], ['चल रहा है', 'Playing']]);
    goHome(); next(); await tap('app-youtube', run);
    show('youtube', S.ytSearch()); next(); await tap('yt-search', run);
    await typeInto('youtube', t => S.ytSearch(t), query, run);
    show('youtube', S.ytResults(query, title, video?.emoji)); await sleep(500); next(); await tap('yt-0', run);
    show('youtube', S.ytPlayer(title, video?.emoji));
    next(); await say(T.donePlay(state.lang === 'hi' ? titleHi : title));
    if (state.scamDemo) { await sleep(2500); check(run); showPopup(); }
  },
  async install_app({ app }, run) {
    const next = steps([['प्ले स्टोर खोला', 'Open Play Store'], ['ऐप खोजा', 'Search app'], ['असली ऐप जांचा', 'Check it is genuine'], ['इंस्टॉल किया', 'Install'], ['खोला', 'Open']]);
    goHome(); next(); await tap('app-playstore', run);
    show('playstore', S.playStore(app)); next(); await tap('ps-search', run);
    await typeInto('playstore', t => S.playStore(app, 'search', t), app.name, run);
    show('playstore', S.playStore(app, 'page')); next(); await sleep(900); check(run); next(); await tap('install', run);
    show('playstore', S.playStore(app, 'installing')); await sleep(2200); check(run);
    show('playstore', S.playStore(app, 'done')); next(); await tap('open-app', run);
    show('app', S.openedApp(app));
    next(); await say(T.doneInstall(app));
    if (app.money) await say(T.moneyApp());
  },
  async open_app({ app }, run) {
    await say(T.opening(app));
    goHome(); await tap('app-' + app.id, run);
    const screens = {
      phone: () => S.dialer(), contacts: () => S.contactsList(), whatsapp: () => S.waChats('WhatsApp'),
      gallery: () => S.gallery(), youtube: () => S.ytSearch(), playstore: () => S.playStore(null, 'search'),
    };
    show(app.id, screens[app.id]());
  },
};

// "Sakhi, main phas gaya": explain, close the trap, go home.
async function rescue() {
  const run = ++state.run;
  state.pending = null; state.confirm = null;
  hideYesNo(); hideChoices(); $('#action').hidden = true;
  if (window.speechSynthesis) speechSynthesis.cancel();
  const next = steps([['स्क्रीन समझी', 'Read the screen'], ['खतरा हटाया', 'Remove the trap'], ['होम पर लाई', 'Back home']]);
  try {
    next();
    if (state.popup) {
      await say(T.rescueScam()); check(run);
      next(); await tap('popup-close', run); hidePopup();
      await say(T.rescueWhere(S.SCREEN_NAMES[state.screen] || S.SCREEN_NAMES.app)); check(run);
    } else {
      await say(T.rescueWhere(S.SCREEN_NAMES[state.screen] || S.SCREEN_NAMES.app)); check(run);
      next();
    }
    next(); goHome(); await sleep(300);
    next(); await say(T.rescueHome(), { listenAfter: true });
  } catch (e) { if (!(e instanceof Aborted)) console.error(e); }
}

function showPopup() { state.popup = true; $('#popup').innerHTML = S.scamPopup(); $('#popup').hidden = false; }
function hidePopup() { state.popup = false; $('#popup').hidden = true; $('#popup').innerHTML = ''; }

// ---------- Real phone: the genuine apps, one final tap by the user ----------
async function executeReal(intent, slots) {
  const L = (hi, en) => ({ hi, en });
  if (intent === 'play_video') {
    const q = slots.video ? slots.video.q : slots.query;
    return offerRealAction(L('यूट्यूब पर चलाइए', 'Play on YouTube'), () => { window.open('https://www.youtube.com/results?search_query=' + encodeURIComponent(q), '_blank'); });
  }
  if (intent === 'call') {
    const ph = slots.number || slots.to.phone;
    return offerRealAction(L('फोन लगाइए', 'Call now'), () => { location.href = 'tel:+91' + ph; });
  }
  if (intent === 'install_app') {
    return offerRealAction(L('प्ले स्टोर में खोलिए', 'Open in Play Store'), () => { window.open('https://play.google.com/store/apps/details?id=' + slots.app.pkg, '_blank'); });
  }
  if (intent === 'save_contact') {
    return offerRealAction(L('संपर्क में सेव कीजिए', 'Save to contacts'), () => {
      const vcf = `BEGIN:VCARD\r\nVERSION:3.0\r\nFN:${slots.name}\r\nTEL;TYPE=CELL:+91${slots.number}\r\nEND:VCARD\r\n`;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([vcf], { type: 'text/vcard' }));
      a.download = slots.name.replace(/[^\wऀ-ॿ ]/g, '') + '.vcf';
      a.click();
    });
  }
  if (intent === 'send_photo') {
    return offerRealAction(L('व्हाट्सएप पर भेजिए', 'Send on WhatsApp'), async () => {
      const file = await photoFile(slots.photo);
      const text = `${slots.photo.title} 📷`;
      if (navigator.canShare && navigator.canShare({ files: [file] })) await navigator.share({ files: [file], text });
      else window.open(`https://wa.me/91${slots.to.phone}?text=${encodeURIComponent(text)}`, '_blank');
    });
  }
  if (intent === 'share_contact') {
    return offerRealAction(L('व्हाट्सएप पर भेजिए', 'Send on WhatsApp'), () => {
      const text = `${slots.subject.name}: +91 ${slots.subject.phone}`;
      window.open(`https://wa.me/91${slots.to.phone}?text=${encodeURIComponent(text)}`, '_blank');
    });
  }
}

// Draw a sample photo to a real PNG file so it can be shared to WhatsApp.
function photoFile(p) {
  const c = document.createElement('canvas'); c.width = c.height = 800;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 800, 800); grad.addColorStop(0, p.bg[0]); grad.addColorStop(1, p.bg[1]);
  g.fillStyle = grad; g.fillRect(0, 0, 800, 800);
  g.font = '320px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(p.emoji, 400, 360);
  g.font = 'bold 48px sans-serif'; g.fillStyle = '#222'; g.fillText(p.title, 400, 680);
  return new Promise(r => c.toBlob(b => r(new File([b], p.id + '.png', { type: 'image/png' })), 'image/png'));
}

// ---------- Mic permission guide --------------------------------------------
function showMicHelp() { $('#michelp').hidden = false; }

// ---------- Settings & wiring -----------------------------------------------
function applySettings() {
  document.body.dataset.mode = state.mode;
  document.querySelectorAll('[data-lang]').forEach(b => b.classList.toggle('on', b.dataset.lang === state.lang));
  document.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('on', b.dataset.mode === state.mode));
  $('#scam').checked = state.scamDemo;
  $('#modeNote').textContent = state.mode === 'real'
    ? 'Real phone: Sakhi opens the genuine YouTube, Phone, Contacts, Play Store and WhatsApp. You press one green button to finish.'
    : 'Simulator: watch Sakhi do every step on the phone screen by itself.';
  if (state.screen === 'home') goHome();
}

async function init() {
  goHome();
  applySettings();
  $('#mic').addEventListener('click', () => { state.lastInputVoice = true; startListening(); });
  $('#stop').addEventListener('click', () => { stopAll(true); });
  $('#repeat').addEventListener('click', () => { if (state.lastSaid) say(state.lastSaid); });
  $('#yes').addEventListener('click', () => { state.lastInputVoice = false; handle(state.lang === 'hi' ? 'हां' : 'yes', 'tap'); });
  $('#no').addEventListener('click', () => { state.lastInputVoice = false; handle(state.lang === 'hi' ? 'नहीं' : 'no', 'tap'); });
  $('#typeForm').addEventListener('submit', e => {
    e.preventDefault();
    const v = $('#typeBox').value; $('#typeBox').value = '';
    state.lastInputVoice = false; handle(v, 'type');
  });
  document.querySelectorAll('.chip').forEach(c => c.addEventListener('click', () => { state.lastInputVoice = false; handle(c.dataset.say, 'type'); }));
  document.querySelectorAll('[data-lang]').forEach(b => b.addEventListener('click', () => {
    state.lang = b.dataset.lang; localStorage.setItem('sakhi.lang', state.lang); applySettings();
  }));
  document.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => {
    state.mode = b.dataset.mode; localStorage.setItem('sakhi.mode', state.mode); applySettings();
  }));
  $('#scam').addEventListener('change', e => { state.scamDemo = e.target.checked; localStorage.setItem('sakhi.scam', state.scamDemo ? 'on' : 'off'); });
  $('#stuck').addEventListener('click', () => { showPopup(); });
  $('#michelp button').addEventListener('click', () => { $('#michelp').hidden = true; });
  $('#popup').addEventListener('click', async e => {
    if (e.target.closest('.x')) { hidePopup(); say(T.popupClosed()); }
    else if (e.target.closest('.claim')) { stopListening(true); await say(T.rescueScam()); hidePopup(); }
  });

  $('#micStatus').textContent = recSupported ? '🎤 Voice ready' : '⚠️ No speech recognition here: use Chrome, or type';
  try {
    const cfg = await (await fetch('api/config')).json();
    state.ai = !!cfg.ai;
  } catch { state.ai = false; }
  $('#aiStatus').textContent = state.ai ? '🤖 AI understanding: on' : '🤖 AI understanding: key not set (offline rules active)';

  say(T.greet());
}

init();

// Exposed for quick testing in the browser console.
window.sakhi = { handle, understand, state };
