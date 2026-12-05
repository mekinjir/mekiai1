(function(){
  const app = document.getElementById("app");
  if (!app) throw new Error("Elemen #app tidak ditemukan");
  app.innerHTML = `<header>
  <button class="ib" id="menuBtn" type="button" aria-label="Buka menu">${MEKI_ICONS.icon1}</button>
  <h1>Meki AI</h1>
  <div class="dd" id="dd">
    <button class="dd-btn" id="ddBtn" type="button" aria-haspopup="listbox" aria-expanded="false"><span id="ddLabel"></span>${MEKI_ICONS.icon2}</button>
    <div class="dd-menu" id="ddMenu" role="listbox"></div>
  </div>
  <div class="dd personality" id="personality">
    <button class="dd-btn" id="personBtn" type="button" aria-haspopup="listbox" aria-expanded="false"><span id="personLabel">MEKI DEFAULT</span>${MEKI_ICONS.icon3}</button>
    <div class="dd-menu" id="personMenu" role="listbox"></div>
  </div>
</header>
<div id="chat"></div>
<button id="scrollBottom" type="button" aria-label="Ke pesan terbaru" title="Ke bawah">${MEKI_ICONS.icon4}</button>
<form id="form">
  <div id="thumbs"></div>
  <input type="file" id="file" multiple hidden>
  <input type="file" id="photo" accept="image/*" multiple hidden>
  <div class="composer-row">
    <div class="attach-wrap">
      <button class="ib" id="attBtn" type="button" aria-label="Tambah lampiran" title="Tambah lampiran" aria-expanded="false">${MEKI_ICONS.icon5}</button>
      <div class="attach-menu" id="attachMenu" hidden>
        <button type="button" id="photoChoice"><span class="attach-icon">${MEKI_ICONS.iconPhoto || '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9" r="1.5"/><path d="m21 15-5-5L5 20"/></svg>'}</span><span><b>Foto</b><small>Pilih dari galeri</small></span></button>
        <button type="button" id="fileChoice"><span class="attach-icon">${MEKI_ICONS.iconFile || '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h8"/></svg>'}</span><span><b>File</b><small>Pilih dokumen atau file</small></span></button>
      </div>
    </div>
    <textarea id="input" rows="1" placeholder="Tulis pesan…" autocomplete="off"></textarea>
    <button class="ib" id="micBtn" type="button" aria-label="Dikte suara" title="Dikte suara">${MEKI_ICONS.icon6}</button>
    <button id="send" type="submit" aria-label="Kirim" title="Kirim">${MEKI_ICONS.icon7}</button>
  </div>
</form>

<div class="meki-toast" id="mekiToast" role="status" aria-live="polite"></div>
<div class="image-viewer" id="imageViewer" aria-hidden="true" role="dialog" aria-modal="true" aria-label="Foto ukuran penuh">
  <button type="button" id="imageViewerClose" class="image-viewer-close" aria-label="Tutup foto">×</button>
  <img id="imageViewerImg" alt="Foto yang dikirim">
</div>
<section class="pvpage" id="pvpage" aria-label="Preview">
  <div class="pvp-top">
    <button type="button" id="pvBack">← Kembali</button>
    <b id="pvName"></b>
    <span><button type="button" id="pvReload">Muat ulang</button><button type="button" id="pvCopy">Salin</button><button type="button" id="pvDl">Unduh</button></span>
  </div>
  <iframe id="pvFrame" title="Preview" sandbox="allow-scripts allow-forms allow-modals allow-popups"></iframe>
</section>
<div class="scrim" id="scrim"></div>
<aside class="drawer" id="drawer" aria-label="Menu">
  <div class="dr-top"><b>Meki AI</b><button class="ib" id="closeDr" type="button" aria-label="Tutup menu">✕</button></div>
  <button class="newchat" id="newBtn" type="button">+ Chat baru</button>
  <div class="dr-title">Riwayat chat</div>
  <div class="list" id="list"></div>
  <div class="exclusive"><b>MEKINJIR EXCLUSIVE</b><div>Developer: Mekinjir</div><div>Telegram: <a href="https://t.me/meki_real" target="_blank" rel="noopener">@meki_real</a></div><div>TikTok: @meki_real · @mekinjir</div><div style="margin-top:6px;color:var(--mute)">Meki AI · Official developer info</div></div>
</aside>`;
})();
