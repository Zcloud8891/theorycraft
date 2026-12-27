(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var box = document.getElementById("black-box");
  var stage = document.getElementById("stage");
  var starfield = document.getElementById("starfield");
  var commercial = document.getElementById("commercial");
  var kindEl = document.getElementById("commercial-kind");
  var nameEl = document.getElementById("commercial-name");
  var lineEl = document.getElementById("commercial-line");
  var uiEl = document.getElementById("commercial-ui");
  var rail = document.getElementById("name-rail");
  var canvas = document.getElementById("spectrum");
  var audio = document.getElementById("theme-audio");
  var playBtn = document.getElementById("theme-play");
  var muteBtn = document.getElementById("theme-mute");
  var video = document.getElementById("story-video");
  var soundBtn = document.getElementById("story-sound");
  var ctx = canvas ? canvas.getContext("2d") : null;

  var products = [
    {
      id: "texthired",
      name: "TextHired",
      kind: "text-to-apply hiring",
      line: "A flyer goes up. The right person writes back.",
      ui: '<div class="ui-pad spot-hire"><p class="ui-title">Hire from a text.</p><p class="ui-note">Front desk, weekday mornings.</p><div class="ui-bubble">I can start Monday. Three years on a busy desk.</div><div class="ui-card">Maya Chen is ready.</div><div class="ui-btn">Invite to interview</div><i class="ui-tap" aria-hidden="true"></i></div>'
    },
    {
      id: "tollkeep",
      name: "Tollkeep",
      kind: "a booking and billing calendar",
      line: "Every bill finds its day, and stays there.",
      ui: '<div class="ui-pad spot-cal"><p class="ui-title">December</p><div class="ui-cal"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i class="on"></i><i></i><i></i><i></i></div><div class="ui-bill">Studio rent, $1,240, due today.</div><div class="ui-bill late">Domain renewal, booked for the 18th.</div><i class="ui-tap" aria-hidden="true"></i></div>'
    },
    {
      id: "shy",
      name: "Shy & Co",
      kind: "a newborn care site",
      line: "A quiet place for care to begin.",
      ui: '<div class="ui-scroll spot-care"><div class="ui-pad"><p class="ui-title">Care that arrives quietly.</p><p class="ui-note">A calm first season, written down.</p><div class="ui-card">Night care, day support, a written plan.</div><div class="ui-btn">Book a consultation</div><i class="ui-tap" aria-hidden="true"></i></div></div>'
    },
    {
      id: "forge",
      name: "Forge the Mark",
      kind: "a browser game",
      line: "A card is dealt. The next mark is yours.",
      ui: '<div class="ui-pad spot-forge"><p class="ui-title">A card is dealt.</p><div class="forge-mini" aria-hidden="true"><b>Forge the Mark</b><i></i></div><p class="ui-note">The next mark is yours.</p></div>'
    },
    {
      id: "paid",
      name: "Paid",
      kind: "the Fast Build receipt",
      line: "The price is the price. The receipt says so.",
      ui: '<div class="ui-receipt spot-paid"><p class="ui-note">Receipt</p><p class="ui-price">$1,500</p><p class="ui-note">TheoryCraft Fast Build</p><div class="ui-card">Payment received</div></div>'
    },
    {
      id: "live",
      name: "Live",
      kind: "the finished app, up and reachable",
      line: "The work leaves the box already standing.",
      ui: '<div class="ui-dark spot-live"><p class="ui-title">The finished app</p><div class="ui-card">Plan approved</div><div class="ui-card late">Build finished</div><div class="ui-card later">Your app is up.</div></div>'
    },
    {
      id: "bella",
      name: "Call Bella",
      kind: "an AI receptionist",
      line: "The phone rings. Someone capable answers.",
      ui: '<div class="ui-dark spot-bella"><p class="ui-note">Incoming call</p><p class="ui-title">Call Bella</p><p class="ui-note">541-833-0643</p><div class="ui-card">Bella answered. The caller is heard.</div></div>'
    }
  ];

  var audioCtx = null;
  var analyser = null;
  var freq = null;
  var raf = 0;
  var level = 0;
  var heroRaf = 0;
  var heroStart = 0;
  var shown = -1;
  var cycle = 6200;
  var scrollTick = 0;

  function easeOutExpo(t) {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    return 1 - Math.pow(2, -10 * t);
  }

  function paintStars() {
    if (!starfield) return;
    var html = "";
    for (var i = 0; i < 18; i += 1) {
      var x = 6 + ((i * 17) % 88);
      var y = 8 + ((i * 29) % 78);
      html += '<span class="star" style="left:' + x + '%;top:' + y + '%;animation-delay:' + (i * 0.18).toFixed(2) + 's"></span>';
    }
    starfield.innerHTML = html;
  }

  function showProduct(index) {
    var product = products[index];
    if (!product || !commercial) return;
    kindEl.textContent = product.kind;
    nameEl.textContent = product.name;
    lineEl.textContent = product.line;
    uiEl.innerHTML = product.ui;
    commercial.classList.remove("is-playing");
    window.requestAnimationFrame(function () {
      commercial.classList.add("is-playing");
    });
    if (commercial) commercial.setAttribute("data-product", product.id);
    if (rail) {
      var items = rail.querySelectorAll("button");
      for (var i = 0; i < items.length; i += 1) {
        var current = items[i].getAttribute("data-product") === product.id;
        items[i].classList.toggle("is-current", current);
        items[i].setAttribute("aria-pressed", current ? "true" : "false");
      }
    }
  }

  var summon = document.getElementById("summon");
  var lid = box ? box.querySelector(".box-lid") : null;
  var heroVisible = true;
  var px = 0, py = 0, tpx = 0, tpy = 0;
  cycle = 7600;

  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function easeInOut(t) {
    t = clamp01(t);
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }
  function easeOutCubic(t) {
    t = clamp01(t);
    return 1 - Math.pow(1 - t, 3);
  }
  function setVar(el, name, value) { if (el) el.style.setProperty(name, value); }

  // Timeline within one product cycle (0..1):
  // 0.00-0.30 pulled out of the box, 0.30-0.84 commercial plays, 0.84-1.00 returns to the box.
  function heroFrame(now) {
    heroRaf = 0;
    if (!heroStart) heroStart = now;
    var elapsed = now - heroStart;
    var index = Math.floor(elapsed / cycle) % products.length;
    var local = (elapsed % cycle) / cycle;
    if (index !== shown) {
      shown = index;
      showProduct(index);
    }

    var out = easeOutCubic(local / 0.3);
    var back = easeInOut((local - 0.84) / 0.16);
    var lift = out * (1 - back);
    var hold = clamp01((local - 0.3) / 0.54) * (1 - back);
    var time = elapsed / 1000;
    var bob = Math.sin(time * 1.3) * 4 * hold;
    var sway = Math.sin(time * 0.7) * 2.2 * hold;

    var y = (1 - lift) * 250 - bob;
    var scale = 0.2 + 0.8 * lift;
    var rx = (1 - out) * 58 + back * 46;
    var ry = (1 - out) * -24 + sway + back * 18;
    var rz = (1 - out) * -7 + back * 5;
    var opacity = clamp01(local / 0.06) * (1 - clamp01((local - 0.93) / 0.07));

    if (commercial) {
      commercial.style.setProperty("--cy", y.toFixed(2) + "px");
      commercial.style.setProperty("--cs", scale.toFixed(4));
      commercial.style.setProperty("--rx", rx.toFixed(2) + "deg");
      commercial.style.setProperty("--ry", ry.toFixed(2) + "deg");
      commercial.style.setProperty("--rz", rz.toFixed(2) + "deg");
      commercial.style.setProperty("--co", opacity.toFixed(3));
      var foil = local < 0.62 ? clamp01((local - 0.2) / 0.36) : 1;
      commercial.style.setProperty("--foil", foil.toFixed(3));
      var shimmer = 0.42 + 0.18 * Math.sin(time * 0.9) + 0.25 * (1 - Math.abs(foil - 0.5) * 2);
      commercial.style.setProperty("--foil-o", (shimmer * lift).toFixed(3));
    }
    var glow = 0.35 + 0.65 * lift;
    setVar(summon, "--glow", clamp01(glow).toFixed(3));
    setVar(summon, "--lid", (0.55 + 0.45 * lift).toFixed(3));
    if (lid) lid.style.transform = "";
    var beamIn = clamp01(local / 0.08) * (1 - clamp01((local - 0.34) / 0.16));
    var beamOut = clamp01((local - 0.84) / 0.06) * (1 - clamp01((local - 0.97) / 0.03));
    setVar(summon, "--beam", (Math.max(beamIn, beamOut * 0.8)).toFixed(3));
    setVar(summon, "--beam-s", (0.6 + 0.4 * lift).toFixed(3));
    var ringP = local < 0.4 ? clamp01((local - 0.02) / 0.34) : clamp01((local - 0.84) / 0.14);
    var ringOn = (local < 0.4 || local > 0.84) ? Math.sin(ringP * Math.PI) : 0;
    setVar(summon, "--ring-o", (ringOn * 0.9).toFixed(3));
    setVar(summon, "--ring-s", (0.35 + ringP * 1.1).toFixed(3));
    setVar(summon, "--shadow-o", (0.15 + 0.75 * lift).toFixed(3));
    setVar(summon, "--shadow-s", (0.5 + 0.5 * lift).toFixed(3));

    px += (tpx - px) * 0.06;
    py += (tpy - py) * 0.06;
    setVar(stage, "--px", px.toFixed(3));
    setVar(stage, "--py", py.toFixed(3));

    if (heroVisible && !document.hidden) heroRaf = window.requestAnimationFrame(heroFrame);
  }

  function resumeHero() {
    if (!reduce && !heroRaf && heroVisible && !document.hidden) heroRaf = window.requestAnimationFrame(heroFrame);
  }

  function startHero() {
    paintStars();
    showProduct(0);
    if (rail) {
      rail.addEventListener("click", function (event) {
        var button = event.target.closest("button");
        if (!button) return;
        var id = button.getAttribute("data-product");
        var index = 0;
        for (var i = 0; i < products.length; i += 1) if (products[i].id === id) index = i;
        shown = index;
        showProduct(index);
        if (!reduce) heroStart = performance.now() - index * cycle;
        resumeHero();
      });
    }
    if (reduce) {
      if (commercial) {
        commercial.style.setProperty("--co", "1");
        commercial.style.transform = "none";
      }
      return;
    }
    window.addEventListener("scroll", function () {
      if (scrollTick) return;
      scrollTick = window.requestAnimationFrame(function () {
        scrollTick = 0;
        if (starfield) starfield.style.transform = "translate3d(0, " + (window.scrollY * 0.045).toFixed(2) + "px, 0)";
      });
    }, { passive: true });
    if (stage && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      stage.addEventListener("pointermove", function (e) {
        var r = stage.getBoundingClientRect();
        tpx = ((e.clientX - r.left) / r.width - 0.5) * 2;
        tpy = ((e.clientY - r.top) / r.height - 0.5) * 2;
      }, { passive: true });
      stage.addEventListener("pointerleave", function () { tpx = 0; tpy = 0; });
    }
    if (stage && "IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        heroVisible = !!(entries[0] && entries[0].isIntersecting);
        resumeHero();
      }, { threshold: 0.05 }).observe(stage);
    }
    document.addEventListener("visibilitychange", resumeHero);
    resumeHero();
  }

  function revealSections() {
    var sections = document.querySelectorAll(".reveal");
    if (reduce || !("IntersectionObserver" in window)) {
      for (var i = 0; i < sections.length; i += 1) sections[i].classList.add("is-in");
      return;
    }
    var observer = new IntersectionObserver(function (entries) {
      for (var i = 0; i < entries.length; i += 1) {
        if (entries[i].isIntersecting) entries[i].target.classList.add("is-in");
      }
    }, { threshold: 0.16 });
    for (var s = 0; s < sections.length; s += 1) observer.observe(sections[s]);
  }

  function watchPreviews() {
    var previews = document.querySelectorAll(".preview");
    if (reduce || !("IntersectionObserver" in window)) return;
    var observer = new IntersectionObserver(function (entries) {
      for (var i = 0; i < entries.length; i += 1) {
        entries[i].target.classList.toggle("is-live", entries[i].isIntersecting);
      }
    }, { threshold: 0.4 });
    for (var i = 0; i < previews.length; i += 1) observer.observe(previews[i]);
  }

  function watchFilm() {
    if (!video) return;
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    video.loop = true;
    if (reduce) {
      video.removeAttribute("autoplay");
      video.pause();
      return;
    }
    if (!("IntersectionObserver" in window)) {
      var playNow = video.play();
      if (playNow && playNow.catch) playNow.catch(function () {});
      return;
    }
    var observer = new IntersectionObserver(function (entries) {
      var visible = entries[0] && entries[0].isIntersecting;
      if (visible) {
        var playPromise = video.play();
        if (playPromise && playPromise.catch) playPromise.catch(function () {});
      } else {
        video.pause();
      }
    }, { threshold: 0.35 });
    observer.observe(video);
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
    if (stage) stage.style.setProperty("--level", next.toFixed(3));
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

  function settleAudio() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    setLevel(0);
    drawBars(null);
  }

  function tick() {
    if (!analyser || !audio || audio.paused) {
      settleAudio();
      return;
    }
    analyser.getByteFrequencyData(freq);
    var sum = 0;
    var n = Math.min(16, freq.length);
    for (var i = 0; i < n; i += 1) sum += freq[i];
    var next = Math.min(1, sum / (n * 170));
    setLevel(reduce ? level * 0.85 + next * 0.08 : level * 0.62 + next * 0.38);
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
      if (!raf) raf = requestAnimationFrame(tick);
    });
    audio.addEventListener("pause", function () {
      syncButtons();
      settleAudio();
    });
    audio.addEventListener("ended", function () {
      syncButtons();
      settleAudio();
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

  startHero();
  revealSections();
  watchPreviews();
  watchFilm();

  var bellaTries = 0;
  var bellaTimer = window.setInterval(function () {
    bellaTries += 1;
    if (bindBella() || bellaTries > 80) window.clearInterval(bellaTimer);
  }, 125);
})();
