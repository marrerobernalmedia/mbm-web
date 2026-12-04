<?php
// Últimos videos largos del canal Cuba en Casa para la fila «Lo último que salió en la red» de marrerobernalmedia.com.
// Lee la caché que ya guarda sync.php (no llama a YouTube). Formato igual a los data.js: {vid:{id:{f:"AAAA-MM-DD",t:"título"}}}.
require __DIR__ . '/lib.php';
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Cache-Control: public, max-age=600');
$dir = cec_cache_dir();
$vid = [];
$f = $dir ? "$dir/cubaencasa.v2.json" : '';
if ($f && is_file($f)) {
    $j = json_decode((string)file_get_contents($f), true);
    $tz = new DateTimeZone('America/Los_Angeles');
    foreach (($j['videos'] ?? []) as $id => $v) {
        if (empty($v['d']) || (int)($v['s'] ?? 0) < 90) continue; // fuera los Shorts
        $d = new DateTime($v['d']); $d->setTimezone($tz);
        $t = preg_replace('/\s*\|\s*Cuba en Casa\s*$/u', '', (string)($v['t'] ?? ''));
        $vid[$id] = ['f' => $d->format('Y-m-d'), 't' => $t];
    }
}
uasort($vid, function ($a, $b) { return strcmp($b['f'], $a['f']); });
echo json_encode(['vid' => array_slice($vid, 0, 12, true)], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
