<!doctype html>
<html <?php language_attributes(); ?>>
<head>
<meta charset="<?php bloginfo('charset'); ?>">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<?php wp_head(); ?>
<?php if (is_front_page() || preg_match('#^/en/?$#', (string) parse_url($_SERVER['REQUEST_URI'] ?? '', PHP_URL_PATH))) : ?><script src="https://s3.amazonaws.com/vonageclick2callme/click2callme.js?version=v1" c2cmKey="dmq10aFDG29Db9WC57GhgWY7EedaWz5f7or%2BNiWHlFtFD4%2FFgdPktS9wcP6CJ2AXDkJLUkTIkmImrRVuwjxoEQ%3D%3D" c2cmCompanyName="Marrero%20Bernal%20and%20Associates" c2cmLinkType="click-to-call-orange"></script><?php endif; ?>
</head>
<body <?php body_class(); ?>>
<?php wp_body_open(); ?>
<div class="appb" id="appb" hidden><img src="/app/icons/icon-192.png" alt="" width="44" height="44"><div class="t"><b>App de Marrero Bernal</b><span>Seguros, taxes y trámites. Gratis.</span></div><a class="go" id="appgo" href="https://www.marrerobernal.com/download/?de=sitio">Abrir la app</a><button class="x" type="button" id="appx" aria-label="Cerrar">×</button></div>
<script>(function(){var b=document.getElementById('appb'),u=navigator.userAgent;try{if(Date.now()-(+localStorage.getItem('mba_appb_x')||0)<7*864e5)return}catch(e){}
if(/MarreroBernalApp|wv\)/.test(u))return;
if(/iPhone|iPad|iPod/.test(u)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1))document.getElementById('appgo').href='https://apps.apple.com/app/marrero-bernal/id6836433486';
else if(/Android/.test(u))document.getElementById('appgo').href='https://play.google.com/store/apps/details?id=com.marrerobernal.app&referrer='+encodeURIComponent('utm_source=sitio&utm_medium=barra');
b.hidden=false;document.getElementById('appx').onclick=function(){try{localStorage.setItem('mba_appb_x',Date.now())}catch(e){}b.remove()};})();</script>


<div class="topbar">
  <div class="wrap">
    <span>📞 <a href="tel:+18888772583">888-877-2583</a> <small style="opacity:.75">(888-87-SALUD)</small></span>
    <span class="hide-m">💬 <a href="https://wa.me/18888772583">WhatsApp 888-877-2583</a></span>
    <span class="hide-m">🕘 Lun–Vie 9:00 AM – 5:00 PM</span>
    <span class="hide-m">📍 3455 W Craig Rd, Ste D, North Las Vegas</span>
    <span class="sp"></span>
    <span class="lang" role="group" aria-label="Idioma / Language"><a href="<?php echo esc_url(home_url('/')); ?>" hreflang="es" data-lang="es" class="on" title="Español"><svg viewBox="0 0 30 20" width="22" height="15" aria-hidden="true"><rect width="30" height="20" fill="#c60b1e"/><rect y="5" width="30" height="10" fill="#ffc400"/></svg><b>ES</b></a><a href="<?php echo esc_url(home_url('/en/')); ?>" hreflang="en" data-lang="en" title="English"><svg viewBox="0 0 38 20" width="22" height="15" aria-hidden="true"><rect width="38" height="20" fill="#fff"/><g fill="#b22234"><rect width="38" height="1.54"/><rect y="3.08" width="38" height="1.54"/><rect y="6.15" width="38" height="1.54"/><rect y="9.23" width="38" height="1.54"/><rect y="12.31" width="38" height="1.54"/><rect y="15.38" width="38" height="1.54"/><rect y="18.46" width="38" height="1.54"/></g><rect width="15.2" height="10.77" fill="#3c3b6e"/></svg><b>EN</b></a></span>
  </div>
</div>

<header>
  <div class="wrap nav">
    <a class="logo" href="<?php echo esc_url(home_url('/')); ?>"><img src="<?php echo esc_url(get_theme_file_uri('img/logo-es-dark.svg')); ?>" alt="Marrero Bernal & Asociados"></a>
    <ul>
      <li><a href="#personal">Personal</a></li>
      <li><a href="#negocios">Negocios</a></li>
      <li><a href="#medicare">Medicare</a></li>
      <li><a href="#nosotros">Quiénes somos</a></li>
      <li><a href="#contacto">Contacto</a></li>
    </ul>
    <div class="cta">
      <a class="btn btn-ghost" href="https://marrerobernal.securefilepro.com/portal/#/login" target="_blank" rel="noopener"><span class="l">Acceso de clientes</span><span class="s">🔐 Clientes</span></a>
      <a class="btn btn-ghost" href="https://55a7805c-ea2c-4f0e-951b-1aa3c932e857.paylinks.godaddy.com" target="_blank" rel="noopener"><span class="l">Pagar en línea</span><span class="s">💳 Pagar</span></a>
      <a class="btn btn-acc" href="#cotizar">Cotizar en línea</a>
    </div>
  </div>
</header>

