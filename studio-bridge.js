// ===== studio-bridge.js — Login UI + Publish Final (fix) =====
(function(){
 const $=i=>document.getElementById(i);
 let user=null,userData=null;
 function esc(s){return String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));}
 function log(type,msg){ if(typeof window.log==="function") window.log(type,msg); }

 function init(){
  if(typeof firebase==="undefined")return;
  const auth=firebase.auth(),db=firebase.database();
  window.ST_AUTH=auth; window.ST_DB=db;
  auth.onAuthStateChanged(async u=>{
   user=u;
   if(u){
    const snap=await db.ref("users/"+u.uid).get();
    userData=snap.exists()?snap.val():{name:"Player",verified:false};
    window.ST_USER=u; window.ST_USERDATA=userData;
    updateLoginUI(true,userData);
    log("info","Login: "+userData.name);
   }else{
    window.ST_USER=null; window.ST_USERDATA=null;
    updateLoginUI(false);
   }
  });
 }

 function updateLoginUI(logged,data){
  const btn=$("bridgeLoginBtn");
  if(btn){
   btn.textContent=logged?("👤 "+esc(data.name)):"🔑 Login";
   btn.onclick=logged?null:openLoginModal;
   btn.style.background=logged?"#18a957":"";
  }
 }

 function openLoginModal(){
  if(window.ST_USER)return;
  const modal=document.createElement("div");
  modal.id="bridgeLoginModal";
  modal.style.cssText="position:fixed;inset:0;z-index:300;background:rgba(0,0,0,.7);display:flex;align-items:center;justify-content:center;padding:14px";
  modal.innerHTML='<div style="background:#252b33;border:1px solid #3a4250;border-radius:12px;padding:14px;width:100%;max-width:340px">'+
   '<div class="phead" style="margin:-14px -14px 10px -14px">🔑 Login Studio</div>'+
   '<input id="bLoginName" placeholder="Nama akun (sama seperti RoxBox)" style="width:100%;margin-bottom:6px">'+
   '<input id="bLoginPass" type="password" placeholder="Password" style="width:100%;margin-bottom:10px">'+
   '<button class="tbtn play" style="width:100%;margin-bottom:6px" onclick="ST_LOGIN()">▶ Masuk</button>'+
   '<button class="tbtn" style="width:100%" onclick="this.closest(\'#bridgeLoginModal\').remove()">Batal</button>'+
  '</div>';
  document.body.appendChild(modal);
 }

 function doLogin(){
  const nm=$("bLoginName").value.trim(), pw=$("bLoginPass").value;
  if(!nm||!pw)return alert("Isi nama & password");
  const email=nm.toLowerCase().replace(/[^a-z0-9]/g,"")+"@roxbox.app";
  window.ST_AUTH.signInWithEmailAndPassword(email,pw)
   .then(()=>{document.getElementById("bridgeLoginModal")?.remove(); log("log","Login berhasil");})
   .catch(e=>alert("Gagal login: "+e.message));
 }
 window.ST_LOGIN=doLogin;

 function publishGame(){
  if(!window.ST_USER)return alert("Login dulu sebelum publish!");
  const nm=prompt("Nama Game:"); if(!nm)return;
  const desc=prompt("Deskripsi:")||"";
  const genre=prompt("Genre (Simulasi/Sandbox/Aksi):")||"Sandbox";
  const age=prompt("Umur minimal (13/18/Semua):")||"Semua";
  if(typeof stForceRender==="function") stForceRender();
  let thumb="";
  try{ thumb=ST.renderer.domElement.toDataURL("image/jpeg",.6); }catch(e){}
  const map=(typeof stSerialize==="function")?stSerialize():[];
  if(!map.length){ if(!confirm("Map kosong. Tetap publish?")) return; }
  const gid="g"+Date.now();
  window.ST_DB.ref("games/"+gid).set({
   name:nm, desc, thumb,
   creator:window.ST_USERDATA.name||"Player",
   creatorUid:window.ST_USER.uid,
   creatorVerified:!!window.ST_USERDATA.verified,
   rating:80, active:1, visits:0, genre, age,
   created:new Date().toLocaleDateString("en-US"),
   updated:new Date().toLocaleDateString("en-US"),
   maxPlayers:10, servers:{main:{players:1}}, map
  }).then(()=>{
   log("log","🚀 Game dipublish ke games/"+gid);
   alert("Game dipublish! Cek Beranda RoxBox.");
  }).catch(e=>log("err","Publish gagal: "+e.message));
 }

 window.addEventListener("load",()=>{
  setTimeout(()=>{
   init();
   const top=$("topbar");
   if(top&&!$("bridgeLoginBtn")){
    const b=document.createElement("button");
    b.id="bridgeLoginBtn"; b.className="tbtn";
    b.textContent="🔑 Login"; b.onclick=openLoginModal;
    top.appendChild(b);
   }
   const tools=$("tools");
   if(tools&&!$("bridgePublishBtn")){
    const b=document.createElement("button");
    b.id="bridgePublishBtn"; b.className="tool";
    b.innerHTML="🚀<br>Publish"; b.onclick=publishGame;
    tools.appendChild(b);
   }
  },600);
 });
})();
