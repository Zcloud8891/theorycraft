(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var box = document.getElementById("black-box");
  var emitLayer = document.getElementById("emit-layer");
  var canvas = document.getElementById("spectrum");
  var audio = document.getElementById("theme-audio");
  var playBtn = document.getElementById("theme-play");
  var muteBtn = document.getElementById("theme-mute");
  var video = document.getElementById("story-video");
  var soundBtn = document.getElementById("story-sound");
  var ctx = canvas ? canvas.getContext("2d") : null;

  var audioCtx = null;
  var analyser = null;
  var freq = null;
  var raf = 0;
  var level = 0;
  var spin = 0;
  var emitRaf = 0;
  var emitIndex = 0;
  var emitLive = [];
  var emitLast = 0;
  var emitNext = 0;
  var emitSpread = 120;
  var emitNarrow = false;
  var chips = [
    { kind: "icon", text: "TH" },
    { kind: "handset", text: "" },
    { kind: "receipt", text: "Paid" },
    { kind: "live", text: "LIVE" },
    { kind: "sprite", text: "" },
    { kind: "icon", text: "TK" },
    { kind: "icon", text: "SC" }
  ];

  function clearChips() {
    emitLive = [];
    if (!emitLayer) return;
    emitLayer.textContent = "";
  }

  function easeOutExpo(t) {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    return 1 - Math.pow(2, -10 * t);
  }

  function easeInOut(t) {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function spawnChip(now) {
    if (!emitLayer || reduce || !box || !box.classList.contains("is-live")) return;
    if (emitLive.length >= 4) return;
    var spec = chips[emitIndex % chips.length];
    emitIndex += 1;
    var chip = document.createElement("span");
    chip.className = "emit-chip " + spec.kind;
    chip.textContent = spec.text;
    var side = emitIndex % 2 === 0 ? 1 : -1;
    var lane = emitIndex % 3;
    var narrow = emitNarrow;
    chip.style.top = narrow ? "48%" : "52%";
    emitLayer.appendChild(chip);
    emitLive.push({
      el: chip,
      born: now,
      dur: 5200 + lane * 240,
      side: side,
      spread: (narrow ? 54 : 108) + lane * (narrow ? 14 : 22),
      startY: narrow ? 16 : 28,
      peakY: narrow ? -34 : -86,
      fall: narrow ? 8 : 16
    });
  }

  function paintChip(item, now) {
    var t = (now - item.born) / item.dur;
    if (t >= 1) {
      if (item.el.parentNode) item.el.parentNode.removeChild(item.el);
      return false;
    }
    var rise = easeOutExpo(Math.min(1, t / 0.2));
    var drift = easeInOut(Math.max(0, (t - 0.16) / 0.84));
    var x = item.side * (8 * rise + item.spread * drift);
    var y = item.startY + (item.peakY - item.startY) * rise + item.fall * drift;
    var scale = 0.22 + 0.78 * rise - drift * 0.2;
    var opacity = t < 0.14 ? easeOutExpo(t / 0.14) : t > 0.74 ? 1 - easeInOut((t - 0.74) / 0.26) : 0.94;
    item.el.style.opacity = opacity.toFixed(3);
    item.el.style.transform = "translate3d(calc(-50% + " + x.toFixed(2) + "px), calc(-50% + " + y.toFixed(2) + "px), 0) scale(" + scale.toFixed(3) + ")";
    return true;
  }

  function emitFrame(now) {
    if (!emitLast) emitLast = now;
    if (now >= emitNext) {
      spawnChip(now);
      emitNext = now + 1180;
    }
    var kept = [];
    for (var i = 0; i < emitLive.length; i += 1) {
      if (paintChip(emitLive[i], now)) kept.push(emitLive[i]);
    }
    emitLive = kept;
    if (box && box.classList.contains("is-live") && !reduce) {
      emitRaf = window.requestAnimationFrame(emitFrame);
    } else {
      emitRaf = 0;
    }
  }

  function startEmit() {
    if (reduce || emitRaf) return;
    if (emitLayer) {
      var layerW = emitLayer.clientWidth || 320;
      emitSpread = Math.max(72, Math.min(150, layerW * 0.28));
      emitNarrow = layerW < 420;
    }
    emitLast = 0;
    emitNext = 0;
    emitRaf = window.requestAnimationFrame(emitFrame);
  }

  function stopEmit() {
    if (emitRaf) window.cancelAnimationFrame(emitRaf);
    emitRaf = 0;
    clearChips();
  }

  if (video) {
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    video.loop = true;
    if (reduce) {
      video.removeAttribute("autoplay");
      video.pause();
    } else {
      var playVideo = video.play();
      if (playVideo && playVideo.catch) playVideo.catch(function () {});
    }
  }

  function syncSoundButton() {
    if (!soundBtn || !video) return;
    var on = !video.muted;
    soundBtn.textContent = on ? "Sound on" : "Tap for sound";
    soundBtn.setAttribute("aria-pressed", on ? "true" : "false");
    soundBtn.setAttribute("aria-label", on ? "Mute launch film" : "Play launch film with sound");
  }

  if (soundBtn && video && !reduce) {
    soundBtn.addEventListener("click", function () {
      video.muted = !video.muted;
      if (!video.muted && audio && !audio.paused) audio.pause();
      var playPromise = video.play();
      if (playPromise && playPromise.catch) playPromise.catch(function () {});
      syncSoundButton();
    });
    syncSoundButton();
  }

  function setLevel(next) {
    level = next;
    if (box) box.style.setProperty("--level", next.toFixed(3));
  }

  function drawBars(values) {
    if (!ctx || !canvas) return;
    var w = canvas.width;
    var h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    var bars = 18;
    var gap = 3;
    var bw = (w - gap * (bars - 1)) / bars;
    for (var i = 0; i < bars; i += 1) {
      var sample = values ? values[i + 1] / 255 : 0.08;
      var bh = Math.max(3, sample * h);
      var x = i * (bw + gap);
      ctx.fillStyle = i % 2 ? "rgba(45, 212, 191, 0.95)" : "rgba(139, 124, 255, 0.95)";
      ctx.fillRect(x, h - bh, bw, bh);
    }
  }

  function settle() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    setLevel(0);
    if (box) box.classList.remove("is-live");
    stopEmit();
    drawBars(null);
  }

  function tick() {
    if (!analyser || !audio || audio.paused) {
      settle();
      return;
    }
    analyser.getByteFrequencyData(freq);
    var sum = 0;
    var n = Math.min(16, freq.length);
    for (var i = 0; i < n; i += 1) sum += freq[i];
    var next = Math.min(1, sum / (n * 170));
    setLevel(reduce ? level * 0.85 + next * 0.08 : level * 0.62 + next * 0.38);
    if (!reduce) {
      spin = (spin + 1.6 + level * 2.4) % 360;
      if (box) box.style.setProperty("--spin", spin + "deg");
    }
    if (canvas && canvas.offsetWidth) drawBars(freq);
    raf = requestAnimationFrame(tick);
  }

  function ensureGraph() {
    if (audioCtx || !audio) return;
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    audioCtx = new Ctx();
    var source = audioCtx.createMediaElementSource(audio);
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 64;
    analyser.smoothingTimeConstant = 0.78;
    source.connect(analyser);
    analyser.connect(audioCtx.destination);
    freq = new Uint8Array(analyser.frequencyBinCount);
  }

  function syncButtons() {
    if (!audio || !playBtn || !muteBtn) return;
    var playing = !audio.paused && !audio.ended;
    playBtn.textContent = playing ? "Pause" : "Play";
    playBtn.setAttribute("aria-pressed", playing ? "true" : "false");
    playBtn.setAttribute("aria-label", playing ? "Pause theme" : "Play theme");
    muteBtn.textContent = audio.muted ? "Unmute" : "Mute";
    muteBtn.setAttribute("aria-pressed", audio.muted ? "true" : "false");
    muteBtn.setAttribute("aria-label", audio.muted ? "Unmute theme" : "Mute theme");
  }

  drawBars(null);

  if (audio && playBtn && muteBtn) {
    audio.autoplay = false;
    playBtn.addEventListener("click", function () {
      ensureGraph();
      if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
      if (audio.paused) {
        if (video && !video.muted) {
          video.muted = true;
          syncSoundButton();
        }
        var playPromise = audio.play();
        if (playPromise && playPromise.catch) playPromise.catch(syncButtons);
      } else {
        audio.pause();
      }
    });
    muteBtn.addEventListener("click", function () {
      audio.muted = !audio.muted;
      syncButtons();
    });
    audio.addEventListener("play", function () {
      syncButtons();
      if (box) box.classList.add("is-live");
      startEmit();
      if (!raf) raf = requestAnimationFrame(tick);
    });
    audio.addEventListener("pause", function () {
      syncButtons();
      settle();
    });
    audio.addEventListener("ended", function () {
      syncButtons();
      settle();
    });
    syncButtons();
  }

  function compactBellaLauncher() {
    var widget = document.querySelector("elevenlabs-convai");
    if (!widget || !widget.shadowRoot) return false;
    if (!widget.shadowRoot.getElementById("bella-compact")) {
      var style = document.createElement("style");
      style.id = "bella-compact";
      style.textContent = "@media (max-width: 767px){.launcher button[aria-label='Start a call'] span{display:none!important}.launcher button[aria-label='Start a call']{width:2.25rem!important;min-width:2.25rem!important;padding-left:0!important;padding-right:0!important}}";
      widget.shadowRoot.appendChild(style);
    }
    var open = !!widget.shadowRoot.querySelector(".launcher");
    document.body.classList.toggle("bella-open", open);
    return true;
  }

  function bindBella() {
    var widget = document.querySelector("elevenlabs-convai");
    if (!widget || !widget.shadowRoot || widget.getAttribute("data-bella-bound")) return false;
    widget.setAttribute("data-bella-bound", "1");
    compactBellaLauncher();
    new MutationObserver(compactBellaLauncher).observe(widget.shadowRoot, { childList: true, subtree: true });
    return true;
  }

  var bellaTries = 0;
  var bellaTimer = window.setInterval(function () {
    bellaTries += 1;
    if (bindBella() || bellaTries > 80) window.clearInterval(bellaTimer);
  }, 125);
})();
