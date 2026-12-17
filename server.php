<?php
declare(strict_types=1);
require __DIR__ . '/proxy.php';

function stopRequest(int $code): never {
    http_response_code($code);
    exit;
}

header('Cache-Control: no-store');
header('X-Frame-Options: DENY');
header('X-Content-Type-Options: nosniff');

$configFile = __DIR__ . '/config.php';
if (!is_readable($configFile)) {
    error_log('QRbus: copy config.php.example to config.php and configure the site.');
    stopRequest(500);
}
$config = require $configFile;
$host = $config['host'] ?? null;
$environment = $config['environment'] ?? null;
$https = in_array($_SERVER['HTTPS'] ?? '', ['on', '1'], true);

if ($environment === 'local' && $host === '127.0.0.1') {
    if ($https || !in_array($_SERVER['REMOTE_ADDR'] ?? '', ['127.0.0.1', '::1'], true)) stopRequest(403);
    if ($_SERVER['SERVER_PORT'] != 80) $host .= ':' . $_SERVER['SERVER_PORT'];
    $origin = 'http://' . $host;
} elseif ($environment === 'production' && is_string($host) &&
          filter_var($host, FILTER_VALIDATE_DOMAIN, FILTER_FLAG_HOSTNAME)) {
    if (!$https) stopRequest(403);
    $origin = 'https://' . $host;
} else {
    error_log('QRbus: invalid environment or host in config.php.');
    stopRequest(500);
}

if (($_SERVER['HTTP_HOST'] ?? '') !== $host ||
    ($_SERVER['HTTP_ORIGIN'] ?? $origin) !== $origin ||
    !in_array($_SERVER['HTTP_SEC_FETCH_SITE'] ?? 'none', ['same-origin','none'], true)) stopRequest(403);

$uri = $_SERVER['REQUEST_URI'];
$path = explode('?', $uri, 2)[0];
$method = $_SERVER['REQUEST_METHOD'];
if (!in_array($method, ['GET','POST','DELETE'], true)) stopRequest(405);
if (str_contains($path, '..') || preg_match('/%(?:2e|2f|5c|25)/i', $path)) stopRequest(404);

if (preg_match('~^/(?:(?:account|card|user|ticket|tax)api/[a-zA-Z]+|index/get[a-zA-Z]+|tax/(?:invoice|receipt)/\d+)(?:/[a-zA-Z0-9_%.,+-]*)*$~D', $path)) {
    echo forward($uri, $method);
    exit;
}

$root = __DIR__;
// The original card template briefly uses a placeholder before getImage resolves.
if ($method === 'GET' && in_array($path, ['/$userPhoto$', '/account/$userPhoto$'], true)) {
    http_response_code(204);
    exit;
}
if (preg_match('~^/(?:index\.html|buy|finalize|account(?:/[a-zA-Z0-9_/-]+)?)?$~D', $path)) {
    // Establish a single session before Vue starts concurrent API calls.
    $language = $_COOKIE['qr_language'] ?? 'cs';
    if ($method === 'POST' && $path === '/') {
        parse_str(file_get_contents('php://input'), $fields);
        forward('/', 'POST');
        $language = ($fields['languageid'] ?? '') === '3' ? 'en' : 'cs';
        setcookie('qr_language', $language, ['path'=>'/', 'secure'=>$https, 'samesite'=>'Lax']);
    }
    elseif ($method !== 'GET') stopRequest(405);
    elseif (!isset($_COOKIE['SSID'])) forward('/accountapi/getUId', 'GET');
    header('Content-Type: text/html; charset=utf-8');
    $html = file_get_contents($root . '/index.html');
    if ($language === 'en') {
        $html = strtr($html, ['lang="cs"' => 'lang="en"', "setLocalizationShorthand('cz')" => "setLocalizationShorthand('en')"]);
        $html = str_replace(trim(file_get_contents($root . '/js/cs.js')),
                            trim(file_get_contents($root . '/js/en.js')), $html);
    }
    echo $html;
    exit;
}

if ($method !== 'GET' || !preg_match('~^/(js|shared|fonts|img|css|faceDetectionModels)/[a-zA-Z0-9_./-]+$~D', $path)) stopRequest(404);
if (!is_file($root . $path)) stopRequest(404);
$types = ['js'=>'text/javascript','css'=>'text/css','png'=>'image/png','svg'=>'image/svg+xml',
    'woff'=>'font/woff','ttf'=>'font/ttf','eot'=>'application/vnd.ms-fontobject',
    'woff2'=>'font/woff2','json'=>'application/json',''=>'application/octet-stream'];
header('Content-Type: ' . ($types[pathinfo($path, PATHINFO_EXTENSION)] ?? 'application/octet-stream'));
readfile($root . $path);
