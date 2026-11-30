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
const CEC_DESDE = 1796013252; // copias anteriores a esta fecha se rehacen (ahora guardan la fecha y hora exactas del estreno)

// Los estrenos de la red salen a las 8:00 AM de Las Vegas: de 8 a 10 la copia vale solo 20 minutos, para que el estreno entre enseguida.
$hora = (int)(new DateTime('now', new DateTimeZone('America/Los_Angeles')))->format('Gi');
$vigencia = ($hora >= 800 && $hora < 1000) ? 1200 : CEC_MAX_AGE;

$pick = null; $oldest = PHP_INT_MAX;
foreach (cec_channels() as $c) {
    $f = "$dir/{$c['k']}.v2.json";
    $t = is_file($f) ? filemtime($f) : 0;
    if (time() - $t < $vigencia && $t >= CEC_DESDE) continue;
    if ($t < $oldest) { $oldest = $t; $pick = $c; }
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
    $videos = yt_items($ch['contentDetails']['relatedPlaylists']['uploads']);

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

    foreach (array_chunk(array_keys($videos), 50) as $chunk) {
        $j = yt('videos', ['part' => 'snippet,contentDetails,statistics,liveStreamingDetails', 'id' => implode(',', $chunk), 'maxResults' => 50]);
        foreach ($j['items'] ?? [] as $v) {
            $videos[$v['id']]['s'] = iso_seconds($v['contentDetails']['duration'] ?? '');
            $videos[$v['id']]['n'] = (int)($v['statistics']['viewCount'] ?? 0);
            $cuando = $v['liveStreamingDetails']['actualStartTime'] ?? ($v['snippet']['publishedAt'] ?? '');
            if ($cuando) $videos[$v['id']]['d'] = $cuando; // fecha y hora del estreno, para ordenar bien dos videos del mismo día
            if (!empty($v['liveStreamingDetails'])) $videos[$v['id']]['e'] = 1; // fue una transmisión en vivo
        }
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
    echo json_encode(['ok' => true, 'k' => $pick['k'], 'videos' => count($videos), 'lists' => count($lists)]);
} catch (Exception $e) {
    // Si falla, se deja la copia anterior y se reintenta en media hora.
    if (is_file("$dir/{$pick['k']}.v2.json")) @touch("$dir/{$pick['k']}.v2.json", time()); // cuenta como recién intentado; vuelve a probar cuando venza su vigencia
    echo json_encode(['ok' => false, 'k' => $pick['k'], 'e' => $e->getMessage()]);
}
flock($lock, LOCK_UN);
