<?php
// Suscriptores públicos de cada canal, tal como quedaron en la última puesta al día (no llama a YouTube).
require __DIR__ . '/lib.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-cache');
$dir = cec_cache_dir();
$out = [];
if ($dir) foreach (cec_channels() as $c) {
    $f = "$dir/{$c['k']}.v2.json";
    if (is_file($f)) { $j = json_decode(file_get_contents($f), true); if ($j) $out[$c['k']] = ['subs' => $j['subs'] ?? null, 'at' => $j['at'] ?? 0]; }
}
echo json_encode($out);
