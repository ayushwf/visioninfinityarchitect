/* Vision Infinity Architect — site.js ("Blueprint After Dark")
   Vanilla JS, Canvas 2D and SVG only. Content is always visible without JS:
   the inline <head> script adds .js/.ready; this file confirms it is alive
   (window.VIA_OK) or the head script removes .ready after 3 s. */
(function () {
  'use strict';
  window.VIA_OK = true;

  var doc = document, html = doc.documentElement, body = doc.body;
  var WA = '919818776654';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var touch = (navigator.maxTouchPoints > 0) || ('ontouchstart' in window);
  var conn = navigator.connection || {};
  var lowPower = !!conn.saveData || (navigator.hardwareConcurrency > 0 && navigator.hardwareConcurrency <= 2) || (navigator.deviceMemory > 0 && navigator.deviceMemory <= 2);
  var $ = function (s, c) { return (c || doc).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); };
  var raf = window.requestAnimationFrame ? window.requestAnimationFrame.bind(window) : function (f) { return setTimeout(function () { f(Date.now()); }, 16); };
  var now = function () { return window.performance && performance.now ? performance.now() : Date.now(); };
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var pad = function (n, l) { n = String(Math.max(0, Math.round(n))); while (n.length < (l || 2)) n = '0' + n; return n; };
  html.classList.add('ready');

  /* ------------------------------------------------------------------
     One scroll loop for every scroll-linked effect
  ------------------------------------------------------------------ */
  var scrollFns = [], resizeFns = [], ticking = false;
  function onScroll(fn) { scrollFns.push(fn); }
  function onResize(fn) { resizeFns.push(fn); }
  function frame() { ticking = false; var y = window.scrollY || window.pageYOffset || 0; for (var i = 0; i < scrollFns.length; i++) { try { scrollFns[i](y); } catch (e) {} } }
  function requestFrame() { if (!ticking) { ticking = true; raf(frame); } }
  window.addEventListener('scroll', requestFrame, { passive: true });
  var rzT = null, lastW = window.innerWidth;
  window.addEventListener('resize', function () {
    clearTimeout(rzT);
    rzT = setTimeout(function () {
      var mobileBarOnly = touch && window.innerWidth === lastW; // ignore mobile URL-bar height changes
      lastW = window.innerWidth;
      for (var i = 0; i < resizeFns.length; i++) { try { resizeFns[i](mobileBarOnly); } catch (e) {} }
      requestFrame();
    }, 140);
  });

  /* ------------------------------------------------------------------
     Images fade in when decoded (LQIP + dominant colour underneath)
  ------------------------------------------------------------------ */
  function markLoaded(img) { img.classList.add('is-loaded'); }
  $$('.media > img').forEach(function (img) {
    if (img.complete && img.naturalWidth) { markLoaded(img); return; }
    img.addEventListener('load', function () { markLoaded(img); }, { once: true });
    img.addEventListener('error', function () { markLoaded(img); }, { once: true });
  });
  window.addEventListener('load', function () { setTimeout(function () { $$('.media > img').forEach(markLoaded); }, 2500); });

  /* ------------------------------------------------------------------
     Text decode (scramble) for small mono labels
  ------------------------------------------------------------------ */
  var GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/+=<>#';
  function scramble(el) {
    if (!el || el.getAttribute('data-scr') === '1') return;
    el.setAttribute('data-scr', '1');
    var text = el.textContent;
    if (reduce || !text.trim()) return;
    var len = text.length, t0 = now(), dur = 420 + Math.min(len, 36) * 16;
    var tick = function () {
      var p = Math.min(1, (now() - t0) / dur), out = '';
      for (var i = 0; i < len; i++) {
        var ch = text.charAt(i);
        out += (ch === ' ' || p >= 0.2 + 0.8 * (i / len)) ? ch : GLYPHS.charAt((Math.random() * GLYPHS.length) | 0);
      }
      el.textContent = out;
      if (p < 1) raf(tick); else el.textContent = text;
    };
    raf(tick);
  }

  /* ------------------------------------------------------------------
     Line-by-line heading reveal (masked inner wrappers, never clip-path)
  ------------------------------------------------------------------ */
  function splitLines(el) {
    if (el.getAttribute('data-split-done')) return;
    var original = el.innerHTML;
    el._orig = original;
    var units = [];
    Array.prototype.slice.call(el.childNodes).forEach(function (n) {
      if (n.nodeType === 3) n.textContent.split(/(\s+)/).forEach(function (t) { if (t.length) units.push(/^\s+$/.test(t) ? ' ' : t); });
      else if (n.nodeName === 'BR') units.push('\n');
      else units.push(n.cloneNode(true));
    });
    el.innerHTML = '';
    var spans = [], spaceNext = false;
    units.forEach(function (u) {
      if (u === ' ') { el.appendChild(doc.createTextNode(' ')); spaceNext = true; return; }
      if (u === '\n') { var br = doc.createElement('br'); el.appendChild(br); spans.push(br); spaceNext = false; return; }
      var s = doc.createElement('span'); s.style.display = 'inline-block';
      if (typeof u === 'string') s.textContent = u; else s.appendChild(u);
      s._sp = spaceNext; spaceNext = false;
      el.appendChild(s); spans.push(s);
    });
    var lines = [], cur = [], top = null;
    spans.forEach(function (s) {
      if (s.nodeName === 'BR') { if (cur.length) lines.push(cur); cur = []; top = null; return; }
      var t = s.offsetTop;
      if (top !== null && Math.abs(t - top) > 4) { lines.push(cur); cur = []; }
      top = t; cur.push(s);
    });
    if (cur.length) lines.push(cur);
    el.innerHTML = '';
    lines.forEach(function (line, i) {
      var ln = doc.createElement('span'); ln.className = 'ln';
      var inner = doc.createElement('span'); inner.style.transitionDelay = (i * 0.09) + 's';
      line.forEach(function (s, j) {
        if (j > 0 && s._sp) inner.appendChild(doc.createTextNode(' '));
        while (s.firstChild) inner.appendChild(s.firstChild);
      });
      ln.appendChild(inner); el.appendChild(ln);
      if (i < lines.length - 1) el.appendChild(doc.createTextNode(' '));
    });
    el.setAttribute('data-split-done', '1');
    el.classList.add('is-split');
  }
  function unsplitLater(el) {
    // after the animation, restore the natural text so it reflows on resize
    setTimeout(function () { if (el._orig != null) { el.innerHTML = el._orig; el._orig = null; } }, 2000);
  }

  /* ------------------------------------------------------------------
     Reveal on scroll + backups (IO, scroll check, timers, 6 s failsafe)
  ------------------------------------------------------------------ */
  var hgOn = false;                 // horizontal gallery active → its frames reveal by x-position
  var revealStarted = false, io = null;
  function inHg(el) { return hgOn && el.closest && el.closest('.hg-track'); }
  function show(el) {
    if (el.classList.contains('in')) return;
    el.classList.add('in');
    if (io) io.unobserve(el);
    $$('[data-scramble]', el).forEach(scramble);
    if (el.hasAttribute('data-split')) unsplitLater(el);
  }
  var PENDING = '.rv:not(.in), .rv-img:not(.in), .rv-draw:not(.in), [data-split]:not(.in), .cta:not(.in)';
  function checkPositions() {
    var h = window.innerHeight;
    $$(PENDING).forEach(function (el) {
      if (inHg(el)) return;
      var r = el.getBoundingClientRect();
      if (r.top < h * 0.92) show(el); // in view, or already scrolled past
    });
  }
  function startReveals() {
    if (revealStarted) return; revealStarted = true;
    if (reduce) { $$('[data-split]').forEach(function (el) { el.classList.add('is-split'); }); $$(PENDING).forEach(show); return; }
    var go = function () {
      $$('[data-split]').forEach(function (el) { try { splitLines(el); } catch (e) { el.classList.add('is-split'); } });
      if ('IntersectionObserver' in window) {
        io = new IntersectionObserver(function (entries) {
          entries.forEach(function (en) { if (en.isIntersecting && !inHg(en.target)) show(en.target); });
        }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
        $$(PENDING).forEach(function (el) { io.observe(el); });
      }
      checkPositions();
    };
    var fontsReady = doc.fonts && doc.fonts.ready ? doc.fonts.ready : Promise.resolve();
    var done = false, once = function () { if (!done) { done = true; go(); } };
    fontsReady.then(once); setTimeout(once, 900);
  }
  var scrollCheckQueued = false;
  window.addEventListener('scroll', function () {
    if (scrollCheckQueued || !revealStarted) return; scrollCheckQueued = true;
    setTimeout(function () { scrollCheckQueued = false; checkPositions(); }, 160);
  }, { passive: true });
  window.addEventListener('load', function () { [400, 1400, 3000].forEach(function (t) { setTimeout(function () { if (revealStarted) checkPositions(); }, t); }); });
  setTimeout(function () { $$('[data-split]').forEach(function (el) { el.classList.add('is-split'); }); revealStarted = true; checkPositions(); }, 6000);

  /* ------------------------------------------------------------------
     Intro (home, first visit per session) — CSS timeline, skippable
  ------------------------------------------------------------------ */
  var introOn = html.classList.contains('intro-on');
  var introDone = !introOn, heroGoFn = null;
  function finishIntro() {
    if (introDone) return; introDone = true;
    html.classList.remove('intro-on', 'intro-skip');
    try { sessionStorage.setItem('via-intro', '1'); } catch (e) {}
    startReveals();
  }
  if (introOn) {
    var skip = function () {
      if (introDone || html.classList.contains('intro-skip')) return;
      html.classList.add('intro-skip');
      if (heroGoFn) setTimeout(heroGoFn, 120);
      setTimeout(finishIntro, 360);
    };
    ['pointerdown', 'wheel', 'touchstart', 'keydown'].forEach(function (ev) { window.addEventListener(ev, skip, { once: true, passive: true }); });
    setTimeout(function () { if (heroGoFn) heroGoFn(); }, 1150);
    setTimeout(finishIntro, 1620);
  } else { startReveals(); }

  /* ------------------------------------------------------------------
     Header: transparent over the top → black glass; hides on scroll down
  ------------------------------------------------------------------ */
  var hd = $('.hd'), lastY = window.scrollY || 0;
  function headerUpdate(y) {
    if (!hd) return;
    var solid = y > 40;
    hd.classList.toggle('is-solid', solid);
    if (!html.classList.contains('menu-open')) {
      if (y > lastY + 6 && y > 320) hd.classList.add('is-hidden');
      else if (y < lastY - 6 || y < 140) hd.classList.remove('is-hidden');
    }
    html.classList.toggle('hd-shown', solid && !hd.classList.contains('is-hidden'));
    lastY = y;
  }
  onScroll(headerUpdate); headerUpdate(window.scrollY || 0);
  if (hd) hd.addEventListener('focusin', function () { hd.classList.remove('is-hidden'); });

  // scroll progress line
  var prog = $('.progress');
  if (prog) onScroll(function (y) { var max = doc.documentElement.scrollHeight - window.innerHeight; prog.style.setProperty('--p', max > 0 ? (y / max).toFixed(4) : '0'); });

  /* ------------------------------------------------------------------
     Mobile menu — Close always visible (toggle sits above the panel)
  ------------------------------------------------------------------ */
  var toggle = $('.hd-menu'), menu = $('#menu');
  function setMenu(open) {
    if (!toggle || !menu) return;
    html.classList.toggle('menu-open', open);
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.setAttribute('aria-hidden', open ? 'false' : 'true');
    if (open) { menu.removeAttribute('inert'); if (hd) hd.classList.remove('is-hidden'); var f = $('a', menu); if (f) setTimeout(function () { f.focus({ preventScroll: true }); }, 80); }
    else { menu.setAttribute('inert', ''); }
  }
  if (toggle && menu) {
    menu.setAttribute('inert', '');
    toggle.addEventListener('click', function () { setMenu(!html.classList.contains('menu-open')); });
    $$('a', menu).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
    doc.addEventListener('keydown', function (e) {
      if (!html.classList.contains('menu-open')) return;
      if (e.key === 'Escape') { setMenu(false); toggle.focus(); }
      if (e.key === 'Tab') {
        var items = [toggle].concat($$('a, button', menu));
        var first = items[0], last = items[items.length - 1];
        if (e.shiftKey && doc.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && doc.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    onResize(function () { if (window.innerWidth >= 1024 && html.classList.contains('menu-open')) setMenu(false); });
  }

  /* ------------------------------------------------------------------
     Hero: entrance, drawing-sheet crossfade, live screen readout
  ------------------------------------------------------------------ */
  var hero = $('.hero');
  if (hero) {
    var heroGone = false;
    heroGoFn = function () { if (heroGone) return; heroGone = true; hero.classList.add('go'); $$('[data-scramble]', hero).forEach(scramble); };
    if (!introOn) setTimeout(heroGoFn, 60);

    var vwEl = $('[data-vw]', hero);
    var setVw = function () { if (vwEl) vwEl.textContent = 'Screen ' + window.innerWidth + ' × ' + window.innerHeight; };
    setVw(); onResize(setVw);

    var slides = $$('.hs-slide', hero), bars = $$('.hs-bars button', hero), sheet = $('.hs-frame', hero);
    var capName = $('[data-cap-name]', hero), capKind = $('[data-cap-kind]', hero), capCount = $('[data-cap-count]', hero);
    var idx = 0, timer = null, DUR = 6500, heroVisible = true;
    hero.style.setProperty('--dur', DUR + 'ms');
    var loadSlide = function (s) {
      var img = $('img', s); if (!img || !img.getAttribute('data-srcset')) return;
      img.srcset = img.getAttribute('data-srcset'); img.removeAttribute('data-srcset');
      if (img.getAttribute('data-src')) { img.src = img.getAttribute('data-src'); img.removeAttribute('data-src'); }
    };
    var goTo = function (n, user) {
      if (!slides.length) return;
      n = (n + slides.length) % slides.length;
      loadSlide(slides[n]); loadSlide(slides[(n + 1) % slides.length]);
      slides.forEach(function (s, i) { s.classList.toggle('is-on', i === n); s.setAttribute('aria-hidden', i === n ? 'false' : 'true'); });
      bars.forEach(function (b, i) { b.classList.remove('is-active'); b.setAttribute('aria-current', i === n ? 'true' : 'false'); });
      if (bars[n] && !reduce) { void bars[n].offsetWidth; bars[n].classList.add('is-active'); }
      var s = slides[n];
      if (capName) { capName.textContent = s.getAttribute('data-name'); capName.setAttribute('href', s.getAttribute('data-href')); }
      if (capKind) capKind.textContent = s.getAttribute('data-kind');
      if (capCount) capCount.textContent = 'SHT ' + pad(n + 1) + ' / ' + pad(slides.length);
      if (sheet && !reduce && n !== idx) { sheet.classList.remove('scan'); void sheet.offsetWidth; sheet.classList.add('scan'); }
      idx = n;
      if (user) restart();
    };
    var restart = function () { clearInterval(timer); if (!reduce && slides.length > 1) timer = setInterval(function () { if (!doc.hidden && heroVisible) goTo(idx + 1); }, DUR); };
    bars.forEach(function (b, i) { b.addEventListener('click', function () { goTo(i, true); }); });
    window.addEventListener('load', function () { setTimeout(function () { slides.forEach(loadSlide); }, 1500); });
    goTo(0); setTimeout(restart, introOn ? 1200 : 0);
    if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { heroVisible = en[0].isIntersecting; }).observe(hero);

    var cv = $('.hero-cv', hero);
    if (cv && cv.getContext) { try { Blueprint(cv, hero); } catch (e) {} }
  }

  /* ------------------------------------------------------------------
     Blueprint canvas: a real 3D wireframe of a two-storey house on a
     ground grid, with structural grid bubbles and lime dimension strings.
     Desktop: turns toward the cursor, nearby lines glow, CAD crosshair.
     Phones: turns slowly by itself. Paused off-screen; static fallback.
  ------------------------------------------------------------------ */
  function Blueprint(cv, host) {
    var ctx = cv.getContext('2d'); if (!ctx) return;
    var segs = [], labels = [];
    var S = function (a, b, k) { segs.push([a, b, k || 0]); };
    var box = function (x0, y0, z0, x1, y1, z1, k) {
      var p = [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]];
      [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]].forEach(function (e) { S(p[e[0]], p[e[1]], k); });
    };
    var rectZ = function (x0, y0, x1, y1, z, k) { S([x0, y0, z], [x1, y0, z], k); S([x1, y0, z], [x1, y1, z], k); S([x1, y1, z], [x0, y1, z], k); S([x0, y1, z], [x0, y0, z], k); };
    // ---- model (metres, y up) — stepped volumes, cantilever, slab, fin, jaali
    box(-7.2, 0, -5.2, 7.8, 0.45, 5.2, 1);
    box(-6, 0.45, -4, 2.6, 3.6, 4, 0);
    box(2.6, 0.45, -4, 6.2, 3.3, 2.4, 0);
    box(-4.4, 3.6, -4.6, 7.4, 6.9, 3.4, 0);
    box(-5.2, 6.9, -5.3, 8.2, 7.25, 4.1, 0);
    box(-7.4, 0, -1.6, -6, 8.6, 1.6, 0);
    for (var jx = 1.2; jx <= 6.61; jx += 0.6) S([jx, 4.1, 3.42], [jx, 6.5, 3.42], 2);
    for (var jy = 4.1; jy <= 6.51; jy += 0.6) S([1.2, jy, 3.42], [6.6, jy, 3.42], 2);
    rectZ(-5.2, 1.2, -1.4, 3, 4.02, 2); rectZ(-0.6, 0.45, 1.4, 2.9, 4.02, 2); rectZ(-3.6, 4.3, 0.4, 6.3, 3.42, 2);
    for (var gx = 3.5; gx < 6.2; gx += 0.9) S([gx, 0.45, 2.42], [gx, 3.3, 2.42], 2);
    [[-3.2, -3.2], [2.8, -3.2], [2.8, 2.2], [-3.2, 2.2]].forEach(function (c) { S([c[0], 7.25, c[1]], [c[0], 8.35, c[1]], 2); });
    S([-3.2, 8.35, -3.2], [2.8, 8.35, -3.2], 2); S([-3.2, 8.35, 2.2], [2.8, 8.35, 2.2], 2);
    for (var px = -3.2; px <= 2.81; px += 0.6) S([px, 8.35, -3.2], [px, 8.35, 2.2], 2);
    for (var g1 = -14; g1 <= 14; g1 += 2) S([g1, 0, -10], [g1, 0, 10], 3);
    for (var g2 = -10; g2 <= 10; g2 += 2) S([-14, 0, g2], [14, 0, g2], 3);
    S([-11, 0, -8.4], [11, 0, -8.4], 4); S([11, 0, -8.4], [11, 0, 8.4], 4); S([11, 0, 8.4], [-11, 0, 8.4], 4); S([-11, 0, 8.4], [-11, 0, -8.4], 4);
    var ax = [-6, -1.6, 2.6, 7.4], az = [-4, 0, 4];
    ax.forEach(function (x, i) { S([x, 0, -7], [x, 0, 6.6], 5); labels.push([[x, 0, 7.5], 'ABCD'.charAt(i), 'b']); });
    az.forEach(function (z, i) { S([-9.2, 0, z], [9.6, 0, z], 5); labels.push([[10.5, 0, z], String(i + 1), 'b']); });
    S([-6, 0, 6.1], [7.4, 0, 6.1], 6);
    ax.forEach(function (x) { S([x - 0.28, 0, 6.38], [x + 0.28, 0, 5.82], 6); S([x, 0, 5.2], [x, 0, 6.5], 6); });
    S([9.2, 0, 4], [9.2, 7.25, 4], 6);
    [0, 0.45, 3.6, 6.9, 7.25].forEach(function (y) { S([8.9, y - 0.22, 4], [9.5, y + 0.22, 4], 6); });
    labels.push([[9.9, 0.45, 4], 'GF', 'l']); labels.push([[9.9, 3.6, 4], 'FF', 'l']); labels.push([[9.9, 6.9, 4], 'RF', 'l']);
    var N = segs.length;

    var W = 0, H = 0, dpr = 1, cx = 0, cy = 0, sc = 20, desktop = false;
    var yaw = 0.7, pitch = 0.46, baseYaw = 0.7, basePitch = 0.46, tYaw = 0.7, tPitch = 0.46;
    var mx = -1, my = -1, mIn = false, scrollP = 0;
    var t0 = now(), drawStart = null, running = false, visible = true, staticMode = reduce || lowPower;
    var P = new Float32Array(N * 6);
    var LP = new Float32Array(labels.length * 3);
    var EX = [[-7.2, 0, 5.2], [7.8, 0, 5.2], [7.8, 0, -5.2], [-7.2, 0, -5.2]], EP = new Float32Array(12), sheetBox = null;

    // fit the model (at its resting angle) into the free area of the hero: above the photo sheet on
    // desktop, above the name on phones — never under the navigation, never behind the type
    function fit(bx) {
      var sY = yaw, sP = pitch, sSc = sc, sCx = cx, sCy = cy, sLift = scrollP;
      yaw = baseYaw; pitch = basePitch; sc = 1; cx = 0; cy = 0; scrollP = 0;
      project();
      var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (var i = 0; i < N; i++) {
        var k = segs[i][2]; if (k === 3 || k === 4 || k === 5) continue;
        for (var e = 0; e < 2; e++) { var o = i * 6 + e * 3; x0 = Math.min(x0, P[o]); x1 = Math.max(x1, P[o]); y0 = Math.min(y0, P[o + 1]); y1 = Math.max(y1, P[o + 1]); }
      }
      yaw = sY; pitch = sP; scrollP = sLift;
      var s = Math.min((bx.x1 - bx.x0) / (x1 - x0), (bx.y1 - bx.y0) / (y1 - y0)) * 0.86;
      sc = clamp(s, 6, 40);
      cx = (bx.x0 + bx.x1) / 2 - ((x0 + x1) / 2) * sc;
      cy = (bx.y0 + bx.y1) / 2 - ((y0 + y1) / 2) * sc;
      if (!isFinite(cx) || !isFinite(cy)) { sc = sSc; cx = sCx; cy = sCy; }
    }
    function layout() {
      var r = host.getBoundingClientRect();
      W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
      dpr = Math.min(window.devicePixelRatio || 1, W < 700 ? 2 : 1.75);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      desktop = W >= 1024;
      var hdH = W >= 768 ? 72 : 60, sheetEl = $('.hs', host), copyEl = $('.hero-copy', host);
      sheetBox = null;
      if (desktop && sheetEl) {
        var sr = sheetEl.getBoundingClientRect(), fr = $('.hs-frame', sheetEl), frr = fr ? fr.getBoundingClientRect() : sr;
        sheetBox = { l: frr.left - r.left, r: frr.right - r.left, t: frr.top - r.top };
        fit({ x0: Math.min(sr.left - r.left - W * 0.04, W * 0.5), x1: sr.right - r.left, y0: hdH + 26, y1: sr.top - r.top + 26 });
      } else if (copyEl) {
        var cr = copyEl.getBoundingClientRect();
        fit({ x0: W * 0.06, x1: W * 0.94, y0: hdH + 18, y1: cr.top - r.top - 14 });
      } else { cx = W * 0.5; cy = H * 0.3; sc = 18; }
    }
    function project() {
      var cyw = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), f = 64;
      var lift = scrollP * H * 0.18;
      var pr = function (p, o, out) {
        var x = p[0] - 0.4, y = p[1] - 3.8, z = p[2];
        var x1 = x * cyw - z * syw, z1 = x * syw + z * cyw;
        var y2 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
        var s = f / (f - z2);
        out[o] = cx + x1 * sc * s; out[o + 1] = cy - y2 * sc * s - lift; out[o + 2] = z2;
      };
      for (var i = 0; i < N; i++) { pr(segs[i][0], i * 6, P); pr(segs[i][1], i * 6 + 3, P); }
      for (var j = 0; j < labels.length; j++) pr(labels[j][0], j * 3, LP);
      for (var q = 0; q < 4; q++) pr(EX[q], q * 3, EP);
    }
    function distSeg(px, py, ax2, ay, bx, by) {
      var dx = bx - ax2, dy = by - ay, l2 = dx * dx + dy * dy, t = l2 ? ((px - ax2) * dx + (py - ay) * dy) / l2 : 0;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      var qx = ax2 + t * dx - px, qy = ay + t * dy - py;
      return Math.sqrt(qx * qx + qy * qy);
    }
    var STY = [
      ['rgba(255,255,255,.62)', 1, null],
      ['rgba(255,255,255,.34)', 1, null],
      ['rgba(255,255,255,.3)', 1, null],
      ['rgba(255,255,255,.065)', 1, null],
      ['rgba(255,255,255,.22)', 1, [5, 6]],
      ['rgba(255,255,255,.14)', 1, [2, 6]],
      ['rgba(198,255,61,.85)', 1, null]
    ];
    function draw(tm) {
      var prog = staticMode ? 1 : (drawStart === null ? 0 : clamp((tm - drawStart) / 1700, 0, 1));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      // screen grid (moves slightly against the cursor)
      var ox = desktop && mIn ? (mx / W - 0.5) * -12 : 0, oy = desktop && mIn ? (my / H - 0.5) * -8 : 0;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (var gx2 = ((ox % 48) + 48) % 48; gx2 < W; gx2 += 48) { ctx.moveTo(Math.round(gx2) + 0.5, 0); ctx.lineTo(Math.round(gx2) + 0.5, H); }
      for (var gy2 = ((oy % 48) + 48) % 48; gy2 < H; gy2 += 48) { ctx.moveTo(0, Math.round(gy2) + 0.5); ctx.lineTo(W, Math.round(gy2) + 0.5); }
      ctx.strokeStyle = 'rgba(255,255,255,.035)'; ctx.stroke();
      project();
      // draw-in: segment i appears between st and st + .38 of the timeline
      for (var k = 0; k < STY.length; k++) {
        ctx.beginPath();
        for (var i = 0; i < N; i++) {
          if (segs[i][2] !== k) continue;
          var o = i * 6, fr = prog >= 1 ? 1 : clamp((prog - (i / N) * 0.62) / 0.38, 0, 1);
          if (fr <= 0) continue;
          ctx.moveTo(P[o], P[o + 1]);
          ctx.lineTo(P[o] + (P[o + 3] - P[o]) * fr, P[o + 1] + (P[o + 4] - P[o + 1]) * fr);
        }
        ctx.strokeStyle = STY[k][0]; ctx.setLineDash(STY[k][2] || []); ctx.stroke();
      }
      ctx.setLineDash([]);
      // projection lines: the photo sheet's top corners run back to the model's plinth (photo = drawing, built)
      if (sheetBox && prog > 0.5) {
        var li = 0, ri = 0;
        for (var c4 = 1; c4 < 4; c4++) { if (EP[c4 * 3] < EP[li * 3]) li = c4; if (EP[c4 * 3] > EP[ri * 3]) ri = c4; }
        ctx.globalAlpha = clamp((prog - 0.5) / 0.5, 0, 1);
        ctx.setLineDash([3, 5]);
        ctx.beginPath();
        ctx.moveTo(sheetBox.l, sheetBox.t); ctx.lineTo(EP[li * 3], EP[li * 3 + 1]);
        ctx.moveTo(sheetBox.r, sheetBox.t); ctx.lineTo(EP[ri * 3], EP[ri * 3 + 1]);
        ctx.strokeStyle = 'rgba(198,255,61,.34)'; ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#C6FF3D';
        ctx.fillRect(EP[li * 3] - 2, EP[li * 3 + 1] - 2, 4, 4); ctx.fillRect(EP[ri * 3] - 2, EP[ri * 3 + 1] - 2, 4, 4);
        ctx.globalAlpha = 1;
      }
      // grid bubbles + level labels
      if (prog > 0.6) {
        ctx.globalAlpha = clamp((prog - 0.6) / 0.4, 0, 1);
        ctx.font = '10px "JetBrains Mono", ui-monospace, monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        for (var j = 0; j < labels.length; j++) {
          var lx = LP[j * 3], ly = LP[j * 3 + 1];
          if (labels[j][2] === 'b') {
            ctx.beginPath(); ctx.arc(lx, ly, 9, 0, Math.PI * 2); ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.stroke();
            ctx.fillStyle = 'rgba(255,255,255,.78)'; ctx.fillText(labels[j][1], lx, ly + 0.5);
          } else { ctx.fillStyle = 'rgba(198,255,61,.9)'; ctx.fillText(labels[j][1], lx + 12, ly); }
        }
        ctx.globalAlpha = 1;
      }
      // laser scan: every 7 s a line sweeps down and lights the lines it crosses
      if (!staticMode && prog >= 1) {
        var cyc = ((tm - t0) % 7000) / 7000;
        if (cyc < 0.42) {
          var sy = (cyc / 0.42) * (H + 40) - 20;
          var gr = ctx.createLinearGradient(0, sy - 90, 0, sy);
          gr.addColorStop(0, 'rgba(198,255,61,0)'); gr.addColorStop(1, 'rgba(198,255,61,.07)');
          ctx.fillStyle = gr; ctx.fillRect(0, sy - 90, W, 90);
          ctx.beginPath(); ctx.moveTo(0, sy + 0.5); ctx.lineTo(W, sy + 0.5); ctx.strokeStyle = 'rgba(198,255,61,.55)'; ctx.stroke();
          ctx.beginPath();
          for (var q = 0; q < N; q++) {
            if (segs[q][2] === 3) continue;
            var oq = q * 6, y1 = P[oq + 1], y2 = P[oq + 4];
            if ((y1 - sy) * (y2 - sy) <= 0 || Math.abs(y1 - sy) < 3) { ctx.moveTo(P[oq], y1); ctx.lineTo(P[oq + 3], y2); }
          }
          ctx.strokeStyle = 'rgba(198,255,61,.75)'; ctx.stroke();
        }
      }
      // cursor: nearby lines glow lime; CAD crosshair + edge rulers
      if (desktop && mIn && !staticMode) {
        var R = 150, b1 = new Path2D(), b2 = new Path2D(), b3 = new Path2D();
        for (var m = 0; m < N; m++) {
          if (segs[m][2] === 3) continue;
          var om = m * 6, d = distSeg(mx, my, P[om], P[om + 1], P[om + 3], P[om + 4]);
          if (d < R) { var bp = d < R / 3 ? b1 : d < R * 2 / 3 ? b2 : b3; bp.moveTo(P[om], P[om + 1]); bp.lineTo(P[om + 3], P[om + 4]); }
        }
        ctx.lineWidth = 1.25;
        ctx.strokeStyle = 'rgba(198,255,61,.95)'; ctx.stroke(b1);
        ctx.strokeStyle = 'rgba(198,255,61,.55)'; ctx.stroke(b2);
        ctx.strokeStyle = 'rgba(198,255,61,.25)'; ctx.stroke(b3);
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(0, Math.round(my) + 0.5); ctx.lineTo(W, Math.round(my) + 0.5); ctx.moveTo(Math.round(mx) + 0.5, 0); ctx.lineTo(Math.round(mx) + 0.5, H);
        ctx.strokeStyle = 'rgba(198,255,61,.13)'; ctx.stroke();
        ctx.beginPath();
        for (var tx = 0; tx < W; tx += 8) { var tl = tx % 80 === 0 ? 9 : 4; ctx.moveTo(tx + 0.5, H - 1); ctx.lineTo(tx + 0.5, H - 1 - tl); }
        for (var ty = 0; ty < H; ty += 8) { var tl2 = ty % 80 === 0 ? 9 : 4; ctx.moveTo(W - 1, ty + 0.5); ctx.lineTo(W - 1 - tl2, ty + 0.5); }
        ctx.strokeStyle = 'rgba(255,255,255,.16)'; ctx.stroke();
        ctx.fillStyle = '#C6FF3D'; ctx.fillRect(Math.round(mx) - 1, H - 14, 2, 14); ctx.fillRect(W - 14, Math.round(my) - 1, 14, 2);
      }
    }
    var lastFrame = 0, slow = 0, frames = 0;
    function loop(tm) {
      if (!running) return;
      raf(loop);
      if (!desktop && tm - lastFrame < 31) return; // ~30 fps on phones
      lastFrame = tm;
      if (desktop && mIn) { tYaw = baseYaw + (mx / W - 0.5) * 0.62; tPitch = basePitch + (my / H - 0.5) * 0.16; }
      else { tYaw = baseYaw + Math.sin((tm - t0) * 0.00022) * 0.42; tPitch = basePitch + Math.sin((tm - t0) * 0.00013) * 0.05; }
      yaw += (tYaw - yaw) * 0.06; pitch += (tPitch - pitch) * 0.06;
      var a = now(); draw(tm); var spent = now() - a;
      // adaptive: if drawing is slow on this device, settle on a single static frame
      if (++frames > 20) { slow = spent > 14 ? slow + 1 : Math.max(0, slow - 1); if (slow > 24) { staticMode = true; running = false; draw(now()); } }
    }
    function start() { if (running || staticMode || !visible || doc.hidden) return; running = true; raf(loop); }
    function stop() { running = false; }
    layout();
    html.classList.add('cv-on');
    if (staticMode) { yaw = baseYaw; draw(now()); }
    else { var go = function () { drawStart = now(); start(); }; setTimeout(go, introOn ? 1100 : 120); draw(now()); }
    onResize(function (barOnly) { if (barOnly) return; layout(); draw(now()); });
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(function () { layout(); draw(now()); });
    setTimeout(function () { layout(); draw(now()); }, introOn ? 1500 : 700);
    onScroll(function (y) { scrollP = clamp(y / Math.max(1, H), 0, 1); if (staticMode) return; baseYaw = 0.7 + scrollP * 0.5; });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { visible = en[0].isIntersecting; if (visible) start(); else stop(); }).observe(host);
    doc.addEventListener('visibilitychange', function () { if (doc.hidden) stop(); else start(); });
    if (fine && !touch) {
      host.addEventListener('pointermove', function (e) { var r = host.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; mIn = true; }, { passive: true });
      host.addEventListener('pointerleave', function () { mIn = false; });
    }
  }

  /* ------------------------------------------------------------------
     Page heads: masked title entrance + decode
  ------------------------------------------------------------------ */
  $$('.ph').forEach(function (ph) { setTimeout(function () { ph.classList.add('go'); $$('.ph-k [data-scramble]', ph).forEach(scramble); }, 80); });

  /* ------------------------------------------------------------------
     Statement: words light up as you scroll (plan → lime)
  ------------------------------------------------------------------ */
  $$('[data-words]').forEach(function (el) {
    if (reduce) return;
    var wrap = function (node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = doc.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (t) {
            if (!t) return;
            if (/^\s+$/.test(t)) frag.appendChild(doc.createTextNode(t));
            else { var s = doc.createElement('span'); s.className = 'w'; s.textContent = t; frag.appendChild(s); }
          });
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1) wrap(n);
      });
    };
    wrap(el);
    html.classList.add('words-on');
    var ws = $$('.w', el), ems = $$('em', el);
    onScroll(function () {
      var r = el.getBoundingClientRect(), vh = window.innerHeight;
      var p = clamp((vh * 0.95 - r.top) / (vh * 0.5), 0, 1); // fully lit once the heading passes 45 % of the screen
      var n = Math.round(p * ws.length);
      for (var i = 0; i < ws.length; i++) ws[i].classList.toggle('on', i < n);
      ems.forEach(function (em) { var w = $$('.w', em); em.classList.toggle('on', w.length > 0 && w.every(function (x) { return x.classList.contains('on'); })); });
    });
    requestFrame();
  });

  /* ------------------------------------------------------------------
     Selected work: sticky stage, the track moves sideways with scroll
  ------------------------------------------------------------------ */
  var hg = $('.hg');
  if (hg) {
    var stage = $('.hg-stage', hg), track = $('.hg-track', hg), rail = $('.hg-rail', hg), hgTitle = $('.hg-title', hg), hgN = $('[data-hg-n]', hg), hgLast = -1;
    var hItems = $$('.hg-item', hg), hImgs = hItems.map(function (it) { return $('.media > img', it); });
    var mqH = window.matchMedia('(min-width: 900px)');
    var dist = 0, top0 = 0, lefts = [], widths = [];
    var hgUpdate = function (y) {
      if (!hgOn) return;
      var p = dist ? clamp((y - top0) / dist, 0, 1) : 0, x = -p * dist, W = window.innerWidth;
      track.style.transform = 'translate3d(' + x.toFixed(1) + 'px,0,0)';
      if (rail) rail.style.setProperty('--hp', p.toFixed(4));
      if (hgTitle) hgTitle.style.transform = 'translate3d(' + (p * dist * 0.22).toFixed(1) + 'px,0,0)';
      var nearest = 0, best = 1e9;
      for (var i = 0; i < hItems.length; i++) {
        var l = lefts[i] + x, w = widths[i], dc = Math.abs(l + w / 2 - W / 2);
        if (dc < best) { best = dc; nearest = i; }
        if ((l < W * 0.86 && l + w > 0 && y > top0 - window.innerHeight * 0.5) || p >= 1) show(hItems[i]);
        if (hImgs[i]) hImgs[i].style.setProperty('--px', (-((l + w / 2 - W / 2) / W) * 4).toFixed(2) + '%');
      }
      if (hgN && nearest !== hgLast) { hgLast = nearest; hgN.textContent = pad(nearest + 1); }
    };
    var hgMeasure = function () {
      var want = mqH.matches && !reduce;
      if (want !== hgOn) { hgOn = want; hg.classList.toggle('is-h', hgOn); if (!hgOn) { stage.style.height = ''; track.style.transform = ''; if (hgTitle) hgTitle.style.transform = ''; checkPositions(); } }
      if (!hgOn) return;
      track.style.transform = 'none';
      dist = Math.max(0, track.scrollWidth - window.innerWidth);
      stage.style.height = (dist + window.innerHeight) + 'px';
      top0 = stage.getBoundingClientRect().top + (window.scrollY || 0);
      lefts = hItems.map(function (it) { return it.offsetLeft; });
      widths = hItems.map(function (it) { return it.offsetWidth; });
      hgUpdate(window.scrollY || 0);
    };
    hgMeasure();
    onScroll(hgUpdate);
    onResize(function (barOnly) { if (!barOnly) hgMeasure(); });
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(hgMeasure);
    window.addEventListener('load', hgMeasure);
  }

  /* ------------------------------------------------------------------
     Drifting giant words, project cover zoom, next-project expansion
  ------------------------------------------------------------------ */
  if (!reduce) {
    var drifts = $$('[data-drift]');
    if (drifts.length) onScroll(function () {
      var vh = window.innerHeight;
      drifts.forEach(function (el) {
        var r = el.getBoundingClientRect(); if (r.bottom < -100 || r.top > vh + 100) return;
        var p = ((r.top + r.height / 2) - vh / 2) / vh;
        el.style.setProperty('--dx', (p * parseFloat(el.getAttribute('data-drift'))).toFixed(2) + 'vw');
      });
    });
    var exits = $$('[data-exit]');
    if (exits.length) onScroll(function (y) { if (y > window.innerHeight * 1.6) return; exits.forEach(function (el) { el.style.setProperty('--ex', (-y * 0.14).toFixed(1) + 'px'); }); });
    var cover = $('.pc--full .pc-media');
    if (cover) onScroll(function (y) { var vh = window.innerHeight; if (y > vh * 1.2) return; cover.style.setProperty('--cs', (1 + clamp(y / vh, 0, 1) * 0.08).toFixed(4)); });
    var nxs = $('.nx-stage'), nxf = $('.nx-frame');
    if (nxs && nxf) onScroll(function () {
      var r = nxs.getBoundingClientRect(), vh = window.innerHeight;
      if (r.top > vh || r.bottom < 0) return;
      var p = clamp(1 - r.top / vh, 0, 1), e = 1 - Math.pow(1 - p, 3);
      nxf.style.setProperty('--nx', (0.6 + 0.4 * e).toFixed(4));
    });
  } else { $$('.nx-frame').forEach(function (f) { f.style.setProperty('--nx', '1'); }); }
  requestFrame();

  /* ------------------------------------------------------------------
     CAD cursor (desktop mouse only) + magnetic buttons
  ------------------------------------------------------------------ */
  if (fine && !touch && !reduce) {
    html.classList.add('has-cursor');
    var cur = doc.createElement('div'); cur.className = 'cur is-hidden'; cur.setAttribute('aria-hidden', 'true');
    cur.innerHTML = '<i class="cur-h"></i><i class="cur-v"></i><i class="cur-sq"></i><span class="cur-xy"></span><span class="cur-tag"></span>';
    body.appendChild(cur);
    var cxy = $('.cur-xy', cur), ctag = $('.cur-tag', cur);
    var cmx = -200, cmy = -200, cPending = false, lastTarget = null;
    var classify = function (t) {
      if (!t || !t.closest) return;
      var c = t.closest('[data-cursor]'), link = t.closest('a, button, label, select, summary, [role="button"]'), text = t.closest('input:not([type="radio"]):not([type="checkbox"]), textarea');
      cur.classList.toggle('on-text', !!text);
      if (c && !text) { ctag.textContent = c.getAttribute('data-cursor'); cur.classList.add('is-tag'); cur.classList.remove('is-link'); }
      else { cur.classList.remove('is-tag'); cur.classList.toggle('is-link', !!link); }
      var lime = t.closest('.cta'), light = !lime && t.closest('.svc, .sec--light, .pb');
      cur.classList.toggle('on-lime', !!lime); cur.classList.toggle('on-light', !!light);
    };
    var paint = function () {
      cPending = false;
      cur.style.transform = 'translate3d(' + cmx + 'px,' + cmy + 'px,0)';
      cxy.textContent = 'X ' + pad(cmx, 4) + '  Y ' + pad(cmy, 4);
    };
    doc.addEventListener('pointermove', function (e) {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      cmx = e.clientX; cmy = e.clientY; cur.classList.remove('is-hidden');
      if (e.target !== lastTarget) { lastTarget = e.target; classify(e.target); }
      if (!cPending) { cPending = true; raf(paint); }
    }, { passive: true });
    onScroll(function () { if (cmx < 0) return; var t = doc.elementFromPoint(cmx, cmy); if (t !== lastTarget) { lastTarget = t; classify(t); } });
    doc.addEventListener('mouseout', function (e) { if (!e.relatedTarget) cur.classList.add('is-hidden'); });
    doc.addEventListener('pointerover', function (e) { if (e.target && e.target.tagName === 'IFRAME') cur.classList.add('is-hidden'); }, { passive: true });
    $$('[data-magnetic]').forEach(function (b) {
      b.addEventListener('pointermove', function (e) {
        var r = b.getBoundingClientRect();
        b.style.setProperty('--bx', clamp((e.clientX - (r.left + r.width / 2)) * 0.2, -10, 10).toFixed(1) + 'px');
        b.style.setProperty('--by', clamp((e.clientY - (r.top + r.height / 2)) * 0.3, -8, 8).toFixed(1) + 'px');
      });
      b.addEventListener('pointerleave', function () { b.style.setProperty('--bx', '0px'); b.style.setProperty('--by', '0px'); });
    });
  }

  /* ------------------------------------------------------------------
     Footer wordmark fits the width exactly
  ------------------------------------------------------------------ */
  var fw = $('.ft-word');
  if (fw) {
    var fitWord = function () {
      fw.style.fontSize = '';
      var box = fw.parentElement, cs = getComputedStyle(box);
      var avail = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      var w = fw.getBoundingClientRect().width;
      if (w > 0 && avail > 0) fw.style.fontSize = (parseFloat(getComputedStyle(fw).fontSize) * (avail / w) * 0.995).toFixed(2) + 'px';
    };
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(fitWord); else fitWord();
    onResize(function (barOnly) { if (!barOnly) fitWord(); });
  }

  /* ------------------------------------------------------------------
     Drag-to-scroll strips (mouse) with momentum; native swipe on touch
  ------------------------------------------------------------------ */
  $$('[data-drag]').forEach(function (strip) {
    if (fine) strip.setAttribute('data-cursor', 'Drag');
    var down = false, moved = false, sx = 0, sl = 0, vx = 0, lx = 0, lt = 0;
    strip.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      down = true; moved = false; sx = lx = e.clientX; sl = strip.scrollLeft; lt = now(); vx = 0;
    });
    window.addEventListener('pointermove', function (e) {
      if (!down) return;
      var dx = e.clientX - sx;
      if (!moved && Math.abs(dx) > 6) { moved = true; strip.classList.add('is-drag'); }
      if (moved) { strip.scrollLeft = sl - dx; var t = now(); vx = (e.clientX - lx) / Math.max(1, t - lt); lx = e.clientX; lt = t; }
    });
    window.addEventListener('pointerup', function () {
      if (!down) return; down = false;
      if (!moved) return;
      var v = -vx * 16;
      var glide = function () {
        if (Math.abs(v) < 0.5 || reduce) { strip.classList.remove('is-drag'); return; }
        strip.scrollLeft += v; v *= 0.92; raf(glide);
      };
      raf(glide);
    });
    strip.addEventListener('click', function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
  });

  // strip scroll rail (shows there is more to the side)
  $$('.vs').forEach(function (sec) {
    var strip = $('.vs-strip', sec), rail = $('.vs-rail', sec); if (!strip || !rail) return;
    var upd = function () {
      var max = strip.scrollWidth - strip.clientWidth, vis = strip.scrollWidth ? strip.clientWidth / strip.scrollWidth : 1, p = max > 0 ? strip.scrollLeft / max : 0;
      rail.style.setProperty('--vw', (Math.min(1, vis) * 100).toFixed(2) + '%');
      rail.style.setProperty('--vx', (p * rail.clientWidth * (1 - Math.min(1, vis))).toFixed(1) + 'px');
    };
    strip.addEventListener('scroll', upd, { passive: true }); onResize(upd); window.addEventListener('load', upd); upd();
  });

  /* ------------------------------------------------------------------
     Lightweight YouTube: poster first, iframe only on press
  ------------------------------------------------------------------ */
  $$('[data-yt]').forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      var id = btn.getAttribute('data-yt'), frame = btn.closest('.vid-frame');
      if (!frame) { window.open(btn.href, '_blank', 'noopener'); return; }
      var ifr = doc.createElement('iframe');
      ifr.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(id) + '?autoplay=1&rel=0&modestbranding=1&playsinline=1';
      ifr.title = btn.getAttribute('data-title') || 'Project video';
      ifr.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
      ifr.allowFullscreen = true;
      ifr.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
      $$('.media, .vposter', frame).forEach(function (m) { m.remove(); });
      btn.remove();
      frame.appendChild(ifr);
      ifr.focus();
    });
  });

  /* ------------------------------------------------------------------
     WhatsApp helpers
  ------------------------------------------------------------------ */
  function openWa(text) {
    var url = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(text);
    var w = window.open(url, '_blank', 'noopener');
    if (!w) window.location.href = url;
  }
  function val(form, name) {
    var el = form.elements[name]; if (!el) return '';
    if (el.length && !el.nodeName) { for (var i = 0; i < el.length; i++) if (el[i].checked) return el[i].value; return ''; }
    if (el.type === 'radio' || el.type === 'checkbox') return el.checked ? el.value : '';
    return (el.value || '').trim();
  }
  function setErr(form, name, on) { var el = form.elements[name]; if (!el || !el.closest) return; var f = el.closest('.field'); if (f) f.classList.toggle('has-err', on); el.setAttribute('aria-invalid', on ? 'true' : 'false'); }
  function compact(lines) { return lines.filter(function (l, i, a) { return l !== '' || (i > 0 && a[i - 1] !== ''); }).join('\n').replace(/\n+$/, ''); }
  var DIRS = { N: ['North', 0], NE: ['North-east', 45], E: ['East', 90], SE: ['South-east', 135], S: ['South', 180], SW: ['South-west', 225], W: ['West', 270], NW: ['North-west', 315] };
  var fmt1 = function (n) { return (Math.round(n * 10) / 10).toLocaleString('en-IN', { maximumFractionDigits: 1 }); };
  var fmtInt = function (n) { return Math.round(n).toLocaleString('en-IN'); };

  /* ------------------------------------------------------------------
     Plot-brief drawing tool: a live site plan that redraws as you type
  ------------------------------------------------------------------ */
  $$('[data-plot-form]').forEach(function (form) {
    var svg = $('.pt-svg', form); if (!svg) return;
    var q = function (s) { return $(s, svg); };
    var rect = q('.pt-rect'), dwL = q('.pt-dw-l'), tw = q('.pt-tw'), dlL = q('.pt-dl-l'), tl = q('.pt-tl'), area = q('.pt-area'), area2 = q('.pt-area2');
    var roadL = q('.pt-road-l'), roadC = q('.pt-road-c'), rl = q('.pt-rl'), road2L = q('.pt-road2-l'), road2C = q('.pt-road2-c'), rl2 = q('.pt-rl2');
    var nr = q('.pt-nr'), nt = q('.pt-nt'), floorsG = q('.pt-floors'), et = q('.pt-et'), sb = q('.pt-sb'), s1t = q('.pt-s1t');
    var dialPlot = $('.dial-plot', form), legend = $('[data-facing-legend]', form), live = $('[data-pt-live]', form), scaleK = $('[data-pt-scale]', form);
    var unitLabels = $$('[data-unit-label]', form);
    var tb = function (k) { return $('[data-tb="' + k + '"]', form); }, tbCell = function (k) { return $('[data-tb-cell="' + k + '"]', form); };
    // compass ring ticks
    var ticks = $('.dial-ticks', form);
    if (ticks) { var d = ''; for (var a = 0; a < 360; a += 15) { var rad = a * Math.PI / 180, r1 = a % 45 === 0 ? 88 : 96; d += 'M' + (Math.sin(rad) * r1).toFixed(1) + ' ' + (-Math.cos(rad) * r1).toFixed(1) + 'L' + (Math.sin(rad) * 103).toFixed(1) + ' ' + (-Math.cos(rad) * 103).toFixed(1); } ticks.innerHTML = '<path d="' + d + '"/>'; }
    var AX = 76, AY = 112, AW = 380, AH = 322;
    var cur = { x: 0, y: 0, w: 0, h: 0, rot: 0 }, tgt = { x: 0, y: 0, w: 0, h: 0, rot: 0 }, animating = false, first = true;
    // a laser line sweeps across the plot whenever its size changes; the area counts up
    var sweepEl = q('.pt-sweep'), sweepT0 = 0, sweepOn = false, lastSize = '', areaShown = 0, areaT0 = 0, areaFrom = 0, areaTo = 0, areaFmt = null, areaOn = false;
    var sweepStep = function () {
      var p = (now() - sweepT0) / 800;
      if (p >= 1) { sweepEl.style.opacity = '0'; sweepOn = false; return; }
      var e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2, x = cur.x + cur.w * e;
      sweepEl.setAttribute('x1', x.toFixed(1)); sweepEl.setAttribute('x2', x.toFixed(1));
      sweepEl.setAttribute('y1', (cur.y - 8).toFixed(1)); sweepEl.setAttribute('y2', (cur.y + cur.h + 8).toFixed(1));
      sweepEl.style.opacity = String(p < 0.85 ? 1 : (1 - p) / 0.15);
      raf(sweepStep);
    };
    var sweep = function () { if (reduce || !sweepEl) return; sweepT0 = now(); if (!sweepOn) { sweepOn = true; raf(sweepStep); } };
    var areaStep = function () {
      var p = clamp((now() - areaT0) / 520, 0, 1), e = 1 - Math.pow(1 - p, 3);
      areaShown = areaFrom + (areaTo - areaFrom) * e;
      area.textContent = areaFmt(areaShown);
      if (p < 1) raf(areaStep); else areaOn = false;
    };
    var countArea = function (to, fmtFn) {
      areaFmt = fmtFn;
      if (reduce || first) { areaShown = to; area.textContent = fmtFn(to); return; }
      areaFrom = areaShown; areaTo = to; areaT0 = now();
      if (!areaOn) { areaOn = true; raf(areaStep); }
    };
    var num = function (n) { var v = parseFloat(String(val(form, n)).replace(',', '.')); return isFinite(v) && v > 0 && v < 100000 ? v : 0; };
    var unit = function () { return val(form, 'unit') === 'm' ? 'm' : 'ft'; };
    var fmtLen = function (v, u) {
      if (u === 'm') return (Math.round(v * 100) / 100).toString() + ' M';
      var ft = Math.floor(v), inch = Math.round((v - ft) * 12); if (inch === 12) { ft++; inch = 0; }
      return ft + '′-' + inch + '″';
    };
    var setAttrs = function () {
      var x = cur.x, y = cur.y, w = cur.w, h = cur.h;
      rect.setAttribute('x', x.toFixed(1)); rect.setAttribute('y', y.toFixed(1)); rect.setAttribute('width', Math.max(1, w).toFixed(1)); rect.setAttribute('height', Math.max(1, h).toFixed(1));
      var dy = y - 24;
      dwL.setAttribute('d', 'M' + x + ' ' + (y - 6) + 'V' + (y - 32) + 'M' + (x + w) + ' ' + (y - 6) + 'V' + (y - 32) + 'M' + (x - 8) + ' ' + dy + 'H' + (x + w + 8) + 'M' + (x - 5) + ' ' + (dy + 5) + 'L' + (x + 5) + ' ' + (dy - 5) + 'M' + (x + w - 5) + ' ' + (dy + 5) + 'L' + (x + w + 5) + ' ' + (dy - 5));
      tw.setAttribute('x', (x + w / 2).toFixed(1)); tw.setAttribute('y', (dy - 9).toFixed(1));
      var dx = x + w + 24;
      dlL.setAttribute('d', 'M' + (x + w + 6) + ' ' + y + 'H' + (x + w + 32) + 'M' + (x + w + 6) + ' ' + (y + h) + 'H' + (x + w + 32) + 'M' + dx + ' ' + (y - 8) + 'V' + (y + h + 8) + 'M' + (dx - 5) + ' ' + (y + 5) + 'L' + (dx + 5) + ' ' + (y - 5) + 'M' + (dx - 5) + ' ' + (y + h + 5) + 'L' + (dx + 5) + ' ' + (y + h - 5));
      tl.setAttribute('x', (dx + 16).toFixed(1)); tl.setAttribute('y', (y + h / 2).toFixed(1)); tl.setAttribute('transform', 'rotate(90 ' + (dx + 16).toFixed(1) + ' ' + (y + h / 2).toFixed(1) + ')');
      area.setAttribute('x', (x + w / 2).toFixed(1)); area.setAttribute('y', (y + h / 2 + 4).toFixed(1));
      area2.setAttribute('x', (x + w / 2).toFixed(1)); area2.setAttribute('y', (y + h / 2 + 28).toFixed(1));
      var ry = y + h + 18;
      roadL.setAttribute('d', 'M' + (x - 34) + ' ' + ry + 'H' + (x + w + 34) + 'M' + (x - 34) + ' ' + (ry + 34) + 'H' + (x + w + 34));
      roadC.setAttribute('d', 'M' + (x - 34) + ' ' + (ry + 17) + 'H' + (x + w + 34));
      rl.setAttribute('x', (x + w / 2).toFixed(1)); rl.setAttribute('y', (ry + 52).toFixed(1));
      var rx = x - 18;
      road2L.setAttribute('d', 'M' + rx + ' ' + (y - 20) + 'V' + (ry + 34) + 'M' + (rx - 34) + ' ' + (y - 20) + 'V' + (ry + 34));
      road2C.setAttribute('d', 'M' + (rx - 17) + ' ' + (y - 20) + 'V' + (ry + 34));
      rl2.setAttribute('x', (rx - 46).toFixed(1)); rl2.setAttribute('y', (y + h / 2).toFixed(1)); rl2.setAttribute('transform', 'rotate(-90 ' + (rx - 46).toFixed(1) + ' ' + (y + h / 2).toFixed(1) + ')');
      if (nr) nr.setAttribute('transform', 'rotate(' + cur.rot.toFixed(2) + ')');
      if (nt) { var rr = cur.rot * Math.PI / 180; nt.setAttribute('x', (Math.sin(rr) * 38).toFixed(1)); nt.setAttribute('y', (-Math.cos(rr) * 38).toFixed(1)); }
    };
    var step = function () {
      var k = 0.2, done = true;
      ['x', 'y', 'w', 'h', 'rot'].forEach(function (p) { var dlt = tgt[p] - cur[p]; if (Math.abs(dlt) > 0.05) { cur[p] += dlt * k; done = false; } else cur[p] = tgt[p]; });
      setAttrs();
      if (!done) raf(step); else animating = false;
    };
    var update = function () {
      var u = unit(), W = num('plotw'), L = num('plotl');
      unitLabels.forEach(function (el) { el.textContent = u; });
      if (scaleK) scaleK.textContent = u === 'm' ? 'Units — metres' : 'Units — feet';
      var w = W || (u === 'm' ? 9 : 30), l = L || (u === 'm' ? 15 : 50);
      var s = Math.min(AW / w, AH / l);
      tgt.w = w * s; tgt.h = l * s; tgt.x = AX + (AW - tgt.w) / 2; tgt.y = AY + (AH - tgt.h) / 2;
      var f = val(form, 'facing'), bearing = DIRS[f] ? DIRS[f][1] : null, corner = !!(form.elements.corner && form.elements.corner.checked);
      var rot = bearing === null ? 0 : 180 - bearing;
      var diff = ((rot - tgt.rot) % 360 + 540) % 360 - 180; tgt.rot = tgt.rot + diff; // shortest turn
      tw.textContent = W ? fmtLen(W, u) : 'WIDTH';
      tl.textContent = L ? fmtLen(L, u) : 'LENGTH';
      var sqft = 0, sqm = 0;
      if (W && L) { if (u === 'ft') { sqft = W * L; sqm = sqft * 0.09290304; } else { sqm = W * L; sqft = sqm / 0.09290304; } }
      if (W && L) countArea(u === 'ft' ? sqft : sqm, u === 'ft' ? function (v) { return fmtInt(v) + ' SQ FT'; } : function (v) { return fmt1(v) + ' M²'; });
      else { areaShown = 0; area.textContent = ''; }
      var sizeKey = W + 'x' + L + u;
      if (sizeKey !== lastSize) { if (!first && W && L) sweep(); lastSize = sizeKey; }
      area2.textContent = (W && L) ? (u === 'ft' ? fmt1(sqm) + ' M² · ' + fmt1(sqft / 9) + ' GAJ' : fmtInt(sqft) + ' SQ FT · ' + fmt1(sqft / 9) + ' GAJ') : 'TYPE THE SIZE';
      rl.textContent = bearing === null ? 'ROAD · FRONT' : 'ROAD · ' + DIRS[f][0].toUpperCase();
      form.classList.toggle('is-corner', corner); form.classList.toggle('has-facing', bearing !== null);
      if (dialPlot) { dialPlot.style.setProperty('--rot', (bearing || 0) + 'deg'); dialPlot.classList.toggle('is-set', bearing !== null); }
      if (legend) legend.innerHTML = bearing === null ? 'Pick the side your road is on' : 'Faces ' + DIRS[f][0].toLowerCase() + (corner ? '<span>Corner plot · road on two sides</span>' : '');
      // floors elevation
      var fi = $('input[name="floors"]:checked', form), fn = fi ? parseInt(fi.getAttribute('data-n'), 10) || 0 : 0, fh = 38, gy = 520, g = '';
      for (var i = 0; i < fn; i++) g += '<rect x="540" y="' + (gy - (i + 1) * fh) + '" width="70" height="' + (fh - 4) + '"/><text x="530" y="' + (gy - i * fh - fh / 2 + 2) + '" text-anchor="end">' + (i === 0 ? 'G' : 'F' + i) + '</text>';
      if (fi && fn === 0) g = '<text x="575" y="500" text-anchor="middle">?</text>';
      if (floorsG) floorsG.innerHTML = g;
      if (et) et.setAttribute('y', String(fn ? gy - fn * fh - 14 : 470));
      // scale bar: a real measure of this drawing
      var opts = u === 'm' ? [1, 2, 5, 10, 20, 50] : [5, 10, 20, 25, 50, 100], len = opts[0];
      for (var j = 0; j < opts.length; j++) if (opts[j] * s <= 120) len = opts[j];
      var bl = len * s;
      if (sb) sb.setAttribute('d', 'M40 566H' + (40 + bl).toFixed(1) + 'M40 560V572M' + (40 + bl / 2).toFixed(1) + ' 562V570M' + (40 + bl).toFixed(1) + ' 560V572');
      if (s1t) { s1t.setAttribute('x', (40 + bl).toFixed(1)); s1t.textContent = len + (u === 'm' ? ' M' : ' FT'); }
      // title block (cells appear only when there is something to show)
      var city = val(form, 'city'), floors = val(form, 'floors'), beds = val(form, 'bedrooms');
      if (tb('title')) tb('title').textContent = 'Sheet 01 — ' + (city ? city : (W && L ? 'plot ' + fmt1(W) + ' × ' + fmt1(L) + ' ' + u : 'start typing'));
      var setCell = function (k, v) { var c = tbCell(k); if (!c) return; c.hidden = !v; if (v) tb(k).textContent = v; };
      setCell('area', (W && L) ? (u === 'ft' ? fmtInt(sqft) + ' sq ft' : fmt1(sqm) + ' m²') : '');
      setCell('facing', bearing === null ? '' : DIRS[f][0] + (corner ? ' + corner' : ''));
      setCell('floors', floors); setCell('bedrooms', beds); setCell('city', city);
      if (live) live.textContent = (W && L) ? 'Plot ' + fmt1(W) + ' by ' + fmt1(L) + ' ' + (u === 'm' ? 'metres' : 'feet') + ', ' + (u === 'ft' ? fmtInt(sqft) + ' square feet' : fmt1(sqm) + ' square metres') + (bearing === null ? '' : ', road on the ' + DIRS[f][0].toLowerCase() + ' side') : '';
      if (first || reduce) { first = false; cur.x = tgt.x; cur.y = tgt.y; cur.w = tgt.w; cur.h = tgt.h; cur.rot = tgt.rot; setAttrs(); return; }
      if (!animating) { animating = true; raf(step); }
    };
    form.addEventListener('input', update); form.addEventListener('change', update); update();
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var u = unit(), W = num('plotw'), L = num('plotl');
      setErr(form, 'plotw', !W); setErr(form, 'plotl', !L);
      if (!W || !L) { var fst = form.elements[!W ? 'plotw' : 'plotl']; if (fst) fst.focus(); return; }
      var f = val(form, 'facing'), sqft = u === 'ft' ? W * L : (W * L) / 0.09290304, sqm = sqft * 0.09290304;
      var size = u === 'ft'
        ? fmt1(W) + ' ft (front) × ' + fmt1(L) + ' ft (depth) = ' + fmtInt(sqft) + ' sq ft (' + fmt1(sqm) + ' m², ' + fmt1(sqft / 9) + ' gaj)'
        : fmt1(W) + ' m (front) × ' + fmt1(L) + ' m (depth) = ' + fmt1(sqm) + ' m² (' + fmtInt(sqft) + ' sq ft)';
      openWa(compact([
        'Hello Vision Infinity Architect,',
        'I would like a design for my plot. Here is my plot brief:',
        '',
        '— PLOT BRIEF —',
        'Plot size: ' + size,
        'Facing / road side: ' + (DIRS[f] ? DIRS[f][0] : 'Not sure yet'),
        (form.elements.corner && form.elements.corner.checked) ? 'Corner plot: Yes' : '',
        val(form, 'floors') ? 'Floors: ' + val(form, 'floors') : '',
        val(form, 'bedrooms') ? 'Bedrooms: ' + val(form, 'bedrooms') : '',
        val(form, 'city') ? 'City / site: ' + val(form, 'city') : '',
        val(form, 'needs') ? 'Requirements: ' + val(form, 'needs') : '',
        '',
        val(form, 'name') ? 'Name: ' + val(form, 'name') : '',
        '(Sent from the website plot brief)'
      ]));
    });
  });

  $$('[data-enquiry-form]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = val(form, 'name'), msg = val(form, 'message');
      setErr(form, 'name', !name); setErr(form, 'message', !msg);
      if (!name || !msg) { form.elements[!name ? 'name' : 'message'].focus(); return; }
      openWa(compact([
        'Hello Vision Infinity Architect,',
        '',
        'Name: ' + name,
        val(form, 'phone') ? 'Phone: ' + val(form, 'phone') : '',
        val(form, 'type') ? 'Project type: ' + val(form, 'type') : '',
        val(form, 'location') ? 'Location: ' + val(form, 'location') : '',
        '',
        msg,
        '',
        '(Sent from the website enquiry form)'
      ]));
    });
  });
  $$('.field input, .field textarea').forEach(function (el) { el.addEventListener('input', function () { var f = el.closest('.field'); if (f && el.value.trim()) { f.classList.remove('has-err'); el.removeAttribute('aria-invalid'); } }); });

  /* ------------------------------------------------------------------
     Floating WhatsApp — after the first screen, never over the footer
  ------------------------------------------------------------------ */
  var wa = $('.wa-float'), footer = $('.ft'), footerVisible = false, typing = false;
  var waLastY = window.scrollY || 0, waRest = true, waTimer = null;
  function updateWa(y) {
    if (!wa) return;
    if (y > waLastY + 3) { waRest = false; clearTimeout(waTimer); waTimer = setTimeout(function () { waRest = true; updateWa(window.scrollY || 0); }, 900); }
    else if (y < waLastY - 3) waRest = true;
    waLastY = y;
    wa.classList.toggle('is-on', waRest && y > window.innerHeight * 0.7 && !footerVisible && !typing && !html.classList.contains('menu-open'));
  }
  if (wa && footer && 'IntersectionObserver' in window) new IntersectionObserver(function (en) { footerVisible = en[0].isIntersecting; updateWa(window.scrollY || 0); }, { rootMargin: '0px 0px 60px 0px' }).observe(footer);
  doc.addEventListener('focusin', function (e) { if (/INPUT|TEXTAREA|SELECT/.test(e.target.nodeName)) { typing = true; updateWa(window.scrollY || 0); } });
  doc.addEventListener('focusout', function () { typing = false; setTimeout(function () { updateWa(window.scrollY || 0); }, 60); });
  onScroll(updateWa);

  /* ------------------------------------------------------------------
     Work index: filters (sliding underline + FLIP), Index ⇄ Grid, preview
  ------------------------------------------------------------------ */
  var wk = $('.wk');
  if (wk) {
    var items = $$('.wk-i', wk), fbtns = $$('.wk-filters button', wk), vbtns = $$('.wk-view button', wk), ul = $('.wk-ul', wk), countEl = $('[data-count]');
    var moveUl = function () {
      var b = fbtns.filter(function (x) { return x.getAttribute('aria-pressed') === 'true'; })[0];
      if (!b || !ul) return;
      ul.style.setProperty('--ux', b.offsetLeft + 'px');
      ul.style.setProperty('--uy', (b.offsetTop + b.offsetHeight - 9) + 'px');
      ul.style.setProperty('--uw', b.offsetWidth + 'px');
    };
    var filterRun = 0;
    var applyFilter = function (cat, instant) {
      fbtns.forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-filter') === cat ? 'true' : 'false'); });
      moveUl();
      var shown = 0, run = ++filterRun;
      var match = function (it) { return cat === 'all' || it.getAttribute('data-cat') === cat; };
      items.forEach(function (it) { if (match(it)) shown++; });
      if (instant || reduce) {
        items.forEach(function (it) { it.classList.toggle('is-gone', !match(it)); it.classList.remove('is-out'); it.style.transform = ''; });
      } else {
        items.forEach(function (it) { if (!match(it) && !it.classList.contains('is-gone')) it.classList.add('is-out'); });
        setTimeout(function () {
          if (run !== filterRun) return;
          var firstR = new Map();
          items.forEach(function (it) { if (match(it) && !it.classList.contains('is-gone')) firstR.set(it, it.getBoundingClientRect()); });
          items.forEach(function (it) { var m = match(it); it.classList.toggle('is-gone', !m); if (!m) it.classList.remove('is-out'); });
          var k = 0;
          items.forEach(function (it) {
            if (!match(it)) return;
            $$('.rv, .rv-img', it).forEach(function (r) { r.classList.add('in'); });
            var a = firstR.get(it);
            if (a) {
              var b = it.getBoundingClientRect(), dx = a.left - b.left, dy = a.top - b.top;
              if (dx || dy) { it.style.transition = 'none'; it.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; void it.offsetWidth; it.style.transition = ''; it.style.transform = ''; }
            } else {
              it.classList.add('is-out'); void it.offsetWidth;
              (function (el, dl) { setTimeout(function () { el.classList.remove('is-out'); }, dl); })(it, Math.min(k++, 8) * 55);
            }
          });
        }, 300);
      }
      if (countEl) countEl.textContent = pad(shown);
      if (history.replaceState) history.replaceState(null, '', cat === 'all' ? location.pathname : '#' + cat);
    };
    fbtns.forEach(function (b) { b.addEventListener('click', function () { applyFilter(b.getAttribute('data-filter')); }); });
    var initial = (location.hash || '').replace('#', '');
    if (initial && fbtns.some(function (b) { return b.getAttribute('data-filter') === initial; })) applyFilter(initial, true);
    moveUl(); onResize(moveUl); if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(moveUl);

    var setView = function (v) {
      wk.classList.toggle('is-grid', v === 'grid');
      vbtns.forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-view') === v ? 'true' : 'false'); });
      try { localStorage.setItem('via-view', v); } catch (e) {}
      if (v === 'grid') { pvHide(); setTimeout(checkPositions, 50); }
    };
    vbtns.forEach(function (b) { b.addEventListener('click', function () { setView(b.getAttribute('data-view')); }); });

    var pv = null, pvHide = function () { if (pv) pv.classList.remove('is-on'); };
    try { if (localStorage.getItem('via-view') === 'grid') setView('grid'); } catch (e) {}

    if (fine && !touch) {
      pv = doc.createElement('div'); pv.className = 'wpv'; pv.setAttribute('aria-hidden', 'true');
      pv.innerHTML = '<div class="wpv-in"><div class="wpv-img"></div><span class="crops"></span><p class="wpv-cap mono"><b></b><span></span></p></div>';
      body.appendChild(pv);
      var pimg = $('.wpv-img', pv), pcN = $('.wpv-cap b', pv), pcK = $('.wpv-cap span', pv), pin = $('.wpv-in', pv);
      var ppx = 0, ppy = 0, ptx = 0, pty = 0, pOn = false, pRun = false, pFirst = true;
      var pLoop = function () {
        ppx += (ptx - ppx) * 0.16; ppy += (pty - ppy) * 0.16;
        pin.style.setProperty('--rot', clamp((ptx - ppx) * 0.05, -7, 7).toFixed(2) + 'deg');
        pv.style.transform = 'translate3d(' + ppx.toFixed(1) + 'px,' + ppy.toFixed(1) + 'px,0)';
        if (pOn || Math.abs(ptx - ppx) > 0.5 || Math.abs(pty - ppy) > 0.5) raf(pLoop); else pRun = false;
      };
      doc.addEventListener('pointermove', function (e) {
        var w = pv.offsetWidth || 360, h = pv.offsetHeight || 300;
        ptx = e.clientX + 36; if (ptx + w > window.innerWidth - 16) ptx = e.clientX - 36 - w;
        pty = clamp(e.clientY - h / 2, 12, window.innerHeight - h - 12);
        if (pFirst) { ppx = ptx; ppy = pty; pFirst = false; }
      }, { passive: true });
      $$('.wk-a', wk).forEach(function (a) {
        a.addEventListener('mouseenter', function () {
          if (wk.classList.contains('is-grid') || !a.getAttribute('data-preview')) return;
          pimg.style.backgroundImage = 'url("' + a.getAttribute('data-preview') + '")';
          var n = $('.wk-n', a), c = $('.wk-c', a);
          pcN.textContent = 'PRJ.' + (n ? n.textContent : ''); pcK.textContent = c ? c.textContent : '';
          pv.classList.add('is-on'); pOn = true;
          if (!pRun) { pRun = true; raf(pLoop); }
        });
        a.addEventListener('mouseleave', function () { pv.classList.remove('is-on'); pOn = false; });
      });
    }
  }

  /* ------------------------------------------------------------------
     Lightbox: next/prev, swipe, arrows, Esc, counter, focus trap
  ------------------------------------------------------------------ */
  var lbTriggers = $$('a[data-lb]');
  if (lbTriggers.length) {
    var lb = doc.createElement('div'); lb.className = 'lb'; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', 'Image viewer'); lb.setAttribute('aria-hidden', 'true');
    lb.innerHTML =
      '<div class="lb-top"><span class="mono lb-count" aria-live="polite"></span><button type="button" class="lb-close" aria-label="Close image viewer">Close <span class="x" aria-hidden="true"></span></button></div>' +
      '<div class="lb-stage"><div class="lb-box"><img alt=""><span class="crops" aria-hidden="true"></span></div></div>' +
      '<div class="lb-bot"><p class="lb-cap"></p><div class="lb-nav"><button type="button" class="lb-prev" aria-label="Previous image"><span class="arr" aria-hidden="true"></span></button><button type="button" class="lb-next" aria-label="Next image"><span class="arr" aria-hidden="true"></span></button></div></div>';
    body.appendChild(lb);
    lb.setAttribute('inert', '');
    var lbImg = $('.lb-box img', lb), lbCount = $('.lb-count', lb), lbCap = $('.lb-cap', lb), lbClose = $('.lb-close', lb);
    var lbi = 0, lastFocus = null;
    var render = function () {
      var t = lbTriggers[lbi], src = t.getAttribute('href');
      lbImg.classList.add('is-swapping');
      var pre = new Image(); pre.onload = pre.onerror = function () { lbImg.src = src; lbImg.alt = t.getAttribute('data-alt') || ''; lbImg.classList.remove('is-swapping'); };
      pre.src = src;
      lbCount.textContent = pad(lbi + 1) + ' / ' + pad(lbTriggers.length) + (t.getAttribute('data-kind') ? '  —  ' + t.getAttribute('data-kind') : '');
      lbCap.textContent = t.getAttribute('data-alt') || '';
      [lbi + 1, lbi - 1].forEach(function (k) { var n = lbTriggers[(k + lbTriggers.length) % lbTriggers.length]; (new Image()).src = n.getAttribute('href'); });
      $('.lb-nav', lb).style.visibility = lbTriggers.length < 2 ? 'hidden' : 'visible';
    };
    var openLb = function (i) { lastFocus = doc.activeElement; lbi = i; render(); lb.removeAttribute('inert'); lb.classList.add('is-open'); lb.setAttribute('aria-hidden', 'false'); html.classList.add('lb-open'); setTimeout(function () { lbClose.focus(); }, 40); };
    var closeLb = function () { lb.classList.remove('is-open'); lb.setAttribute('aria-hidden', 'true'); lb.setAttribute('inert', ''); html.classList.remove('lb-open'); if (lastFocus) lastFocus.focus({ preventScroll: true }); };
    var stepLb = function (d) { lbi = (lbi + d + lbTriggers.length) % lbTriggers.length; render(); };
    lbTriggers.forEach(function (t, i) { t.addEventListener('click', function (e) { e.preventDefault(); openLb(i); }); });
    lbClose.addEventListener('click', closeLb);
    $('.lb-prev', lb).addEventListener('click', function () { stepLb(-1); });
    $('.lb-next', lb).addEventListener('click', function () { stepLb(1); });
    $('.lb-stage', lb).addEventListener('click', function (e) { if (e.target === e.currentTarget) closeLb(); });
    doc.addEventListener('keydown', function (e) {
      if (!lb.classList.contains('is-open')) return;
      if (e.key === 'Escape') closeLb();
      else if (e.key === 'ArrowRight') stepLb(1);
      else if (e.key === 'ArrowLeft') stepLb(-1);
      else if (e.key === 'Tab') {
        var f = $$('button', lb).filter(function (b) { return b.offsetParent !== null && getComputedStyle(b.parentNode).visibility !== 'hidden'; });
        var i = f.indexOf(doc.activeElement);
        e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
      }
    });
    var lsx = null, lsy = null;
    lb.addEventListener('pointerdown', function (e) { lsx = e.clientX; lsy = e.clientY; });
    lb.addEventListener('pointerup', function (e) {
      if (lsx === null) return;
      var dx = e.clientX - lsx, dy = e.clientY - lsy; lsx = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3 && lbTriggers.length > 1) stepLb(dx < 0 ? 1 : -1);
    });
  }

  /* ------------------------------------------------------------------
     Page transitions: native View Transitions where supported (CSS);
     elsewhere a black curtain with a laser edge sweeps over the page.
  ------------------------------------------------------------------ */
  if (html.classList.contains('no-vt') && !reduce) {
    doc.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest && e.target.closest('a[href]');
      if (!a || a.target === '_blank' || a.hasAttribute('download') || a.hasAttribute('data-yt') || a.hasAttribute('data-lb')) return;
      var href = a.getAttribute('href');
      if (!href || href.charAt(0) === '#' || /^(mailto:|tel:|https?:\/\/wa\.me)/.test(href)) return;
      var url = new URL(a.href, location.href);
      if (url.origin !== location.origin || (url.pathname === location.pathname && url.hash)) return;
      e.preventDefault();
      html.classList.add('is-leaving');
      try { sessionStorage.setItem('via-curtain', '1'); } catch (err) {}
      setTimeout(function () { location.href = a.href; }, 520);
    });
    window.addEventListener('pageshow', function (ev) { if (ev.persisted) html.classList.remove('is-leaving', 'arriving'); });
  }
  setTimeout(function () { html.classList.remove('arriving'); }, 1200);

  /* ------------------------------------------------------------------
     Smooth (lerp) wheel scrolling — desktop mouse only; native scrolling
     everywhere else (touch, keyboard, reduced motion, open overlays).
  ------------------------------------------------------------------ */
  if (fine && !reduce && !touch) {
    var sTarget = window.scrollY, sCurrent = window.scrollY, sActive = false, sSelf = false;
    var maxY = function () { return doc.documentElement.scrollHeight - window.innerHeight; };
    var scrollableParent = function (el) {
      while (el && el.nodeType === 1 && el !== body) {
        var st = getComputedStyle(el);
        if (/(auto|scroll)/.test(st.overflowY) && el.scrollHeight > el.clientHeight + 1) return el;
        el = el.parentElement;
      }
      return null;
    };
    var sStep = function () {
      sCurrent += (sTarget - sCurrent) * 0.1;
      if (Math.abs(sTarget - sCurrent) < 0.5) { sCurrent = sTarget; sActive = false; }
      sSelf = true; window.scrollTo(0, sCurrent);
      if (sActive) raf(sStep);
    };
    window.addEventListener('wheel', function (e) {
      if (e.ctrlKey || html.classList.contains('menu-open') || html.classList.contains('lb-open') || html.classList.contains('intro-on') || scrollableParent(e.target)) return;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      e.preventDefault();
      var dlt = e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? window.innerHeight : 1);
      if (!sActive) { sCurrent = window.scrollY; sTarget = window.scrollY; }
      sTarget = clamp(sTarget + dlt, 0, maxY());
      if (!sActive) { sActive = true; raf(sStep); }
    }, { passive: false });
    doc.documentElement.style.scrollBehavior = 'auto';
    doc.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#"]');
      if (!a || a.getAttribute('href').length < 2) return;
      var el = doc.getElementById(a.getAttribute('href').slice(1)); if (!el) return;
      e.preventDefault();
      sCurrent = window.scrollY; sTarget = clamp(el.getBoundingClientRect().top + window.scrollY - (hd ? hd.offsetHeight : 0), 0, maxY());
      if (!sActive) { sActive = true; raf(sStep); }
      if (history.pushState) history.pushState(null, '', a.getAttribute('href'));
    });
    window.addEventListener('scroll', function () { if (sSelf) { sSelf = false; return; } if (!sActive) { sTarget = sCurrent = window.scrollY; } }, { passive: true });
  }

  /* back to top */
  $$('[data-top]').forEach(function (b) { b.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); var m = $('#main'); if (m) m.focus({ preventScroll: true }); }); });

  /* click-to-load map */
  $$('[data-map-load]').forEach(function (b) {
    b.addEventListener('click', function () {
      var frame = b.closest('.map-frame'), ifr = doc.createElement('iframe');
      ifr.src = b.getAttribute('data-map-load'); ifr.title = 'Map: Vision Infinity Architect studio'; ifr.loading = 'lazy';
      ifr.setAttribute('referrerpolicy', 'no-referrer-when-downgrade');
      frame.appendChild(ifr); b.closest('.map-load').remove(); ifr.focus();
    });
  });

  /* 12-column grid overlay — press G */
  var gridOv = null;
  doc.addEventListener('keydown', function (e) {
    if ((e.key !== 'g' && e.key !== 'G') || e.metaKey || e.ctrlKey || e.altKey) return;
    var t = e.target; if (t && (/INPUT|TEXTAREA|SELECT/.test(t.nodeName) || t.isContentEditable)) return;
    if (!gridOv) {
      gridOv = doc.createElement('div'); gridOv.className = 'grid-ov'; gridOv.setAttribute('aria-hidden', 'true');
      gridOv.innerHTML = '<div class="wrap"><div class="g12">' + new Array(13).join('<i></i>') + '</div></div>';
      body.appendChild(gridOv); void gridOv.offsetWidth;
    }
    gridOv.classList.toggle('is-on');
  });

  requestFrame();
})();
