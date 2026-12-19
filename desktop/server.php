<?php
declare(strict_types=1);

require __DIR__ . '/bootstrap.php';
require __DIR__ . '/proxy.php';

[$uri, $path, $method, $https, $config] = requestContext('mobileUrl');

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
    $target = match (rtrim($path, '/')) {
        '/account/cart' => '/shopping-cart',
        '/account' => '/my-profile',
        '/account/login', '/account/registration', '/account/password-recovery' => rtrim($path, '/'),
        default => '/',
    };
    $switch = deviceSwitch($config, false, $target, $path, $method);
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
    echo injectDeviceCheck($html, $switch);
    exit;
}

if ($method !== 'GET' || !preg_match('~^/(js|shared|fonts|img|css|faceDetectionModels)/[a-zA-Z0-9_./-]+$~D', $path)) stopRequest(404);
if (!is_file($root . $path)) stopRequest(404);
$types = ['js'=>'text/javascript','css'=>'text/css','png'=>'image/png','svg'=>'image/svg+xml',
    'woff'=>'font/woff','ttf'=>'font/ttf','eot'=>'application/vnd.ms-fontobject',
    'woff2'=>'font/woff2','json'=>'application/json',''=>'application/octet-stream'];
header('Content-Type: ' . ($types[pathinfo($path, PATHINFO_EXTENSION)] ?? 'application/octet-stream'));
readfile($root . $path);
