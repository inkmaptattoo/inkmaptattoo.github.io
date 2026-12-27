/* InkyRoad · pagina del sito. L'app sta sempre in /inkmap/ sotto lo stesso indirizzo (inkmaptattoo.github.io o inkyroad.com).
   Dal Mac, in prova, si apre quella online. */
'use strict';
(function () {
  var APP = /(\.github\.io|(^|\.)inkyroad\.(com|it))$/.test(location.hostname) ? '/inkmap/' : 'https://inkmaptattoo.github.io/inkmap/';
  var $ = function (s) { return document.querySelector(s); };
  document.querySelectorAll('[data-app]').forEach(function (a) { a.href = APP; });

  // telefono giusto già scelto
  var ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1), android = /Android/.test(ua);
  var tabs = ['iphone', 'android'];
  var pick = function (k, focus) {
    tabs.forEach(function (t) {
      var on = t === k, b = $('#t-' + t);
      b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; $('#p-' + t).hidden = !on;
      if (on && focus) b.focus();
    });
  };
  tabs.forEach(function (t, i) {
    $('#t-' + t).addEventListener('click', function () { pick(t); });
    $('#t-' + t).addEventListener('keydown', function (e) { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); pick(tabs[1 - i], true); } });
  });
  pick(android ? 'android' : 'iphone');

  // chi arriva da Instagram, TikTok o Facebook è in un browser interno: da lì l'icona non si aggiunge
  if (/Instagram|FBAN|FBAV|musical_ly|TikTok|BytedanceWebview/i.test(ua)) {
    $('#dentro-app').hidden = false;
    $('#browser-giusto').textContent = android ? 'Chrome' : 'Safari';
  }
  $('#copia').addEventListener('click', function () {
    var b = this, done = function () { b.textContent = 'Indirizzo copiato'; };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(location.href.split('#')[0]).then(done, function () { b.textContent = location.href.split('#')[0]; });
    else b.textContent = location.href.split('#')[0];
  });

  // al computer: QR di questa pagina
  if (!ios && !android) {
    try { $('#qr').innerHTML = window.qrSVG(location.href.split('#')[0].split('?')[0]); $('#dal-computer').hidden = false; } catch (e) { /* senza QR la pagina va bene lo stesso */ }
  }
})();
