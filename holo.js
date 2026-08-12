/* PRAJJU.EXE // HOLOFORGE CAMERA + GESTURE CONTROLLER
   Built against the actual PRAJJU.EXE DOM IDs.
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
    prevX: null,
    lastSwipe: 0,
    quality: "CINEMATIC"
  };

  const ANIMS = [
    "DORMANT","BREEZE","BLOOM BURST","ORBIT","HEARTBEAT",
    "PETAL WAVE","TREMOR","HELIX","MAGNETIC","GRAVITY WELL",
    "POLLEN SPIRAL","SLOW MOTION","PULSE RING","FIREFLY","DREAM DRIFT",
    "WIND TUNNEL","SHIMMER","UNFURL","AURORA","SUPERNOVA"
  ];

  function text(id, value) {
    const el = $(id);
    if (el) el.textContent = value;
  }

  function setAnimation(index) {
    state.animation = (index + ANIMS.length) % ANIMS.length;
    const name = ANIMS[state.animation];

    text("#holoAnim", name);
    text("#holoMode", name);
    text("#holoCount", `${String(state.animation + 1).padStart(2, "0")} / 20`);

    $$(".holo-animations button").forEach((b, i) =>
      b.classList.toggle("active", i === state.animation)
    );

    window.dispatchEvent(new CustomEvent("prajju:holo-animation", {
      detail: { index: state.animation, name }
    }));
  }

  function randomSpecimen() {
    state.specimen = Math.floor(Math.random() * 900) + 100;
    text("#holoNo", String(state.specimen).padStart(3, "0"));
    setAnimation(Math.floor(Math.random() * ANIMS.length));
    window.dispatchEvent(new CustomEvent("prajju:holo-random", {
      detail: { specimen: state.specimen }
    }));
  }

  function buildAnimationMatrix() {
    const box = $("#holoAnimations");
    if (!box) return;

    box.innerHTML = "";
    ANIMS.forEach((name, i) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = `${String(i + 1).padStart(2, "0")} // ${name}`;
      button.addEventListener("click", () => setAnimation(i));
      box.appendChild(button);
    });

    setAnimation(0);
  }

  async function enableCamera() {
    const button = $("#holoCameraBtn");
    const video = $("#holoCamera");

    if (!navigator.mediaDevices?.getUserMedia) {
      text("#holoTrack", "UNAVAILABLE");
      text("#holoTip", "CAMERA API UNAVAILABLE // USE HTTPS");
      return;
    }

    button?.setAttribute("disabled", "true");
    text("#holoTrack", "REQUESTING");
    text("#holoTip", "REQUESTING CAMERA PERMISSION…");

    try {
      if (state.stream) {
        state.stream.getTracks().forEach(track => track.stop());
      }

      // This is deliberately the first async operation.
      // Hand tracking and visual effects cannot block camera permission.
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 1280 },
          height: { ideal: 720 }
        },
        audio: false
      });

      state.stream = stream;

      if (video) {
        video.srcObject = stream;
        video.muted = true;
        video.autoplay = true;
        video.playsInline = true;

        try {
          await video.play();
        } catch (_) {
          // Autoplay can be blocked; the stream itself is still valid.
        }
      }

      state.camera = true;
      text("#holoTrack", "CAMERA LIVE");
      text("#holoTip", "CAMERA LIVE // LOADING HAND TRACKING…");

      if (button) {
        button.textContent = "CAMERA ACTIVE";
        button.removeAttribute("disabled");
      }

      // Tracking is optional. Camera stays active even if this CDN/model fails.
      loadHandTracking(video);
    } catch (error) {
      console.error("[HOLOFORGE] Camera error:", error);
      state.camera = false;

      if (button) {
        button.textContent = "ENABLE CAMERA";
        button.removeAttribute("disabled");
      }

      let message = "CAMERA ERROR";
      if (error?.name === "NotAllowedError") {
        message = "CAMERA BLOCKED // ALLOW CAMERA IN BROWSER";
      } else if (error?.name === "NotFoundError") {
        message = "NO CAMERA FOUND";
      } else if (error?.name === "NotReadableError") {
        message = "CAMERA BUSY // CLOSE OTHER CAMERA APPS";
      } else if (error?.message) {
        message = `CAMERA ERROR // ${error.message}`;
      }

      text("#holoTrack", "ERROR");
      text("#holoTip", message);
    }
  }

  async function loadHandTracking(video) {
    try {
      if (!video) throw new Error("HOLO camera element missing");

      const { HandLandmarker, FilesetResolver } =
        await import("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22/+esm");

      const vision = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22/wasm"
      );

      const landmarker = await HandLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath:
            "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
          delegate: "GPU"
        },
        runningMode: "VIDEO",
        numHands: 2,
        minHandDetectionConfidence: 0.55,
        minHandPresenceConfidence: 0.50,
        minTrackingConfidence: 0.55
      });

      state.tracking = true;
      text("#holoTrack", "TRACKING");
      text("#holoTip", "HAND TRACKING READY // SHOW YOUR HAND");

      let lastVideoTime = -1;

      const loop = () => {
        if (!state.camera) return;

        if (video.readyState >= 2 && video.currentTime !== lastVideoTime) {
          lastVideoTime = video.currentTime;

          try {
            const result = landmarker.detectForVideo(video, performance.now());
            processHands(result.landmarks || []);
          } catch (error) {
            console.warn("[HOLOFORGE] tracking frame:", error);
          }
        }

        requestAnimationFrame(loop);
      };

      requestAnimationFrame(loop);
    } catch (error) {
      console.error("[HOLOFORGE] Hand tracking failed:", error);
      state.tracking = false;

      // IMPORTANT: the camera remains working.
      text("#holoTrack", "CAMERA LIVE");
      text("#holoTip", "CAMERA LIVE // HAND TRACKING UNAVAILABLE");
    }
  }

  function processHands(hands) {
    state.hands = hands.length;
    text("#holoHands", String(state.hands));

    if (!hands.length) {
      text("#holoTip", "SHOW YOUR HAND // OPEN PALM TO AWAKEN");
      return;
    }

    const hand = hands[0];

    const distance = (a, b) =>
      Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

    const up = (tip, pip) => hand[tip].y < hand[pip].y;

    const pinch = distance(hand[4], hand[8]) < 0.075;
    const openPalm =
      up(8, 6) && up(12, 10) && up(16, 14) && up(20, 18);
    const fist =
      !up(8, 6) && !up(12, 10) && !up(16, 14) && !up(20, 18);
    const indexOnly =
      up(8, 6) && !up(12, 10) && !up(16, 14) && !up(20, 18);

    const x = hand[8].x;

    if (state.prevX !== null) {
      const dx = x - state.prevX;

      if (Math.abs(dx) > 0.12 && performance.now() - state.lastSwipe > 900) {
        setAnimation(state.animation + (dx > 0 ? 1 : -1));
        state.lastSwipe = performance.now();
      }
    }

    state.prevX = x;

    if (pinch) {
      text("#holoTip", "PINCH // SPECIMEN LINKED");
    } else if (openPalm) {
      text("#holoTip", "OPEN PALM // SPECIMEN AWAKENED");
      setAnimation(2);
    } else if (fist) {
      text("#holoTip", "FIST // COLLAPSE");
      setAnimation(0);
    } else if (indexOnly) {
      text("#holoTip", "INDEX // ORBIT VECTOR");
    } else {
      text("#holoTip", "TRACKING // MOVE TO INTERACT");
    }

    window.dispatchEvent(new CustomEvent("prajju:holo-hands", {
      detail: {
        hands,
        pinch,
        openPalm,
        fist,
        indexOnly,
        point: hand[8]
      }
    }));
  }

  function setupControls() {
    $("#holoCameraBtn")?.addEventListener("click", enableCamera);
    $("#holoRandom")?.addEventListener("click", randomSpecimen);

    $("#holoQualityBtn")?.addEventListener("click", () => {
      const order = ["CINEMATIC", "PERFORMANCE", "ULTRA"];
      const next = order[(order.indexOf(state.quality) + 1) % order.length];
      state.quality = next;

      const button = $("#holoQualityBtn");
      if (button) button.textContent = `QUALITY: ${next}`;
      text("#holoQuality", next);
    });

    // Cursor fallback / subtle interaction with the flower renderer.
    $("#holoStage")?.addEventListener("pointermove", event => {
      const stage = $("#holoStage");
      const rect = stage.getBoundingClientRect();

      window.dispatchEvent(new CustomEvent("prajju:holo-pointer", {
        detail: {
          x: ((event.clientX - rect.left) / rect.width - 0.5) * 2,
          y: -((event.clientY - rect.top) / rect.height - 0.5) * 2
        }
      }));
    });
  }

  function addTinyEasterEgg() {
    if ($("#spideyWeb")) return;

    const web = document.createElement("div");
    web.id = "spideyWeb";
    web.innerHTML =
      '<span class="web-line"></span><span class="spidey">•ᴗ•</span>';
    document.body.appendChild(web);

    // Very occasional, deliberately tiny decoration.
    setInterval(() => {
      if (Math.random() > 0.15) return;
      web.classList.add("show");
      setTimeout(() => web.classList.remove("show"), 1800);
    }, 12000);
  }

  function init() {
    buildAnimationMatrix();
    setupControls();
    addTinyEasterEgg();

    text("#holoTrack", "WAITING");
    text("#holoHands", "0");
    text("#holoTip", "INITIALIZE CAMERA OR MOVE YOUR CURSOR");

    console.info("[PRAJJU.EXE] HOLOFORGE initialized against live DOM.");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }

  window.PRAJJU_HOLO = {
    enableCamera,
    setAnimation,
    randomSpecimen,
    state
  };
})();
