let cfg;
try { cfg = require('./config').redis; } catch (e) {
  module.exports = (req, res) => {
    res.statusCode = 500;
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ ok: false, stage: 'config_load', error: e.message || 'Konfigurasi gagal dimuat' }));
  };
  return;
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (req.method !== 'GET') { res.statusCode = 405; return res.end(JSON.stringify({ error: 'Method not allowed' })); }
  const url = String(cfg && cfg.url || '').trim().replace(/\/$/, '');
  const token = String(cfg && cfg.token || '').trim();
  if (!/^https:\/\//.test(url) || !token || token.includes('ISI_UPSTASH_REST_TOKEN_DI_SINI') || url.includes('PASTE_UPSTASH_') || token.includes('PASTE_UPSTASH_')) {
    res.statusCode = 503;
    return res.end(JSON.stringify({ ok: false, configured: false, stage: 'config_check', error: 'REST URL atau REST TOKEN Upstash belum diisi di api/config.js.' }));
  }
  try {
    const r = await fetch(url + '/ping', { headers: { Authorization: 'Bearer ' + token } });
    const d = await r.json().catch(() => ({}));
    if (!r.ok || d.result !== 'PONG') throw new Error(d.error || ('Ping Upstash gagal (HTTP ' + r.status + ')'));
    return res.end(JSON.stringify({ ok: true, configured: true, provider: 'Upstash Redis', message: 'Koneksi aktif.' }));
  } catch (e) {
    res.statusCode = 502;
    return res.end(JSON.stringify({ ok: false, configured: true, stage: 'redis_ping', error: e.message || 'Koneksi gagal' }));
  }
};
