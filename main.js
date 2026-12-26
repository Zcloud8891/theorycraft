(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var reveals = document.querySelectorAll(".reveal");

  if (!reduce && "IntersectionObserver" in window) {
    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.16, rootMargin: "0px 0px -8% 0px" }
    );
    reveals.forEach(function (el) {
      observer.observe(el);
    });
  } else {
    reveals.forEach(function (el) {
      el.classList.add("is-in");
    });
  }

  var visual = document.getElementById("hero-visual");
  var canvas = document.getElementById("field");
  var audio = document.getElementById("theme-audio");
  var playBtn = document.getElementById("theme-play");
  var muteBtn = document.getElementById("theme-mute");

  var particles = [];
  var canvasRunning = false;
  var canvasRaf = 0;
  var width = 0;
  var height = 0;
  var ctx = canvas ? canvas.getContext("2d", { alpha: true }) : null;
  var level = 0;

  var audioCtx = null;
  var analyser = null;
  var freq = null;
  var pulseRaf = 0;

  function setLevel(next) {
    level = next;
    if (visual) visual.style.setProperty("--level", next.toFixed(3));
  }

  function resize() {
    if (!canvas || !ctx) return;
    var rect = canvas.getBoundingClientRect();
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    width = Math.max(1, Math.floor(rect.width));
    height = Math.max(1, Math.floor(rect.height));
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function seed() {
    var count = width < 500 ? 28 : 46;
    particles = [];
    for (var i = 0; i < count; i += 1) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 1.3 + 0.3,
        vx: (Math.random() - 0.5) * 0.18,
        vy: (Math.random() - 0.5) * 0.18,
        a: Math.random() * 0.45 + 0.15,
        ice: Math.random() > 0.45,
      });
    }
  }

  function drawCanvas() {
    if (!canvasRunning || !ctx) return;
    ctx.clearRect(0, 0, width, height);
    var boost = 1 + level * 1.4;
    for (var i = 0; i < particles.length; i += 1) {
      var p = particles[i];
      p.x += p.vx * boost;
      p.y += p.vy * boost;
      if (p.x < 0) p.x = width;
      if (p.x > width) p.x = 0;
      if (p.y < 0) p.y = height;
      if (p.y > height) p.y = 0;
      ctx.beginPath();
      ctx.fillStyle = p.ice
        ? "rgba(154, 216, 245," + Math.min(0.9, p.a * boost) + ")"
        : "rgba(139, 124, 255," + Math.min(0.9, p.a * boost) + ")";
      ctx.arc(p.x, p.y, p.r + level * 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
    canvasRaf = window.requestAnimationFrame(drawCanvas);
  }

  function startCanvas() {
    if (!ctx || reduce || canvasRunning) return;
    canvasRunning = true;
    canvasRaf = window.requestAnimationFrame(drawCanvas);
  }

  function stopCanvas() {
    canvasRunning = false;
    if (canvasRaf) window.cancelAnimationFrame(canvasRaf);
  }

  if (ctx && !reduce) {
    resize();
    seed();
    if ("IntersectionObserver" in window) {
      var vis = new IntersectionObserver(
        function (entries) {
          if (entries[0] && entries[0].isIntersecting && !document.hidden) startCanvas();
          else stopCanvas();
        },
        { threshold: 0.05 }
      );
      vis.observe(canvas);
    } else {
      startCanvas();
    }
    window.addEventListener("resize", function () {
      resize();
      seed();
    });
  }

  function ensureGraph() {
    if (audioCtx || !audio) return;
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    audioCtx = new Ctx();
    var source = audioCtx.createMediaElementSource(audio);
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 128;
    analyser.smoothingTimeConstant = 0.72;
    source.connect(analyser);
    analyser.connect(audioCtx.destination);
    freq = new Uint8Array(analyser.frequencyBinCount);
  }

  function pulse() {
    if (!analyser || !audio || audio.paused) {
      setLevel(0);
      if (visual) visual.classList.remove("is-live");
      pulseRaf = 0;
      return;
    }
    analyser.getByteFrequencyData(freq);
    var sum = 0;
    var n = Math.min(12, freq.length);
    for (var i = 0; i < n; i += 1) sum += freq[i];
    var next = Math.min(1, sum / (n * 180));
    setLevel(level * 0.65 + next * 0.35);
    pulseRaf = window.requestAnimationFrame(pulse);
  }

  function startPulse() {
    if (visual) visual.classList.add("is-live");
    if (!pulseRaf) pulseRaf = window.requestAnimationFrame(pulse);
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

  if (audio && playBtn && muteBtn) {
    audio.autoplay = false;
    playBtn.addEventListener("click", function () {
      ensureGraph();
      if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
      if (audio.paused) {
        var playPromise = audio.play();
        if (playPromise && playPromise.catch) {
          playPromise.catch(function () {
            syncButtons();
          });
        }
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
      startPulse();
    });
    audio.addEventListener("pause", function () {
      syncButtons();
      setLevel(0);
      if (visual) visual.classList.remove("is-live");
    });
    audio.addEventListener("ended", function () {
      syncButtons();
      setLevel(0);
      if (visual) visual.classList.remove("is-live");
    });
    syncButtons();
  }

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) stopCanvas();
    else if (!reduce) startCanvas();
  });
})();
