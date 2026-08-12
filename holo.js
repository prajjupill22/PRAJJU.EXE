/* PRAJJU.EXE // HOLOFORGE FINAL SINGLE-FILE FIX
   Replace the existing holo.js with this file.
   Camera starts independently; the botanical renderer never depends on MediaPipe.
*/
(() => {
  "use strict";

  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];

  const ANIMS = [
    "DORMANT","BREEZE","BLOOM BURST","ORBIT","HEARTBEAT",
    "PETAL WAVE","TREMOR","HELIX","MAGNETIC","GRAVITY WELL",
    "POLLEN SPIRAL","SLOW MOTION","PULSE RING","FIREFLY","DREAM DRIFT",
    "WIND TUNNEL","SHIMMER","UNFURL","AURORA","SUPERNOVA"
  ];

  const state = {
    camera:false, stream:null, tracking:false, hands:0,
    animation:0, flower:47, previousX:null, lastSwipe:0
  };

  const put = (id, value) => { const e=$(id); if(e) e.textContent=String(value); };

  function cssFix(){
    if($("#prajju-final-holo-css")) return;
    const style=document.createElement("style");
    style.id="prajju-final-holo-css";
    style.textContent=`
      /* Final HOLOFORGE visual safety layer */
      #holoStage{position:relative!important;overflow:hidden!important;background:#060b18!important}
      #holoCanvas{display:block!important;position:absolute!important;inset:0!important;width:100%!important;height:100%!important;z-index:2!important}
      #holoCamera{display:none!important}
      #holoStage .holo-grid{z-index:3!important;pointer-events:none!important}
      #holoStage .holo-corner,#holoStage .holo-specimen,#holoStage .holo-tip{z-index:5!important;pointer-events:none!important}
      .holo-panel{position:relative;z-index:6}
      /* Start menu: bluish, but only menu typography is changed */
      .start-menu{background:#cfeeff!important;color:#16245c!important}
      .start-menu>b,.start-menu>small{background:#2856c7!important;color:#d9f54a!important}
      .start-menu button{background:#e6f6ff!important;color:#16245c!important}
      .start-menu button:hover{background:#d9f54a!important;color:#111!important}
      .start-menu em{color:#40507a!important}
    `;
    document.head.appendChild(style);
  }

  function animation(index){
    state.animation=(index+ANIMS.length)%ANIMS.length;
    const name=ANIMS[state.animation];
    put("#holoAnim",name); put("#holoMode",name);
    put("#holoCount",`${String(state.animation+1).padStart(2,"0")} / 20`);
    $$(".holo-animations button").forEach((b,i)=>b.classList.toggle("active",i===state.animation));
  }

  function randomSpecimen(){
    state.flower=100+Math.floor(Math.random()*900);
    put("#holoNo",String(state.flower).padStart(3,"0"));
    animation(Math.floor(Math.random()*ANIMS.length));
  }

  function makeAnimationButtons(){
    const box=$("#holoAnimations");
    if(!box)return;
    box.innerHTML="";
    ANIMS.forEach((name,i)=>{
      const b=document.createElement("button");
      b.type="button";
      b.textContent=`${String(i+1).padStart(2,"0")} // ${name}`;
      b.addEventListener("click",()=>animation(i));
      box.appendChild(b);
    });
    animation(0);
  }

  /* A self-contained canvas flower. This runs before camera/tracking and never stops. */
  function startFlowerRenderer(){
    const canvas=$("#holoCanvas"), stage=$("#holoStage");
    if(!canvas||!stage)return;

    const ctx=canvas.getContext("2d");
    if(!ctx)return;

    const particles=Array.from({length:180},(_,i)=>({
      a:Math.random()*Math.PI*2,
      r:Math.random(),
      z:.2+Math.random()*.8,
      phase:Math.random()*Math.PI*2,
      speed:.4+Math.random()*1.2,
      kind:i%3
    }));

    const TAU=Math.PI*2;

    function resize(){
      const rect=stage.getBoundingClientRect();
      const d=Math.min(window.devicePixelRatio||1,2);
      canvas.width=Math.max(1,Math.floor(rect.width*d));
      canvas.height=Math.max(1,Math.floor(rect.height*d));
      canvas.style.width=rect.width+"px";
      canvas.style.height=rect.height+"px";
      ctx.setTransform(d,0,0,d,0,0);
    }

    function petal(cx,cy,length,width,angle,alpha,hue){
      ctx.save();
      ctx.translate(cx,cy);
      ctx.rotate(angle);
      ctx.globalAlpha=alpha;
      const g=ctx.createRadialGradient(0,-length*.35,1,0,-length*.55,width*1.7);
      g.addColorStop(0,"rgba(255,255,255,.98)");
      g.addColorStop(.16,hue==="pink"?"rgba(255,170,218,.96)":"rgba(160,255,232,.96)");
      g.addColorStop(.52,hue==="pink"?"rgba(167,99,255,.75)":"rgba(61,194,255,.72)");
      g.addColorStop(1,"rgba(30,70,180,0)");
      ctx.fillStyle=g;
      ctx.beginPath();
      ctx.moveTo(0,0);
      ctx.bezierCurveTo(width,-length*.18,width,-length*.78,0,-length);
      ctx.bezierCurveTo(-width,-length*.78,-width,-length*.18,0,0);
      ctx.fill();
      ctx.restore();
    }

    function draw(time){
      const w=canvas.clientWidth,h=canvas.clientHeight;
      if(!w||!h){requestAnimationFrame(draw);return;}

      ctx.clearRect(0,0,w,h);

      const cx=w*.52,cy=h*.50;
      const mode=state.animation;
      const t=time*.001;

      const bg=ctx.createRadialGradient(cx,cy,0,cx,cy,Math.max(w,h)*.7);
      bg.addColorStop(0,"rgba(43,71,126,.75)");
      bg.addColorStop(.42,"rgba(12,20,45,.94)");
      bg.addColorStop(1,"rgba(2,4,10,1)");
      ctx.fillStyle=bg;
      ctx.fillRect(0,0,w,h);

      // holographic floor
      const floor=ctx.createRadialGradient(cx,h*.78,0,cx,h*.78,w*.55);
      floor.addColorStop(0,"rgba(101,244,226,.20)");
      floor.addColorStop(1,"rgba(0,0,0,0)");
      ctx.fillStyle=floor;
      ctx.fillRect(0,0,w,h);

      ctx.save();
      ctx.globalAlpha=.13;
      ctx.strokeStyle="#73eee3";
      ctx.lineWidth=1;
      for(let i=0;i<4;i++){
        ctx.beginPath();
        ctx.ellipse(cx,cy,90+i*46,30+i*16,t*(i%2?-.05:.05),0,TAU);
        ctx.stroke();
      }
      ctx.restore();

      // drifting particles
      particles.forEach((p,i)=>{
        const angle=p.a+t*.15*p.speed*(mode%3===0?-1:1);
        const radius=70+p.r*Math.min(w,h)*.42;
        const x=cx+Math.cos(angle)*radius;
        const y=cy+Math.sin(angle)*radius*.58;
        const size=(1+p.z*2.4)*(1+.25*Math.sin(t*p.speed+p.phase));
        ctx.globalAlpha=.15+p.z*.55;
        ctx.fillStyle=p.kind===0?"#7de8e1":p.kind===1?"#ffd3ef":"#a99cff";
        ctx.beginPath();ctx.arc(x,y,size,0,TAU);ctx.fill();
      });
      ctx.globalAlpha=1;

      // stem
      ctx.save();
      ctx.strokeStyle="rgba(105,240,216,.72)";
      ctx.lineWidth=5;
      ctx.shadowBlur=20;
      ctx.shadowColor="#55e8d5";
      ctx.beginPath();
      ctx.moveTo(cx,h*.83);
      ctx.quadraticCurveTo(cx-25,cy+100,cx,cy+20);
      ctx.stroke();
      ctx.restore();

      // flower
      const breathing=1+.045*Math.sin(t*2.0);
      const rotation=t*.10*(mode%2?-1:1);
      const petalCount=16;
      const hue=mode%3===0?"cyan":"pink";

      for(let i=0;i<petalCount;i++){
        const a=i*TAU/petalCount+rotation;
        const wave=1+.10*Math.sin(t*1.7+i*.8+mode);
        const len=(82+15*Math.sin(i*1.31))*breathing*wave;
        const width=24+7*Math.sin(i*1.17+t);
        petal(cx+Math.cos(a)*7,cy+Math.sin(a)*7,len,width,a+Math.PI/2,.68,hue);
      }

      // center
      const core=ctx.createRadialGradient(cx,cy,1,cx,cy,48);
      core.addColorStop(0,"rgba(255,255,255,1)");
      core.addColorStop(.18,"rgba(255,230,146,.98)");
      core.addColorStop(.43,"rgba(255,102,194,.86)");
      core.addColorStop(1,"rgba(80,90,255,0)");
      ctx.fillStyle=core;
      ctx.beginPath();ctx.arc(cx,cy,48,0,TAU);ctx.fill();

      // pollen
      for(let i=0;i<36;i++){
        const a=t*.55+i*TAU/36;
        const radius=28+(i*17%100);
        const x=cx+Math.cos(a)*radius;
        const y=cy+Math.sin(a)*radius*.68;
        ctx.globalAlpha=.35+.35*Math.sin(t+i);
        ctx.fillStyle=i%2?"#fff0a6":"#8ff7e9";
        ctx.beginPath();ctx.arc(x,y,1.3+(i%3)*.5,0,TAU);ctx.fill();
      }
      ctx.globalAlpha=1;

      // crosshair / scan line
      ctx.strokeStyle="rgba(125,232,225,.30)";
      ctx.lineWidth=1;
      ctx.beginPath();
      ctx.moveTo(cx-10,cy);ctx.lineTo(cx+10,cy);
      ctx.moveTo(cx,cy-10);ctx.lineTo(cx,cy+10);
      ctx.stroke();

      requestAnimationFrame(draw);
    }

    resize();
    window.addEventListener("resize",resize);
    requestAnimationFrame(draw);
  }

  async function enableCamera(){
    const button=$("#holoCameraBtn"),video=$("#holoCamera");

    if(!navigator.mediaDevices?.getUserMedia){
      put("#holoTrack","UNAVAILABLE");
      put("#holoTip","CAMERA API UNAVAILABLE // USE HTTPS");
      return;
    }

    if(button){button.disabled=true;button.textContent="REQUESTING…";}
    put("#holoTrack","REQUESTING");
    put("#holoTip","REQUESTING CAMERA PERMISSION…");

    try{
      if(state.stream)state.stream.getTracks().forEach(t=>t.stop());

      // Nothing else runs here before getUserMedia.
      const stream=await navigator.mediaDevices.getUserMedia({
        video:{facingMode:"user",width:{ideal:1280},height:{ideal:720}},
        audio:false
      });

      state.stream=stream;
      state.camera=true;

      if(video){
        video.srcObject=stream;
        video.muted=true;
        video.autoplay=true;
        video.playsInline=true;
        await video.play().catch(()=>{});
      }

      if(button){button.disabled=false;button.textContent="CAMERA ACTIVE";}
      put("#holoTrack","CAMERA LIVE");
      put("#holoTip","CAMERA LIVE // LOADING HAND TRACKING…");

      loadHandTracking(video);
    }catch(error){
      console.error("[PRAJJU.EXE] camera:",error);
      state.camera=false;
      if(button){button.disabled=false;button.textContent="ENABLE CAMERA";}
      put("#holoTrack",error.name==="NotAllowedError"?"BLOCKED":"ERROR");
      put("#holoTip",
        error.name==="NotAllowedError"
          ?"CAMERA BLOCKED // ALLOW CAMERA IN BROWSER"
          :error.name==="NotFoundError"
          ?"NO CAMERA FOUND"
          :error.name==="NotReadableError"
          ?"CAMERA BUSY // CLOSE OTHER CAMERA APPS"
          :"CAMERA ERROR // "+(error.message||"unknown error")
      );
    }
  }

  async function loadHandTracking(video){
    try{
      put("#holoTrack","LOADING TRACKER");

      const mod=await import("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22/+esm");
      const HandLandmarker=mod.HandLandmarker;
      const FilesetResolver=mod.FilesetResolver;

      if(!HandLandmarker||!FilesetResolver)throw new Error("MediaPipe HandLandmarker module unavailable");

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
      put("#holoTrack","TRACKING");
      put("#holoTip","HAND TRACKING READY // SHOW YOUR HAND");

      let lastVideoTime=-1;
      const loop=()=>{
        if(!state.camera)return;

        if(video&&video.readyState>=2&&video.currentTime!==lastVideoTime){
          lastVideoTime=video.currentTime;
          try{
            const result=landmarker.detectForVideo(video,performance.now());
            processHands(result.landmarks||[]);
          }catch(e){
            console.warn("[PRAJJU.EXE] tracking frame:",e);
          }
        }
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    }catch(error){
      console.error("[PRAJJU.EXE] hand tracking:",error);
      state.tracking=false;

      // Camera is deliberately NOT shut down.
      put("#holoTrack","CAMERA LIVE");
      put("#holoTip","CAMERA LIVE // TRACKING UNAVAILABLE");
    }
  }

  function processHands(hands){
    state.hands=hands.length;
    put("#holoHands",hands.length);
    if(!hands.length)return;

    const h=hands[0];
    const up=(tip,pip)=>h[tip].y<h[pip].y;
    const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);

    const pinch=distance(h[4],h[8])<.075;
    const open=up(8,6)&&up(12,10)&&up(16,14)&&up(20,18);
    const fist=!up(8,6)&&!up(12,10)&&!up(16,14)&&!up(20,18);
    const index=up(8,6)&&!up(12,10)&&!up(16,14)&&!up(20,18);

    const x=h[8].x;
    if(state.previousX!==null){
      const dx=x-state.previousX;
      if(Math.abs(dx)>.12&&performance.now()-state.lastSwipe>900){
        animation(state.animation+(dx>0?1:-1));
        state.lastSwipe=performance.now();
      }
    }
    state.previousX=x;

    if(pinch)put("#holoTip","PINCH // SPECIMEN LINKED");
    else if(open){put("#holoTip","OPEN PALM // SPECIMEN AWAKENED");animation(2);}
    else if(fist){put("#holoTip","FIST // COLLAPSE");animation(0);}
    else if(index)put("#holoTip","INDEX // ORBIT VECTOR");
    else put("#holoTip","TRACKING // MOVE TO INTERACT");
  }

  function navigation(){
    // Existing site navigation is already implemented by script.js.
    // This only adds keyboard-friendly focus behavior for desktop icons.
    $$("[data-open]").forEach(button=>{
      button.addEventListener("keydown",e=>{
        if(e.key==="Enter"||e.key===" "){e.preventDefault();button.click();}
      });
    });
  }

  function init(){
    cssFix();
    makeAnimationButtons();
    startFlowerRenderer();
    navigation();

    $("#holoCameraBtn")?.addEventListener("click",enableCamera);
    $("#holoRandom")?.addEventListener("click",randomSpecimen);

    $("#holoQualityBtn")?.addEventListener("click",e=>{
      e.currentTarget.textContent =
        e.currentTarget.textContent.includes("CINEMATIC")
        ? "QUALITY: PERFORMANCE"
        : "QUALITY: CINEMATIC";
    });

    put("#holoTrack","WAITING");
    put("#holoHands","0");
    put("#holoTip","INITIALIZE CAMERA OR MOVE YOUR CURSOR");
    put("#holoEnergy","65%");
  }

  if(document.readyState==="loading"){
    document.addEventListener("DOMContentLoaded",init,{once:true});
  }else{
    init();
  }

  window.PRAJJU_HOLO={enableCamera,animation,randomSpecimen,state};
})();
