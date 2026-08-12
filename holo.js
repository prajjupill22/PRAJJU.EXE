/* PRAJJU.EXE // HOLOFORGE ROBUST CONTROLLER
   Camera -> diagnostics -> MediaPipe -> Three.js are intentionally isolated.
*/
(() => {
  "use strict";

  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];

  const state = {
    camera: false,
    tracking: false,
    stream: null,
    hands: 0,
    animation: 0,
    specimen: 47,
    lastSwipe: 0,
    prevX: null,
    initialized: false
  };

  const ANIMS = [
    "DORMANT","BREEZE","BLOOM BURST","ORBIT","HEARTBEAT",
    "PETAL WAVE","TREMOR","HELIX","MAGNETIC","GRAVITY WELL",
    "POLLEN SPIRAL","SLOW MOTION","PULSE RING","FIREFLY","DREAM DRIFT",
    "WIND TUNNEL","SHIMMER","UNFURL","AURORA","SUPERNOVA"
  ];

  function setText(sel, value) { const el=$(sel); if(el) el.textContent=value; }

  function diagnostic(message, type="info") {
    setText("#holoDiagnostic", message);
    const el=$("#holoDiagnostic");
    if(el) el.dataset.type=type;
  }

  function status(id, ok, text) {
    const el=$(id);
    if(!el) return;
    el.textContent = (ok ? "✓ " : "✕ ") + text;
    el.dataset.ok = ok ? "1" : "0";
  }

  function setAnimation(i) {
    state.animation = (i + ANIMS.length) % ANIMS.length;
    setText("#animationName", ANIMS[state.animation]);
    setText("#behavior", ANIMS[state.animation]);
    setText("#animCount", String(state.animation + 1).padStart(2,"0") + " / 20");
    $$(".animation-list button").forEach((b,j)=>b.classList.toggle("active", j===state.animation));
    window.dispatchEvent(new CustomEvent("prajju:holo-animation",{detail:{index:state.animation,name:ANIMS[state.animation]}}));
  }

  function randomSpecimen() {
    state.specimen = Math.floor(Math.random()*900)+100;
    setText("#specimenNo", state.specimen);
    setAnimation(Math.floor(Math.random()*ANIMS.length));
    window.dispatchEvent(new CustomEvent("prajju:holo-random",{detail:{specimen:state.specimen}}));
  }

  function renderAnimationButtons() {
    const box=$("#animationList");
    if(!box) return;
    box.innerHTML="";
    ANIMS.forEach((name,i)=>{
      const b=document.createElement("button");
      b.type="button";
      b.textContent=String(i+1).padStart(2,"0")+" // "+name;
      b.addEventListener("click",()=>setAnimation(i));
      box.appendChild(b);
    });
    setAnimation(0);
  }

  async function enableCamera() {
    const btn=$("#cameraBtn");
    if(btn) btn.disabled=true;
    diagnostic("REQUESTING CAMERA PERMISSION…");
    status("#diagCamera",false,"REQUESTING");
    try {
      if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error("This browser/context does not expose camera access. Use HTTPS or localhost.");
      }
      if(state.stream) state.stream.getTracks().forEach(t=>t.stop());
      const stream=await navigator.mediaDevices.getUserMedia({
        video:{facingMode:"user",width:{ideal:1280},height:{ideal:720}},
        audio:false
      });
      state.stream=stream;
      const video=$("#camera");
      if(video) {
        video.srcObject=stream;
        video.muted=true;
        video.setAttribute("playsinline","");
        await video.play();
      }
      state.camera=true;
      status("#diagCamera",true,"READY");
      setText("#trackLabel","CAMERA");
      if(btn) { btn.textContent="CAMERA ACTIVE"; btn.disabled=false; }
      diagnostic("CAMERA READY // INITIALIZING HAND TRACKING…","ok");
      await loadHandTracking(video);
    } catch(err) {
      console.error("[HOLOFORGE camera]",err);
      state.camera=false;
      if(btn){btn.disabled=false;btn.textContent="ENABLE CAMERA";}
      status("#diagCamera",false,"BLOCKED");
      setText("#trackLabel","BLOCKED");
      diagnostic("CAMERA ERROR // "+(err?.message || "Permission denied"),"error");
    }
  }

  async function loadHandTracking(video) {
    try {
      const mod = await import("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22/+esm");
      const {HandLandmarker,FilesetResolver}=mod;
      const vision=await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22/wasm"
      );
      const landmarker=await HandLandmarker.createFromOptions(vision,{
        baseOptions:{
          modelAssetPath:"https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
          delegate:"GPU"
        },
        runningMode:"VIDEO",
        numHands:2,
        minHandDetectionConfidence:.55,
        minHandPresenceConfidence:.50,
        minTrackingConfidence:.55
      });
      state.tracking=true;
      status("#diagTracking",true,"READY");
      diagnostic("HAND TRACKING READY // SHOW YOUR HAND","ok");
      let lastTime=-1;
      const loop=()=>{
        if(!state.camera) return;
        if(video && video.readyState>=2 && video.currentTime!==lastTime){
          lastTime=video.currentTime;
          try { processHands(landmarker.detectForVideo(video,performance.now()).landmarks || []); }
          catch(e){ console.warn("[HOLOFORGE tracking]",e); }
        }
        requestAnimationFrame(loop);
      };
      loop();
    } catch(err) {
      console.error("[HOLOFORGE tracking]",err);
      status("#diagTracking",false,"FAILED");
      diagnostic("CAMERA WORKS // HAND TRACKING FAILED — MOUSE MODE STILL AVAILABLE","error");
    }
  }

  function processHands(hands) {
    state.hands=hands.length;
    setText("#handsLabel",hands.length);
    if(!hands.length) {
      setText("#gestureTip","SHOW YOUR HAND // OPEN PALM TO AWAKEN");
      return;
    }
    const l=hands[0];
    const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
    const up=(tip,pip)=>l[tip].y<l[pip].y;
    const pinch=d(l[4],l[8])<.075;
    const open=up(8,6)&&up(12,10)&&up(16,14)&&up(20,18);
    const fist=!up(8,6)&&!up(12,10)&&!up(16,14)&&!up(20,18);
    const indexOnly=up(8,6)&&!up(12,10)&&!up(16,14)&&!up(20,18);

    const x=l[8].x;
    if(state.prevX!==null) {
      const dx=x-state.prevX;
      if(Math.abs(dx)>.12 && performance.now()-state.lastSwipe>900) {
        setAnimation(state.animation+(dx>0?1:-1));
        state.lastSwipe=performance.now();
      }
    }
    state.prevX=x;

    if(pinch) setText("#gestureTip","PINCH // SPECIMEN LINKED");
    else if(open) { setText("#gestureTip","OPEN PALM // SPECIMEN AWAKENED"); setAnimation(2); }
    else if(fist) { setText("#gestureTip","FIST // COLLAPSE"); setAnimation(0); }
    else if(indexOnly) setText("#gestureTip","INDEX // ORBIT VECTOR");
    else setText("#gestureTip","TRACKING // MOVE TO INTERACT");

    window.dispatchEvent(new CustomEvent("prajju:holo-hands",{detail:{hands,index:l[8],pinch,open,fist,indexOnly}}));
  }

  function setupNav() {
    // App icons: actually navigate/scroll instead of being decorative.
    $$(".rail-btn,[data-window]").forEach(btn=>{
      if(btn.dataset.holoBound) return;
      btn.dataset.holoBound="1";
      btn.addEventListener("click",e=>{
        const target=btn.dataset.window;
        if(target==="holo"){
          const w=$("#holoWindow");
          if(w) w.style.display="";
          window.scrollTo({top:0,behavior:"smooth"});
        } else {
          const el=document.getElementById(target);
          if(el) el.scrollIntoView({behavior:"smooth",block:"center"});
        }
        $$(".rail-btn").forEach(x=>x.classList.remove("active"));
        if(btn.classList.contains("rail-btn")) btn.classList.add("active");
      });
    });
  }

  function addCuteSpiderDetail() {
    if($("#spideyWeb")) return;
    const web=document.createElement("div");
    web.id="spideyWeb";
    web.innerHTML='<span class="web-line"></span><span class="spidey">•ᴗ•</span>';
    document.body.appendChild(web);
    // Rare, tiny decorative appearance; never obstructs UI.
    setInterval(()=>{
      if(Math.random()>.18) return;
      web.classList.add("show");
      setTimeout(()=>web.classList.remove("show"),1800);
    },9000);
  }

  function init() {
    renderAnimationButtons();
    setupNav();
    addCuteSpiderDetail();

    $("#cameraBtn")?.addEventListener("click",enableCamera);
    $("#randomBtn")?.addEventListener("click",randomSpecimen);

    // Make lab window controls functional without depending on renderer.
    $("#labMin")?.addEventListener("click",()=>$("#holoWindow")?.classList.toggle("minimized"));
    $("#labMax")?.addEventListener("click",()=>$("#holoWindow")?.classList.toggle("maximized"));
    $("#labClose")?.addEventListener("click",()=>{
      const w=$("#holoWindow"); if(w) w.style.display="none";
      diagnostic("LAB CLOSED // USE ◈ LAB TO RETURN");
    });

    // Mouse fallback.
    const viewport=$("#viewport");
    viewport?.addEventListener("pointermove",e=>{
      const r=viewport.getBoundingClientRect();
      window.dispatchEvent(new CustomEvent("prajju:holo-pointer",{
        detail:{x:((e.clientX-r.left)/r.width-.5)*3,y:-((e.clientY-r.top)/r.height-.5)*2}
      }));
    });

    status("#diagCamera",false,"OFFLINE");
    status("#diagTracking",false,"WAITING");
    status("#diagWebgl",!!window.WebGLRenderingContext,"READY");
    diagnostic("SYSTEM READY // CAMERA OFFLINE");
    state.initialized=true;
  }

  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",init);
  else init();

  window.PRAJJU_HOLO={enableCamera,setAnimation,randomSpecimen,state};
})();