// Sakhi server: serves the app and an optional AI endpoint.
// The app works fully without any key. With ANTHROPIC_API_KEY set, unclear
// commands are also understood by Claude.
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'public');
const PORT = Number(process.env.PORT) || 3000;
const API_KEY = (process.env.ANTHROPIC_API_KEY || '').trim();
const MODEL = process.env.SAKHI_MODEL || 'claude-opus-5-5';

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json',
};

const SYSTEM = `You are the language-understanding step of Sakhi, a voice assistant that operates an Android phone for elderly and low-literacy users in India.
The user speaks Hindi, English or Hinglish, sometimes in Devanagari, often with recognition errors.
Known contacts: Sunita (beti), Ramesh (beta), Meena Didi, Meena Aunty, Pappu (pota), Dr. Verma.
Known photos: Pappu's birthday (yesterday), temple visit (today), family, flowers, wedding, sunrise.
Reply with ONLY a JSON object, no prose:
{"intent": one of "send_photo","save_contact","call","play_video","install_app","share_contact","rescue","money","secret","unknown",
 "contact": receiver or person to call (name as spoken) or null,
 "subject": for share_contact, whose number is being shared, or null,
 "number": phone number digits or null,
 "name": name to save a contact as, or null,
 "photo": short description of the photo (e.g. "kal", "birthday") or null,
 "query": what to play on YouTube, or null,
 "app": app name to install, or null}
Use "rescue" when the user is lost, stuck, confused or wants to go back. Use "money" for any payment or money transfer. Use "secret" if asked to reveal an OTP, PIN or password.`;

let client = null;
async function getClient() {
  if (!client) {
    const { default: Anthropic } = await import('@anthropic-ai/sdk');
    client = new Anthropic({ apiKey: API_KEY, timeout: 20_000, maxRetries: 1 });
  }
  return client;
}

async function understandWithAI(text) {
  const anthropic = await getClient();
  const msg = await anthropic.beta.messages.create({
    model: MODEL,
    max_tokens: 1024,
    output_config: { effort: 'low' },
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    system: SYSTEM,
    messages: [{ role: 'user', content: text }],
  });
  if (msg.stop_reason === 'refusal') return { intent: 'unknown' };
  const out = msg.content.filter(b => b.type === 'text').map(b => b.text).join('');
  const json = out.match(/\{[\s\S]*\}/);
  if (!json) return { intent: 'unknown' };
  try { return JSON.parse(json[0]); } catch { return { intent: 'unknown' }; }
}

function send(res, status, body, type = 'application/json') {
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}

function readBody(req, limit = 4096) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => { size += c.length; if (size > limit) { reject(new Error('too large')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const p = decodeURIComponent(url.pathname);

  if (p === '/healthz') return send(res, 200, { ok: true });
  if (p === '/api/config') return send(res, 200, { ai: Boolean(API_KEY) });
  if (p === '/api/understand') {
    if (req.method !== 'POST') return send(res, 405, { error: 'POST only' });
    if (!API_KEY) return send(res, 503, { error: 'key not set' });
    try {
      const { text } = JSON.parse(await readBody(req));
      if (!text || typeof text !== 'string' || text.length > 500) return send(res, 400, { error: 'bad text' });
      return send(res, 200, await understandWithAI(text));
    } catch (e) {
      console.error('AI error:', e.status || '', e.message);
      return send(res, 502, { error: 'ai unavailable' });
    }
  }

  // Static files, with a guard against path traversal.
  const file = path.normalize(path.join(ROOT, p === '/' ? 'index.html' : p));
  if (!file.startsWith(ROOT)) return send(res, 403, 'Forbidden', 'text/plain');
  try {
    const data = await fs.readFile(file);
    return send(res, 200, data, TYPES[path.extname(file)] || 'application/octet-stream');
  } catch {
    return send(res, 404, 'Not found', 'text/plain');
  }
});

server.listen(PORT, () => {
  console.log(`Sakhi is running on http://localhost:${PORT}`);
  console.log(API_KEY ? `AI understanding: on (${MODEL})` : 'AI understanding: key not set (offline rules active)');
});
