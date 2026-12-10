/*
 * Newspaper-style pages (.article):
 *
 * 1. Embeds that only come at a fixed size (TikTok, Instagram) are scaled to
 *    fill whatever width the layout gives them. Markup:
 *    <div class="embed-fit" style="aspect-ratio: W / H"><iframe width="W" height="H" …></div>
 *
 * 2. Pictures wrapped in <a class="zoom" href="full-size image"> open larger
 *    in place; click anywhere or press Escape to close. Without JavaScript
 *    the link simply opens the image.
 */
(function () {
  // 1. Fit embeds to their frame
  var boxes = document.querySelectorAll('.embed-fit');
  function fit(box) {
    var frame = box.querySelector('iframe');
    var natural = +frame.getAttribute('width');
    if (natural) frame.style.transform = 'scale(' + box.clientWidth / natural + ')';
  }
  boxes.forEach(fit);
  if ('ResizeObserver' in window) {
    var watcher = new ResizeObserver(function (entries) {
      entries.forEach(function (e) { fit(e.target); });
    });
    boxes.forEach(function (b) { watcher.observe(b); });
  } else {
    window.addEventListener('resize', function () { boxes.forEach(fit); });
  }

  // 2. Click to enlarge
  var links = document.querySelectorAll('a.zoom');
  if (!links.length) return;
  var box = document.createElement('div');
  box.className = 'zoom-box';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.setAttribute('aria-label', 'Enlarged picture. Click or press Escape to close.');
  box.tabIndex = -1;
  var big = document.createElement('img');
  box.appendChild(big);
  document.body.appendChild(box);
  var opener = null;

  function close() {
    if (!box.classList.contains('open')) return;
    box.classList.remove('open');
    if (opener) opener.focus({ preventScroll: true });
  }
  links.forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; // new tab etc.
      e.preventDefault();
      opener = a;
      var small = a.querySelector('img');
      big.src = a.href;
      big.alt = small ? small.alt : '';
      // As large as the screen allows, up to twice the picture's own size
      var w = small ? +small.getAttribute('width') : 0;
      var h = small ? +small.getAttribute('height') : 0;
      if (w && h) {
        var pad = Math.min(innerWidth, innerHeight) * 0.08;
        var scale = Math.min((innerWidth - pad) / w, (innerHeight - pad) / h, 2);
        big.style.width = Math.round(w * scale) + 'px';
      }
      box.classList.add('open');
      box.focus({ preventScroll: true });
    });
  });
  box.addEventListener('click', close);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') close();
  });
})();

/*
 * 3. Video pickers: <div data-picker> holds links with data-yt="video id" and
 *    one YouTube player. Choosing a link plays its video in the player and
 *    marks that link aria-current. Without JavaScript the links open YouTube.
 */
(function () {
  document.querySelectorAll('[data-picker]').forEach(function (root) {
    var frame = root.querySelector('iframe');
    var links = root.querySelectorAll('a[data-yt]');
    links.forEach(function (a) {
      a.addEventListener('click', function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
        e.preventDefault();
        if (a.hasAttribute('aria-current')) return;
        links.forEach(function (b) { b.removeAttribute('aria-current'); });
        a.setAttribute('aria-current', 'true');
        frame.src = 'https://www.youtube.com/embed/' + a.getAttribute('data-yt') + '?autoplay=1';
      });
    });
  });
})();
