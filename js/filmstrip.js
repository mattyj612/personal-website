/*
 * Filmstrips, in the style of thegreatconversation.ca: a row of photos, each at
 * its own shape, drifts slowly to the left and loops forever. Scrolling sideways,
 * dragging, flicking or the arrow keys add speed on top of the drift, and that
 * extra speed fades away until the strip is back at its normal pace.
 *
 * Markup: <div class="filmstrip" data-strip data-count="N"><div class="filmstrip-track">
 * then the N photos (or looping videos) three times over (the first and last copies aria-hidden), so
 * there is always another copy on either side to loop into. Each photo's address goes in
 * data-src, not src (see below).
 *
 * data-direction="right" on the strip: the photos drift to the right instead.
 *
 * data-lightbox on the strip: clicking a photo shows it large over a darkened page,
 * with an x in the corner. The left and right arrow keys (or a swipe on a phone) go
 * to the previous or next photo. The strip stands still until the x, Esc or a click
 * on the dark area closes it. A looping video opens large too, playing with sound and
 * with the usual video controls; data-full on the video names a larger copy with
 * sound to play there (the one in the strip is small and silent).
 */
(function () {
  document.querySelectorAll('[data-strip]').forEach(function (root) {
    var track = root.querySelector('.filmstrip-track');
    var count = +root.getAttribute('data-count');

    // Photos are written as data-src and only fetched once the strip comes within
    // about a screen of view. Browsers ignore loading="lazy" inside a sideways
    // scroller, so on a phone every strip on the page used to download at once.
    var waiting = track.querySelectorAll('[data-src]');
    if (waiting.length) {
      var reveal = function () {
        waiting.forEach(function (el) { el.src = el.getAttribute('data-src'); el.removeAttribute('data-src'); });
      };
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (entries, io) {
          if (entries[0].isIntersecting) { reveal(); io.disconnect(); }
        }, { rootMargin: '100% 0px' }).observe(root);
      } else {
        reveal();
      }
    }
    if (!count || track.querySelectorAll('img, video').length < count * 3) return;

    // data-shuffle: a fresh order on every visit, the same in all three copies
    if (root.hasAttribute('data-shuffle')) {
      var all = Array.prototype.slice.call(track.querySelectorAll('img, video'));
      var order = [];
      for (var o = 0; o < count; o++) order.push(o);
      for (var r = count - 1; r > 0; r--) {
        var j = Math.floor(Math.random() * (r + 1));
        var tmp = order[r]; order[r] = order[j]; order[j] = tmp;
      }
      for (var c = 0; c < 3; c++) {
        order.forEach(function (k) { track.appendChild(all[c * count + k]); });
      }
    }
    var imgs = track.querySelectorAll('img, video');
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var BASE = reduce ? 0 : 55; // drift, px per second
    if (root.getAttribute('data-direction') === 'right') BASE = -BASE; // photos drift to the right
    var WHEEL_TAU = 140;        // ms: how closely the strip follows a mouse wheel or trackpad
    var ARROW_TAU = 260;        // ms: how quickly an arrow press glides into place
    var FLING_TAU = 600;        // ms: how quickly leftover speed fades back to the drift
    var MAX_FLING = 6000;       // px per second

    var setW = 0;               // width of one full series, gap included
    var pos = 0;                // where scrollLeft should be (kept as a float)
    var pending = 0, pendingTau = WHEEL_TAU; // distance still to glide from wheel or arrows
    var extra = 0;              // speed on top of the drift, fading to 0
    var holding = false;        // a finger or the mouse button is down on the strip
    var native = false, nativeAt = 0, nativeVel = 0; // the browser is scrolling (touch momentum)
    var visible = false, pageHidden = document.hidden, last = 0, raf = 0;
    var paused = false;         // a photo from this strip is open large

    function measure() {
      var keep = setW ? (pos - setW) / setW : 0;
      setW = imgs[count].offsetLeft - imgs[0].offsetLeft;
      pos = setW + keep * setW;
      track.scrollLeft = pos;
    }
    // keep pos inside the middle copy so there is always room on both sides
    function wrap() {
      if (!setW) return;
      if (pos >= 2 * setW) pos -= setW;
      else if (pos < setW) pos += setW;
    }
    function apply() { track.scrollLeft = pos; }
    function clamp(v) { return Math.max(-MAX_FLING, Math.min(MAX_FLING, v)); }

    function tick(now) {
      raf = 0;
      var dt = last ? Math.min(now - last, 100) : 0;
      last = now;
      if (native && !holding && now - nativeAt > 90) {
        // the browser's own momentum has finished: carry on at its last speed
        native = false;
        extra = clamp(nativeVel) - BASE;
        wrap();
      }
      if (!holding && !native && dt) {
        var k = Math.exp(-dt / FLING_TAU);
        var move = BASE * dt / 1000 + extra * (FLING_TAU / 1000) * (1 - k);
        extra *= k;
        var kp = Math.exp(-dt / pendingTau);
        move += pending * (1 - kp);
        pending *= kp;
        if (Math.abs(pending) < 0.05) pending = 0;
        pos += move;
        wrap();
        apply();
      }
      if (visible && !pageHidden && !paused) raf = requestAnimationFrame(tick);
    }
    function start() { if (!raf && visible && !pageHidden && !paused) { last = 0; raf = requestAnimationFrame(tick); } }

    // mouse wheel and trackpad: sideways movement moves the strip, up and down still scrolls the page
    track.addEventListener('wheel', function (e) {
      var dx = e.deltaX, dy = e.deltaY;
      if (e.shiftKey && !dx) { dx = dy; dy = 0; }
      if (Math.abs(dx) <= Math.abs(dy)) return;
      e.preventDefault();
      if (e.deltaMode === 1) dx *= 40;
      else if (e.deltaMode === 2) dx *= track.clientWidth;
      pending += dx;
      pendingTau = WHEEL_TAU;
      start();
    }, { passive: false });

    // anything else that scrolls the track natively (a swipe on a phone and its momentum): follow it
    track.addEventListener('scroll', function () {
      var sl = track.scrollLeft;
      if (Math.abs(sl - pos) <= 2) return;   // our own movement
      var t = performance.now();
      if (native && t - nativeAt < 150) {
        var v = (sl - pos) / Math.max(t - nativeAt, 1) * 1000;
        nativeVel = nativeVel * 0.5 + v * 0.5;
      } else {
        nativeVel = 0;
      }
      native = true; nativeAt = t; pos = sl; pending = 0; extra = 0;
    }, { passive: true });
    track.addEventListener('touchstart', function () { holding = true; pending = 0; extra = 0; }, { passive: true });
    track.addEventListener('touchend', function () {
      holding = false;
      // lifted without a flick: ease up from a standstill
      if (!native || performance.now() - nativeAt > 60) { native = false; extra = -BASE; wrap(); }
    });

    function step(dir) {
      pending += dir * track.clientWidth * 0.8;
      pendingTau = reduce ? 1 : ARROW_TAU;
      start();
    }
    track.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    });

    // click and drag with a mouse; letting go mid-drag flings it, then it settles back to the drift
    var down = false, startX = 0, startLeft = 0, moved = false, samples = [];
    track.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      down = true; moved = false; holding = true; pending = 0; extra = 0;
      startX = e.clientX; startLeft = pos;
      samples = [[performance.now(), pos]];
    });
    window.addEventListener('pointermove', function (e) {
      if (!down) return;
      var dx = e.clientX - startX;
      if (!moved && Math.abs(dx) > 4) { moved = true; track.classList.add('dragging'); }
      if (moved) {
        pos = startLeft - dx; apply();
        var t = performance.now();
        samples.push([t, pos]);
        while (samples.length > 2 && t - samples[0][0] > 100) samples.shift();
      }
    });
    window.addEventListener('pointerup', function () {
      if (!down) return;
      down = false; holding = false;
      track.classList.remove('dragging');
      var t = performance.now(), v = 0, first = samples[0], lastS = samples[samples.length - 1];
      if (moved && t - lastS[0] < 80 && lastS[0] > first[0]) v = (lastS[1] - first[1]) / (lastS[0] - first[0]) * 1000;
      if (moved) extra = clamp(v) - BASE;
      wrap(); apply();
    });

    if (root.hasAttribute('data-lightbox')) {
      root.classList.add('has-lightbox');
      var box = null, opener = null, big = null, at = 0;
      function play(v) {
        // the click counts as permission to play with sound; if the browser still
        // refuses, play it silently and leave the controls to turn the sound on
        var p = v.play();
        if (p && p.catch) p.catch(function () { v.muted = true; v.play(); });
      }
      function show(i) {
        at = (i % count + count) % count;
        var src = imgs[count + at];
        var isVideo = src.tagName === 'VIDEO';
        var el = document.createElement(isVideo ? 'video' : 'img');
        var url = src.currentSrc || src.getAttribute('src') || src.getAttribute('data-src');
        if (isVideo) {
          el.src = src.getAttribute('data-full') || url;
          el.controls = true; el.loop = true; el.playsInline = true;
          el.setAttribute('aria-label', src.getAttribute('aria-label') || '');
        } else {
          el.src = url;
          el.alt = src.alt;
        }
        box.setAttribute('aria-label', isVideo ? 'Enlarged video' : 'Enlarged photo');
        if (big) { if (big.pause) big.pause(); big.replaceWith(el); }
        else box.insertBefore(el, box.firstChild);
        big = el;
        if (isVideo && box.isConnected) play(el);
      }
      function close() {
        if (!box) return;
        if (big && big.pause) big.pause();
        box.remove(); box = null; big = null;
        document.documentElement.classList.remove('lightbox-open');
        document.removeEventListener('keydown', onKey, true);
        paused = false; extra = -BASE; // ease back up to the drift
        start();
        if (opener) opener.focus({ preventScroll: true });
      }
      function onKey(e) {
        if (e.key === 'Escape') { e.preventDefault(); close(); }
        else if (e.key === 'ArrowRight') { e.preventDefault(); show(at + 1); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); show(at - 1); }
        else if (e.key === 'Tab') { e.preventDefault(); box.querySelector('button').focus(); }
        else if (e.key === ' ' && big && big.tagName === 'VIDEO') {
          e.preventDefault();
          if (big.paused) play(big); else big.pause();
        }
      }
      track.addEventListener('click', function (e) {
        var img = e.target.closest('img, video');
        if (!img || moved || box) return;
        paused = true; pending = 0; extra = 0;
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
        opener = document.activeElement === track ? track : null;
        box = document.createElement('div');
        box.className = 'lightbox';
        box.setAttribute('role', 'dialog');
        box.setAttribute('aria-modal', 'true');
        big = null;
        show(Array.prototype.indexOf.call(imgs, img));
        // a click on the dark area (not the photo) closes it, like Esc
        box.addEventListener('click', function (ev) { if (ev.target === box) close(); });
        // on a phone, swipe the photo sideways for the previous or next one
        var sx = 0, sy = 0;
        box.addEventListener('touchstart', function (ev) { sx = ev.touches[0].clientX; sy = ev.touches[0].clientY; }, { passive: true });
        box.addEventListener('touchend', function (ev) {
          var dx = ev.changedTouches[0].clientX - sx, dy = ev.changedTouches[0].clientY - sy;
          if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) show(at + (dx < 0 ? 1 : -1));
        });
        var x = document.createElement('button');
        x.type = 'button';
        x.className = 'lightbox-close';
        x.setAttribute('aria-label', 'Close');
        x.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>';
        x.addEventListener('click', close);
        box.appendChild(x);
        document.body.appendChild(box);
        if (big.tagName === 'VIDEO') play(big);
        document.documentElement.classList.add('lightbox-open');
        document.addEventListener('keydown', onKey, true);
        x.focus({ preventScroll: true });
      });
    }

    new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
      start();
    }).observe(track);
    document.addEventListener('visibilitychange', function () {
      pageHidden = document.hidden;
      start();
    });
    // photos are sized by their width/height attributes, so the strip can be measured
    // before they load; measure again once they arrive in case anything shifted
    window.addEventListener('resize', measure);
    window.addEventListener('load', measure);
    measure();
  });
})();
