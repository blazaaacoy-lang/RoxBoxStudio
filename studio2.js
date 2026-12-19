// ===== studio2.js (v2, cocok dengan studio.js) =====
(function(){
 const $=i=>document.getElementById(i);
 const ROX="rox"; // -- saldo RoxBox pakai field rox
 ST.guis=ST.guis||[]; ST.selGui=null;

 function modal(id,title,inner){
  document.getElementById(id)?.remove();
  const m=document.createElement("div"); m.id=id;
  m.style.cssText="position:fixed;inset:0;z-index:300;background:rgba(0,0,0,.75);display:flex;align-items:center;justify-content:center;padding:14px";
  m.innerHTML=`<div style="background:#252b33;border:1px solid #3a4250;border-radius:12px;padding:12px;width:100%;max-width:420px;max-height:80vh;overflow-y:auto"><div class="phead" style="margin:-12px -12px 8px -12px">${title}</div><div class="mb">${inner}</div><button class="tbtn" style="width:100%;margin-top:8px" onclick="this.closest('#${id}').remove()">Tutup</button></div>`;
  document.body.appendChild(m); return m.querySelector(".mb");
 }
 function mk(d,id){
  const t=d.type;
  const geo=t==="seat"?new THREE.BoxGeometry(2,.4,2):t==="sphere"?new THREE.SphereGeometry(1.2,16,16):t==="cylinder"?new THREE.CylinderGeometry(1,1,2,16):t==="cone"?new THREE.ConeGeometry(1.2,2.4,16):t==="floor"?new THREE.BoxGeometry(8,.3,8):new THREE.BoxGeometry(2,2,2);
  const m=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({color:new THREE.Color(d.color||"#3a86ff")}));
  m.position.set(d.x||0,d.y||1,d.z||0); m.rotation.set(d.rx||0,d.ry||0,d.rz||0);
  if(d.s) m.scale.set(d.s,d.s,d.s);
  m.userData={id,name:d.name||"Part",type:t,anchored:true,cancollide:true,script:"",spin:d.spin||0};
  return m;
 }

 window.stRenderExplorer=function(){
  const el=$("explorer"); if(!el) return;
  const row=(txt,pl,sel,fn)=>`<div class="exp-node${sel?" sel":""}" style="padding-left:${pl}px"${fn?` onclick="${fn}"`:""}>${txt}</div>`;
  let h='<div class="exp-head">🗂 Explorer</div>'+row("📁 <b>Workspace</b>",6);
  ST.parts.forEach(p=>{
   if(!p.userData) return;
   const u=p.userData;
   h+=row((u.type==="seat"?"🪑 ":u.isFolder?"📂 ":"▫ ")+esc(u.name),22,p===ST.selected,u.isFolder?"":`stSelectById('${u.id}')`);
  });
  h+=row("🖼 <b>StarterGui</b>",6);
  ST.guis.forEach(g=>{ h+=row("▫ "+esc(g.name)+" <small>"+g.kind+"</small>",22,g===ST.selGui,`stSelGui('${g.id}')`); });
  h+=row("⚙ <b>ServerScriptService</b>",6);
  ST.parts.forEach(p=>{ if(p.userData&&p.userData.script) h+=row("📜 "+esc(p.userData.name),22,false,`stSelectById('${p.userData.id}')`); });
  el.innerHTML=h;
 };

 const _sel=window.stSelect;
 window.stSelect=function(p){ ST.selGui=null; _sel(p); drawGui(); };

 window.stAddSeat=function(){
  stInit();
  const m=mk({type:"seat",color:"#8d6e63",x:(Math.random()-.5)*6,y:.2,z:(Math.random()-.5)*6,name:"Seat"},"s"+Date.now());
  ST.scene.add(m); ST.parts.push(m); stSelect(m); log("log","Seat ditambah");
 };
 let seat=null,cool=0,lastP=null;
 const _pl=window.stPlayLoop;
 window.stPlayLoop=function(){
  const P=ST.player;
  if(P!==lastP){ seat=null; cool=0; lastP=P; }
  if(!P) return _pl();
  if(seat){
   if(ST.btnJump||(ST.joyActive&&Math.hypot(ST.joy.x,ST.joy.y)>.4)){ seat=null; cool=60; P.userData.vy=.22; }
  } else if(cool>0) cool--;
  else {
   for(const p of ST.parts){
    if(p.userData&&p.userData.type==="seat"&&p.position&&Math.hypot(P.position.x-p.position.x,P.position.z-p.position.z)<1.6*Math.max(p.scale.x,1)&&P.position.y<p.position.y+1.2){ seat=p; break; }
   }
  }
  if(seat){
   const ja=ST.joyActive,bj=ST.btnJump; ST.joyActive=false; ST.btnJump=false;
   _pl(); ST.joyActive=ja; ST.btnJump=bj;
   P.position.set(seat.position.x,seat.position.y+.2*seat.scale.y-.35,seat.position.z); P.userData.vy=0;
  } else _pl();
 };

 function ov(){
  let o=$("guiOv");
  if(!o){
   const c=$("center"); if(!c) return null;
   if(getComputedStyle(c).position==="static") c.style.position="relative";
   o=document.createElement("div"); o.id="guiOv";
   o.style.cssText="position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:5";
   c.appendChild(o);
  }
  return o;
 }
 window.stGuiStyle=function(u){
  return `position:absolute;left:${u.x}%;top:${u.y}%;width:${u.w}%;height:${u.h}%;background:${u.bg};color:${u.tc};border-radius:${u.corner}px;box-shadow:${u.stroke>0?`inset 0 0 0 ${u.stroke}px ${u.sc}`:"none"};display:flex;align-items:center;justify-content:center;font:bold 14px sans-serif;overflow:hidden`;
 };
 function drawGui(){
  const o=ov(); if(!o) return; o.innerHTML="";
  ST.guis.forEach(g=>{
   const d=document.createElement("div");
   d.style.cssText=window.stGuiStyle(g)+";pointer-events:"+(ST.playing?"none":"auto")+(g===ST.selGui?";outline:2px dashed #ffd400":"");
   d.textContent=g.kind==="Frame"?"":g.text;
   d.onclick=()=>{ if(!ST.playing) stSelGui(g.id); };
   o.appendChild(d);
  });
 }
 window.stAddGui=function(){
  stInit();
  const kind={1:"Frame",2:"TextLabel",3:"TextButton"}[prompt("Jenis GUI: 1=Frame 2=TextLabel 3=TextButton","3")];
  if(!kind) return;
  const g={id:"g"+Date.now(),name:kind+(ST.guis.length+1),kind,text:kind==="Frame"?"":kind==="TextButton"?"Tombol":"Teks",x:35,y:40,w:30,h:14,bg:kind==="TextLabel"?"#222222":"#2f6bff",tc:"#ffffff",corner:12,stroke:2,sc:"#ffffff"};
  ST.guis.push(g); stSelGui(g.id); log("log","GUI ditambah: "+g.name);
 };
 window.stSelGui=function(id){
  const g=ST.guis.find(x=>x.id===id); if(!g) return;
  ST.selGui=g; ST.selected=null;
  stRenderExplorer(); stRenderProps(); drawGui();
 };
 const GF=[["Nama","name","text"],["Teks","text","text"],["X %","x","number"],["Y %","y","number"],["Lebar %","w","number"],["Tinggi %","h","number"],["Warna BG","bg","color"],["Warna teks","tc","color"],["Corner px","corner","number"],["Stroke px","stroke","number"],["Warna stroke","sc","color"]];
 const _rp=window.stRenderProps;
 window.stRenderProps=function(){
  const g=ST.selGui;
  if(!g) return _rp();
  const el=$("props"); if(!el) return;
  el.innerHTML=GF.map(f=>`<div class="prop-row"><label>${f[0]}</label><input type="${f[2]}"${f[2]==="number"?' step="1"':""} value="${esc(g[f[1]])}" onchange="stGuiSet('${f[1]}',this.value)"></div>`).join("")+`<button class="tbtn" style="width:100%;margin-top:6px;background:#e53935;color:#fff" onclick="stDelete()">🗑 Hapus GUI</button>`;
  const sb=$("scriptBox"); if(sb) sb.value="";
 };
 window.stGuiSet=function(k,v){
  const g=ST.selGui; if(!g) return;
  g[k]=(["x","y","w","h","corner","stroke"].includes(k))?(parseFloat(v)||0):v;
  drawGui(); if(k==="name") stRenderExplorer();
 };
 window.stDeleteGui=function(){
  if(!ST.selGui)return;
  ST.guis=ST.guis.filter(x=>x!==ST.selGui); ST.selGui=null;
  drawGui(); stRenderExplorer(); stRenderProps(); log("log","GUI dihapus");
 };
 const _tp=window.stTogglePlay;
 window.stTogglePlay=function(){ _tp(); drawGui(); };

 const _ser=window.stSerialize;
 window.stSerialize=function(){ return _ser().concat(ST.guis.map(g=>({...g,type:"gui"}))); };
 const _de=window.stDeserialize;
 window.stDeserialize=function(arr){
  arr=arr||[];
  ST.guis=arr.filter(d=>d&&d.type==="gui").map(d=>{const g={...d}; delete g.type; return g;});
  ST.selGui=null;
  _de(arr.filter(d=>d&&d.type!=="gui"));
  ST.parts.forEach(p=>{ if(p.userData&&p.userData.type==="seat"){ p.geometry.dispose(); p.geometry=new THREE.BoxGeometry(2,.4,2); } });
  drawGui();
 };

 const one=p=>({name:p.userData.name,type:p.userData.type,color:"#"+p.material.color.getHexString(),x:p.position.x,y:p.position.y,z:p.position.z,rx:p.rotation.x,ry:p.rotation.y,rz:p.rotation.z,s:p.scale.x,spin:p.userData.spin||0});
 window.stPublishModel=function(){
  if(!stUser) return alert("Login dulu!");
  const p=ST.selected;
  if(!p||p.userData.id==="base"||p.userData.id==="spawn") return alert("Pilih part dulu");
  const gid=p.userData.group;
  const list=gid?ST.parts.filter(x=>x.userData&&x.userData.group===gid&&x.material):[p];
  const nm=prompt("Nama Model:",p.userData.name); if(!nm) return;
  const pr=Math.max(0,parseInt(prompt("Harga Roxut (0 = gratis):","25"))||0);
  const x0=list[0].position.x,z0=list[0].position.z;
  const parts=list.map(q=>{const d=one(q); d.x-=x0; d.z-=z0; return d;});
  stDb.ref("models").push({name:nm,price:pr,creatorUid:stUser.uid,creatorName:(stUserData&&stUserData.name)||"Player",parts,ts:Date.now(),sales:0})
   .then(()=>{log("log","Model dipublish: "+nm); alert("Model masuk Shop Model!");})
   .catch(e=>log("err","Gagal: "+e.message));
 };
 window.openModelShop=async function(){
  const box=modal("modelShopModal","🛒 Shop Model","<span class='muted'>Memuat…</span>");
  const d=(await stDb.ref("models").limitToLast(30).get()).val()||{};
  const own=stUser?((await stDb.ref("users/"+stUser.uid+"/ownedModels").get()).val()||{}):{};
  const keys=Object.keys(d).reverse();
  if(!keys.length){ box.innerHTML="<span class='muted'>Belum ada model.</span>"; return; }
  box.innerHTML=keys.map(k=>{
   const m=d[k], mine=stUser&&m.creatorUid===stUser.uid;
   const btn=own[k]||mine?`<button class="tbtn" disabled>✔ Dimiliki</button>`:`<button class="tbtn play" onclick="stBuyModel('${k}')">${m.price>0?"⬡ "+m.price:"Gratis"}</button>`;
   return `<div class="card" style="margin:4px 0;display:flex;justify-content:space-between;align-items:center"><div><b>${esc(m.name)}</b><br><small>oleh ${esc(m.creatorName)} · ${(m.parts||[]).length} part · terjual ${m.sales||0}</small></div>${btn}</div>`;
  }).join("");
 };
 window.stBuyModel=async function(k){
  if(!stUser) return alert("Login dulu!");
  const uid=stUser.uid;
  const m=(await stDb.ref("models/"+k).get()).val(); if(!m) return;
  if(m.creatorUid!==uid&&m.price>0){
   const path="users/"+uid+"/"+ROX;
   const bal=(await stDb.ref(path).get()).val()||0;
   if(bal<m.price) return alert("Roxut tidak cukup");
   const r=await stDb.ref(path).transaction(v=>{v=v===null?bal:v; return v>=m.price?v-m.price:undefined;});
   if(!r.committed) return alert("Roxut tidak cukup");
   await stDb.ref("users/"+m.creatorUid+"/"+ROX).transaction(v=>(v||0)+m.price);
  }
  await stDb.ref("users/"+uid+"/ownedModels/"+k).set(true);
  stDb.ref("models/"+k+"/sales").transaction(v=>(v||0)+1);
  log("log","Model dibeli: "+m.name); openModelShop();
 };
 window.stOpenInv=async function(){
  if(!stUser) return alert("Login dulu!");
  const box=modal("invModal","🎒 Inventaris Model","<span class='muted'>Memuat…</span>");
  const own=(await stDb.ref("users/"+stUser.uid+"/ownedModels").get()).val()||{};
  const mine=(await stDb.ref("models").orderByChild("creatorUid").equalTo(stUser.uid).get()).val()||{};
  const ids=[...new Set(Object.keys(own).concat(Object.keys(mine)))];
  if(!ids.length){ box.innerHTML="<span class='muted'>Kosong.</span>"; return; }
  const rows=await Promise.all(ids.map(async k=>{const m=mine[k]||(await stDb.ref("models/"+k).get()).val(); return m?`<div class="card" style="margin:4px 0;display:flex;justify-content:space-between;align-items:center"><b>${esc(m.name)}</b><button class="tbtn play" onclick="stSpawnModel('${k}')">Tempel</button></div>`:"";}));
  box.innerHTML=rows.join("")||"<span class='muted'>Kosong.</span>";
 };
 window.stSpawnModel=async function(k){
  const m=(await stDb.ref("models/"+k).get()).val(); if(!m||!m.parts) return;
  stInit();
  const ox=(Math.random()-.5)*6,oz=(Math.random()-.5)*6; let last=null;
  m.parts.forEach((d,i)=>{
   const p=mk({...d,x:d.x+ox,z:d.z+oz},"m"+Date.now()+"_"+i);
   ST.scene.add(p); ST.parts.push(p); last=p;
  });
  if(last) stSelect(last);
  document.getElementById("invModal")?.remove(); log("log","Model ditempel: "+m.name);
 };

 window.stGameMenu=async function(){
  if(!stUser) return alert("Login dulu!");
  const box=modal("gameMenuModal","📁 Proyek Game","<span class='muted'>Memuat…</span>");
  const d=(await stDb.ref("games").orderByChild("creatorUid").equalTo(stUser.uid).get()).val()||{};
  const keys=Object.keys(d);
  if(!keys.length){ box.innerHTML="<span class='muted'>Belum ada proyek.</span>"; return; }
  box.innerHTML=keys.map(k=>{
   const g=d[k];
   return `<div class="card" style="margin:4px 0"><b>${esc(g.name)}</b> ${g.private?"🔒":"🌐"}<br><small>Umur: ${esc(g.age||"Semua")} · 👁 ${g.visits||0}</small><br>
    <button class="tbtn" onclick="stTogglePrivate('${k}',${!g.private})">${g.private?"Publikkan":"Private"}</button>
    <button class="tbtn" onclick="stEditProj('${k}')">✏ Info</button>
    <button class="tbtn" onclick="stLoadProj('${k}')">📂 Muat map</button>
    <button class="tbtn" onclick="stUpdateProj('${k}')">⬆ Update map</button>
    <button class="tbtn" style="background:#e53935;color:#fff" onclick="stDeleteGame('${k}')">🗑 Hapus</button></div>`;
  }).join("");
 };
 const reopen=()=>{ document.getElementById("gameMenuModal")?.remove(); stGameMenu(); };
 window.stTogglePrivate=function(k,v){ stDb.ref("games/"+k).update({private:v}).then(()=>{log("log",v?"Game diprivate":"Game dipublikkan"); reopen();}); };
 window.stEditProj=async function(k){
  const g=(await stDb.ref("games/"+k).get()).val(); if(!g) return;
  const name=prompt("Nama baru:",g.name)||g.name;
  const a=prompt("Umur minimal (Semua/13/18):",g.age||"Semua");
  const age=["13","18"].includes(a)?a:"Semua";
  stDb.ref("games/"+k).update({name,age}).then(()=>{log("log","Proyek diperbarui"); reopen();});
 };
 window.stLoadProj=async function(k){
  const g=(await stDb.ref("games/"+k).get()).val(); if(!g) return;
  if(!confirm("Muat map ini? Map di studio sekarang diganti.")) return;
  stInit(); stDeserialize(g.map||[]);
  document.getElementById("gameMenuModal")?.remove(); log("log","Map dimuat: "+g.name);
 };
 window.stUpdateProj=function(k){
  if(!confirm("Timpa map game dengan map di studio sekarang?")) return;
  stDb.ref("games/"+k).update({map:stSerialize(),updated:new Date().toLocaleDateString("en-US")}).then(()=>log("log","Map game diperbarui"));
 };
 window.stDeleteGame=function(k){
  if(!confirm("Hapus game ini?")) return;
  stDb.ref("games/"+k).remove().then(()=>{log("log","Game dihapus"); reopen();});
 };

 function addButtons(){
  const bar=document.querySelector(".tool")&&document.querySelector(".tool").parentElement; if(!bar) return;
  const add=(id,html,fn)=>{ if($(id)) return; const b=document.createElement("button"); b.id=id; b.className="tool"; b.innerHTML=html; b.onclick=fn; bar.appendChild(b); };
  add("stBtnSeat","🪑<br>Seat",()=>stAddSeat());
  add("stBtnGui","🖼<br>GUI",()=>stAddGui());
  add("stBtnModel","🧊<br>Publish Model",()=>stPublishModel());
  add("stBtnShop","🛒<br>Shop Model",()=>openModelShop());
  add("stBtnInv","🎒<br>Inventaris",()=>stOpenInv());
  add("stBtnProj","📁<br>Proyek",()=>stGameMenu());
 }
 if(document.readyState==="complete") setTimeout(addButtons,300);
 else window.addEventListener("load",()=>setTimeout(addButtons,300));
})();
