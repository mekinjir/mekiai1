const https = require('https');

const HOST = 'ai.saria.my.id';
const PATH = '/v1/chat/completions';
const API_KEY = 'sk-local-e0e6128ceb57c153bb14daefbf513400852f75204d681522'; // contoh: 'sk-xxxx' (gunakan key provider yang valid)

function readBody(req) {
  if (req.body !== undefined && req.body !== null) {
    return Promise.resolve(typeof req.body === 'string' || Buffer.isBuffer(req.body) ? req.body : JSON.stringify(req.body));
  }
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    res.statusCode = 405;
    return res.end(JSON.stringify({ error: 'Method not allowed' }));
  }
  let body;
  try { body = await readBody(req); } catch (e) {
    res.statusCode = 400;
    return res.end(JSON.stringify({ error: 'Body tidak terbaca' }));
  }
  const headers = { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) };
  if (API_KEY) headers.Authorization = 'Bearer ' + API_KEY;

  const up = https.request({ hostname: HOST, port: 443, path: PATH, method: 'POST', headers }, (r) => {
    res.writeHead(r.statusCode || 502, {
      'Content-Type': r.headers['content-type'] || 'application/json',
      'Cache-Control': 'no-cache, no-transform',
      'X-Accel-Buffering': 'no',
    });
    r.pipe(res);
  });
  up.on('error', (e) => {
    if (!res.headersSent) res.writeHead(502, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Gagal konek ke upstream: ' + e.message }));
  });
  res.on('close', () => up.destroy());
  up.end(body);
};

// Dipakai juga oleh endpoint generation agar kedua jalur memakai API key yang sama.
module.exports.apiKey = API_KEY;
