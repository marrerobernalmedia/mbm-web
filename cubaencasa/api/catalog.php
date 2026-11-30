<?php
// Devuelve el catálogo completo ya guardado en el servidor (no llama a YouTube).
require __DIR__ . '/lib.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: public, max-age=900');
$dir = cec_cache_dir();
$out = [];
if ($dir) foreach (cec_channels() as $c) {
    $f = "$dir/{$c['k']}.v2.json";
    if (is_file($f)) { $j = json_decode(file_get_contents($f), true); if ($j) $out[] = $j; }
}
if (!ob_start('ob_gzhandler')) ob_start();
echo json_encode(['channels' => $out], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
