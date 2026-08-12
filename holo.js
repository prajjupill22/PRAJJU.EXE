import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";

const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const names=["Dormant","Breeze","Bloom Burst","Orbit","Heartbeat","Petal Wave","Tremor","Helix","Magnetic","Gravity Well","Pollen Spiral","Slow Motion","Pulse Ring","Firefly","Dream Drift","Wind Tunnel","Shimmer","Unfurl","Aurora","Supernova"];
let animation=0, quality=1, handState={hands:[],time:0,lastSwipe:0}, specimen=47;
names.forEach((n,i)=>{const b=document.createElement("button");b.textContent=String(i+1).padStart(2,"0")+" // "+n.toUpperCase();b.onclick=()=>setAnimation(i);$("#holoAnimations").appendChild(b)});
function setAnimation(i){animation=(i+20)%20;$$(".holo-animations button").forEach((b,j)=>b.classList.toggle("active",j===animation));$("#holoAnim").textContent=names[animation].toUpperCase();$("#holoMode").textContent=names[animation].toUpperCase();$("#holoCount").textContent=String(animation+1).padStart(2,"0")+" / 20"}setAnimation(0);

const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(42,1,.1,100);
camera.position.set(0,.35,7.4);
const renderer=new THREE.WebGLRenderer({canvas:$("#holoCanvas"),antialias:true,alpha:true,powerPreference:"high-performance"});
renderer.setPixelRatio(Math.min(devicePixelRatio,2)); renderer.outputColorSpace=THREE.SRGBColorSpace; renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.15;
const ambient=new THREE.HemisphereLight(0x91ffff,0x08091b,2.2);scene.add(ambient);
const key=new THREE.DirectionalLight(0xffffff,4);key.position.set(3,5,5);scene.add(key);
const rim=new THREE.PointLight(0x65ffff,18,12);rim.position.set(-3,1,3);scene.add(rim);
const mag=new THREE.PointLight(0xff68dc,10,10);mag.position.set(3,-1,2);scene.add(mag);

const root=new THREE.Group();scene.add(root);
const flower=new THREE.Group();root.add(flower);
const stemMat=new THREE.MeshPhysicalMaterial({color:0x286f42,roughness:.42,metalness:.05,clearcoat:.3});
const petalMat=new THREE.MeshPhysicalMaterial({color:0xd983bd,roughness:.28,metalness:.02,transmission:.16,thickness:.25,clearcoat:.7,emissive:0x210018,emissiveIntensity:.12});
const centerMat=new THREE.MeshPhysicalMaterial({color:0xffd24d,roughness:.45,clearcoat:.4,emissive:0x8b4a00,emissiveIntensity:.15});
const stem=new THREE.Mesh(new THREE.CylinderGeometry(.055,.09,3.2,20),stemMat);stem.position.y=-1.2;flower.add(stem);
const leafGeo=new THREE.SphereGeometry(1,24,12);const leafMat=new THREE.MeshPhysicalMaterial({color:0x3ca765,roughness:.5});
for(let s of [-1,1]){const leaf=new THREE.Mesh(leafGeo,leafMat);leaf.scale.set(.75,.18,.28);leaf.position.set(s*.42,-1.35,0);leaf.rotation.z=s*.5;flower.add(leaf)}
const head=new THREE.Group();head.position.y=.55;flower.add(head);
const petals=[];
function buildPetals(){
 petals.length=0;
 for(let i=0;i<18;i++){
   const a=i/18*Math.PI*2;
   const g=new THREE.SphereGeometry(1,34,18);
   const p=new THREE.Mesh(g,petalMat.clone());
   p.scale.set(.65,.18,.95);p.position.set(Math.cos(a)*.52,Math.sin(i*0.7)*.035,Math.sin(a)*.52);p.rotation.set(.25*Math.cos(a),a,-.2*Math.sin(a));head.add(p);petals.push(p);
 }
 const c=new THREE.Mesh(new THREE.SphereGeometry(.34,32,20),centerMat);c.position.y=.05;head.add(c);
 for(let i=0;i<60;i++){const q=new THREE.Mesh(new THREE.SphereGeometry(.015,7,5),centerMat);let a=Math.random()*Math.PI*2,r=.25+Math.random()*.2;q.position.set(Math.cos(a)*r,.08+Math.random()*.18,Math.sin(a)*r);head.add(q)}
}
buildPetals();

const pollen=new THREE.Group();scene.add(pollen);
const pollenMat=new THREE.MeshBasicMaterial({color:0xffe56d,transparent:true,opacity:.75});
for(let i=0;i<180;i++){const q=new THREE.Mesh(new THREE.SphereGeometry(.012+Math.random()*.018,6,5),pollenMat);q.userData={a:Math.random()*Math.PI*2,r:1.1+Math.random()*2.1,y:(Math.random()-.5)*2.8,s:Math.random()*.7+.2};pollen.add(q)}

const composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,camera));
const bloom=new UnrealBloomPass(new THREE.Vector2(1000,700),.55,.55,.78);composer.addPass(bloom);

let clock=0,last=performance.now(),target=new THREE.Vector3(),smooth=new THREE.Vector3(),baseScale=1;
function resize(){const r=$("#holoStage").getBoundingClientRect();camera.aspect=r.width/r.height;camera.updateProjectionMatrix();renderer.setSize(r.width,r.height,false);composer.setSize(r.width,r.height)}
window.addEventListener("resize",resize);resize();

function randomize(){specimen=Math.floor(Math.random()*900)+100;$("#holoNo").textContent=specimen;const colors=[0xd983bd,0xff799c,0xf5c95c,0x8ce1d6,0xb79cff,0xe9e2ff];petalMat.color.setHex(colors[Math.floor(Math.random()*colors.length)]);setAnimation(Math.floor(Math.random()*20));flower.rotation.y=Math.random()*6}
$("#holoRandom").onclick=randomize;
$("#holoQualityBtn").onclick=()=>{quality=(quality+1)%3;const arr=["PERFORMANCE","CINEMATIC","ULTRA"];$("#holoQualityBtn").textContent="QUALITY: "+arr[quality];$("#holoQuality").textContent=arr[quality];renderer.setPixelRatio(Math.min(devicePixelRatio,quality===0?1:quality===1?1.7:2));bloom.strength=quality===0?.25:quality===1?.55:.9};
const labMin=$("#holoWindow")?.querySelector("header [data-min]");
const labMax=$("#holoWindow")?.querySelector("header [data-max]");
const labClose=$("#holoWindow")?.querySelector("header [data-close]");
if(labMin) labMin.onclick=()=>$("#holoWindow").classList.toggle("min");
if(labMax) labMax.onclick=()=>$("#holoWindow").classList.toggle("max");
if(labClose) labClose.onclick=()=>{ $("#holoWindow").classList.add("min"); toast("LAB MINIMIZED // use the ◈ LAB rail button"); };
$("#labClose").onclick=()=>{$("#holoWindow").style.display="none";toast("LAB CLOSED // use the ◈ LAB rail button")};
$$(".rail-btn").forEach(b=>b.onclick=()=>{const id=b.dataset.window; if(id==="holo"){$("#holoWindow").style.display="block";window.scrollTo({top:0,behavior:"smooth"})}else document.getElementById(id)?.scrollIntoView({behavior:"smooth",block:"center"});$$(".rail-btn").forEach(x=>x.classList.remove("active"));b.classList.add("active")});
function toast(t){$("#footerMsg").textContent=t;setTimeout(()=>$("#footerMsg").textContent="make something weird.",1800)}

function installCameraVisual(){
 const v=$("#holoCamera");
 if(!v) return;
 Object.assign(v.style,{display:"block",position:"absolute",right:"14px",top:"58px",width:"170px",height:"128px",objectFit:"cover",transform:"scaleX(-1)",zIndex:"6",border:"2px solid #7de8e1",boxShadow:"4px 4px #111",background:"#050814"});
 v.setAttribute("aria-label","Live camera preview");
}

async function startCamera(){
 try{
  const v=$("#holoCamera");installCameraVisual();const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:"user",width:{ideal:1280},height:{ideal:720}},audio:false});v.srcObject=stream; v.muted=true; v.playsInline=true; v.autoplay=true; await v.play().catch(()=>{}); $("#holoCameraBtn").textContent="CAMERA ACTIVE";$("#holoTip").textContent="SHOW YOUR HAND // OPEN PALM TO AWAKEN";$("#holoTrack").textContent="READY"; 
  const {HandLandmarker,FilesetResolver}=await import("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22/+esm");
  const vision=await FilesetResolver.forVisionTasks("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22/wasm");
  const options={baseOptions:{modelAssetPath:"https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",delegate:"GPU"},runningMode:"VIDEO",numHands:2,minHandDetectionConfidence:.55,minHandPresenceConfidence:.5,minTrackingConfidence:.55};
  let landmarker;
  try { landmarker=await HandLandmarker.createFromOptions(vision,options); }
  catch(gpuError){
    console.warn("[HOLOFORGE] GPU delegate failed; retrying CPU",gpuError);
    options.baseOptions.delegate="CPU";
    landmarker=await HandLandmarker.createFromOptions(vision,options);
  }
  let lastVideo=-1;
  put("#holoTrack","TRACKING");
  function detect(){
    if(v.readyState>=2&&v.currentTime!==lastVideo){
      lastVideo=v.currentTime;
      try{
        const r=landmarker.detectForVideo(v,performance.now());
        processHands(r.landmarks||[]);
      }catch(frameError){
        console.warn("[HOLOFORGE] frame tracking error",frameError);
      }
    }
    requestAnimationFrame(detect);
  }
  requestAnimationFrame(detect);
 }catch(e){
  console.error("[HOLOFORGE] camera/tracking error",e);
  const name=e?.name||"ERROR";
  if(name==="NotAllowedError") $("#holoTip").textContent="CAMERA BLOCKED // ALLOW CAMERA ACCESS";
  else if(name==="NotFoundError") $("#holoTip").textContent="NO CAMERA FOUND";
  else if(name==="NotReadableError") $("#holoTip").textContent="CAMERA BUSY // CLOSE OTHER CAMERA APPS";
  else $("#holoTip").textContent="TRACKER ERROR // CAMERA REMAINS AVAILABLE";
  $("#holoTrack").textContent=name==="NotAllowedError"?"BLOCKED":"ERROR";
  $("#holoCameraBtn").textContent="ENABLE CAMERA";
  $("#holoCameraBtn").disabled=false;
}
}
$("#holoCameraBtn").onclick=startCamera;

function dist(a,b){return Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)}
function fingerUp(l,tip,pip){return l[tip].y<l[pip].y}
function processHands(hs){
 handState.hands=hs;$("#holoHands").textContent=hs.length;$("#holoTrack").textContent=hs.length?"LOCKED":"SEARCH";
 if(!hs.length)return;
 const l=hs[0];const palm=l[9], thumb=l[4], index=l[8], middle=l[12], ring=l[16], pinky=l[20];
 const pinch=dist(thumb,index)<.07;
 const open=fingerUp(l,8,6)&&fingerUp(l,12,10)&&fingerUp(l,16,14)&&fingerUp(l,20,18);
 const fist=!fingerUp(l,8,6)&&!fingerUp(l,12,10)&&!fingerUp(l,16,14)&&!fingerUp(l,20,18);
 const indexOnly=fingerUp(l,8,6)&&!fingerUp(l,12,10)&&!fingerUp(l,16,14)&&!fingerUp(l,20,18);
 target.set((index.x-.5)*4,-(index.y-.5)*2.8,Math.max(-.7,Math.min(.7,-index.z*2)));
 if(pinch){$("#holoTip").textContent="PINCH // SPECIMEN LINKED";handState.grab=true}
 else if(open){$("#holoTip").textContent="OPEN PALM // SPECIMEN AWAKENED";setAnimation(2)}
 else if(fist){$("#holoTip").textContent="FIST // COLLAPSE";setAnimation(0)}
 else if(indexOnly){$("#holoTip").textContent="INDEX // ORBIT VECTOR";setAnimation(3)}
 else $("#holoTip").textContent="TRACKING // MOVE TO INTERACT";
 if(pinch)baseScale=1.15;else baseScale=1;
 const dx=index.x-(handState.prevX||index.x); if(Math.abs(dx)>.11 && performance.now()-handState.lastSwipe>900){setAnimation(animation+(dx>0?1:-1));handState.lastSwipe=performance.now()}
 handState.prevX=index.x;
}

function animate(now){
 requestAnimationFrame(animate);const dt=Math.min(.04,(now-last)/1000);last=now;clock+=dt;
 smooth.lerp(target,.12);
 const t=clock, a=animation;
 flower.position.lerp(smooth,.09);
 let scale=baseScale, sway=0, rot=.002;
 if(a===0){scale=baseScale*(.92+.035*Math.sin(t*1.2))}
 if(a===1){sway=Math.sin(t*1.5)*.13;flower.rotation.z=sway}
 if(a===2){scale=baseScale*(1+.12*Math.sin(t*5)*Math.exp(-(((t%3)-1.5)**2)));}
 if(a===3){flower.rotation.y+=dt*.7}
 if(a===4){scale=baseScale*(1+.08*Math.sin(t*3.2))}
 if(a===5){petals.forEach((p,i)=>p.rotation.x=.25*Math.sin(t*2+i*.7))}
 if(a===6){flower.position.y+=Math.sin(t*18)*.025}
 if(a===7){flower.rotation.y+=dt*1.4;flower.rotation.z=Math.sin(t*2)*.15}
 if(a===8){flower.position.lerp(new THREE.Vector3(Math.sin(t)*1.2,Math.cos(t*.7)*.7,0),.025)}
 if(a===9){flower.position.y-=Math.sin(t)*.003}
 if(a===10){pollen.rotation.y+=dt*1.5;pollen.rotation.z=Math.sin(t)*.2}
 if(a===11){clock+=dt*.5}
 if(a===12){scale=baseScale*(1+.06*Math.sin(t*7));rim.intensity=18+10*Math.sin(t*7)}
 if(a===13){pollen.children.forEach((q,i)=>q.visible=i%3===Math.floor(t*5)%3)}
 if(a===14){flower.position.y+=Math.sin(t*.6)*.004;flower.rotation.z=Math.sin(t*.4)*.2}
 if(a===15){flower.position.x+=Math.sin(t*2.2)*.008;flower.rotation.y+=dt*2}
 if(a===16){petals.forEach((p,i)=>p.material.emissiveIntensity=.08+.08*Math.sin(t*4+i))}
 if(a===17){petals.forEach((p,i)=>{const s=.9+.12*Math.sin(t*1.8+i*.3);p.scale.set(.65*s,.18*s,.95*s)})}
 if(a===18){mag.intensity=8+8*Math.sin(t*1.3);rim.intensity=14+8*Math.cos(t*1.1)}
 if(a===19){scale=baseScale*(1+.18*Math.sin(t*8));pollen.rotation.y+=dt*4}
 flower.scale.lerp(new THREE.Vector3(scale,scale,scale),.08);
 pollen.children.forEach(q=>{const d=q.userData;q.position.x=Math.cos(d.a+t*d.s*.15)*d.r;q.position.z=Math.sin(d.a+t*d.s*.15)*d.r;q.position.y=d.y+Math.sin(t*d.s+d.a)*.25});
 $("#holoEnergy").style.width=Math.max(15,Math.min(100,48+Math.sin(t*2+a)*35))+"%";
 composer.render();
}
animate(performance.now());
document.addEventListener("mousemove",e=>{if(handState.hands.length)return;const r=$("#holoStage").getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)return;target.set(((e.clientX-r.left)/r.width-.5)*3,-((e.clientY-r.top)/r.height-.5)*2,0);});
