<?php
// Refresca UN canal por llamada (el más viejo), como mucho una vez cada 3 horas por canal.
// Con ?k=<canal> (larisa, recta, elhome…) refresca ESE canal ya, si su copia tiene más de 10 minutos: se usa justo después de un estreno.
require __DIR__ . '/lib.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
@set_time_limit(300);
@ignore_user_abort(true);

$home = cec_home();
$dir = cec_cache_dir();
if (!$home || !$dir) { echo '{"ok":false,"e":"config"}'; exit; }
require $home . '/cubaencasa-config.php';
if (!defined('YT_API_KEY') || YT_API_KEY === '') { echo '{"ok":false,"e":"key"}'; exit; }

const CEC_MAX_AGE = 10800; // 3 h
const CEC_MIN_FORZADO = 600; // 10 min
const CEC_DESDE = 1796066879; // copias anteriores a esta fecha se rehacen (ahora guardan la hora programada de los estrenos que aún no salen)

// Los estrenos de la red salen a la 1:00 PM de Las Vegas (desde el 19-dic-2026): de 1 a 3 PM la copia vale solo 20 minutos, para que el estreno entre enseguida.
$hora = (int)(new DateTime('now', new DateTimeZone('America/Los_Angeles')))->format('Gi');
$vigencia = ($hora >= 1300 && $hora < 1500) ? 1200 : CEC_MAX_AGE;

$pick = null; $oldest = PHP_INT_MAX;
foreach (cec_channels() as $c) {
    $f = "$dir/{$c['k']}.v2.json";
    $t = is_file($f) ? filemtime($f) : 0;
    if (time() - $t < $vigencia && $t >= CEC_DESDE) continue;
    if ($t < $oldest) { $oldest = $t; $pick = $c; }
}
// Un estreno programado cuya hora ya llegó: su canal se refresca enseguida (cada 2 minutos como mucho, durante una hora),
// para que entre al catálogo y salga su aviso sin esperar a que venza la copia.
$prox = is_file("$dir/estrenos.json") ? (json_decode((string)@file_get_contents("$dir/estrenos.json"), true) ?: []) : [];
foreach (cec_channels() as $c) foreach ($prox[$c['k']] ?? [] as $ts) {
    $f = "$dir/{$c['k']}.v2.json";
    if (time() >= $ts && time() - $ts < 3600 && is_file($f) && filemtime($f) < $ts + 3600 && time() - filemtime($f) >= 120) { $pick = $c; break 2; }
}
$pedido = isset($_GET['k']) ? preg_replace('/[^a-z]/', '', (string)$_GET['k']) : '';
if ($pedido !== '') foreach (cec_channels() as $c) if ($c['k'] === $pedido) {
    $f = "$dir/{$c['k']}.v2.json";
    if (!is_file($f) || time() - filemtime($f) >= CEC_MIN_FORZADO) $pick = $c;
}
if (!$pick) { echo '{"ok":true,"fresh":true}'; exit; }

$lock = fopen("$dir/sync.lock", 'c');
if (!$lock || !flock($lock, LOCK_EX | LOCK_NB)) { echo '{"ok":true,"busy":true}'; exit; }

function yt($path, $params) {
    $params['key'] = YT_API_KEY;
    $u = 'https://www.googleapis.com/youtube/v3/' . $path . '?' . http_build_query($params);
    $ctx = stream_context_create(['http' => ['ignore_errors' => true, 'timeout' => 25]]);
    $r = @file_get_contents($u, false, $ctx);
    $j = $r === false ? null : json_decode($r, true);
    if (!is_array($j)) throw new Exception('fetch');
    if (isset($j['error'])) throw new Exception('api: ' . ($j['error']['errors'][0]['reason'] ?? 'error'));
    return $j;
}

function yt_items($playlistId) {
    $out = []; $tok = null;
    do {
        $p = ['part' => 'snippet,status', 'playlistId' => $playlistId, 'maxResults' => 50];
        if ($tok) $p['pageToken'] = $tok;
        $j = yt('playlistItems', $p);
        foreach ($j['items'] ?? [] as $it) {
            if (($it['status']['privacyStatus'] ?? '') !== 'public') continue;
            $id = $it['snippet']['resourceId']['videoId'] ?? null;
            if (!$id) continue;
            $out[$id] = ['t' => $it['snippet']['title'] ?? '', 'd' => substr($it['snippet']['publishedAt'] ?? '', 0, 10)];
        }
        $tok = $j['nextPageToken'] ?? null;
    } while ($tok);
    return $out;
}

// Aviso al teléfono (OneSignal) por cada video nuevo de la red. La clave REST vive en cubaencasa-config.php
// (define('ONESIGNAL_REST_KEY', '...')); sin ella no se manda nada. Un video se avisa una sola vez: los ya vistos
// quedan anotados en avisos.json. La primera vez de cada canal solo se anota lo que hay, sin avisar.
const CEC_FUERA = ['QMOQSeB9fxw', 'PyKSABWuxoY']; // spots promocionales del canal: públicos en YouTube, fuera del sitio y de las apps (Eliam, 30-nov y 6-dic-2026)
const CEC_ONESIGNAL_APP = 'e8d128a3-bb05-4595-9c6e-f6cbce8c2985';
function cec_avisar($dir, $pick, $titulo, $videos) {
    if ($pick['cat'] === 'trailers') return 0;
    $f = "$dir/avisos.json";
    $reg = is_file($f) ? (json_decode((string)@file_get_contents($f), true) ?: []) : [];
    $primera = !isset($reg[$pick['k']]);
    $vistos = $reg[$pick['k']] ?? [];
    $vert = is_file("$dir/verticales.json") ? (json_decode((string)@file_get_contents("$dir/verticales.json"), true) ?: []) : [];
    $min = ($pick['cat'] === 'chamaquitos' || $pick['cat'] === 'musica') ? 60 : 180; // los cortos no se avisan
    $n = 0;
    foreach ($videos as $id => $v) {
        if (isset($vistos[$id])) continue;
        if (!empty($v['p']) || !isset($v['s'])) continue;         // estreno que aún no sale: se mira en la próxima pasada
        // Mientras un estreno está corriendo, YouTube da duración 0 (pasó el 1-dic-2026: se anotó como «corto» y no se avisó).
        // Un estreno en curso se avisa ya; un video normal sin duración todavía se mira en la próxima pasada.
        $enCurso = $v['s'] === 0 && !empty($v['e']);
        if ($v['s'] === 0 && !$enCurso) continue;
        // Los cortos NUNCA se anuncian en ninguna app (Eliam, 18-dic-2026: un Short de Cuba en Casa salió como notificación).
        // Fuera todo lo vertical (9x16) o con #Shorts; si un video de 3 min o menos todavía no tiene su formato comprobado, se espera a la próxima pasada.
        if (!$enCurso && $v['s'] <= 180 && !isset($vert[$id])) continue;
        if (!empty($v['vt']) || !empty($vert[$id]) || preg_match('/#shorts?\b/i', (string)($v['t'] ?? ''))) { $vistos[$id] = 1; continue; }
        $vistos[$id] = 1;
        if ($primera || (!$enCurso && $v['s'] <= $min)) continue;
        if (strtotime($v['d'] ?? '') < time() - 2 * 86400) continue; // solo lo recién salido
        if (!defined('ONESIGNAL_REST_KEY') || ONESIGNAL_REST_KEY === '' || $n >= 2) continue;
        $cuerpo = [
            'app_id' => CEC_ONESIGNAL_APP, 'target_channel' => 'push', 'included_segments' => ['Total Subscriptions'],
            'headings' => ['en' => 'Nuevo en ' . $titulo, 'es' => 'Nuevo en ' . $titulo],
            'contents' => ['en' => $v['t'], 'es' => $v['t']],
            'big_picture' => "https://i.ytimg.com/vi/$id/hqdefault.jpg", 'ios_attachments' => ['foto' => "https://i.ytimg.com/vi/$id/hqdefault.jpg"],
            'data' => ['v' => $id],
        ];
        // Karaoke de Chamaquitos: sección nueva para los más pequeños, con su propio aviso (Eliam, 2-dic-2026).
        if (preg_match('/karaoke/i', $v['t'])) {
            $cuerpo['headings'] = ['en' => '🎤 Nuevo: Karaoke de Chamaquitos', 'es' => '🎤 Nuevo: Karaoke de Chamaquitos'];
            $can = trim(preg_split('/[🎤|]/u', $v['t'])[0]);
            $cuerpo['contents'] = ['en' => "Canta con tus hijos las canciones que cantaste cuando eras niño. Hoy: $can", 'es' => "Canta con tus hijos las canciones que cantaste cuando eras niño. Hoy: $can"];
        }
        $ctx = stream_context_create(['http' => ['method' => 'POST', 'ignore_errors' => true, 'timeout' => 20,
            'header' => "Content-Type: application/json; charset=utf-8\r\nAuthorization: Key " . ONESIGNAL_REST_KEY . "\r\n",
            'content' => json_encode($cuerpo, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)]]);
        @file_get_contents('https://api.onesignal.com/notifications?c=push', false, $ctx);
        $n++;
    }
    $reg[$pick['k']] = $vistos;
    @file_put_contents("$f.tmp", json_encode($reg)); @rename("$f.tmp", $f);
    return $n;
}

function iso_seconds($d) {
    if (!preg_match('/^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/', $d, $m)) return 0;
    return ((int)($m[1] ?? 0)) * 86400 + ((int)($m[2] ?? 0)) * 3600 + ((int)($m[3] ?? 0)) * 60 + (int)($m[4] ?? 0);
}

try {
    $q = ['part' => 'snippet,contentDetails,statistics', 'maxResults' => 1];
    if (!empty($pick['id'])) $q['id'] = $pick['id']; else $q['forHandle'] = $pick['handle'];
    $ch = yt('channels', $q)['items'][0] ?? null;
    if (!$ch) throw new Exception('canal');
    $cid = $ch['id'];
    // Un canal recién vaciado (Cuba en Casa nuevo, 21-dic-2026) no tiene lista de subidas: queda con 0 videos en vez de dejar la copia vieja.
    try { $videos = yt_items($ch['contentDetails']['relatedPlaylists']['uploads']); }
    catch (Exception $e) { if (strpos($e->getMessage(), 'playlistNotFound') === false) throw $e; $videos = []; }

    $lists = []; $tok = null;
    do {
        $p = ['part' => 'snippet,contentDetails', 'channelId' => $cid, 'maxResults' => 50];
        if ($tok) $p['pageToken'] = $tok;
        $j = yt('playlists', $p);
        foreach ($j['items'] ?? [] as $pl) {
            if (($pl['contentDetails']['itemCount'] ?? 0) < 1) continue;
            $items = yt_items($pl['id']);
            if (!$items) continue;
            foreach ($items as $id => $v) if (!isset($videos[$id])) $videos[$id] = $v;
            $th = $pl['snippet']['thumbnails'] ?? [];
            $img = '';
            foreach (['maxres', 'standard', 'high', 'medium'] as $q) if (!empty($th[$q]['url'])) { $img = $th[$q]['url']; break; }
            $lists[] = ['id' => $pl['id'], 't' => $pl['snippet']['title'] ?? '', 'i' => $img, 'v' => array_keys($items)];
        }
        $tok = $j['nextPageToken'] ?? null;
    } while ($tok);

    // Videos que están públicos en YouTube pero no van en el sitio ni en la app (Eliam, 30-nov-2026: el spot de presentación del canal).
    foreach (CEC_FUERA as $id) unset($videos[$id]);

    foreach (array_chunk(array_keys($videos), 50) as $chunk) {
        $j = yt('videos', ['part' => 'snippet,contentDetails,statistics,liveStreamingDetails', 'id' => implode(',', $chunk), 'maxResults' => 50]);
        foreach ($j['items'] ?? [] as $v) {
            $videos[$v['id']]['s'] = iso_seconds($v['contentDetails']['duration'] ?? '');
            $videos[$v['id']]['n'] = (int)($v['statistics']['viewCount'] ?? 0);
            $cuando = $v['liveStreamingDetails']['actualStartTime'] ?? ($v['snippet']['publishedAt'] ?? '');
            if ($cuando) $videos[$v['id']]['d'] = $cuando; // fecha y hora del estreno, para ordenar bien dos videos del mismo día
            if (!empty($v['liveStreamingDetails'])) $videos[$v['id']]['e'] = 1; // fue una transmisión en vivo
            if (!empty($v['liveStreamingDetails']) && empty($v['liveStreamingDetails']['actualStartTime'])) {
                $videos[$v['id']]['p'] = 1; // estreno programado que aún no empieza
                if (!empty($v['liveStreamingDetails']['scheduledStartTime'])) $videos[$v['id']]['ps'] = $v['liveStreamingDetails']['scheduledStartTime'];
            }
        }
    }

    // Videos verticales (9x16, formato Short): se marcan en TODOS los canales para que nunca salgan en Lo Más Visto ni en
    // ninguna fila de la app (Eliam, 30-nov-2026 para tráilers; 18-dic-2026 para todos los canales, diga o no #Shorts).
    // YouTube no lo dice en sus datos; su ficha pública del video (oEmbed) sí: alto mayor que ancho = vertical. Se pregunta una sola vez por video,
    // primero los más cortos (ahí están los Shorts), hasta 90 por pasada.
    {
        $fv = "$dir/verticales.json";
        $vert = is_file($fv) ? (json_decode((string)@file_get_contents($fv), true) ?: []) : [];
        $nuevos = 0;
        uasort($videos, function ($a, $b) { return ($a['s'] ?? 0) <=> ($b['s'] ?? 0); });
        foreach ($videos as $id => $v) {
            if (!isset($vert[$id]) && $nuevos < 90) {
                $nuevos++;
                $r = @file_get_contents('https://www.youtube.com/oembed?format=json&url=' . rawurlencode('https://www.youtube.com/shorts/' . $id), false, stream_context_create(['http' => ['ignore_errors' => true, 'timeout' => 6]]));
                $o = $r === false ? null : json_decode($r, true);
                if (is_array($o) && !empty($o['width']) && !empty($o['height'])) $vert[$id] = $o['height'] > $o['width'] ? 1 : 0; // si no respondió, se reintenta en la próxima pasada
            }
            if (!empty($vert[$id])) $videos[$id]['vt'] = 1;
        }
        if ($nuevos) { @file_put_contents("$fv.tmp", json_encode($vert)); @rename("$fv.tmp", $fv); }
    }

    $data = [
        'k' => $pick['k'], 'id' => $cid, 'cat' => $pick['cat'], 'sub' => $pick['sub'],
        'title' => $ch['snippet']['title'] ?? $pick['sub'],
        'handle' => $ch['snippet']['customUrl'] ?? '',
        'subs' => (int)($ch['statistics']['subscriberCount'] ?? 0), // suscriptores públicos (YouTube los redondea pasados los 1,000)
        'at' => time(), 'lists' => $lists, 'videos' => $videos,
    ];
    $tmp = "$dir/{$pick['k']}.v2.json.tmp";
    file_put_contents($tmp, json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
    rename($tmp, "$dir/{$pick['k']}.v2.json");
    $horas = [];
    foreach ($videos as $v) if (!empty($v['p']) && !empty($v['ps']) && ($ts = strtotime($v['ps']))) $horas[] = $ts;
    $prox[$pick['k']] = $horas;
    @file_put_contents("$dir/estrenos.json.tmp", json_encode($prox)); @rename("$dir/estrenos.json.tmp", "$dir/estrenos.json");
    $avisados = cec_avisar($dir, $pick, $data['title'], $videos);
    echo json_encode(['ok' => true, 'k' => $pick['k'], 'videos' => count($videos), 'lists' => count($lists), 'avisos' => $avisados]);
} catch (Exception $e) {
    // Si falla, se deja la copia anterior y se reintenta en media hora.
    if (is_file("$dir/{$pick['k']}.v2.json")) @touch("$dir/{$pick['k']}.v2.json", time()); // cuenta como recién intentado; vuelve a probar cuando venza su vigencia
    echo json_encode(['ok' => false, 'k' => $pick['k'], 'e' => $e->getMessage()]);
}
flock($lock, LOCK_UN);
