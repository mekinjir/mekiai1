const cfg = require('./config').redis;
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (req.method !== 'GET') { res.statusCode=405; return res.end(JSON.stringify({error:'Method not allowed'})); }
  const url=String(cfg && cfg.url || '').trim().replace(/\/$/,'');
  const token=String(cfg && cfg.token || '').trim();
  if (!/^https:\/\//.test(url) || !token || url.includes('PASTE_UPSTASH_') || token.includes('PASTE_UPSTASH_')) {
    res.statusCode=503; return res.end(JSON.stringify({ok:false,configured:false,error:'Isi REST URL dan REST TOKEN Upstash di api/config.js.'}));
  }
  try {
    const r=await fetch(url+'/ping',{headers:{Authorization:'Bearer '+token}});
    const d=await r.json().catch(()=>({}));
    if(!r.ok || d.result!=='PONG') throw new Error(d.error || 'Ping Upstash gagal');
    return res.end(JSON.stringify({ok:true,configured:true,provider:'Upstash Redis',message:'Koneksi aktif.'}));
  } catch(e) { res.statusCode=502; return res.end(JSON.stringify({ok:false,configured:true,error:e.message||'Koneksi gagal'})); }
};
