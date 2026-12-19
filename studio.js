// ============ studio.js — Buildery Studio Lite (core) ============
const ST={scene:null,camera:null,renderer:null,raycaster:null,parts:[],selected:null,clipboard:null,tool:"select",playing:false,player:null,playerYaw:0,playerPitch:.35,joy:{x:0,y:0},joyActive:false,btnJump:false,camAngle:0,camDrag:false,camLastX:0,gyroEnabled:false,gyroYaw:0,gyroPitch:0,canvas:null,orientationLocked:false,guis:[],selGui:null};
let stAuth=null,stDb=null,stUser=null,stUserData=null,partCounter=0;

async function requestLandscape(){try{if(screen.orientation&&screen.orientation.lock){await screen.orientation.lock("landscape");ST.orientationLocked=true;log("info","Mode nyaman: landscape");}}catch(e){}}
window.addEventListener("click",function _o(){requestLandscape();window.removeEventListener("click",_o)},{once:true});
function enableGyro(){if(typeof DeviceOrientationEvent==="undefined")return;window.addEventListener("deviceorientation",e=>{if(!ST.gyroEnabled)return;if(e.alpha!=null)ST.gyroYaw=e.alpha*Math.PI/180;if(e.beta!=null)ST.gyroPitch=Math.max(-1,Math.min(1,(e.beta-45)/90))})}
enableGyro();
function toggleGyro(){ST.gyroEnabled=!ST.gyroEnabled;log("info","Gyro: "+(ST.gyroEnabled?"ON":"OFF"))}

function stInit(){
 if(ST.renderer)return;
 const canvas=document.getElementById("stc");ST.canvas=canvas;
 ST.renderer=new THREE.WebGLRenderer({canvas,antialias:false});
 ST.renderer.setPixelRatio(1);
 ST.scene=new THREE.Scene();ST.scene.background=new THREE.Color(0x1b2434);
 ST.camera=new THREE.PerspectiveCamera(55,1,.1,500);
 ST.scene.add(new THREE.AmbientLight(0xffffff,.95));
 const d=new THREE.DirectionalLight(0xffffff,.8);d.position.set(20,30,12);ST.scene.add(d);
 ST.scene.add(new THREE.GridHelper(80,40,0x3a4a66,0x243044));
 const base=new THREE.Mesh(new THREE.BoxGeometry(40,.4,40),new THREE.MeshLambertMaterial({color:0x7a8a9a}));
 base.position.y=-.2;base.userData={id:"base",name:"Baseplate",type:"floor",anchored:true,cancollide:true,script:""};
 ST.scene.add(base);ST.parts.push(base);
 const spawn=new THREE.Mesh(new THREE.BoxGeometry(3,.3,3),new THREE.MeshLambertMaterial({color:0x18a957}));
 spawn.position.y=.15;spawn.userData={id:"spawn",name:"SpawnLocation",type:"spawn",anchored:true,cancollide:false,script:""};
 ST.scene.add(spawn);ST.parts.push(spawn);
 ST.raycaster=new THREE.Raycaster();
 ST.camera.position.set(14,12,14);ST.camera.lookAt(0,1,0);
 stResize();window.addEventListener("resize",stResize);
 stBindCanvas();stBindPlayControls();
 stRenderExplorer();stRenderProps();
 stLoop();
 log("info","Buildery Studio Lite siap.");
}

function stResize(){if(!ST.renderer)return;const w=document.getElementById("center").clientWidth,h=document.getElementById("center").clientHeight;ST.renderer.setSize(w,h,false);ST.camera.aspect=w/h;ST.camera.updateProjectionMatrix();}
function log(type,msg){const el=document.getElementById("outLog");if(!el)return;const d=document.createElement("div");d.className="log "+(type||"log");const t=new Date().toLocaleTimeString("id-ID",{hour12:false});d.innerHTML=`<span class="time">[${t}]</span>${esc(msg)}`;el.appendChild(d);el.scrollTop=el.scrollHeight;if(el.children.length>80)el.removeChild(el.firstChild);}
function esc(s){return String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));}

function stBindCanvas(){
 const c=ST.canvas;
 c.addEventListener("pointerdown",e=>{if(ST.playing)return;ST.camDrag=true;ST.camLastX=e.clientX;c.setPointerCapture(e.pointerId)});
 c.addEventListener("pointermove",e=>{if(!ST.camDrag||ST.playing)return;const dx=e.clientX-ST.camLastX;ST.camLastX=e.clientX;ST.camAngle+=dx*.01;ST.camera.position.x=Math.sin(ST.camAngle)*20;ST.camera.position.z=Math.cos(ST.camAngle)*20;ST.camera.lookAt(0,1,0)});
 c.addEventListener("pointerup",()=>{ST.camDrag=false});
 c.addEventListener("pointercancel",()=>{ST.camDrag=false});
 let downX=0,downY=0;
 c.addEventListener("pointerdown",e=>{downX=e.clientX;downY=e.clientY});
 c.addEventListener("pointerup",e=>{if(ST.playing)return;if(Math.abs(e.clientX-downX)<6&&Math.abs(e.clientY-downY)<6)stPickPart(e)});
}
function stPickPart(e){
 const r=ST.canvas.getBoundingClientRect(),mx=((e.clientX-r.left)/r.width)*2-1,my=-((e.clientY-r.top)/r.height)*2+1;
 ST.raycaster.setFromCamera({x:mx,y:my},ST.camera);
 const hits=ST.raycaster.intersectObjects(ST.parts,false);
 if(hits.length&&hits[0].object.userData&&hits[0].object.userData.id)stSelect(hits[0].object);
}

function stAddPart(type){
 stInit();partCounter++;
 const id="p"+Date.now()+"_"+partCounter;let geo,color=0x3a86ff;
 if(type==="sphere"){geo=new THREE.SphereGeometry(1.2,16,16);color=0xff595e}
 else if(type==="cylinder"){geo=new THREE.CylinderGeometry(1,1,2,16);color=0x4caf50}
 else if(type==="cone"){geo=new THREE.ConeGeometry(1.2,2.4,16);color=0xff9800}
 else if(type==="floor"){geo=new THREE.BoxGeometry(8,.3,8);color=0x4caf50}
 else if(type==="spawn"){geo=new THREE.BoxGeometry(3,.3,3);color=0x18a957}
 else if(type==="seat"){geo=new THREE.BoxGeometry(2,.4,2);color=0x8d6e63}
 else geo=new THREE.BoxGeometry(2,2,2);
 const m=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({color}));
 m.position.set((Math.random()-.5)*6,type==="floor"?-.1:type==="seat"?.2:1,(Math.random()-.5)*6);
 m.userData={id,name:(type==="spawn"?"SpawnLocation":type[0].toUpperCase()+type.slice(1)+" "+partCounter),type,anchored:true,cancollide:true,script:""};
 ST.scene.add(m);ST.parts.push(m);stSelect(m);stRenderExplorer();
 log("log","Tambah: "+m.userData.name);
}

function stRenderExplorer(){
 const el=document.getElementById("explorer");if(!el)return;
 let html=`<div class="exp-head">📁 Workspace</div>`;
 ST.parts.forEach(p=>{html+=`<div class="exp-node${p===ST.selected?" sel":""}" onclick="stSelectById('${p.userData.id}')">${esc(p.userData.name)}</div>`});
 el.innerHTML=html;
}
function stSelectById(id){const p=ST.parts.find(x=>x.userData&&x.userData.id===id);if(p)stSelect(p)}
function stSelect(p){ST.selected=p;stRenderExplorer();stRenderProps()}

function stRenderProps(){
 const el=document.getElementById("props");if(!el)return;
 const p=ST.selected;if(!p){el.innerHTML="<span class='muted'>Pilih part dulu</span>";return}
 const u=p.userData,col="#"+p.material.color.getHexString(),isBase=(u.id==="base"||u.id==="spawn");
 let html="";
 html+=`<div class="prop-row"><label>Nama</label><input value="${esc(u.name)}" onchange="stSet('name',this.value)"></div>`;
 if(!isBase){
  html+=`<div class="prop-row"><label>Warna</label><input type="color" value="${col}" onchange="stSet('color',this.value)"></div>`;
  html+=`<div class="prop-row"><label>X</label><input type="number" step="0.5" value="${p.position.x.toFixed(1)}" onchange="stSet('x',parseFloat(this.value))"></div>`;
  html+=`<div class="prop-row"><label>Y</label><input type="number" step="0.5" value="${p.position.y.toFixed(1)}" onchange="stSet('y',parseFloat(this.value))"></div>`;
  html+=`<div class="prop-row"><label>Z</label><input type="number" step="0.5" value="${p.position.z.toFixed(1)}" onchange="stSet('z',parseFloat(this.value))"></div>`;
  html+=`<div class="prop-row"><label>Size</label><input type="number" step="0.2" value="${p.scale.x.toFixed(1)}" onchange="stSet('size',parseFloat(this.value))"></div>`;
 }
 html+=`<div class="prop-row"><label>Anchored</label><input type="checkbox" ${u.anchored?"checked":""} onchange="stSet('anchored',this.checked)"></div>`;
 html+=`<div class="prop-row"><label>CanCollide</label><input type="checkbox" ${u.cancollide?"checked":""} onchange="stSet('cancollide',this.checked)"></div>`;
 el.innerHTML=html;
 const sb=document.getElementById("scriptBox");if(sb)sb.value=u.script||"";
}
function stSet(k,v){
 const p=ST.selected;if(!p)return;const u=p.userData;
 if(k==="name")u.name=v;else if(k==="color")p.material.color.set(v);
 else if(k==="x")p.position.x=v;else if(k==="y")p.position.y=v;else if(k==="z")p.position.z=v;
 else if(k==="size")p.scale.set(v,v,v);
 else if(k==="anchored")u.anchored=v;else if(k==="cancollide")u.cancollide=v;
 stRenderExplorer();
}
function stSaveScript(){const p=ST.selected;if(!p)return;p.userData.script=document.getElementById("scriptBox").value;log("log","Script disimpan di "+p.userData.name)}

function stLoop(){requestAnimationFrame(stLoop);if(!ST.renderer)return;stUpdateParticles(.016);if(ST.playing)stPlayLoop();ST.renderer.render(ST.scene,ST.camera)}
function stForceRender(){if(!ST.renderer)return;stResize();ST.renderer.render(ST.scene,ST.camera)}
setInterval(stForceRender,1000);
window.addEventListener("orientationchange",()=>setTimeout(stForceRender,300));

function stSetTool(t){ST.tool=t;document.querySelectorAll(".tool").forEach(b=>b.classList.toggle("on",b.dataset.tool===t));log("info","Tool: "+t)}
function stCopy(){if(!ST.selected)return log("warn","Pilih part");ST.clipboard=ST.selected;log("log","Copy: "+ST.selected.userData.name)}
function stPaste(){if(!ST.clipboard)return log("warn","Clipboard kosong");stInit();const src=ST.clipboard,clone=src.clone();clone.material=src.material.clone();clone.userData={...src.userData,id:"p"+Date.now()+"_"+(++partCounter),name:src.userData.name+" Copy"};clone.position.x+=2;ST.scene.add(clone);ST.parts.push(clone);stSelect(clone);stRenderExplorer();log("log","Paste: "+clone.userData.name)}
function stDup(){if(!ST.selected)return log("warn","Pilih part");ST.clipboard=ST.selected;stPaste()}
function stDelete(){if(ST.selGui&&typeof window.stDeleteGui==="function"){window.stDeleteGui();return}if(!ST.selected)return log("warn","Pilih part");const p=ST.selected;if(p.userData.id==="base"||p.userData.id==="spawn")return log("warn","Gak bisa dihapus");ST.scene.remove(p);ST.parts=ST.parts.filter(x=>x!==p);ST.selected=null;stRenderExplorer();stRenderProps();log("log","Hapus part")}
function stGroup(){if(!ST.selected)return log("warn","Pilih part");const gid="G"+Date.now();ST.selected.userData.group=gid;log("log","Group: "+gid);stRenderExplorer()}
function stAddFolder(){stInit();partCounter++;const id="f"+Date.now()+"_"+partCounter;ST.parts.push({userData:{id,name:"Folder "+partCounter,type:"folder",isFolder:true}});stRenderExplorer();log("log","Folder ditambah")}
function stWeld(){if(!ST.selected)return log("warn","Pilih part");ST.selected.userData.welded=true;log("log","Di-weld")}

function stAttachParticle(mesh,type){
 const group=new THREE.Group();mesh.add(group);
 const color=type==="fire"?0xff5500:type==="smoke"?0x888888:0x00d4ff;
 for(let i=0;i<12;i++){const p=new THREE.Mesh(new THREE.SphereGeometry(.12,6,6),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.8}));p.position.set((Math.random()-.5)*1.2,Math.random()*1.5,(Math.random()-.5)*1.2);p.userData={vy:type==="smoke"?.02:type==="fire"?.04:.01,life:Math.random()};group.add(p)}
 mesh.userData.particle={type,group};
}
function stUpdateParticles(dt){ST.parts.forEach(m=>{const pt=m.userData&&m.userData.particle;if(!pt)return;pt.group.children.forEach(p=>{p.userData.life-=dt;p.position.y+=p.userData.vy;p.scale.setScalar(Math.max(.1,p.userData.life));if(p.userData.life<=0){p.userData.life=1;p.position.set((Math.random()-.5)*1.2,0,(Math.random()-.5)*1.2)}})})}

function stBindPlayControls(){
 const joy=document.getElementById("joy"),knob=document.getElementById("knob");if(!joy||!knob)return;
 let active=false;
 function move(e){const r=joy.getBoundingClientRect(),max=40;let dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2);const m=Math.hypot(dx,dy);if(m>max){dx*=max/m;dy*=max/m}ST.joy.x=dx/max;ST.joy.y=dy/max;knob.style.left=(32+dx)+"px";knob.style.top=(32+dy)+"px"}
 joy.addEventListener("pointerdown",e=>{active=true;ST.joyActive=true;joy.setPointerCapture(e.pointerId);move(e)});
 joy.addEventListener("pointermove",e=>{if(active)move(e)});
 joy.addEventListener("pointerup",()=>{active=false;ST.joyActive=false;ST.joy.x=0;ST.joy.y=0;knob.style.left="32px";knob.style.top="32px"});
 joy.addEventListener("pointercancel",()=>{active=false;ST.joyActive=false;ST.joy.x=0;ST.joy.y=0;knob.style.left="32px";knob.style.top="32px"});
 const bj=document.getElementById("bJump");if(bj){bj.addEventListener("pointerdown",()=>ST.btnJump=true);bj.addEventListener("pointerup",()=>ST.btnJump=false);bj.addEventListener("pointerleave",()=>ST.btnJump=false)}
}
function stPlayLoop(){
 if(!ST.player)return;const dt=.016;
 let mx=0,mz=0;if(ST.joyActive){mx=ST.joy.x;mz=ST.joy.y}
 if(ST.gyroEnabled){ST.playerYaw=ST.gyroYaw;ST.playerPitch=.35+ST.gyroPitch*.3}
 const sa=Math.sin(ST.playerYaw),ca=Math.cos(ST.playerYaw),wx=mx*ca+mz*sa,wz=-mx*sa+mz*ca,spd=6*dt;
 if(Math.hypot(mx,mz)>.1){ST.player.position.x+=wx*spd;ST.player.position.z+=wz*spd;ST.player.rotation.y=Math.atan2(wx,wz)}
 if(ST.btnJump&&ST.player.position.y<=.01)ST.player.userData.vy=.25;
 ST.player.userData.vy=(ST.player.userData.vy||0)-.018;ST.player.position.y+=ST.player.userData.vy;if(ST.player.position.y<0){ST.player.position.y=0;ST.player.userData.vy=0}
 const dist=9,camX=ST.player.position.x+sa*dist*Math.cos(ST.playerPitch),camZ=ST.player.position.z+ca*dist*Math.cos(ST.playerPitch),camY=ST.player.position.y+3+Math.sin(ST.playerPitch)*dist;
 ST.camera.position.lerp(new THREE.Vector3(camX,camY,camZ),.15);ST.camera.lookAt(ST.player.position.x,ST.player.position.y+2,ST.player.position.z);
 ST.parts.forEach(p=>{if(p.userData&&p.userData.spin)p.rotation.y+=p.userData.spin*dt});
}
function stCreatePlayerChar(){
 if(ST.player)return;const g=new THREE.Group();
 const body=new THREE.Mesh(new THREE.BoxGeometry(1.2,1.4,1.2),new THREE.MeshLambertMaterial({color:0xffffff}));body.position.y=1.4;
 const head=new THREE.Mesh(new THREE.BoxGeometry(.9,.9,.9),new THREE.MeshLambertMaterial({color:0xffcc99}));head.position.y=2.6;
 const legL=new THREE.Mesh(new THREE.BoxGeometry(.3,.8,.3),new THREE.MeshLambertMaterial({color:0x333333}));legL.position.set(-.3,.4,0);
 const legR=legL.clone();legR.position.x=.3;g.add(body,head,legL,legR);g.position.set(0,0,0);ST.scene.add(g);ST.player=g;ST.playerYaw=0;ST.playerPitch=.35;
}
function stTogglePlay(){
 stInit();ST.playing=!ST.playing;
 const btn=document.getElementById("btnPlay"),ui=document.getElementById("playUI"),out=document.getElementById("output");
 if(ST.playing){
  btn.textContent="⏹ Stop";btn.classList.add("playing");
  if(ui)ui.classList.remove("hide");
  if(out)out.classList.add("show");
  stCreatePlayerChar();
  log("info","▶ Play");
 }else{
  btn.textContent="▶ Play";btn.classList.remove("playing");
  if(ui)ui.classList.add("hide");
  if(out)out.classList.remove("show");
  if(ST.player){ST.scene.remove(ST.player);ST.player=null}
  log("info","⏹ Stop");
 }
}

function stSerialize(){
 return ST.parts.filter(p=>p.userData&&!p.userData.isFolder&&p.userData.id!=="base"&&p.userData.id!=="spawn").map(p=>({
  id:p.userData.id,name:p.userData.name,type:p.userData.type,
  color:"#"+p.material.color.getHexString(),
  x:p.position.x,y:p.position.y,z:p.position.z,
  rx:p.rotation.x,ry:p.rotation.y,rz:p.rotation.z,
  s:p.scale.x,anchored:p.userData.anchored,cancollide:p.userData.cancollide,
  script:p.userData.script||"",spin:p.userData.spin||0
 }));
}
function stDeserialize(arr){
 ST.parts.filter(p=>p.userData&&p.userData.id!=="base"&&p.userData.id!=="spawn").forEach(p=>ST.scene.remove(p));
 ST.parts=ST.parts.filter(p=>p.userData&&(p.userData.id==="base"||p.userData.id==="spawn"));
 ST.selected=null;
 (arr||[]).forEach(d=>{
  if(!d||d.type==="gui")return;
  const geo=d.type==="sphere"?new THREE.SphereGeometry(1.2,16,16):d.type==="cylinder"?new THREE.CylinderGeometry(1,1,2,16):d.type==="cone"?new THREE.ConeGeometry(1.2,2.4,16):new THREE.BoxGeometry(2,2,2);
  const m=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({color:new THREE.Color(d.color||"#3a86ff")}));
  m.position.set(d.x||0,d.y||1,d.z||0);m.rotation.set(d.rx||0,d.ry||0,d.rz||0);
  if(d.s)m.scale.set(d.s,d.s,d.s);
  m.userData={id:d.id,name:d.name,type:d.type,anchored:d.anchored!==false,cancollide:d.cancollide!==false,script:d.script||"",spin:d.spin||0};
  ST.scene.add(m);ST.parts.push(m);
 });
 stRenderExplorer();stRenderProps();
}
function stSave(){localStorage.setItem("buildery_map",JSON.stringify(stSerialize()));log("log","Map disimpan")}
function stLoad(){const raw=localStorage.getItem("buildery_map");if(!raw)return log("warn","Belum ada map");try{stDeserialize(JSON.parse(raw));log("log","Map dimuat")}catch(e){log("err","Gagal: "+e.message)}}
function stExport(){const blob=new Blob([JSON.stringify(stSerialize())],{type:"application/json"}),a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="buildery_map.json";a.click();log("log","Export map")}
function stImportPrompt(){const inp=document.createElement("input");inp.type="file";inp.accept=".json";inp.onchange=()=>{const f=inp.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{try{stDeserialize(JSON.parse(r.result));log("log","Import berhasil")}catch(e){log("err","Import gagal: "+e.message)}};r.readAsText(f)};inp.click()}
function stNew(){if(!confirm("Hapus semua part?"))return;stDeserialize([]);log("log","Map baru")}

function stInitFirebase(){
 if(typeof firebase==="undefined")return log("warn","Firebase belum dimuat");
 stAuth=firebase.auth();stDb=firebase.database();
 window.ST_AUTH=stAuth;window.ST_DB=stDb;
 stAuth.onAuthStateChanged(async u=>{
  if(u){
   stUser=u;window.ST_USER=u;
   const snap=await stDb.ref("users/"+u.uid).get();
   stUserData=snap.exists()?snap.val():{name:"Player",verified:false};
   window.ST_USERDATA=stUserData;
   log("info","Login: "+stUserData.name);
   if(typeof updateLoginBtn==="function")updateLoginBtn();
  }else{stUser=null;stUserData=null;window.ST_USER=null;window.ST_USERDATA=null;if(typeof updateLoginBtn==="function")updateLoginBtn();}
 });
}
const toEmailSt=n=>n.toLowerCase().replace(/[^a-z0-9]/g,"")+"@roxbox.app";
function stOpenLogin(){
 if(stUser)return log("info","Udah login: "+stUserData.name);
 if(typeof openLoginModal==="function")return openLoginModal();
 const nm=prompt("Nama akun (sama RoxBox):");if(!nm)return;
 const pw=prompt("Password:");if(!pw)return;
 stAuth.signInWithEmailAndPassword(toEmailSt(nm),pw)
  .then(()=>log("log","Login OK"))
  .catch(e=>log("err","Login gagal: "+e.code+" — "+e.message));
}
function stPublishGame(){
 if(!stUser)return alert("Login dulu!");
 const nm=prompt("Nama Game:");if(!nm)return;
 const desc=prompt("Deskripsi:")||"";
 const genre=prompt("Genre:")||"Sandbox";
 const age=prompt("Umur minimal (Semua/13/18):")||"Semua";
 stForceRender();let thumb="";try{thumb=ST.renderer.domElement.toDataURL("image/jpeg",.6)}catch(e){}
 const map=stSerialize();const gid="g"+Date.now();
 stDb.ref("games/"+gid).set({
  name:nm,desc,thumb,
  creator:stUserData.name||"Player",
  creatorUid:stUser.uid,
  creatorVerified:!!stUserData.verified,
  rating:80,active:1,visits:0,genre,age,
  created:new Date().toLocaleDateString("en-US"),
  updated:new Date().toLocaleDateString("en-US"),
  maxPlayers:10,servers:{main:{players:1}},map,private:false
 }).then(()=>{log("log","🚀 Dipublish ke games/"+gid);alert("Game dipublish! Cek Beranda RoxBox.")})
  .catch(e=>log("err","Gagal: "+e.message));
}
function stSaveMap(){if(!stUser)return alert("Login dulu");stPublishGame();}

const ST_TOOLBOX=[{id:"tb_fire",name:"Api",type:"box",color:"#ff5500",size:1.2,effect:"fire"},{id:"tb_smoke",name:"Asap",type:"sphere",color:"#888888",size:1.4,effect:"smoke"},{id:"tb_glow",name:"Kilau",type:"sphere",color:"#00d4ff",size:.8,effect:"glow"},{id:"tb_wood",name:"Kayu",type:"box",color:"#8b5a2b",size:1.5},{id:"tb_metal",name:"Besi",type:"box",color:"#9aa0a6",size:1.2},{id:"tb_tree",name:"Pohon",type:"cone",color:"#2e7d32",size:2.2}];
function stOpenToolbox(){
 const box=document.createElement("div");box.id="toolboxModal";box.style.cssText="position:fixed;inset:0;z-index:200;background:rgba(0,0,0,.7);display:flex;align-items:center;justify-content:center;padding:14px";
 box.innerHTML=`<div style="background:#252b33;border:1px solid #3a4250;border-radius:12px;padding:12px;width:100%;max-width:420px;max-height:80vh;overflow-y:auto"><div class="phead" style="margin:-12px -12px 8px -12px">🧰 Toolbox</div><div id="tbList" style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px"></div><button class="tbtn" style="width:100%;margin-top:10px" onclick="this.closest('#toolboxModal').remove()">Tutup</button></div>`;
 document.body.appendChild(box);
 box.querySelector("#tbList").innerHTML=ST_TOOLBOX.map(t=>`<button class="tbtn" style="display:flex;flex-direction:column;align-items:center;gap:2px;padding:8px;border-radius:8px" onclick="stAddFromToolbox('${t.id}')"><span style="width:28px;height:28px;border-radius:6px;background:${t.color};display:inline-block"></span><span style="font-size:10px">${t.name}</span></button>`).join("");
}
function stAddFromToolbox(id){const t=ST_TOOLBOX.find(x=>x.id===id);if(!t)return;stInit();partCounter++;const geo=t.type==="sphere"?new THREE.SphereGeometry(t.size,16,16):t.type==="cone"?new THREE.ConeGeometry(t.size,t.size*2,16):new THREE.BoxGeometry(t.size,t.size,t.size);const m=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({color:new THREE.Color(t.color)}));m.position.set((Math.random()-.5)*6,t.size*.5,(Math.random()-.5)*6);m.userData={id:"p"+Date.now()+"_"+partCounter,name:t.name,type:t.type,anchored:true,cancollide:true,script:"",spin:t.effect==="glow"?1.5:0};ST.scene.add(m);ST.parts.push(m);if(t.effect==="fire"||t.effect==="smoke"||t.effect==="glow")stAttachParticle(m,t.effect);stSelect(m);stRenderExplorer();log("log","Toolbox: "+t.name)}
function stOpenCommand(){const c=prompt("Command: /add box, /color #ff0000, /clear, /save, /load");if(!c)return;stRunCommand(c.trim())}
function stRunCommand(c){const p=c.split(" "),cmd=p[0].toLowerCase();if(cmd==="/add")stAddPart(p[1]||"box");else if(cmd==="/color"&&ST.selected)stSet("color",p[1]||"#ff0000");else if(cmd==="/clear"){ST.parts.filter(x=>x.userData&&x.userData.id!=="base"&&x.userData.id!=="spawn").forEach(x=>ST.scene.remove(x));ST.parts=ST.parts.filter(x=>x.userData&&(x.userData.id==="base"||x.userData.id==="spawn"));ST.selected=null;stRenderExplorer();stRenderProps()}else if(cmd==="/save")stSave();else if(cmd==="/load")stLoad();else log("warn","Command tak dikenal: "+cmd)}

function stInject(){const top=document.getElementById("topbar"),tools=document.getElementById("tools");
 if(top&&!document.getElementById("stBtnPub")){const p=document.createElement("button");p.id="stBtnPub";p.className="tbtn";p.textContent="🚀 Publish";p.onclick=stPublishGame;top.appendChild(p)}
 if(tools&&!document.getElementById("stBtnTb")){const b1=document.createElement("button");b1.id="stBtnTb";b1.className="tool";b1.innerHTML="🧰<br>Toolbox";b1.onclick=stOpenToolbox;tools.appendChild(b1);const b2=document.createElement("button");b2.id="stBtnCmd";b2.className="tool";b2.innerHTML=">_<br>Command";b2.onclick=stOpenCommand;tools.appendChild(b2)}
}
window.addEventListener("load",()=>{setTimeout(()=>{stInject();stInitFirebase()},400)});
window.addEventListener("load",stInit);
