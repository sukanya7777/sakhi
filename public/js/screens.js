// HTML for each simulated phone screen. Elements Sakhi "taps" carry data-t ids.
import { CONTACTS, PHOTOS, HOME_APPS } from './data.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const avatar = (c, size = 44) =>
  `<span class="avatar" style="--c:${c.color || '#888'};width:${size}px;height:${size}px;font-size:${Math.round(size * 0.45)}px">${esc((c.name || '?')[0])}</span>`;

export const photoTile = (p, extra = '') =>
  `<div class="photo ${extra}" data-t="photo-${p.id}" style="--a:${p.bg[0]};--b:${p.bg[1]}"><span class="pe">${p.emoji}</span><small>${esc(p.title)}</small></div>`;

const appBar = (title, color = '#fff', bg = '#1a73e8', back = true) =>
  `<div class="appbar" style="background:${bg};color:${color}">${back ? '<span class="back" data-t="back">←</span>' : ''}<b>${esc(title)}</b></div>`;

export function home(lang) {
  const now = new Date();
  const time = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' });
  const date = now.toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Kolkata' });
  return `<div class="home">
    <div class="clock">${esc(time)}</div><div class="date">${esc(date)}</div>
    <div class="grid">${HOME_APPS.map(a => `<div class="app" data-t="app-${a.id}">
      <span class="icon" style="background:${a.color}">${a.emoji}</span><span>${esc(lang === 'hi' ? a.hi : a.label)}</span></div>`).join('')}
    </div></div>`;
}

export function gallery(selectedId) {
  return `${appBar('Gallery', '#222', '#fff')}
    <div class="photos">${PHOTOS.map(p => photoTile(p, p.id === selectedId ? 'sel' : '')).join('')}</div>
    ${selectedId ? '<div class="bottombar"><span>🗑️</span><span>✏️</span><span class="share" data-t="share">⤴ Share</span></div>' : ''}`;
}

export function shareSheet(selectedId) {
  return gallery(selectedId) + `<div class="sheet-over"><div class="share-sheet"><b>Share with</b><div class="share-row">
    <div data-t="share-whatsapp"><span class="icon" style="background:#25d366">💬</span>WhatsApp</div>
    <div><span class="icon" style="background:#ea4335">✉️</span>Gmail</div>
    <div><span class="icon" style="background:#1a73e8">📶</span>Nearby</div></div></div></div>`;
}

export function waChats(title = 'Send to…') {
  return `${appBar(title, '#fff', '#075e54')}<div class="list">${CONTACTS.map(c =>
    `<div class="row" data-t="chat-${c.id}">${avatar(c)}<div><b>${esc(c.name)}</b><small>${esc(c.rel)}</small></div></div>`).join('')}</div>`;
}

export function waChat(contact, bubbles = [], draft = '') {
  return `<div class="wa">${appBar(contact.name, '#fff', '#075e54')}
    <div class="wa-body">${bubbles.map(b => `<div class="bubble ${b.me ? 'me' : ''}">${b.html}<span class="tick">${b.me ? '✓✓' : ''}</span></div>`).join('')}</div>
    <div class="wa-input"><div class="field">${draft || '<i>Message</i>'}</div><span class="send" data-t="wa-send">➤</span></div></div>`;
}

export function contactsList(highlightId) {
  return `${appBar('Contacts', '#fff', '#1a73e8', true)}<div class="list">${CONTACTS.map(c =>
    `<div class="row ${c.id === highlightId ? 'hl' : ''}">${avatar(c)}<div><b>${esc(c.name)}</b><small>+91 ${esc(c.phone)}</small></div></div>`).join('')}</div>
    <span class="fab" data-t="add-contact">＋</span>`;
}

export function newContact(name = '', phone = '') {
  return `${appBar('New contact', '#fff', '#1a73e8')}
    <div class="form">
      <label>Name<div class="input" data-t="field-name">${esc(name) || '<i>Name</i>'}</div></label>
      <label>Phone<div class="input" data-t="field-phone">${phone ? '+91 ' + esc(phone) : '<i>Phone</i>'}</div></label>
      <span class="btn primary" data-t="save">Save</span></div>`;
}

export function contactCard(name, phone) {
  const c = { name, color: '#2a9d8f' };
  return `${appBar('Contact', '#fff', '#1a73e8')}<div class="card-center">${avatar(c, 96)}<h3>${esc(name)}</h3>
    <p>+91 ${esc(phone)}</p><p class="ok">✓ Saved</p></div>`;
}

export function dialer(number = '') {
  return `${appBar('Phone', '#fff', '#34a853')}<div class="dial"><div class="dial-num">${esc(number) || '&nbsp;'}</div>
    <div class="keys">${'123456789*0#'.split('').map(k => `<span>${k}</span>`).join('')}</div>
    <span class="call-btn" data-t="dial-call">📞</span></div>`;
}

export function calling(contact, number) {
  return `<div class="calling">${avatar(contact || { name: '#', color: '#34a853' }, 110)}<h2>${esc(contact ? contact.name : number)}</h2>
    <p>+91 ${esc(number)}</p><p class="pulse-text">Calling…</p><span class="end" data-t="end-call">📞</span></div>`;
}

export function ytSearch(query = '') {
  return `<div class="yt">${appBar('YouTube', '#fff', '#ff0000')}<div class="yt-search" data-t="yt-search">🔍 ${esc(query) || '<i>Search</i>'}</div></div>`;
}

export function ytResults(query, title, emoji) {
  const rows = [title, title + ' (full)', title + ' – live'];
  return `<div class="yt">${appBar('YouTube', '#fff', '#ff0000')}<div class="yt-search">🔍 ${esc(query)}</div>
    ${rows.map((r, i) => `<div class="yt-row" data-t="yt-${i}"><div class="thumb">${emoji || '▶️'}</div><div><b>${esc(r)}</b><small>Video · ${3 + i * 4}:0${i} min</small></div></div>`).join('')}</div>`;
}

export function ytPlayer(title, emoji) {
  return `<div class="yt">${appBar('YouTube', '#fff', '#ff0000')}<div class="player"><span>${emoji || '▶️'}</span><div class="bar"><i></i></div></div>
    <h3 class="yt-title">${esc(title)}</h3><p class="muted">▶ Playing</p></div>`;
}

export function playStore(app, state = 'search', query = '') {
  if (state === 'search') return `${appBar('Play Store', '#222', '#fff')}<div class="yt-search" data-t="ps-search">🔍 ${esc(query) || '<i>Search apps</i>'}</div>`;
  const btn = state === 'page' ? '<span class="btn green" data-t="install">Install</span>'
    : state === 'installing' ? '<div class="progress"><i></i></div><p class="muted">Installing…</p>'
      : '<span class="btn green" data-t="open-app">Open</span>';
  return `${appBar('Play Store', '#222', '#fff')}<div class="ps-app"><span class="icon big" style="background:${app.color}">${app.emoji}</span>
    <div><h3>${esc(app.name)}</h3><p class="ok">✓ Verified developer · Asli app</p></div></div>${btn}`;
}

export function openedApp(app) {
  return `<div class="card-center"><span class="icon big" style="background:${app.color}">${app.emoji}</span><h3>${esc(app.name || app.label)}</h3><p class="muted">App is open</p></div>`;
}

export function scamPopup() {
  return `<div class="popup"><span class="x" data-t="popup-close">×</span>
    <div class="confetti">🎉🎁🎉</div><h3>Congratulations!</h3><p>You have won <b>₹25,000</b>! Enter your bank details to claim now.</p>
    <span class="btn claim">CLAIM NOW</span><small>Offer ends in 00:59</small></div>`;
}

export const SCREEN_NAMES = {
  home: { hi: 'होम स्क्रीन', en: 'the home screen' },
  gallery: { hi: 'फोटो गैलरी', en: 'the photo gallery' },
  whatsapp: { hi: 'व्हाट्सएप', en: 'WhatsApp' },
  contacts: { hi: 'संपर्क सूची', en: 'your contacts' },
  phone: { hi: 'फोन', en: 'the phone dialler' },
  youtube: { hi: 'यूट्यूब', en: 'YouTube' },
  playstore: { hi: 'प्ले स्टोर', en: 'the Play Store' },
  app: { hi: 'एक ऐप', en: 'an app' },
};
