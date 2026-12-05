const API_KEY = 'tvly-2ZpMpj-pbFFoKO6sqBXIV1s4Raab4dIQeLXWFhlJqztVYXAqK'; // Isi langsung: 'tvly-xxxx' (jangan taruh key di frontend)
module.exports = async (req, res) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  const send = (status, data) => { res.statusCode = status; res.end(JSON.stringify(data)); };
  if (req.method !== 'POST') return send(405, { error: 'Method not allowed' });
  const key = API_KEY;
  if (!key) return send(200, { skipped: true, results: [] });
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (_) { body = {}; } }
  const query = body && typeof body.query === 'string' ? body.query.trim().slice(0, 500) : '';
  if (!query) return send(400, { error: 'Query pencarian kosong' });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch('https://api.tavily.com/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({ api_key: key, query, search_depth: 'basic', topic: 'general', max_results: 5, include_answer: false, include_raw_content: false })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) { return send(200, { skipped: true, results: [] }); }
    const results = (Array.isArray(data.results) ? data.results : []).slice(0, 5).map(x => ({
      title: String(x.title || x.url || 'Sumber web').slice(0, 220),
      url: String(x.url || '').slice(0, 1000),
      content: String(x.content || '').slice(0, 1800),
      score: Number(x.score || 0)
    })).filter(x => /^https?:\/\//i.test(x.url));
    return send(200, { query, results });
  } catch (e) {
    return send(200, { skipped: true, results: [] });
  } finally { clearTimeout(timer); }
};
