/* Club#500 · acabamento: cabeçalho ao fazer scroll e entrada suave das secções. */
(function () {
  'use strict';
  var root = document.documentElement;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var header = document.querySelector('header.dark');
  if (header) {
    var onScroll = function () { header.classList.toggle('is-scrolled', window.scrollY > 24); };
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  }
  if (reduce || !('IntersectionObserver' in window)) return;
  var items = document.querySelectorAll('main section:not(.hero), body > div > section:not(.hero) .card, body > div > section:not(.hero) > div, .trust');
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  items.forEach(function (el, i) {
    if (el.getBoundingClientRect().top < window.innerHeight) return;   // o que já está à vista não anima
    el.setAttribute('data-reveal', '');
    el.style.transitionDelay = (el.classList.contains('card') ? (i % 4) * 70 : 0) + 'ms';
    io.observe(el);
  });
  root.classList.add('js');
})();
