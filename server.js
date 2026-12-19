// Sandak backend: a Node.js server (no npm install needed).
// It serves the website, keeps the SQL database (SQLite) and talks to Gemini.
const http = require('http'), fs = require('fs'), path = require('path');
const initSqlJs = require('./lib/sql-wasm.js');

// Read optional .env file (GEMINI_API_KEY=...)
try { fs.readFileSync(path.join(__dirname, '.env'), 'utf8').split(/\r?\n/).forEach(l => {
  const m = l.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, ''); }); } catch (e) {}

const PORT = process.env.PORT || 3000;
const PUBLIC = path.join(__dirname, '..', 'frontend');
const DB_FILE = path.join(__dirname, 'data', 'sandak.db');
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript' };
const SYSTEM = `You are Sandak, a friendly health guidance helper for elderly people in Egypt.
Use short, simple sentences and plain words. Do not use markdown symbols.
Start with exactly one line: "Suggestion: See a doctor", "Suggestion: Use a medical device" or "Suggestion: Basic medication and rest".
Then give 2 to 4 short sentences explaining why and what to do next.
If it could be an emergency (chest pain, trouble breathing, signs of stroke, heavy bleeding, fainting), tell the person to call the ambulance on 123 now.
Never give medicine doses. End with: "This is general guidance, not a diagnosis."`;

let db;
const save = () => { fs.mkdirSync(path.dirname(DB_FILE), { recursive: true }); fs.writeFileSync(DB_FILE, Buffer.from(db.export())); };
const rows = (sql, p = []) => { const st = db.prepare(sql); st.bind(p); const o = []; while (st.step()) o.push(st.getAsObject()); st.free(); return o; };
const setting = k => process.env[k.toUpperCase()] || (rows('SELECT value FROM settings WHERE key = ?', [k])[0] || {}).value || '';
const send = (res, code, data, type = 'application/json') => {
  res.writeHead(code, { 'Content-Type': type });
  res.end(typeof data === 'string' || Buffer.isBuffer(data) ? data : JSON.stringify(data));
};
const readBody = req => new Promise(ok => { let b = ''; req.on('data', c => { b += c; if (b.length > 1e5) req.destroy(); });
  req.on('end', () => { try { ok(JSON.parse(b || '{}')); } catch (e) { ok({}); } }); });

async function ask(req, res) {
  const q = String((await readBody(req)).question || '').trim().slice(0, 1000);
  if (!q) return send(res, 400, { error: 'Please write how you feel first.' });
  const key = setting('gemini_api_key');
  if (!key) return send(res, 400, { error: 'No API key yet. Open Settings below and save your Gemini key.' });
  let r, d;
  try {
    r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + (setting('gemini_model') || 'gemini-2.5-flash') + ':generateContent', {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({ systemInstruction: { parts: [{ text: SYSTEM }] }, contents: [{ role: 'user', parts: [{ text: q }] }] }) });
    d = await r.json();
  } catch (e) { return send(res, 502, { error: 'Could not reach Gemini. Check the internet connection' }); }
  if (!r.ok) return send(res, 502, { error: (d.error && d.error.message) || 'Gemini error ' + r.status });
  const text = (((d.candidates || [])[0] || {}).content || { parts: [] }).parts.map(p => p.text || '').join('').trim();
  if (!text) return send(res, 502, { error: 'Gemini sent an empty answer' });
  db.run('INSERT INTO symptom_log (symptom, suggestion) VALUES (?, ?)', [q, text]); save();
  send(res, 200, { answer: text });
}

const server = http.createServer(async (req, res) => {
  const p = new URL(req.url, 'http://x').pathname;
  try {
    if (p === '/api/devices') return send(res, 200, rows('SELECT * FROM devices'));
    if (p === '/api/insurance') return send(res, 200, rows('SELECT * FROM insurance'));
    if (p === '/api/faqs') return send(res, 200, rows('SELECT * FROM faqs'));
    if (p === '/api/history') return send(res, 200, rows('SELECT symptom, suggestion, created_at FROM symptom_log ORDER BY id DESC LIMIT 5'));
    if (p === '/api/settings' && req.method === 'GET') return send(res, 200, { hasKey: !!setting('gemini_api_key') });
    if (p === '/api/settings' && req.method === 'POST') {
      db.run('INSERT OR REPLACE INTO settings VALUES (?, ?)', ['gemini_api_key', String((await readBody(req)).key || '').trim()]); save();
      return send(res, 200, { ok: true });
    }
    if (p === '/api/ask' && req.method === 'POST') return await ask(req, res);
    const f = path.join(PUBLIC, p === '/' ? 'index.html' : p);
    if (!f.startsWith(PUBLIC) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return send(res, 404, 'Not found', 'text/plain');
    send(res, 200, fs.readFileSync(f), TYPES[path.extname(f)] || 'application/octet-stream');
  } catch (e) { send(res, 500, { error: e.message }); }
});

initSqlJs({ locateFile: f => path.join(__dirname, 'lib', f) }).then(SQL => {
  if (fs.existsSync(DB_FILE)) db = new SQL.Database(fs.readFileSync(DB_FILE));
  else { db = new SQL.Database(); db.run(fs.readFileSync(path.join(__dirname, '..', 'database', 'database.sql'), 'utf8')); save(); }
  server.listen(PORT, () => console.log('Sandak is running. Open http://localhost:' + PORT));
});
