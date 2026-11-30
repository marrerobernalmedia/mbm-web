<?php
// Cuba en Casa — catálogo de la red leído de la YouTube Data API.
// La clave vive fuera del sitio, en cubaencasa-config.php (nunca en el repositorio).

function cec_home() {
    $d = __DIR__;
    for ($i = 0; $i < 7; $i++) {
        if (is_file($d . '/cubaencasa-config.php')) return $d;
        $d = dirname($d);
    }
    return null;
}

function cec_cache_dir() {
    $h = cec_home();
    if (!$h) return null;
    $c = $h . '/cubaencasa-cache';
    if (!is_dir($c)) @mkdir($c, 0755, true);
    return $c;
}

// Canales de la red: clave interna, id o handle, categoría y subcategoría del sitio.
function cec_channels() {
    return [
        ['k' => 'cubaencasa', 'handle' => '@CubaenCasa', 'cat' => 'musica', 'sub' => 'Cuba en Casa'],
        ['k' => 'larisa', 'id' => 'UC5kBXpuyCjoLKV8MhJlG2Gw', 'cat' => 'humor', 'sub' => 'La Risa es Cosa Seria'],
        ['k' => 'elhome', 'id' => 'UCItBxtE_Ky-C7Q3IfvC5ZMg', 'cat' => 'humor', 'sub' => 'El Home de la Risa'],
        ['k' => 'lacosa', 'id' => 'UCsLPvvD_UDgwo91eeUOZUSQ', 'cat' => 'humor', 'sub' => 'La Cosa Es De Risa'],
        ['k' => 'welcome', 'id' => 'UCtf5fq1TdwirbFswJfZSWCA', 'cat' => 'humor', 'sub' => 'Welcome to Apagonia'],
        ['k' => 'recta', 'id' => 'UC0qVV5AwJR2L8vPlQjhatJw', 'cat' => 'deportes', 'sub' => 'Béisbol · Recta Al Pecho'],
        ['k' => 'chamaquitos', 'handle' => '@chamaquitotv', 'cat' => 'chamaquitos', 'sub' => 'Chamaquitos'],
        ['k' => 'mbm', 'id' => 'UCzryrrYbJ1H8BrXWBkD_GwQ', 'cat' => 'trailers', 'sub' => 'Marrero Bernal Media'],
    ];
}
