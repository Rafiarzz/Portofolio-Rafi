/* ==========================================================================
   BACKGROUND SATELIT ASCII (3D, realtime)
   --------------------------------------------------------------------------
   Satelit dibuat sebagai model 3D kecil (body, panel surya, parabola, dan
   antena Yagi), dirender per frame ke grid karakter ASCII.
   - Berputar terus, dan sudut putarnya ikut posisi scroll
   - Mengorbit melintasi layar dari awal sampai akhir halaman
   - Ada bintang berparalaks, garis orbit, dan gelombang sinyal dari parabola
   - Tombol "ASCII" di navbar untuk mematikan (pilihan disimpan)
   - Mode "reduce motion": hanya digambar statis, tanpa animasi
   ========================================================================== */
(function () {
  "use strict";

  var canvas = document.getElementById("ascii-bg");
  if (!canvas) return;
  var ctx = canvas.getContext("2d");
  var btn = document.getElementById("ascii-toggle");
  var root = document.documentElement;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };

  var RAMP = " .:-=+*#%@";
  var enabled = store.get("ra-ascii") !== "off";
  var W = 0, H = 0, dpr = 1, cw = 8, ch = 14, cols = 0, rows = 0, fps = 30;
  var zbuf, lum, matBuf, atlas = null, pal = null, raf = 0, last = 0;
  var invEls = Array.prototype.slice.call(document.querySelectorAll("[data-ascii-invert]"));

  /* ---------- Model 3D ---------- */
  var tris = [];

  function norm(v) { var l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }

  function tri(a, b, c, uva, uvb, uvc, m, tex) {
    tris.push({ v: [a, b, c], uv: [uva, uvb, uvc], n: norm(cross(sub(b, a), sub(c, a))), m: m, tex: tex });
  }
  function quad(p0, p1, p2, p3, m, tex, tu, tv) {
    tri(p0, p1, p2, [0, 0], [tu, 0], [tu, tv], m, tex);
    tri(p0, p2, p3, [0, 0], [tu, tv], [0, tv], m, tex);
  }
  function box(cx, cy, cz, sx, sy, sz, m, tex, tu, tv) {
    var x0 = cx - sx / 2, x1 = cx + sx / 2, y0 = cy - sy / 2, y1 = cy + sy / 2, z0 = cz - sz / 2, z1 = cz + sz / 2;
    tu = tu || 1; tv = tv || 1;
    quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], m, tex, tu, tv);
    quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], m, tex, tu, tv);
    quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], m, 0, 1, 1);
    quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], m, 0, 1, 1);
    quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], m, 0, 1, 1);
    quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], m, 0, 1, 1);
  }

  // material: 0 = badan (warna teks), 1 = panel surya (accent-2), 2 = antena (accent)
  function buildSatellite() {
    box(0, 0, 0, 1.0, 1.0, 1.4, 0, 0);                 // bus satelit
    box(0, 0.62, -0.3, 0.5, 0.24, 0.5, 0, 0);           // modul instrumen
    [-1, 1].forEach(function (s) {
      box(s * 0.9, 0, 0, 0.8, 0.09, 0.09, 0, 0);        // lengan panel
      box(s * 1.85, 0, 0, 1.1, 0.05, 1.5, 1, 1, 3, 4);  // panel surya 1
      box(s * 3.05, 0, 0, 1.1, 0.05, 1.5, 1, 1, 3, 4);  // panel surya 2
    });

    // Parabola menghadap +Z
    var N = 20, K = 4, R = 0.8, zc = 1.05, depth = 0.34, k, s;
    box(0, 0, 0.85, 0.12, 0.12, 0.34, 0, 0);            // tiang parabola
    var pt = function (r, a) { return [r * Math.cos(a), r * Math.sin(a), zc + depth * Math.pow(r / R, 2)]; };
    for (s = 0; s < N; s++) {
      var a0 = s / N * Math.PI * 2, a1 = (s + 1) / N * Math.PI * 2;
      tri([0, 0, zc], pt(R / K, a0), pt(R / K, a1), [0, 0], [0, 0], [0, 0], 0, 0);
      for (k = 1; k < K; k++) {
        var r0 = R * k / K, r1 = R * (k + 1) / K;
        quad(pt(r0, a0), pt(r1, a0), pt(r1, a1), pt(r0, a1), 0, 0, 1, 1);
      }
    }
    box(0, 0, zc + 0.42, 0.07, 0.07, 0.6, 2, 0);        // feed horn

    // Antena Yagi di sisi bawah (merujuk project Tugas Akhir)
    box(0, -0.62, 0, 0.08, 0.26, 0.08, 0, 0);           // tiang
    box(0, -0.78, 0.25, 0.08, 0.07, 1.9, 2, 0);         // boom
    [[-0.6, 1.0], [-0.3, 0.88], [0.05, 0.74], [0.4, 0.68], [0.75, 0.62], [1.1, 0.56]].forEach(function (e) {
      box(0, -0.78, e[0] + 0.25, e[1], 0.07, 0.07, 2, 0);
    });
  }
  buildSatellite();

  /* ---------- Warna & atlas glyph ---------- */
  function readPalette() {
    var cs = getComputedStyle(root);
    var g = function (n) { return cs.getPropertyValue(n).trim(); };
    pal = {
      light: root.dataset.theme === "light",
      normal: [g("--text"), g("--accent-2"), g("--accent")],
      inverse: ["#e6edf5", "#62cfff", "#22d67a"]
    };
  }

  function buildAtlas() {
    readPalette();
    atlas = [];
    var fs = Math.round(cw / 0.6);
    [pal.normal, pal.inverse].forEach(function (colors) {
      var set = [];
      colors.forEach(function (color) {
        var row = [];
        for (var i = 0; i < RAMP.length; i++) {
          var c = document.createElement("canvas");
          c.width = Math.ceil(cw * dpr); c.height = Math.ceil(ch * dpr);
          if (i > 0) {
            var x = c.getContext("2d");
            x.scale(dpr, dpr);
            x.fillStyle = color;
            x.font = "700 " + fs + "px 'JetBrains Mono', ui-monospace, Menlo, Consolas, monospace";
            x.textAlign = "center"; x.textBaseline = "middle";
            x.fillText(RAMP[i], cw / 2, ch / 2 + 1);
          }
          row.push(c);
        }
        set.push(row);
      });
      atlas.push(set);
    });
  }

  /* ---------- Ukuran ---------- */
  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cw = Math.round(Math.max(7, Math.min(10, W / 160)));
    ch = Math.round(cw * 1.75);
    fps = W < 700 ? 24 : 30;
    cols = Math.ceil(W / cw); rows = Math.ceil(H / ch);
    zbuf = new Float32Array(cols * rows);
    lum = new Float32Array(cols * rows);
    matBuf = new Uint8Array(cols * rows);
    buildAtlas();
    if (reduce || !raf) render(2.4);
  }

  /* ---------- Matriks rotasi ---------- */
  function rotMatrix(yaw, pitch, roll) {
    var cy = Math.cos(yaw), sy = Math.sin(yaw), cx = Math.cos(pitch), sx = Math.sin(pitch), cz = Math.cos(roll), sz = Math.sin(roll);
    // M = Rz * Rx * Ry
    var ry = [cy, 0, sy, 0, 1, 0, -sy, 0, cy];
    var rx = [1, 0, 0, 0, cx, -sx, 0, sx, cx];
    var rz = [cz, -sz, 0, sz, cz, 0, 0, 0, 1];
    return mul(rz, mul(rx, ry));
  }
  function mul(a, b) {
    var o = new Array(9);
    for (var r = 0; r < 3; r++) for (var c = 0; c < 3; c++)
      o[r * 3 + c] = a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c];
    return o;
  }
  function apply(m, v) {
    return [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
  }

  /* ---------- Rasterisasi satelit ke buffer sel ---------- */
  var LIGHT = norm([-0.45, 0.75, 0.55]);
  var ORB_X = 0.32, ORB_Y = 0.3, ema = 0;

  function rasterSatellite(cxPx, cyPx, S, M) {
    var D = 11;
    zbuf.fill(-1e9); lum.fill(0);
    for (var t = 0; t < tris.length; t++) {
      var T = tris[t], pr = [], i, j;
      for (i = 0; i < 3; i++) {
        var r = apply(M, T.v[i]), p = D / (D - r[2]);
        pr.push([(cxPx + r[0] * S * p) / cw, (cyPx - r[1] * S * p) / ch, r[2]]);
      }
      var a = pr[0], b = pr[1], c = pr[2];
      var den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
      if (Math.abs(den) < 1e-6) continue;

      var n = apply(M, T.n), d = Math.abs(n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]);
      var base = 0.16 + 0.84 * d;

      var minI = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]) - 1)), maxI = Math.min(cols - 1, Math.ceil(Math.max(a[0], b[0], c[0]) + 1));
      var minJ = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]) - 1)), maxJ = Math.min(rows - 1, Math.ceil(Math.max(a[1], b[1], c[1]) + 1));

      for (j = minJ; j <= maxJ; j++) {
        for (i = minI; i <= maxI; i++) {
          var px = i + 0.5, py = j + 0.5;
          var w0 = ((b[1] - c[1]) * (px - c[0]) + (c[0] - b[0]) * (py - c[1])) / den;
          var w1 = ((c[1] - a[1]) * (px - c[0]) + (a[0] - c[0]) * (py - c[1])) / den;
          var w2 = 1 - w0 - w1;
          if (w0 < -0.07 || w1 < -0.07 || w2 < -0.07) continue;
          var z = w0 * a[2] + w1 * b[2] + w2 * c[2], idx = j * cols + i;
          if (z <= zbuf[idx]) continue;
          var l = base;
          if (T.tex === 1) {
            var u = w0 * T.uv[0][0] + w1 * T.uv[1][0] + w2 * T.uv[2][0];
            var v = w0 * T.uv[0][1] + w1 * T.uv[1][1] + w2 * T.uv[2][1];
            var fu = u - Math.floor(u), fv = v - Math.floor(v);
            if (fu < 0.1 || fu > 0.9 || fv < 0.08 || fv > 0.92) l *= 0.3;
          }
          zbuf[idx] = z; lum[idx] = Math.max(0.05, l); matBuf[idx] = T.m;
        }
      }
    }
  }

  /* ---------- Gambar satu frame ---------- */
  var stars = [];
  for (var s = 0; s < 150; s++) stars.push({ x: Math.random(), y: Math.random(), d: 0.15 + Math.random() * 0.85, f: 0.6 + Math.random() * 2.2, p: Math.random() * 6.28, k: Math.random() });

  function put(i, j, set, mat, ri, alpha) {
    if (i < 0 || j < 0 || i >= cols || j >= rows || alpha <= 0.01) return;
    ctx.globalAlpha = alpha > 1 ? 1 : alpha;
    ctx.drawImage(atlas[set][mat][ri], i * cw, j * ch, cw, ch);
  }

  function render(t) {
    if (!atlas) return;
    var scrollY = window.scrollY, maxS = Math.max(1, document.documentElement.scrollHeight - H);
    var p = Math.min(1, Math.max(0, scrollY / maxS));
    var base = (pal.light ? 0.8 : 0.9) * (W < 700 ? 0.5 : 1);

    // Batas area "inverse" (kontak + footer selalu gelap)
    var invTop = 1e9;
    invEls.forEach(function (e) { var r = e.getBoundingClientRect(); if (r.bottom > 0 && r.top < H) invTop = Math.min(invTop, r.top); });
    var setAt = function (j) { return (j * ch + ch / 2) >= invTop ? 1 : 0; };

    ctx.clearRect(0, 0, W, H);
    if (invTop < H) { ctx.fillStyle = "#03101c"; ctx.fillRect(0, Math.max(0, invTop), W, H - Math.max(0, invTop)); }

    // Posisi di orbit elips yang miring perlahan saat scroll
    var th = -1.0 + p * Math.PI * 3.4 + t * 0.04;
    var tilt = -0.28 + p * 0.5;
    var ex = W * ORB_X * Math.cos(th), ey = H * ORB_Y * Math.sin(th);
    var ox = W * 0.5 + ex * Math.cos(tilt) - ey * Math.sin(tilt);
    var oy = H * 0.54 + ex * Math.sin(tilt) + ey * Math.cos(tilt);
    var sizeK = 0.88 + 0.22 * Math.sin(th);
    var S = Math.min(H * 0.115, W * 0.076) * sizeK * (W < 700 ? 1.3 : 1);

    var M = rotMatrix(t * 0.32 + scrollY * 0.0016, 0.42 + 0.14 * Math.sin(t * 0.5), 0.12 * Math.sin(t * 0.3 + 1));
    rasterSatellite(ox, oy, S, M);

    var i, j, idx;

    // Garis orbit (titik-titik halus)
    for (i = 0; i < 150; i += 2) {
      var a = i / 150 * Math.PI * 2, X = W * ORB_X * Math.cos(a), Y = H * ORB_Y * Math.sin(a);
      var qx = W * 0.5 + X * Math.cos(tilt) - Y * Math.sin(tilt), qy = H * 0.54 + X * Math.sin(tilt) + Y * Math.cos(tilt);
      var ci = Math.floor(qx / cw), cj = Math.floor(qy / ch);
      if (ci >= 0 && cj >= 0 && ci < cols && cj < rows && lum[cj * cols + ci] === 0) put(ci, cj, setAt(cj), 2, 1, base * 0.4);
    }

    // Bintang berparalaks
    stars.forEach(function (st) {
      var yy = (((st.y - scrollY / (H * 4) * st.d * 3) % 1) + 1) % 1;
      var ci = Math.floor(st.x * cols), cj = Math.floor(yy * rows);
      if (lum[cj * cols + ci] !== 0) return;
      var tw = reduce ? 0.6 : 0.5 + 0.5 * Math.sin(t * st.f + st.p);
      put(ci, cj, setAt(cj), st.k > 0.8 ? 2 : 0, st.k > 0.9 ? 6 : (st.k > 0.6 ? 5 : 1), base * (0.25 + 0.55 * tw) * (0.4 + st.d * 0.6));
    });

    // Gelombang sinyal dari parabola
    var tip = apply(M, [0, 0, 1.75]), ax = apply(M, [0, 0, 1]);
    var pp = 11 / (11 - tip[2]);
    var tx = ox + tip[0] * S * pp, ty = oy - tip[1] * S * pp;
    var dirx = ax[0], diry = -ax[1], dl = Math.hypot(dirx, diry), ang = Math.atan2(diry, dirx);
    var span = dl < 0.3 ? Math.PI : 0.9;
    for (var k = 0; k < 4; k++) {
      var fr = reduce ? (k + 1) / 5 : ((t * 0.4 + k / 4) % 1);
      if (fr < 0.08) continue;
      var rad = fr * S * 5.2, nPts = Math.min(70, Math.ceil(span * 2 * rad / (cw * 1.8)));
      for (var q = 0; q < nPts; q++) {
        var aa = ang - span + (q + 0.5) / nPts * span * 2;
        var wi = Math.floor((tx + Math.cos(aa) * rad) / cw), wj = Math.floor((ty + Math.sin(aa) * rad / 1.0) / ch);
        if (wi >= 0 && wj >= 0 && wi < cols && wj < rows && lum[wj * cols + wi] === 0) put(wi, wj, setAt(wj), 2, 3, base * (1 - fr) * 0.8);
      }
    }

    // Satelit
    for (j = 0; j < rows; j++) {
      for (i = 0; i < cols; i++) {
        idx = j * cols + i;
        var l = lum[idx];
        if (l === 0) continue;
        var ri = 1 + Math.min(8, Math.floor(l * 9));
        put(i, j, setAt(j), matBuf[idx], ri, base * (0.5 + 0.5 * l) * 1.15);
      }
    }
    ctx.globalAlpha = 1;
    canvas.classList.add("is-on");
  }

  /* ---------- Loop ---------- */
  function loop(now) {
    raf = requestAnimationFrame(loop);
    if (document.hidden || now - last < 1000 / fps) return;
    last = now;
    var t0 = performance.now();
    render(now / 1000);
    // Kualitas adaptif: turunkan frame rate jika perangkat lambat
    ema = ema ? ema * 0.9 + (performance.now() - t0) * 0.1 : performance.now() - t0;
    canvas.dataset.ms = ema.toFixed(1);
    fps = ema > 26 ? 15 : (ema > 15 ? 20 : (W < 700 ? 24 : 30));
  }

  function setEnabled(on, persist) {
    enabled = on;
    root.classList.toggle("ascii-on", on);
    if (persist) store.set("ra-ascii", on ? "on" : "off");
    if (btn) {
      btn.setAttribute("aria-pressed", String(on));
      btn.setAttribute("aria-label", on ? "Matikan background ASCII" : "Nyalakan background ASCII");
      btn.classList.toggle("is-active", on);
    }
    if (on) {
      if (reduce) { render(2.4); canvas.classList.add("is-on"); }
      else if (!raf) raf = requestAnimationFrame(loop);
      canvas.style.visibility = "visible";
      canvas.classList.add("is-on");
    } else {
      canvas.classList.remove("is-on");
      cancelAnimationFrame(raf); raf = 0;
      setTimeout(function () { if (!enabled) canvas.style.visibility = "hidden"; }, 900);
    }
  }

  if (btn) btn.addEventListener("click", function () { setEnabled(!enabled, true); });
  window.addEventListener("resize", function () { resize(); });
  window.addEventListener("themechange", function () { buildAtlas(); if (reduce || !raf) render(2.4); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { buildAtlas(); });
  if (reduce) window.addEventListener("scroll", function () { if (enabled) render(2.4); }, { passive: true });

  resize();
  setEnabled(enabled, false);
})();
