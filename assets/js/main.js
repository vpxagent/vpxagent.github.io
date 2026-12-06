/* VPX Agent — küçük, bağımlılıksız etkileşimler. Harici istek / API çağrısı yok. */
(function () {
  'use strict';

  var nav = document.getElementById('nav');
  var burger = document.getElementById('burger');
  var menu = document.getElementById('mobilMenu');
  var dock = document.getElementById('dock');
  var live = document.getElementById('duyuru');

  /* --- Nav arka planı + mobil yapışkan buton --- */
  function onScroll() {
    var y = window.scrollY;
    nav.classList.toggle('is-scrolled', y > 24);
    if (dock) {
      var contact = document.getElementById('iletisim');
      var nearContact = contact && contact.getBoundingClientRect().top < window.innerHeight * 0.85;
      var price = document.getElementById('fiyat');
      var pr = price && price.getBoundingClientRect();
      var inPrice = pr && pr.top < window.innerHeight && pr.bottom > 0; /* fiyat bölümünde dock gizli */
      var show = y > window.innerHeight * 0.6 && !nearContact && !inPrice;
      dock.classList.toggle('is-visible', show);
      dock.inert = !show;
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* --- Mobil menü --- */
  function setMenu(open) {
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Menüyü kapat' : 'Menüyü aç');
    menu.hidden = !open;
    nav.classList.toggle('is-menu', open);
    document.querySelectorAll('main, footer, #dock').forEach(function (el) { el.inert = open; });
    if (!open) onScroll(); /* dock gizliyse inert'i geri ver */
    document.body.style.overflow = open ? 'hidden' : '';
    if (open) {
      var first = menu.querySelector('a');
      if (first) first.focus();
    }
  }
  if (burger && menu) {
    burger.addEventListener('click', function () {
      setMenu(burger.getAttribute('aria-expanded') !== 'true');
    });
    menu.addEventListener('click', function (e) {
      if (e.target.closest('a')) setMenu(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !menu.hidden) { setMenu(false); burger.focus(); }
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth >= 960 && !menu.hidden) setMenu(false);
    });
  }

  /* --- "Yakında" butonları (henüz bağlantı yok) --- */
  document.querySelectorAll('[data-soon]').forEach(function (btn) {
    var label = btn.querySelector('.btn__label');
    if (!label) return;
    var original = label.textContent;
    var timer;
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      clearTimeout(timer);
      label.textContent = 'Yakında';
      btn.classList.add('is-soon');
      if (live) live.textContent = original.replace(' · Yakında', '') + ': Yakında';
      timer = setTimeout(function () {
        label.textContent = original;
        btn.classList.remove('is-soon');
      }, 2200);
    });
  });

  /* --- Ekran görüntüleri: dosya varsa göster, yoksa etiketli boş alan kalır --- */
  document.querySelectorAll('img[data-shot]').forEach(function (img) {
    function ok() { img.classList.add('is-loaded'); }
    function fail() { img.remove(); }
    if (img.complete && img.naturalWidth > 0) ok();
    img.addEventListener('load', ok);
    img.addEventListener('error', fail);
  });

  /* --- Kaydırınca beliren öğeler --- */
  var items = document.querySelectorAll('[data-reveal]');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !('IntersectionObserver' in window)) {
    items.forEach(function (el) { el.classList.add('is-in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    items.forEach(function (el) { io.observe(el); });
  }

  /* --- Yıl --- */
  var yil = document.getElementById('yil');
  if (yil) yil.textContent = new Date().getFullYear();
})();
