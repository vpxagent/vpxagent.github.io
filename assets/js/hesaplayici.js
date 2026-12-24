/* VPX Agent — "Projenin tahmini fiyatı" hesaplayıcısı.
   Bağımlılıksız, harici istek yok. Tüm fiyatlar aşağıdaki tek nesnededir. */
(function () {
  'use strict';

  /* ============================================================
     FİYAT YAPILANDIRMASI
     Onaylı fiyatlar (24 Aralık 2026). Tutarlar (₺) yalnızca burada değişir.
     Site türü seçeneğinin tutarı TABAN fiyattır; diğer gruplar tabana EK olarak eklenir.
     ============================================================ */
  var KONFIG = {
    paraBirimi: '₺',
    teslim: 'Onaydan sonra 3–5 iş günü',
    gruplar: [
      {
        id: 'tur', baslik: 'Site türü', ozetAd: 'Site türü', tekli: true, taban: true, varsayilan: 'tek',
        secenekler: [
          { id: 'tek', ad: 'Tek sayfa', aciklama: 'Her şey tek bir uzun sayfada.', tutar: 9000 },
          { id: 'kurumsal', ad: 'Çok sayfalı kurumsal', aciklama: 'Hakkımızda, hizmetler, iletişim gibi ayrı sayfalar.', tutar: 13000 },
          { id: 'emin', ad: 'Emin değilim', aciklama: 'Tek sayfa fiyatıyla başlarız.', not: 'Birlikte netleştiririz.', tutar: 9000 }
        ]
      },
      {
        id: 'dil', baslik: 'Dil', ozetAd: 'Dil', tekli: true, varsayilan: 'tr',
        secenekler: [
          { id: 'tr', ad: 'Türkçe', aciklama: '', tutar: 0 },
          { id: 'tr-en', ad: 'Türkçe + İngilizce', aciklama: '', tutar: 4000 },
          { id: 'dil3', ad: '3 ve üzeri dil', aciklama: '', tutar: 8000 }
        ]
      },
      {
        id: 'ozellik', baslik: 'Özellikler', ozetAd: 'Özellikler', tekli: false, varsayilan: ['whatsapp'],
        secenekler: [
          { id: 'whatsapp', ad: 'WhatsApp butonu', aciklama: 'Ziyaretçi tek dokunuşla size yazar.', tutar: 0, kilitli: true },
          { id: 'randevu', ad: 'Randevu / rezervasyon', aciklama: 'Talepler WhatsApp’a düşer.', tutar: 4000 },
          { id: 'galeri', ad: 'Galeri', aciklama: 'Çalışmalarınız ve mekânınız için.', tutar: 1000 },
          { id: 'blog', ad: 'Blog', aciklama: 'Yazılar ve duyurular için.', tutar: 1500 }
        ]
      },
      {
        id: 'icerik', baslik: 'İçerik', ozetAd: 'İçerik', tekli: true, varsayilan: 'hazir',
        secenekler: [
          { id: 'hazir', ad: 'Metin ve görseller hazır', aciklama: '', tutar: 0 },
          { id: 'destek', ad: 'Metin yazımında destek', aciklama: '', tutar: 2500 }
        ]
      },
      {
        id: 'alan', baslik: 'Alan adı', ozetAd: 'Alan adı', tekli: true, varsayilan: 'var',
        secenekler: [
          { id: 'var', ad: 'Alan adım var', aciklama: '', tutar: 0 },
          { id: 'yok', ad: 'Alan adım yok', aciklama: '1 yıllık alan adı + hosting + kurulum dahil.', tutar: 2000 }
        ]
      }
    ]
  };

  var kok = document.getElementById('hesap-gruplar');
  if (!kok) return;

  var tutarEl = document.getElementById('hesap-tutar');
  var miniEl = document.getElementById('hesap-mini');
  var kopyaBtn = document.getElementById('hesap-kopyala');
  var durumEl = document.getElementById('hesap-durum');
  var alanlar = {
    firma: document.getElementById('hesap-firma'),
    ad: document.getElementById('hesap-ad'),
    sektor: document.getElementById('hesap-sektor')
  };

  /* secim[grupId] = seçili seçenek kimlikleri dizisi */
  var secim = {};
  var dugmeler = {}; /* 'grup/secenek' -> button */
  var notEl = {};    /* grupId -> not paragrafı */

  /* ---------- Yardımcılar ---------- */
  function gruBul(id) {
    for (var i = 0; i < KONFIG.gruplar.length; i++) if (KONFIG.gruplar[i].id === id) return KONFIG.gruplar[i];
    return null;
  }
  function secenekBul(grup, id) {
    for (var i = 0; i < grup.secenekler.length; i++) if (grup.secenekler[i].id === id) return grup.secenekler[i];
    return null;
  }
  function secililer(grup) {
    return (secim[grup.id] || []).map(function (id) { return secenekBul(grup, id); }).filter(Boolean);
  }
  /* 20000 -> "20.000" (tr-TR binlik ayraç; tarayıcı yerel verisine bağlı kalmaz) */
  function sayi(n) {
    return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }
  function toplam() {
    var t = 0;
    KONFIG.gruplar.forEach(function (g) {
      secililer(g).forEach(function (s) { t += s.tutar; });
    });
    return t;
  }
  function tutarMetni(t) { return sayi(t) + ' ' + KONFIG.paraBirimi + "'den"; }

  function etiket(grup, s) {
    if (s.kilitli || (s.tutar === 0 && !grup.taban)) return 'Dahil';
    return (grup.taban ? '' : '+') + sayi(s.tutar) + ' ' + KONFIG.paraBirimi;
  }

  /* ---------- Çizim ---------- */
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  }

  function ciz() {
    KONFIG.gruplar.forEach(function (g) {
      secim[g.id] = (g.tekli ? [g.varsayilan] : g.varsayilan.slice());

      var kutu = el('div', 'calc__group');
      var baslikId = 'hesap-g-' + g.id;
      var baslik = el('h3', 'calc__gtitle', g.baslik);
      baslik.id = baslikId;
      var liste = el('div', 'calc__list');
      liste.setAttribute('role', 'group');
      liste.setAttribute('aria-labelledby', baslikId);
      liste.dataset.grup = g.id;
      liste.dataset.tekli = g.tekli ? 'true' : 'false';

      g.secenekler.forEach(function (s) {
        var b = el('button', 'opt arc');
        b.type = 'button';
        b.dataset.grup = g.id;
        b.dataset.opt = s.id;
        b.setAttribute('aria-pressed', 'false');
        if (s.kilitli) {
          b.setAttribute('aria-disabled', 'true');
          b.classList.add('is-locked');
        }
        var core = el('span', 'arc-core arc-core--toggle');
        core.setAttribute('aria-hidden', 'true');
        var govde = el('span', 'opt__body');
        govde.appendChild(el('span', 'opt__name', s.ad));
        if (s.aciklama) govde.appendChild(el('span', 'opt__desc', s.aciklama));
        var fiyat = el('span', 'opt__price' + (s.tutar === 0 ? ' is-incl' : ''), etiket(g, s));
        b.appendChild(core);
        b.appendChild(govde);
        b.appendChild(fiyat);
        liste.appendChild(b);
        dugmeler[g.id + '/' + s.id] = b;
      });

      kutu.appendChild(baslik);
      kutu.appendChild(liste);

      /* Seçeneğe bağlı kısa not (örn. "Emin değilim") */
      var not = el('p', 'calc__note');
      not.hidden = true;
      kutu.appendChild(not);
      notEl[g.id] = not;

      kok.appendChild(kutu);
    });
  }

  function guncelle(vurgu) {
    KONFIG.gruplar.forEach(function (g) {
      var secili = secim[g.id];
      g.secenekler.forEach(function (s) {
        dugmeler[g.id + '/' + s.id].setAttribute('aria-pressed', secili.indexOf(s.id) > -1 ? 'true' : 'false');
      });
      var n = '';
      secililer(g).forEach(function (s) { if (s.not) n = s.not; });
      notEl[g.id].textContent = n;
      notEl[g.id].hidden = !n;
    });
    var m = tutarMetni(toplam());
    if (tutarEl.textContent !== m) {
      tutarEl.textContent = m;
      miniEl.textContent = m;
      if (vurgu) {
        tutarEl.classList.remove('is-bump');
        void tutarEl.offsetWidth; /* animasyonu yeniden başlat */
        tutarEl.classList.add('is-bump');
      }
    }
  }

  /* ---------- Seçim ---------- */
  kok.addEventListener('click', function (e) {
    var b = e.target.closest('button.opt');
    if (!b || !kok.contains(b)) return;
    if (b.getAttribute('aria-disabled') === 'true') return; /* kilitli: değişmez */
    var g = gruBul(b.dataset.grup);
    if (!g) return;
    var id = b.dataset.opt;
    if (g.tekli) {
      secim[g.id] = [id];
    } else {
      var i = secim[g.id].indexOf(id);
      if (i > -1) secim[g.id].splice(i, 1); else secim[g.id].push(id);
    }
    guncelle(true);
  });

  /* ---------- Özet metni ---------- */
  function ozetMetni() {
    var satirlar = ['Web sitesi — tahmini fiyat özeti'];
    var firma = alanlar.firma.value.trim();
    var ad = alanlar.ad.value.trim();
    var sektor = alanlar.sektor.value.trim();
    if (firma) satirlar.push('Firma: ' + firma);
    if (ad) satirlar.push('Ad: ' + ad);
    if (sektor) satirlar.push('Sektör: ' + sektor);
    KONFIG.gruplar.forEach(function (g) {
      var adlar = secililer(g).map(function (s) {
        return s.kilitli ? s.ad + ' (dahil)' : s.ad;
      });
      var son = g.ozetAd + ': ' + adlar.join(', ');
      secililer(g).forEach(function (s) { if (s.not) son += ' (' + s.not.replace(/\.$/, '').toLowerCase() + ')'; });
      satirlar.push(son);
    });
    satirlar.push('Teslim: ' + KONFIG.teslim);
    satirlar.push('Tahmini fiyat: ' + tutarMetni(toplam()));
    satirlar.push('Not: Kesin fiyat demo hazır olduktan sonra netleşir.');
    return satirlar.join('\n');
  }

  /* ---------- Kopyala ---------- */
  var durumZamani;
  function durum(metin) {
    durumEl.textContent = '';
    /* aynı mesaj tekrar gelse de ekran okuyucu yeniden okusun */
    setTimeout(function () { durumEl.textContent = metin; }, 30);
    clearTimeout(durumZamani);
    durumZamani = setTimeout(function () { durumEl.textContent = ''; }, 5000);
  }

  function yedekKopya(metin) {
    var ta = document.createElement('textarea');
    ta.className = 'calc__ghost';
    ta.value = metin;
    ta.setAttribute('readonly', '');
    ta.setAttribute('aria-hidden', 'true');
    ta.tabIndex = -1;
    document.body.appendChild(ta);
    var onceki = document.activeElement;
    ta.focus();
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
    document.body.removeChild(ta);
    if (onceki && onceki.focus) onceki.focus();
    return ok;
  }

  function basarili() { durum("Kopyalandı, DM'e yapıştırın"); }
  function basarisiz() { durum('Kopyalanamadı. Bize doğrudan yazabilirsiniz.'); }

  kopyaBtn.addEventListener('click', function () {
    var metin = ozetMetni();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(metin).then(basarili, function () {
        if (yedekKopya(metin)) basarili(); else basarisiz();
      });
    } else if (yedekKopya(metin)) {
      basarili();
    } else {
      basarisiz();
    }
  });

  ciz();
  guncelle(false);
})();
