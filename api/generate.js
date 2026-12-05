const https = require('https');
const { waitUntil } = require('@vercel/functions');
const privateConfig = require('./config').redis;
const HOST = 'ai.saria.my.id';
const PATH = '/v1/chat/completions';
const API_KEY = require('./chat').apiKey || ''; // gunakan API key yang sama dari api/chat.js
const TTL = 2592000;
const safeId = id => String(id || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 100);
function storageFrom() {
  const url = String(privateConfig && privateConfig.url || '').trim().replace(/\/$/, '');
  const token = String(privateConfig && privateConfig.token || '').trim();
  if (!/^https:\/\//.test(url) || !token || url.includes('PASTE_UPSTASH_') || token.includes('PASTE_UPSTASH_')) {
    throw new Error('Isi REST URL dan REST TOKEN Upstash di api/config.js, lalu redeploy.');
  }
  return { url, token };
}
function key(id, suffix) { return 'meki:job:' + safeId(id) + ':' + suffix; }
async function kvRequest(s, method, k, body) {
  const headers = { Authorization: 'Bearer ' + s.token };
  let endpoint;
  let options = { method: 'GET', headers };
  if (method === 'GET') {
    endpoint = '/get/' + encodeURIComponent(k);
  } else if (method === 'POST') {
    // Kirim SET sebagai command JSON ke REST root. Format /set/key/value
    // bisa gagal diparse Upstash untuk value panjang/ter-encode dan memicu
    // ERR wrong number of arguments for 'set' command.
    endpoint = '';
    headers['Content-Type'] = 'application/json';
    options = { method: 'POST', headers, body: JSON.stringify(['SET', k, String(body)]) };
  } else if (method === 'DELETE') {
    endpoint = '/del/' + encodeURIComponent(k);
  } else {
    throw new Error('Operasi Redis tidak dikenal');
  }
  const r = await fetch(s.url + endpoint, options);
  const data = await r.json().catch(() => ({}));
  if (method === 'GET' && data.result == null) return null;
  if (!r.ok || data.error) throw new Error('Upstash Redis: ' + (data.error || ('HTTP ' + r.status)));
  return data.result == null ? null : String(data.result);
}
function splitUtf8(text, maxBytes = 10000) {
  const chunks = []; let part = '', bytes = 0;
  for (const ch of String(text || '')) {
    const n = Buffer.byteLength(ch, 'utf8');
    if (bytes + n > maxBytes && part) { chunks.push(part); part = ''; bytes = 0; }
    part += ch; bytes += n;
  }
  if (part || !chunks.length) chunks.push(part);
  return chunks;
}
async function readJob(s, id) {
  const raw = await kvRequest(s, 'GET', key(id, 'meta'));
  if (!raw) return null;
  let meta; try { meta = JSON.parse(raw); } catch (_) { return null; }
  const count = Math.min(2000, Math.max(0, Number(meta.chunkCount) || 0));
  const parts = await Promise.all(Array.from({ length: count }, (_, i) => kvRequest(s, 'GET', key(id, 'c' + i))));
  return { ...meta, content: parts.map(x => x || '').join('') };
}
async function writeJob(s, id, job) {
  const parts = splitUtf8(job.content || '');
  const oldCount = Math.max(0, Number(job.chunkCount) || 0);
  await Promise.all(parts.map((part, i) => kvRequest(s, 'POST', key(id, 'c' + i), part)));
  if (oldCount > parts.length) await Promise.all(Array.from({ length: oldCount - parts.length }, (_, i) => kvRequest(s, 'DELETE', key(id, 'c' + (parts.length + i))).catch(() => null)));
  const meta = { ...job, content: undefined, chunkCount: parts.length };
  await kvRequest(s, 'POST', key(id, 'meta'), JSON.stringify(meta));
}
function parseBody(req) {
  if (req.body && typeof req.body === 'object') return Promise.resolve(req.body);
  if (typeof req.body === 'string') { try { return Promise.resolve(JSON.parse(req.body)); } catch (_) {} }
  return new Promise((resolve, reject) => { const chunks=[]; req.on('data',c=>chunks.push(c)); req.on('end',()=>{try{resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')||'{}'))}catch(e){reject(e)}}); req.on('error',reject); });
}
function extractText(choice) {
  let d = choice && choice.delta && choice.delta.content != null ? choice.delta.content
    : choice && choice.message && choice.message.content != null ? choice.message.content
    : choice && choice.text != null ? choice.text : '';
  if (Array.isArray(d)) d = d.map(x => typeof x === 'string' ? x : (x.text || x.content || '')).join('');
  return typeof d === 'string' ? d : '';
}
function consumeSSELine(line, state) {
  const item = String(line || '').trim();
  if (!item.startsWith('data:')) return;
  const data = item.slice(5).trim();
  if (!data || data === '[DONE]') return;
  try {
    const parsed = JSON.parse(data);
    const choice = parsed.choices && parsed.choices[0];
    if (!choice) return;
    if (choice.finish_reason) state.finish = choice.finish_reason;
    const text = extractText(choice);
    if (text) state.content += text;
  } catch (_) {}
}
async function runJob(s, id, payload) {
  let job = await readJob(s, id);
  if (!job || job.status === 'cancelled') return;
  let content = job.content || '', finish = job.finish || null, lastWrite = Date.now(), lastCancelCheck = 0;
  // Tandai job berjalan sejak upstream mulai diproses agar UI tidak tertahan
  // pada status queued ketika provider membutuhkan waktu untuk token pertama.
  job = { ...job, status: 'running', updatedAt: Date.now() };
  await writeJob(s, id, job);
  const persist = async status => {
    const current = await readJob(s, id);
    if (current && current.status === 'cancelled') return false;
    job = { ...job, status, content, finish, updatedAt: Date.now() };
    await writeJob(s, id, job);
    return true;
  };
  try {
    if (!API_KEY || API_KEY === 'ISI_API_KEY_AI_DI_SINI') throw new Error('API key AI belum diisi di api/chat.js.');
    const headers = { 'Content-Type': 'application/json' };
    if (API_KEY) headers.Authorization = 'Bearer ' + API_KEY;
    const requestBody = { model: payload.model, messages: payload.messages, stream: true, max_tokens: payload.max_tokens || 8192 };
    const upstream = await new Promise((resolve, reject) => {
      const r = https.request({ hostname: HOST, port: 443, path: PATH, method: 'POST', headers }, res => resolve(res));
      r.setTimeout(120000, () => r.destroy(new Error('Provider terlalu lama tidak merespons (timeout 120 detik).')));
      r.on('error', reject); r.end(JSON.stringify(requestBody));
    });
    if ((upstream.statusCode || 500) >= 400) {
      const chunks=[]; for await (const c of upstream) chunks.push(c);
      throw new Error('Provider HTTP ' + upstream.statusCode + ': ' + Buffer.concat(chunks).toString('utf8').slice(0, 500));
    }
    let buffer = '';
    for await (const chunk of upstream) {
      // Jangan membaca seluruh job dari Redis untuk setiap potongan SSE.
      // Itu membuat respons makin lambat saat jawaban sudah panjang.
      if (Date.now() - lastCancelCheck > 5000) {
        lastCancelCheck = Date.now();
        const current = await kvRequest(s, 'GET', key(id, 'meta'));
        if (current) { try { if (JSON.parse(current).status === 'cancelled') { upstream.destroy(); return; } } catch (_) {} }
      }
      buffer += chunk.toString('utf8');
      const lines = buffer.split(/\r?\n/); buffer = lines.pop() || '';
      for (const line of lines) {
        const state = { content, finish };
        consumeSSELine(line, state);
        content = state.content; finish = state.finish;
      }
      if (Date.now() - lastWrite > 1500) { lastWrite = Date.now(); if (!(await persist('running'))) { upstream.destroy(); return; } }
    }
    // Beberapa upstream mengirim event SSE terakhir tanpa newline penutup.
    // Proses sisa buffer agar potongan jawaban terakhir tidak hilang.
    if (buffer.trim()) {
      const state = { content, finish };
      consumeSSELine(buffer, state);
      content = state.content; finish = state.finish;
    }
    if (!content.trim()) {
      const fallbackHeaders = { 'Content-Type': 'application/json' }; if (API_KEY) fallbackHeaders.Authorization = 'Bearer ' + API_KEY;
      const fallback = await new Promise((resolve,reject)=>{const r=https.request({hostname:HOST,port:443,path:PATH,method:'POST',headers:fallbackHeaders},res=>resolve(res));r.setTimeout(120000,()=>r.destroy(new Error('Provider terlalu lama tidak merespons (timeout 120 detik).')));r.on('error',reject);r.end(JSON.stringify({...payload,stream:false}));});
      const chunks=[]; for await(const c of fallback) chunks.push(c);
      const j=JSON.parse(Buffer.concat(chunks).toString('utf8')||'{}'); const c=j.choices&&j.choices[0]; content=extractText(c); finish=c&&c.finish_reason||finish;
    }
    if (!content.trim()) throw new Error('Model tidak mengirim teks jawaban.');
    job = { ...job, status: 'completed', content, finish, updatedAt: Date.now() };
    await writeJob(s, id, job);
  } catch (e) {
    const current = await readJob(s, id);
    if (current && current.status === 'cancelled') return;
    job = { ...job, status: 'failed', content, finish, error: e.message || 'Generation gagal', updatedAt: Date.now() };
    await writeJob(s, id, job);
  }
}
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  const send = (code, data) => { res.statusCode = code; res.end(JSON.stringify(data)); };
  try {
    const body = req.method === 'POST' ? await parseBody(req) : {};
    const s = storageFrom();
    if (req.method === 'GET') {
      const id = safeId(req.query && req.query.id); if (!id) return send(400,{error:'ID job kosong'});
      const job = await readJob(s, id); if (!job) return send(404,{error:'Job tidak ditemukan atau sudah kedaluwarsa'});
      return send(200,{id,status:job.status,content:job.content||'',finish:job.finish||null,error:job.error||null,updatedAt:job.updatedAt||null});
    }
    const id = safeId(body.id || (req.query && req.query.id));
    if (!/^[a-zA-Z0-9_-]{8,100}$/.test(id)) return send(400,{error:'ID job tidak valid'});
    if (req.method === 'DELETE') {
      const job = await readJob(s, id); if (!job) return send(404,{error:'Job tidak ditemukan'});
      await writeJob(s,id,{...job,status:'cancelled',updatedAt:Date.now()}); return send(200,{id,status:'cancelled',content:job.content||''});
    }
    if (req.method !== 'POST') return send(405,{error:'Method not allowed'});
    if (!Array.isArray(body.messages) || !body.messages.length || typeof body.model !== 'string') return send(400,{error:'Payload generation tidak lengkap'});
    const old = await readJob(s, id);
    if (old) return send(202,{id,status:old.status,content:old.content||''});
    const job={status:'queued',content:'',finish:null,chunkCount:0,createdAt:Date.now(),updatedAt:Date.now()};
    await writeJob(s,id,job);
    waitUntil(runJob(s,id,{model:body.model,messages:body.messages,max_tokens:body.max_tokens||8192}));
    return send(202,{id,status:'queued',content:''});
  } catch (e) { return send(500,{error:e.message||'Kesalahan server'}); }
};
