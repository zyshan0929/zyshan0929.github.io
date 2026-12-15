/* SPDX-FileCopyrightText: Copyright (c) 2026 NVIDIA CORPORATION & AFFILIATES. All rights reserved.
 * SPDX-License-Identifier: Apache-2.0
 */

/* ==========================================================================
   Cosmos-Latent-Policy · Cyber-Motion & Floating Transition Engine (v2)
   Integrated 2026-11-23 from CyberFX, an earlier page by the same author. Changes from that file:
   - no remote media fallback: every asset stays same-origin (the page is self-contained,
     works offline);
   - inline token pills wrap text nodes only (the innerHTML rewrite broke img alt attributes);
   - data-source meters are computed from the counts printed on the page (1.09M / 0.16M / 1.59M);
   - effects are skipped when the reader prefers reduced motion.
   ========================================================================== */
(function () {
  "use strict";

  var REDUCED = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  function onReady(fn) {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", fn);
    } else {
      fn();
    }
  }

  onReady(function () {
    if (!REDUCED) initLatentCanvas();
    initInlineTokenPills();
    initDataPodsAndMeters();
    initMaskCellDelays();
    initFloatingStageMorph();
    initScrollStepSpotlight();
    if (!REDUCED) initCursorSpotlightAndTilt();
    initHudController();
  });

  /* ------------------------------------------------------------------------
     2. Ambient Latent Space Background Canvas (#latentCanvas)
     ------------------------------------------------------------------------ */
  function initLatentCanvas() {
    var canvas = document.createElement("canvas");
    canvas.id = "latentCanvas";
    canvas.setAttribute("aria-hidden", "true");
    document.body.insertBefore(canvas, document.body.firstChild);

    var ctx = canvas.getContext("2d");
    if (!ctx) return;

    var w = 0, h = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);
    var particles = [];
    var COUNT = 40;

    function resize() {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener("resize", resize);

    for (var i = 0; i < COUNT; i++) {
      particles.push({
        x: Math.random() * 1920,
        y: Math.random() * 1200,
        z: 0.3 + Math.random() * 0.9,
        vx: (Math.random() - 0.5) * 0.22,
        vy: -0.12 - Math.random() * 0.25,
        size: 1.6 + Math.random() * 2.2,
        green: Math.random() > 0.22
      });
    }

    var lastScrollY = window.pageYOffset || 0;
    var scrollVel = 0;
    window.addEventListener("scroll", function () {
      var y = window.pageYOffset || 0;
      scrollVel = Math.max(-18, Math.min(18, (y - lastScrollY) * 0.18));
      lastScrollY = y;
    }, { passive: true });

    function render() {
      if (!document.documentElement.classList.contains("fx-off")) {
        ctx.clearRect(0, 0, w, h);
        scrollVel *= 0.9;

        for (var i = 0; i < particles.length; i++) {
          var p = particles[i];
          p.x += p.vx * p.z;
          p.y += (p.vy - scrollVel * 0.15) * p.z;

          if (p.y < -20) p.y = h + 20;
          if (p.y > h + 20) p.y = -20;
          if (p.x < -20) p.x = w + 20;
          if (p.x > w + 20) p.x = -20;

          var alpha = 0.17 * p.z;
          ctx.fillStyle = p.green
            ? "rgba(180, 236, 85, " + alpha.toFixed(3) + ")"
            : "rgba(229, 182, 105, " + (alpha * 0.8).toFixed(3) + ")";

          var s = p.size * p.z;
          ctx.fillRect(p.x - s * 0.5, p.y - s * 0.5, s, s);

          for (var j = i + 1; j < particles.length; j++) {
            var q = particles[j];
            var dx = p.x - q.x;
            var dy = p.y - q.y;
            var dist2 = dx * dx + dy * dy;
            if (dist2 < 16500) {
              var lineAlpha = (1 - dist2 / 16500) * 0.058 * Math.min(p.z, q.z);
              ctx.strokeStyle = "rgba(180, 236, 85, " + lineAlpha.toFixed(4) + ")";
              ctx.lineWidth = 0.8;
              ctx.beginPath();
              ctx.moveTo(p.x, p.y);
              ctx.lineTo(q.x, q.y);
              ctx.stroke();
            }
          }
        }
      }
      requestAnimationFrame(render);
    }
    requestAnimationFrame(render);
  }

  /* ------------------------------------------------------------------------
     3. Inline Technical Entity Pills inside 2.1, 2.3, 2.4 Steps
     ------------------------------------------------------------------------ */
  function initInlineTokenPills() {
    if (document.querySelector(".tok-pill")) return;
    var terms = [
      "robot-state token",
      "16 noisy action tokens",
      "visual and query states",
      "flow-matching action loss",
      "10 Euler steps",
      "2.84M video clips",
      "203k robot episodes",
      "9 embodiments",
      "conditioning states",
      "query states alone"
    ];
    var esc = function (t) { return t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); };
    var re = new RegExp("(" + terms.map(esc).join("|") + ")", "g");
    var items = document.querySelectorAll(".steps > li");
    Array.prototype.forEach.call(items, function (li) {
      /* walk text nodes only, so attributes (alt, aria-label, title) are never touched */
      var walker = document.createTreeWalker(li, NodeFilter.SHOW_TEXT, null), nodes = [], n;
      while ((n = walker.nextNode())) { re.lastIndex = 0; if (re.test(n.nodeValue)) nodes.push(n); }
      nodes.forEach(function (node) {
        var parts = node.nodeValue.split(re), frag = document.createDocumentFragment();
        parts.forEach(function (part, k) {
          if (!part) return;
          if (k % 2 === 1) { var sp = document.createElement("span"); sp.className = "tok-pill"; sp.textContent = part; frag.appendChild(sp); }
          else frag.appendChild(document.createTextNode(part));
        });
        node.parentNode.replaceChild(frag, node);
      });
    });
  }

  /* ------------------------------------------------------------------------
     4. 2.4 Training Data Pods & Animated Proportional Meters
     ------------------------------------------------------------------------ */
  function initDataPodsAndMeters() {
    var tags = [
      "STAGE 1 · CORPUS",
      "CURATION PIPELINE",
      "STAGE 2 · MIDTRAIN",
      "EVAL HYGIENE"
    ];
    var dataSteps = document.querySelectorAll("#data .steps-2 > li");
    Array.prototype.forEach.call(dataSteps, function (li, idx) {
      if (tags[idx] && !li.hasAttribute("data-pod-tag")) {
        li.setAttribute("data-pod-tag", tags[idx]);
      }
    });

    if (document.querySelector("#data .sources .src-bar")) return;
    var sources = document.querySelectorAll("#data .sources > p");
    /* shares from the counts printed on the page (e.g. "1.09M web clips"), never hard-coded */
    var counts = Array.prototype.map.call(sources, function (p) { var m = /([\d.]+)\s*M/.exec(p.textContent || ""); return m ? parseFloat(m[1]) : 0; });
    var total = counts.reduce(function (a, b) { return a + b; }, 0);
    var pcts = counts.map(function (c) { return total ? (100 * c / total).toFixed(1) + "%" : "0%"; });
    Array.prototype.forEach.call(sources, function (p, idx) {
      var bar = document.createElement("span");
      bar.className = "src-bar";
      bar.setAttribute("aria-hidden", "true");
      var fill = document.createElement("span");
      fill.className = "src-fill";
      fill.style.setProperty("--pct", pcts[idx] || "40%");
      bar.appendChild(fill);
      p.appendChild(bar);
    });
  }

  /* ------------------------------------------------------------------------
     5. 2.2 Attention Mask Diagonal Wave Cascade Delays
     ------------------------------------------------------------------------ */
  function initMaskCellDelays() {
    var svgs = document.querySelectorAll(".mask-svg");
    Array.prototype.forEach.call(svgs, function (svg) {
      var rects = svg.querySelectorAll("rect:not(.qband)");
      Array.prototype.forEach.call(rects, function (r) {
        var x = parseFloat(r.getAttribute("x")) || 0;
        var y = parseFloat(r.getAttribute("y")) || 0;
        var diag = ((x - 80) + (y - 48)) / 520;
        var delay = Math.max(0, Math.min(0.42, diag * 0.34));
        r.style.setProperty("--cell-delay", delay.toFixed(3) + "s");
      });
    });
  }

  /* ------------------------------------------------------------------------
     6. 3D Floating Hologram Stage Switcher (1.3, 2.2, and 3.1/3.2/3.3 Browsers)
     ------------------------------------------------------------------------ */
  function triggerMorphEffect(el) {
    if (!el) return;
    el.classList.remove("stage-morphing");
    void el.offsetWidth;
    el.classList.add("stage-morphing");

    var activePanel = el.querySelector(".mask-panel.on");
    if (activePanel) {
      var rects = activePanel.querySelectorAll("rect:not(.qband)");
      Array.prototype.forEach.call(rects, function (r) {
        r.style.animation = "none";
        void r.offsetWidth;
        r.style.animation = "";
      });
    }
  }

  function triggerFloatSwap(el) {
    if (!el) return;
    el.classList.remove("stage-floating-swap");
    void el.offsetWidth;
    el.classList.add("stage-floating-swap");
  }

  function initFloatingStageMorph() {
    var gwFig = document.getElementById("gwFig");
    var maskBox = document.querySelector("[data-mask]");
    var stageTabs = document.querySelectorAll(
      '#gwFig [role="tab"], [data-mask] [role="tab"]'
    );
    Array.prototype.forEach.call(stageTabs, function (tab) {
      tab.addEventListener("click", function () {
        triggerMorphEffect(gwFig);
        triggerMorphEffect(maskBox);
      });
    });

    // 3.1 Comparison Browser & 3.3 SimplerEnv Browser Floating Swap
    var browsers = document.querySelectorAll("[data-browser], [data-sim]");
    Array.prototype.forEach.call(browsers, function (br) {
      var stage = br.querySelector(".tri-stage, .sim-stage");
      var triggers = br.querySelectorAll('.thumb, .seg [role="tab"], [data-act="prev"], [data-act="next"]');
      Array.prototype.forEach.call(triggers, function (btn) {
        btn.addEventListener("click", function () {
          triggerFloatSwap(stage);
        });
      });
    });

    // 3.2 Benchmark Table Switcher Floating Swap
    var benchSeg = document.querySelector(".bench-seg");
    if (benchSeg) {
      var t1Wrap = document.querySelector(".t1") ? document.querySelector(".t1").closest(".tbl-wrap") : null;
      var bTabs = benchSeg.querySelectorAll('[role="tab"]');
      Array.prototype.forEach.call(bTabs, function (tab) {
        tab.addEventListener("click", function () {
          triggerFloatSwap(t1Wrap);
        });
      });
    }
  }

  /* ------------------------------------------------------------------------
     7. Scroll-Driven Active Step Spotlight & Synchronized Right-Bento Highlighting
     ------------------------------------------------------------------------ */
  function initScrollStepSpotlight() {
    // Map step index (0..3) to corresponding .facts > div index (0..3)
    // In 2.1: step 0 -> Frozen (3), step 1 -> 256 (0), step 2 -> 62.5k (2), step 3 -> 1.05M (1)
    // In 2.3: step 0 ("Drop the generator") -> 9B / 16B (3), step 1 ("Attach an action expert") -> 1.3B (0) & 16 (1), step 3 ("Act in one pass") -> 10 Euler steps (2)
    var map21 = [[3], [0], [2], [1]];
    var map23 = [[3], [0, 1], [3], [2]];

    function syncFacts(blk, activeIdx) {
      if (!blk) return;
      var factCells = blk.querySelectorAll(".facts > div");
      if (!factCells.length) return;
      var map = blk.id === "stage2" ? map23 : map21;
      var targets = (activeIdx >= 0 && map[activeIdx]) ? map[activeIdx] : [];
      Array.prototype.forEach.call(factCells, function (cell, i) {
        cell.classList.toggle("fact-linked", targets.indexOf(i) >= 0);
      });
    }

    var lists = document.querySelectorAll(".steps:not(.steps-2)");
    Array.prototype.forEach.call(lists, function (ol) {
      var blk = ol.closest(".blk");
      var lis = ol.querySelectorAll("li");
      Array.prototype.forEach.call(lis, function (li, idx) {
        li.addEventListener("pointerenter", function () {
          syncFacts(blk, idx);
        });
        li.addEventListener("pointerleave", function () {
          updateActiveStep();
        });
      });
    });

    function updateActiveStep() {
      var vh = window.innerHeight;
      var targetY = vh * 0.44;

      Array.prototype.forEach.call(lists, function (ol) {
        var blk = ol.closest(".blk");
        var lis = ol.querySelectorAll("li");
        var best = null;
        var bestIdx = -1;
        var bestDist = Infinity;
        Array.prototype.forEach.call(lis, function (li, idx) {
          var rect = li.getBoundingClientRect();
          var center = rect.top + rect.height * 0.5;
          var dist = Math.abs(center - targetY);
          if (rect.bottom > vh * 0.15 && rect.top < vh * 0.85 && dist < bestDist) {
            bestDist = dist;
            best = li;
            bestIdx = idx;
          }
        });
        Array.prototype.forEach.call(lis, function (li) {
          li.classList.toggle("step-active", li === best);
        });
        syncFacts(blk, bestIdx);
      });
    }

    window.addEventListener("scroll", updateActiveStep, { passive: true });
    window.addEventListener("resize", updateActiveStep);
    updateActiveStep();
  }

  /* ------------------------------------------------------------------------
     8. Cursor Radial Spotlight & Subtle 3D Tilt on Bento Cards
     ------------------------------------------------------------------------ */
  function initCursorSpotlightAndTilt() {
    var selector = [
      ".steps > li",
      ".facts",
      ".fcard",
      ".route",
      ".cc",
      ".gw",
      ".mask-fig",
      ".sm",
      ".jump"
    ].join(", ");

    var cards = document.querySelectorAll(selector);
    Array.prototype.forEach.call(cards, function (card) {
      card.addEventListener("pointermove", function (e) {
        var rect = card.getBoundingClientRect();
        var x = e.clientX - rect.left;
        var y = e.clientY - rect.top;
        card.style.setProperty("--mx", x.toFixed(1) + "px");
        card.style.setProperty("--my", y.toFixed(1) + "px");

        var nx = (x / Math.max(1, rect.width)) - 0.5;
        var ny = (y / Math.max(1, rect.height)) - 0.5;
        card.style.setProperty("--rx", (-ny * 4.2).toFixed(2) + "deg");
        card.style.setProperty("--ry", (nx * 4.2).toFixed(2) + "deg");
      });

      card.addEventListener("pointerleave", function () {
        card.style.setProperty("--rx", "0deg");
        card.style.setProperty("--ry", "0deg");
      });
    });
  }

  /* ------------------------------------------------------------------------
     9. "Fancy Visual" toggle + default Stage 1/2 morph
     The Stage 1/2 morph runs by itself (every 2.4 s) while the 1.3 gateway figure or the 2.2 mask is on screen.
     It never scrolls the page, pauses for 12 s after the reader picks a stage tab, and stops when the effects are
     off or the reader prefers reduced motion. The old "2.3 / 2.4" jump button is gone (the contents rail links there).
     ------------------------------------------------------------------------ */
  function initHudController() {
    var hud = document.createElement("div");
    hud.className = "fx-hud";
    hud.setAttribute("role", "region");
    hud.setAttribute("aria-label", "Visual effects");
    hud.innerHTML = '<button type="button" id="fxToggleBtn" class="active" aria-pressed="true" title="Turn the fancy visual effects on or off">' +
      '<span class="fx-dot"></span><span>Fancy Visual: ON</span></button>';
    document.body.appendChild(hud);

    var toggleBtn = document.getElementById("fxToggleBtn");
    toggleBtn.addEventListener("click", function () {
      var off = document.documentElement.classList.toggle("fx-off");
      toggleBtn.classList.toggle("active", !off);
      toggleBtn.setAttribute("aria-pressed", off ? "false" : "true");
      toggleBtn.querySelector("span:last-child").textContent = off ? "Fancy Visual: OFF" : "Fancy Visual: ON";
    });

    /* default Stage 1/2 morph */
    var gtab1 = document.getElementById("gtab1"), gtab2 = document.getElementById("gtab2");
    if (!gtab1 || !gtab2 || REDUCED) return;
    var targets = [document.getElementById("gwFig"), document.querySelector("[data-mask]")].filter(Boolean);
    var visible = 0, auto = false, pausedUntil = 0;
    function flip() {
      if (document.documentElement.classList.contains("fx-off") || document.hidden) return;
      if (!visible || Date.now() < pausedUntil) return;
      var isStage1 = gtab1.getAttribute("aria-selected") === "true";
      auto = true;
      (isStage1 ? gtab2 : gtab1).click();
      auto = false;
    }
    /* a reader's own tab choice pauses the auto-flip */
    Array.prototype.forEach.call(document.querySelectorAll('#gwFig [role="tab"], [data-mask] [role="tab"]'), function (t) {
      t.addEventListener("click", function () { if (!auto) pausedUntil = Date.now() + 12000; });
    });
    if ("IntersectionObserver" in window) {
      var seen = new Map();
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { seen.set(e.target, e.isIntersecting); });
        visible = 0; seen.forEach(function (v) { if (v) visible++; });
      }, { threshold: 0.35 });
      targets.forEach(function (t) { io.observe(t); });
    } else visible = 1;
    setInterval(flip, 2400);
  }
})();

