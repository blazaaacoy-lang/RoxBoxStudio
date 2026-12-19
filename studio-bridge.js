// ===== studio-bridge.js — Login UI + Publish sync =====
(function(){
 const $=i=>document.getElementById(i);
 function esc(s){return String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));}
 function log(t,m){if(typeof window.log==="function")window.log(t,m);}

 window.updateLoginBtn=function(){
  const b=$("stBtnLogin");if(!b)return;
  if(window.ST_USER){
   b.textContent="👤 "+(window.ST_USERDATA?.name||"Player");
   b.style.background="#18a957";b.style.borderColor="#18a957";b.style.color="#fff";
   b.onclick=null;
  }else{
   b.textContent="🔑 Login";b.style.background="";b.style.borderColor="";b.style.color="";
   b.onclick=openLoginModal;
  }
 };

 function openLoginModal(){
  if(window.ST_USER)return;
  const modal=document.createElement("div");modal.id="bridgeLoginModal";
  modal.style.cssText="position:fixed;inset:0;z-index:300;background:rgba(0,0,0,.7);display:flex;align-items:center;justify-content:center;padding:14px";
  modal.innerHTML='<div style="background:#252b33;border:1px solid #3a4250;border-radius:12px;padding:14px;width:100%;max-width:340px">'+
   '<div class="phead" style="margin:-14px -14px 10px -14px">🔑 Login Studio</div>'+
   '<input id="bLoginName" placeholder="Nama akun (sama seperti RoxBox)" style="width:100%;margin-bottom:6px">'+
   '<input id="bLoginPass" type="password" placeholder="Password" style="width:100%;margin-bottom:10px">'+
   '<button class="tbtn play" style="width:100%;margin-bottom:6px" onclick="ST_LOGIN()">▶ Masuk</button>'+
   '<button class="tbtn" style="width:100%" onclick="this.closest(\'#bridgeLoginModal\').remove()">Batal</button></div>';
  document.body.appendChild(modal);
 }

 window.ST_LOGIN=function(){
  const nm=$("bLoginName").value.trim(),pw=$("bLoginPass").value;
  if(!nm||!pw)return alert("Isi nama & password");
  const email=nm.toLowerCase().replace(/[^a-z0-9]/g,"")+"@roxbox.app";
  window.ST_AUTH.signInWithEmailAndPassword(email,pw)
   .then(()=>{document.getElementById("bridgeLoginModal")?.remove();log("log","Login berhasil")})
   .catch(e=>alert("Gagal login: "+e.message));
 };

 window.addEventListener("load",()=>{
  setTimeout(()=>{
   const top=$("topbar");
   if(top&&!$("stBtnLogin")){
    const b=document.createElement("button");b.id="stBtnLogin";b.className="tbtn";b.textContent="🔑 Login";b.onclick=openLoginModal;top.appendChild(b);
   }
   updateLoginBtn();
  },500);
 });
})();
