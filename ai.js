// ===== ai.js — RoxBox AI Studio v2 (Part + GUI + Script) =====
const D2R = Math.PI / 180;
let scene, camera, renderer, partsGroup;
let parts = [];         // {type:'part'|'gui', ...}
let prevParts = [];
let lastReply = '';
let isDragging = false, lastX = 0, camAngle = 0;
let stAuth, stDb, stUser, stUserData;

function initThree(){
 const canvas = document.getElementById('scene');
 renderer = new THREE.WebGLRenderer({canvas, antialias: true});
 renderer.setPixelRatio(1);
 scene = new THREE.Scene();
 scene.background = new THREE.Color(0x1a2434);
 camera = new THREE.PerspectiveCamera(55, 1, .1, 500);
 camera.position.set(14, 12, 14);
 camera.lookAt(0, 1, 0);
 scene.add(new THREE.AmbientLight(0xffffff, .95));
 const d = new THREE.DirectionalLight(0xffffff, .8);
 d.position.set(20, 30, 12);
 scene.add(d);
 scene.add(new THREE.GridHelper(80, 40, 0x3a4a66, 0x243044));
 const base = new THREE.Mesh(new THREE.BoxGeometry(40, .4, 40), new THREE.MeshLambertMaterial({color: 0x7a8a9a}));
 base.position.y = -.2;
 scene.add(base);
 partsGroup = new THREE.Group();
 scene.add(partsGroup);
 canvas.addEventListener('pointerdown', e => {isDragging = true; lastX = e.clientX;});
 canvas.addEventListener('pointermove', e => {
  if(!isDragging) return;
  camAngle += (e.clientX - lastX) * .01;
  lastX = e.clientX;
  camera.position.x = Math.sin(camAngle) * 20;
  camera.position.z = Math.cos(camAngle) * 20;
  camera.lookAt(0, 1, 0);
 });
 canvas.addEventListener('pointerup', () => isDragging = false);
 canvas.addEventListener('pointercancel', () => isDragging = false);
 resizeCanvas();
 setTimeout(resizeCanvas, 100);
 window.addEventListener('resize', resizeCanvas);
 const saved = localStorage.getItem('ai_parts');
 if(saved){try{parts = JSON.parse(saved); renderParts();}catch(e){}}
 animate();
}
function resizeCanvas(){
 const wrap = document.getElementById('canvas-wrap');
 if(!wrap || !renderer) return;
 renderer.setSize(wrap.clientWidth, wrap.clientHeight, false);
 camera.aspect = wrap.clientWidth / wrap.clientHeight;
 camera.updateProjectionMatrix();
}
function animate(){requestAnimationFrame(animate); renderer.render(scene, camera);}
function getGeo(type){
 if(type === 'sphere') return new THREE.SphereGeometry(.5, 16, 12);
 if(type === 'cylinder') return new THREE.CylinderGeometry(.5, .5, 1, 16);
 if(type === 'cone') return new THREE.ConeGeometry(.5, 1, 16);
 if(type === 'floor') return new THREE.BoxGeometry(8, .3, 8);
 if(type === 'seat') return new THREE.BoxGeometry(2, .4, 2);
 return new THREE.BoxGeometry(1, 1, 1);
}
function renderParts(){
 if(!partsGroup) return;
 while(partsGroup.children.length) partsGroup.remove(partsGroup.children[0]);
 const realParts = parts.filter(p => p.type !== 'gui');
 realParts.forEach(p => {
  const geo = getGeo(p.shape || p.type || 'box');
  const mat = new THREE.MeshLambertMaterial({color: p.color || '#3a86ff', transparent: (p.tr || 0) > 0, opacity: 1 - (p.tr || 0)});
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(p.x || 0, p.y != null ? p.y : 1, p.z || 0);
  mesh.rotation.set((p.rx || 0) * D2R, (p.ry || 0) * D2R, (p.rz || 0) * D2R, 'YXZ');
  mesh.scale.set(p.sx || 2, p.sy || 2, p.sz || 2);
  partsGroup.add(mesh);
 });
 // render GUI overlay
 renderGuiOverlay();
 document.getElementById('partCount').textContent = realParts.length;
 const guiCount = parts.filter(p => p.type === 'gui').length;
 const ul = document.getElementById('parts-ul');
 if(ul){
  ul.innerHTML = parts.map((p, i) => {
   if(p.type === 'gui') return `${i+1}. 🖼 ${p.kind||'TextButton'} "${(p.text||'').slice(0,15)}"`;
   return `${i+1}. ${p.shape||p.type||'box'}${p.name ? ' · ' + p.name : ''} (${p.color || '#3a86ff'})${p.script ? ' 📜' : ''}`;
  }).join('') || '<span class="muted">Belum ada</span>';
  if(guiCount > 0) ul.innerHTML += `<div class="muted" style="margin-top:4px">+ ${guiCount} GUI</div>`;
 }
 localStorage.setItem('ai_parts', JSON.stringify(parts));
 document.getElementById('btnReview').style.display = parts.length ? '' : 'none';
}
function renderGuiOverlay(){
 let ov = document.getElementById('gui-overlay');
 if(!ov){
  const wrap = document.getElementById('canvas-wrap');
  ov = document.createElement('div');
  ov.id = 'gui-overlay';
  ov.style.cssText = 'position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:3';
  wrap.appendChild(ov);
 }
 ov.innerHTML = '';
 parts.filter(p => p.type === 'gui').forEach(g => {
  const el = document.createElement('div');
  el.style.cssText = `position:absolute;left:${g.x||0}%;top:${g.y||0}%;width:${g.w||20}%;height:${g.h||10}%;background:${g.bg||'#2f6bff'};color:${g.tc||'#fff'};border-radius:${g.corner||0}px;box-shadow:${(g.stroke||0)>0?`inset 0 0 0 ${g.stroke}px ${g.sc||'#000'}`:'none'};display:flex;align-items:center;justify-content:center;font:bold 13px Arial;pointer-events:none`;
  if(g.kind !== 'Frame') el.textContent = g.text || '';
  ov.appendChild(el);
 });
}
function normalizePart(p){
 if(p.type === 'gui'){
  return {
   type: 'gui',
   kind: p.kind || 'TextButton',
   name: p.name || ('GUI_' + (p.kind || 'Button')),
   text: p.text || '',
   x: p.x != null ? p.x : 5, y: p.y != null ? p.y : 5,
   w: p.w != null ? p.w : 25, h: p.h != null ? p.h : 12,
   bg: p.bg || '#2f6bff', tc: p.tc || '#ffffff',
   corner: p.corner != null ? p.corner : 0,
   stroke: p.stroke != null ? p.stroke : 0,
   sc: p.sc || '#000000',
   script: p.script || ''
  };
 }
 const sx = p.sx != null ? p.sx : (p.s != null ? p.s : 2);
 const sy = p.sy != null ? p.sy : (p.s != null ? p.s : 2);
 const sz = p.sz != null ? p.sz : (p.s != null ? p.s : 2);
 return {
  type: p.type || 'box',
  shape: p.shape || p.type || 'box',
  name: p.name || p.type || 'Part',
  color: p.color || '#3a86ff',
  x: p.x || 0, y: p.y != null ? p.y : 1, z: p.z || 0,
  sx: sx, sy: sy, sz: sz, s: (sx + sy + sz) / 3,
  rx: p.rx || 0, ry: p.ry || 0, rz: p.rz || 0,
  script: p.script || ''
 };
}

// ---------- GEMINI ----------
const SYSTEM_PROMPT = `Kamu asisten pembuat game 3D RoxBox dengan kemampuan PART + GUI + SCRIPT.

==================== PART ====================
Shape: box, sphere, cylinder, cone, floor, seat, spawn (maks 1 spawn)
Format: {type:"box", name, color, x, y, z, sx, sy, sz, rx, ry, rz, script}
- x,y,z meter (lantai y=0), rx,ry,rz derajat, color hex (#ff0000)
- script = JavaScript opsional (dijalankan saat part diklik di mode Play)

==================== GUI ====================
Type: "gui". Kind: Frame, TextLabel, TextButton
Format: {type:"gui", kind:"TextButton", name, text, x, y, w, h, bg, tc, corner, stroke, sc, script}
- x,y,w,h = persen layar (0-100)
- corner = radius UICorner (px), stroke = ketebalan UIStroke (px), sc = warna stroke
- script = JavaScript opsional, dijalankan saat tombol diklik

==================== SCRIPT API ====================
Di script part (parameter: part, gui, game, workspace, wait, print, random, script):
- part.color = '#ff0000'  (ganti warna)
- part.move(dx, dy, dz)   (geser)
- part.rotate(dx, dy, dz) (putar)
- part.destroy()          (hapus)
- part.onClick(() => { ... }) (saat part diklik)
- part.onTouch(() => { ... }) (saat player nyentuh)
- part.userData.spin = 2  (khusus putar part, ini "berputar" yang boleh)
- game.every(2, () => { ... }) (tiap 2 detik)
- game.onUpdate((dt) => { ... }) (tiap frame)
- game.player.teleport(x,y,z), .launch(v), .kill()
- print('halo') (muncul di output)
- workspace.find('NamaPart'), workspace.newPart({...})

Di script GUI (parameter: gui, ...):
- gui.text = 'Baru'
- gui.visible = true/false
- gui.color = '#ff0000'
- gui.onClick(() => { ... })

==================== ATURAN ====================
TERSEDIA: part + warna + posisi + ukuran + rotasi + spawn + seat + GUI (Frame/TextLabel/TextButton) dengan UICorner & UIStroke + script JavaScript untuk klik/sentuh/animasi/warna/gerak/teleport/GUI.
TIDAK TERSEDIA: gambar/texture upload, audio streaming, multiplayer sync, physics custom, model 3D eksternal.
Kalau user minta yang tidak tersedia, balas:
{"error": "Fitur ini sedang tidak tersedia, tunggu update selanjutnya!"}

Jika valid, balas JSON:
{"parts": [...], "reply": "penjelasan singkat 1-2 kalimat dalam Bahasa Indonesia"}

Boleh juga minta "berputar" → buat part + script berisi: part.userData.spin = 2;
Boleh minta "tombol memulai misi" → buat GUI TextButton + script onClick.
Boleh minta "pintu terbuka saat disentuh" → buat part + script part.onTouch(() => { part.move(0,3,0); }).
Jika user minta EDIT (tambah/hapus/ubah), modifikasi daftar part dari konteks. Jika BARU, buat ulang dari kosong.`;

async function askGemini(userPrompt, currentParts){
 const key = localStorage.getItem('gemini_key');
 if(!key) throw new Error('API key belum diisi. Klik 🔑 API Key dulu.');
 const body = {
  systemInstruction: {parts: [{text: SYSTEM_PROMPT}]},
  contents: [{role: 'user', parts: [{text: `Part sekarang (${currentParts.length}):\n${JSON.stringify(currentParts)}\n\nPerintah user: ${userPrompt}`}]}],
  generationConfig: {responseMimeType: 'application/json', temperature: .7}
 };
 const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${key}`, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)});
 if(!res.ok){const err = await res.text(); throw new Error('Gemini: ' + err.slice(0, 200));}
 const data = await res.json();
 let text = data.candidates?.[0]?.content?.parts?.[0]?.text;
 if(!text) throw new Error('Gemini tidak balas');
 text = text.trim();
 if(text.startsWith('```')) text = text.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');
 return JSON.parse(text);
}

function setStatus(msg, isError){
 const el = document.getElementById('status');
 if(!el) return;
 el.textContent = msg;
 el.style.color = isError ? '#ff5555' : '#8ff3ff';
}

async function sendPrompt(){
 const input = document.getElementById('promptInput');
 const prompt = input.value.trim();
 if(!prompt) return;
 const btn = document.getElementById('btnSend');
 btn.disabled = true; btn.textContent = '⏳...';
 setStatus('AI sedang berpikir...');
 prevParts = JSON.parse(JSON.stringify(parts));
 try {
  const result = await askGemini(prompt, parts);
  if(result.error){ setStatus('⚠ ' + result.error, true); showErrorModal(result.error); }
  else if(result.parts && Array.isArray(result.parts)){
   parts = result.parts.map(normalizePart);
   lastReply = result.reply || '';
   renderParts();
   setStatus('✓ ' + (result.reply || 'Selesai. ' + parts.length + ' item'));
   input.value = '';
   openReviewModal();
  } else { setStatus('⚠ AI tidak kasih parts valid', true); }
 } catch(e){ setStatus('✗ ' + e.message, true); }
 finally { btn.disabled = false; btn.textContent = '▶ Kirim'; }
}

function showErrorModal(msg){
 document.getElementById('review-modal')?.remove();
 const modal = document.createElement('div');
 modal.id = 'review-modal';
 modal.innerHTML = '<div class="modal-box"><h3>⚠ Fitur Tidak Tersedia</h3><p style="color:#ffcc00;font-size:13px">' + msg + '</p><div class="btn-row"><button class="btn-gray" onclick="document.getElementById(\'review-modal\').remove()">Tutup</button></div></div>';
 document.body.appendChild(modal);
}

function openReviewModal(){
 document.getElementById('review-modal')?.remove();
 if(parts.length === 0) return setStatus('Belum ada part');
 const realCount = parts.filter(p => p.type !== 'gui').length;
 const guiCount = parts.filter(p => p.type === 'gui').length;
 const scriptCount = parts.filter(p => p.script).length;
 const modal = document.createElement('div');
 modal.id = 'review-modal';
 modal.innerHTML = `
  <div class="modal-box">
   <h3>👁 Review Hasil AI</h3>
   <div class="muted" style="margin-bottom:8px">${lastReply || 'Hasil prompt terakhir'}</div>
   <div style="display:flex;gap:6px;margin-bottom:8px">
    <span style="background:#2f6bff;color:#fff;padding:3px 8px;border-radius:6px;font-size:11px">${realCount} Part</span>
    <span style="background:#e69a00;color:#111;padding:3px 8px;border-radius:6px;font-size:11px">${guiCount} GUI</span>
    <span style="background:#18a957;color:#fff;padding:3px 8px;border-radius:6px;font-size:11px">${scriptCount} Script</span>
   </div>
   <div style="background:#1a1f27;border:1px solid #3a4250;border-radius:10px;padding:10px;font-size:11px;max-height:180px;overflow-y:auto;line-height:1.6">
    ${parts.slice(0,30).map((p, i) => {
     if(p.type === 'gui') return `${i+1}. 🖼 <b>${p.kind}</b> "${(p.text||'').slice(0,15)}" ${p.script?'📜':''}`;
     return `${i+1}. <b>${p.shape||'box'}</b> ${p.name ? '('+p.name+')' : ''} <span style="color:${p.color}">■</span> ${p.script?'📜':''}`;
    }).join('<br>')}
    ${parts.length > 30 ? '<br>... +' + (parts.length-30) + ' item lain' : ''}
   </div>
   <div class="btn-row">
    <button class="btn-green" onclick="doPublishGame()">🚀 Publish Game</button>
    <button class="btn-gold" onclick="doPublishModel()">🧢 Publish Model</button>
   </div>
   <div class="btn-row">
    <button class="btn-blue" onclick="openEditModal()">✏ Edit (Update)</button>
    <button class="btn-gray" onclick="doUnreview()">↩ Unreview</button>
   </div>
   <div class="btn-row">
    <button class="btn-gray" onclick="document.getElementById('review-modal').remove()">Tutup</button>
   </div>
  </div>`;
 document.body.appendChild(modal);
}

function openEditModal(){
 document.getElementById('review-modal')?.remove();
 const modal = document.createElement('div');
 modal.id = 'edit-modal';
 modal.innerHTML = `<div class="modal-box">
  <h3>✏ Edit (Update)</h3>
  <p class="muted" style="margin-bottom:8px">Ketik perintah buat ubah hasil sekarang. Contoh: "hapus yang merah, tambah 2 menara", "tambah tombol mulai + script"</p>
  <textarea id="editInput" style="width:100%;min-height:70px;padding:8px;background:#1a1f27;border:1px solid #3a4250;border-radius:8px;color:#e0e0e0;font-size:13px" placeholder="Perintah edit..."></textarea>
  <div class="btn-row">
   <button class="btn-blue" onclick="doEdit()">▶ Terapkan Edit</button>
   <button class="btn-gray" onclick="document.getElementById('edit-modal').remove(); openReviewModal()">Batal</button>
  </div>
 </div>`;
 document.body.appendChild(modal);
}

async function doEdit(){
 const inp = document.getElementById('editInput');
 const prompt = inp.value.trim();
 if(!prompt) return alert('Ketik perintah edit');
 inp.disabled = true;
 setStatus('AI sedang mengedit...');
 prevParts = JSON.parse(JSON.stringify(parts));
 try {
  const result = await askGemini(prompt, parts);
  if(result.error){ showErrorModal(result.error); setStatus('⚠ ' + result.error, true); }
  else if(result.parts && Array.isArray(result.parts)){
   parts = result.parts.map(normalizePart);
   lastReply = result.reply || '';
   renderParts();
   setStatus('✓ ' + (result.reply || 'Edit berhasil'));
   document.getElementById('edit-modal').remove();
   openReviewModal();
  } else { setStatus('⚠ AI tidak kasih parts', true); }
 } catch(e){ setStatus('✗ ' + e.message, true); }
 finally { if(inp) inp.disabled = false; }
}

function doUnreview(){
 parts = JSON.parse(JSON.stringify(prevParts));
 renderParts();
 document.getElementById('review-modal')?.remove();
 setStatus('↩ Dikembalikan ke state sebelumnya');
}

async function doPublishGame(){
 if(!stUser) return alert('Login dulu!');
 document.getElementById('review-modal')?.remove();
 const nm = prompt('Nama Game:'); if(!nm) return;
 const desc = prompt('Deskripsi:') || '';
 const genre = prompt('Genre:', 'Sandbox') || 'Sandbox';
 renderer.render(scene, camera);
 let thumb = ''; try{thumb = renderer.domElement.toDataURL('image/jpeg', .6);}catch(e){}
 const gid = 'g' + Date.now();
 try {
  await stDb.ref('games/' + gid).set({
   name: nm, desc, thumb, genre, age: 'Semua',
   creator: stUserData.name || 'Player',
   creatorUid: stUser.uid,
   creatorVerified: !!stUserData.verified,
   rating: 80, active: 1, visits: 0,
   created: new Date().toLocaleDateString('en-US'),
   updated: new Date().toLocaleDateString('en-US'),
   maxPlayers: 10, servers: {main: {players: 1}},
   map: parts, private: false
  });
  alert('Game dipublish! Cek Beranda RoxBox.');
  setStatus('🚀 Game dipublish: ' + nm);
 } catch(e){ alert('Gagal publish: ' + e.message); }
}

async function doPublishModel(){
 if(!stUser) return alert('Login dulu!');
 document.getElementById('review-modal')?.remove();
 const nm = prompt('Nama Model:'); if(!nm) return;
 const pr = parseInt(prompt('Harga Roxut:', '25')) || 0;
 try {
  await stDb.ref('models').push({
   name: nm, price: pr,
   creatorUid: stUser.uid,
   creatorName: stUserData.name || 'Player',
   parts: parts, ts: Date.now(), sales: 0
  });
  alert('Model dipublish ke Shop Model!');
  setStatus('🧢 Model dipublish: ' + nm);
 } catch(e){ alert('Gagal publish model: ' + e.message); }
}

function initFirebase(){
 if(typeof firebase === 'undefined') return;
 stAuth = firebase.auth();
 stDb = firebase.database();
 window.ST_AUTH = stAuth;
 window.ST_DB = stDb;
 stAuth.onAuthStateChanged(async u => {
  if(u){
   stUser = u;
   const snap = await stDb.ref('users/' + u.uid).get();
   stUserData = snap.exists() ? snap.val() : {name: 'Player'};
   const b = document.getElementById('btnLogin');
   b.textContent = '👤 ' + (stUserData.name || 'Player');
   b.style.background = '#18a957';
   b.style.color = '#fff';
  } else {
   stUser = null;
   const b = document.getElementById('btnLogin');
   b.textContent = '🔑 Login';
   b.style.background = '';
   b.style.color = '';
  }
 });
}

function openLogin(){
 if(stUser) return alert('Udah login: ' + (stUserData?.name || ''));
 document.getElementById('login-modal')?.remove();
 const modal = document.createElement('div');
 modal.id = 'login-modal';
 modal.innerHTML = `<div class="modal-box">
  <h3>🔑 Login Studio</h3>
  <input id="liName" placeholder="Nama akun (sama RoxBox)" style="width:100%;margin-bottom:6px;padding:8px;background:#1a1f27;border:1px solid #3a4250;color:#fff;border-radius:6px">
  <input id="liPass" type="password" placeholder="Password" style="width:100%;margin-bottom:10px;padding:8px;background:#1a1f27;border:1px solid #3a4250;color:#fff;border-radius:6px">
  <div class="btn-row">
   <button class="btn-blue" onclick="doLoginUI()">▶ Masuk</button>
   <button class="btn-gray" onclick="document.getElementById('login-modal').remove()">Batal</button>
  </div>
  <div class="muted" style="margin-top:10px;font-size:10px">Pastikan domain ini udah ada di Firebase → Authentication → Settings → Authorized domains</div>
 </div>`;
 document.body.appendChild(modal);
}

window.doLoginUI = async function(){
 const nm = document.getElementById('liName').value.trim();
 const pw = document.getElementById('liPass').value;
 if(!nm || !pw) return alert('Isi nama & password');
 const email = nm.toLowerCase().replace(/[^a-z0-9]/g, '') + '@roxbox.app';
 try {
  await stAuth.signInWithEmailAndPassword(email, pw);
  document.getElementById('login-modal')?.remove();
 } catch(e){
  alert('Gagal login: ' + e.code + '\n\n' + e.message);
 }
};

window.doPublishGame = doPublishGame;
window.doPublishModel = doPublishModel;
window.openEditModal = openEditModal;
window.doEdit = doEdit;
window.doUnreview = doUnreview;
window.openReviewModal = openReviewModal;

window.addEventListener('load', () => {
 initThree();
 initFirebase();
 document.getElementById('btnSend').onclick = sendPrompt;
 document.getElementById('btnLogin').onclick = openLogin;
 document.getElementById('btnReview').onclick = () => openReviewModal();
 document.getElementById('btnClear').onclick = () => {
  if(!confirm('Hapus semua part?')) return;
  prevParts = JSON.parse(JSON.stringify(parts));
  parts = []; renderParts(); setStatus('Dihapus');
 };
 document.getElementById('btnKey').onclick = () => {
  const k = prompt('Gemini API Key (dari aistudio.google.com):', localStorage.getItem('gemini_key') || '');
  if(k !== null){ localStorage.setItem('gemini_key', k.trim()); alert('API key disimpan'); }
 };
 document.getElementById('promptInput').addEventListener('keydown', e => {
  if(e.key === 'Enter' && !e.shiftKey){ e.preventDefault(); sendPrompt(); }
 });
});
