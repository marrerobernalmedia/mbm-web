// Cuba en Casa — portal estilo plataforma de streaming sobre el catálogo de la red.
(function () {
  var app = document.getElementById('app'), nav = document.getElementById('sec'), buscar = document.getElementById('buscar');
  var CATS = [['', 'Inicio'], ['humor', 'Humor'], ['deportes', 'Deportes'], ['musica', 'Música'], ['chamaquitos', 'Infantiles'], ['trailers', 'Tráilers']];
  var TV = document.documentElement.classList.contains('tv') || /CECTV/.test(navigator.userAgent);
  // Las entradas gratis a las grabaciones (las mismas de El Home) no van en el menú: tienen su boleto dorado arriba, junto a las redes. En el televisor no van.
  var COLOR = { cubaencasa: ['#1F4E9C', '#8E1F2F'], larisa: ['#8E1F2F', '#2A1D15'], elhome: ['#2A1D15', '#0E0A08'], lacosa: ['#8FD19E', '#2E7D4F'], welcome: ['#5B3A8E', '#1B1230'], cuero: ['#8A4B22', '#141110'], recta: ['#1F4E9C', '#0E1E3D'], chamaquitos: ['#E8AE3C', '#C2541D'], mbm: ['#444', '#111'] };
  var canales = [], porK = {}, porLista = {}, porVideo = {}, porProx = {}, vistos = {}, reloj, arrastro = false;
  // Direcciones propias (indexables) de cada vista: /humor/, /humorista/<nombre>/, /show/<nombre>/, /canal/<nombre>/.
  // tools/build_cubaencasa_seo.js genera la página de cada una con las mismas reglas; si cambian aquí, cambian allá.
  var CATP = { humor: 'humor', deportes: 'deportes', musica: 'musica', chamaquitos: 'infantiles', entradas: 'entradas', trailers: 'trailers' }, PCAT = { humor: 'humor', deportes: 'deportes', musica: 'musica', infantiles: 'chamaquitos', entradas: 'entradas', trailers: 'trailers' };
  var pags = {}, listo = false, vista = null, TIT = document.title;
  function pagina(l, p) { if (p && (!pags[p] || pags[p].id === l.id)) { pags[p] = l; l.p = p; } }
  function dir(r) {
    if (!r) return '/';
    var m = r.match(/^(c|l|cat|h)=(.+)$/);
    if (m && m[1] === 'cat' && CATP[m[2]]) return '/' + CATP[m[2]] + '/';
    if (m && m[1] === 'h') return '/humorista/' + m[2] + '/';
    if (m && m[1] === 'c' && porK[m[2]] && porK[m[2]].cat !== 'trailers') return '/canal/' + slug(porK[m[2]].title) + '/';
    if (m && m[1] === 'l' && porLista[m[2]] && porLista[m[2]].p) return '/show/' + porLista[m[2]].p + '/';
    return '#' + r;
  }
  // La vista que pide la dirección actual: primero el # (video, búsqueda y enlaces viejos), después la ruta.
  function actual() {
    var h = decodeURIComponent(location.hash.slice(1));
    if (/^(c|l|cat|q|v|h)=/.test(h)) return h;
    var s = location.pathname.replace(/^\/+|\/+$/g, '').split('/');
    if (s.length === 1 && PCAT[s[0]]) return 'cat=' + PCAT[s[0]];
    if (s.length === 2 && s[0] === 'humorista') return 'h=' + s[1];
    if (s.length === 2 && s[0] === 'canal') { var c = canales.filter(function (c) { return slug(c.title) === s[1]; })[0]; return c ? 'c=' + c.k : ''; }
    if (s.length === 2 && s[0] === 'show') return pags[s[1]] ? 'l=' + pags[s[1]].id : listo ? '' : 'espera';
    return '';
  }

  // Avisos de video nuevo: solo dentro de la app de teléfono (OneSignal nativo, plugin MbmAvisos). El ID no es secreto.
  var OSID = 'e8d128a3-bb05-4595-9c6e-f6cbce8c2985';
  function avisos() {
    if (document.documentElement.classList.contains('tv') || /CECTV/.test(navigator.userAgent)) return; // en el televisor no va
    var C = window.Capacitor, Av = C && C.Plugins && C.Plugins.MbmAvisos;
    if (Av && (!Av.iniciar || !/CubaEnCasaApp/.test(navigator.userAgent))) Av = null;
    // Tabletas Fire de Amazon (modelo KF… en la marca del navegador): no traen los servicios de Google y los avisos de OneSignal no se registran,
    // así que ahí no se ofrece «Activar avisos» (queda YouTube, Facebook, Instagram y WhatsApp). (1-dic-2026, app de Amazon)
    if (Av && /\bKF[A-Z]{2,}[A-Z0-9]*\b|\bSilk\//.test(navigator.userAgent)) Av = null;
    var ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua);
    var I = {
      camp: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 3a6 6 0 0 0-6 6v3.6L4.3 16a1 1 0 0 0 .9 1.5h13.6a1 1 0 0 0 .9-1.5L18 12.6V9a6 6 0 0 0-6-6z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M9.8 20a2.3 2.3 0 0 0 4.4 0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
      yt: '<svg viewBox="0 0 24 24" fill="#fff"><path d="M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .6 12 31 31 0 0 0 1 16.8a3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1c.4-1.6.4-4.8.4-4.8s0-3.2-.4-4.8zM9.7 15.1V8.9L15.5 12z"/></svg>',
      fb: '<svg viewBox="0 0 24 24"><path fill="#fff" d="M13.6 21v-7.3h2.5l.4-3h-2.9V8.9c0-.9.3-1.5 1.5-1.5h1.5V4.7c-.3 0-1.2-.1-2.2-.1-2.2 0-3.7 1.3-3.7 3.8v2.3H8.2v3h2.5V21z"/></svg>',
      ig: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r="1" fill="#fff" stroke="none"/></svg>',
      wa: '<svg viewBox="0 0 24 24" fill="#fff"><path d="M12 2a10 10 0 0 0-8.600 15.100L2 22l5-1.300A10 10 0 1 0 12 2zm5.300 14.100c-.2.6-1.300 1.200-1.800 1.200-.5.1-1 .2-3.300-.7-2.800-1.100-4.500-3.900-4.700-4.100-.1-.2-1.100-1.500-1.100-2.900s.7-2.100 1-2.400c.3-.3.6-.3.8-.3h.6c.2 0 .4 0 .6.5l.9 2.100c.1.2.1.4 0 .6l-.3.5-.4.5c-.1.1-.3.3-.1.6.2.3.8 1.300 1.700 2.100 1.100 1 2.100 1.300 2.400 1.500.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.7-.1l2 1c.3.1.5.2.5.3.1.1.1.6-.1 1.200z"/></svg>',
      app: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="6" y="2" width="12" height="20" rx="3"/><path d="M12 7v7M9 11l3 3 3-3"/></svg>'
    };
    var YT = 'https://www.youtube.com/@CubaenCasaOficial?sub_confirmation=1', FB = 'https://www.facebook.com/cubaencasaoficial', IG = 'https://www.instagram.com/cubaencasaoficial';
    function enl(cls, href, html, nom) { var a = el('a', cls); a.href = href; a.target = '_blank'; a.rel = 'noopener'; a.innerHTML = html; if (nom) { a.setAttribute('aria-label', nom); a.title = nom; } return a; }
    function opt(href, fondo, ico, t, sub) {
      var o = href ? enl('opt', href, '') : el('button', 'opt'); if (!href) o.type = 'button';
      var ic = el('span', 'ic'); ic.style.background = fondo; ic.innerHTML = ico; o.appendChild(ic);
      var d = el('span', 'tx'); d.appendChild(el('b', null, t)); d.appendChild(el('span', null, sub)); o.appendChild(d); return o;
    }
    // Arriba: la campana y, al lado, los tres canales para seguirnos.
    var b = el('button', 'camp'); b.type = 'button'; b.innerHTML = I.camp; b.setAttribute('aria-label', 'Avisos y redes'); b.title = 'Avisos y redes';
    var red = el('span', 'sig');
    red.appendChild(enl('yt', YT, I.yt, 'Suscríbete en YouTube')); red.appendChild(enl('fb', FB, I.fb, 'Síguenos en Facebook')); red.appendChild(enl('ig', IG, I.ig, 'Síguenos en Instagram'));
    nav.parentNode.insertBefore(b, nav); nav.parentNode.insertBefore(red, nav);
    // El boleto dorado de las entradas gratis a las grabaciones (texto de verdad, para que se traduzca con el sitio).
    var tq = el('a', 'tique'); tq.href = dir('cat=entradas'); tq.setAttribute('aria-label', 'Entradas gratis a las grabaciones'); tq.appendChild(el('span', null, 'Entradas'));
    nav.parentNode.insertBefore(tq, nav);
    // La hoja que abre la campana (como la de Recta Al Pecho).
    var raiz = el('div', 'hojar'); raiz.hidden = true;
    var velo = el('div', 'velo'), hoja = el('div', 'hoja'); hoja.setAttribute('role', 'dialog'); hoja.setAttribute('aria-label', 'Avisos');
    hoja.appendChild(el('h3', null, 'Que no se te escape nada')); hoja.appendChild(el('p', null, 'Humor, pelota, música e infantiles: cada semana hay algo nuevo. Elige cómo quieres enterarte.'));
    var push = null, lbl = null;
    if (Av) { push = opt(null, 'var(--ambar)', I.camp, 'Activar avisos', 'Te avisamos en este teléfono cada vez que sale un video nuevo'); push.querySelector('.ic').style.color = '#120C09'; lbl = push.querySelector('b'); hoja.appendChild(push); }
    hoja.appendChild(opt(YT, '#E8272B', I.yt, 'Suscríbete y toca la campanita', 'YouTube te avisa en el momento del estreno'));
    hoja.appendChild(opt(FB, '#1b6fe0', I.fb, 'Síguenos en Facebook', 'Los estrenos y los mejores momentos'));
    hoja.appendChild(opt(IG, 'linear-gradient(45deg,#f09433,#dc2743 50%,#bc1888)', I.ig, 'Síguenos en Instagram', 'Lo nuevo de lo cubano, cada día'));
    hoja.appendChild(opt('https://chat.whatsapp.com/BibOkpcOvAg19Mc25grPvi', '#25d366', I.wa, 'Únete al grupo de WhatsApp', 'Mantente al día con los últimos anuncios de Marrero Bernal Media'));
    // La app propia de Cuba en Casa: en Google Play y, desde el 1-dic-2026, también en el App Store.
    var PLAY = 'https://play.google.com/store/apps/details?id=com.marrerobernalmedia.cubaencasa';
    var APPLE = 'https://apps.apple.com/us/app/cuba-en-casa/id6840876891';
    var enLaApp = /CubaEnCasaApp/.test(ua), android = /Android/.test(ua);
    if (!enLaApp) {
      var pie = document.querySelector('.pie'), ref = pie ? pie.children[2] || null : null;
      var pon = function (url, t, sub, corto) {
        var o = opt(url, 'var(--ambar)', I.app, t, sub); o.querySelector('.ic').style.color = '#120C09'; hoja.appendChild(o);
        if (pie) { var sp = el('span'); sp.appendChild(enl('', url, corto)); pie.insertBefore(sp, ref); }
      };
      if (!android) pon(APPLE, ios ? 'Descarga la app de Cuba en Casa' : 'App de Cuba en Casa para iPhone', 'Gratis en el App Store, para iPhone y iPad', 'App para iPhone en el App Store');
      if (!ios) pon(PLAY, android ? 'Descarga la app de Cuba en Casa' : 'App de Cuba en Casa para Android', 'Gratis en Google Play, para teléfonos y tabletas Android', 'App para Android en Google Play');
      // Amazon Fire TV (Live desde el 7-dic-2026): solo en computadora, donde se busca qué poner en el televisor.
      if (!ios && !android) pon('https://www.amazon.com/gp/mas/dl/android?p=com.marrerobernalmedia.cubaencasa', 'Cuba en Casa en tu Fire TV', 'Gratis en Amazon Appstore: busca «Cuba» en la tienda de tu Fire TV', 'App para Fire TV en Amazon');
    }
    if (!enLaApp && android) {
      var fr = enl('franja', PLAY, '<b>Cuba en Casa ya tiene app</b><span>Descárgala gratis en Google Play</span>');
      nav.parentNode.parentNode.insertBefore(fr, nav.parentNode);
    }
    // Las apps de El Home y de Recta ya no se ofrecen aquí (Eliam, 30-nov-2026): la idea es que todos se queden en Cuba en Casa.
    var op = opt(null, '#3a2a20', '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"><path d="M4 5h16v11H9l-5 4z"/></svg>', '¿Cómo mejoramos Cuba en Casa?', 'Danos tu opinión: una idea, algo que falla o lo que quieres ver');
    op.addEventListener('click', function () { abre(false); opiniones(); }); hoja.appendChild(op);
    var pie2 = document.querySelector('.pie');
    if (pie2) { var so = el('span'), bo = el('button', 'enlace', '¿Cómo mejoramos Cuba en Casa?'); bo.type = 'button'; bo.addEventListener('click', opiniones); so.appendChild(bo); pie2.insertBefore(so, pie2.children[2] || null); }
    var listo = el('button', 'cerrar', 'Listo'); listo.type = 'button'; hoja.appendChild(listo);
    raiz.appendChild(velo); raiz.appendChild(hoja); document.body.appendChild(raiz);
    function abre(si) { raiz.hidden = !si; document.documentElement.classList.toggle('hoja-abierta', si); }
    b.addEventListener('click', function () { abre(true); });
    velo.addEventListener('click', function () { abre(false); }); listo.addEventListener('click', function () { abre(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !raiz.hidden) abre(false); });
    if (!Av) return;
    function pinta(r) { var si = !!(r && r.suscrito); b.classList.toggle('si', si); lbl.textContent = si ? 'Avisos activados ✓' : 'Activar avisos'; push.disabled = si; }
    function lee() { return Av.estado().then(pinta).catch(function () {}); }
    // OneSignal solo arranca cuando la persona toca «Activar avisos» (después arranca solo en cada apertura): sin ese toque no se registra nada.
    push.addEventListener('click', function () { Av.iniciar({ appId: OSID }).then(function () { return Av.pedir(); }).then(lee, lee); });
    pinta(); lee();
    document.addEventListener('visibilitychange', function () { if (!document.hidden) lee(); });
    // Al abrir la app: si los avisos no están activados, se ofrece activarlos. Si la cierra, vuelve a ofrecerse a los 3 días.
    setTimeout(function () {
      Av.estado().then(function (r) {
        if (r && r.suscrito) return;
        var no = 0; try { no = +localStorage.getItem('cec_aviso_no') || 0; } catch (e) {}
        if (Date.now() - no < 3 * 864e5 || !raiz.hidden || document.querySelector('.invita')) return;
        var d = el('div', 'invita'), ok = el('button', 'ok', 'Activar'), x = el('button', 'x', '×');
        ok.type = x.type = 'button'; x.setAttribute('aria-label', 'Cerrar');
        d.appendChild(el('span', null, '🔔 Activa los avisos: te avisamos de cada estreno.')); d.appendChild(ok); d.appendChild(x); document.body.appendChild(d);
        ok.addEventListener('click', function () { d.remove(); push.click(); });
        x.addEventListener('click', function () { try { localStorage.setItem('cec_aviso_no', String(Date.now())); } catch (e) {} d.remove(); });
      }).catch(function () {});
    }, 5000);
  }

  // Opiniones: «¿Cómo mejoramos Cuba en Casa?» (lo mismo que en El Home y Recta). Se guardan en el servidor, fuera del sitio.
  var opRaiz = null;
  function opiniones() {
    if (!opRaiz) {
      opRaiz = el('div', 'hojar'); var velo = el('div', 'velo'), h = el('div', 'hoja op'); h.setAttribute('role', 'dialog'); h.setAttribute('aria-label', 'Danos tu opinión');
      h.innerHTML = '<h3>¿Cómo mejoramos Cuba en Casa?</h3><p>Lo lee el equipo. El sitio y la app mejoran cada semana con lo que nos dicen.</p>' +
        '<form><div class="tipos">' + [['Idea', '💡 Una idea'], ['Algo no funciona', '🔧 Algo no funciona'], ['Quiero ver', '🎬 Quiero ver…'], ['Me gusta', '❤️ Me gusta']].map(function (t, i) { return '<button type="button" data-t="' + t[0] + '" aria-pressed="' + (i ? 'false' : 'true') + '">' + t[1] + '</button>'; }).join('') + '</div>' +
        '<div class="rot">¿Qué nota le das?</div><div class="estrellas">' + [1, 2, 3, 4, 5].map(function (n) { return '<button type="button" data-n="' + n + '" aria-label="' + n + (n === 1 ? ' estrella' : ' estrellas') + '">★</button>'; }).join('') + '</div>' +
        '<label>Cuéntanos<textarea name="texto" maxlength="2000" placeholder="Qué te gustaría encontrar, qué cambiarías, qué humorista o pelotero quieres ver…"></textarea></label>' +
        '<label>Tu nombre o WhatsApp (si quieres que te respondamos)<input type="text" name="contacto" maxlength="120"></label>' +
        '<div class="trampa" aria-hidden="true"><input type="text" name="web" tabindex="-1" autocomplete="off"></div>' +
        '<button class="enviar" type="submit">Enviar mi opinión</button><div class="msg" role="status"></div></form>';
      var c = el('button', 'cerrar', 'Cerrar'); c.type = 'button'; h.appendChild(c);
      opRaiz.appendChild(velo); opRaiz.appendChild(h); document.body.appendChild(opRaiz);
      var tipo = 'Idea', nota = 0, fm = h.querySelector('form'), msg = h.querySelector('.msg'), env = h.querySelector('.enviar');
      function cierra() { opRaiz.hidden = true; document.documentElement.classList.remove('hoja-abierta'); }
      velo.addEventListener('click', cierra); c.addEventListener('click', cierra);
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !opRaiz.hidden) cierra(); });
      h.querySelector('.tipos').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; tipo = b.dataset.t; [].forEach.call(this.children, function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); }); });
      h.querySelector('.estrellas').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; nota = +b.dataset.n === nota ? 0 : +b.dataset.n; [].forEach.call(this.children, function (o) { o.classList.toggle('si', +o.dataset.n <= nota); }); });
      fm.addEventListener('submit', function (e) {
        e.preventDefault();
        var fd = new FormData(fm); if (!String(fd.get('texto')).trim() && !nota) { msg.textContent = 'Escribe algo o marca una nota.'; return; }
        fd.set('tipo', tipo); fd.set('nota', nota); fd.set('pantalla', (/CubaEnCasaApp/.test(navigator.userAgent) ? 'app' : 'web') + ' ' + (actual() || 'inicio').slice(0, 30));
        env.disabled = true; msg.textContent = '';
        fetch('/api/opiniones.php', { method: 'POST', body: fd }).then(function (r) { return r.json().then(function (j) { if (!j.ok) throw r.status; }); }).then(function () {
          fm.reset(); nota = 0; [].forEach.call(h.querySelectorAll('.estrellas button'), function (o) { o.classList.remove('si'); });
          msg.textContent = '¡Gracias! Ya lo recibimos.'; env.disabled = false; setTimeout(cierra, 1600);
        }).catch(function (st) { msg.textContent = st === 429 ? 'Acabas de mandar una. Espera un momento y prueba otra vez.' : 'No se pudo enviar. Prueba otra vez en un momento.'; env.disabled = false; });
      });
    }
    opRaiz.querySelector('.msg').textContent = ''; opRaiz.hidden = false; document.documentElement.classList.add('hoja-abierta');
  }

  function el(t, c, txt) { var e = document.createElement(t); if (c) e.className = c; if (txt != null) e.textContent = txt; return e; }
  function dur(s) { if (!s) return ''; var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ':' + (m < 10 ? '0' : '') : '') + m + ':' + (x < 10 ? '0' : '') + x; }
  function norm(s) { return (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function vistasTxt() { return ''; } // las vistas ordenan el catálogo, pero no se muestran
  function corto(t) { return t.split('|')[0].split('—')[0].trim(); }
  function total(l) { return l.xs.reduce(function (t, x) { return t + (x.v.n || 0); }, 0); }
  function juegos(l) { return l.xs.filter(enVivo).length * 2 >= l.xs.length ? 1 : 0; }
  // Un nombre escrito TODO EN MAYÚSCULAS pasa a Mayúscula Inicial; los demás se dejan como están.
  function titulo(t) {
    if (t !== t.toUpperCase()) return t;
    return t.toLowerCase().replace(/(^|\s)([a-záéíóúñü])/g, function (m, a, b) { return a + b.toUpperCase(); }).replace(/\s(De|Del|La|Las|El|Los|Y|En|Que)(?=\s)/g, function (m) { return m.toLowerCase(); });
  }
  function mini(id, alta) { return 'https://i.ytimg.com/vi/' + id + '/' + (alta ? 'maxresdefault' : 'mqdefault') + '.jpg'; }
  function sub(c) { return 'https://www.youtube.com/channel/' + c.id + '?sub_confirmation=1'; }
  // Tráilers de otros canales que sí se muestran (Eliam, 9-dic-2026): el de Si de Cuero va en su canal y en la sección Tráilers.
  var TRAILER_EXTRA = { 'qjE3k0aGVBE': 'Humor' };
  // Los Shorts NUNCA van en «Lo Más Visto» ni en ninguna fila de largos de ningún canal (Eliam, 18-dic-2026): fuera todo lo que diga #Shorts,
  // y en Si de Cuero solo pasan de 3 minutos los capítulos; de lo corto, solo el tráiler del canal y el videoclip.
  var CORTO_SI = { 'lwhgKeKBjvo': 1 }; // videoclip de Si de Cuero (2:27)
  // vt = video vertical 9x16 (lo marca api/sync.php en todos los canales): nunca es un largo.
  function largo(x) { if (x.v.vt || /#shorts?\b/i.test(x.v.t || '')) return false; return !!TRAILER_EXTRA[x.id] || !!CORTO_SI[x.id] || !x.v.s || x.v.s > (x.c.cat === 'chamaquitos' || x.c.cat === 'musica' ? 60 : 180); } // una canción de 2-3 minutos no es un corto

  function prepara() {
    canales.forEach(function (c) {
      porK[c.k] = c;
      // Un estreno programado que todavía no sale no se mezcla con el catálogo: va solo a la fila «Próximos Estrenos».
      c.prox = [];
      // Los tráilers en formato vertical (Shorts) no se muestran en ninguna parte (Eliam, 30-nov-2026).
      // Públicos en YouTube, pero no se muestran aquí (Eliam, 30-nov-2026): el spot de presentación del canal.
      ['QMOQSeB9fxw', 'PyKSABWuxoY'].forEach(function (id) { delete c.videos[id]; }); // + promo «Todo el humor cubano en una app» (Eliam, 6-dic-2026)
      if (c.cat === 'trailers') Object.keys(c.videos).forEach(function (id) { if (c.videos[id].vt) delete c.videos[id]; });
      Object.keys(c.videos).forEach(function (id) {
        var v = c.videos[id]; if (!v.p) return;
        var t = v.ps ? Date.parse(v.ps) : NaN;
        if (t <= Date.now()) return; // ya llegó su hora: se trata como un video más
        var x = { c: c, id: id, v: v, cuando: isNaN(t) ? null : t }; delete c.videos[id];
        if (c.cat !== 'trailers' && x.cuando && largo(x)) { /* se anuncia en cuanto el video está programado en YouTube (Eliam, 30-nov-2026: se sube unos 3 días antes); sin hora programada (una transmisión de reserva), nunca */ c.prox.push(x); porProx[id] = x; }
      });
      // Videos bloqueados que no salen en NINGUNA fila ni búsqueda de la app (Eliam, 12-dic-2026): «Chiquilín en Concierto», Sony lo bloquea en todo el mundo.
      ['8AKx48StLtY'].forEach(function (id) { delete c.videos[id]; });
      c.todos = Object.keys(c.videos).map(function (id) { return { c: c, id: id, v: c.videos[id] }; });
      c.todos.forEach(function (x) { if (!porVideo[x.id]) porVideo[x.id] = x; });
      c.largos = c.todos.filter(largo).filter(function (x) { return !enVivo(x); }).sort(function (a, b) { return (b.v.n || 0) - (a.v.n || 0); });
      c.largos.sort(function (a, b) { return (TRAILER_EXTRA[b.id] ? 1 : 0) - (TRAILER_EXTRA[a.id] ? 1 : 0); }); // el tráiler de Si de Cuero va primero que la canción (Eliam, 9-dic-2026)
      var visto = {};
      c.cols = c.lists.map(function (l) {
        // ningún video vertical en las colecciones (Eliam, 18-dic-2026)
        var xs = l.v.filter(function (id) { return c.videos[id] && !c.videos[id].vt; }).map(function (id) { return { c: c, id: id, v: c.videos[id] }; })
          .sort(function (a, b) { return (b.v.n || 0) - (a.v.n || 0); });
        return { c: c, id: l.id, t: l.t, i: l.i || '', comico: c.k === 'larisa' && !NO_COMICO.test(l.t) && TEMAS_RISA.indexOf(l.id) < 0, xs: xs, n: xs.length ? xs.reduce(function (a, x) { return a + (x.v.n || 0); }, 0) / xs.length : 0 };
      });
      // Al convertir un podcast en show, YouTube deja otra lista con el mismo título y videos: de esa pareja se queda siempre el podcast por tema (Eliam, 13-dic-2026).
      c.cols.forEach(function (l) { if (TEMAS_RISA.indexOf(l.id) >= 0) visto[l.t + '|' + l.xs.length] = 1; });
      c.cols = c.cols.filter(function (l) { var k = l.t + '|' + l.xs.length; if (!l.xs.length) return false; if (TEMAS_RISA.indexOf(l.id) >= 0) return true; if (visto[k]) return false; visto[k] = 1; return true; })
        .sort(function (a, b) { return b.n - a.n; });
      // En Recta solo van sus programas (las playlists de YouTube); las listas viejas «RECTA AL PECHO — …» salían todas como «Recta Al Pecho» y confundían (Eliam, 9-dic-2026).
      if (c.k === 'recta') c.cols = c.cols.filter(esShow);
      // Si de Cuero (Eliam, 18-dic-2026): una sola lista, la de la temporada con el capítulo 0 y el capítulo 1, del último estreno al primero.
      if (c.k === 'cuero') {
        var lc = c.cols.filter(function (l) { return l.id === CUERO_LISTA; })[0] || c.cols.filter(function (l) { return l.xs.length > 1; })[0];
        c.cols = lc ? [lc] : [];
        if (lc) lc.xs.sort(porFecha); // el último estreno primero (Eliam, 18-dic-2026)
      }
      c.cols.forEach(function (l) { porLista[l.id] = l; });
      // Los karaokes de Chamaquitos van solo en su fila «Karaoke», no entre los videoclips (Eliam, 2-dic-2026).
      if (c.cat === 'chamaquitos') {
        c.largos = c.largos.filter(function (x) { return !KARA.test(x.v.t); });
        c.cols.forEach(function (l) { if (!KARA.test(l.t)) l.xs = l.xs.filter(function (x) { return !KARA.test(x.v.t); }); });
      }
      // Los documentales van solo en su fila «Documentales de la Música Cubana», no entre las canciones (Eliam, 2-dic-2026).
      if (c.cat === 'musica') {
        var dz = {}; c.cols.forEach(function (l) { if (/documental/i.test(l.t)) l.xs.forEach(function (x) { dz[x.id] = 1; }); });
        c.largos = c.largos.filter(function (x) { return !dz[x.id] && !/documental/i.test(x.v.t); });
        c.cols.forEach(function (l) { if (!/documental/i.test(l.t)) l.xs = l.xs.filter(function (x) { return !dz[x.id] && !/documental/i.test(x.v.t); }); });
      }
      if (c.cat === 'deportes') c.cols.forEach(function (l) { if (esShow(l)) pagina(l, slug(titulo(corto(l.t)))); });
      if (c.k === 'larisa') c.cols.forEach(function (l) { if (/^\s*lo mejor del humor/i.test(l.t)) pagina(l, 'lo-mejor-del-humor-hecho-en-cuba'); });
      // «Lo Último en Comedia Cubana» va del más nuevo al más viejo, no por vistas (Eliam, 1-dic-2026).
      // Música y pelota: las listas van por orden de publicación, el más nuevo primero, no por vistas (Eliam, 9-dic-2026).
      if (c.cat === 'musica' || c.cat === 'deportes') c.cols.forEach(function (l) { l.xs.sort(porFecha); });
      if (c.k === 'larisa') c.cols.forEach(function (l) { if (ULTIMO.test(l.t)) l.xs.sort(function (a, b) { return a.v.d < b.v.d ? 1 : a.v.d > b.v.d ? -1 : 0; }); });
    });
    // Videos de otros canales que también van en Música Cubana en 4K (Eliam, 3-dic-2026).
    // «Chiquilín en Concierto» (8AKx48StLtY) SALE de la lista el 12-dic-2026: Sony lo bloquea en todo el mundo; vuelve cuando se resuelva.
    var mu = porK.cubaencasa;
    if (mu) [].forEach(function (id) {
      var x = porVideo[id]; if (x && x.c !== mu && mu.largos.indexOf(x) < 0) mu.largos.push(x);
    });
  }
  // Documentales de la Música Cubana (Eliam, 2-dic-2026): fila propia en Música y en el inicio. Toma la lista del canal
  // cuyo nombre dice «Documental» y, mientras no exista o no esté al día, los videos de Cuba en Casa que lo dicen en el título.
  var DOCU = /documental/i;
  function porFecha(a, b) { return a.v.d < b.v.d ? 1 : a.v.d > b.v.d ? -1 : 0; } // el más nuevo primero
  // Karaoke de Chamaquitos (Eliam, 2-dic-2026): sección nueva para los más pequeños, en Infantiles y en el inicio.
  var KARA = /karaoke/i;
  function karaokes() {
    var c = porK.chamaquitos; if (!c) return null;
    var l = c.cols.filter(function (l) { return KARA.test(l.t); })[0], v = {}, xs = [];
    (l ? l.xs : []).concat(c.todos.filter(function (x) { return KARA.test(x.v.t) && largo(x) && !enVivo(x); })).forEach(function (x) { if (!v[x.id]) { v[x.id] = 1; xs.push(x); } });
    if (!xs.length) return null;
    xs.sort(function (a, b) { return a.v.d < b.v.d ? 1 : a.v.d > b.v.d ? -1 : 0; });
    return fila('🎤 Karaoke: Canta con tus Hijos', xs.map(function (x) { return tarjeta(x); }), l ? dir('l=' + l.id) : dir('cat=chamaquitos'));
  }
  function documentales() {
    var c = porK.cubaencasa; if (!c) return null;
    var l = c.cols.filter(function (l) { return DOCU.test(l.t); })[0], v = {}, xs = [];
    (l ? l.xs : []).concat(c.todos.filter(function (x) { return DOCU.test(x.v.t) && largo(x) && !enVivo(x); })).forEach(function (x) { if (!v[x.id]) { v[x.id] = 1; xs.push(x); } });
    if (!xs.length) return null;
    xs.sort(function (a, b) { return a.v.d < b.v.d ? 1 : a.v.d > b.v.d ? -1 : 0; }); // del más nuevo al más viejo
    return fila('Documentales de la Música Cubana', xs.map(function (x) { return tarjeta(x); }), l ? dir('l=' + l.id) : dir('cat=musica'));
  }
  // Los programas de Recta Al Pecho (sus «Pódcasts» de YouTube) con su portada cuadrada y en el mismo orden que en YouTube (Eliam, 9-dic-2026).
  // Las portadas se copiaron a /img/recta-programas/; un programa nuevo se añade aquí en su lugar con su portada.
  var PROG_RECTA = ["PLOjbIbSNSkpaffFuDT5aqRHWZn1SfHxx0", "PLXRpxyvduDww", "PLSvwimT9ar0Q", "PLL6ju6LwgKpE", "PLOjbIbSNSkpaklK2qZ1AN2jpyLQl60gx1", "PLOjbIbSNSkpYdErSWL2VKBtveR8vi0n4A", "PLOjbIbSNSkpZLZbyzlR7vcP3GvUI6nniX", "PLN7erGBXX5QE", "PLOjbIbSNSkpZYsSbf2bfvWmy9djxQx5OI", "PLegbDRwbXv3I", "PLP2OLNyjRaqo", "PLOjbIbSNSkpbdSugKXqGoIBOyHv8MfGYd", "PLOjbIbSNSkpZIKaW0Z3b34T_Cms5hGO__"];
  function filaProgramasRecta() {
    var ls = PROG_RECTA.map(function (id) { return porLista[id]; }).filter(function (l) { return l && l.xs.length; });
    if (!ls.length) return null;
    return fila('Colección Recta Al Pecho', ls.map(function (l) { return programa(l); }));
  }
  // Los monólogos de La Risa por tema (sus «Pódcasts» de YouTube, creados el 13-dic-2026) con su portada cuadrada, igual que los de Recta (Eliam, 13-dic-2026).
  // Las portadas se copiaron a /img/risa-temas/; un tema nuevo se añade aquí con su portada.
  var TEMAS_RISA = ["PLODo9jE9GfBY", "PLBECy30J9Vxg", "PLKCU5H7r2ZQY", "PLeXPTfILgPQw", "PLb09VmfYlXqQ", "PLSLns3xq9yUc", "PLIEg-xXzwvv4", "PLfhH3s1KR1NM", "PLTsG7k2-rQh4", "PLFWDQHP3pkSQ", "PLBrlj1d4EIhg"];
  // Si el podcast no llega en la sincronización, se usa la lista del show con los mismos videos (Guaguas → «MOVERSE EN CUBA»).
  var TEMAS_ALT = { "PLTsG7k2-rQh4": "PLBrlj1d4EIhg" };
  function filaTemasRisa() {
    var alt = {}; Object.keys(TEMAS_ALT).forEach(function (k) { alt[TEMAS_ALT[k]] = 1; });
    var ls = TEMAS_RISA.filter(function (id) { return !alt[id]; }).map(function (id) { var l = porLista[id]; return l && l.xs.length ? l : porLista[TEMAS_ALT[id]]; }).filter(function (l) { return l && l.xs.length; });
    if (!ls.length) return null;
    return fila('Colección Cubita la Bella', ls.map(function (l) { return programa(l, 'risa-temas'); }));
  }
  function programa(l, carpeta) { // tarjeta cuadrada con la portada del programa (la misma del inicio)
    var a = el('a', 'v prog'); a.href = dir('l=' + l.id); a.title = corto(l.t);
    var m = el('div', 'mini'), im = el('img'); im.loading = 'lazy'; im.decoding = 'async'; im.alt = ''; im.src = '/img/' + (carpeta || 'recta-programas') + '/' + l.id + '.jpg'; m.appendChild(im); a.appendChild(m);
    a.appendChild(el('div', 'tit', corto(l.t))); a.appendChild(el('div', 'meta', l.xs.length + ' videos'));
    return a;
  }
  function esShow(l) { return !/^\s*recta al pecho\s*[—-]/i.test(l.t) && l.xs.length > 1; } // los shows de Recta, sin las listas viejas «RECTA AL PECHO — …"

  function diaEstreno(t) {
    if (!t) return 'Muy pronto';
    var d = new Date(t), h = new Date(), hora = (d.getHours() % 12 || 12) + ':' + ('0' + d.getMinutes()).slice(-2) + (d.getHours() < 12 ? ' AM' : ' PM');
    if (d.toDateString() === h.toDateString()) return 'Hoy · ' + hora;
    h.setDate(h.getDate() + 1); if (d.toDateString() === h.toDateString()) return 'Mañana · ' + hora;
    var s = d.toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'short' }).replace(',', '').replace('.', '');
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
  function proximos(cs) {
    var xs = [].concat.apply([], cs.map(function (c) { return c.prox || []; })).sort(function (a, b) { return (a.cuando || 9e15) - (b.cuando || 9e15); });
    return xs.length ? fila('Próximos Estrenos', xs.map(function (x) { return tarjeta(x, { canal: cs.length > 1, dia: diaEstreno(x.cuando) }); })) : null;
  }
  function tarjeta(x, o) {
    o = o || {};
    var b = el('button', 'v'); b.type = 'button'; b.dataset.id = x.id;
    var m = el('div', 'mini'), i = el('img'); i.loading = 'lazy'; i.decoding = 'async'; i.alt = ''; i.src = mini(x.id);
    m.appendChild(i); if (x.v.s) m.appendChild(el('span', 'dur', dur(x.v.s))); if (o.num) m.appendChild(el('span', 'num', o.num)); if (o.dia) m.appendChild(el('span', 'num dia', o.dia));
    b.appendChild(m); b.appendChild(el('div', 'tit', x.c.cat === 'trailers' ? x.v.t.split('👉')[0].trim() : x.v.t));
    b.appendChild(el('div', 'meta', [o.canal ? x.c.title : '', vistasTxt(x.v.n)].filter(Boolean).join(' · ')));
    b.addEventListener('click', function () { abrir(x); });
    return b;
  }
  // Los cómicos: el mismo índice (nombre, portada del show y todo su trabajo) que usa El Home de la Risa.
  var HOME = 'https://www.elhomedelarisa.com/', comicos = [], porComico = {};
  function slug(t) { return t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
  function cargaComicos(d) {
    comicos = ((d && d.comics) || []).map(function (c) {
      var ve = function (ids) { return (ids || []).map(function (id) { return porVideo[id]; }).filter(Boolean); };
      return { k: slug(c.name), nombre: c.name, aka: c.aka || [], img: c.banner ? HOME + c.banner : '', lr: ve(c.lr), todo: ve(c.all) };
    }).filter(function (c) { return c.img && c.todo.length; });
    comicos.forEach(function (c) { c.n = c.todo.reduce(function (t, x) { return t + (x.v.n || 0); }, 0); });
    comicos.sort(function (a, b) { return b.n - a.n; }); // por popularidad: suma de vistas de todo su trabajo, como en la app de El Home
    comicos.forEach(function (c) { porComico[c.k] = c; });
  }
  // Las temporadas de La Risa, numeradas igual que en el show de la app de El Home.
  var temporadas = [];
  function cargaTemporadas(d) {
    var lr = porK.larisa, show = ((d && d.shows) || []).filter(function (s) { return s.id === 'lrecs'; })[0];
    if (!lr || !show) return;
    temporadas = (show.subs || []).filter(function (t) { return /^Temporada\s+\d+/i.test(t.name); }).map(function (t) {
      var n = parseInt(t.name.replace(/\D/g, ''), 10), xs = (t.v || []).map(function (id) { return porVideo[id]; }).filter(Boolean);
      var yt = lr.cols.filter(function (l) { return new RegExp('^\\s*Temporada\\s+' + n + '\\b', 'i').test(l.t); })[0];
      return { c: lr, id: 'lrecs-t' + n, num: n, t: 'Temporada ' + n, i: (yt && yt.i) || (xs[0] ? mini(xs[0].id) : ''), xs: xs };
    }).filter(function (t) { return t.xs.length; }).sort(function (a, b) { return a.num - b.num; });
    temporadas.forEach(function (t) { porLista[t.id] = t; pagina(t, 'la-risa-es-cosa-seria-temporada-' + t.num); });
  }
  function temporadaTarjeta(t) {
    var a = el('a', 'v col limpia'); a.href = dir('l=' + t.id);
    var m = el('div', 'mini'), i = el('img'); i.loading = 'lazy'; i.decoding = 'async'; i.alt = ''; i.src = t.i;
    m.appendChild(i); a.appendChild(m); a.appendChild(el('div', 'tit', t.t)); return a;
  }
  function filaTemporadas() { return fila('La Risa Es Cosa Seria: Todas las Temporadas', temporadas.map(temporadaTarjeta)); }
  // Los shows de humor de El Home, La Cosa y Welcome, tal como están armados en la app de El Home.
  // Apagonia Hoy junta los capítulos de Welcome y de La Cosa, entrelazados por fecha de estreno.
  var shows = [];
  var SHOWS = [['home', 'El Home de la Risa', 'vistas'], ['interrogatorio', 'El Interrogatorio'], ['hoy', 'Apagonia Hoy', 'fecha'], ['conozca', 'Conozca Apagonia Primero… y Kilovatia Después'],
    ['bacallao', 'Bacallao Sin Pan'], ['despingo', 'El Despingmoment'], ['lady', 'La Risa con Lady'], ['ayer', 'Manual del Cubano'], ['inventor', 'El Inventor de la Semana'], ['cuero', 'Si de Cuero se Trata', 'serie']];
  function cargaShows(d) {
    var por = {}; ((d && d.shows) || []).forEach(function (x) { por[x.id] = x; });
    shows = SHOWS.map(function (p) {
      var xs = ((por[p[0]] || {}).v || []).map(function (id) { return porVideo[id]; }).filter(Boolean);
      if (p[2] === 'vistas') xs.sort(function (a, b) { return (b.v.n || 0) - (a.v.n || 0); });
      if (p[2] === 'fecha') xs.sort(function (a, b) { return a.v.d < b.v.d ? 1 : a.v.d > b.v.d ? -1 : 0; });
      return { c: xs[0] && xs[0].c, id: 'show-' + p[0], t: p[1], xs: xs };
    }).filter(function (l) { return l.xs.length; });
    shows.forEach(function (l) { porLista[l.id] = l; pagina(l, slug(l.t)); });
  }
  // Los compilatorios: la lista «Lo MEJOR del HUMOR HECHO en CUBA» de La Risa.
  function filaCompilatorios() {
    var l = porK.larisa && porK.larisa.cols.filter(function (l) { return /^\s*lo mejor del humor/i.test(l.t); })[0];
    return l && l.xs.length ? fila('Lo Mejor del Humor Hecho en Cuba', mas(l.xs, 30).map(function (x) { return tarjeta(x); }), dir('l=' + l.id)) : null;
  }
  // La lista «Lo Último en Comedia Cubana» de La Risa: los estrenos, el más nuevo primero. Va antes de los cómicos, en el inicio y en Humor.
  var ULTIMO = /^\s*lo último en comedia/i;
  function filaUltimo() {
    var l = porK.larisa && porK.larisa.cols.filter(function (l) { return ULTIMO.test(l.t); })[0];
    var xs = l ? l.xs.filter(function (x) { return !enVivo(x); }) : [];
    return xs.length ? fila('Lo Último en Comedia Cubana', mas(xs, 30).map(function (x) { return tarjeta(x); }), dir('l=' + l.id)) : null;
  }
  function comicoTarjeta(c) {
    var a = el('a', 'v col limpia'); a.href = dir('h=' + c.k); a.title = c.nombre;
    var m = el('div', 'mini'), i = el('img'); i.loading = 'lazy'; i.decoding = 'async'; i.alt = c.nombre; i.src = c.img;
    m.appendChild(i); a.appendChild(m); return a;
  }
  function comico(c) {
    var f = el('div', 'ficha g'), i = el('img'); i.alt = ''; i.src = c.img; f.appendChild(i);
    var d = el('div'), sm = el('small'), a = el('a', null, '‹ Humor'); a.href = dir('cat=humor'); sm.appendChild(a); d.appendChild(sm);
    d.appendChild(el('h1', null, c.nombre)); if (c.aka.length) d.appendChild(el('p', null, 'También Como ' + c.aka.join(' y '))); f.appendChild(d); app.appendChild(f);
    var en = {}; c.lr.forEach(function (x) { en[x.id] = 1; });
    if (c.lr.length) app.appendChild(fila('En La Risa es Cosa Seria', c.lr.map(function (x) { return tarjeta(x); })));
    canales.forEach(function (ch) {
      var xs = c.todo.filter(function (x) { return x.c === ch && !en[x.id]; }).sort(function (a, b) { return (b.v.n || 0) - (a.v.n || 0); });
      if (xs.length) app.appendChild(fila((ch.k === 'larisa' && c.lr.length ? 'Más en ' : 'En ') + ch.title, xs.map(function (x) { return tarjeta(x); })));
    });
  }
  var NO_COMICO = /^\s*(temporada|lo mejor|lo último|leyendas|caras nuevas|la risa es cosa seria\s*$)/i;
  function coleccion(l, conCanal) {
    var a = el('a', 'v col'); a.href = dir('l=' + l.id);
    var m = el('div', 'mini'), i = el('img'); i.loading = 'lazy'; i.decoding = 'async'; i.alt = ''; i.src = l.i || mini(l.xs[0].id);
    if (l.comico) { a.className = 'v col limpia'; i.alt = corto(l.t); a.title = corto(l.t); m.appendChild(i); a.appendChild(m); return a; } // la portada del show ya lo dice todo
    var s = el('div', 'sobre'); s.appendChild(el('b', null, corto(l.t)));
    s.appendChild(el('small', null, (conCanal ? l.c.title + ' · ' : '') + l.xs.length + ' videos'));
    m.appendChild(i); m.appendChild(s); a.appendChild(m); return a;
  }
  function marca(c) {
    var a = el('a', 'marca'); a.href = dir('c=' + c.k);
    var col = COLOR[c.k] || []; a.style.setProperty('--a', col[0] || ''); a.style.setProperty('--b', col[1] || '');
    var d = el('span'); d.appendChild(el('small', null, c.sub.split('·')[0].trim() === c.title ? ({ humor: 'Humor', deportes: 'Deportes', musica: 'Música', chamaquitos: 'Para la familia' })[c.cat] || '' : c.sub.split('·')[0].trim()));
    d.appendChild(document.createTextNode(c.title)); a.appendChild(d);
    var i = new Image(); i.alt = c.title; i.onload = function () { a.textContent = ''; a.classList.add('logo'); if (c.k === 'elhome') a.classList.add('cartel'); a.appendChild(i); }; // el logo del canal; si no carga, queda el nombre
    i.src = c.k === 'cubaencasa' ? '/img/logo-oscuro.svg?v=2' : '/img/logos/' + c.k + '.png'; // El Home va con su cartel de bombillos, recortado al borde
    return a;
  }
  // El botón de los tráilers (canal Marrero Bernal Media), junto a los canales de la red (Eliam, 30-nov-2026).
  function marcaTrailers() {
    var a = el('a', 'marca'); a.href = dir('cat=trailers'); a.style.setProperty('--a', '#3a2a12'); a.style.setProperty('--b', '#120C09');
    a.appendChild(document.createTextNode('Tráilers'));
    var i = new Image(); i.alt = 'Tráilers'; i.onload = function () { a.textContent = ''; a.classList.add('logo'); a.appendChild(i); }; i.src = '/img/logos/trailers.png';
    return a;
  }
  // Tráilers, por categoría: cada lista del canal de tráilers va a Humor o a Deportes según su nombre; del más nuevo al más viejo.
  function trailers() {
    var c = canales.filter(function (c) { return c.cat === 'trailers'; })[0];
    if (!c) { app.appendChild(el('p', 'vacio g', 'Estamos cargando esta sección. Vuelve en unos minutos.')); return; }
    function junta(re) {
      var v = {}, xs = [];
      c.cols.filter(function (l) { return re.test(l.t); }).forEach(function (l) { l.xs.forEach(function (x) { if (!v[x.id]) { v[x.id] = 1; xs.push(x); } }); });
      return xs.sort(function (a, b) { return a.v.d < b.v.d ? 1 : a.v.d > b.v.d ? -1 : 0; });
    }
    function extra(cat) { return Object.keys(TRAILER_EXTRA).filter(function (id) { return TRAILER_EXTRA[id] === cat && porVideo[id]; }).map(function (id) { return porVideo[id]; }); }
    function une(a, b) { var v = {}; return a.concat(b).filter(function (x) { if (v[x.id]) return false; v[x.id] = 1; return true; }).sort(function (a, b) { return a.v.d < b.v.d ? 1 : a.v.d > b.v.d ? -1 : 0; }); }
    var g = [['Tráilers de Humor', une(junta(/risa|humor|apagonia|cuero/i), extra('Humor')), 'Humor'], ['Tráilers de Deportes', junta(/recta|b[eé]isbol|pelota|deporte/i), 'Deportes']].filter(function (p) { return p[1].length; });
    var lam = g.map(function (p) { return { x: p[1][0], eti: 'Tráiler · ' + p[2] }; });
    if (lam.length) { var h = heroe(lam); [].forEach.call(h.querySelectorAll('h1,h2,h3,.tit'), function (e) { e.textContent = e.textContent.split('👉')[0].trim(); }); app.appendChild(h); }
    g.forEach(function (p) { app.appendChild(fila(p[0], mas(p[1], 60).map(function (x) { return tarjeta(x); }))); });
    if (!g.length) app.appendChild(el('p', 'vacio g', 'Todavía no hay tráilers. Vuelve pronto.'));
  }
  function fila(titulo, nodos, mas) {
    var f = el('section', 'fila'), h = el('h2', 'g'); h.appendChild(el('span', null, titulo));
    if (mas) { var a = el('a', null, 'Ver Todo'); a.href = mas; h.appendChild(a); }
    var w = el('div', 'cinta-w'), c = el('div', 'cinta g');
    nodos.forEach(function (n) { c.appendChild(n); });
    ['i', 'd'].forEach(function (lado) {
      var b = el('button', 'flecha ' + lado, '‹'); b.type = 'button'; b.setAttribute('aria-label', lado === 'i' ? 'Anteriores' : 'Siguientes');
      b.addEventListener('click', function () { c.scrollBy({ left: (lado === 'i' ? -1 : 1) * c.clientWidth * 0.85, behavior: 'smooth' }); });
      w.appendChild(b);
    });
    f.appendChild(h); w.appendChild(c); f.appendChild(w); return f;
  }
  function heroe(laminas) {
    var h = el('header', 'heroe'), pts = el('div', 'pts'), i = 0, els = [];
    laminas.forEach(function (L, n) {
      var d = el('div', 'lam g' + (n ? '' : ' on')), im = el('img'); im.alt = ''; im.src = mini(L.x.id, true);
      im.onload = function () { if (im.naturalWidth < 400 && !im.dataset.b) { im.dataset.b = 1; im.src = 'https://i.ytimg.com/vi/' + L.x.id + '/hqdefault.jpg'; } };
      if (n) im.loading = 'lazy';
      var t = el('div', 'txt'); t.appendChild(el('span', 'eti', L.eti)); t.appendChild(el('h1', null, L.t || L.x.v.t));
      t.style.cursor = 'pointer'; t.addEventListener('click', function () { if (!arrastro) abrir(L.x); });
      im.draggable = false; im.addEventListener('click', function () { if (!arrastro) abrir(L.x); }); d.appendChild(im); d.appendChild(t); h.appendChild(d); els.push(d);
      var b = el('button'); b.type = 'button'; b.setAttribute('aria-label', 'Destacado ' + (n + 1)); b.setAttribute('aria-pressed', n ? 'false' : 'true'); b.appendChild(el('i'));
      b.addEventListener('click', function () { ve(n); arranca(); }); pts.appendChild(b);
    });
    function ve(n) { i = n; els.forEach(function (e, k) { e.classList.toggle('on', k === n); }); [].forEach.call(pts.children, function (b, k) { b.setAttribute('aria-pressed', k === n ? 'true' : 'false'); }); }
    function arranca() { clearInterval(reloj); if (laminas.length > 1 && !matchMedia('(prefers-reduced-motion:reduce)').matches) reloj = setInterval(function () { if (document.contains(h)) ve((i + 1) % laminas.length); }, 7000); }
    if (laminas.length > 1) {
      h.appendChild(pts);
      // Deslizar con el dedo (o arrastrar con el ratón) a izquierda y derecha.
      var x0 = null, y0 = 0;
      function paso(d) { ve((i + d + laminas.length) % laminas.length); arranca(); }
      h.addEventListener('pointerdown', function (e) { x0 = e.clientX; y0 = e.clientY; arrastro = false; });
      h.addEventListener('pointerup', function (e) {
        if (x0 === null) return; var dx = e.clientX - x0, dy = e.clientY - y0; x0 = null;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) { arrastro = true; paso(dx < 0 ? 1 : -1); setTimeout(function () { arrastro = false; }, 350); }
      });
      h.addEventListener('pointercancel', function () { x0 = null; });
      [['i', -1, 'Destacado anterior'], ['d', 1, 'Destacado siguiente']].forEach(function (f) {
        var b = el('button', 'hflecha ' + f[0], '‹'); b.type = 'button'; b.setAttribute('aria-label', f[2]);
        b.addEventListener('click', function () { paso(f[1]); }); h.appendChild(b);
      });
    }
    arranca(); return h;
  }
  // Evento en vivo: un juego o partido transmitido (los estrenos también traen la marca 'e', por eso se mira el título o la duración).
  function enVivo(x) { return x.c.cat === 'deportes' && !!x.v.e && (/juego completo|en vivo|🔴|\bpartido/i.test(x.v.t) || x.v.s > 12000); }
  function mas(xs, n) { return xs.slice(0, n || 20); }
  function ultimo(c) { return c.todos.filter(largo).filter(function (x) { return !enVivo(x); }).sort(function (a, b) { return a.v.d < b.v.d ? 1 : -1; }); }

  // La lista de Si de Cuero (capítulo 0 y capítulo 1): única colección de su canal y primera fila del inicio (Eliam, 18-dic-2026).
  var CUERO_LISTA = 'PLFwhAkUxv8HQ', CUERO_TIT = 'Si de Cuero se Trata 🔥 El Primer Roast Hecho en Cuba';
  function filaCuero() {
    var c = porK.cuero, l = c && c.cols[0]; if (!l || !l.xs.length) return null;
    return fila(CUERO_TIT, l.xs.map(function (x) { return tarjeta(x); }), dir('l=' + l.id));
  }
  function inicio() {
    var red = canales.filter(function (c) { return c.cat !== 'trailers'; });
    var lam = ['cubaencasa', 'larisa', 'recta', 'lacosa', 'cuero', 'elhome', 'welcome', 'chamaquitos'].map(function (k) { var c = porK[k], u = c && ultimo(c)[0]; return u && { x: u, eti: 'Estreno · ' + c.title }; }).filter(Boolean)
      .sort(function (a, b) { return a.x.v.d < b.x.v.d ? 1 : a.x.v.d > b.x.v.d ? -1 : 0; }); // en orden de estreno, el más nuevo primero, no por canal (Eliam, 6-dic-2026)
    // EN MEMORIA (Eliam, 12-dic-2026): falleció Tony González, El Maestro. Su última entrevista (Recta) va primera en la portada hasta el 26-dic.
    var MEMO = porVideo['6vUrT7CeSAs'];
    if (false && MEMO) { // Eliam, 18-dic-2026: ya pasó; la portada vuelve a la rotación normal (el estreno más nuevo primero)
      lam = lam.filter(function (L) { return L.x.id !== MEMO.id; });
      lam.unshift({ x: MEMO, eti: 'En memoria · Tony González (1938–2026)', t: 'Su última entrevista: «Yo soy el rey del mundo»' });
    }
    if (lam.length) app.appendChild(heroe(lam));
    var m = el('div', 'marcas g'); red.forEach(function (c) { m.appendChild(marca(c)); }); if (red.length !== canales.length) m.appendChild(marcaTrailers()); app.appendChild(m);
    // Sin fila de «Próximos Estrenos» (Eliam, 30-nov-2026): solo se suben 3 días antes; la gente se entera por el aviso y por la portada.
    // La Colección Cubita la Bella va primera, encima de la de los infantiles (Eliam, 13-dic-2026).
    var fc = filaCuero(); if (fc) app.appendChild(fc); // Si de Cuero va primera en el inicio (Eliam, 18-dic-2026)
    var tr = filaTemasRisa(); if (tr) app.appendChild(tr);
    // Orden del inicio: música, infantiles y pelota primero; el humor, que es lo que todo el mundo viene a buscar, al final.
    [['chamaquitos', 'Para los Más Pequeños'], ['deportes', 'La Pelota, La Pasión de los Cubanos'], ['musica', 'Música Cubana en 4K']].forEach(function (p) {
      var xs = [].concat.apply([], red.filter(function (c) { return c.cat === p[0]; }).map(function (c) { return c.largos; })).sort(function (a, b) { return (b.v.n || 0) - (a.v.n || 0); });
      xs.sort(porFecha); // infantiles, pelota y música: del más nuevo al más viejo (Eliam, 9-dic-2026)
      if (xs.length) app.appendChild(fila(p[1], mas(xs, 20).map(function (x) { return tarjeta(x, { canal: 1 }); }), dir('cat=' + p[0])));
      if (p[0] === 'deportes') { var pr = filaProgramasRecta(); if (pr) app.appendChild(pr); }
      if (p[0] === 'musica') { var dm = documentales(); if (dm) app.appendChild(dm); }
      if (p[0] === 'chamaquitos') { var ka = karaokes(); if (ka) app.appendChild(ka); }
    });
    var todos = [].concat.apply([], red.filter(function (c) { return c.cat === 'humor'; }).map(function (c) { return c.largos; }));
    var top = todos.slice().sort(function (a, b) { return (b.v.n || 0) - (a.v.n || 0); });
    app.appendChild(fila('Los 10 Más Vistos del Humor Cubano', mas(top, 10).map(function (x, n) { return tarjeta(x, { canal: 1, num: n + 1 }); })));
    var cols = [].concat.apply([], red.filter(function (c) { return c.cat === 'humor'; }).map(function (c) { return c.cols; })).filter(function (l) { return l.comico; }).sort(function (a, b) { return b.n - a.n; });
    var ult = filaUltimo(); if (ult) app.appendChild(ult);
    if (comicos.length) app.appendChild(fila('Los Cómicos', comicos.map(comicoTarjeta)));
    if (temporadas.length) app.appendChild(filaTemporadas());
    var comp = filaCompilatorios(); if (comp) app.appendChild(comp);
    var eh = porLista['show-home']; if (eh && eh.xs.length) app.appendChild(fila(eh.t, eh.xs.map(function (x) { return tarjeta(x); }), dir('l=' + eh.id)));
    if (comicos.length) {}
    else if (cols.length) app.appendChild(fila('Los Cómicos Más Vistos', mas(cols, 40).map(function (l) { return coleccion(l, 1); }), dir('cat=humor')));
  }
  function categoria(k) {
    var cs = canales.filter(function (c) { return c.cat === k; });
    if (!cs.length) { app.appendChild(el('p', 'vacio g', 'Estamos cargando esta sección. Vuelve en unos minutos.')); return; }
    var top = [].concat.apply([], cs.map(function (c) { return c.largos; })).sort(function (a, b) { return (b.v.n || 0) - (a.v.n || 0); });
    if (top.length) app.appendChild(heroe(mas(top, 4).map(function (x) { return { x: x, eti: 'Lo Más Visto · ' + x.c.title }; })));
    if (cs.length > 1 && k !== 'humor') { var m = el('div', 'marcas g'); // en Humor no van los botones grandes de cada canal: se navega por cómicos, shows y listas (Eliam, 8-dic-2026)
      cs.forEach(function (c) { m.appendChild(marca(c)); }); app.appendChild(m); }
    var ult = k === 'humor' && filaUltimo(); if (ult) app.appendChild(ult);
    var tr = k === 'humor' && filaTemasRisa(); if (tr) app.appendChild(tr);
    var dm = k === 'musica' && documentales(); if (dm) app.appendChild(dm);
    var ka = k === 'chamaquitos' && karaokes(); if (ka) app.appendChild(ka);
    if (k === 'humor' && comicos.length) app.appendChild(fila('Los Cómicos', comicos.map(comicoTarjeta)));
    if (k === 'humor' && temporadas.length) app.appendChild(filaTemporadas());
    var comp = k === 'humor' && filaCompilatorios(); if (comp) app.appendChild(comp);
    if (k === 'deportes') { // en Deportes, cada show de Recta en su propia fila (lo más visto ya está en el inicio)
      var pr = filaProgramasRecta(); if (pr) app.appendChild(pr);
      cs.forEach(function (c) {
        c.cols.filter(esShow).sort(function (a, b) { return total(b) - total(a); }).forEach(function (l) { // de mayor a menor por vistas totales del show
          app.appendChild(fila(titulo(corto(l.t)), mas(l.xs, 40).map(function (x) { return tarjeta(x); }), dir('l=' + l.id)));
        });
      });
      return;
    }
    if (k === 'humor' && shows.length) { // un show por fila; sin «lo más visto» ni colecciones por canal
      shows.forEach(function (l) { app.appendChild(fila(l.t, l.xs.map(function (x) { return tarjeta(x); }), dir('l=' + l.id))); });
      return;
    }
    cs.forEach(function (c) {
      if (c.largos.length && (k === 'musica' || k === 'deportes')) app.appendChild(fila(c.title, mas(c.largos.slice().sort(porFecha)).map(function (x) { return tarjeta(x); }), dir('c=' + c.k)));
      else if (c.largos.length) app.appendChild(fila(c.title + ': Lo Más Visto', mas(c.largos).map(function (x) { return tarjeta(x); }), dir('c=' + c.k)));
      if (c.cols.length > 1) app.appendChild(fila(c.title + ': Colecciones', mas(c.cols, 16).map(function (l) { return coleccion(l); }), dir('c=' + c.k)));
    });
  }
  function canal(c) {
    if (c.k === 'cuero') { // Si de Cuero: solo su lista, capítulo 0 y capítulo 1 (Eliam, 18-dic-2026)
      var lc = c.cols[0];
      if (lc) app.appendChild(heroe(lc.xs.map(function (x) { return { x: x, eti: c.title }; })));
      var cb = el('div', 'cab g'), dv = el('div'); dv.appendChild(el('small', null, c.sub)); dv.appendChild(el('h1', null, c.title)); cb.appendChild(dv); app.appendChild(cb);
      var fc = filaCuero(); if (fc) app.appendChild(fc);
      return;
    }
    if (c.largos.length) app.appendChild(heroe(mas(c.largos, 3).map(function (x) { return { x: x, eti: 'Lo Más Visto · ' + c.title }; })));
    var cab = el('div', 'cab g'), d = el('div'); d.appendChild(el('small', null, c.sub)); d.appendChild(el('h1', null, c.title)); cab.appendChild(d);
    app.appendChild(cab);
    if (c.largos.length) app.appendChild(fila('Lo Más Visto', mas(c.largos).map(function (x, n) { return tarjeta(x, { num: n < 10 ? n + 1 : 0 }); })));
    var u = ultimo(c); if (u.length > 6) app.appendChild(fila('Lo Último', mas(u, 16).map(function (x) { return tarjeta(x); })));
    if (c.cols.length) {
      var f = el('section', 'fila g'); f.appendChild(el('h2', null, c.k === 'recta' ? 'Colección Recta Al Pecho' : 'Colecciones'));
      var r = el('div', 'rejilla'), cl = c.cols;
      if (c.k === 'recta') { // Recta: las portadas de los programas, en el orden de YouTube
        cl = cl.slice().sort(function (a, b) { var i = PROG_RECTA.indexOf(a.id), j = PROG_RECTA.indexOf(b.id); return (i < 0 ? 99 : i) - (j < 0 ? 99 : j); });
        r.className = 'rejilla progs';
      }
      cl.forEach(function (l) { r.appendChild(c.k === 'recta' && PROG_RECTA.indexOf(l.id) >= 0 ? programa(l) : TEMAS_RISA.indexOf(l.id) >= 0 ? programa(l, 'risa-temas') : coleccion(l)); }); f.appendChild(r); app.appendChild(f);
    }
  }
  function lista(l) {
    var cab = el('div', 'cab g'), d = el('div'), sm = el('small'), a = el('a', null, '‹ ' + l.c.title); a.href = dir('c=' + l.c.k); sm.appendChild(a);
    d.appendChild(sm); d.appendChild(el('h1', null, corto(l.t))); cab.appendChild(d);
    app.appendChild(cab);
    var w = el('div', 'g'), r = el('div', 'rejilla'); l.xs.forEach(function (x) { r.appendChild(tarjeta(x)); }); w.appendChild(r); app.appendChild(w);
  }
  function busca(q) {
    var pal = norm(q).split(/\s+/).filter(Boolean), h = [];
    canales.forEach(function (c) { c.todos.forEach(function (x) { var t = norm(x.v.t); if (pal.every(function (p) { return t.indexOf(p) >= 0; })) h.push(x); }); });
    h.sort(function (a, b) { return (b.v.n || 0) - (a.v.n || 0); });
    var cab = el('div', 'cab g'), d = el('div'); d.appendChild(el('small', null, h.length + ' resultados')); d.appendChild(el('h1', null, '«' + q + '»')); cab.appendChild(d); app.appendChild(cab);
    var w = el('div', 'g');
    if (h.length) { var r = el('div', 'rejilla'); mas(h, 120).forEach(function (x) { r.appendChild(tarjeta(x, { canal: 1 })); }); w.appendChild(r); }
    else w.appendChild(el('p', 'vacio', 'No encontramos videos con esas palabras. Prueba con el nombre de un cómico, un pelotero o un tema.'));
    app.appendChild(w);
  }

  function ruta() {
    var h = actual(), m = h.match(/^(c|l|cat|q|v|h)=(.+)$/), cat = '', t = '';
    // Un enlace viejo con # (#h=…, #cat=…) pasa a su dirección propia.
    if (m && /^(c|l|cat|h)$/.test(m[1]) && location.hash && dir(h).charAt(0) === '/') history.replaceState(null, '', dir(h));
    vista = location.href;
    // El cómico o el show todavía no llegó (el índice de El Home carga después): se deja lo que hay en pantalla.
    if (!listo && (h === 'espera' || (m && m[1] === 'h' && !porComico[m[2]]) || (m && m[1] === 'l' && !porLista[m[2]]))) return;
    clearInterval(reloj); app.textContent = '';
    if (m && m[1] === 'c' && porK[m[2]]) { canal(porK[m[2]]); cat = porK[m[2]].cat; t = porK[m[2]].title; }
    else if (m && m[1] === 'l' && porLista[m[2]]) { lista(porLista[m[2]]); cat = porLista[m[2]].c.cat; t = titulo(corto(porLista[m[2]].t)); }
    else if (m && m[1] === 'v' && (porVideo[m[2]] || porProx[m[2]])) { var xv = porVideo[m[2]] || porProx[m[2]]; ver(xv); cat = xv.c.cat; t = xv.v.t; }
    else if (m && m[1] === 'h' && porComico[m[2]]) { comico(porComico[m[2]]); cat = 'humor'; t = porComico[m[2]].nombre; }
    else if (m && m[1] === 'cat' && m[2] === 'trailers') { trailers(); cat = 'trailers'; t = 'Tráilers'; }
    else if (m && m[1] === 'cat' && m[2] === 'entradas') { entradas(); cat = 'entradas'; t = 'Entradas Gratis a las Grabaciones'; }
    else if (m && m[1] === 'cat') { categoria(m[2]); cat = m[2]; t = ({ humor: 'Humor Cubano', deportes: 'Béisbol Cubano', musica: 'Música Cubana', chamaquitos: 'Infantiles' })[m[2]] || ''; }
    else if (m && m[1] === 'q') { busca(m[2]); cat = null; }
    else inicio();
    document.title = t ? t + ' | Cuba en Casa' : TIT;
    [].forEach.call(nav.children, function (a) { if (a.dataset.k === cat) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    var tq = document.querySelector('.nav .tique'); if (tq) tq.classList.toggle('en', cat === 'entradas');
    if (!(m && m[1] === 'q')) { buscar.value = ''; scrollTo(0, 0); }
  }

  // Reproductor en la misma página: sin ventana emergente y con reproducción automática.
  // Banner «Patrocinado por» de la página de entradas (Eliam, 2-dic-2026). Solo aquí: es la única página sin contenido de
  // YouTube, así que vender patrocinio en ella no choca con las reglas de YouTube. Para poner una marca, añádela a PATROCINIOS
  // ({ n: nombre, logo: '/img/patrocinios/archivo.png', url: 'https://…' }); sin marcas, el espacio se ofrece a los anunciantes.
  var PATROCINIOS = [
    { n: 'Marrero Bernal & Asociados', logo: '/img/patrocinios/mba.svg', url: 'https://www.marrerobernal.com/download/?de=patrocinio', fondo: '#0f1b2d', tx: '#ffffff', msg: 'Seguros, taxes, inmigración y más', cta: 'Baja la app', bt: '#E8AE3C', btx: '#120C09' }, // cuando salga su app, el enlace va a la app (Eliam, 2-dic-2026)
    { n: 'Industria 8 Bar-Restaurante', logo: '/img/patrocinios/industria8-osc.png?v=1', url: 'https://www.facebook.com/share/1QeqBPeMkH/', fondo: '#121212', tx: '#ffffff', msg: '¡Ven donde grabamos el show!', cta: 'Visítanos', bt: '#c8183a', btx: '#ffffff' },
    { n: 'La Ventana Indiscreta', logo: '/img/patrocinios/ventana-osc.png?v=1', url: 'https://wa.me/5350970118?text=Hola%2C%20los%20vi%20en%20Cuba%20en%20Casa', fondo: '#121212', tx: '#ffffff', msg: '¡Para toda Cuba!', cta: 'Escríbenos YA', bt: '#d4141b', btx: '#ffffff' }, // sin página: el botón abre su WhatsApp (Eliam, 2-dic-2026)
    { n: 'Seba Envíos', logo: '/img/patrocinios/seba-osc.png?v=1', url: 'https://wa.me/17862222999?text=Hola%2C%20los%20vi%20en%20Cuba%20en%20Casa', fondo: '#121212', tx: '#ffffff', msg: 'Mensajería Express a Cuba', cta: 'Escríbenos YA', bt: '#d6202e', btx: '#ffffff' }, // se anuncia la mensajería, no las remesas (Eliam, 2-dic-2026)
    { n: 'Santiplast', logo: '/img/patrocinios/santiplast-osc.png?v=5', url: 'tel:+5352969356', fondo: '#121212', tx: '#ffffff', msg: 'Llama a Marcos en La Habana', cta: 'Llama YA', bt: '#d62a35', btx: '#ffffff' } // reparación de plásticos, Calzada 1105 e/ 14 y 16, Vedado; botón para llamar a Marcos y logo grande con la frase completa (Eliam, 9-dic-2026)
  ];
  // Una marca a la vez, rotando cada 5 segundos (Eliam, 2-dic-2026); tocarla abre su página. Con una sola marca no rota.
  function patrocinio() {
    var g = el('div', 'g');
    if (!PATROCINIOS.length) return g;
    var b = el('div', 'patro'); g.appendChild(b); b.appendChild(el('small', null, 'Patrocinado por'));
    var r = el('div', 'patro-marcas'), pts = el('div', 'patro-pts'), as = [], ps = [], k = 0;
    PATROCINIOS.forEach(function (m, n) {
      var a = el('a', n ? null : 'on'); a.href = m.url; a.target = '_blank'; a.rel = 'noopener sponsored'; a.setAttribute('aria-label', m.n); if (m.fondo) a.style.background = m.fondo;
      var i = new Image(); i.src = m.logo; i.alt = m.n; a.appendChild(i);
      if (m.cta) { // a la derecha, el llamado a tocar (Eliam, 2-dic-2026): que se vea que es un botón que lleva al negocio
        var dd = el('span', 'patro-cta'); if (m.tx) dd.style.color = m.tx;
        if (m.msg) dd.appendChild(el('span', 'patro-msg', m.msg));
        var bt = el('span', 'patro-bt', m.cta + ' ›'); if (m.bt) bt.style.background = m.bt; if (m.btx) bt.style.color = m.btx; dd.appendChild(bt);
        a.appendChild(dd);
      }
      r.appendChild(a); as.push(a);
      var d = el('button', n ? null : 'on'); d.type = 'button'; d.setAttribute('aria-label', m.n); d.addEventListener('click', function () { ve(n); }); pts.appendChild(d); ps.push(d);
    });
    function ve(n) { as[k].classList.remove('on'); ps[k].classList.remove('on'); k = n; as[k].classList.add('on'); ps[k].classList.add('on'); }
    b.appendChild(r);
    if (as.length > 1) {
      b.appendChild(pts);
      var t, gira = function () { clearInterval(t); t = setInterval(function () { if (!document.contains(b)) return clearInterval(t); if (!document.hidden) ve((k + 1) % as.length); }, 5000); };
      gira();
      // deslizar con el dedo para pasar de marca (Eliam, 2-dic-2026); un deslizamiento no cuenta como toque al enlace
      var x0 = null, y0 = 0, movio = false;
      r.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; movio = false; }, { passive: true });
      r.addEventListener('touchend', function (e) {
        if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
        if (Math.abs(dx) > 35 && Math.abs(dx) > Math.abs(dy)) { movio = true; ve((k + (dx < 0 ? 1 : as.length - 1)) % as.length); gira(); }
      });
      r.addEventListener('click', function (e) { if (movio) { e.preventDefault(); movio = false; } }, true);
      pts.addEventListener('click', gira);
    }
    return g;
  }
  // Entradas gratis a las grabaciones: la misma pieza y la misma lista de reservas de El Home (elhome/entradas.js); se reservan solo dentro de la app.
  function entradas() {
    var cab = el('div', 'cab g'), d = el('div'); d.appendChild(el('small', null, 'Grabaciones')); d.appendChild(el('h1', null, 'Entradas Gratis')); cab.appendChild(d); app.appendChild(cab);
    app.appendChild(patrocinio());
    var w = el('div', 'g entradas'); app.appendChild(w);
    function pon() { if (!document.contains(w)) return; w.innerHTML = window.ENTRADAS.seccion(); window.ENTRADAS.pintar(); }
    if (window.ENTRADAS) return pon();
    w.appendChild(el('p', 'vacio', 'Cargando…'));
    if (window.ENTRADAS_CFG) return; // ya se está cargando
    var Av = window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.MbmAvisos;
    window.ENTRADAS_CFG = {
      base: HOME, app: 'Cuba en Casa', privacidad: '/privacidad/', ios: 'https://apps.apple.com/us/app/cuba-en-casa/id6840876891',
      play: 'https://play.google.com/store/apps/details?id=com.marrerobernalmedia.cubaencasa',
      esApp: function () { return /CubaEnCasaApp/.test(navigator.userAgent); },
      etiqueta: function (k, v) { if (Av && Av.etiqueta) Av.etiqueta({ clave: k, valor: v }); }
    };
    var sc = document.createElement('script'); sc.src = HOME + 'entradas.js'; sc.onload = function () { if (actual() === 'cat=entradas') ruta(); };
    sc.onerror = function () { delete window.ENTRADAS_CFG; w.textContent = ''; w.appendChild(el('p', 'vacio', 'No pudimos cargar las entradas ahora mismo. Prueba otra vez en un momento.')); };
    document.head.appendChild(sc);
  }
  function abrir(x) { location.hash = 'v=' + x.id; }
  function ver(x) {
    var w = el('div', 'ver g'), marco = el('div', 'marco'), f = el('iframe');
    // Safari (y todo iPhone/iPad) no deja arrancar con sonido: ahí empieza en silencio y se ofrece un botón para activarlo.
    // La app de iPhone/iPad (marca CubaEnCasaApp) sí puede arrancar con sonido: ahí no se silencia.
    var ua = navigator.userAgent, enApp = /CubaEnCasaApp/.test(ua), ios = /iPhone|iPad|iPod/.test(ua);
    var mudo = !enApp && (ios || (/Safari/.test(ua) && !/Chrome|Chromium|Edg|OPR|Android/.test(ua)));
    f.src = 'https://www.youtube-nocookie.com/embed/' + x.id + '?autoplay=1&rel=0&playsinline=1&modestbranding=1&enablejsapi=1' + (mudo ? '&mute=1' : '');
    if (mudo) {
      var son = el('button', 'son', '🔊 Toca para activar el sonido'); son.type = 'button';
      son.addEventListener('click', function () {
        ['unMute', 'playVideo'].forEach(function (fn) { f.contentWindow.postMessage(JSON.stringify({ event: 'command', func: fn, args: [] }), '*'); });
        f.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'setVolume', args: [100] }), '*');
        son.remove();
      });
      marco.appendChild(son);
    } else if (enApp && ios) {
      // Por si el teléfono no lo deja arrancar solo: si a los 4 segundos no está sonando, se ofrece el botón.
      var suena = false, oye = function (e) {
        if (e.source !== f.contentWindow) return;
        var d; try { d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch (x) { return; }
        if (d && d.info && d.info.playerState === 1) suena = true;
      };
      addEventListener('message', oye);
      f.addEventListener('load', function () {
        try { f.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }), '*'); } catch (e) {}
        setTimeout(function () {
          removeEventListener('message', oye);
          if (suena || !f.isConnected) return;
          var bt = el('button', 'son', '▶ Toca para ver con sonido'); bt.type = 'button';
          bt.addEventListener('click', function () {
            ['unMute', 'playVideo'].forEach(function (fn) { f.contentWindow.postMessage(JSON.stringify({ event: 'command', func: fn, args: [] }), '*'); });
            bt.remove();
          });
          marco.appendChild(bt);
        }, 4000);
      });
    }
    f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true; f.title = x.v.t;
    marco.appendChild(f); w.appendChild(marco);
    if (window.CECTV) window.CECTV.ver(marco, f); // en el televisor: a toda la pantalla y con el control remoto
    var sm = el('small'), a = el('a', null, x.c.title); a.href = dir('c=' + x.c.k); sm.appendChild(a);
    w.appendChild(sm); w.appendChild(el('h1', null, x.v.t));
    w.appendChild(el('p', null, [vistasTxt(x.v.n), dur(x.v.s)].filter(Boolean).join(' · ')));
    app.appendChild(w);
    var col = x.c.cols.filter(function (l) { return l.xs.length < 60 && l.xs.some(function (y) { return y.id === x.id; }); })[0];
    function sin(xs) { return xs.filter(function (y) { return y.id !== x.id; }); }
    // Reproducción continua: al terminar el video arranca solo el siguiente (el próximo de su colección; si no, lo más visto del canal).
    // Nunca se repite uno ya visto en esta tanda, para no dar vueltas entre dos videos.
    vistos[x.id] = 1;
    var cola = (col ? sin(col.xs) : []).concat(sin(x.c.largos)).filter(function (y) { return !vistos[y.id]; }), sig = cola[0];
    if (sig) {
      var prox = el('p', 'sigue'); prox.appendChild(document.createTextNode('A continuación: ')); prox.appendChild(el('b', null, sig.v.t)); w.appendChild(prox);
      var oyeFin = function (e) {
        if (!f.isConnected) { removeEventListener('message', oyeFin); clearInterval(pide); return; }
        if (e.source !== f.contentWindow) return;
        var d; try { d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch (z) { return; }
        if (!d) return;
        clearInterval(pide); // el reproductor ya contesta
        if (d.event === 'infoDelivery' && d.info && d.info.playerState === 0) { removeEventListener('message', oyeFin); abrir(sig); }
      };
      addEventListener('message', oyeFin);
      // El reproductor de YouTube solo informa de su estado si se le pide; se insiste hasta que contesta.
      var pide = setInterval(function () {
        if (!f.isConnected) { clearInterval(pide); removeEventListener('message', oyeFin); return; }
        try { f.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }), '*'); } catch (z) {}
      }, 1000);
    }
    if (col && col.xs.length > 1) app.appendChild(fila(x.c.cat === 'trailers' ? 'Más Tráilers' : 'Más de ' + corto(col.t), mas(sin(col.xs)).map(function (y) { return tarjeta(y); }), dir('l=' + col.id)));
    var otros = sin(x.c.largos);
    if (otros.length) app.appendChild(fila('Lo Más Visto de ' + x.c.title, mas(otros).map(function (y) { return tarjeta(y); }), dir('c=' + x.c.k)));
    if (otros.length < 6) {
      var red = [].concat.apply([], canales.filter(function (c) { return c.cat !== 'trailers' && c !== x.c; }).map(function (c) { return c.largos; })).sort(function (a, b) { return (b.v.n || 0) - (a.v.n || 0); });
      app.appendChild(fila('Lo Más Visto en Cuba en Casa', mas(red).map(function (y) { return tarjeta(y, { canal: 1 }); })));
    }
  }

  CATS.forEach(function (c) { var a = el('a', null, c[1]); a.href = dir(c[0] ? 'cat=' + c[0] : ''); a.dataset.k = c[0]; nav.appendChild(a); });
  var espera; buscar.addEventListener('input', function () {
    clearTimeout(espera); espera = setTimeout(function () { var q = buscar.value.trim(); history.replaceState(null, '', q ? '#q=' + encodeURIComponent(q) : location.pathname); ruta(); }, 250);
  });
  function cambio() { if (location.href !== vista) ruta(); }
  addEventListener('hashchange', cambio); addEventListener('popstate', cambio);
  // Los enlaces internos cambian de vista sin recargar la página.
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest ? e.target.closest('a') : null;
    if (!a || a.target || a.origin !== location.origin || (a.pathname === location.pathname && a.hash)) return;
    if (!/^\/($|(humor|deportes|musica|infantiles|entradas|trailers)\/?$|(canal|humorista|show)\/[a-z0-9-]+\/?$)/.test(a.pathname)) return;
    e.preventDefault(); if (a.pathname + a.hash !== location.pathname + location.hash) history.pushState(null, '', a.pathname + a.hash); ruta();
  });

  // Pide al servidor que ponga al día los canales vencidos, uno por llamada; si alguno cambió (un estreno, por ejemplo), recarga el catálogo sin que el visitante haga nada.
  function refresca(n, hubo) {
    fetch('/api/sync.php').then(function (r) { return r.json(); }).then(function (j) {
      if (j && j.ok && j.k && n < 8) return refresca(n + 1, true);
      if (hubo || (j && j.ok && j.k)) recarga();
    }).catch(function () { if (hubo) recarga(); });
  }
  var arriba = false;
  function recarga() {
    fetch('/api/catalog.php?t=' + Date.now()).then(function (r) { return r.json(); }).then(function (j) {
      if (!j.channels || !j.channels.length) return;
      canales = j.channels; porK = {}; porLista = {}; porVideo = {}; porProx = {}; prepara();
      if (pendV && (porVideo[pendV] || porProx[pendV])) { var pv = pendV; pendV = null; irAviso(pv); return; }
      if (window.APPDATA) { cargaComicos(window.APPDATA); cargaTemporadas(window.APPDATA); cargaShows(window.APPDATA); }
      var r = actual(); if (!r || /^cat=/.test(r)) { var y = arriba ? 0 : scrollY; arriba = false; ruta(); scrollTo(0, y); } // no interrumpe a quien está viendo un video
    }).catch(function () {});
  }
  // Al volver a la app (por ejemplo, tocando un aviso de video nuevo) el catálogo se pone al día solo: antes había que cerrar
  // la app y abrirla otra vez para ver el estreno (Eliam, 2-dic-2026). Si estuvo fuera un rato y está en el inicio o en una
  // sección, sube arriba para que el estreno sea lo primero que se ve. Capacitor avisa con «pause»/«resume»; el navegador, con visibilitychange.
  var fuera = 0, volvio = 0;
  function sale() { if (!fuera) fuera = Date.now(); }
  function vuelve() {
    if (!fuera || Date.now() - volvio < 2000) return;
    var t = Date.now() - fuera; fuera = 0; volvio = Date.now();
    if (t < 30000) return;
    arriba = t >= 120000; recarga(); refresca(0, false);
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden) sale(); else vuelve(); });
  document.addEventListener('pause', sale); document.addEventListener('resume', function () { setTimeout(vuelve, 300); });
  // Tocar un aviso de video nuevo abre ese video (Eliam, 2-dic-2026). La app nativa llama window.mbmAvisoVideo('ID') si ya
  // estaba abierta y, si arrancó por el aviso, la web le pide el video con MbmAvisos.pendiente() en cuanto tiene el catálogo.
  // Si el video todavía no está en el catálogo (recién salido), se recarga primero.
  var pendV = null, cargado = false;
  function irAviso(v) { if (location.hash !== '#v=' + v) location.hash = 'v=' + v; else ruta(); scrollTo(0, 0); }
  window.mbmAvisoVideo = function (v) {
    if (!/^[A-Za-z0-9_-]{6,20}$/.test(v || '')) return false;
    if (cargado && (porVideo[v] || porProx[v])) irAviso(v); else { pendV = v; if (cargado) recarga(); }
    return true;
  };
  function avisoPendiente() {
    if (pendV && (porVideo[pendV] || porProx[pendV])) { var v = pendV; pendV = null; irAviso(v); return; }
    if (pendV) recarga(); // no estaba: se pide el catálogo otra vez (la sincronización de arriba lo pone al día)
    var Av = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.MbmAvisos;
    if (Av && Av.pendiente) Av.pendiente().then(function (r) { if (r && r.v) window.mbmAvisoVideo(r.v); }).catch(function () {});
  }
  try { avisos(); } catch (e) {}
  fetch('/api/catalog.php').then(function (r) { return r.json(); }).then(function (j) {
    canales = j.channels || []; prepara(); ruta(); cargado = true; avisoPendiente();
    var sc = document.createElement('script'); sc.src = HOME + 'data.js'; sc.async = true;
    sc.onload = function () { cargaComicos(window.APPDATA); cargaTemporadas(window.APPDATA); cargaShows(window.APPDATA); listo = true; var r = actual(); if (!r || /^(h=|cat=|l=lrecs-|l=show-)/.test(r)) ruta(); };
    sc.onerror = function () { listo = true; ruta(); };
    document.head.appendChild(sc);
    refresca(0, false);
  }).catch(function () { app.textContent = ''; app.appendChild(el('p', 'vacio g', 'No pudimos cargar los videos ahora mismo. Recarga la página en un momento.')); });
})();
