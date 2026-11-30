// Modo TELEVISOR de Cuba en Casa (Android TV / Google TV). Solo se activa dentro de la app de TV (su navegador
// lleva "CECTV" en el user agent) o con ?tv=1 en la dirección para probarlo en un navegador normal.
// Control remoto: flechas para moverse, OK para abrir, Atrás para volver.
// En el video: OK pausa/sigue, ← → retrocede/adelanta 10 s, Atrás sale.
(function () {
  var on = /CECTV/.test(navigator.userAgent);
  try {
    if (/[?&]tv=1/.test(location.search)) sessionStorage.setItem('cec-tv', '1');
    if (sessionStorage.getItem('cec-tv') === '1') on = true;
  } catch (e) {}
  if (!on) return;
  var root = document.documentElement;
  root.classList.add('tv');

  var st = document.createElement('style');
  st.textContent = [
    'html.tv #buscar, html.tv .pie, html.tv .flecha, html.tv .hflecha, html.tv .heroe .pts, html.tv .ver .son{display:none!important}',
    'html.tv, html.tv body{overflow-x:hidden!important}',
    'html.tv :focus{outline:none}',
    'html.tv .cinta{scroll-behavior:auto!important;scroll-snap-type:none!important}',
    'html.tv .tv-foco{outline:4px solid #E8AE3C!important;outline-offset:3px!important;border-radius:12px;box-shadow:0 0 0 9px rgba(232,174,60,.2);position:relative;z-index:5}',
    'html.tv .v.tv-foco .mini{transform:none!important;outline:none!important}',
    'html.tv .nav .sec a.tv-foco{outline-offset:-3px!important;box-shadow:none;background:rgba(232,174,60,.18);color:#fff}',
    'html.tv .heroe .lam.on .txt.tv-foco{outline-offset:6px!important}',
    // El video ocupa toda la pantalla; el resto de la página queda debajo y no se ve
    'html.tv.tv-video, html.tv.tv-video body{overflow:hidden!important}',
    'html.tv.tv-video .nav{display:none!important}',
    'html.tv.tv-video .ver .marco{position:fixed!important;inset:0;width:100vw!important;height:100vh!important;aspect-ratio:auto!important;border-radius:0!important;margin:0!important;z-index:9999;box-shadow:none!important}',
    'html.tv .ver .marco iframe{pointer-events:none}',
    'html.tv .tvhint{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:10001;background:rgba(0,0,0,.78);color:#fff;border-radius:999px;padding:10px 20px;font:600 16px/1.2 system-ui,sans-serif;pointer-events:none;transition:opacity .4s;white-space:nowrap}',
    'html.tv .tvhint.off{opacity:0}'
  ].join('\n');
  (document.head || root).appendChild(st);

  var SEL = '.nav .logo, .nav .sec a, #app a[href], #app button.v, #app .heroe .lam.on .txt';
  function visible(el) {
    if (el.disabled || el.closest('[hidden]')) return false;
    var r = el.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) return false;
    var cs = getComputedStyle(el);
    return cs.visibility !== 'hidden' && cs.display !== 'none' && cs.opacity !== '0';
  }
  function items() { return [].slice.call(document.querySelectorAll(SEL)).filter(visible); }
  function first() { var l = items(); return l.filter(function (el) { return el.matches('.v, .marca, .txt'); })[0] || l.filter(function (el) { return !el.closest('.nav'); })[0] || l[0] || null; }

  var cur = null;
  function mark(el) {
    if (cur && cur !== el) cur.classList.remove('tv-foco');
    cur = el;
    if (!el) return;
    if (!el.matches('a[href],button')) el.setAttribute('tabindex', '0');
    el.classList.add('tv-foco');
    try { el.focus({ preventScroll: true }); } catch (e) { try { el.focus(); } catch (x) {} }
    var sc = document.scrollingElement || root;
    if (el.closest('.nav')) { sc.scrollTop = 0; window.scrollTo(0, 0); return; }
    // Filas que se desplazan de lado: se acomoda la fila, no la página
    var p = el.parentElement;
    while (p && p !== document.body) {
      var cs = getComputedStyle(p);
      if (/(auto|scroll)/.test(cs.overflowX) && p.scrollWidth > p.clientWidth + 2) {
        var pr = p.getBoundingClientRect(), r0 = el.getBoundingClientRect();
        if (r0.left < pr.left + 24) p.scrollLeft -= (pr.left + 24 - r0.left);
        else if (r0.right > pr.right - 24) p.scrollLeft += (r0.right - pr.right + 24);
        break;
      }
      p = p.parentElement;
    }
    var r = el.getBoundingClientRect(), H = window.innerHeight, top = 80;
    if (r.top < top || r.bottom > H - 30) {
      var d = r.top - Math.max(top, (H - r.height) / 2);
      sc.scrollTop = Math.max(0, sc.scrollTop + d);
      if (Math.abs(window.scrollY - sc.scrollTop) > 2) window.scrollTo(0, sc.scrollTop);
    }
    if (root.scrollLeft) root.scrollLeft = 0;
  }
  function center(r) { return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
  function move(dir) {
    var list = items();
    if (!list.length) return;
    if (!cur || !document.contains(cur) || list.indexOf(cur) < 0) { mark(first()); return; }
    var a = cur.getBoundingClientRect(), ca = center(a), best = null, bestScore = Infinity;
    // De lado, primero dentro de la misma fila (aunque el vecino esté fuera de la pantalla)
    var fila = cur.closest('.cinta, .nav .sec');
    list.forEach(function (el) {
      if (el === cur || cur.contains(el) || el.contains(cur)) return;
      var lado = dir === 'ArrowRight' || dir === 'ArrowLeft';
      if (lado && fila && el.closest('.cinta, .nav .sec') !== fila) return;
      var b = el.getBoundingClientRect(), cb = center(b), dx = cb.x - ca.x, dy = cb.y - ca.y, main, side;
      if (dir === 'ArrowRight') { if (b.left < a.right - 4 && dx <= 4) return; main = dx; side = Math.abs(dy); }
      else if (dir === 'ArrowLeft') { if (b.right > a.left + 4 && dx >= -4) return; main = -dx; side = Math.abs(dy); }
      else if (dir === 'ArrowDown') { if (b.top < a.bottom - 4 && dy <= 4) return; main = dy; side = Math.abs(dx); }
      else { if (b.bottom > a.top + 4 && dy >= -4) return; main = -dy; side = Math.abs(dx); }
      if (main <= 0) return;
      var score = main + side * 2.2;
      if (score < bestScore) { bestScore = score; best = el; }
    });
    if (best) mark(best);
    else if (dir === 'ArrowDown' || dir === 'ArrowUp') {
      var sc = document.scrollingElement || root, paso = Math.round(window.innerHeight * 0.6) * (dir === 'ArrowDown' ? 1 : -1);
      sc.scrollTop = Math.max(0, sc.scrollTop + paso); window.scrollTo(0, sc.scrollTop);
    }
  }

  var hintT = 0;
  function hint(txt) {
    var h = document.querySelector('.tvhint');
    if (!h) { h = document.createElement('div'); h.className = 'tvhint'; }
    (document.fullscreenElement || document.body).appendChild(h);
    h.textContent = txt; h.classList.remove('off'); clearTimeout(hintT); hintT = setTimeout(function () { h.classList.add('off'); }, 3500);
  }

  // ---- Video a pantalla completa ----
  var vid = null; // { f: iframe, marco, t: segundo actual, estado: 1 reproduce / 2 pausa, full }
  function manda(fn, args) { try { vid.f.contentWindow.postMessage(JSON.stringify({ event: 'command', func: fn, args: args || [] }), '*'); } catch (e) {} }
  window.addEventListener('message', function (e) {
    if (!vid || e.source !== vid.f.contentWindow) return;
    var d; try { d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch (x) { return; }
    if (!d || !d.info) return;
    if (typeof d.info.currentTime === 'number') vid.t = d.info.currentTime;
    if (typeof d.info.playerState === 'number') vid.estado = d.info.playerState;
  });
  function salir() {
    // Sale del video y vuelve a la pantalla anterior (una sola vez)
    if (!vid || vid.saliendo) return;
    vid.saliendo = true;
    try { if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen(); } catch (e) {}
    if (/^#v=/.test(location.hash)) history.back();
  }
  document.addEventListener('fullscreenchange', function () {
    if (vid && vid.full && !document.fullscreenElement) salir(); // Atrás del control dentro de la pantalla completa
    if (vid && document.fullscreenElement) vid.full = true;
  });
  window.CECTV = {
    on: true,
    salir: salir,
    // catalogo.js lo llama al armar el reproductor
    ver: function (marco, f) {
      vid = { f: f, marco: marco, t: 0, estado: 1, full: false, saliendo: false };
      root.classList.add('tv-video');
      f.setAttribute('tabindex', '-1');
      f.addEventListener('load', function () {
        // Pide al reproductor de YouTube que avise el segundo y el estado (para pausar y adelantar con el control)
        var n = 0, t = setInterval(function () {
          if (!vid || vid.f !== f || ++n > 20) { clearInterval(t); return; }
          try { f.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }), '*'); } catch (e) {}
        }, 500);
      });
      // Pantalla completa de verdad (la app la entrega directo a la pantalla); si el TV no la concede, queda el video fijo a toda la página
      if (/CECTVFS/.test(navigator.userAgent)) {
        try { var rq = marco.requestFullscreen || marco.webkitRequestFullscreen; var r = rq && rq.call(marco); if (r && r.catch) r.catch(function () {}); } catch (e) {}
      }
      mark(null);
      hint('OK: pausa · ← → : 10 segundos · Atrás: salir');
    }
  };
  function enVideo() { return !!(vid && document.contains(vid.marco) && root.classList.contains('tv-video')); }

  // ---- Volver al mismo lugar con Atrás ----
  var donde = {}; // dirección → { y, h: huella del elemento marcado }
  function huella(el) {
    if (!el) return null;
    if (el.dataset && el.dataset.id) { var a = [].slice.call(document.querySelectorAll('#app [data-id="' + el.dataset.id + '"]')); return { k: 'id', v: el.dataset.id, i: Math.max(0, a.indexOf(el)) }; }
    if (el.matches('a[href]')) { var v = el.getAttribute('href'), b = [].slice.call(document.querySelectorAll('a[href]')).filter(function (x) { return x.getAttribute('href') === v; }); return { k: 'href', v: v, i: Math.max(0, b.indexOf(el)) }; }
    return null;
  }
  function busca(h) {
    if (!h) return null;
    var l = h.k === 'id' ? [].slice.call(document.querySelectorAll('#app [data-id="' + h.v + '"]')) : [].slice.call(document.querySelectorAll('a[href]')).filter(function (x) { return x.getAttribute('href') === h.v; });
    return l[h.i] || l[0] || null;
  }
  function guarda() { if (!enVideo()) donde[location.href] = { y: window.scrollY, h: huella(cur) }; }
  document.addEventListener('click', function () { guarda(); }, true);
  var antes = location.href;
  function cambioVista() {
    if (location.href === antes) return;
    antes = location.href;
    if (!/^#v=/.test(location.hash)) { root.classList.remove('tv-video'); vid = null; }
    var d = donde[location.href];
    setTimeout(function () {
      if (enVideo()) return;
      var sc = document.scrollingElement || root;
      if (d) { sc.scrollTop = d.y; window.scrollTo(0, d.y); }
      var el = d && busca(d.h);
      mark(el && visible(el) ? el : first());
    }, 60);
  }
  window.addEventListener('popstate', cambioVista);
  window.addEventListener('hashchange', cambioVista);

  // El video nunca se queda con el foco (si lo toma, el control remoto deja de llegar a la página)
  setInterval(function () {
    if (enVideo() && document.activeElement && document.activeElement.tagName === 'IFRAME') { try { document.activeElement.blur(); window.focus(); } catch (e) {} }
    if (location.href !== antes) cambioVista();
  }, 300);

  document.addEventListener('keydown', function (e) {
    var k = e.key;
    if (enVideo()) {
      if (k === 'Enter' || k === ' ' || k === 'MediaPlayPause') {
        e.preventDefault();
        if (vid.estado === 1 || vid.estado === 3) { manda('pauseVideo'); vid.estado = 2; hint('⏸ Pausa'); } else { manda('playVideo'); vid.estado = 1; hint('▶'); }
        return;
      }
      if (k === 'MediaPlay') { e.preventDefault(); manda('playVideo'); vid.estado = 1; return; }
      if (k === 'MediaPause') { e.preventDefault(); manda('pauseVideo'); vid.estado = 2; return; }
      if (k === 'ArrowRight' || k === 'ArrowLeft' || k === 'MediaFastForward' || k === 'MediaRewind') {
        e.preventDefault();
        var d = (k === 'ArrowRight' || k === 'MediaFastForward') ? 10 : -10;
        vid.t = Math.max(0, (vid.t || 0) + d); manda('seekTo', [vid.t, true]); hint(d > 0 ? '+10 s ⏩' : '⏪ −10 s');
        return;
      }
      if (k === 'Escape' || k === 'Backspace' || k === 'BrowserBack' || k === 'GoBack') { e.preventDefault(); salir(); return; }
      if (k === 'ArrowUp' || k === 'ArrowDown') { e.preventDefault(); hint('OK: pausa · ← → : 10 segundos · Atrás: salir'); }
      return;
    }
    if (k === 'ArrowUp' || k === 'ArrowDown' || k === 'ArrowLeft' || k === 'ArrowRight') { e.preventDefault(); move(k); return; }
    if ((k === 'Enter' || k === ' ') && cur && document.contains(cur) && !/^(A|BUTTON)$/.test(cur.tagName)) { e.preventDefault(); cur.click(); }
  }, true);

  // Cuando la pantalla cambia, el foco vuelve a algo visible
  function fix() { if (enVideo()) return; if (!cur || !document.contains(cur) || !visible(cur) || items().indexOf(cur) < 0) mark(first()); }
  new MutationObserver(function () { clearTimeout(fix.t); fix.t = setTimeout(fix, 150); }).observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  window.addEventListener('load', function () { setTimeout(fix, 300); });
})();
