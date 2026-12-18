// ============ BUILDERY STUDIO LITE — POTONGAN 1 ============
// init 3D, explorer, properties, tambah part, mode nyaman

const ST={
 scene:null,camera:null,renderer:null,raycaster:null,
 parts:[],selected:null,clipboard:null,
 tool:"select",
 playing:false,
 // player
 player:null,playerYaw:0,playerPitch:0.35,
 joy:{x:0,y:0},joyActive:false,
 btnJump:false,
 // kamera
 camAngle:0,camDrag:false,camLastX:0,
 gyroEnabled:false,gyroYaw:0,gyroPitch:0,
 // UI
 canvas:null,
 savedScripts:{},
 // mode nyaman
 orientationLocked:false
};

// ---------- MODE NYAMAN: IKUTI ROTASI HP (LANDSCAPE) ----------
async function requestLandscape(){
 try{
  if(screen.orientation&&screen.orientation.lock){
   await screen.orientation.lock("landscape");
   ST.orientationLocked=true;
   log("info","Mode nyaman: layar dikunci landscape");
  }
 }catch(e){/* browser gak dukung, skip */}
}
window.addEventListener("click",function _onceLandscape(){
 requestLandscape();
 window.removeEventListener("click",_onceLandscape);
},{once:true});

// Deteksi rotasi HP buat arah kamera (deviceorientation)
function enableGyro(){
 if(typeof DeviceOrientationEvent==="undefined")return;
 const handler=e=>{
  if(!ST.gyroEnabled)return;
  if(e.alpha!=null)ST.gyroYaw=e.alpha*Math.PI/180;
  if(e.beta!=null)ST.gyroPitch=Math.max(-1,Math.min(1,(e.beta-45)/90));
 };
 window.addEventListener("deviceorientation",handler);
}
enableGyro();

// Toggle gyro (bisa lo panggil dari tombol nanti)
function toggleGyro(){
 ST.gyroEnabled=!ST.gyroEnabled;
 log("info","Gyro kamera: "+(ST.gyroEnabled?"ON":"OFF"));
}

// ---------- INIT 3D ----------
function stInit(){
 if(ST.renderer)return;
 const canvas=document.getElementById("stc");
 ST.canvas=canvas;
 ST.renderer=new THREE.WebGLRenderer({canvas,antialias:false});
 ST.renderer.setPixelRatio(1);
 ST.scene=new THREE.Scene();
 ST.scene.background=new THREE.Color(0x1b2434);
 ST.camera=new THREE.PerspectiveCamera(55,1,.1,500);
 ST.scene.add(new THREE.AmbientLight(0xffffff,.95));
 const d=new THREE.DirectionalLight(0xffffff,.8);
 d.position.set(20,30,12);ST.scene.add(d);

 // Grid + Baseplate
 const grid=new THREE.GridHelper(80,40,0x3a4a66,0x243044);
 ST.scene.add(grid);

 const base=new THREE.Mesh(
  new THREE.BoxGeometry(40,.4,40),
  new THREE.MeshLambertMaterial({color:0x7a8a9a})
 );
 base.position.y=-.2;
 base.userData={id:"base",name:"Baseplate",type:"floor",anchored:true,cancollide:true,script:""};
 ST.scene.add(base);ST.parts.push(base);

 const spawn=new THREE.Mesh(
  new THREE.BoxGeometry(3,.3,3),
  new THREE.MeshLambertMaterial({color:0x18a957})
 );
 spawn.position.y=.15;
 spawn.userData={id:"spawn",name:"SpawnLocation",type:"spawn",anchored:true,cancollide:false,script:""};
 ST.scene.add(spawn);ST.parts.push(spawn);

 ST.raycaster=new THREE.Raycaster();
 ST.camera.position.set(14,12,14);
 ST.camera.lookAt(0,1,0);

 // Resize
 stResize();
 window.addEventListener("resize",stResize);

 // Controls
 stBindCanvas();
 stBindPlayControls();

 // Explorer + props
 stRenderExplorer();
 stRenderProps();

 // Loop render
 stLoop();

 // Output
 log("info","Buildery Studio Lite siap.");
 log("info","Klik part di Explorer / 3D buat edit.");
}

function stResize(){
 if(!ST.renderer)return;
 const w=document.getElementById("center").clientWidth;
 const h=document.getElementById("center").clientHeight;
 ST.renderer.setSize(w,h,false);
 ST.camera.aspect=w/h;
 ST.camera.updateProjectionMatrix();
}

// ---------- OUTPUT CONSOLE ----------
function log(type,msg){
 const el=document.getElementById("outLog");
 if(!el)return;
 const d=document.createElement("div");
 d.className="log "+(type||"log");
 const t=new Date().toLocaleTimeString("id-ID",{hour12:false});
 d.innerHTML=`<span class="time">[${t}]</span>${esc(msg)}`;
 el.appendChild(d);
 el.scrollTop=el.scrollHeight;
 if(el.children.length>80)el.removeChild(el.firstChild);
}
function esc(s){return String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));}

// ---------- BIND CANVAS (klik part / drag kamera) ----------
function stBindCanvas(){
 const c=ST.canvas;
 c.addEventListener("pointerdown",e=>{
  if(ST.playing){return;}
  ST.camDrag=true;
  ST.camLastX=e.clientX;
  c.setPointerCapture(e.pointerId);
 });
 c.addEventListener("pointermove",e=>{
  if(!ST.camDrag||ST.playing)return;
  const dx=e.clientX-ST.camLastX;
  ST.camLastX=e.clientX;
  ST.camAngle+=dx*0.01;
  ST.camera.position.x=Math.sin(ST.camAngle)*20;
  ST.camera.position.z=Math.cos(ST.camAngle)*20;
  ST.camera.lookAt(0,1,0);
 });
 c.addEventListener("pointerup",()=>{ST.camDrag=false;});
 c.addEventListener("pointercancel",()=>{ST.camDrag=false;});

 // klik buat pilih part (bukan drag)
 let downX=0,downY=0;
 c.addEventListener("pointerdown",e=>{downX=e.clientX;downY=e.clientY;});
 c.addEventListener("pointerup",e=>{
  if(ST.playing)return;
  if(Math.abs(e.clientX-downX)<6&&Math.abs(e.clientY-downY)<6){
   stPickPart(e);
  }
 });
}

function stPickPart(e){
 const r=ST.canvas.getBoundingClientRect();
 const mx=((e.clientX-r.left)/r.width)*2-1;
 const my=-((e.clientY-r.top)/r.height)*2+1;
 ST.raycaster.setFromCamera({x:mx,y:my},ST.camera);
 const hits=ST.raycaster.intersectObjects(ST.parts.map(p=>p),false);
 if(hits.length){
  const p=hits[0].object;
  if(p.userData&&p.userData.id){
   stSelect(p);
  }
 }
}

// ---------- TAMBAH PART ----------
let partCounter=0;
function stAddPart(type){
 stInit();
 partCounter++;
 const id="p"+Date.now()+"_"+partCounter;
 let geo,color=0x3a86ff;
 if(type==="sphere"){geo=new THREE.SphereGeometry(1.2,16,16);color=0xff595e;}
 else if(type==="cylinder"){geo=new THREE.CylinderGeometry(1,1,2,16);color=0x4caf50;}
 else if(type==="cone"){geo=new THREE.ConeGeometry(1.2,2.4,16);color=0xff9800;}
 else if(type==="stud"){
  geo=new THREE.BoxGeometry(2,2,2);
  color=0x9aa0a6;
 }
 else{geo=new THREE.BoxGeometry(2,2,2);color=0x3a86ff;}

 const mat=new THREE.MeshLambertMaterial({color});
 const m=new THREE.Mesh(geo,mat);
 m.position.set((Math.random()-.5)*6,1,(Math.random()-.5)*6);
 m.userData={
  id,
  name:type[0].toUpperCase()+type.slice(1)+" "+partCounter,
  type,
  anchored:true,
  cancollide:true,
  script:""
 };
 ST.scene.add(m);
 ST.parts.push(m);
 stSelect(m);
 stRenderExplorer();
 log("log","Tambah part: "+m.userData.name);
}

// ---------- EXPLORER ----------
function stRenderExplorer(){
 const el=document.getElementById("explorer");
 if(!el)return;
 let html=`<div class="exp-head">📁 Workspace</div>`;
 const ws=ST.parts;
 ws.forEach(p=>{
  const sel=(p===ST.selected)?" sel":"";
  html+=`<div class="exp-node${sel}" onclick="stSelectById('${p.userData.id}')">${esc(p.userData.name)}</div>`;
 });
 el.innerHTML=html;
}
function stSelectById(id){
 const p=ST.parts.find(x=>x.userData.id===id);
 if(p)stSelect(p);
}
function stSelect(p){
 ST.selected=p;
 stRenderExplorer();
 stRenderProps();
 // highlight bingkai
 ST.parts.forEach(x=>{
  if(x.userData.id==="base"||x.userData.id==="spawn")return;
  x.material.emissive&&x.material.emissive.setHex?x.material.emissive.setHex(x===p?0x222222:0x000000):0;
 });
}

// ---------- PROPERTIES ----------
function stRenderProps(){
 const el=document.getElementById("props");
 if(!el)return;
 const p=ST.selected;
 if(!p){
  el.innerHTML="<span class='muted'>Pilih part dulu</span>";
  return;
 }
 const u=p.userData;
 const col="#"+p.material.color.getHexString();
 const isBase=(u.id==="base"||u.id==="spawn");
 let html="";
 html+=`<div class="prop-row"><label>Nama</label><input value="${esc(u.name)}" onchange="stSet('name',this.value)"></div>`;
 if(!isBase){
  html+=`<div class="prop-row"><label>Warna</label><input type="color" value="${col}" onchange="stSet('color',this.value)"></div>`;
  html+=`<div class="prop-row"><label>X</label><input type="number" step="0.5" value="${p.position.x.toFixed(1)}" onchange="stSet('x',parseFloat(this.value))"></div>`;
  html+=`<div class="prop-row"><label>Y</label><input type="number" step="0.5" value="${p.position.y.toFixed(1)}" onchange="stSet('y',parseFloat(this.value))"></div>`;
  html+=`<div class="prop-row"><label>Z</label><input type="number" step="0.5" value="${p.position.z.toFixed(1)}" onchange="stSet('z',parseFloat(this.value))"></div>`;
  html+=`<div class="prop-row"><label>Rot X</label><input type="number" step="0.1" value="${(p.rotation.x).toFixed(2)}" onchange="stSet('rx',parseFloat(this.value))"></div>`;
  html+=`<div class="prop-row"><label>Rot Y</label><input type="number" step="0.1" value="${(p.rotation.y).toFixed(2)}" onchange="stSet('ry',parseFloat(this.value))"></div>`;
  html+=`<div class="prop-row"><label>Rot Z</label><input type="number" step="0.1" value="${(p.rotation.z).toFixed(2)}" onchange="stSet('rz',parseFloat(this.value))"></div>`;
  html+=`<div class="prop-row"><label>Size</label><input type="number" step="0.2" value="${p.scale.x.toFixed(1)}" onchange="stSet('size',parseFloat(this.value))"></div>`;
 }
 html+=`<div class="prop-row"><label>Anchored</label><input type="checkbox" ${u.anchored?"checked":""} onchange="stSet('anchored',this.checked)"></div>`;
 html+=`<div class="prop-row"><label>CanCollide</label><input type="checkbox" ${u.cancollide?"checked":""} onchange="stSet('cancollide',this.checked)"></div>`;
 el.innerHTML=html;
 document.getElementById("scriptBox").value=u.script||"";
}

function stSet(k,v){
 const p=ST.selected;
 if(!p)return;
 const u=p.userData;
 if(k==="name")u.name=v;
 else if(k==="color")p.material.color.set(v);
 else if(k==="x")p.position.x=v;
 else if(k==="y")p.position.y=v;
 else if(k==="z")p.position.z=v;
 else if(k==="rx")p.rotation.x=v;
 else if(k==="ry")p.rotation.y=v;
 else if(k==="rz")p.rotation.z=v;
 else if(k==="size"){p.scale.set(v,v,v);}
 else if(k==="anchored")u.anchored=v;
 else if(k==="cancollide")u.cancollide=v;
 stRenderExplorer();
}

function stSaveScript(){
 const p=ST.selected;
 if(!p)return;
 p.userData.script=document.getElementById("scriptBox").value;
 log("log","Script disimpan di "+p.userData.name);
}

// ---------- LOOP ----------
function stLoop(){
 requestAnimationFrame(stLoop);
 if(!ST.renderer)return;

 // rotasi part ber-script spin (sederhana)
 if(ST.playing){
  stPlayLoop();
 }else{
  // kamera orbit pelan
  // (diam aja, hanya render)
 }

 ST.renderer.render(ST.scene,ST.camera);
}

// ============ STUB buat potongan 2 ============
function stNew(){log("warn","Fungsi Baru belum lengkap (potongan 2)");}
function stSave(){log("warn","Simpan belum lengkap (potongan 3)");}
function stLoad(){log("warn","Muat belum lengkap (potongan 3)");}
function stExport(){log("warn","Export belum lengkap (potongan 3)");}
function stImportPrompt(){log("warn","Import belum lengkap (potongan 3)");}
function stTogglePlay(){log("warn","Play belum lengkap (potongan 3)");}
function stSetTool(t){
 ST.tool=t;
 document.querySelectorAll(".tool").forEach(b=>b.classList.toggle("on",b.dataset.tool===t));
 log("info","Tool: "+t);
}
function stCopy(){log("warn","Copy belum lengkap (potongan 2)");}
function stPaste(){log("warn","Paste belum lengkap (potongan 2)");}
function stDup(){log("warn","Dup belum lengkap (potongan 2)");}
function stDelete(){log("warn","Delete belum lengkap (potongan 2)");}
function stGroup(){log("warn","Group belum lengkap (potongan 2)");}
function stWeld(){log("warn","Weld belum lengkap (potongan 2)");}
function stAddFolder(){log("warn","Folder belum lengkap (potongan 2)");}
function stBindPlayControls(){}
function stPlayLoop(){}

// Mulai!
window.addEventListener("load",stInit);
// ============ POTONGAN 2: COPY/PASTE/DUP/DEL/GROUP/WELD/FOLDER + TOOLS ============

function stCopy(){
 if(!ST.selected)return log("warn","Pilih part dulu");
 ST.clipboard=ST.selected;
 log("log","Copy: "+ST.selected.userData.name);
}
function stPaste(){
 if(!ST.clipboard)return log("warn","Clipboard kosong");
 stInit();
 const src=ST.clipboard;
 const clone=src.clone();
 clone.material=src.material.clone();
 clone.userData={...src.userData,id:"p"+Date.now()+"_"+(++partCounter),name:src.userData.name+" Copy"};
 clone.position.x+=2;
 ST.scene.add(clone);
 ST.parts.push(clone);
 stSelect(clone);
 stRenderExplorer();
 log("log","Paste: "+clone.userData.name);
}
function stDup(){
 if(!ST.selected)return log("warn","Pilih part dulu");
 ST.clipboard=ST.selected;
 stPaste();
}
function stDelete(){
 if(!ST.selected)return log("warn","Pilih part dulu");
 const p=ST.selected;
 if(p.userData.id==="base"||p.userData.id==="spawn")return log("warn","Baseplate/Spawn gak bisa dihapus");
 ST.scene.remove(p);
 ST.parts=ST.parts.filter(x=>x!==p);
 ST.selected=null;
 stRenderExplorer();
 stRenderProps();
 log("log","Hapus part");
}

let groupCounter=0;
function stGroup(){
 if(!ST.selected)return log("warn","Pilih part dulu");
 // group = folder virtual (tag group di userData)
 const gid="G"+Date.now();
 const targets=ST.parts.filter(p=>p===ST.selected);
 targets.forEach(p=>p.userData.group=gid);
 log("log","Group dibuat: "+gid+" (part ditandai)");
 stRenderExplorer();
}
function stAddFolder(){
 stInit();
 partCounter++;
 const id="f"+Date.now()+"_"+partCounter;
 const f={id,name:"Folder "+partCounter,isFolder:true,children:[]};
 ST.parts.push({userData:{id,name:f.name,type:"folder",isFolder:true},_virtual:true});
 stRenderExplorer();
 log("log","Folder ditambah: "+f.name);
}
function stWeld(){
 if(!ST.selected)return log("warn","Pilih part dulu");
 ST.selected.userData.welded=true;
 log("log",ST.selected.userData.name+" di-weld");
}

// ---------- TOOLS: MOVE / SCALE / ROTATE (pakai tombol ↑↓←→ + [+][-]) ----------
let stKeyDir={x:0,z:0,y:0};
document.addEventListener("keydown",e=>{
 if(!ST.selected||ST.playing)return;
 const k=e.key.toLowerCase();
 if(k==="arrowup"||k==="w")stNudge(0,0,-0.5);
 if(k==="arrowdown"||k==="s")stNudge(0,0,0.5);
 if(k==="arrowleft"||k==="a")stNudge(-0.5,0,0);
 if(k==="arrowright"||k==="d")stNudge(0.5,0,0);
 if(k==="q")stNudge(0,0.5,0);
 if(k==="e")stNudge(0,-0.5,0);
 if(k==="r"&&ST.tool==="rotate")stRotate(0.1);
 if(k==="f"&&ST.tool==="rotate")stRotate(-0.1);
 if(k==="+"||k==="=")stScaleBy(0.1);
 if(k==="-")stScaleBy(-0.1);
});
function stNudge(dx,dy,dz){
 const p=ST.selected;if(!p)return;
 p.position.x+=dx;p.position.y+=dy;p.position.z+=dz;
 stRenderProps();
}
function stRotate(d){
 const p=ST.selected;if(!p)return;
 p.rotation.y+=d;
 stRenderProps();
}
function stScaleBy(d){
 const p=ST.selected;if(!p)return;
 const s=Math.max(.2,p.scale.x+d);
 p.scale.set(s,s,s);
 stRenderProps();
}

// ---------- ANTI LAYAR HITAM: paksa resize + render awal ----------
function stForceRender(){
 if(!ST.renderer)return;
 stResize();
 ST.renderer.render(ST.scene,ST.camera);
}
// panggil tiap 1 detik sekali buat jaga-jaga canvas 0 ukuran
setInterval(stForceRender,1000);
window.addEventListener("orientationchange",()=>setTimeout(stForceRender,300));

// ---------- BIND KONTROL PLAY (joystick + lompat) ----------
function stBindPlayControls(){
 const joy=document.getElementById("joy");
 const knob=document.getElementById("knob");
 if(!joy||!knob)return;
 let active=false;
 function move(e){
  const r=joy.getBoundingClientRect(),max=40;
  let dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2);
  const m=Math.hypot(dx,dy);
  if(m>max){dx*=max/m;dy*=max/m}
  ST.joy.x=dx/max;ST.joy.y=dy/max;
  knob.style.left=(32+dx)+"px";knob.style.top=(32+dy)+"px";
 }
 joy.addEventListener("pointerdown",e=>{active=true;ST.joyActive=true;joy.setPointerCapture(e.pointerId);move(e);});
 joy.addEventListener("pointermove",e=>{if(active)move(e);});
 joy.addEventListener("pointerup",()=>{active=false;ST.joyActive=false;ST.joy.x=0;ST.joy.y=0;knob.style.left="32px";knob.style.top="32px";});
 joy.addEventListener("pointercancel",()=>{active=false;ST.joyActive=false;ST.joy.x=0;ST.joy.y=0;knob.style.left="32px";knob.style.top="32px";});
 const bj=document.getElementById("bJump");
 if(bj){
  bj.addEventListener("pointerdown",()=>ST.btnJump=true);
  bj.addEventListener("pointerup",()=>ST.btnJump=false);
  bj.addEventListener("pointerleave",()=>ST.btnJump=false);
 }
}

// ---------- PLAY LOOP (karakter jalan + script part) ----------
function stPlayLoop(){
 if(!ST.player)return;
 const dt=0.016;
 let mx=0,mz=0;
 if(ST.joyActive){mx=ST.joy.x;mz=ST.joy.y;}
 // gyro kamera
 if(ST.gyroEnabled){
  ST.playerYaw=ST.gyroYaw;
  ST.playerPitch=0.35+ST.gyroPitch*0.3;
 }
 const sa=Math.sin(ST.playerYaw),ca=Math.cos(ST.playerYaw);
 const wx=mx*ca+mz*sa;
 const wz=-mx*sa+mz*ca;
 const spd=6*dt;
 if(Math.hypot(mx,mz)>0.1){
  ST.player.position.x+=wx*spd;
  ST.player.position.z+=wz*spd;
  ST.player.rotation.y=Math.atan2(wx,wz);
 }
 // lompat
 if(ST.btnJump&&ST.player.position.y<=0.01){
  ST.player.userData.vy=0.25;
 }
 ST.player.userData.vy=(ST.player.userData.vy||0)-0.018;
 ST.player.position.y+=ST.player.userData.vy;
 if(ST.player.position.y<0){ST.player.position.y=0;ST.player.userData.vy=0;}

 // kamera ngikutin player
 const dist=9;
 const camX=ST.player.position.x+sa*dist*Math.cos(ST.playerPitch);
 const camZ=ST.player.position.z+ca*dist*Math.cos(ST.playerPitch);
 const camY=ST.player.position.y+3+Math.sin(ST.playerPitch)*dist;
 ST.camera.position.lerp(new THREE.Vector3(camX,camY,camZ),0.15);
 ST.camera.lookAt(ST.player.position.x,ST.player.position.y+2,ST.player.position.z);

 // PART SPIN (script sederhana)
 ST.parts.forEach(p=>{
  if(p.userData&&p.userData.spin&&p.mesh!==undefined)p.rotation.y+=p.userData.spin*dt;
  else if(p.userData&&p.userData.spin)p.rotation.y+=p.userData.spin*dt;
 });
}

// ---------- MINI PLAYER CHARACTER (ayam/kotak) ----------
function stCreatePlayerChar(){
 if(ST.player)return;
 const g=new THREE.Group();
 const body=new THREE.Mesh(new THREE.BoxGeometry(1.2,1.4,1.2),new THREE.MeshLambertMaterial({color:0xffffff}));
 body.position.y=1.4;
 const head=new THREE.Mesh(new THREE.BoxGeometry(.9,.9,.9),new THREE.MeshLambertMaterial({color:0xffcc99}));
 head.position.y=2.6;
 const legL=new THREE.Mesh(new THREE.BoxGeometry(.3,.8,.3),new THREE.MeshLambertMaterial({color:0x333333}));
 legL.position.set(-.3,.4,0);
 const legR=legL.clone();legR.position.x=.3;
 g.add(body,head,legL,legR);
 g.position.set(0,0,0);
 ST.scene.add(g);
 ST.player=g;
 ST.playerYaw=0;ST.playerPitch=0.35;
}

// ---------- TOGGLE PLAY ----------
function stTogglePlay(){
 stInit();
 ST.playing=!ST.playing;
 const btn=document.getElementById("btnPlay");
 const ui=document.getElementById("playUI");
 if(ST.playing){
  btn.textContent="⏹ Stop";btn.classList.add("playing");
  ui.classList.remove("hide");
  stCreatePlayerChar();
  log("info","▶ Mode Play: kontrol karakter");
 }else{
  btn.textContent="▶ Play";btn.classList.remove("playing");
  ui.classList.add("hide");
  if(ST.player){ST.scene.remove(ST.player);ST.player=null;}
  log("info","⏹ Stop Play");
 }
}

// ---------- SIMPAN / MUAT / EXPORT / IMPORT (localStorage dulu) ----------
function stSerialize(){
 return ST.parts.filter(p=>!p.userData.isFolder).map(p=>({
  id:p.userData.id,
  name:p.userData.name,
  type:p.userData.type,
  color:"#"+p.material.color.getHexString(),
  x:p.position.x,y:p.position.y,z:p.position.z,
  rx:p.rotation.x,ry:p.rotation.y,rz:p.rotation.z,
  s:p.scale.x,
  anchored:p.userData.anchored,
  cancollide:p.userData.cancollide,
  script:p.userData.script||"",
  spin:p.userData.spin||0
 }));
}
function stDeserialize(arr){
 ST.parts.filter(p=>p.userData.id!=="base"&&p.userData.id!=="spawn").forEach(p=>ST.scene.remove(p));
 ST.parts=ST.parts.filter(p=>p.userData.id==="base"||p.userData.id==="spawn");
 ST.selected=null;
 (arr||[]).forEach(d=>{
  const geo=d.type==="sphere"?new THREE.SphereGeometry(1.2,16,16):
   d.type==="cylinder"?new THREE.CylinderGeometry(1,1,2,16):
   d.type==="cone"?new THREE.ConeGeometry(1.2,2.4,16):
   new THREE.BoxGeometry(2,2,2);
  const m=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({color:new THREE.Color(d.color||"#3a86ff")}));
  m.position.set(d.x||0,d.y||1,d.z||0);
  m.rotation.set(d.rx||0,d.ry||0,d.rz||0);
  if(d.s)m.scale.set(d.s,d.s,d.s);
  m.userData={id:d.id,name:d.name,type:d.type,anchored:d.anchored!==false,cancollide:d.cancollide!==false,script:d.script||"",spin:d.spin||0};
  ST.scene.add(m);ST.parts.push(m);
 });
 stRenderExplorer();stRenderProps();
}
function stSave(){
 const data=JSON.stringify(stSerialize());
 localStorage.setItem("buildery_map",data);
 log("log","Map disimpan ke localStorage");
}
function stLoad(){
 const raw=localStorage.getItem("buildery_map");
 if(!raw)return log("warn","Belum ada map tersimpan");
 try{stDeserialize(JSON.parse(raw));log("log","Map dimuat");}
 catch(e){log("err","Gagal muat: "+e.message);}
}
function stExport(){
 const data=JSON.stringify(stSerialize());
 const blob=new Blob([data],{type:"application/json"});
 const a=document.createElement("a");
 a.href=URL.createObjectURL(blob);
 a.download="buildery_map.json";
 a.click();
 log("log","Export map ke file");
}
function stImportPrompt(){
 const inp=document.createElement("input");
 inp.type="file";inp.accept=".json";
 inp.onchange=()=>{
  const f=inp.files[0];if(!f)return;
  const r=new FileReader();
  r.onload=()=>{
   try{stDeserialize(JSON.parse(r.result));log("log","Import berhasil");}
   catch(e){log("err","Import gagal: "+e.message);}
  };
  r.readAsText(f);
 };
 inp.click();
}
function stNew(){
 if(!confirm("Hapus semua part? (Baseplate tetap)"))return;
 stDeserialize([]);
 log("log","Map baru");
}

// Mulai!
window.addEventListener("load",stInit);
// ============ POTONGAN 4: TOOLBOX, PARTIKEL, COMMAND, TEMPLATE ============

// ---------- TOOLBOX: presets part & efek ----------
const ST_TOOLBOX=[
 {id:"tb_fire",name:"Api",type:"box",color:"#ff5500",size:1.2,effect:"fire"},
 {id:"tb_smoke",name:"Asap",type:"sphere",color:"#888888",size:1.4,effect:"smoke"},
 {id:"tb_glow",name:"Kilau",type:"sphere",color:"#00d4ff",size:.8,effect:"glow"},
 {id:"tb_lava",name:"Lava",type:"cylinder",color:"#ff2200",size:1.5,effect:"glow"},
 {id:"tb_ice",name:"Es",type:"box",color:"#8ff3ff",size:1.3,effect:"glow"},
 {id:"tb_wood",name:"Kayu",type:"box",color:"#8b5a2b",size:1.5,effect:"none"},
 {id:"tb_metal",name:"Besi",type:"box",color:"#9aa0a6",size:1.2,effect:"none"},
 {id:"tb_tree",name:"Pohon",type:"cone",color:"#2e7d32",size:2.2,effect:"none"}
];

function stOpenToolbox(){
 const box=document.createElement("div");
 box.id="toolboxModal";
 box.style.cssText="position:fixed;inset:0;z-index:200;background:rgba(0,0,0,.7);display:flex;align-items:center;justify-content:center;padding:14px";
 box.innerHTML=`<div style="background:#252b33;border:1px solid #3a4250;border-radius:12px;padding:12px;width:100%;max-width:420px;max-height:80vh;overflow-y:auto">
  <div class="phead" style="margin:-12px -12px 8px -12px">🧰 Toolbox</div>
  <div id="tbList" style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px"></div>
  <button class="tbtn" style="width:100%;margin-top:10px" onclick="this.closest('#toolboxModal').remove()">Tutup</button>
 </div>`;
 document.body.appendChild(box);
 const list=box.querySelector("#tbList");
 list.innerHTML=ST_TOOLBOX.map(t=>`
  <button class="tbtn" style="display:flex;flex-direction:column;align-items:center;gap:2px;padding:8px;border-radius:8px" onclick="stAddFromToolbox('${t.id}')">
   <span style="width:28px;height:28px;border-radius:6px;background:${t.color};display:inline-block"></span>
   <span style="font-size:10px">${t.name}</span>
  </button>`).join("");
}

function stAddFromToolbox(id){
 const t=ST_TOOLBOX.find(x=>x.id===id);
 if(!t)return;
 stInit();
 partCounter++;
 const geo=t.type==="sphere"?new THREE.SphereGeometry(t.size,16,16):
  t.type==="cylinder"?new THREE.CylinderGeometry(t.size*.8,t.size*.8,t.size*1.5,16):
  t.type==="cone"?new THREE.ConeGeometry(t.size,t.size*2,16):
  new THREE.BoxGeometry(t.size,t.size,t.size);
 const col=new THREE.Color(t.color);
 const m=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({color:col}));
 m.position.set((Math.random()-.5)*6,t.size*.5,(Math.random()-.5)*6);
 m.userData={id:"p"+Date.now()+"_"+partCounter,name:t.name,type:t.type,anchored:true,cancollide:true,script:"",spin:t.effect==="glow"?1.5:0};
 ST.scene.add(m);ST.parts.push(m);
 // partikel
 if(t.effect==="fire"||t.effect==="smoke"||t.effect==="glow")stAttachParticle(m,t.effect);
 stSelect(m);stRenderExplorer();
 log("log","Toolbox: "+t.name);
}

// ---------- PARTIKELEMODER (api/asap/kilau) ----------
function stAttachParticle(mesh,type){
 const group=new THREE.Group();
 mesh.add(group);
 const color=type==="fire"?0xff5500:type==="smoke"?0x888888:0x00d4ff;
 for(let i=0;i<12;i++){
  const p=new THREE.Mesh(new THREE.SphereGeometry(.12,6,6),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.8}));
  p.position.set((Math.random()-.5)*1.2,Math.random()*1.5,(Math.random()-.5)*1.2);
  p.userData={vy:type==="smoke"?.02:type==="fire"?.04:.01,life:Math.random()};
  group.add(p);
 }
 mesh.userData.particle={type,group};
}

// update partikel tiap frame
function stUpdateParticles(dt){
 ST.parts.forEach(m=>{
  const pt=m.userData&&m.userData.particle;
  if(!pt)return;
  pt.group.children.forEach(p=>{
   p.userData.life-=dt;
   p.position.y+=p.userData.vy;
   p.scale.setScalar(Math.max(.1,p.userData.life));
   if(p.userData.life<=0){
    p.userData.life=1;
    p.position.set((Math.random()-.5)*1.2,0,(Math.random()-.5)*1.2);
   }
  });
 });
}
// panggil tiap frame di loop
const _stOldLoop=stLoop;
stLoop=function(){
 requestAnimationFrame(stLoop);
 if(!ST.renderer)return;
 stUpdateParticles(0.016);
 if(ST.playing)stPlayLoop();
 ST.renderer.render(ST.scene,ST.camera);
};

// ---------- COMMAND CONSOLE ----------
function stOpenCommand(){
 const cmd=prompt("Command: (contoh: /add box, /color #ff0000, /clear, /save, /load, /spawn)");
 if(!cmd)return;
 stRunCommand(cmd.trim());
}
function stRunCommand(c){
 const parts=c.split(" ");
 const cmd=parts[0].toLowerCase();
 if(cmd==="/add"){
  const type=parts[1]||"box";
  stAddPart(type);
 }else if(cmd==="/color"&&ST.selected){
  stSet("color",parts[1]||"#ff0000");
 }else if(cmd==="/clear"){
  ST.parts.filter(p=>p.userData.id!=="base"&&p.userData.id!=="spawn").forEach(p=>ST.scene.remove(p));
  ST.parts=ST.parts.filter(p=>p.userData.id==="base"||p.userData.id==="spawn");
  ST.selected=null;stRenderExplorer();stRenderProps();
  log("log","Clear semua part");
 }else if(cmd==="/save"){stSave();}
 else if(cmd==="/load"){stLoad();}
 else if(cmd==="/spawn"&&ST.selected){
  ST.player&&ST.scene.remove(ST.player);
  ST.player=null;
  log("log","Spawn di posisi part");
 }else{
  log("warn","Command tidak dikenal: "+cmd);
 }
}

// ---------- TEMPLATE MAP ----------
const ST_TEMPLATES={
 empty:[],
 city:[
  {type:"box",name:"Gedung",color:"#9aa0a6",x:-10,y:8,z:-10,s:4},
  {type:"box",name:"Gedung",color:"#b0bec5",x:10,y:12,z:-10,s:5},
  {type:"box",name:"Gedung",color:"#cfd8dc",x:-10,y:10,z:10,s:4.5},
  {type:"box",name:"Jalan",color:"#333333",x:0,y:.1,z:0,s:6}
 ],
 park:[
  {type:"cylinder",name:"Pohon",color:"#2e7d32",x:-8,y:3,z:-8,s:2},
  {type:"cylinder",name:"Pohon",color:"#2e7d32",x:8,y:3,z:8,s:2},
  {type:"sphere",name:"Batu",color:"#888",x:0,y:1,z:0,s:1.5}
 ],
 arena:[
  {type:"box",name:"Lantai",color:"#555",x:0,y:-.1,z:0,s:8},
  {type:"box",name:"Dinding",color:"#333",x:-12,y:3,z:0,s:3},
  {type:"box",name:"Dinding",color:"#333",x:12,y:3,z:0,s:3},
  {type:"box",name:"Dinding",color:"#333",x:0,y:3,z:-12,s:3},
  {type:"box",name:"Dinding",color:"#333",x:0,y:3,z:12,s:3}
 ]
};
function stLoadTemplate(name){
 const tpl=ST_TEMPLATES[name];
 if(!tpl)return;
 stDeserialize(tpl);
 log("log","Template dimuat: "+name);
}

// ---------- TOMBOL TOOLBOX / COMMAND / TEMPLATE DI TOOLBAR ----------
function stInjectExtra(){
 const tools=document.getElementById("tools");
 if(!tools||document.getElementById("stBtnTb"))return;
 const b1=document.createElement("button");
 b1.id="stBtnTb";b1.className="tool";b1.innerHTML="🧰<br>Toolbox";
 b1.onclick=stOpenToolbox;
 const b2=document.createElement("button");
 b2.id="stBtnCmd";b2.className="tool";b2.innerHTML=">_<br>Command";
 b2.onclick=stOpenCommand;
 const b3=document.createElement("button");
 b3.id="stBtnTpl";b3.className="tool";b3.innerHTML="🧩<br>Template";
 b3.onclick=()=>{
  const n=prompt("Template: city / park / arena / empty");
  if(n)stLoadTemplate(n);
 };
 tools.appendChild(b1);tools.appendChild(b2);tools.appendChild(b3);
}
window.addEventListener("load",()=>setTimeout(stInjectExtra,500));

// ---------- PENYEMPURNA: pastiin canvas gak 0 setelah Play ----------
document.addEventListener("click",()=>setTimeout(stResize,200));

// ---------- LOG ----------
log("info","Potongan 4 siap: Toolbox, Partikel, Command, Template.");

// Mulai!
window.addEventListener("load",stInit);
