// Sandak front-end: talks to the Node.js server through /api.
const $ = s => document.querySelector(s);
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const api = (path, opt) => fetch('/api/' + path, opt).then(async r => {
  const d = await r.json(); if (!r.ok) throw new Error(d.error || 'Error ' + r.status); return d; });

async function init() {
  const [dev, ins, faq] = await Promise.all([api('devices'), api('insurance'), api('faqs')]);
  $('#deviceList').innerHTML = dev.map(d => `<details><summary>${esc(d.name)}</summary><p>${esc(d.used_for)}</p><ol>` +
    d.how_to_use.split('|').map(s => `<li>${esc(s)}</li>`).join('') + '</ol></details>').join('');
  $('#insList').innerHTML = ins.map(i => `<details><summary>${esc(i.name)}</summary><p><strong>Who it is for:</strong> ${esc(i.who_for)}</p><p><strong>What it covers:</strong> ${esc(i.covers)}</p></details>`).join('');
  $('#faqList').innerHTML = faq.map(f => `<details><summary>${esc(f.question)}</summary><p>${esc(f.answer)}</p></details>`).join('');
  showHistory();
  if ((await api('settings')).hasKey) $('#keymsg').textContent = ' A key is saved on the server.';
}
async function showHistory() {
  const r = await api('history');
  $('#history').innerHTML = r.length
    ? r.map(x => `<li>${esc(x.symptom)}<small>${esc(x.suggestion.split('\n')[0])} (${esc(x.created_at)})</small></li>`).join('')
    : '<li>No questions yet. Your questions will appear here.</li>';
}
function say(text, isError) {
  const a = $('#answer'); a.style.display = 'block'; a.className = isError ? 'err' : ''; a.textContent = text;
  $('#listen').hidden = isError || !text.startsWith('Suggestion');
}
async function ask() {
  const q = $('#q').value.trim();
  if (!q) return say('Please write how you feel first.', true);
  say('Sandak is thinking...');
  try {
    const d = await api('ask', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question: q }) });
    say(d.answer); showHistory();
  } catch (e) { say('Sandak could not answer. ' + e.message + '.', true); }
}
function go(v) {
  document.querySelectorAll('nav [data-view]').forEach(x => x.classList.toggle('on', x.dataset.view === v));
  document.querySelectorAll('.view').forEach(x => x.hidden = x.id !== v);
  window.scrollTo(0, 0);
}
document.querySelectorAll('[data-view]').forEach(b => b.onclick = () => go(b.dataset.view));
document.querySelectorAll('.chip').forEach(c => c.onclick = () => { $('#q').value = c.textContent; $('#q').focus(); });
$('#go').onclick = ask;
$('#savekey').onclick = async () => {
  try { await api('settings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key: $('#key').value }) });
    $('#key').value = ''; $('#keymsg').textContent = ' Saved on the server.'; } catch (e) { $('#keymsg').textContent = ' ' + e.message; }
};
let size = 20;
const setSize = n => { size = Math.max(16, Math.min(30, n)); document.documentElement.style.fontSize = size + 'px'; };
$('#bigger').onclick = () => setSize(size + 2);
$('#smaller').onclick = () => setSize(size - 2);
$('#contrast').onclick = e => e.target.setAttribute('aria-pressed', document.documentElement.classList.toggle('hc'));
$('#listen').onclick = () => { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance($('#answer').textContent); u.lang = 'en-US'; u.rate = 0.9; speechSynthesis.speak(u); };
init().catch(e => say('Could not load data from the server. ' + e.message, true));
