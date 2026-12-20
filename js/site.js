/*
 * On every page.
 *
 * 1. No one-word last lines. The last two words of each paragraph, list item
 *    and caption are joined by a no-break space, so a paragraph never ends
 *    with a single word on its own line. (Done here rather than in the HTML
 *    so it survives every update of the pages from the Google Doc.) Only
 *    where the browser isn't already doing this itself (see below). A pair is
 *    left alone if it is too long for its column to move down as one piece.
 *
 * 2. The menu button on phones. It floats over the text, so it slides out of
 *    the way while you scroll down and comes back as soon as you scroll up
 *    (or reach the top). Laptops keep it in place: there it sits in the
 *    margin, clear of the text. The hiding itself is in style.css.
 */
(function () {
  // ---- 1. No one-word last lines --------------------------------------
  // A pair longer than 80% of a line (at about 0.45em a character) is left
  // free to break: moved down as one piece it would look odd, or not fit.
  function maxPair(block) {
    var w = block.getBoundingClientRect().width;
    var fs = parseFloat(getComputedStyle(block).fontSize) || 16;
    return Math.floor(0.8 * w / (0.45 * fs));
  }
  var SKIP = 'h1, h2, script, style, nav, .site-menu, .thumbnails, .footer, .filmstrip, summary';

  function isBlock(el) {
    var d = getComputedStyle(el).display;
    return !(d === 'inline' || d === 'contents');
  }

  // Splits a block's own text (not text inside nested blocks) into runs that
  // end at a <br> or at the end of the block: each run is one paragraph.
  function runs(block) {
    var out = [], cur = [];
    (function walk(node) {
      for (var c = node.firstChild; c; c = c.nextSibling) {
        if (c.nodeType === 3) cur.push(c);
        else if (c.nodeType === 1) {
          if (c.tagName === 'BR') { out.push(cur); cur = []; }
          else if (c.matches(SKIP) || isBlock(c)) { out.push(cur); cur = []; }
          else walk(c);
        }
      }
    })(block);
    out.push(cur);
    return out;
  }

  function bind(nodes, limit) {
    var text = nodes.map(function (n) { return n.data; }).join('');
    var trimmed = text.replace(/\s+$/, '');
    if (trimmed.split(/\s+/).length < 4) return;
    var at = trimmed.search(/\s\S+$/); // the space before the last word
    if (at < 0) return;
    var before = trimmed.slice(0, at).replace(/\s+$/, '');
    var prev = before.slice(before.search(/\S+$/));
    if (prev.length + trimmed.length - at > limit) return;
    // find which text node holds that space and swap it for a no-break space
    for (var i = 0, pos = 0; i < nodes.length; pos += nodes[i].data.length, i++) {
      var n = nodes[i];
      if (at < pos + n.data.length) {
        var k = at - pos;
        if (n.data[k] === '\u00a0') return;
        n.data = n.data.slice(0, k) + '\u00a0' + n.data.slice(k + 1);
        return;
      }
    }
  }

  var root = document.querySelector('.bodycopy') ? document.querySelectorAll('.bodycopy') : [document.body];
  Array.prototype.forEach.call(root, function (r) {
    var blocks = [r].concat(Array.prototype.slice.call(r.querySelectorAll('p, li, div, figcaption, small, td, blockquote')));
    blocks.forEach(function (b) {
      if (b.closest(SKIP)) return;
      if (b !== r && !isBlock(b) && b.tagName !== 'SMALL') return;
      // Where the browser balances the last lines itself (text-wrap: pretty,
      // most pages), leave it to that: joining words as well makes it pull
      // the lines above shorter. This covers the picture pages, which turn
      // that off, and browsers that don't have it.
      var cs = getComputedStyle(b);
      if (String(cs.textWrapStyle || cs.textWrap || '').indexOf('pretty') >= 0) return;
      var limit = maxPair(b);
      if (!limit) return;
      runs(b).forEach(function (nodes) { if (nodes.length) bind(nodes, limit); });
    });
  });

  // ---- 2. Menu button that steps aside while scrolling down -------------
  var button = document.querySelector('.site-menu-button');
  var toggle = document.querySelector('.site-menu-toggle');
  if (!button) return;
  var lastY = window.scrollY;
  function update() {
    var y = Math.max(0, window.scrollY);
    var open = toggle && toggle.checked;
    if (open || y < 60) button.classList.remove('is-tucked');
    else if (y > lastY + 4) button.classList.add('is-tucked');
    else if (y < lastY - 4) button.classList.remove('is-tucked');
    else return; // tiny movements change nothing
    lastY = y;
  }
  window.addEventListener('scroll', update, { passive: true });
  button.addEventListener('focus', function () { button.classList.remove('is-tucked'); });
})();
