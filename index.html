const dns = require('dns').promises;
const net = require('net');

const MAX_BYTES = 1500000;
const MAX_TEXT = 12000;

function privV4(ip) {
  const p = ip.split('.').map(Number);
  return (
    p[0] === 0 || p[0] === 10 || p[0] === 127 || p[0] >= 224 ||
    (p[0] === 169 && p[1] === 254) ||
    (p[0] === 172 && p[1] >= 16 && p[1] <= 31) ||
    (p[0] === 192 && p[1] === 168) ||
    (p[0] === 100 && p[1] >= 64 && p[1] <= 127)
  );
}
function isPrivate(ip) {
  if (net.isIPv4(ip)) return privV4(ip);
  const l = ip.toLowerCase();
  if (l === '::1' || l === '::' || l.startsWith('fc') || l.startsWith('fd') || l.startsWith('fe80')) return true;
  const m = l.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (m) return privV4(m[1]);
  return false;
}
async function checkUrl(u) {
  if (!/^https?:$/.test(u.protocol)) throw new Error('Hanya link http/https yang bisa dibuka');
  if (u.port && u.port !== '80' && u.port !== '443') throw new Error('Port link tidak diizinkan');
  const h = u.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (h === 'localhost' || h.endsWith('.local') || h.endsWith('.internal')) throw new Error('Alamat ini tidak diizinkan');
  const addrs = net.isIP(h) ? [{ address: h }] : await dns.lookup(h, { all: true });
  if (!addrs.length || addrs.some((a) => isPrivate(a.address))) throw new Error('Alamat ini tidak diizinkan');
}
function decode(s) {
  return s
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => { try { return String.fromCodePoint(+n); } catch (e) { return ''; } });
}
function extract(html) {
  const tm = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  let t = html
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<head[\s>][\s\S]*?<\/head>/i, ' ')
    .replace(/<(script|style|noscript|svg|iframe|template)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<\/(p|div|li|h[1-6]|tr|section|article|header|footer|ul|ol|table)>|<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, ' ');
  t = decode(t).replace(/[ \t\f\v]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  return { title: decode(tm ? tm[1] : '').replace(/\s+/g, ' ').trim().slice(0, 200), text: t };
}

module.exports = async (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  const fail = (code, msg) => { res.statusCode = code; res.end(JSON.stringify({ error: msg })); };
  if (req.method !== 'POST') return fail(405, 'Method not allowed');
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = {}; } }
  let url = body && body.url;
  if (!url || typeof url !== 'string') return fail(400, 'URL kosong');

  try {
    let r = null;
    for (let hop = 0; hop < 4; hop++) {
      const u = new URL(url);
      await checkUrl(u);
      const ctl = new AbortController();
      const timer = setTimeout(() => ctl.abort(), 9000);
      try {
        r = await fetch(u.href, {
          redirect: 'manual',
          signal: ctl.signal,
          headers: {
            'User-Agent': 'Mozilla/5.0 (compatible; MekiAI/1.0)',
            'Accept': 'text/html,text/plain,application/json;q=0.9,*/*;q=0.5',
            'Accept-Language': 'id,en;q=0.8',
          },
        });
      } finally { clearTimeout(timer); }
      if (r.status >= 300 && r.status < 400 && r.headers.get('location')) {
        url = new URL(r.headers.get('location'), u.href).href;
        r = null;
        continue;
      }
      break;
    }
    if (!r) return fail(502, 'Terlalu banyak pengalihan link');
    if (!r.ok) return fail(502, 'Situs membalas HTTP ' + r.status);
    const ct = (r.headers.get('content-type') || '').toLowerCase();
    if (!/text\/|json|xml/.test(ct)) return fail(415, 'Jenis konten tidak didukung (' + (ct || 'tidak diketahui') + ')');

    const chunks = []; let total = 0;
    for await (const c of r.body) {
      chunks.push(c); total += c.length;
      if (total > MAX_BYTES) break;
    }
    const raw = Buffer.concat(chunks.map((c) => Buffer.from(c))).toString('utf8');
    let out;
    if (/html/.test(ct)) out = extract(raw);
    else out = { title: '', text: raw.trim() };
    if (!out.text) return fail(422, 'Halaman kosong atau isinya dimuat lewat JavaScript');
    const truncated = out.text.length > MAX_TEXT;
    res.statusCode = 200;
    res.end(JSON.stringify({ url, title: out.title, text: out.text.slice(0, MAX_TEXT), truncated }));
  } catch (e) {
    fail(502, e.name === 'AbortError' ? 'Situs terlalu lama merespons' : (e.message || 'Gagal membuka link'));
  }
};
