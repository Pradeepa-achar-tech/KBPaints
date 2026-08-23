/* ==========================================================================
   KB PAINTS — Interaction layer
   Vanilla, dependency-free. Every module guards on its own DOM presence so the
   same file can ship on every page.
   ========================================================================== */
(function () {
  'use strict';

  var $  = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Preloader ---------- */
  (function preloader() {
    var pre = $('.pre');
    if (!pre) return;
    var hide = function () {
      setTimeout(function () {
        pre.classList.add('done');
        document.body.classList.add('is-ready');
      }, reduced ? 0 : 340);
    };
    if (document.readyState === 'complete') hide();
    else window.addEventListener('load', hide);
    // Never let a stalled asset trap the visitor behind the curtain.
    setTimeout(function () { pre.classList.add('done'); }, 3200);
  })();

  /* ---------- Header: condense on scroll, hide on scroll-down ---------- */
  (function header() {
    var hdr = $('.hdr');
    if (!hdr) return;
    var last = window.scrollY;
    var ticking = false;

    function update() {
      var y = window.scrollY;
      hdr.classList.toggle('is-stuck', y > 40);
      var drawerOpen = $('.drawer.is-open');
      if (!drawerOpen && y > 460 && y > last + 4) hdr.classList.add('is-hidden');
      else if (y < last - 4 || y < 200) hdr.classList.remove('is-hidden');
      last = y;
      ticking = false;
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    update();
  })();

  /* ---------- Mobile drawer ---------- */
  (function drawer() {
    var burger = $('.burger');
    var panel  = $('.drawer');
    if (!burger || !panel) return;

    function setOpen(open) {
      burger.classList.toggle('is-open', open);
      panel.classList.toggle('is-open', open);
      burger.setAttribute('aria-expanded', String(open));
      document.body.style.overflow = open ? 'hidden' : '';
    }
    burger.addEventListener('click', function () {
      setOpen(!panel.classList.contains('is-open'));
    });
    $$('a', panel).forEach(function (a) {
      a.addEventListener('click', function () { setOpen(false); });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && panel.classList.contains('is-open')) setOpen(false);
    });
  })();

  /* ---------- Scroll reveals ---------- */
  (function reveals() {
    var targets = $$('[data-rv], .rv-lines');
    if (!targets.length) return;
    if (!('IntersectionObserver' in window) || reduced) {
      targets.forEach(function (el) { el.classList.add('in'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('in');
        io.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    targets.forEach(function (el) { io.observe(el); });
  })();

  /* ---------- Count-up numbers ---------- */
  (function counters() {
    var nodes = $$('[data-count]');
    if (!nodes.length) return;

    function run(el) {
      var to = parseFloat(el.getAttribute('data-count'));
      if (isNaN(to)) return;
      if (reduced) { el.textContent = String(to); return; }
      var dur = 1500, t0 = null;
      function step(ts) {
        if (t0 === null) t0 = ts;
        var p = Math.min((ts - t0) / dur, 1);
        var eased = 1 - Math.pow(1 - p, 3);
        el.textContent = String(Math.round(to * eased));
        if (p < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    }

    if (!('IntersectionObserver' in window)) { nodes.forEach(run); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        run(entry.target);
        io.unobserve(entry.target);
      });
    }, { threshold: 0.6 });
    nodes.forEach(function (el) { el.textContent = '0'; io.observe(el); });
  })();

  /* ---------- Cursor glow + hero parallax (fine pointers only) ---------- */
  (function pointerFx() {
    if (reduced || !window.matchMedia('(pointer: fine)').matches) return;

    var glow = $('.glow');
    var blobs = $$('.hero .blob, .phero .blob');
    if (!glow && !blobs.length) return;

    var mx = 0, my = 0, gx = 0, gy = 0;
    var running = false, lit = false;

    function frame() {
      gx += (mx - gx) * 0.09;
      gy += (my - gy) * 0.09;

      if (glow) glow.style.transform = 'translate(' + gx + 'px,' + gy + 'px) translate(-50%,-50%)';

      if (blobs.length) {
        var cx = (gx / window.innerWidth - 0.5);
        var cy = (gy / window.innerHeight - 0.5);
        blobs.forEach(function (b, i) {
          var depth = (i + 1) * 9;
          b.style.marginLeft = (cx * depth) + 'px';
          b.style.marginTop  = (cy * depth) + 'px';
        });
      }

      // Park the loop once it has caught up; a pointer move restarts it.
      if (Math.abs(mx - gx) < 0.4 && Math.abs(my - gy) < 0.4) { running = false; return; }
      requestAnimationFrame(frame);
    }

    window.addEventListener('mousemove', function (e) {
      mx = e.clientX; my = e.clientY;
      if (glow && !lit) { glow.style.opacity = '1'; lit = true; }
      if (!running) { running = true; requestAnimationFrame(frame); }
    }, { passive: true });
  })();

  /* ---------- Marquee: duplicate the track so the loop is seamless ---------- */
  (function marquee() {
    $$('.marquee__track').forEach(function (track) {
      track.innerHTML += track.innerHTML;
    });
  })();

  /* ---------- Product catalogue filter ---------- */
  (function catalogue() {
    var bar = $('[data-filters]');
    var grid = $('[data-catalogue]');
    if (!bar || !grid) return;

    var cards = $$('.pcard', grid);
    var empty = $('[data-empty]');

    // Stamp each chip with its live count.
    $$('.chip', bar).forEach(function (chip) {
      var key = chip.getAttribute('data-filter');
      var n = key === 'all' ? cards.length : cards.filter(function (c) {
        return c.getAttribute('data-cat') === key;
      }).length;
      var counter = $('.c', chip);
      if (counter) counter.textContent = n;
    });

    function apply(key) {
      var shown = 0;
      cards.forEach(function (card) {
        var match = key === 'all' || card.getAttribute('data-cat') === key;
        card.classList.toggle('is-hidden', !match);
        if (match) shown++;
      });
      if (empty) empty.hidden = shown !== 0;
      $$('.chip', bar).forEach(function (c) {
        c.setAttribute('aria-pressed', String(c.getAttribute('data-filter') === key));
      });
    }

    bar.addEventListener('click', function (e) {
      var chip = e.target.closest('.chip');
      if (!chip) return;
      apply(chip.getAttribute('data-filter'));
    });

    // Deep-link support: products.html#enamel opens that family pre-filtered.
    function fromHash(scroll) {
      var hash = (location.hash || '').replace('#', '');
      var known = $$('.chip', bar).map(function (c) { return c.getAttribute('data-filter'); });
      var hit = known.indexOf(hash) > -1;
      apply(hit ? hash : 'all');
      // The hash names a filter, not an element, so bring the grid into view ourselves.
      if (hit && scroll) {
        setTimeout(function () {
          bar.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
        }, 120);
      }
    }
    fromHash(true);
    window.addEventListener('hashchange', function () { fromHash(true); });
  })();

  /* ---------- Colour visualiser ---------- */
  (function visualiser() {
    var stageEl = $('[data-viz]');
    if (!stageEl) return;

    var wall  = $('.room__wall', stageEl);
    var chipS = $('[data-chip-swatch]', stageEl);
    var chipN = $('[data-chip-name]', stageEl);
    var chipH = $('[data-chip-hex]', stageEl);
    var swatches = $$('.shade', stageEl);

    function pick(btn) {
      var hex  = btn.getAttribute('data-hex');
      var name = btn.getAttribute('data-name');
      if (wall)  wall.setAttribute('fill', hex);
      if (chipS) chipS.style.background = hex;
      if (chipN) chipN.textContent = name;
      if (chipH) chipH.textContent = hex.toUpperCase();
      swatches.forEach(function (s) { s.setAttribute('aria-pressed', String(s === btn)); });
    }

    swatches.forEach(function (btn) {
      btn.style.background = btn.getAttribute('data-hex');
      btn.addEventListener('click', function () { pick(btn); });
    });

    if (swatches.length) pick(swatches[0]);
  })();

  /* ---------- Enquiry form → prefilled email (no backend needed) ---------- */
  (function enquiry() {
    var form = $('[data-enquiry]');
    if (!form) return;

    // Arriving from a product card (contact.html?product=…) pre-fills the enquiry.
    (function prefill() {
      var match = /[?&]product=([^&]+)/.exec(location.search);
      if (!match) return;
      var product = decodeURIComponent(match[1].replace(/\+/g, ' ')).slice(0, 120);

      var msg = form.elements.message;
      if (msg && !msg.value) {
        msg.value = 'I would like a quote for: ' + product + '\n\nSurface / area:\nFinish:\nTimeline:';
      }

      // Nudge the family dropdown to the closest matching option.
      var sel = form.elements.interest;
      if (sel) {
        var lower = product.toLowerCase();
        var families = [
          ['interior emulsion', 'Interior emulsion'],
          ['exterior emulsion', 'Exterior emulsion'],
          ['texture', 'Texture'],
          ['putty', 'Putty'],
          ['enamel', 'Enamel'],
          ['crack filler', 'Waterproofing'],
          ['damp proof', 'Waterproofing'],
          ['primer', 'Primer']
        ];
        for (var i = 0; i < families.length; i++) {
          if (lower.indexOf(families[i][0]) > -1) { sel.value = families[i][1]; break; }
        }
      }

      if (msg) msg.focus({ preventScroll: true });
    })();

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var get = function (n) {
        var f = form.elements[n];
        return f ? String(f.value).trim() : '';
      };
      var name = get('name');
      var subject = 'Enquiry from ' + (name || 'the KB Paints website');
      var body = [
        'Name: ' + name,
        'Phone: ' + get('phone'),
        'Email: ' + get('email'),
        'Interested in: ' + get('interest'),
        '',
        get('message')
      ].join('\n');

      var ok = $('.form__ok', form);
      if (ok) ok.classList.add('show');

      window.location.href = 'mailto:kbpaints2000@gmail.com'
        + '?subject=' + encodeURIComponent(subject)
        + '&body=' + encodeURIComponent(body);
    });
  })();

  /* ---------- Footer year ---------- */
  (function year() {
    $$('[data-year]').forEach(function (el) {
      el.textContent = String(new Date().getFullYear());
    });
  })();

})();
