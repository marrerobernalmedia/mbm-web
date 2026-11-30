// Cuba en Casa — catálogo de toda la red, clasificado por canal y por sus listas de YouTube.
(function () {
  var raiz = document.getElementById('catalogo');
  if (!raiz) return;
  var cuerpo = raiz.querySelector('.cat-cuerpo'), tabs = raiz.querySelector('.cat-tabs'), buscar = raiz.querySelector('.cat-buscar');
  var CATS = [['todo', 'Todo'], ['humor', 'Humor'], ['deportes', 'Deportes'], ['musica', 'Música'], ['chamaquitos', 'Chamaquitos'], ['trailers', 'Tráileres']];
  var canales = [], cat = 'todo', LISTAS = 6, CINTA = 18;

  function el(t, c, txt) { var e = document.createElement(t); if (c) e.className = c; if (txt != null) e.textContent = txt; return e; }
  function dur(s) { if (!s) return ''; var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ':' + (m < 10 ? '0' : '') : '') + m + ':' + (x < 10 ? '0' : '') + x; }
  function norm(s) { return (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }

  function tarjeta(c, id, conCanal) {
    var v = c.videos[id]; if (!v) return null;
    var b = el('button', 'cat-v'); b.type = 'button';
    var m = el('div', 'mini'), i = el('img');
    i.loading = 'lazy'; i.decoding = 'async'; i.alt = ''; i.src = 'https://i.ytimg.com/vi/' + id + '/mqdefault.jpg';
    m.appendChild(i); if (v.s) m.appendChild(el('span', 'dur', dur(v.s)));
    b.appendChild(m); b.appendChild(el('div', 'tit', v.t));
    if (conCanal) b.appendChild(el('div', 'meta', c.title));
    b.addEventListener('click', function () { abrir(c, id); });
    return b;
  }

  function fila(c, titulo, ids) {
    var f = el('div', 'cat-fila'), h = el('h4'), cinta = el('div', 'cat-cinta');
    h.appendChild(el('span', null, titulo + ' (' + ids.length + ')'));
    function pinta(n) { cinta.textContent = ''; ids.slice(0, n).forEach(function (id) { var t = tarjeta(c, id); if (t) cinta.appendChild(t); }); }
    if (ids.length > CINTA) {
      var b = el('button', null, 'Ver los ' + ids.length); b.type = 'button';
      b.addEventListener('click', function () {
        var abierta = cinta.classList.toggle('rejilla');
        pinta(abierta ? ids.length : CINTA); b.textContent = abierta ? 'Ver menos' : 'Ver los ' + ids.length;
      });
      h.appendChild(b);
    }
    pinta(CINTA); f.appendChild(h); f.appendChild(cinta); return f;
  }

  function canal(c) {
    var s = el('section', 'cat-canal'), hd = el('header'), d = el('div');
    d.appendChild(el('small', null, c.sub)); d.appendChild(el('h3', null, c.title)); hd.appendChild(d);
    var a = el('a', null, 'Suscríbete'); a.href = 'https://www.youtube.com/channel/' + c.id + '?sub_confirmation=1'; a.target = '_blank'; a.rel = 'noopener'; hd.appendChild(a);
    s.appendChild(hd);
    var filas = [], enLista = {}, vistos = {};
    function vistas(id) { return (c.videos[id] && c.videos[id].n) || 0; }
    function porVistas(ids) { return ids.slice().sort(function (x, y) { return vistas(y) - vistas(x); }); }
    function esLargo(id) { var x = c.videos[id].s; return !x || x > 180; }
    var todos = porVistas(Object.keys(c.videos)), largos = todos.filter(esLargo);
    if (largos.length > 30) filas.push(['Lo más visto', largos.slice(0, 30)]);
    // Las listas van de la más vista a la menos vista, y dentro de cada una, primero lo que más ha visto la gente.
    c.lists.map(function (l) {
      var ids = porVistas(l.v.filter(function (id) { return c.videos[id]; }));
      ids.forEach(function (id) { enLista[id] = 1; });
      // n = vistas promedio por video: así suben los cómicos más vistos y no las listas que lo mezclan todo.
      return { t: l.t, v: ids, n: ids.length ? ids.reduce(function (a, id) { return a + vistas(id); }, 0) / ids.length : 0 };
    }).sort(function (a, b) { return b.n - a.n; }).forEach(function (l) {
      var clave = l.t + '|' + l.v.length; // el show y el podcast del mismo cómico salen una sola vez
      if (l.v.length && !vistos[clave]) { vistos[clave] = 1; filas.push([l.t, l.v]); }
    });
    var sueltos = largos.filter(function (id) { return !enLista[id]; });
    if (sueltos.length && c.lists.length) filas.push(['Más videos', sueltos]);
    var cortos = todos.filter(function (id) { return !esLargo(id) && !enLista[id]; });
    if (cortos.length) filas.push(['Cortos', cortos]);
    var puestas = 0;
    function pon(n) { for (; puestas < Math.min(n, filas.length); puestas++) s.insertBefore(fila(c, filas[puestas][0], filas[puestas][1]), mas); if (puestas >= filas.length) mas.remove(); }
    var mas = el('button', 'cat-mas', 'Ver todas las listas de ' + c.title + ' (' + filas.length + ')'); mas.type = 'button';
    mas.addEventListener('click', function () { pon(filas.length); });
    s.appendChild(mas); pon(LISTAS); return s;
  }

  function pinta() {
    var q = norm(buscar.value.trim());
    cuerpo.textContent = '';
    var cs = canales.filter(function (c) { return cat === 'todo' ? c.cat !== 'trailers' : c.cat === cat; });
    if (q) {
      var g = el('div', 'cat-rejilla'), n = 0, pal = q.split(/\s+/);
      var hallados = [];
      canales.forEach(function (c) {
        Object.keys(c.videos).forEach(function (id) {
          var t = norm(c.videos[id].t);
          if (pal.every(function (p) { return t.indexOf(p) >= 0; })) hallados.push([c, id, c.videos[id].n || 0]);
        });
      });
      hallados.sort(function (a, b) { return b[2] - a[2]; }).slice(0, 150).forEach(function (h) { g.appendChild(tarjeta(h[0], h[1], true)); n++; });
      cuerpo.appendChild(n ? g : el('p', 'cat-vacio', 'No encontramos videos con «' + buscar.value.trim() + '». Prueba con el nombre de un cómico, un pelotero o un tema.'));
      return;
    }
    if (!cs.length) { cuerpo.appendChild(el('p', 'cat-vacio', 'Estamos cargando esta sección. Vuelve en unos minutos.')); return; }
    cs.forEach(function (c) { cuerpo.appendChild(canal(c)); });
  }

  var modal;
  function cerrar() { if (modal) { modal.remove(); modal = null; document.removeEventListener('keydown', tecla); } }
  function tecla(e) { if (e.key === 'Escape') cerrar(); }
  function abrir(c, id) {
    cerrar();
    modal = el('div', 'cat-modal'); modal.setAttribute('role', 'dialog'); modal.setAttribute('aria-modal', 'true');
    var caja = el('div', 'caja'), marco = el('div', 'marco'), f = el('iframe');
    f.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0&playsinline=1';
    f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true; f.title = c.videos[id].t;
    marco.appendChild(f); caja.appendChild(marco);
    var pie = el('div', 'pie'); pie.appendChild(el('b', null, c.videos[id].t));
    var s = el('a', 'yt', 'Suscríbete a ' + c.title); s.href = 'https://www.youtube.com/channel/' + c.id + '?sub_confirmation=1'; s.target = '_blank'; s.rel = 'noopener';
    var y = el('a', 'ver', 'Ver en YouTube'); y.href = 'https://youtu.be/' + id; y.target = '_blank'; y.rel = 'noopener';
    var x = el('button', null, 'Cerrar'); x.type = 'button'; x.addEventListener('click', cerrar);
    pie.appendChild(s); pie.appendChild(y); pie.appendChild(x); caja.appendChild(pie); modal.appendChild(caja);
    modal.addEventListener('click', function (e) { if (e.target === modal) cerrar(); });
    document.addEventListener('keydown', tecla); document.body.appendChild(modal); x.focus();
  }

  CATS.forEach(function (c) {
    var b = el('button', null, c[1]); b.type = 'button'; b.setAttribute('aria-pressed', c[0] === cat ? 'true' : 'false');
    b.addEventListener('click', function () {
      cat = c[0]; buscar.value = '';
      [].forEach.call(tabs.children, function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); });
      pinta();
    });
    tabs.appendChild(b);
  });
  var espera; buscar.addEventListener('input', function () { clearTimeout(espera); espera = setTimeout(pinta, 200); });

  fetch('api/catalog.php').then(function (r) { return r.json(); }).then(function (j) {
    canales = j.channels || []; pinta();
    fetch('api/sync.php').catch(function () {}); // refresca en segundo plano el canal más viejo, si toca
  }).catch(function () { cuerpo.textContent = ''; cuerpo.appendChild(el('p', 'cat-vacio', 'No pudimos cargar los videos ahora mismo. Recarga la página en un momento.')); });
})();
