/* SPDX-FileCopyrightText: Copyright (c) 2026 NVIDIA CORPORATION & AFFILIATES. All rights reserved.
 * SPDX-License-Identifier: Apache-2.0
 */
/* Cosmos-Latent-Policy project page: behaviour only (all reader-facing text lives in index.html). */
(function () {
  "use strict";

  var doc = document;
  var root = doc.documentElement;
  root.classList.remove("no-js");
  root.classList.add("js");

  var mm = function (q) { return window.matchMedia ? window.matchMedia(q) : { matches: false, addEventListener: function () {} }; };
  var mqRM = mm("(prefers-reduced-motion: reduce)");
  var RM = !!mqRM.matches;
  if (RM) root.classList.add("rm");
  var mqPhone = mm("(max-width: 600px)");
  var HAS_IO = "IntersectionObserver" in window;

  function $(s, c) { return (c || doc).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); }
  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function on(el, ev, fn, opt) { if (el) el.addEventListener(ev, fn, opt || false); }
  function fmt(tpl, map) { return String(tpl || "").replace(/\{(\w+)\}/g, function (_, k) { return map[k] != null ? map[k] : ""; }); }
  function mmss(s) { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2); }

  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", init);
  else init();

  function init() {
    initLinks();
    initMedia();
    initHero();
    initTri();
    initBrowser();
    initSim();
    initLibero();
    initGalleries();
    initFilm();
    initStages();
    initTables();
    initLightbox();
    initBib();
    initToc();
    initReveal();
    initBars();
    initTokens();
    initScroll();
  }

  /* ------------------------------------------------------------ links (config): a pill stays hidden until data.js gives it a target */
  function initLinks() {
    var L = (window.CLP && window.CLP.links) || {};
    $$("[data-link]").forEach(function (a) {
      var url = L[a.getAttribute("data-link")];
      if (!url) return;
      a.setAttribute("href", url);
      a.setAttribute("target", "_blank");
      a.setAttribute("rel", "noopener noreferrer");
      a.hidden = false;
    });
  }

  /* ------------------------------------------------------------ media scheduler
     Clips carry data-src / data-poster (and -v variants for phones). Posters are
     set one screen ahead; the source is attached when a clip is at least 20%
     visible, it plays only while visible and the tab is visible, a clip the
     reader paused stays paused, and clips far away release their source.
     A clip with data-rate plays at that speed, through every reload of its source. */
  var media = [];
  var loading = 0, waitQ = [];
  function slowNet() {
    var c = navigator.connection || {};
    return !!(c.saveData || /(^|-)(2g|3g)$/.test(c.effectiveType || ""));
  }
  var CAP = slowNet() ? 1 : (mm("(max-width: 820px)").matches ? 2 : 4);
  var ioPoster, ioPlay, ioFar;

  function srcFor(v) { return (mqPhone.matches && v.getAttribute("data-src-v")) || v.getAttribute("data-src") || ""; }
  function posterFor(v) { return (mqPhone.matches && v.getAttribute("data-poster-v")) || v.getAttribute("data-poster") || ""; }

  function initMedia() {
    if (HAS_IO) {
      ioPoster = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) setPoster(e.target._m); });
      }, { rootMargin: "100% 0px 100% 0px" });
      ioPlay = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          var m = e.target._m;
          if (!m) return;
          m.visible = e.isIntersecting && e.intersectionRatio >= 0.2;
          if (m.visible) { if (canAuto(m) || (m.userWants && !m.userPaused && !doc.hidden)) want(m, true); }
          else if (!m.v.paused) m.v.pause();
        });
      }, { threshold: [0, 0.2, 0.6] });
      ioFar = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (!e.isIntersecting) release(e.target._m); });
      }, { rootMargin: "300% 0px 300% 0px" });
    }
    on(doc, "visibilitychange", function () {
      media.forEach(function (m) {
        if (doc.hidden) { if (!m.v.paused) { m.v.pause(); m.resume = true; } }
        else if (m.resume) { m.resume = false; if (m.visible && !m.userPaused) play(m); }
      });
    });
    var onPhoneChange = function () {
      media.forEach(function (m) {
        if (!m.v.getAttribute("data-src-v")) return;
        m.v.poster = posterFor(m.v);
        if (m.cur) { cancel(m); m.cur = null; m.v.removeAttribute("src"); m.v.load(); if (m.visible && canAuto(m)) want(m, true); }
      });
    };
    if (mqPhone.addEventListener) mqPhone.addEventListener("change", onPhoneChange);
    else if (mqPhone.addListener) mqPhone.addListener(onPhoneChange);
  }

  function manage(v) {
    if (!v) return null;
    if (v._m) return v._m;
    var m = { v: v, visible: false, userPaused: false, cur: null, queued: false, resume: false };
    v._m = m;
    /* playback is scheduled here; the autoplay attribute only states intent */
    v.autoplay = false;
    v.removeAttribute("autoplay");
    v.muted = true;
    var r = parseFloat(v.getAttribute("data-rate"));
    if (r > 0) {
      m.rate = r;
      v.defaultPlaybackRate = r;
      v.playbackRate = r;
      on(v, "loadedmetadata", function () { if (v.playbackRate !== r) v.playbackRate = r; });
    }
    media.push(m);
    if (HAS_IO) { ioPoster.observe(v); ioPlay.observe(v); ioFar.observe(v); }
    else { setPoster(m); m.visible = true; if (canAuto(m)) want(m, true); }
    return m;
  }
  function canAuto(m) { return !RM && !m.userPaused && !doc.hidden; }
  function setPoster(m) {
    if (!m) return;
    var p = posterFor(m.v);
    if (p && m.v.getAttribute("poster") !== p) m.v.setAttribute("poster", p);
  }
  function want(m, andPlay) {
    if (!m) return;
    setPoster(m);
    var s = srcFor(m.v);
    if (!s) return;
    if (m.cur === s) { if (andPlay) play(m); return; }
    m.playAfter = m.playAfter || andPlay;
    if (m.queued) return;
    m.queued = true;
    waitQ.push(m);
    pump();
  }
  function pump() {
    while (loading < CAP && waitQ.length) {
      var m = waitQ.shift();
      m.queued = false;
      var s = srcFor(m.v);
      if (!s || m.cur === s) continue;
      /* a RoboTwin tile that left the screen while it waited loads when it is back in view */
      if (m.dropFar && !m.visible) continue;
      load(m, s);
    }
  }
  function load(m, s) {
    var v = m.v, done = false, to;
    loading++;
    var fin = function () {
      if (done) return;
      done = true;
      if (m.fin === fin) m.fin = null;
      loading--;
      clearTimeout(to);
      v.removeEventListener("loadeddata", fin);
      v.removeEventListener("error", fin);
      pump();
    };
    m.fin = fin;
    to = setTimeout(fin, 4000);
    v.addEventListener("loadeddata", fin);
    v.addEventListener("error", fin);
    m.cur = s;
    v.setAttribute("src", s);
    if (m.rate) v.playbackRate = m.rate;
    if (m.playAfter && m.visible) play(m);
    else if (m.playAfter && m.userWants) play(m);
    m.playAfter = false;
  }
  function play(m) {
    if (!m) return;
    if (!m.cur) { want(m, true); return; }
    var p = m.v.play();
    if (p && p.catch) p.catch(function () {});
  }
  /* an in-flight load whose source is dropped fires neither loadeddata nor error: free its slot now */
  function cancel(m) { if (m && m.fin) m.fin(); }
  function release(m) {
    if (!m || !m.cur) return;
    m.v.pause();
    cancel(m);
    m.v.removeAttribute("src");
    m.v.load();
    m.cur = null;
  }
  /* reader actions */
  function userPlay(m) { if (!m) return; m.userPaused = false; m.userWants = true; play(m); }
  function userPause(m) { if (!m) return; m.userPaused = true; m.v.pause(); }
  function userToggle(m) { if (!m) return; if (m.v.paused || !m.cur) userPlay(m); else userPause(m); }
  /* swap the source of a player (case browsers) */
  function swap(m, keepPlaying) {
    if (!m) return;
    m.v.pause();
    if (m.cur) { cancel(m); m.v.removeAttribute("src"); m.v.load(); m.cur = null; }
    setPoster(m);
    if (keepPlaying) { m.userPaused = false; }
    if (m.visible && (canAuto(m) || (keepPlaying && m.userWants))) want(m, true);
  }

  /* ------------------------------------------------------------ hero */
  function bindToggle(btn, v, m) {
    if (!btn || !v || !m) return;
    var sync = function () {
      var paused = v.paused;
      btn.classList.toggle("paused", paused);
      btn.setAttribute("aria-label", paused ? (btn.getAttribute("data-label-play") || "") : (btn.getAttribute("data-label-pause") || ""));
    };
    on(btn, "click", function () { userToggle(m); });
    on(v, "play", sync);
    on(v, "pause", sync);
    sync();
  }
  function initHero() {
    var v = $("#heroVideo");
    if (!v) return;
    bindToggle($("#heroToggle"), v, manage(v));
  }

  /* ------------------------------------------------------------ seeking on hosts without byte ranges
     Some static hosts ignore HTTP Range requests and send every video as one 200 response;
     browsers then treat the video as unseekable, so chapter jumps, scrubbing and frame steps snap back to 0.
     seekFix(v) watches a player: when its source turns out unseekable over http(s), it downloads the file once into a
     blob (cached per URL), swaps it in at the same time and play state, and applies any seek asked for meanwhile.
     Where ranges work (most static hosts, the local preview, file://) it does nothing. */
  var BLOBS = {};
  function canSeek(v) {
    var d = v.duration;
    if (!isFinite(d) || !d) return true;                      /* unknown yet: let the browser try */
    return v.seekable.length > 0 && v.seekable.end(v.seekable.length - 1) >= d - 0.5;
  }
  function blobify(v) {
    var src = v.currentSrc || "";
    if (!/^https?:/.test(src) || v._blobbing) return;
    var swap = function (url) {
      var t = v._pendingSeek != null ? v._pendingSeek : (v.currentTime || 0), playing = !v.paused, rate = v.playbackRate;
      v._blobbing = false;
      v._blobOf = src;
      v.addEventListener("loadedmetadata", function () {
        try { v.currentTime = t; } catch (e) {}
        v.playbackRate = rate;
        v._pendingSeek = null;
        if (playing) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
      }, { once: true });
      v.src = url;
    };
    if (BLOBS[src]) { swap(BLOBS[src]); return; }
    v._blobbing = true;
    var done = function (b) { BLOBS[src] = URL.createObjectURL(b); if ((v.currentSrc || "") === src) swap(BLOBS[src]); else v._blobbing = false; };
    var fail = function () { v._blobbing = false; };
    fetch(src).then(function (r) { if (!r.ok) throw new Error(r.status); return r.blob(); })
      .then(done)
      .catch(fail);
  }
  function seekFix(v) {
    if (!v || v._seekFix || !window.fetch || !/^https?:/.test(location.protocol)) return;
    v._seekFix = true;
    on(v, "loadedmetadata", function () { if (!/^blob:/.test(v.currentSrc) && !canSeek(v)) blobify(v); });
  }
  /* seek, or remember the target until the seekable copy is in */
  function seekTo(v, t) {
    if (canSeek(v) || /^blob:/.test(v.currentSrc || "")) { try { v.currentTime = t; } catch (e) {} return; }
    v._pendingSeek = t;
    blobify(v);
  }

  /* ------------------------------------------------------------ shared player controls */
  function bindControls(fig, v, m, opts) {
    var playBtn = $('[data-act="play"]', fig);
    var scrub = $(".scrub", fig);
    var readout = $(".readout", fig);
    var stage = $(".tri-stage, .sim-stage", fig);
    var dragging = false;
    seekFix(v);

    function update() {
      var d = v.duration;
      var t = v.currentTime || 0;
      if (scrub) {
        var pct = d ? clamp(t / d, 0, 1) : 0;
        if (!dragging) scrub.value = String(Math.round(pct * 1000));
        scrub.style.setProperty("--pct", (pct * 100).toFixed(2) + "%");
      }
      if (readout) readout.textContent = opts.label(t, d || 0);
    }
    function syncBtn() {
      if (!playBtn) return;
      var playing = !v.paused;
      playBtn.classList.toggle("playing", playing);
      playBtn.setAttribute("aria-label", playing ? (playBtn.getAttribute("data-label-pause") || "") : (playBtn.getAttribute("data-label-play") || ""));
    }
    ["timeupdate", "seeked", "loadedmetadata", "emptied"].forEach(function (ev) { on(v, ev, update); });
    on(v, "play", syncBtn);
    on(v, "pause", syncBtn);
    if (v.requestVideoFrameCallback) {
      var armed = false, handle = 0;
      var arm = function () {
        if (armed) return;
        armed = true;
        handle = v.requestVideoFrameCallback(function () { armed = false; update(); arm(); });
      };
      on(v, "emptied", function () {
        if (armed && v.cancelVideoFrameCallback) v.cancelVideoFrameCallback(handle);
        armed = false;
      });
      on(v, "loadedmetadata", arm);
      arm();
    }
    on(playBtn, "click", function () { userToggle(m); });
    on(v, "click", function () { userToggle(m); });
    if (scrub) {
      on(scrub, "input", function () {
        dragging = true;
        if (!m.cur) want(m, false);
        if (v.duration) seekTo(v, (Number(scrub.value) / 1000) * v.duration);
        update();
      });
      on(scrub, "change", function () { dragging = false; });
      on(scrub, "pointerup", function () { dragging = false; });
    }
    if (stage) {
      on(stage, "keydown", function (e) {
        if (e.key === " " || e.key === "Spacebar" || e.key === "k") { e.preventDefault(); userToggle(m); }
        else if (opts.step && (e.key === "ArrowRight" || e.key === "ArrowLeft")) { e.preventDefault(); opts.step(e.key === "ArrowRight" ? 1 : -1); }
      });
    }
    syncBtn();
    update();
    return { update: update, syncBtn: syncBtn };
  }

  /* ------------------------------------------------------------ tri-players (generated futures) */
  var HOLD = 0.5, FPS = 16, NF = 33;
  function frameOf(t) { return clamp(Math.floor((t - HOLD) * FPS) + 1, 1, NF); }

  function initTri() {
    $$("[data-tri]").forEach(function (fig) {
      var v = $("video", fig);
      var m = manage(v);
      var readout = $(".readout", fig);
      var fmtF = readout ? readout.getAttribute("data-fmt") : "";
      var fmtH = readout ? readout.getAttribute("data-fmt-hold") : "";
      var step = function (dir) {
        if (!m.cur) want(m, false);
        userPause(m);
        var t = v.currentTime || 0;
        var f = t < HOLD ? 1 : frameOf(t);
        var nf = clamp(f + dir, 1, NF);
        var go = function () { seekTo(v, HOLD + (nf - 1) / FPS + 1 / (2 * FPS)); };
        if (v.readyState >= 1) go(); else v.addEventListener("loadedmetadata", go, { once: true });
      };
      fig._step = step;
      $$('[data-act="back"], [data-act="fwd"]', fig).forEach(function (b) {
        on(b, "click", function () { step(b.getAttribute("data-act") === "fwd" ? 1 : -1); });
      });
      fig._ctl = bindControls(fig, v, m, {
        step: step,
        label: function (t) { return t < HOLD ? fmt(fmtH, { n: NF }) : fmt(fmtF, { f: frameOf(t), n: NF }); }
      });
      fig._m = m;
    });
  }

  function seamOf(ar) {
    var w = parseFloat(String(ar || "").split("/")[0]);
    return w ? (800 / w).toFixed(3) + "%" : ".52%";
  }

  /* ------------------------------------------------------------ comparison browser (3.1) */
  function initBrowser() {
    $$("[data-browser]").forEach(function (br) {
      var fig = $("[data-tri]", br);
      if (!fig) return;
      var v = $("video", fig), m = fig._m, stage = $(".tri-stage", fig);
      var thumbs = $$(".thumb", br);
      var tabs = $$('.seg [role="tab"]', br);
      var counter = $(".counter", br);
      var cap = function (k) { return $('[data-cap="' + k + '"]', fig); };
      var speedEl = cap("speed");
      var speedFmt = speedEl ? speedEl.getAttribute("data-fmt") : "";
      var filter = "all";
      var list = function () { return thumbs.filter(function (t) { return !t.hidden; }); };
      var current = thumbs[0];

      function select(t, user) {
        if (!t) return;
        current = t;
        thumbs.forEach(function (x) { x.setAttribute("aria-pressed", x === t ? "true" : "false"); });
        var d = t.dataset;
        stage.style.setProperty("--ar", d.ar);
        stage.style.setProperty("--arv", d.arv);
        fig.style.setProperty("--seam", seamOf(d.ar));
        stage.style.setProperty("--seamv", seamOf(String(d.arv || "").split("/")[1] + "/1"));
        v.setAttribute("data-src", d.src);
        v.setAttribute("data-src-v", d.srcV);
        v.setAttribute("data-poster", d.poster);
        v.setAttribute("data-poster-v", d.posterV);
        v.setAttribute("aria-label", (v.getAttribute("data-label") || "") + " " + (d.domainLabel || ""));
        var set = function (k, val) { var el = cap(k); if (el) el.textContent = val; };
        set("domain", d.domainLabel);
        set("task", d.task);
        if (speedEl) speedEl.textContent = fmt(speedFmt, { s: d.speed });
        var fo = $(".f-ours .ft", fig), fb = $(".f-base .ft", fig);
        if (fo) fo.textContent = d.footOurs;
        if (fb) fb.textContent = d.footBase;
        var also = cap("also");
        if (also) { also.hidden = !d.also; $("span", also).textContent = d.also || ""; }
        var pr = cap("prompt");
        if (pr) { pr.hidden = !d.prompt; $("span", pr).textContent = d.prompt || ""; }
        var l = list();
        if (counter) counter.textContent = fmt(counter.getAttribute("data-fmt"), { i: l.indexOf(t) + 1, n: l.length });
        swap(m, !!user);
        if (fig._ctl) fig._ctl.update();
        if (user && t.scrollIntoView && t.parentNode) {
          var p = t.parentNode, r = t.getBoundingClientRect(), pr2 = p.getBoundingClientRect();
          if (r.left < pr2.left || r.right > pr2.right) p.scrollBy({ left: r.left - pr2.left - 24, behavior: RM ? "auto" : "smooth" });
        }
      }
      thumbs.forEach(function (t) { on(t, "click", function () { select(t, true); }); });
      var cycle = function (dir) {
        var l = list();
        var i = l.indexOf(current);
        select(l[(i + dir + l.length) % l.length], true);
      };
      on($('[data-act="prev"]', br), "click", function () { cycle(-1); });
      on($('[data-act="next"]', br), "click", function () { cycle(1); });
      tabsBehaviour(tabs, function (tab) {
        filter = tab.getAttribute("data-f");
        thumbs.forEach(function (t) { t.hidden = !(filter === "all" || t.getAttribute("data-domain") === filter); });
        var l = list();
        select(l.indexOf(current) >= 0 ? current : l[0], true);
      });
      /* first case text from the HTML; just fix the counter format and seam */
      var l0 = list();
      if (counter) counter.textContent = fmt(counter.getAttribute("data-fmt"), { i: 1, n: l0.length });
      fig.style.setProperty("--seam", seamOf(current.dataset.ar));
      stage.style.setProperty("--seamv", seamOf(String(current.dataset.arv || "").split("/")[1] + "/1"));
      var pr0 = cap("prompt");
      if (pr0) { pr0.hidden = !current.dataset.prompt; $("span", pr0).textContent = current.dataset.prompt || ""; }
    });
  }

  /* tabs and segmented controls: click, arrow keys, roving tabindex */
  function tabsBehaviour(tabs, onSelect) {
    tabs.forEach(function (tab, i) {
      on(tab, "click", function () { choose(i, false); });
      on(tab, "keydown", function (e) {
        var k = e.key, j = -1;
        if (k === "ArrowRight" || k === "ArrowDown") j = (i + 1) % tabs.length;
        else if (k === "ArrowLeft" || k === "ArrowUp") j = (i - 1 + tabs.length) % tabs.length;
        else if (k === "Home") j = 0;
        else if (k === "End") j = tabs.length - 1;
        if (j >= 0) { e.preventDefault(); choose(j, true); }
      });
    });
    function choose(i, focus) {
      tabs.forEach(function (t, j) {
        t.setAttribute("aria-selected", j === i ? "true" : "false");
        t.tabIndex = j === i ? 0 : -1;
      });
      if (focus) tabs[i].focus();
      onSelect(tabs[i]);
    }
  }

  /* ------------------------------------------------------------ SimplerEnv browser */
  function initSim() {
    $$("[data-sim]").forEach(function (box) {
      var fig = $(".sim-player", box), v = $("video", fig);
      var m = manage(v);
      var thumbs = $$(".thumb", box);
      var tabs = $$('.seg [role="tab"]', box);
      var counter = $(".counter", box);
      var cap = function (k) { return $('[data-cap="' + k + '"]', fig); };
      var readout = $(".readout", fig);
      var tfmt = readout ? readout.getAttribute("data-fmt") : "";
      var group = tabs.length ? tabs[0].getAttribute("data-f") : "";
      var current = null;
      var list = function () { return thumbs.filter(function (t) { return !t.hidden; }); };
      var ctl = bindControls(fig, v, m, {
        label: function (t, d) { return fmt(tfmt, { t: t.toFixed(1), d: (d || 0).toFixed(1) }); }
      });
      function select(t, user) {
        if (!t) return;
        current = t;
        thumbs.forEach(function (x) { x.setAttribute("aria-pressed", x === t ? "true" : "false"); });
        var d = t.dataset;
        v.setAttribute("data-src", d.src);
        v.setAttribute("data-poster", d.poster);
        var g = cap("group"); if (g) g.textContent = d.groupLabel;
        var tk = cap("task"); if (tk) tk.textContent = d.task.charAt(0).toUpperCase() + d.task.slice(1);
        var vr = cap("variant");
        if (vr) { vr.hidden = !d.variant; vr.textContent = d.variant ? fmt(vr.getAttribute("data-fmt"), { v: d.variant }) : ""; }
        var st = cap("status");
        if (st) {
          var ok = d.outcome === "ok";
          st.textContent = st.getAttribute(ok ? "data-ok" : "data-bad");
          st.classList.toggle("ok", ok);
          st.classList.toggle("bad", !ok);
        }
        var l = list();
        if (counter) counter.textContent = fmt(counter.getAttribute("data-fmt"), { i: l.indexOf(t) + 1, n: l.length });
        swap(m, !!user);
        ctl.update();
      }
      function applyGroup(user) {
        thumbs.forEach(function (t) { t.hidden = t.getAttribute("data-group") !== group; });
        var l = list();
        select(l.indexOf(current) >= 0 ? current : l[0], user);
      }
      thumbs.forEach(function (t) { on(t, "click", function () { select(t, true); }); });
      var cycle = function (dir) {
        var l = list(), i = l.indexOf(current);
        select(l[(i + dir + l.length) % l.length], true);
      };
      on($('[data-act="prev"]', fig), "click", function () { cycle(-1); });
      on($('[data-act="next"]', fig), "click", function () { cycle(1); });
      tabsBehaviour(tabs, function (tab) { group = tab.getAttribute("data-f"); applyGroup(true); });
      /* initial state: first group, first clip (text already in the HTML) */
      thumbs.forEach(function (t) { t.hidden = t.getAttribute("data-group") !== group; });
      current = list()[0];
      if (counter) counter.textContent = fmt(counter.getAttribute("data-fmt"), { i: 1, n: list().length });
    });
  }

  /* ------------------------------------------------------------ LIBERO grid */
  function initLibero() {
    $$(".lgrid").forEach(function (fig) {
      var v = $(".lgrid-video", fig);
      if (!v) return;
      var m = manage(v);
      on(v, "click", function () { userToggle(m); });
      bindToggle($(".lg-toggle", fig), v, m);
    });
  }

  /* ------------------------------------------------------------ rollout galleries (3.3, 3.5)
     One pause/play control per group (aria-controls names the group); on phones the RoboTwin
     grid shows its first tiles until the reader asks for all. Tiles open in the lightbox. */
  function initGalleries() {
    $$(".rg-toggle").forEach(function (btn) {
      var g = doc.getElementById(btn.getAttribute("aria-controls") || "");
      if (!g) return;
      var ms = $$("video", g).map(manage);
      var paused = RM;
      var sync = function () {
        btn.classList.toggle("paused", paused);
        btn.setAttribute("aria-label", btn.getAttribute(paused ? "data-label-play" : "data-label-pause") || "");
      };
      on(btn, "click", function () {
        paused = !paused;
        ms.forEach(function (m) {
          if (paused) { userPause(m); return; }
          m.userPaused = false;
          m.userWants = true;
          if (m.visible) play(m);
        });
        sync();
      });
      sync();
    });
    var rt = doc.getElementById("rtGrid");
    if (rt && HAS_IO) {
      var ioNear = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (!e.isIntersecting) release(e.target._m); });
      }, { rootMargin: "50% 0px 50% 0px" });
      $$("video", rt).forEach(function (v) { if (v._m) { v._m.dropFar = true; ioNear.observe(v); } });
    }
    $$(".rt-more").forEach(function (b) {
      on(b, "click", function () {
        var fig = b.closest(".rgal"), g = doc.getElementById(b.getAttribute("aria-controls") || "");
        if (fig) fig.classList.add("all");
        b.setAttribute("aria-expanded", "true");
        var next = g ? $("li:nth-child(13) .rg-tile", g) : null;
        if (next) next.focus();
      });
    });
  }

  /* ------------------------------------------------------------ film */
  function initFilm() {
    var v = $("#film");
    if (!v) return;
    var cfg = (window.CLP && window.CLP.film) || {};
    var source = $("source", v);
    if (source && cfg.src1080 && !slowNet() && window.innerWidth >= 900) {
      source.setAttribute("src", cfg.src1080);
      v.load();
    }
    seekFix(v);
    var frame = v.parentNode, big = $("#filmPlay");
    /* native controls appear with the first play (they stay in the markup for readers without JS) */
    v.controls = false;
    var started = function () { if (frame) frame.classList.add("started"); if (!v.controls) v.controls = true; };
    var start = function () { started(); var p = v.play(); if (p && p.catch) p.catch(function () {}); v.focus(); };
    on(v, "play", started);
    on(big, "click", start);
    on(v, "click", function () { if (frame && !frame.classList.contains("started")) start(); });
    var durEl = $("#filmDur");
    on(v, "loadedmetadata", function () {
      if (durEl && isFinite(v.duration) && v.duration > 0) durEl.textContent = fmt(durEl.getAttribute("data-fmt"), { d: mmss(v.duration) });
    });
    var chips = $$(".chap");
    var times = chips.map(function (b) { return parseFloat(b.getAttribute("data-t")) || 0; });
    function seek(t) {
      var go = function () { seekTo(v, t); var p = v.play(); if (p && p.catch) p.catch(function () {}); };
      if (v.readyState >= 1) go();
      else { v.addEventListener("loadedmetadata", go, { once: true }); v.preload = "metadata"; v.load(); }
    }
    chips.forEach(function (b, i) { on(b, "click", function () { seek(times[i]); }); });
    var mark = function () {
      var t = v.currentTime || 0, k = -1;
      for (var i = 0; i < times.length; i++) if (t + 0.05 >= times[i]) k = i;
      if (v.paused && t === 0) k = -1;
      chips.forEach(function (b, i) { b.classList.toggle("on", i === k); if (i === k) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); });
    };
    on(v, "timeupdate", mark);
    on(v, "seeked", mark);
    /* pause the film when it scrolls fully out of view */
    if (HAS_IO) new IntersectionObserver(function (es) { es.forEach(function (e) { if (!e.isIntersecting && !v.paused) v.pause(); }); }, { threshold: 0 }).observe(v);
  }

  /* ------------------------------------------------------------ Stage 1 / Stage 2 views (1.3 schematic and 2.2 mask, kept in sync) */
  function initStages() {
    var fig = $("#gwFig"), box = $("[data-mask]");
    var gtabs = fig ? $$('.seg [role="tab"]', fig) : [];
    var mtabs = box ? $$('[role="tab"]', box) : [];
    function pick(tabs, i) {
      tabs.forEach(function (t, j) { t.setAttribute("aria-selected", j === i ? "true" : "false"); t.tabIndex = j === i ? 0 : -1; });
    }
    function show(stage) {
      var k = stage === "act" ? 1 : 0;
      if (fig) {
        fig.setAttribute("data-stage", stage);
        pick(gtabs, k);
        var grid = $("#gwGrid");
        if (grid && gtabs[k]) grid.setAttribute("aria-labelledby", gtabs[k].id);
      }
      if (box) {
        pick(mtabs, k);
        var id = mtabs[k] ? mtabs[k].getAttribute("aria-controls") : "";
        $$(".mask-panel", box).forEach(function (p) {
          var onp = p.id === id;
          p.classList.toggle("on", onp);
          p.setAttribute("aria-hidden", onp ? "false" : "true");
        });
      }
    }
    if (gtabs.length) tabsBehaviour(gtabs, function (tab) { show(tab.getAttribute("data-stage")); });
    if (mtabs.length) tabsBehaviour(mtabs, function (tab) { show(tab.getAttribute("aria-controls") === "mpanel2" ? "act" : "imagine"); });
    show("imagine");
  }

  /* ------------------------------------------------------------ tables: scroll hint, Table 1 by benchmark on phones, Table 3 ours first on phones */
  function initTables() {
    $$(".tbl-wrap").forEach(function (w) {
      var box = doc.createElement("div");
      box.className = "tbl-box";
      w.parentNode.insertBefore(box, w);
      var more = w.getAttribute("data-more");
      if (more) {
        var hint = doc.createElement("p");
        hint.className = "tbl-hint";
        hint.setAttribute("aria-hidden", "true");
        hint.textContent = more;
        box.appendChild(hint);
      }
      box.appendChild(w);
      var upd = function () { box.classList.toggle("more-r", w.scrollWidth - w.clientWidth - w.scrollLeft > 2); };
      on(w, "scroll", upd, { passive: true });
      on(window, "resize", upd);
      on(window, "load", upd);
      upd();
      w._upd = upd;
    });
    var t1 = $(".t1"), seg = $(".bench-seg");
    if (t1 && seg) {
      var groupOf = function (c) { return c === 0 ? 0 : c <= 5 ? 1 : c === 6 ? 2 : c <= 8 ? 3 : 4; };
      $$("tr", t1).forEach(function (tr) {
        var col = (tr.parentNode.tagName === "THEAD" && tr !== t1.tHead.rows[0]) ? 1 : 0;
        Array.prototype.forEach.call(tr.cells, function (cell) {
          cell.setAttribute("data-g", tr.classList.contains("grp") ? "0" : String(groupOf(col)));
          col += cell.colSpan || 1;
        });
      });
      t1.classList.add("bench");
      t1.setAttribute("data-show", "1");
      var w1 = t1.closest(".tbl-wrap");
      tabsBehaviour($$('[role="tab"]', seg), function (tab) {
        t1.setAttribute("data-show", tab.getAttribute("data-show"));
        if (w1) { w1.scrollLeft = 0; if (w1._upd) w1._upd(); }
      });
    }
    /* phones: in Table 1's LIBERO view the average comes first */
    var placeAvg = function () {
      if (!t1) return;
      var rows = $$("tr", t1).filter(function (tr) { return !tr.classList.contains("grp") && tr !== t1.tHead.rows[0]; });
      rows.forEach(function (tr) {
        var cells = Array.prototype.filter.call(tr.cells, function (c) { return c.getAttribute("data-g") === "1"; });
        if (cells.length !== 5) return;
        var avg = tr._avg || (tr._avg = cells[4]);
        var first = tr._first || (tr._first = cells[0]);
        if (mqPhone.matches) { if (avg.nextElementSibling !== first) tr.insertBefore(avg, first); }
        else if (cells[4] !== avg) {
          var rest = cells.filter(function (c) { return c !== avg; });
          tr.insertBefore(avg, rest[rest.length - 1].nextElementSibling);
        }
      });
    };
    placeAvg();
    if (mqPhone.addEventListener) mqPhone.addEventListener("change", placeAvg);
    else if (mqPhone.addListener) mqPhone.addListener(placeAvg);
    var t3 = $(".t3");
    var placeOurs = function () {
      if (!t3) return;
      $$("tr", t3).forEach(function (tr) {
        var oc = tr.querySelector(".oc");
        if (!oc) return;
        if (mqPhone.matches) { if (tr.cells[1] !== oc) tr.insertBefore(oc, tr.cells[1]); }
        else if (tr.cells[tr.cells.length - 1] !== oc) tr.appendChild(oc);
      });
      var w3 = t3.closest(".tbl-wrap");
      if (w3 && w3._upd) w3._upd();
    };
    placeOurs();
    if (mqPhone.addEventListener) mqPhone.addEventListener("change", placeOurs);
    else if (mqPhone.addListener) mqPhone.addListener(placeOurs);
  }

  /* ------------------------------------------------------------ lightbox */
  function initLightbox() {
    var dlg = $("#lightbox"), img = $("#lbImg"), vid = $("#lbVid"), pan = $("#lbPan"), cap = $("#lbCap");
    if (!dlg || !img || typeof dlg.showModal !== "function") return;
    var blank = img.getAttribute("src");
    var label = dlg.getAttribute("aria-label") || "";
    var opener = null, held = [];
    $$("[data-zoom]").forEach(function (b) {
      on(b, "click", function () {
        opener = b;
        var inner = $("img", b), fc = b.closest("figure") ? $("figcaption", b.closest("figure")) : null;
        img.src = b.getAttribute("data-zoom");
        img.alt = (inner && inner.alt) || b.getAttribute("data-zoom-alt") || "";
        if (cap) cap.textContent = b.getAttribute("data-zoom-cap") || (fc ? fc.textContent : "");
        dlg.showModal();
        if (pan) { pan.scrollLeft = 0; pan.scrollTop = 0; }
      });
    });
    /* rollout videos open at the speed they play on the page (data-rate), with native controls;
       the page's clips wait behind the dialog */
    if (vid) $$("[data-zoom-video]").forEach(function (b) {
      on(b, "click", function () {
        opener = b;
        var r = parseFloat(b.getAttribute("data-rate")) || 1;
        held = media.filter(function (m) { return !m.v.paused; });
        held.forEach(function (m) { m.v.pause(); });
        img.hidden = true;
        vid.hidden = false;
        vid.style.setProperty("--ar", b.getAttribute("data-ar") || "16 / 9");
        vid.style.maxWidth = b.getAttribute("data-max-w") ? b.getAttribute("data-max-w") + "px" : "";
        vid.setAttribute("poster", b.getAttribute("data-zoom-poster") || "");
        vid.defaultPlaybackRate = r;
        vid.setAttribute("src", b.getAttribute("data-zoom-video") || "");
        vid.playbackRate = r;
        if (cap) cap.textContent = b.getAttribute("data-zoom-cap") || "";
        dlg.setAttribute("aria-label", dlg.getAttribute("data-label-video") || label);
        dlg.classList.add("is-vid");
        dlg.showModal();
        if (!RM) { var p = vid.play(); if (p && p.catch) p.catch(function () {}); }
      });
    });
    /* a click outside the figure closes; on phones the figure itself can be panned */
    on(dlg, "click", function (e) {
      if (vid && e.target === vid) return;
      if (mqPhone.matches && (e.target === img || e.target === cap)) return;
      if (e.target.closest && e.target.closest(".lb-close")) { dlg.close(); return; }
      dlg.close();
    });
    on(dlg, "close", function () {
      img.setAttribute("src", blank);
      img.hidden = false;
      if (vid && !vid.hidden) {
        vid.pause();
        vid.removeAttribute("src");
        vid.removeAttribute("poster");
        vid.load();
        vid.hidden = true;
      }
      held.forEach(function (m) { if (m.visible && !m.userPaused && !doc.hidden) play(m); });
      held = [];
      dlg.classList.remove("is-vid");
      dlg.setAttribute("aria-label", label);
      if (cap) cap.textContent = "";
      if (opener) opener.focus();
    });
  }

  /* ------------------------------------------------------------ BibTeX */
  function initBib() {
    var pre = $("#bibText"), copy = $("#bibCopy"), dl = $("#bibDl");
    if (!pre) return;
    var text = pre.textContent;
    on(copy, "click", function () {
      var label = $("span", copy);
      var base = label.getAttribute("data-base") || label.textContent;
      label.setAttribute("data-base", base);
      var flash = function (attr) {
        label.textContent = copy.getAttribute(attr) || base;
        copy.classList.add("done");
        setTimeout(function () { label.textContent = base; copy.classList.remove("done"); }, 1500);
      };
      var done = function () { flash("data-done"); };
      var fallback = function () {
        var r = doc.createRange();
        r.selectNodeContents(pre);
        var s = window.getSelection();
        s.removeAllRanges();
        s.addRange(r);
        var ok = false;
        try { ok = doc.execCommand("copy"); } catch (e) {}
        flash(ok ? "data-done" : "data-selected");
      };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback);
      else fallback();
    });
    on(dl, "click", function () {
      var blob = new Blob([text + "\n"], { type: "application/x-bibtex" });
      var url = URL.createObjectURL(blob);
      var a = doc.createElement("a");
      a.href = url;
      a.download = dl.getAttribute("data-file") || "citation.bib";
      doc.body.appendChild(a);
      a.click();
      setTimeout(function () { URL.revokeObjectURL(url); a.parentNode.removeChild(a); }, 0);
    });
  }

  /* ------------------------------------------------------------ contents panel (narrow screens) */
  function initToc() {
    var btn = $("#tocBtn"), panel = $("#tocPanel");
    if (!btn || !panel) return;
    var open = function (yes) {
      panel.hidden = !yes;
      btn.setAttribute("aria-expanded", yes ? "true" : "false");
      if (yes) { var a = $("a", panel); if (a) a.focus(); }
    };
    on(btn, "click", function () { open(panel.hidden); });
    $$("a", panel).forEach(function (a) { on(a, "click", function () { open(false); }); });
    on(doc, "keydown", function (e) { if (e.key === "Escape" && !panel.hidden) { open(false); btn.focus(); } });
    on(doc, "click", function (e) { if (!panel.hidden && !panel.contains(e.target) && !btn.contains(e.target)) open(false); });
  }

  /* ------------------------------------------------------------ one-shot effects */
  function once(els, fn, opts) {
    if (!els.length) return;
    if (!HAS_IO) { els.forEach(fn); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); fn(e.target); } });
    }, opts || { threshold: 0.12 });
    els.forEach(function (el) { io.observe(el); });
  }
  function initReveal() {
    var els = $$(".rv");
    if (RM) { els.forEach(function (el) { el.classList.add("in"); }); return; }
    once(els, function (el) { el.classList.add("in"); }, { threshold: 0.08, rootMargin: "0px 0px -5% 0px" });
  }
  function initBars() {
    var els = $$(".bars");
    if (RM) { els.forEach(function (el) { el.classList.add("go"); }); return; }
    once(els, function (el) { el.classList.add("go"); }, { threshold: 0.25 });
  }
  function initTokens() {
    $$(".tokens").forEach(function (row) {
      $$("i", row).forEach(function (t, i) { t.style.animationDelay = (row.classList.contains("tokens-gate") ? 0.45 : 0) + i * 0.035 + "s"; });
    });
    if (RM) { $$(".tokens-band").forEach(function (r) { r.classList.add("filled"); }); return; }
    once($$(".tokens-band"), function (r) { r.classList.add("filled"); }, { threshold: 0.6 });
  }

  /* ------------------------------------------------------------ scroll: cover, top bar, rail, progress, scroll spy */
  function initScroll() {
    var cover = $("#top"), coverIn = $("#coverIn"), cue = $(".cue:not(.cue-in)", cover);
    var topbar = $("#topbar"), rail = $("#rail"), prog = $("#prog");
    var tocEls = $$("[data-toc]");
    var navLinks = $$("#nav a");
    var panelLinks = $$("#tocPanel a");

    /* build the rail from [data-toc] */
    var railLinks = [];
    if (rail) {
      tocEls.forEach(function (el) {
        var a = doc.createElement("a");
        a.href = el.getAttribute("data-toc-href") || "#" + el.id;
        a.textContent = el.getAttribute("data-toc");
        a.className = el.hasAttribute("data-sub") ? "sb" : "ch";
        rail.appendChild(a);
        railLinks.push(a);
      });
    }

    var coverH = 0, docH = 0, vh = 0, tops = [], recede = true;
    function measure() {
      vh = window.innerHeight;
      coverH = cover ? cover.offsetHeight : 0;
      /* side by side, or a stacked cover that fits the screen: the cover recedes as the page scrolls.
         A tall stacked cover (phones) stays put, so its visual is never seen only while fading. */
      recede = window.innerWidth > 860 || coverH <= vh * 1.1;
      if (!recede && coverIn) { coverIn.style.opacity = ""; coverIn.style.transform = ""; }
      docH = Math.max(doc.body.scrollHeight, root.scrollHeight);
      var y = window.pageYOffset;
      tops = tocEls.map(function (el) { return el.getBoundingClientRect().top + y; });
    }
    var active = -1, ticking = false;
    function frame() {
      ticking = false;
      var y = window.pageYOffset;
      var onCover = y < coverH * 0.55;
      if (topbar) topbar.classList.toggle("cover-on", onCover);
      if (rail) rail.classList.toggle("cover-on", y < coverH * 0.8);
      if (cover && !RM) {
        var k = clamp(y / (coverH || 1), 0, 1);
        if (coverIn && recede) {
          coverIn.style.opacity = String(1 - k);
          coverIn.style.transform = k > 0 ? "translateY(" + (-48 * k).toFixed(1) + "px) scale(" + (1 - 0.03 * k).toFixed(4) + ")" : "";
        }
        if (cue) cue.style.opacity = String(clamp(1 - 2.2 * k, 0, 1));
        cover.classList.toggle("cue-on", k < 0.25);
      }
      if (prog) prog.style.transform = "scaleX(" + clamp(y / Math.max(1, docH - vh), 0, 1).toFixed(4) + ")";
      /* scroll spy: the last entry whose top is above 38% of the viewport */
      var line = y + vh * 0.38, idx = -1;
      for (var i = 0; i < tops.length; i++) if (tops[i] <= line) idx = i;
      if (idx !== active) {
        active = idx;
        var el = tocEls[idx] || null;
        var sec = el ? (el.tagName === "SECTION" ? el : el.closest("section")) : null;
        var secId = sec ? sec.id : "";
        railLinks.forEach(function (a, i) {
          a.classList.toggle("on", i === idx);
          a.classList.toggle("in-ch", !!sec && i !== idx && tocEls[i] === sec);
        });
        navLinks.forEach(function (a) {
          var hit = a.getAttribute("data-nav") === secId;
          a.classList.toggle("on", hit);
          if (hit) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
        });
        panelLinks.forEach(function (a) { a.classList.toggle("on", (a.getAttribute("data-sec") || a.getAttribute("href").slice(1)) === secId); });
        if (rail && railLinks[idx]) {
          var r = railLinks[idx];
          if (r.offsetTop < rail.scrollTop || r.offsetTop > rail.scrollTop + rail.clientHeight - 40) rail.scrollTop = r.offsetTop - 40;
        }
      }
    }
    function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
    var rmT = null;
    function remeasure() { clearTimeout(rmT); rmT = setTimeout(function () { measure(); frame(); }, 120); }
    measure();
    frame();
    on(window, "scroll", onScroll, { passive: true });
    on(window, "resize", remeasure);
    on(window, "load", remeasure);
    if ("ResizeObserver" in window) new ResizeObserver(remeasure).observe(doc.body);
  }
})();
