// ===== studio2.js — Explorer lengkap, Seat, UICorner/UIStroke, Publish Model, Private/Umur/Proyek =====
(function(){
 const $=i=>document.getElementById(i);
 function log(t,m){ if(typeof window.log==="function") window.log(t,m); }
 function esc(s){return String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));}

 // ---------- EXPLORER LENGKAP ----------
 const ROOT_TREE=[
  {id:"workspace",name:"Workspace",icon:"📁",children:[]},
  {id:"players",name:"Players",icon:"👥",children:[]},
  {id:"sps",name:"StarterPlayerScripts",icon:"📜",children:[]},
  {id:"sss",name:"ServerScriptService",icon:"⚙",children:[]},
  {id:"spack",name:"StarterPack",icon:"🎒",children:[]},
  {id:"sgui",name:"StarterGui",icon:"🖼",children:[]}
 ];

 function renderExplorerFull(){
  const el=$("explorer"); if(!el) return;
  let html='<div class="exp-head">🗂 Explorer</div>';
  ROOT_TREE.forEach(r=>{
   html+=`<div class="exp-node" style="font-weight:bold" onclick="stExplorerSelect('${r.id}')">${r.icon} ${r.name}</div>`;
   if(r.id==="workspace" && window.ST && ST.parts){
    ST.parts.forEach(p=>{
     html+=`<div class="exp-node${p===ST.selected?" sel":""}" style="padding-left:26px" onclick="stSelectById('${p.userData.id}')">${esc(p.userData.name)}</div>`;
    });
   }
  });
  el.innerHTML=html;
 }
 window.stExplorerSelect=function(id){
  if(id==="workspace") log("info","Workspace dipilih");
  else if(id==="players") log("info","Players: 1 (kamu)");
  else if(id==="sps") log("info","StarterPlayerScripts: kosong");
  else if(id==="sss") log("info","ServerScriptService: kosong");
  else if(id==="spack") log("info","StarterPack: hotbar tool");
  else if(id==="sgui") log("info","StarterGui: GUI game");
 };

 // override renderExplorer yang lama
 window.renderExplorer=renderExplorerFull;
 if(window.ST && ST.renderExplorer) ST.renderExplorer=renderExplorerFull;

 // ---------- SEAT (part baru) ----------
 const _addPart=window.addStPart;
 window.addStPart=function(type){
  if(type==="seat"){
   if(typeof stInit==="function") stInit();
   const id="seat"+Date.now();
   const m=new THREE.Mesh(new THREE.BoxGeometry(2,.4,2),new THREE.MeshLambertMaterial({color:0x8d6e63}));
   m.position.set((Math.random()-.5)*6,.3,(Math.random()-.5)*6);
   m.userData={id,name:"Seat "+id.slice(-3),type:"seat",anchored:true,cancollide:true,script:"",seat:true};
   ST.scene.add(m); ST.parts.push(m);
   if(typeof stSelect==="function") stSelect(m);
   if(typeof stRenderExplorer==="function") stRenderExplorer();
   log("log","Seat ditambah");
   return;
  }
  if(_addPart) _addPart(type);
 };

 // ---------- UICorner & UIStroke di Properties ----------
 const _renderProps=window.stRenderProps;
 window.stRenderProps=function(){
  if(_renderProps) _renderProps();
  const p=window.ST&&ST.selected; if(!p) return;
  const el=$("props"); if(!el) return;
  const extra=document.createElement("div");
  extra.style.cssText="margin-top:6px;border-top:1px solid #3a4250;padding-top:6px";
  extra.innerHTML=`
   <div class="prop-row"><label>Corner</label><input type="number" step="1" value="${p.userData.corner||0}" onchange="stSetExtra('corner',parseFloat(this.value))"></div>
   <div class="prop-row"><label>Stroke</label><input type="number" step="0.1" value="${p.userData.stroke||0}" onchange="stSetExtra('stroke',parseFloat(this.value))"></div>
   <div class="prop-row"><label>Stroke C</label><input type="color" value="${p.userData.strokeColor||"#000000"}" onchange="stSetExtra('strokeColor',this.value)"></div>`;
  el.appendChild(extra);
 };
 window.stSetExtra=function(k,v){
  const p=window.ST&&ST.selected; if(!p) return;
  p.userData[k]=v;
  log("log","Set "+k+" = "+v);
 };

 // ---------- PUBLISH MODEL -> SHOP MODEL -> INVENTARIS TOOLBOX ----------
 window.stPublishModel=function(){
  if(!window.ST_USER) return alert("Login dulu!");
  const p=window.ST&&ST.selected; if(!p) return alert("Pilih part dulu");
  const nm=prompt("Nama Model:")||p.userData.name;
  const pr=parseInt(prompt("Harga Roxut:")||"25")||25;
  const data={
   name:nm, price:pr,
   color:"#"+p.material.color.getHexString(),
   shape:p.userData.type||"box",
   creator:window.ST_USER.uid,
   creatorName:window.ST_USERDATA.name||"Player",
   ts:Date.now()
  };
  window.ST_DB.ref("models").push(data).then(()=>{
   log("log","Model dipublish ke Shop: "+nm);
   alert("Model dipublish ke Shop Model!");
  });
 };

 // SHOP MODEL (bisa dibuka di Studio & RoxBox)
 window.openModelShop=function(){
  const modal=document.createElement("div");
  modal.id="modelShopModal";
  modal.style.cssText="position:fixed;inset:0;z-index:300;background:rgba(0,0,0,.75);display:flex;align-items:center;justify-content:center;padding:14px";
  modal.innerHTML='<div style="background:#252b33;border:1px solid #3a4250;border-radius:12px;padding:12px;width:100%;max-width:420px;max-height:80vh;overflow-y:auto">'+
   '<div class="phead" style="margin:-12px -12px 8px -12px">🛒 Shop Model</div>'+
   '<div id="modelShopList"><span class="muted">Memuat…</span></div>'+
   '<button class="tbtn" style="width:100%;margin-top:8px" onclick="this.closest(\'#modelShopModal\').remove()">Tutup</button></div>';
  document.body.appendChild(modal);
  window.ST_DB.ref("models").once("value").then(s=>{
   const d=s.val()||{},keys=Object.keys(d);
   const list=modal.querySelector("#modelShopList");
   if(!keys.length){list.innerHTML="<span class='muted'>Belum ada model.</span>";return}
   list.innerHTML=keys.map(k=>{
    const m=d[k];
    return `<div class="card" style="margin:4px 0;display:flex;justify-content:space-between;align-items:center">
     <div><b>${esc(m.name)}</b><br><small>oleh ${esc(m.creatorName)} · ⬡ ${m.price}</small></div>
     <button class="tbtn play" onclick="stDownloadModel('${k}')">⬇ Ambil</button>
    </div>`;
   }).join("");
  });
 };
 window.stDownloadModel=function(k){
  window.ST_DB.ref("models/"+k).once("value").then(s=>{
   const m=s.val(); if(!m) return;
   const inv=JSON.parse(localStorage.getItem("stInventory")||"[]");
   inv.push({id:k,...m}); localStorage.setItem("stInventory",JSON.stringify(inv));
   log("log","Model masuk Inventaris Toolbox: "+m.name);
   alert("Model diambil! Ada di Inventaris Toolbox.");
  });
 };

 // ---------- PRIVATE / HAPUS GAME / UMUR GAME / PROYEK ----------
 window.stGameMenu=function(){
  if(!window.ST_USER) return alert("Login dulu!");
  const modal=document.createElement("div");
  modal.id="gameMenuModal";
  modal.style.cssText="position:fixed;inset:0;z-index:300;background:rgba(0,0,0,.75);display:flex;align-items:center;justify-content:center;padding:14px";
  modal.innerHTML='<div style="background:#252b33;border:1px solid #3a4250;border-radius:12px;padding:12px;width:100%;max-width:420px;max-height:80vh;overflow-y:auto">'+
   '<div class="phead" style="margin:-12px -12px 8px -12px">📁 Proyek Game</div>'+
   '<div id="projList"><span class="muted">Memuat…</span></div>'+
   '<button class="tbtn" style="width:100%;margin-top:8px" onclick="this.closest(\'#gameMenuModal\').remove()">Tutup</button></div>';
  document.body.appendChild(modal);
  window.ST_DB.ref("games").orderByChild("creatorUid").equalTo(window.ST_USER.uid).once("value").then(s=>{
   const d=s.val()||{},keys=Object.keys(d);
   const list=modal.querySelector("#projList");
   if(!keys.length){list.innerHTML="<span class='muted'>Belum ada proyek.</span>";return}
   list.innerHTML=keys.map(k=>{
    const g=d[k];
    return `<div class="card" style="margin:4px 0">
     <b>${esc(g.name)}</b> ${g.private?"🔒":"🌐"}<br>
     <small>Umur: ${esc(g.age||"Semua")} · 👁 ${g.visits||0}</small><br>
     <button class="tbtn" onclick="stTogglePrivate('${k}',${!g.private})">${g.private?"Publikkan":"Private"}</button>
     <button class="tbtn" onclick="stEditProj('${k}')">✏ Edit</button>
     <button class="tbtn" style="background:#e53935;color:#fff" onclick="stDeleteGame('${k}')">🗑 Hapus</button>
    </div>`;
   }).join("");
  });
 };
 window.stTogglePrivate=function(k,v){
  window.ST_DB.ref("games/"+k).update({private:v}).then(()=>{
   log("log",(v?"Game diprivate":"Game dipublikkan"));
   document.getElementById("gameMenuModal")?.remove(); stGameMenu();
  });
 };
 window.stEditProj=function(k){
  window.ST_DB.ref("games/"+k).once("value").then(s=>{
   const g=s.val(); if(!g) return;
   const nm=prompt("Nama baru:",g.name)||g.name;
   const age=prompt("Umur minimal (13/18/Semua):",g.age||"Semua")||"Semua";
   window.ST_DB.ref("games/"+k).update({name:nm,age}).then(()=>{
    log("log","Proyek diperbarui"); document.getElementById("gameMenuModal")?.remove(); stGameMenu();
   });
  });
 };
 window.stDeleteGame=function(k){
  if(!confirm("Hapus game ini?")) return;
  window.ST_DB.ref("games/"+k).remove().then(()=>{
   log("log","Game dihapus"); document.getElementById("gameMenuModal")?.remove();
  });
 };

 // ---------- TOMBOL TAMBAHAN DI TOOLBAR ----------
 window.addEventListener("load",()=>{
  setTimeout(()=>{
   const tools=$("tools"); if(!tools) return;
   const add=(id,html,fn)=>{ if($(id))return; const b=document.createElement("button"); b.id=id; b.className="tool"; b.innerHTML=html; b.onclick=fn; tools.appendChild(b); };
   add("stBtnSeat","🪑<br>Seat",()=>addStPart("seat"));
   add("stBtnModel","🧊<br>Publish Model",stPublishModel);
   add("stBtnShop","🛒<br>Shop Model",openModelShop);
   add("stBtnProj","📁<br>Proyek",stGameMenu);
   add("stBtnInv","🎒<br>Inventaris",()=>{
    const inv=JSON.parse(localStorage.getItem("stInventory")||"[]");
    log("info","Inventaris Toolbox: "+inv.length+" model");
    alert("Inventaris Toolbox: "+inv.map(i=>i.name).join(", ")||"(kosong)");
   });
  },800);
 });
})();
