// Home slides: the section rail, and pinning the resume slide by its bottom
// edge when it runs taller than the screen. Scrolling itself stays native.
(function () {
  var slides = Array.prototype.slice.call(document.querySelectorAll('.slide[id]'));
  var rail = document.querySelector('.slide-rail');
  var resume = document.querySelector('.slide-resume');
  var sheet = document.querySelector('.footer-sheet');

  // Pin height: a tall resume slide sticks once its bottom edge is on screen,
  // so the sheet only ever covers content the reader has already passed.
  if (resume && 'ResizeObserver' in window) {
    new ResizeObserver(function () {
      resume.style.setProperty('--slide-h', resume.offsetHeight + 'px');
    }).observe(resume);
  }

  // "See all": reveal the rest of a list in place. The target starts with
  // .is-collapsed (only hidden once JS is running).
  //
  // Opening and closing are one gentle motion each way: the list's height
  // glides between its short and full size while the extra rows fade, so
  // nothing below it jumps. The page never scrolls on its own.
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var EASE = 'cubic-bezier(0.22, 0.61, 0.36, 1)';

  // Glide `box` from one height to whatever it measures after `change()`.
  function glide(box, change, ms) {
    var from = box.getBoundingClientRect().height;
    change();
    var to = box.getBoundingClientRect().height;
    if (from === to) return;
    box.style.overflow = 'hidden';
    var a = box.animate([{ height: from + 'px' }, { height: to + 'px' }], { duration: ms, easing: EASE });
    a.onfinish = a.oncancel = function () { box.style.overflow = ''; };
  }

  function fade(rows, show, ms) {
    Array.prototype.forEach.call(rows, function (row, i) {
      row.animate(
        show ? [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }]
             : [{ opacity: 1 }, { opacity: 0 }],
        { duration: ms, easing: EASE, delay: show ? i * 40 : 0, fill: 'backwards' }
      );
    });
  }

  Array.prototype.forEach.call(document.querySelectorAll('.see-all'), function (btn) {
    var target = document.getElementById(btn.getAttribute('aria-controls'));
    if (!target) return;
    var more = btn.textContent;
    // The projects block hides as a whole; the post list hides some rows.
    var wholeBlock = target.classList.contains('more-block');
    var box = wholeBlock ? target.parentNode : target;
    var busy = false;

    btn.addEventListener('click', function () {
      if (busy) return;
      var open = target.classList.contains('is-collapsed');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.textContent = open ? btn.dataset.less : more;

      if (still) { target.classList.toggle('is-collapsed', !open); return; }

      var rows = wholeBlock ? [target] : target.querySelectorAll('.is-extra');
      if (open) {
        glide(box, function () { target.classList.remove('is-collapsed'); }, 420);
        fade(rows, true, 380);
      } else {
        // Fade the extra rows first, then let the list close up beneath them.
        busy = true;
        fade(rows, false, 160);
        setTimeout(function () {
          glide(box, function () { target.classList.add('is-collapsed'); }, 380);
          busy = false;
        }, 140);
      }
    });
  });

  if (!rail || !('IntersectionObserver' in window)) return;

  // Nav links point at the slides (/#projects etc.); mark the one in view.
  var navLinks = {};
  Array.prototype.forEach.call(document.querySelectorAll('.nav-links a[data-section]'), function (a) {
    navLinks[a.dataset.section] = a;
  });

  // Rail labels go in spans so they can fade in on their own.
  var links = {};
  Array.prototype.forEach.call(rail.querySelectorAll('a'), function (a) {
    a.innerHTML = '<span>' + a.textContent + '</span>';
    links[a.getAttribute('href').slice(1)] = a;
  });

  // The current slide is the one crossing the middle of the screen.
  var current = null;
  var spy = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      if (current) current.classList.remove('is-current');
      current = links[e.target.id];
      if (current) current.classList.add('is-current');
      Object.keys(navLinks).forEach(function (id) {
        navLinks[id].classList.toggle('active', id === e.target.id);
      });
    });
  }, { rootMargin: '-50% 0px -50% 0px' });
  slides.forEach(function (s) { spy.observe(s); });

  // Step the rail aside while the footer sheet is up.
  if (sheet) {
    new IntersectionObserver(function (entries) {
      rail.classList.toggle('is-hidden', entries[0].intersectionRatio > 0.35);
    }, { threshold: [0, 0.35, 0.7, 1] }).observe(sheet);
  }
})();
