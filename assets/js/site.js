/* Vision Infinity Architect — site.js (vanilla, no libraries)
   Content is always visible without JS. The inline <head> script adds .js/.ready;
   this file confirms it is alive (window.VIA_OK) or the head script removes .ready. */
(function () {
  'use strict';
  window.VIA_OK = true;

  var doc = document, html = doc.documentElement, body = doc.body;
  var WA = '919818776654';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var $ = function (s, c) { return (c || doc).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); };
  var raf = window.requestAnimationFrame || function (f) { return setTimeout(f, 16); };
  html.classList.add('ready');

  /* ------------------------------------------------------------------
     Images: fade in when decoded (lqip/dominant colour sits underneath)
  ------------------------------------------------------------------ */
  function markLoaded(img) { img.classList.add('is-loaded'); }
  function watchImg(img) {
    if (img.complete && img.naturalWidth) { markLoaded(img); return; }
    img.addEventListener('load', function () { markLoaded(img); }, { once: true });
    img.addEventListener('error', function () { markLoaded(img); }, { once: true });
  }
  $$('.media > img').forEach(watchImg);
  // safety: never leave an image invisible
  window.addEventListener('load', function () { setTimeout(function () { $$('.media > img').forEach(markLoaded); }, 2500); });

  /* ------------------------------------------------------------------
     Intro (home, first visit per session) — max ~1.4s, never blocks
  ------------------------------------------------------------------ */
  var introActive = html.classList.contains('intro');
  function finishIntro() {
    html.classList.remove('intro', 'intro-go', 'intro-out');
    try { sessionStorage.setItem('via-intro', '1'); } catch (e) {}
    startReveals();
  }
  if (introActive) {
    $$('.intro .draw, .intro .cline').forEach(function (el) {
      try { var l = Math.ceil(el.getTotalLength()) + 2; el.style.setProperty('--len', l); el.style.strokeDasharray = l; el.style.strokeDashoffset = l; } catch (e) {}
    });
    raf(function () { raf(function () {
      $$('.intro .draw, .intro .cline').forEach(function (el) { el.style.strokeDashoffset = ''; });
      html.classList.add('intro-go');
      setTimeout(function () { html.classList.add('intro-out'); }, 640);
      setTimeout(finishIntro, 1150);
    }); });
  }

  /* ------------------------------------------------------------------
     Line-by-line heading reveal (masked inner wrappers, not clip-path)
  ------------------------------------------------------------------ */
  function splitLines(el) {
    if (el.dataset.splitDone) return;
    var original = el.innerHTML;
    el.dataset.original = original;
    var units = [];
    Array.prototype.slice.call(el.childNodes).forEach(function (n) {
      if (n.nodeType === 3) {
        n.textContent.split(/(\s+)/).forEach(function (t) { if (t.length) units.push(/^\s+$/.test(t) ? ' ' : t); });
      } else if (n.nodeName === 'BR') { units.push('\n'); }
      else { units.push(n.cloneNode(true)); }
    });
    el.innerHTML = '';
    var spans = [], spaceNext = false;
    units.forEach(function (u) {
      if (u === ' ') { el.appendChild(doc.createTextNode(' ')); spaceNext = true; return; }
      if (u === '\n') { var br = doc.createElement('br'); el.appendChild(br); spans.push(br); spaceNext = false; return; }
      var s = doc.createElement('span'); s.style.display = 'inline-block';
      if (typeof u === 'string') s.textContent = u; else s.appendChild(u);
      s._sp = spaceNext; spaceNext = false;          // remember if a space preceded this unit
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
      var inner = doc.createElement('span'); inner.style.transitionDelay = (i * 0.085) + 's';
      line.forEach(function (s, j) {
        if (j > 0 && s._sp) inner.appendChild(doc.createTextNode(' '));
        while (s.firstChild) inner.appendChild(s.firstChild);
      });
      ln.appendChild(inner); el.appendChild(ln);
      if (i < lines.length - 1) el.appendChild(doc.createTextNode(' '));
    });
    el.dataset.splitDone = '1';
    el.classList.add('is-split');
  }
  function unsplit(el) {
    // after the animation, restore natural text so it reflows on resize
    setTimeout(function () {
      if (el.dataset.original != null) { el.innerHTML = el.dataset.original; delete el.dataset.original; }
    }, 1900);
  }

  /* ------------------------------------------------------------------
     Reveal on scroll + backups (IO, scroll check, timed checks)
  ------------------------------------------------------------------ */
  var revealStarted = false, io = null;
  function show(el) {
    if (el.classList.contains('in')) return;
    el.classList.add('in');
    if (el.hasAttribute('data-split')) unsplit(el);
    if (io) io.unobserve(el);
  }
  function pending() { return $$('.rv:not(.in), .rv-fade:not(.in), .rv-img:not(.in), [data-split]:not(.in)'); }
  function checkPositions() {
    var vh = window.innerHeight;
    pending().forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < vh * 0.94) show(el); // in view, or already scrolled past (never leave content hidden behind the reader)
    });
  }
  function startReveals() {
    if (revealStarted) return; revealStarted = true;
    var targets = pending();
    if (reduce) { targets.forEach(function (el) { el.classList.add('is-split'); show(el); }); return; }
    var go = function () {
      $$('[data-split]').forEach(function (el) { try { splitLines(el); } catch (e) { el.classList.add('is-split'); } });
      if ('IntersectionObserver' in window) {
        io = new IntersectionObserver(function (entries) {
          entries.forEach(function (en) { if (en.isIntersecting) show(en.target); });
        }, { rootMargin: '0px 0px -7% 0px', threshold: 0.08 });
        pending().forEach(function (el) { io.observe(el); });
      }
      checkPositions();
    };
    var fontsReady = doc.fonts && doc.fonts.ready ? doc.fonts.ready : Promise.resolve();
    var done = false;
    var once = function () { if (!done) { done = true; go(); } };
    fontsReady.then(once); setTimeout(once, 900);
  }
  var scrollCheckQueued = false;
  window.addEventListener('scroll', function () {
    if (scrollCheckQueued || !revealStarted) return; scrollCheckQueued = true;
    setTimeout(function () { scrollCheckQueued = false; checkPositions(); }, 160);
  }, { passive: true });
  window.addEventListener('load', function () { [400, 1400, 3000].forEach(function (t) { setTimeout(function () { if (revealStarted) checkPositions(); }, t); }); });
  // ultimate failsafe: everything visible after 6s regardless
  setTimeout(function () { $$('[data-split]').forEach(function (el) { el.classList.add('is-split'); }); if (!revealStarted) { revealStarted = true; } checkPositions(); }, 6000);
  if (!introActive) startReveals();

  /* ------------------------------------------------------------------
     Header: transparent over hero → frosted paper; hide on scroll down
  ------------------------------------------------------------------ */
  var header = $('.site-header');
  var hero = $('.hero');
  var lastY = window.scrollY, ticking = false;
  var darkZones = $$('[data-theme="dark"]');
  // header colour follows the section underneath it (black sections → white header)
  function headerTheme() {
    if (!header) return;
    var mid = header.offsetHeight / 2, dark = false;
    for (var i = 0; i < darkZones.length; i++) {
      var r = darkZones[i].getBoundingClientRect();
      if (r.top <= mid && r.bottom >= mid && r.width > window.innerWidth * 0.6) { dark = true; break; }
    }
    header.classList.toggle('is-dark', dark);
    header.classList.toggle('is-light', !dark);
  }
  function onScroll() {
    var y = window.scrollY;
    var threshold = hero ? Math.max(40, hero.offsetHeight - (header ? header.offsetHeight : 70) - 10) : 8;
    if (header) {
      headerTheme();
      header.classList.toggle('is-solid', y > threshold);
      var down = y > lastY + 4, up = y < lastY - 4;
      if (!html.classList.contains('menu-open')) {
        if (down && y > Math.max(420, threshold + 120)) header.classList.add('is-hidden');
        else if (up || y < 120) header.classList.remove('is-hidden');
      }
    }
    lastY = y; ticking = false;
    updateWa(y);
    if (parallaxEls.length) parallax();
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; raf(onScroll); } }, { passive: true });
  if (header) header.addEventListener('focusin', function () { header.classList.remove('is-hidden'); });
  headerTheme();
  raf(function () { raf(headerTheme); });
  [250, 800, 2000].forEach(function (t) { setTimeout(headerTheme, t); });
  window.addEventListener('resize', headerTheme);
  window.addEventListener('load', headerTheme);
  window.addEventListener('pageshow', headerTheme);

  /* ------------------------------------------------------------------
     Mobile menu — close always visible (toggle sits above the panel)
  ------------------------------------------------------------------ */
  var toggle = $('.menu-toggle'), menu = $('#menu');
  function setMenu(open) {
    if (!toggle || !menu) return;
    html.classList.toggle('menu-open', open);
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.setAttribute('aria-hidden', open ? 'false' : 'true');
    if (open) { menu.removeAttribute('inert'); var f = $('a', menu); if (f) setTimeout(function () { f.focus({ preventScroll: true }); }, 60); }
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
    window.addEventListener('resize', function () { if (window.innerWidth >= 1024 && html.classList.contains('menu-open')) setMenu(false); });
  }

  /* ------------------------------------------------------------------
     Hero crossfade with live mono caption
  ------------------------------------------------------------------ */
  if (hero) {
    var slides = $$('.hero-slide', hero), bars = $$('.hero-bars button', hero);
    var capName = $('[data-cap-name]', hero), capMeta = $('[data-cap-meta]', hero), capCount = $('[data-cap-count]', hero);
    var idx = 0, timer = null, DUR = 6500;
    hero.style.setProperty('--dur', DUR + 'ms');
    var loadSlide = function (s) {
      var img = $('img', s); if (!img || !img.dataset.srcset) return;
      img.srcset = img.dataset.srcset; img.removeAttribute('data-srcset');
      if (img.dataset.src) { img.src = img.dataset.src; img.removeAttribute('data-src'); }
    };
    var goTo = function (n, user) {
      if (!slides.length) return;
      n = (n + slides.length) % slides.length;
      loadSlide(slides[n]); loadSlide(slides[(n + 1) % slides.length]);
      slides.forEach(function (s, i) { s.classList.toggle('is-active', i === n); s.setAttribute('aria-hidden', i === n ? 'false' : 'true'); });
      bars.forEach(function (b, i) { b.classList.remove('is-active'); b.setAttribute('aria-current', i === n ? 'true' : 'false'); });
      if (bars[n] && !reduce) { void bars[n].offsetWidth; bars[n].classList.add('is-active'); }
      var s = slides[n];
      if (capName) { capName.textContent = s.dataset.name; capName.setAttribute('href', s.dataset.href); }
      if (capMeta) capMeta.textContent = s.dataset.meta;
      if (capCount) capCount.textContent = ('0' + (n + 1)).slice(-2) + ' / ' + ('0' + slides.length).slice(-2);
      idx = n;
      if (user) restart();
    };
    var restart = function () { clearInterval(timer); if (!reduce && slides.length > 1) timer = setInterval(function () { if (!doc.hidden) goTo(idx + 1); }, DUR); };
    bars.forEach(function (b, i) { b.addEventListener('click', function () { goTo(i, true); }); });
    window.addEventListener('load', function () { setTimeout(function () { slides.forEach(loadSlide); }, 1200); });
    var startHero = function () { goTo(0); restart(); };
    if (introActive) setTimeout(startHero, 1300); else startHero();
  }

  /* ------------------------------------------------------------------
     Subtle parallax (max 8%) — uses the independent `translate` property
  ------------------------------------------------------------------ */
  var parallaxEls = (!reduce && 'translate' in doc.body.style) ? $$('[data-parallax]') : [];
  parallaxEls.forEach(function (el) { var img = $('img', el); if (img) { img.style.height = '116%'; img.style.top = '-8%'; } });
  function parallax() {
    var vh = window.innerHeight;
    parallaxEls.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) return;
      var p = ((r.top + r.height / 2) - vh / 2) / (vh / 2 + r.height / 2); // -1..1
      var img = el.firstElementChild;
      if (img) img.style.translate = '0 ' + (Math.max(-1, Math.min(1, p)) * -6.5).toFixed(2) + '%';
    });
  }
  if (parallaxEls.length) parallax();

  /* ------------------------------------------------------------------
     Cursor (dot + ring with labels) & magnetic buttons — fine pointers
  ------------------------------------------------------------------ */
  if (finePointer && !reduce) {
    html.classList.add('has-cursor');
    var cur = doc.createElement('div'); cur.className = 'cursor is-hidden'; cur.setAttribute('aria-hidden', 'true');
    cur.innerHTML = '<div class="ring"><span></span></div><div class="dot"></div>';
    body.appendChild(cur);
    var ring = $('.ring', cur), dot = $('.dot', cur), label = $('span', ring);
    var mx = -100, my = -100, rx = -100, ry = -100;
    doc.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      mx = e.clientX; my = e.clientY; cur.classList.remove('is-hidden');
      dot.style.transform = 'translate(' + mx + 'px,' + my + 'px)';
      var t = e.target.closest ? e.target.closest('[data-cursor], a, button, summary, label, select, input, textarea') : null;
      var txt = t && t.getAttribute('data-cursor');
      cur.classList.toggle('on-dark', !!(e.target.closest && e.target.closest('[data-theme="dark"], .menu, .lb, .hero')));
      if (txt) { label.textContent = txt; cur.classList.add('is-label'); cur.classList.remove('is-link'); }
      else { cur.classList.remove('is-label'); cur.classList.toggle('is-link', !!t && !/INPUT|TEXTAREA|SELECT/.test(t.nodeName)); }
    }, { passive: true });
    doc.addEventListener('pointerleave', function () { cur.classList.add('is-hidden'); });
    doc.addEventListener('mouseout', function (e) { if (!e.relatedTarget) cur.classList.add('is-hidden'); });
    (function loop() {
      rx += (mx - rx) * 0.2; ry += (my - ry) * 0.2;
      ring.style.transform = 'translate(' + rx.toFixed(1) + 'px,' + ry.toFixed(1) + 'px)';
      raf(loop);
    })();
    $$('[data-magnetic]').forEach(function (b) {
      b.addEventListener('pointermove', function (e) {
        var r = b.getBoundingClientRect();
        var dx = (e.clientX - (r.left + r.width / 2)) * 0.22, dy = (e.clientY - (r.top + r.height / 2)) * 0.3;
        b.style.setProperty('--bx', Math.max(-10, Math.min(10, dx)).toFixed(1) + 'px');
        b.style.setProperty('--by', Math.max(-8, Math.min(8, dy)).toFixed(1) + 'px');
      });
      b.addEventListener('pointerleave', function () { b.style.setProperty('--bx', '0px'); b.style.setProperty('--by', '0px'); });
    });
  }

  /* ------------------------------------------------------------------
     12-column grid overlay — press G
  ------------------------------------------------------------------ */
  var gridOv = null;
  doc.addEventListener('keydown', function (e) {
    if ((e.key !== 'g' && e.key !== 'G') || e.metaKey || e.ctrlKey || e.altKey) return;
    var t = e.target; if (t && (/INPUT|TEXTAREA|SELECT/.test(t.nodeName) || t.isContentEditable)) return;
    if (!gridOv) {
      gridOv = doc.createElement('div'); gridOv.className = 'grid-overlay'; gridOv.setAttribute('aria-hidden', 'true');
      gridOv.innerHTML = '<div class="wrap"><div class="g12">' + new Array(13).join('<i></i>') + '</div></div>';
      body.appendChild(gridOv); void gridOv.offsetWidth;
    }
    gridOv.classList.toggle('is-on');
  });

  /* ------------------------------------------------------------------
     Lightweight YouTube: thumbnail first, iframe only on click
  ------------------------------------------------------------------ */
  $$('[data-yt]').forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      var id = btn.getAttribute('data-yt');
      var frame = btn.closest('.vid-frame');
      var ifr = doc.createElement('iframe');
      ifr.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(id) + '?autoplay=1&rel=0&modestbranding=1&playsinline=1';
      ifr.title = btn.getAttribute('data-title') || 'Project video';
      ifr.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
      ifr.allowFullscreen = true;
      ifr.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
      frame.innerHTML = ''; frame.appendChild(ifr);
      ifr.focus();
    });
  });

  /* ------------------------------------------------------------------
     WhatsApp helpers & forms
  ------------------------------------------------------------------ */
  function openWa(text) {
    var url = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(text);
    var w = window.open(url, '_blank', 'noopener');
    if (!w) window.location.href = url;
  }
  function val(form, name) { var el = form.elements[name]; if (!el) return ''; if (el.length && !el.nodeName) { for (var i = 0; i < el.length; i++) if (el[i].checked) return el[i].value; return ''; } return (el.value || '').trim(); }
  function setErr(form, name, on) { var el = form.elements[name]; if (!el) return; var f = (el.closest ? el.closest('.field') : null); if (f) f.classList.toggle('err', on); }
  var DIRS = { N: ['North', 0], NE: ['North-east', 45], E: ['East', 90], SE: ['South-east', 135], S: ['South', 180], SW: ['South-west', 225], W: ['West', 270], NW: ['North-west', 315] };

  $$('[data-plot-form]').forEach(function (form) {
    var needle = $('.compass .needle', form), legend = $('[data-facing-legend]', form);
    var sk = $('.sketch svg', form);
    function num(n) { var v = parseFloat(String(val(form, n)).replace(',', '.')); return isFinite(v) && v > 0 ? v : 0; }
    function draw() {
      var L = num('plotl'), W = num('plotw');
      var f = val(form, 'facing');
      var bearing = DIRS[f] ? DIRS[f][1] : null;
      var rot = bearing === null ? 0 : 180 - bearing; // sketch: road drawn at the bottom → north rotates
      // compass symbol: plot icon whose road side (pointing down = south at rest) turns to the chosen side
      if (needle) { needle.style.transform = 'rotate(' + (bearing === null ? 0 : bearing - 180) + 'deg)'; needle.style.opacity = bearing === null ? '.35' : '1'; }
      if (legend) legend.textContent = bearing === null ? 'Pick the side your road is on' : DIRS[f][0] + '-facing plot';
      if (!sk) return;
      var w = W || 30, l = L || 50;
      var maxW = 150, maxH = 150, s = Math.min(maxW / w, maxH / l);
      var pw = w * s, ph = l * s, x = 100 + (150 - pw) / 2, y = 20 + (150 - ph) / 2;
      var plot = $('.plot', sk); plot.setAttribute('x', x.toFixed(1)); plot.setAttribute('y', y.toFixed(1)); plot.setAttribute('width', pw.toFixed(1)); plot.setAttribute('height', ph.toFixed(1));
      var road = $('.road', sk); road.setAttribute('x1', (x - 24).toFixed(1)); road.setAttribute('x2', (x + pw + 24).toFixed(1)); road.setAttribute('y1', (y + ph + 16).toFixed(1)); road.setAttribute('y2', (y + ph + 16).toFixed(1));
      var rl = $('.road-label', sk); rl.setAttribute('x', (x + pw / 2).toFixed(1)); rl.setAttribute('y', (y + ph + 32).toFixed(1));
      var dw = $('.dim-w', sk); dw.setAttribute('x1', x.toFixed(1)); dw.setAttribute('x2', (x + pw).toFixed(1)); dw.setAttribute('y1', (y - 9).toFixed(1)); dw.setAttribute('y2', (y - 9).toFixed(1));
      var tw = $('.t-w', sk); tw.setAttribute('x', (x + pw / 2).toFixed(1)); tw.setAttribute('y', (y - 14).toFixed(1)); tw.textContent = W ? fmt(W) + ' FT' : 'WIDTH';
      var dl = $('.dim-l', sk); dl.setAttribute('x1', (x + pw + 10).toFixed(1)); dl.setAttribute('x2', (x + pw + 10).toFixed(1)); dl.setAttribute('y1', y.toFixed(1)); dl.setAttribute('y2', (y + ph).toFixed(1));
      var tl = $('.t-l', sk); tl.setAttribute('x', (x + pw + 16).toFixed(1)); tl.setAttribute('y', (y + ph / 2 + 3).toFixed(1)); tl.textContent = L ? fmt(L) + ' FT' : 'LENGTH';
      var ta = $('.area', sk); ta.setAttribute('x', (x + pw / 2).toFixed(1)); ta.setAttribute('y', (y + ph / 2 + 4).toFixed(1)); ta.textContent = (L && W) ? Math.round(L * W).toLocaleString('en-IN') + ' SQ FT' : '';
      var na = $('.n-arrow', sk); na.setAttribute('transform', 'translate(52 92) rotate(' + rot + ')'); na.style.opacity = bearing === null ? '.25' : '1';
    }
    function fmt(n) { return (Math.round(n * 10) / 10).toString(); }
    form.addEventListener('input', draw); form.addEventListener('change', draw); draw();
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var L = num('plotl'), W = num('plotw'), ok = true;
      setErr(form, 'plotl', !L); setErr(form, 'plotw', !W);
      if (!L || !W) { ok = false; var first = form.elements[!W ? 'plotw' : 'plotl']; if (first) first.focus(); }
      if (!ok) return;
      var f = val(form, 'facing');
      var lines = [
        'Hello Vision Infinity Architect,',
        'I would like a design for my plot. Here is my plot brief:',
        '',
        '— PLOT BRIEF —',
        'Plot size: ' + fmt(W) + ' ft (front) × ' + fmt(L) + ' ft (depth) = ' + Math.round(L * W).toLocaleString('en-IN') + ' sq ft',
        'Facing / road side: ' + (DIRS[f] ? DIRS[f][0] : 'Not sure yet'),
        (form.elements.corner && form.elements.corner.checked) ? 'Corner plot: Yes' : '',
        val(form, 'floors') ? 'Floors: ' + val(form, 'floors') : '',
        val(form, 'bedrooms') ? 'Bedrooms: ' + val(form, 'bedrooms') : '',
        val(form, 'city') ? 'City / site: ' + val(form, 'city') : '',
        val(form, 'needs') ? 'Requirements: ' + val(form, 'needs') : '',
        '',
        val(form, 'name') ? 'Name: ' + val(form, 'name') : '',
        '(Sent from the website plot brief)'
      ].filter(function (l, i, a) { return l !== '' || (a[i - 1] !== '' && i > 0); });
      openWa(lines.join('\n'));
    });
  });

  $$('[data-enquiry-form]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = val(form, 'name'), msg = val(form, 'message');
      setErr(form, 'name', !name); setErr(form, 'message', !msg);
      if (!name || !msg) { (form.elements[!name ? 'name' : 'message']).focus(); return; }
      var lines = [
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
      ].filter(function (l, i, a) { return l !== '' || (a[i - 1] !== '' && i > 0); });
      openWa(lines.join('\n'));
    });
  });
  $$('.field input, .field textarea').forEach(function (el) { el.addEventListener('input', function () { var f = el.closest('.field'); if (f && el.value.trim()) f.classList.remove('err'); }); });

  /* ------------------------------------------------------------------
     Floating WhatsApp — after the first screen, never over the footer
  ------------------------------------------------------------------ */
  var wa = $('.wa-float'), footer = $('.footer'), footerVisible = false, typing = false;
  if (wa && footer && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (en) { footerVisible = en[0].isIntersecting; updateWa(window.scrollY); }, { rootMargin: '0px 0px 40px 0px' }).observe(footer);
  }
  doc.addEventListener('focusin', function (e) { if (/INPUT|TEXTAREA|SELECT/.test(e.target.nodeName)) { typing = true; updateWa(window.scrollY); } });
  doc.addEventListener('focusout', function () { typing = false; setTimeout(function () { updateWa(window.scrollY); }, 50); });
  var waLastY = window.scrollY, waRest = true, waTimer = null;
  function updateWa(y) {
    if (!wa) return;
    if (y > waLastY + 3) { // moving down: get out of the way, come back when the reader pauses
      waRest = false; clearTimeout(waTimer);
      waTimer = setTimeout(function () { waRest = true; updateWa(window.scrollY); }, 900);
    } else if (y < waLastY - 3) { waRest = true; }
    waLastY = y;
    wa.classList.toggle('is-on', waRest && y > window.innerHeight * 0.65 && !footerVisible && !typing && !html.classList.contains('menu-open'));
  }
  updateWa(window.scrollY);

  /* ------------------------------------------------------------------
     Page transitions: native cross-document View Transitions where supported
     (CSS @view-transition); otherwise a short fade-out before navigating.
  ------------------------------------------------------------------ */
  if (html.classList.contains('no-vt') && !reduce) {
    doc.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest && e.target.closest('a[href]');
      if (!a || a.target === '_blank' || a.hasAttribute('download') || a.hasAttribute('data-yt')) return;
      var href = a.getAttribute('href');
      if (!href || href.charAt(0) === '#' || /^(mailto:|tel:|https?:\/\/wa\.me)/.test(href)) return;
      var url = new URL(a.href, location.href);
      if (url.origin !== location.origin || (url.pathname === location.pathname && url.hash)) return;
      e.preventDefault();
      html.classList.add('is-leaving');
      try { sessionStorage.setItem('via-curtain', '1'); } catch (err) {}
      setTimeout(function () { location.href = a.href; }, 480);
    });
    window.addEventListener('pageshow', function (ev) { if (ev.persisted) html.classList.remove('is-leaving'); });
  }

  /* ------------------------------------------------------------------
     Smooth (lerp) wheel scrolling — desktop mouse only; native scrolling
     everywhere else (touch, keyboard, reduced motion, open overlays).
  ------------------------------------------------------------------ */
  if (finePointer && !reduce && !(navigator.maxTouchPoints > 0) && !('ontouchstart' in window) && 'requestAnimationFrame' in window) {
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
    var step = function () {
      sCurrent += (sTarget - sCurrent) * 0.11;
      if (Math.abs(sTarget - sCurrent) < 0.5) { sCurrent = sTarget; sActive = false; }
      sSelf = true; window.scrollTo(0, sCurrent);
      if (sActive) raf(step);
    };
    window.addEventListener('wheel', function (e) {
      if (e.ctrlKey || html.classList.contains('menu-open') || html.classList.contains('lb-open') || scrollableParent(e.target)) return;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      e.preventDefault();
      var d = e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? window.innerHeight : 1);
      if (!sActive) { sCurrent = window.scrollY; sTarget = window.scrollY; }
      sTarget = Math.max(0, Math.min(maxY(), sTarget + d));
      if (!sActive) { sActive = true; raf(step); }
    }, { passive: false });
    doc.documentElement.style.scrollBehavior = 'auto'; // the lerp does the smoothing
    doc.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#"]');
      if (!a || a.getAttribute('href').length < 2) return;
      var el = doc.getElementById(a.getAttribute('href').slice(1)); if (!el) return;
      e.preventDefault();
      sCurrent = window.scrollY; sTarget = Math.max(0, Math.min(maxY(), el.getBoundingClientRect().top + window.scrollY - (header ? header.offsetHeight : 0)));
      if (!sActive) { sActive = true; raf(step); }
      if (history.pushState) history.pushState(null, '', a.getAttribute('href'));
    });
    // keep in sync with keyboard, scrollbar, anchors and find-in-page
    window.addEventListener('scroll', function () {
      if (sSelf) { sSelf = false; return; }
      if (!sActive) { sTarget = sCurrent = window.scrollY; }
    }, { passive: true });
  }

  /* back to top */
  $$('[data-top]').forEach(function (b) { b.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); var s = $('#main'); if (s) s.focus({ preventScroll: true }); }); });

  /* click-to-load map */
  $$('[data-map-load]').forEach(function (b) {
    b.addEventListener('click', function () {
      var frame = b.closest('.frame'); var ifr = doc.createElement('iframe');
      ifr.src = b.getAttribute('data-map-load'); ifr.title = 'Map: Vision Infinity Architect studio'; ifr.loading = 'lazy';
      ifr.setAttribute('referrerpolicy', 'no-referrer-when-downgrade');
      frame.innerHTML = ''; frame.appendChild(ifr);
    });
  });

  /* ------------------------------------------------------------------
     Work page: animated filters, grid ⇄ list, floating preview
  ------------------------------------------------------------------ */
  var works = $('.works');
  if (works) {
    var items = $$('.w-item', works), fbtns = $$('.filters button'), vbtns = $$('.view-toggle button');
    var countEl = $('[data-count]');
    var filterRun = 0;
    var applyFilter = function (cat, instant) {
      fbtns.forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.filter === cat ? 'true' : 'false'); });
      var shown = 0, run = ++filterRun;
      var match = function (it) { return cat === 'all' || it.dataset.cat === cat; };
      items.forEach(function (it) { if (match(it)) shown++; });
      if (instant || reduce) {
        items.forEach(function (it) { it.classList.toggle('is-gone', !match(it)); it.classList.remove('is-out'); it.style.transform = ''; });
      } else {
        // 1) leaving items fade out
        items.forEach(function (it) { if (!match(it) && !it.classList.contains('is-gone')) it.classList.add('is-out'); });
        setTimeout(function () {
          if (run !== filterRun) return;
          // 2) FLIP: record positions of staying items, apply the new layout, animate from old to new
          var first = new Map();
          items.forEach(function (it) { if (match(it) && !it.classList.contains('is-gone')) first.set(it, it.getBoundingClientRect()); });
          items.forEach(function (it) { var m = match(it); it.classList.toggle('is-gone', !m); if (!m) it.classList.remove('is-out'); });
          var k = 0;
          items.forEach(function (it) {
            if (!match(it)) return;
            $$('.rv, .rv-img', it).forEach(function (r) { r.classList.add('in'); });
            var a = first.get(it);
            if (a) {
              var b = it.getBoundingClientRect(), dx = a.left - b.left, dy = a.top - b.top;
              if (dx || dy) {
                it.style.transition = 'none'; it.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
                void it.offsetWidth; it.style.transition = ''; it.style.transform = '';
              }
            } else {
              it.classList.add('is-out'); void it.offsetWidth;
              (function (el, d) { setTimeout(function () { el.classList.remove('is-out'); }, d); })(it, Math.min(k++, 8) * 60);
            }
          });
        }, 300);
      }
      if (countEl) countEl.textContent = ('0' + shown).slice(-2);
      if (history.replaceState) history.replaceState(null, '', cat === 'all' ? location.pathname : '#' + cat);
    };
    fbtns.forEach(function (b) { b.addEventListener('click', function () { applyFilter(b.dataset.filter); }); });
    var initial = (location.hash || '').replace('#', '');
    if (initial && fbtns.some(function (b) { return b.dataset.filter === initial; })) applyFilter(initial, true);

    var setView = function (v) {
      works.classList.toggle('is-list', v === 'list');
      vbtns.forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.view === v ? 'true' : 'false'); });
      try { localStorage.setItem('via-view', v); } catch (e) {}
    };
    vbtns.forEach(function (b) { b.addEventListener('click', function () { setView(b.dataset.view); }); });
    try { if (localStorage.getItem('via-view') === 'list') setView('list'); } catch (e) {}

    if (finePointer) {
      var pv = doc.createElement('div'); pv.className = 'preview-float'; pv.setAttribute('aria-hidden', 'true');
      var pimg = doc.createElement('img'); pimg.alt = ''; pv.appendChild(pimg); body.appendChild(pv);
      var px = 0, py = 0, tx = 0, ty = 0, on = false;
      $$('.w-row', works).forEach(function (row) {
        row.addEventListener('mouseenter', function () { if (!works.classList.contains('is-list') || !row.dataset.preview) return; pimg.src = row.dataset.preview; pv.classList.add('is-on'); on = true; });
        row.addEventListener('mouseleave', function () { pv.classList.remove('is-on'); on = false; });
      });
      doc.addEventListener('pointermove', function (e) { tx = Math.min(e.clientX + 40, window.innerWidth - 360); ty = e.clientY; }, { passive: true });
      (function loop() { px += (tx - px) * 0.14; py += (ty - py) * 0.14; if (on || pv.classList.contains('is-on')) pv.style.transform = 'translate(' + px.toFixed(1) + 'px,' + (py - 128).toFixed(1) + 'px)'; raf(loop); })();
    }
  }

  /* ------------------------------------------------------------------
     Lightbox: next/prev, swipe, arrows, Esc, counter, focus handling
  ------------------------------------------------------------------ */
  var lbTriggers = $$('[data-lb]');
  if (lbTriggers.length) {
    var lb = doc.createElement('div'); lb.className = 'lb'; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', 'Image viewer'); lb.setAttribute('aria-hidden', 'true');
    lb.innerHTML =
      '<div class="lb-top"><span class="mono lb-count" aria-live="polite"></span><button type="button" class="lb-close" aria-label="Close image viewer">Close <span class="x" aria-hidden="true"></span></button></div>' +
      '<div class="lb-stage"><img alt=""></div>' +
      '<div class="lb-bot"><p class="lb-cap"></p><div class="lb-nav"><button type="button" class="prev" aria-label="Previous image"><span class="arrow" aria-hidden="true"></span></button><button type="button" class="next-btn" aria-label="Next image"><span class="arrow" aria-hidden="true"></span></button></div></div>';
    body.appendChild(lb);
    var lbImg = $('.lb-stage img', lb), lbCount = $('.lb-count', lb), lbCap = $('.lb-cap', lb), lbClose = $('.lb-close', lb);
    var lbi = 0, lastFocus = null;
    var render = function () {
      var t = lbTriggers[lbi];
      lbImg.classList.add('is-swapping');
      var src = t.getAttribute('data-lb');
      var pre = new Image(); pre.onload = pre.onerror = function () { lbImg.src = src; lbImg.alt = t.getAttribute('data-alt') || ''; lbImg.classList.remove('is-swapping'); };
      pre.src = src;
      lbCount.textContent = ('0' + (lbi + 1)).slice(-2) + ' / ' + ('0' + lbTriggers.length).slice(-2) + (t.getAttribute('data-kind') ? '  —  ' + t.getAttribute('data-kind') : '');
      lbCap.textContent = t.getAttribute('data-alt') || '';
      [lbi + 1, lbi - 1].forEach(function (k) { var n = lbTriggers[(k + lbTriggers.length) % lbTriggers.length]; (new Image()).src = n.getAttribute('data-lb'); });
      var single = lbTriggers.length < 2; $('.lb-nav', lb).style.visibility = single ? 'hidden' : 'visible';
    };
    var openLb = function (i) { lastFocus = doc.activeElement; lbi = i; render(); lb.classList.add('is-open'); lb.setAttribute('aria-hidden', 'false'); html.classList.add('lb-open'); setTimeout(function () { lbClose.focus(); }, 30); };
    var closeLb = function () { lb.classList.remove('is-open'); lb.setAttribute('aria-hidden', 'true'); html.classList.remove('lb-open'); if (lastFocus) lastFocus.focus({ preventScroll: true }); };
    var step = function (d) { lbi = (lbi + d + lbTriggers.length) % lbTriggers.length; render(); };
    lbTriggers.forEach(function (t, i) { t.addEventListener('click', function (e) { e.preventDefault(); openLb(i); }); });
    lbClose.addEventListener('click', closeLb);
    $('.prev', lb).addEventListener('click', function () { step(-1); });
    $('.next-btn', lb).addEventListener('click', function () { step(1); });
    $('.lb-stage', lb).addEventListener('click', function (e) { if (e.target === e.currentTarget) closeLb(); });
    doc.addEventListener('keydown', function (e) {
      if (!lb.classList.contains('is-open')) return;
      if (e.key === 'Escape') closeLb();
      else if (e.key === 'ArrowRight') step(1);
      else if (e.key === 'ArrowLeft') step(-1);
      else if (e.key === 'Tab') {
        var f = $$('button', lb).filter(function (b) { return b.offsetParent !== null && getComputedStyle(b.parentNode).visibility !== 'hidden'; });
        var i = f.indexOf(doc.activeElement);
        e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
      }
    });
    var sx = null, sy = null;
    lb.addEventListener('pointerdown', function (e) { sx = e.clientX; sy = e.clientY; });
    lb.addEventListener('pointerup', function (e) {
      if (sx === null) return;
      var dx = e.clientX - sx, dy = e.clientY - sy; sx = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3 && lbTriggers.length > 1) step(dx < 0 ? 1 : -1);
    });
  }
})();
