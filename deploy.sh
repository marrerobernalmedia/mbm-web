#!/bin/bash
# Despliegue de las apps MBM: lo llama el cron de cPanel cada 5 minutos.
# Baja los cambios del repositorio y los copia a la carpeta real del sitio,
# sin tocar nunca las claves (*-config.js / *-config.php) ni la carpeta opiniones/.
set -e
REPO=$HOME/repositories/mbm-web
DEST=$HOME/public_html/marrerobernalmedia.com
cd "$REPO"
git pull -q origin main
EXC="--exclude=*-config.js --exclude=*-config.php --exclude=opiniones/ --exclude=.git"
rsync -a $EXC elhome/ "$DEST/elhome/"
rsync -a $EXC recta/  "$DEST/recta/"
# Maquetas de rediseño de los sitios (solo para revisión de Eliam)
[ -d maquetas ] && rsync -a --delete --exclude=build.py --exclude=frames/out maquetas/ "$DEST/maquetas/"
# Tema propio de rectaalpecho.com (themes/recta) → wp-content/themes/recta del sitio
RECTA=$HOME/public_html/rectaalpecho
[ -d themes/recta ] && [ -d "$RECTA/wp-content/themes" ] && rsync -a --delete themes/recta/ "$RECTA/wp-content/themes/recta/"
# Tema propio de marrerobernal.com (themes/mba) → wp-content/themes/mba del dominio primario (public_html)
MBA=$HOME/public_html
[ -d themes/mba ] && [ -d "$MBA/wp-content/themes" ] && rsync -a --delete themes/mba/ "$MBA/wp-content/themes/mba/"
# App de Marrero Bernal & Associates (mba-app) → marrerobernal.com/app/ y su enlace con la app Android
[ -d mba-app ] && mkdir -p "$MBA/app" && rsync -a --delete mba-app/ "$MBA/app/"
# Página corta para bajar la app: marrerobernal.com/download (y /bajar, la misma página)
[ -d mba-bajar ] && mkdir -p "$MBA/bajar" && rsync -a --delete mba-bajar/ "$MBA/bajar/"
[ -d mba-bajar ] && mkdir -p "$MBA/download" && rsync -a --delete mba-bajar/ "$MBA/download/"
[ -f .well-known/assetlinks-mba.json ] && mkdir -p "$MBA/.well-known" && cp .well-known/assetlinks-mba.json "$MBA/.well-known/assetlinks.json"
# Tema propio de marrerobernalmedia.com (themes/mbm) → wp-content/themes/mbm del mismo DEST
[ -d themes/mbm ] && [ -d "$DEST/wp-content/themes" ] && rsync -a --delete themes/mbm/ "$DEST/wp-content/themes/mbm/"
# Enlace del sitio con las apps Android (assetlinks): va en la raíz del sitio
mkdir -p "$DEST/.well-known" && cp .well-known/assetlinks.json "$DEST/.well-known/assetlinks.json"
# Archivos sueltos de la raíz de marrerobernalmedia.com (verificaciones, etc.)
[ -d root ] && cp root/* "$DEST/"
# Sitio de Chamaquitos (personajes y videoclips): vista previa en marrerobernalmedia.com/chamaquitos/
# y, cuando exista la carpeta del dominio en el servidor, en chamaquitos.com. Los videoclips salen de root/chamaquitos-estrenos.js.
if [ -d chamaquitos ]; then
  rsync -a --delete $EXC chamaquitos/ "$DEST/chamaquitos/" && cp root/chamaquitos-estrenos.js "$DEST/chamaquitos/"
  for D in "$HOME/public_html/chamaquitos.com" "$HOME/chamaquitos.com"; do
    [ -d "$D" ] && rsync -a --delete --exclude=.well-known --exclude=cgi-bin $EXC chamaquitos/ "$D/" && cp root/chamaquitos-estrenos.js "$D/"
  done
fi
# Archivos sueltos de la raíz de rectaalpecho.com (verificación de Search Console, etc.)
[ -d root_recta ] && [ -d "$HOME/public_html/rectaalpecho" ] && cp root_recta/* "$HOME/public_html/rectaalpecho/"
# Straight 2D Chest (www.straight2dchest.com, sitio en inglés generado por tools/build_s2d.js).
# Vista previa en marrerobernalmedia.com/s2d/ y, cuando exista la carpeta del dominio adicional, en el dominio.
[ -d s2d ] && rsync -a --delete $EXC s2d/ "$DEST/s2d/"
for D in "$HOME/public_html/straight2dchest.com" "$HOME/straight2dchest.com"; do
  [ -d s2d ] && [ -d "$D" ] && rsync -a --delete --exclude=.well-known --exclude=cgi-bin $EXC s2d/ "$D/"
done
# Cuba en Casa (www.cubaencasa.com, landing del portal). Vista previa en marrerobernalmedia.com/cubaencasa/
# y, cuando exista la carpeta del dominio adicional en el servidor, en el dominio.
[ -d cubaencasa ] && rsync -a --delete $EXC cubaencasa/ "$DEST/cubaencasa/"
for D in "$HOME/public_html/cubaencasa.com" "$HOME/cubaencasa.com"; do
  [ -d cubaencasa ] && [ -d "$D" ] && rsync -a --delete --exclude=.well-known --exclude=cgi-bin $EXC cubaencasa/ "$D/"
  # Enlace del sitio con la app de Android de Cuba en Casa (Play Console → Vínculos directos, 7-dic-2026)
  [ -d "$D" ] && [ -f .well-known/assetlinks-cec.json ] && mkdir -p "$D/.well-known" && cp .well-known/assetlinks-cec.json "$D/.well-known/assetlinks.json"
done
# Avisos de estreno (OneSignal): se mandan desde aquí cada 5 minutos, así no dependen de otro cron.
# avisos.php no repite un aviso ya enviado (lo anota en opiniones/avisos_enviados.json) y no manda nada antes de las 8:00 AM LV.
# El resultado de la última corrida queda en <app>/avisos-estado.txt (sin claves) para poder revisarlo desde fuera.
PHP=""
for P in /usr/local/bin/php /usr/bin/php /opt/cpanel/ea-php82/root/usr/bin/php /opt/cpanel/ea-php81/root/usr/bin/php "$(command -v php 2>/dev/null)"; do
  [ -n "$P" ] && [ -x "$P" ] && { PHP="$P"; break; }
done
for A in elhome recta; do
  [ -f "$DEST/$A/avisos.php" ] || continue
  if [ -n "$PHP" ]; then
    OUT=$(cd "$DEST/$A" && "$PHP" avisos.php 2>&1 | tail -n 5) || true
  else
    OUT="No encontré php en el servidor"
  fi
  { TZ=America/Los_Angeles date '+%Y-%m-%d %H:%M:%S'; echo "$OUT" | head -c 500; echo; } > "$DEST/$A/avisos-estado.txt" 2>/dev/null || true
done
# Cuba en Casa: pone al día el catálogo (un canal por corrida) y manda el aviso de cada video nuevo, cada 5 minutos,
# sin depender de que alguien visite el sitio. El resultado de la última corrida queda en sync-estado.txt (sin claves).
# De 8:00 a 8:19 AM LV (hora de los estrenos) pasa por TODOS los canales en cada corrida, forzando cada uno con k=<canal>
# (sync.php solo lo rehace si su copia tiene más de 10 minutos). Va por línea de comandos: no pasa por la protección anti-bots.
for D in "$HOME/public_html/cubaencasa.com" "$HOME/cubaencasa.com"; do
  [ -f "$D/api/sync.php" ] || continue
  HM=$(TZ=America/Los_Angeles date '+%H%M'); HOY=$(TZ=America/Los_Angeles date '+%Y-%m-%d')
  # Barrido especial de las 9:00 (Eliam, 16-dic-2026): el vie 18-dic el especial #100 de La Risa dura 1 h y el estreno
  # mundial de Si de Cuero (canal cuero) sale a las 9:00 AM LV. Ese día se repite el barrido de 9:00 a 9:19.
  BARRE=0
  [ "$HM" -ge 800 ] && [ "$HM" -lt 820 ] && BARRE=1
  [ "$HOY" = "2026-12-18" ] && [ "$HM" -ge 900 ] && [ "$HM" -lt 920 ] && BARRE=1
  if [ -n "$PHP" ] && [ "$BARRE" = 1 ]; then
    OUT=""
    for K in larisa cuero lacosa recta chamaquitos cubaencasa mbm; do
      R=$(cd "$D/api" && "$PHP" -r '$_GET["k"]=$argv[1]; require "sync.php";' "$K" 2>&1 | tail -n 1) || true
      OUT="$OUT$K: $(echo "$R" | head -c 80)
"
    done
  elif [ -n "$PHP" ]; then
    OUT=$(cd "$D/api" && "$PHP" sync.php 2>&1 | tail -n 3) || true
  else
    OUT="No encontré php en el servidor"
  fi
  { TZ=America/Los_Angeles date '+%Y-%m-%d %H:%M:%S'; echo "$OUT" | head -c 900; echo; } > "$D/sync-estado.txt" 2>/dev/null || true
  break
done
