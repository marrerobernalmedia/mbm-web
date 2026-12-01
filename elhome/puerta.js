/* Puerta de la app (Eliam, 30-nov-2026): quien entra al sitio desde el navegador de un teléfono (Android o iPhone)
   va a Cuba en Casa para bajar la app, como hacen Disney+ o Paramount+. No aplica dentro de la app (teléfono o televisor),
   ni a los buscadores ni a las vistas previas de enlaces. Recta Al Pecho NO lleva esta puerta. */
(function () {
  try {
    var u = navigator.userAgent, w = window, d = document;
    if (/bot|crawl|spider|facebookexternalhit|Facebot|WhatsApp\/|Google-|GoogleOther|Mediapartners|Lighthouse|Preview|MBMTV/i.test(u)) return;
    var and = /Android/i.test(u), ios = /iPhone|iPad|iPod/i.test(u);
    if (!and && !ios) return;
    var app = !!w.Capacitor || navigator.standalone === true ||
      (w.matchMedia && matchMedia('(display-mode: standalone)').matches) ||
      d.referrer.indexOf('android-app://com.marrerobernalmedia.elhome') === 0;
    // En iPhone, una vista web sin las señas de un navegador (Safari, Chrome, Firefox, Facebook…) es la app.
    if (ios && !/Safari\/|CriOS|FxiOS|EdgiOS|OPiOS|FBAN|FBAV|Instagram/i.test(u)) app = true;
    // La sesión de la app se recuerda mientras dure, por si una página interna no trae la seña.
    try { if (app) sessionStorage.setItem('eh_app', '1'); else if (sessionStorage.getItem('eh_app') === '1') app = true; } catch (e) {}
    // Eliam, 1-dic-2026: ya no va a la página de la app de El Home sino a Cuba en Casa, la única app que se promociona.
    // Allá, un Android cae en la página para bajar la app; un iPhone ve el sitio hasta que Apple apruebe su app.
    if (!app) location.replace('https://www.cubaencasa.com/');
  } catch (e) {}
})();
