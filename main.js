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
  var emitTimer = 0;
  var emitClear = 0;
  var emitIndex = 0;
  var chips = [
    { kind: "icon", text: "TH" },
    { kind: "phone", text: "" },
    { kind: "receipt", text: "Paid" },
    { kind: "live", text: "LIVE" },
    { kind: "sprite", text: "" },
    { kind: "icon", text: "TK" },
    { kind: "icon", text: "SC" }
  ];

  function clearChips() {
    if (!emitLayer) return;
    emitLayer.textContent = "";
  }

  function spawnChip() {
    if (!emitLayer || reduce || !box || !box.classList.contains("is-live")) return;
    var spec = chips[emitIndex % chips.length];
    emitIndex += 1;
    var chip = document.createElement("span");
    chip.className = "emit-chip " + spec.kind;
    chip.textContent = spec.text;
    var side = emitIndex % 2 === 0 ? 1 : -1;
    var spread = 132 + (emitIndex % 4) * 18;
    chip.style.setProperty("--x1", side * 8 + "px");
    chip.style.setProperty("--y1", "-126px");
    chip.style.setProperty("--x2", side * spread + "px");
    chip.style.setProperty("--y2", (-54 - (emitIndex % 3) * 10) + "px");
    chip.style.setProperty("--x3", side * (spread + 36) + "px");
    chip.style.setProperty("--y3", (8 + (emitIndex % 3) * 12) + "px");
    chip.style.setProperty("--x4", side * (spread - 18) + "px");
    chip.style.setProperty("--y4", (64 + (emitIndex % 2) * 12) + "px");
    chip.style.setProperty("--x5", side * (spread - 72) + "px");
    chip.style.setProperty("--y5", (28 + (emitIndex % 3) * 10) + "px");
    chip.style.setProperty("--dur", (5.6 + (emitIndex % 3) * 0.35) + "s");
    emitLayer.appendChild(chip);
    window.setTimeout(function () {
      if (chip.parentNode) chip.parentNode.removeChild(chip);
    }, 5800);
  }

  function startEmit() {
    if (reduce || emitTimer) return;
    if (emitClear) {
      window.clearTimeout(emitClear);
      emitClear = 0;
      clearChips();
    }
    spawnChip();
    emitTimer = window.setInterval(spawnChip, 680);
  }

  function stopEmit() {
    if (emitTimer) window.clearInterval(emitTimer);
    emitTimer = 0;
    if (!emitLayer) return;
    var nodes = emitLayer.querySelectorAll(".emit-chip");
    for (var i = 0; i < nodes.length; i += 1) nodes[i].style.opacity = "0";
    emitClear = window.setTimeout(function () {
      emitClear = 0;
      clearChips();
    }, 420);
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
    drawBars(freq);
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
