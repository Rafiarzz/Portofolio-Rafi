/* ==========================================================================
   PORTOFOLIO RAFI ARZAKI: script utama
   Bagian: konfigurasi · utilitas · tema · navigasi · parallax · hero canvas
           · reveal & counter · timeline · viewer dokumentasi · sertifikasi
           · kontak · musik
   ========================================================================== */
(function () {
  "use strict";

  /* ---------- Konfigurasi ---------- */
  // Isi dengan lagu sendiri jika ingin, contoh: "assets/audio/background.mp3".
  // Dibiarkan kosong = memakai musik generatif bawaan (music.js).
  var MUSIC_FILE = "assets/audio/music.mp3";

  /* ---------- Utilitas ---------- */
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var root = document.documentElement;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };

  var toastEl = $("#toast"), toastTimer;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("is-on"); }, 2600);
  }

  /* ---------- Tema terang / gelap ---------- */
  var themeBtn = $("#theme-toggle");
  var themeMeta = $('meta[name="theme-color"]');

  function applyTheme(theme, persist) {
    root.dataset.theme = theme;
    themeBtn.setAttribute("aria-label", theme === "dark" ? "Ganti ke mode terang" : "Ganti ke mode gelap");
    if (themeMeta) themeMeta.setAttribute("content", theme === "dark" ? "#041220" : "#f4f7fa");
    if (persist) store.set("ra-theme", theme);
    window.dispatchEvent(new CustomEvent("themechange", { detail: theme }));
  }

  themeBtn.addEventListener("click", function () {
    root.classList.add("theme-anim");
    applyTheme(root.dataset.theme === "dark" ? "light" : "dark", true);
    setTimeout(function () { root.classList.remove("theme-anim"); }, 650);
  });

  // Ikuti pengaturan sistem selama pengunjung belum memilih sendiri
  var mq = window.matchMedia("(prefers-color-scheme: light)");
  var onSystemTheme = function (e) { if (!store.get("ra-theme")) applyTheme(e.matches ? "light" : "dark", false); };
  if (mq.addEventListener) mq.addEventListener("change", onSystemTheme);
  applyTheme(root.dataset.theme, false);

  /* ---------- Navigasi ---------- */
  var nav = $("#nav"), progress = $("#scroll-progress"), toTop = $("#to-top");
  toTop.addEventListener("click", function () {
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    var h = document.getElementById("home"); if (h) h.focus({ preventScroll: true });
  });
  var menuBtn = $("#menu-toggle"), navLinks = $("#nav-links");

  function setMenu(open) {
    navLinks.classList.toggle("is-open", open);
    menuBtn.setAttribute("aria-expanded", String(open));
    menuBtn.setAttribute("aria-label", open ? "Tutup menu" : "Buka menu");
  }
  menuBtn.addEventListener("click", function () { setMenu(!navLinks.classList.contains("is-open")); });
  $$("a", navLinks).forEach(function (a) { a.addEventListener("click", function () { setMenu(false); }); });
  window.addEventListener("keydown", function (e) { if (e.key === "Escape") setMenu(false); });
  window.addEventListener("resize", function () { if (window.innerWidth > 920) setMenu(false); });

  // Tautan aktif sesuai seksi yang sedang dibaca
  var linkMap = {};
  $$("a", navLinks).forEach(function (a) { linkMap[a.getAttribute("href").slice(1)] = a; });
  var spy = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      Object.keys(linkMap).forEach(function (k) { linkMap[k].classList.toggle("is-active", k === en.target.id); });
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  Object.keys(linkMap).forEach(function (id) { var s = document.getElementById(id); if (s) spy.observe(s); });

  /* ---------- Parallax (scroll + pointer) ---------- */
  var Parallax = (function () {
    var items = [], tx = 0, ty = 0, cx = 0, cy = 0, raf = 0;

    function collect() {
      $$("[data-parallax],[data-depth],[data-parallax-x]").forEach(function (el) {
        items.push({
          el: el,
          sp: parseFloat(el.dataset.parallax) || 0,
          spx: parseFloat(el.dataset.parallaxX) || 0,
          depth: parseFloat(el.dataset.depth) || 0,
          mid: 0, on: true
        });
      });
    }

    function measure() {
      var y = window.scrollY;
      items.forEach(function (it) {
        var prev = it.el.style.transform;
        it.el.style.transform = "none";
        var r = it.el.getBoundingClientRect();
        it.mid = r.top + y + r.height / 2;
        it.el.style.transform = prev;
      });
    }

    function render() {
      if (reduceMotion) return;
      var y = window.scrollY, half = window.innerHeight / 2;
      for (var i = 0; i < items.length; i++) {
        var it = items[i];
        if (!it.on) continue;
        var off = y + half - it.mid;
        var px = cx * it.depth + off * it.spx;
        var py = cy * it.depth + off * it.sp;
        it.el.style.transform = "translate3d(" + px.toFixed(2) + "px," + py.toFixed(2) + "px,0)";
      }
    }

    function loop() {
      raf = 0;
      cx += (tx - cx) * 0.08;
      cy += (ty - cy) * 0.08;
      render();
      if (Math.abs(tx - cx) > 0.001 || Math.abs(ty - cy) > 0.001) raf = requestAnimationFrame(loop);
    }

    function init() {
      if (reduceMotion) return;
      collect();
      measure();
      var vis = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          for (var i = 0; i < items.length; i++) if (items[i].el === en.target) items[i].on = en.isIntersecting;
        });
      }, { rootMargin: "25% 0px 25% 0px" });
      items.forEach(function (it) { vis.observe(it.el); });

      window.addEventListener("pointermove", function (e) {
        if (e.pointerType === "touch") return;
        tx = (e.clientX / window.innerWidth - 0.5) * 2;
        ty = (e.clientY / window.innerHeight - 0.5) * 2;
        if (!raf) raf = requestAnimationFrame(loop);
      }, { passive: true });
      render();
    }

    return { init: init, measure: measure, render: render };
  })();

  /* ---------- Scroll handler terpusat ---------- */
  var timeline = $("#timeline"), tlItems = $$(".timeline-item", timeline);
  var ticking = false;

  function updateTimeline() {
    var r = timeline.getBoundingClientRect(), mark = window.innerHeight * 0.62;
    timeline.style.setProperty("--fill", clamp((mark - r.top) / r.height, 0, 1).toFixed(4));
    tlItems.forEach(function (it) {
      var d = $(".dot", it).getBoundingClientRect();
      it.classList.toggle("is-reached", d.top < mark);
    });
  }

  function onFrame() {
    ticking = false;
    var y = window.scrollY, max = root.scrollHeight - window.innerHeight;
    nav.classList.toggle("is-scrolled", y > 10);
    var ratio = max > 0 ? y / max : 0;
    progress.style.transform = "scaleX(" + ratio.toFixed(4) + ")";
    toTop.classList.toggle("is-visible", y > 500);
    toTop.style.setProperty("--p", ratio.toFixed(4));
    updateTimeline();
    Parallax.render();
  }
  window.addEventListener("scroll", function () {
    if (!ticking) { ticking = true; requestAnimationFrame(onFrame); }
  }, { passive: true });

  var resizeTimer;
  function relayout() {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () { Parallax.measure(); onFrame(); }, 120);
  }
  window.addEventListener("resize", relayout);
  window.addEventListener("load", relayout);
  if (window.ResizeObserver) new ResizeObserver(relayout).observe(document.body);

  /* ---------- Hero: pola radiasi antena yang berputar ---------- */
  var Hero = (function () {
    var canvas = $("#pattern"), azEl = $("#az-readout"), hero = $("#home");
    var ctx = canvas.getContext("2d");
    var W = 0, H = 0, colors = {}, running = false, start = performance.now(), frameN = 0;

    function readColors() {
      var cs = getComputedStyle(root);
      var get = function (n) { return cs.getPropertyValue(n).trim(); };
      colors = {
        accent: get("--accent"), accent2: get("--accent-2"), line: get("--line-strong"),
        faint: get("--line"), mute: get("--text-mute"), glow: parseFloat(get("--canvas-glow")) || 0
      };
    }

    function rgba(hex, a) {
      var h = hex.replace("#", "");
      if (h.length === 3) h = h.split("").map(function (c) { return c + c; }).join("");
      var n = parseInt(h, 16);
      return "rgba(" + (n >> 16 & 255) + "," + (n >> 8 & 255) + "," + (n & 255) + "," + a + ")";
    }

    function resize() {
      var r = canvas.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
      W = r.width; H = r.height;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    // Gain relatif: lobus utama sempit, side lobe, dan back lobe kecil (mirip antena Yagi)
    function gain(phi) {
      phi = Math.atan2(Math.sin(phi), Math.cos(phi));
      var a = Math.abs(phi);
      var main = Math.exp(-Math.pow(a / 0.5, 2));
      var s1 = 0.2 * Math.exp(-Math.pow((a - 0.95) / 0.2, 2));
      var s2 = 0.12 * Math.exp(-Math.pow((a - 1.9) / 0.25, 2));
      var back = 0.16 * Math.exp(-Math.pow((a - Math.PI) / 0.35, 2));
      return Math.min(1, 0.05 + main + s1 + s2 + back);
    }

    var P = function (cx, cy, r, th) { return [cx + r * Math.sin(th), cy - r * Math.cos(th)]; };

    function draw(now, staticMode) {
      var t = staticMode ? 3 : (now - start) / 1000;
      var S = Math.min(W, H), cx = W / 2, cy = H / 2;
      var R0 = S * 0.255, R1 = S * 0.425;
      var intro = staticMode ? 1 : clamp((t - 0.6) / 1.7, 0, 1);
      intro = 1 - Math.pow(1 - intro, 3);
      var bore = window.scrollY * 0.0042 + (staticMode ? 0.5 : 0.3 * Math.sin(t * 0.4));
      var sweep = staticMode ? 0.7 : t * 0.9;
      var i, th;

      ctx.clearRect(0, 0, W, H);

      // Cincin dan sumbu
      ctx.lineWidth = 1;
      ctx.strokeStyle = colors.faint;
      for (i = 0; i <= 3; i++) {
        ctx.beginPath(); ctx.arc(cx, cy, R0 + (R1 - R0) * i / 3, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.strokeStyle = colors.faint;
      for (i = 0; i < 4; i++) {
        var a = P(cx, cy, R0, i * Math.PI / 2), b = P(cx, cy, R1 + 6, i * Math.PI / 2);
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      }
      ctx.strokeStyle = colors.line;
      for (i = 0; i < 72; i++) {
        th = i * Math.PI / 36;
        var len = i % 6 === 0 ? 9 : 4;
        var p1 = P(cx, cy, R1, th), p2 = P(cx, cy, R1 + len, th);
        ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.stroke();
      }
      ctx.fillStyle = colors.mute;
      ctx.font = "500 " + Math.max(9, S * 0.021) + "px 'JetBrains Mono', ui-monospace, monospace";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ["0°", "90°", "180°", "270°"].forEach(function (lb, k) {
        var q = P(cx, cy, R1 + S * 0.04, k * Math.PI / 2);
        ctx.fillText(lb, q[0], q[1]);
      });

      // Bayangan sapuan (radar)
      for (i = 0; i < 28; i++) {
        var a0 = sweep - (i + 1) * 0.018 - Math.PI / 2, a1 = sweep - i * 0.018 - Math.PI / 2;
        ctx.beginPath();
        ctx.arc(cx, cy, R1, a0, a1); ctx.arc(cx, cy, R0, a1, a0, true); ctx.closePath();
        ctx.fillStyle = rgba(colors.accent, (1 - i / 28) * 0.16 * intro);
        ctx.fill();
      }
      var s0 = P(cx, cy, R0, sweep), s1 = P(cx, cy, R1, sweep);
      ctx.strokeStyle = rgba(colors.accent, 0.8 * intro); ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(s0[0], s0[1]); ctx.lineTo(s1[0], s1[1]); ctx.stroke();

      // Pola radiasi
      var radius = function (theta) { return R0 + (R1 - R0) * gain(theta - bore) * intro; };
      ctx.beginPath();
      for (i = 0; i <= 180; i++) {
        th = i / 180 * Math.PI * 2;
        var pt = P(cx, cy, radius(th), th);
        if (i === 0) ctx.moveTo(pt[0], pt[1]); else ctx.lineTo(pt[0], pt[1]);
      }
      ctx.closePath();
      var grad = ctx.createRadialGradient(cx, cy, R0, cx, cy, R1);
      grad.addColorStop(0, rgba(colors.accent, 0.3));
      grad.addColorStop(1, rgba(colors.accent, 0.05));
      ctx.fillStyle = grad; ctx.fill();
      ctx.lineWidth = 1.8; ctx.strokeStyle = colors.accent;
      if (colors.glow) { ctx.shadowColor = colors.accent; ctx.shadowBlur = 14; }
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Titik pengukuran setiap 15° menyala saat dilewati sapuan
      for (i = 0; i < 24; i++) {
        th = i * Math.PI / 12;
        var d = ((sweep - th) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
        var lit = staticMode ? 0.2 : Math.exp(-d * 1.1);
        var q = P(cx, cy, radius(th), th);
        ctx.beginPath(); ctx.arc(q[0], q[1], 2 + lit * 3, 0, Math.PI * 2);
        ctx.fillStyle = rgba(colors.accent, (0.3 + 0.7 * lit) * clamp(intro * 1.5, 0, 1));
        if (colors.glow && lit > 0.4) { ctx.shadowColor = colors.accent; ctx.shadowBlur = 10; }
        ctx.fill(); ctx.shadowBlur = 0;
      }

      // Readout azimuth
      if (azEl && frameN++ % 4 === 0) {
        var deg = Math.floor((sweep * 180 / Math.PI) % 360);
        azEl.textContent = ("00" + deg).slice(-3) + "°";
      }
    }

    function loop(now) {
      if (!running) return;
      draw(now, false);
      requestAnimationFrame(loop);
    }

    function setRunning(on) {
      if (reduceMotion || on === running) return;
      running = on;
      if (on) requestAnimationFrame(loop);
    }

    function init() {
      readColors(); resize();
      if (reduceMotion) { draw(0, true); }
      else {
        new IntersectionObserver(function (e) { setRunning(e[0].isIntersecting); }).observe(hero);
        setRunning(true);
      }
      window.addEventListener("resize", function () { resize(); if (reduceMotion) draw(0, true); });
      window.addEventListener("themechange", function () { readColors(); if (reduceMotion) draw(0, true); });
      if (reduceMotion) window.addEventListener("scroll", function () { draw(0, true); }, { passive: true });
    }
    return { init: init };
  })();

  /* ---------- Reveal, counter, meter ---------- */
  (function () {
    var els = $$(".reveal");
    if (reduceMotion || !("IntersectionObserver" in window)) {
      els.forEach(function (el) { el.classList.add("is-visible"); });
    } else {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { en.target.classList.add("is-visible"); io.unobserve(en.target); }
        });
      }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
      els.forEach(function (el) {
        var sibs = Array.prototype.filter.call(el.parentElement.children, function (c) { return c.classList.contains("reveal"); });
        el.style.setProperty("--d", (Math.min(sibs.indexOf(el), 5) * 0.08).toFixed(2) + "s");
        io.observe(el);
      });
    }

    // Counter animasi
    function count(el) {
      var target = parseFloat(el.dataset.count), dec = parseInt(el.dataset.decimals || "0", 10);
      if (reduceMotion) { el.textContent = target.toFixed(dec); return; }
      var t0 = performance.now(), dur = 1500;
      (function step(now) {
        var k = clamp((now - t0) / dur, 0, 1), e = 1 - Math.pow(1 - k, 3);
        el.textContent = (target * e).toFixed(dec);
        if (k < 1) requestAnimationFrame(step);
      })(t0);
    }
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { count(en.target); cio.unobserve(en.target); }
      });
    }, { threshold: 0.6 });
    $$("[data-count]").forEach(function (el) { cio.observe(el); });
  })();

  /* ---------- Viewer dokumentasi (project + sertifikat) ---------- */
  var Viewer = (function () {
    var dlg = $("#viewer"), stage = $("#viewer-stage"), thumbs = $("#viewer-thumbs");
    var countEl = $("#viewer-count"), prev = $("#viewer-prev"), next = $("#viewer-next");
    var kickerEl = $("#viewer-kicker"), titleEl = $("#viewer-title"), sumEl = $("#viewer-summary");
    var pointsEl = $("#viewer-points"), tagsEl = $("#viewer-tags"), capEl = $("#viewer-caption");
    var state = { ctx: null, docs: [], i: 0, opener: null };

    function el(tag, cls, text) {
      var n = document.createElement(tag);
      if (cls) n.className = cls;
      if (text != null) n.textContent = text;
      return n;
    }

    function tpl(id) {
      var t = document.getElementById(id);
      return t ? t.content.firstElementChild.cloneNode(true) : null;
    }

    function typeLabel(d) { return d.label || ({ image: "Foto", diagram: "Diagram", video: "Video" })[d.type] || "Dokumen"; }

    function makeThumb(doc, index, onClick) {
      var b = el("button", "doc-thumb");
      b.type = "button";
      b.dataset.label = typeLabel(doc);
      b.setAttribute("aria-label", "Buka " + typeLabel(doc).toLowerCase() + " " + (index + 1));
      if (doc.type === "image") {
        var im = el("img"); im.src = doc.thumb || doc.src; im.alt = ""; im.loading = "lazy"; b.appendChild(im);
      } else if (doc.type === "diagram") {
        var svg = tpl(doc.tpl);
        if (svg) { svg.setAttribute("aria-hidden", "true"); svg.removeAttribute("role"); svg.removeAttribute("aria-label"); b.appendChild(svg); }
      } else {
        b.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor" style="padding:22%"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>';
      }
      b.addEventListener("click", function () { onClick(index); });
      return b;
    }

    function fillList(node, items, tagName, build) {
      node.textContent = "";
      (items || []).forEach(function (x) { var n = el(tagName); build(n, x); node.appendChild(n); });
    }

    function show(i) {
      var n = state.docs.length;
      state.i = (i + n) % n;
      var doc = state.docs[state.i], ctx = state.ctx;

      stage.textContent = "";
      if (doc.type === "image") {
        var im = el("img"); im.src = doc.src; im.alt = doc.alt || doc.caption || ""; im.decoding = "async";
        stage.appendChild(im);
      } else if (doc.type === "diagram") {
        var wrap = el("div", "diagram"), svg = tpl(doc.tpl);
        if (svg) wrap.appendChild(svg);
        stage.appendChild(wrap);
      } else if (doc.type === "video") {
        if (/youtube\.com\/embed|youtube-nocookie\.com\/embed|player\.vimeo\.com/.test(doc.src)) {
          var fr = el("iframe"); fr.src = doc.src; fr.title = doc.caption || "Video dokumentasi";
          fr.allow = "accelerometer; autoplay; encrypted-media; picture-in-picture"; fr.allowFullscreen = true;
          stage.appendChild(fr);
        } else {
          var v = el("video"); v.src = doc.src; v.controls = true; v.playsInline = true; v.preload = "metadata";
          stage.appendChild(v);
        }
      }

      countEl.textContent = (state.i + 1) + " / " + n;
      $$(".doc-thumb", thumbs).forEach(function (t, k) { t.classList.toggle("is-current", k === state.i); });
      var cur = $$(".doc-thumb", thumbs)[state.i];
      if (cur && cur.scrollIntoView) cur.scrollIntoView({ block: "nearest", inline: "center" });

      // Panel info: judul proyek, atau judul dokumen (mode sertifikat)
      var perDoc = !!doc.title;
      titleEl.textContent = doc.title || ctx.title;
      sumEl.textContent = perDoc ? (doc.subtitle || "") : (ctx.summary || "");
      pointsEl.style.display = perDoc ? "none" : "";
      tagsEl.style.display = perDoc ? "none" : "";

      capEl.textContent = "";
      var head = el("b", null, typeLabel(doc) + " " + (state.i + 1) + " dari " + n);
      capEl.appendChild(head);
      capEl.appendChild(document.createTextNode(doc.caption || ""));
      if (doc.type === "image") {
        var a = el("a", null, "Buka ukuran penuh ↗");
        a.href = doc.src; a.target = "_blank"; a.rel = "noopener";
        capEl.appendChild(document.createElement("br")); capEl.appendChild(a);
      }

      var nx = state.docs[(state.i + 1) % n];
      if (nx && nx.type === "image") { var pre = new Image(); pre.src = nx.src; }
    }

    function open(ctx, index, opener) {
      state.ctx = ctx; state.docs = ctx.docs; state.opener = opener || null;
      kickerEl.textContent = ctx.kicker || "";
      kickerEl.style.display = ctx.kicker ? "" : "none";
      fillList(pointsEl, ctx.points, "li", function (n, x) { n.textContent = x; });
      fillList(tagsEl, ctx.tags, "span", function (n, x) { n.textContent = x; });

      thumbs.textContent = "";
      state.docs.forEach(function (d, k) { thumbs.appendChild(makeThumb(d, k, show)); });
      var multi = state.docs.length > 1;
      prev.style.visibility = next.style.visibility = multi ? "visible" : "hidden";
      thumbs.style.display = multi ? "" : "none";

      show(index || 0);
      if (!dlg.open) {
        if (typeof dlg.showModal === "function") dlg.showModal(); else dlg.setAttribute("open", "");
        root.classList.add("is-locked");
      }
    }

    function close() { if (dlg.open) dlg.close(); }

    dlg.addEventListener("close", function () {
      root.classList.remove("is-locked");
      stage.textContent = "";
      if (state.opener && state.opener.focus) state.opener.focus({ preventScroll: true });
    });
    dlg.addEventListener("click", function (e) { if (e.target === dlg) close(); });
    $("#viewer-close").addEventListener("click", close);
    prev.addEventListener("click", function () { show(state.i - 1); });
    next.addEventListener("click", function () { show(state.i + 1); });
    dlg.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") show(state.i - 1);
      if (e.key === "ArrowRight") show(state.i + 1);
    });

    // Geser (swipe) di layar sentuh
    var sx = null;
    stage.addEventListener("touchstart", function (e) { sx = e.changedTouches[0].clientX; }, { passive: true });
    stage.addEventListener("touchend", function (e) {
      if (sx == null) return;
      var dx = e.changedTouches[0].clientX - sx; sx = null;
      if (Math.abs(dx) > 50 && state.docs.length > 1) show(state.i + (dx < 0 ? 1 : -1));
    }, { passive: true });

    return { open: open, makeThumb: makeThumb };
  })();

  /* ---------- Project: strip dokumentasi + tombol buka ---------- */
  (function () {
    var data = window.PROJECTS || {};

    $$("[data-strip]").forEach(function (strip) {
      var id = strip.dataset.strip, p = data[id];
      if (!p) return;
      p.docs.slice(0, 4).forEach(function (d, k) {
        strip.appendChild(Viewer.makeThumb(d, k, function (index) { Viewer.open(p, index, strip.children[k]); }));
      });
    });

    $$("[data-doc-count]").forEach(function (n) {
      var p = data[n.dataset.docCount];
      if (p) n.textContent = p.docs.length;
    });

    // Ringkasan bukti per skill dihitung dari data project (tidak ditulis manual)
    $$("[data-evidence]").forEach(function (sk) {
      var ids = sk.dataset.evidence.split(","), certs = 0, projects = 0;
      ids.forEach(function (id) {
        if (!data[id]) return;
        projects++;
        data[id].docs.forEach(function (d) { if (d.label === "Sertifikat") certs++; });
      });
      var parts = [];
      if (projects) parts.push(projects + " project");
      if (certs) parts.push(certs + " sertifikat");
      $(".skill-proof", sk).textContent = parts.join(" · ");
    });

    $$("[data-open-project]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var p = data[btn.dataset.openProject];
        if (p) Viewer.open(p, parseInt(btn.dataset.doc || "0", 10), btn);
      });
    });
  })();

  /* ---------- Sertifikasi: filter + viewer ---------- */
  (function () {
    var chips = $$(".chip[data-filter]"), cards = $$(".cert");

    chips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        var f = chip.dataset.filter;
        chips.forEach(function (c) {
          var on = c === chip;
          c.classList.toggle("is-active", on);
          c.setAttribute("aria-pressed", String(on));
        });
        cards.forEach(function (li) {
          var show = f === "all" || li.dataset.cat === f;
          li.hidden = !show;
          if (show) li.classList.add("is-visible");
        });
      });
    });

    cards.forEach(function (li) {
      $(".cert-btn", li).addEventListener("click", function () {
        var visible = cards.filter(function (c) { return !c.hidden; });
        var docs = visible.map(function (c) {
          var img = $("img", c), meta = c.dataset.meta.split(" · ");
          return {
            type: "image", src: img.dataset.full || img.src, thumb: img.src, alt: img.alt,
            label: meta[0], title: c.dataset.title, subtitle: c.dataset.issuer, caption: c.dataset.meta
          };
        });
        Viewer.open({ kicker: "Kredensial", title: "Bukti pembelajaran", summary: "", docs: docs }, visible.indexOf(li), $(".cert-btn", li));
      });
    });
  })();

  /* ---------- Kontak: salin email ---------- */
  (function () {
    var btn = $("#copy-email");
    if (!btn) return;
    btn.addEventListener("click", function () {
      var text = btn.dataset.copy;
      var done = function () { toast("Email disalin: " + text); };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () { toast("Gagal menyalin. Salin manual: " + text); });
      } else {
        var ta = document.createElement("textarea");
        ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
        document.body.appendChild(ta); ta.select();
        try { document.execCommand("copy"); done(); } catch (e) { toast("Gagal menyalin. Salin manual: " + text); }
        document.body.removeChild(ta);
      }
    });
  })();

  /* ---------- Musik latar ---------- */
  (function () {
    if (!window.AmbientMusic) return;
    var dock = $("#music-dock"), btn = $("#music-toggle"), status = $("#music-status"), vol = $("#music-volume");
    var savedVol = parseFloat(store.get("ra-music-vol"));
    if (isNaN(savedVol)) savedVol = 0.6;
    vol.value = Math.round(savedVol * 100);

    var music = new window.AmbientMusic({ src: MUSIC_FILE, volume: savedVol });
    music.onchange = function (playing) {
      dock.classList.toggle("is-playing", playing);
      dock.classList.add("is-used");
      btn.setAttribute("aria-pressed", String(playing));
      btn.setAttribute("aria-label", playing ? "Jeda musik latar" : "Putar musik latar");
      status.textContent = playing ? "Ambient uplifting · memutar" : "Ambient · dijeda";
      store.set("ra-music", playing ? "on" : "off");
    };

    var more = $("#music-more"), panel = $("#music-panel");
    function setPanel(open) {
      panel.hidden = !open;
      more.setAttribute("aria-expanded", String(open));
    }
    more.addEventListener("click", function (e) { e.stopPropagation(); setPanel(panel.hidden); });
    document.addEventListener("click", function (e) { if (!panel.hidden && !dock.contains(e.target)) setPanel(false); });
    window.addEventListener("keydown", function (e) { if (e.key === "Escape" && !panel.hidden) { setPanel(false); more.focus(); } });

    btn.addEventListener("click", function () {
      music.toggle().catch(function () { toast("Browser memblokir audio. Klik sekali lagi untuk memutar."); });
    });
    vol.addEventListener("input", function () {
      var v = vol.value / 100;
      music.setVolume(v);
      store.set("ra-music-vol", String(v));
    });

    // Pengunjung yang sebelumnya menyalakan musik: lanjutkan pada interaksi pertama
    // (browser tidak mengizinkan audio berbunyi sebelum ada interaksi).
    if (store.get("ra-music") === "on") {
      var events = ["pointerdown", "keydown", "touchend"];
      var resume = function (e) {
        cleanup();
        if (dock.contains(e.target)) return;
        music.play().catch(function () {});
      };
      var cleanup = function () {
        events.forEach(function (ev) { window.removeEventListener(ev, resume, true); });
      };
      events.forEach(function (ev) { window.addEventListener(ev, resume, true); });
    }
  })();

  /* ---------- Mulai ---------- */
  Parallax.init();
  Hero.init();
  onFrame();
})();
