<?php get_header(); $live = recta_live();
$latest = get_posts(['numberposts' => 4, 'post_status' => 'publish']);
$lead = $latest[0] ?? null; $side = array_slice($latest, 1, 3);
$shown = [];
?>
<main class="wrap">
<div class="cecb" id="cecb" hidden><img src="<?php echo esc_url(get_theme_file_uri('img/cubaencasa-app.png')); ?>" alt="Cuba en Casa" width="58" height="58"><div class="t"><b>⚾ Sigue Recto a la Casa</b><span>Recta es el cuarto de la pelota. <strong>CUBA EN CASA</strong> es la casa entera: pelota, humor, música, animados y documentales. En 4K y gratis.</span></div><a class="go" id="cecgo" href="https://www.cubaencasa.com/" target="_blank" rel="noopener">Entrar a la Casa</a><button class="x" type="button" id="cecx" aria-label="Cerrar">×</button></div>
<script>(function(){var b=document.getElementById('cecb'),u=navigator.userAgent;try{if(Date.now()-(+localStorage.getItem('cec_banner_x')||0)<7*864e5)return}catch(e){}
if(/iPhone|iPad|iPod/.test(u))document.getElementById('cecgo').href='https://apps.apple.com/us/app/cuba-en-casa/id6840876891';
else if(/Android/.test(u))document.getElementById('cecgo').href='https://play.google.com/store/apps/details?id=com.marrerobernalmedia.cubaencasa&referrer='+encodeURIComponent('utm_source=rectaweb&utm_medium=banner');
b.hidden=false;document.getElementById('cecx').onclick=function(){try{localStorage.setItem('cec_banner_x',Date.now())}catch(e){}b.remove()};})();</script>
<?php
// Portada (Eliam, 1-dic-2026): carrusel con los últimos estrenos, como El Home y Cuba en Casa. El más nuevo sale primero;
// los demás vienen de live.json («ultimos»). No se anuncian estrenos futuros.
[$eLast] = recta_estrenos(); $car = []; $vistos = [];
foreach (array_merge($eLast ? [$eLast] : [], $live['ultimos'] ?? []) as $e) {
  if (empty($e['id']) || isset($vistos[$e['id']])) continue; $vistos[$e['id']] = 1; $car[] = $e; if (count($car) >= 5) break;
}
if ($car): $fl = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>'; ?>
<section class="car" id="car" aria-label="Últimos estrenos en YouTube">
 <div class="car-h"><h2>Últimos estrenos</h2><?php if (count($car) > 1): ?><div class="car-nav"><button type="button" class="i" aria-label="Anterior"><?php echo $fl; ?></button><button type="button" class="d" aria-label="Siguiente"><?php echo $fl; ?></button></div><?php endif; ?></div>
 <div class="slides">
<?php foreach ($car as $k => $e): $u = 'https://youtu.be/' . $e['id']; ?>
  <article class="cs<?php echo $k ? '' : ' on'; ?>">
   <a class="th" href="<?php echo esc_url($u); ?>" target="_blank" rel="noopener"><img src="https://i.ytimg.com/vi/<?php echo esc_attr($e['id']); ?>/maxresdefault.jpg" onerror="this.onerror=null;this.src='https://i.ytimg.com/vi/<?php echo esc_attr($e['id']); ?>/hqdefault.jpg'" alt="<?php echo esc_attr($e['guest'] ?? ''); ?>"<?php echo $k ? ' loading="lazy"' : ' fetchpriority="high"'; ?>><span class="pl">▶</span></a>
   <div class="tx"><?php if (!$k): ?><span class="kicker">Último estreno</span><?php endif; ?><b><?php echo esc_html($e['guest'] ?? ''); ?></b><span class="t"><?php echo esc_html($e['title'] ?? ''); ?></span>
   <p class="acts"><a class="btn" href="<?php echo esc_url($u); ?>" target="_blank" rel="noopener">▶ Ver la entrevista</a></p></div>
  </article>
<?php endforeach; ?>
 </div>
<?php if (count($car) > 1): ?>
 <div class="dots"><?php foreach ($car as $k => $e): ?><button type="button" data-k="<?php echo (int) $k; ?>" aria-label="Estreno <?php echo (int) $k + 1; ?>"<?php echo $k ? '' : ' class="on"'; ?>></button><?php endforeach; ?></div>
 <script>(function(){var c=document.getElementById('car');if(!c)return;var s=c.querySelectorAll('.cs'),d=c.querySelectorAll('.dots button'),k=0,x0=null;
 function ir(n){k=(n+s.length)%s.length;for(var i=0;i<s.length;i++){s[i].classList.toggle('on',i===k);d[i].classList.toggle('on',i===k)}}
 c.addEventListener('click',function(e){var b=e.target.closest('.dots button'),f=e.target.closest('.car-nav button');if(b)ir(+b.dataset.k);else if(f)ir(k+(f.classList.contains('i')?-1:1))});
 c.addEventListener('touchstart',function(e){x0=e.touches[0].clientX},{passive:true});
 c.addEventListener('touchend',function(e){if(x0===null)return;var dx=e.changedTouches[0].clientX-x0;x0=null;if(Math.abs(dx)>45)ir(k+(dx<0?1:-1))},{passive:true});
 setInterval(function(){if(document.hidden||c.matches(':hover'))return;ir(k+1)},7000);})();</script>
<?php endif; ?>
</section>
<?php endif; ?>
<?php if ($lead): [$serie, $slink] = recta_post_serie($lead->ID); $shown[] = $lead->ID; ?>
<section class="hero">
 <a class="big" href="<?php echo esc_url(get_permalink($lead)); ?>"><img src="<?php echo esc_url(get_the_post_thumbnail_url($lead, 'recta-hero') ?: get_theme_file_uri('img/portada.jpg')); ?>" alt="" loading="lazy"><div class="txt"><span class="kicker"><?php echo esc_html($serie); ?></span><h1><?php echo esc_html(get_the_title($lead)); ?></h1><p><?php echo esc_html(recta_excerpt($lead, 32)); ?></p></div></a>
 <aside class="side"><h3>Lo último</h3>
 <?php foreach ($side as $p): [$serie] = recta_post_serie($p->ID); $shown[] = $p->ID; ?>
  <a class="mini" href="<?php echo esc_url(get_permalink($p)); ?>"><img src="<?php echo esc_url(get_the_post_thumbnail_url($p, 'thumbnail') ?: get_theme_file_uri('img/portada.jpg')); ?>" alt="" loading="lazy"><span><small><?php echo esc_html($serie); ?></small><b><?php echo esc_html(get_the_title($p)); ?></b></span></a>
 <?php endforeach; ?>
 </aside>
</section>
<?php endif; ?>

<?php foreach (recta_series() as $slug => $s): $cat = get_category_by_slug($slug); if (!$cat) continue;
  $ps = get_posts(['numberposts' => 4, 'category' => $cat->term_id, 'post_status' => 'publish']); if (!$ps) continue; ?>
<section class="sec" id="<?php echo esc_attr($slug); ?>"><div class="sec-h"><h2><?php echo esc_html($s[0]); ?></h2><p><?php echo esc_html($s[1]); ?></p><a href="<?php echo esc_url(get_category_link($cat)); ?>">Ver todos →</a></div>
<?php if ($slug === 'la-hipocresia-en-el-beisbol' && !empty($live['mitos'])): ?>
<div class="mitos" style="margin-bottom:18px"><?php foreach ($live['mitos'] as $m): ?><div class="mito"><div class="q"><?php echo esc_html($m[0]); ?></div><p><?php echo esc_html($m[1]); ?></p><a href="https://youtu.be/<?php echo esc_attr($m[2]); ?>" target="_blank" rel="noopener">Escúchalo de su boca →</a></div><?php endforeach; ?></div>
<?php endif; ?>
<div class="grid"><?php foreach ($ps as $p) recta_card($p); ?></div></section>
<?php endforeach; ?>
<section class="app-band" id="app">
 <img src="<?php echo esc_url(get_theme_file_uri('img/app-icon.png')); ?>" alt="App Recta al Pecho" width="120" height="120" loading="lazy">
 <div>
  <small>App gratis · muy pronto en Google TV</small><h2>Lleva Recta al Pecho en tu teléfono, y muy pronto en tu televisor</h2>
  <p>Cada entrevista, cada estreno y los avisos, sin buscar en YouTube. Y muy pronto, en la pantalla grande de la sala.</p>
  <div class="app-btns">
   <a class="b1" href="https://play.google.com/store/apps/details?id=com.marrerobernalmedia.recta" target="_blank" rel="noopener">Android · Bájala en Google Play</a>
   <a class="b2" href="https://marrerobernalmedia.com/recta/" target="_blank" rel="noopener">Abrir la app en el navegador</a>
  </div>
  <div class="tv-box"><strong>📺 Muy pronto en Google TV y Android TV</strong><span>La app para televisores está en la última revisión de Google. Cuando salga, en el televisor entrarás a <b>Apps</b> o <b>Google Play</b>, buscarás <b>«Recta Al Pecho»</b> y la instalarás. Funcionará con Google TV, Chromecast con Google TV y televisores Android TV (Sony, TCL, Hisense, Philips y otros).</span></div>
  <p class="nota">iPhone: abre <a href="https://marrerobernalmedia.com/recta/" target="_blank" rel="noopener">marrerobernalmedia.com/recta</a> en Safari, toca Compartir y luego "Agregar a inicio". Muy pronto en App Store.</p>
 </div>
</section>
<section class="sec autores-strip"><div class="sec-h"><h2>Nuestros autores</h2><p>Periodistas y narradores que escriben en Recta al Pecho.</p><a href="<?php echo esc_url(home_url('/nuestros-autores/')); ?>">Conócelos →</a></div>
<div class="autores"><?php foreach (recta_autores() as $a) echo recta_autor_card($a, 80); ?></div></section>
</main>
<?php get_footer();
