/* Sturdy Sipper site script */
(function () {
  'use strict';

  var CFG = {
    FORM: 'https://formspree.io/f/mljngqnl',          // Formspree form (signups, contact, newsletter)
    COUNTER: 'https://abacus.jasoncameron.dev',       // free counter API
    CKEY: 'sturdysipper/founders-batch-v1',           // counter key
    CAP: 40,                                          // founders' batch size
    SHOW_COUNT_FROM: 3,                               // only show "N reserved" once N reaches this
    MAX_QTY: 3
  };

  var doc = document.documentElement;
  doc.classList.remove('no-js');
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- Year ---------- */
  $$('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ---------- Header shadow ---------- */
  var header = $('[data-header]');
  var onScroll = function () { if (header) header.classList.toggle('scrolled', window.scrollY > 8); };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Mobile drawer ---------- */
  var menuBtn = $('[data-menu]');
  var drawer = $('#drawer');
  function setMenu(open) {
    document.body.classList.toggle('menu-open', open);
    if (menuBtn) menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (drawer) drawer.setAttribute('aria-hidden', open ? 'false' : 'true');
    if (open) { var c = $('.drawer-close'); if (c) setTimeout(function () { c.focus(); }, 50); }
    else if (menuBtn) menuBtn.focus({ preventScroll: true });
  }
  if (menuBtn) menuBtn.addEventListener('click', function () { setMenu(!document.body.classList.contains('menu-open')); });
  $$('[data-close]').forEach(function (el) { el.addEventListener('click', function () { setMenu(false); }); });
  if (drawer) $$('a', drawer).forEach(function (a) { a.addEventListener('click', function () { document.body.classList.remove('menu-open'); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && document.body.classList.contains('menu-open')) setMenu(false); });

  /* ---------- Reveal on scroll ---------- */
  var revealEls = $$('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion) {
    var ro = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); ro.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    revealEls.forEach(function (el) { ro.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- Count-up numbers ---------- */
  var cu = $$('[data-countup]');
  if (cu.length && 'IntersectionObserver' in window && !reduceMotion) {
    var co = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target, end = +el.getAttribute('data-countup'), t0 = null;
        co.unobserve(el);
        var step = function (t) {
          if (!t0) t0 = t;
          var p = Math.min(1, (t - t0) / 1200), e = 1 - Math.pow(1 - p, 3);
          el.textContent = Math.round(end * e) + '%';
          if (p < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      });
    }, { threshold: 0.4 });
    cu.forEach(function (el) { co.observe(el); });
  }

  /* ---------- Founders' counter ---------- */
  var count = null;
  function renderCount(n) {
    count = n;
    var show = n >= CFG.SHOW_COUNT_FROM;
    var full = n >= CFG.CAP;
    $$('[data-meter]').forEach(function (m) {
      m.classList.toggle('low', !show);
      var label = $('[data-count-label]', m), note = $('[data-count-note]', m), bar = $('.meter-bar i', m);
      if (show) {
        if (label) label.textContent = full ? 'All 40 reserved' : n + ' of ' + CFG.CAP + ' reserved';
        if (note) note.textContent = full
          ? 'You can still join the list. We\'ll email you about the next batch.'
          : 'Only ' + (CFG.CAP - n) + ' founders\' spots left. First access on January 14.';
        if (bar) requestAnimationFrame(function () { bar.style.width = Math.max(4, Math.min(100, n / CFG.CAP * 100)) + '%'; });
      }
    });
    var at = $('[data-announce-text]');
    if (at && show) {
      at.innerHTML = full
        ? 'Founders\' batch is full. <strong>Join the waitlist</strong>'
        : '<strong>' + n + ' of ' + CFG.CAP + '</strong> founders\' units reserved. Reserve free';
    }
    var sn = $('[data-sticky-note]');
    if (sn && show && !full) sn.textContent = (CFG.CAP - n) + ' of 40 founders\' spots left';
  }
  if ($('[data-meter]') || $('[data-announce-text]')) {
    fetch(CFG.COUNTER + '/get/' + CFG.CKEY, { cache: 'no-store' })
      .then(function (r) { if (r.status === 404) return { value: 0 }; if (!r.ok) throw new Error('counter'); return r.json(); })
      .then(function (d) { renderCount(+d.value || 0); })
      .catch(function () { /* keep the default "40 units only" copy */ });
  }
  function claim() {
    // Count each device once, only after a successful signup.
    try { var prev = localStorage.getItem('ss_claimed'); if (prev) return Promise.resolve({ value: +prev, repeat: true }); } catch (e) {}
    return fetch(CFG.COUNTER + '/hit/' + CFG.CKEY, { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('hit'); return r.json(); })
      .then(function (d) {
        var v = +d.value || 0;
        try { localStorage.setItem('ss_claimed', String(v)); } catch (e) {}
        renderCount(v);
        return { value: v };
      });
  }

  /* ---------- Quantity stepper ---------- */
  $$('[data-qty]').forEach(function (b) {
    b.addEventListener('click', function () {
      var form = b.closest('form'), input = form.querySelector('input[name="qty"]'), out = form.querySelector('[data-qty-out]');
      var v = Math.max(1, Math.min(CFG.MAX_QTY, (+input.value || 1) + (+b.getAttribute('data-qty'))));
      input.value = v; out.textContent = v;
    });
  });

  /* ---------- Forms (Formspree) ---------- */
  var emailOk = function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v); };
  function send(payload) {
    return fetch(CFG.FORM, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(payload)
    }).then(function (r) { if (!r.ok) throw new Error('form'); return r; });
  }
  function busy(btn, on, text) {
    if (!btn) return;
    if (on) { btn.dataset.label = btn.innerHTML; btn.disabled = true; btn.innerHTML = text || 'Sending&hellip;'; }
    else { btn.disabled = false; if (btn.dataset.label) btn.innerHTML = btn.dataset.label; }
  }

  $$('form[data-form]').forEach(function (form) {
    var type = form.getAttribute('data-form');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = form.elements, err = $('[data-err]', form), msg = form.parentNode.querySelector('[data-msg]');
      var btn = form.querySelector('button[type="submit"]');
      if (f._gotcha && f._gotcha.value) return; // bot
      var email = (f.email.value || '').trim();
      if (err) err.textContent = '';
      f.email.removeAttribute('aria-invalid');
      if (!emailOk(email)) {
        f.email.setAttribute('aria-invalid', 'true');
        if (err) err.textContent = 'Please enter a valid email address.';
        if (msg) msg.textContent = 'Please enter a valid email address.';
        f.email.focus();
        return;
      }
      var payload = { email: email, page: location.pathname, submitted_at: new Date().toISOString() };
      if (type === 'reserve') {
        var use = form.querySelector('input[name="use"]:checked');
        payload.form = 'Founders reservation';
        payload.name = (f.name.value || '').trim();
        payload.use = use ? use.value : '';
        payload.qty = f.qty.value;
        payload.updates = f.updates && f.updates.checked ? 'yes' : 'no';
        payload.interest_40oz = f.interest_40oz && f.interest_40oz.checked ? 'yes' : 'no';
        payload._subject = 'New founders reservation: ' + email;
      } else if (type === 'contact') {
        var name = (f.name.value || '').trim(), text = (f.message.value || '').trim();
        if (!name || !text) {
          if (err) err.textContent = 'Please add your name and a message.';
          (name ? f.message : f.name).focus();
          return;
        }
        payload.form = 'Contact';
        payload.name = name;
        payload.topic = f.topic.value;
        payload.message = text;
        payload._subject = 'Contact: ' + f.topic.value;
      } else {
        payload.form = 'Newsletter';
        payload._subject = 'Newsletter signup: ' + email;
      }
      busy(btn, true, type === 'reserve' ? 'Saving your spot&hellip;' : 'Sending&hellip;');
      send(payload).then(function () {
        if (type === 'reserve') {
          return claim().then(function (c) { showReserved(form, c); }, function () { showReserved(form, null); });
        }
        if (type === 'newsletter') {
          if (msg) msg.textContent = 'You\'re in. Watch your inbox for launch news.';
          form.reset();
          busy(btn, false);
          return;
        }
        form.classList.add('done');
      }).catch(function () {
        busy(btn, false);
        var t = 'Something went wrong. Please try again in a moment.';
        if (err) err.textContent = t;
        if (msg) msg.textContent = t;
      });
    });
  });

  function showReserved(form, c) {
    var title = $('[data-success-title]', form), text = $('[data-success-text]', form);
    if (c && c.value && !c.repeat) {
      if (c.value <= CFG.CAP) {
        if (title) title.textContent = 'You\'re founder #' + c.value + ' of 40!';
        if (text) text.textContent = 'Your spot is saved. Watch your inbox on January 14: founders get first access in the order they joined.';
      } else {
        if (title) title.textContent = 'You\'re #' + c.value + ' on the list!';
        if (text) text.textContent = 'The first 40 get first access on January 14. We\'ll email you if a founders\' spot opens up, and as soon as the next batch is ready.';
      }
    }
    form.classList.add('done');
    var b = form.querySelector('.success');
    if (b && b.scrollIntoView) b.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
  }

  /* ---------- Tilt demo ---------- */
  $$('[data-tilt]').forEach(function (stage) {
    var n = +stage.getAttribute('data-count'), min = +stage.getAttribute('data-min'), max = +stage.getAttribute('data-max');
    var tpl = stage.getAttribute('data-src'), base = $('[data-tilt-base]', stage), readout = $('[data-bar-angle]', stage);
    var range = stage.parentNode.querySelector('[data-tilt-range]');
    var imgs = [], loaded = false, touched = false, timer = null, idx = Math.floor(n / 2), dir = 1, visible = false;
    var pad = function (i) { return (i < 10 ? '0' : '') + i; };
    function build() {
      if (loaded) return; loaded = true;
      for (var i = 0; i < n; i++) {
        var im = new Image();
        im.decoding = 'async'; im.alt = ''; im.setAttribute('aria-hidden', 'true');
        im.style.opacity = i === idx ? '1' : '0';
        (function (k, el) { el.onload = function () { if (k === idx) base.style.opacity = '0'; }; })(i, im);
        im.src = tpl.replace('{i}', pad(i));
        stage.insertBefore(im, base.nextSibling);
        imgs.push(im);
      }
    }
    function ready(im) { return im && im.complete && im.naturalWidth > 0; }
    function show(i) {
      idx = i;
      if (imgs.length) imgs.forEach(function (im, k) { im.style.opacity = k === i ? '1' : '0'; });
      base.style.opacity = ready(imgs[i]) ? '0' : '1';
      var a = Math.round(min + (max - min) * i / (n - 1));
      if (readout) readout.textContent = (a > 0 ? '+' : '') + a + '°';
      if (range && +range.value !== i) range.value = i;
    }
    function tick() {
      if (touched || !visible) return;
      var next = idx + dir;
      if (next >= n || next < 0) { dir = -dir; next = idx + dir; }
      show(next);
    }
    if (range) {
      range.max = n - 1;
      var stop = function () { touched = true; clearInterval(timer); };
      range.addEventListener('input', function () { build(); stop(); show(+range.value); });
      range.addEventListener('pointerdown', stop);
      range.addEventListener('touchstart', stop, { passive: true });
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) {
        en.forEach(function (e) {
          if (e.isIntersecting) build();
          visible = e.intersectionRatio > 0.35;
          if (visible && !touched && !reduceMotion && !timer) timer = setInterval(tick, 140);
          if (!visible && timer) { clearInterval(timer); timer = null; }
        });
      }, { rootMargin: '400px 0px', threshold: [0, 0.35, 0.6] }).observe(stage);
    } else { build(); }
    show(idx);
  });

  /* ---------- 360 spin viewer ---------- */
  $$('[data-spin]').forEach(function (stage) {
    var n = +stage.getAttribute('data-count'), tpl = stage.getAttribute('data-src');
    var canvas = $('canvas', stage), ctx = canvas.getContext('2d'), hint = $('[data-spin-hint]', stage);
    var frames = new Array(n), cur = 0, started = false, auto = true, visible = false, raf = null, last = 0;
    var pad = function (i) { return (i < 10 ? '0' : '') + i; };
    function draw(i) {
      var im = frames[i];
      if (!im || !im.complete || !im.naturalWidth) return false;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(im, 0, 0, canvas.width, canvas.height);
      return true;
    }
    function load(i, cb) {
      var im = new Image();
      im.decoding = 'async';
      im.onload = function () { if (cb) cb(); if (i === cur) draw(i); };
      im.src = tpl.replace('{i}', pad(i));
      frames[i] = im;
    }
    function start() {
      if (started) return; started = true;
      load(0, function () {
        draw(0);
        for (var i = 1; i < n; i++) load(i);
      });
    }
    function go(i) {
      i = ((i % n) + n) % n;
      if (frames[i] && frames[i].complete) { cur = i; draw(i); }
      else { cur = i; }
    }
    function loop(t) {
      raf = requestAnimationFrame(loop);
      if (!auto || !visible || reduceMotion) return;
      if (t - last > 85) { last = t; go(cur + 1); }
    }
    var dragging = false, x0 = 0, f0 = 0;
    stage.addEventListener('pointerdown', function (e) {
      dragging = true; auto = false; x0 = e.clientX; f0 = cur;
      if (hint) hint.classList.add('hide');
      try { stage.setPointerCapture(e.pointerId); } catch (er) {}
    });
    stage.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var step = Math.max(4, stage.clientWidth / 70);
      go(f0 - Math.round((e.clientX - x0) / step));
    });
    var end = function () { dragging = false; };
    stage.addEventListener('pointerup', end);
    stage.addEventListener('pointercancel', end);
    stage.setAttribute('tabindex', '0');
    stage.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { auto = false; go(cur + 1); e.preventDefault(); }
      if (e.key === 'ArrowRight') { auto = false; go(cur - 1); e.preventDefault(); }
    });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) {
        en.forEach(function (e) {
          if (e.isIntersecting) start();
          visible = e.isIntersecting;
          if (visible && !raf) raf = requestAnimationFrame(loop);
        });
      }, { rootMargin: '300px 0px' }).observe(stage);
    } else { start(); raf = requestAnimationFrame(loop); }
  });

  /* ---------- Product gallery ---------- */
  $$('[data-gallery]').forEach(function (g) {
    var main = $('[data-g-main]', g), slides = $$('.g-slide', main);
    var dots = $$('[data-g-dots] button', g), thumbs = $$('[data-g-thumbs] button', g);
    var cur = 0;
    function mark(i) {
      cur = i;
      dots.forEach(function (d, k) { d.setAttribute('aria-current', k === i ? 'true' : 'false'); });
      thumbs.forEach(function (d, k) { d.setAttribute('aria-current', k === i ? 'true' : 'false'); });
    }
    function to(i) {
      i = Math.max(0, Math.min(slides.length - 1, i));
      main.scrollTo({ left: slides[i].offsetLeft - main.offsetLeft, behavior: reduceMotion ? 'auto' : 'smooth' });
      mark(i);
    }
    var t = null;
    main.addEventListener('scroll', function () {
      clearTimeout(t);
      t = setTimeout(function () { mark(Math.round(main.scrollLeft / main.clientWidth)); }, 60);
    }, { passive: true });
    dots.forEach(function (d, k) { d.addEventListener('click', function () { to(k); }); });
    thumbs.forEach(function (d, k) { d.addEventListener('click', function () { to(k); }); });
    var p = $('[data-g-prev]', g), nx = $('[data-g-next]', g);
    if (p) p.addEventListener('click', function () { to(cur - 1); });
    if (nx) nx.addEventListener('click', function () { to(cur + 1); });
    main.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { to(cur + 1); e.preventDefault(); }
      if (e.key === 'ArrowLeft') { to(cur - 1); e.preventDefault(); }
    });
  });

  /* ---------- Sticky mobile CTA ---------- */
  var sticky = $('[data-sticky]');
  if (sticky && 'IntersectionObserver' in window) {
    var after = $('[data-sticky-after]') || $('[data-reserve-btn]');
    var stops = $$('[data-sticky-stop]');
    var reserveForm = $('form[data-form="reserve"]');
    if (reserveForm) stops.push(reserveForm);
    var pastAfter = false, stopVisible = 0;
    var update = function () {
      var on = pastAfter && stopVisible === 0 && !document.body.classList.contains('menu-open');
      sticky.classList.toggle('show', on);
      sticky.setAttribute('aria-hidden', on ? 'false' : 'true');
      var a = $('a', sticky); if (a) a.tabIndex = on ? 0 : -1;
    };
    if (after) {
      new IntersectionObserver(function (en) {
        en.forEach(function (e) { pastAfter = !e.isIntersecting && e.boundingClientRect.top < 0; });
        update();
      }).observe(after);
    } else {
      var byScroll = function () { pastAfter = window.scrollY > 640; update(); };
      window.addEventListener('scroll', byScroll, { passive: true }); byScroll();
    }
    var seen = new Set();
    var so = new IntersectionObserver(function (en) {
      en.forEach(function (e) { if (e.isIntersecting) seen.add(e.target); else seen.delete(e.target); });
      stopVisible = seen.size; update();
    });
    stops.forEach(function (s) { so.observe(s); });
  }
})();
