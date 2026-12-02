/*
 * Slideshows, matching the live Cargo site: slides advance automatically,
 * clicking a photo goes to the next one, and galleries marked data-arrows
 * show prev/next arrows on hover. Without JavaScript the first photo shows.
 */
(function () {
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ARROWS = {
    prev: '21,29 10,18 21,7',
    next: '15,7 26,18 15,29'
  };

  function arrow(dir) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'slideshow-arrow ' + dir;
    b.setAttribute('aria-label', dir === 'prev' ? 'Previous photo' : 'Next photo');
    b.innerHTML = '<svg viewBox="0 0 36 36" aria-hidden="true">' +
      '<polyline class="outer" points="' + ARROWS[dir] + '"/>' +
      '<polyline class="inner" points="' + ARROWS[dir] + '"/></svg>';
    return b;
  }

  function setup(show) {
    var track = show.querySelector('.slideshow-track');
    var count = track.children.length;
    if (count < 2) return;

    var speed = parseFloat(show.dataset.speed) || 0.5;
    var delay = (parseFloat(show.dataset.autoplay) || 3) * 1000;
    // A copy of the first slide at the end lets the last slide roll forward
    // into the first, like Cargo's looping slideshow.
    var clone = track.children[0].cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    track.appendChild(clone);
    var index = 0;
    var timer = null;

    // Slides off to the side never scroll into view, so lazy images would
    // stay unloaded: load the slide being shown and the one after it.
    function load(i) {
      var slide = track.children[i % (count + 1)];
      var img = slide && slide.querySelector('img');
      if (img) img.loading = 'eager';
    }

    function move(i, animate) {
      load(i);
      load(i + 1);
      track.style.transition = animate ? 'transform ' + speed + 's ease' : 'none';
      // Whole-pixel slide widths and offsets: fractional ones let a hairline
      // of the neighbouring photo show at the frame's edge.
      var w = Math.ceil(show.getBoundingClientRect().width);
      for (var k = 0; k < track.children.length; k++) {
        track.children[k].style.flexBasis = w + 'px';
      }
      track.style.transform = 'translateX(' + (-i * w) + 'px)';
      index = i;
    }
    window.addEventListener('resize', function () { move(index, false); });

    // Slide `count` is the copy of the first photo. Whenever we're on it,
    // jump back to the real first photo without animating. Doing this before
    // every move (not only when an animation ends) means the position can
    // never run past the copy into empty space, even if clicks come faster
    // than the animation or the browser skips the animation-end event
    // (background tabs, reduced motion).
    function settle() {
      if (index >= count) {
        move(0, false);
        track.getBoundingClientRect(); // apply the jump before animating again
      }
    }

    function go(step) {
      settle();
      var target = index + step;
      if (target < 0) {           // jump to the copy, then slide back to the last photo
        move(count, false);
        track.getBoundingClientRect();
        target = count - 1;
      }
      move(Math.min(target, count), true);
    }

    track.addEventListener('transitionend', settle);

    function restart() {
      clearInterval(timer);
      timer = null;
      if (!reduceMotion && !document.hidden && !hovering) {
        timer = setInterval(function () { go(1); }, delay);
      }
    }
    var hovering = false;
    show.addEventListener('mouseenter', function () { hovering = true; clearInterval(timer); });
    show.addEventListener('mouseleave', function () { hovering = false; restart(); });
    // Pause while the tab is in the background, and tidy up on return.
    document.addEventListener('visibilitychange', function () {
      settle();
      restart();
    });

    track.addEventListener('click', function (e) {
      if (e.target.closest('a')) return;
      go(1);
    });

    if (show.hasAttribute('data-arrows')) {
      var prev = arrow('prev');
      var next = arrow('next');
      prev.addEventListener('click', function () { go(-1); });
      next.addEventListener('click', function () { go(1); });
      show.appendChild(prev);
      show.appendChild(next);
    }

    // data-random-start: open on a different photo each visit.
    if (show.hasAttribute('data-random-start')) {
      move(Math.floor(Math.random() * count), false);
    } else {
      load(0);
      load(1);
    }
    restart();
  }

  document.querySelectorAll('.gallery.slideshow').forEach(setup);
})();
