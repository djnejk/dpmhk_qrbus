<?php
declare(strict_types=1);

require __DIR__ . '/bootstrap.php';
require __DIR__ . '/proxy.php';

[$uri, $path, $method, $https, $config] = requestContext('desktopUrl');

// The mobile application has its own JSON API and session, separate from desktop.
if (preg_match('~^/api/(?:changeLanguage|settings/getGlobalSettings|(?:auth|requests|sale|sale/charging|rest/[a-z]+)/[a-zA-Z-]+)$~D', $path)) {
    if (!in_array($method, ['GET','POST','PUT'], true)) stopRequest(405);
    echo forward($uri, $method);
    exit;
}
if ($method !== 'GET') stopRequest(405);

// While the real photo loads through getImage, the card template can briefly
// resolve its placeholder as a relative URL. It is not a request for user data.
if (in_array($path, ['/$userPhoto$', '/my-cards-and-tickets/$userPhoto$'], true)) {
    http_response_code(204);
    exit;
}

if (preg_match('~^/(?:index\.html|account(?:/(?:login|registration|password-recovery|password-change/[a-zA-Z0-9_.-]+))?|my-cards-and-tickets|my-profile|my-favourites|shopping-cart|transport-detail|stop/[^/]+(?:/[^/]+)?|qr-code-reader|about-us|finalize|payment-method-password-recovery)?/?$~D', $path)) {
    header('Content-Type: text/html; charset=utf-8');
    $target = match (rtrim($path, '/')) {
        '/shopping-cart' => '/account/cart',
        '/my-profile', '/my-cards-and-tickets', '/account' => '/account',
        '/account/login', '/account/registration', '/account/password-recovery' => rtrim($path, '/'),
        default => '/',
    };
    $switch = deviceSwitch($config, true, $target, $path, $method);
    // QRbus sets the session's currentViewData on the document GET, before
    // getGlobalSettings. Relay the cookies, never the remote HTML or Location.
    if (($path !== '/' || str_contains($uri, '?')) && $path !== '/index.html') {
        // order=1 is a local visual choice, never a confirmation sent to QRbus.
        forward($uri === '/finalize?order=1' ? '/finalize' : $uri, 'GET', true);
    }
    echo injectDeviceCheck(file_get_contents(__DIR__ . '/index.html'), $switch);
    exit;
}

// Serve only packaged assets and the local UI extensions.
$local = ['/css/welcome.css', '/js/welcome.js', '/css/checkout.css', '/js/checkout.js',
    '/favicon.ico', '/ServiceWorker.js'];
if (!in_array($path, $local, true) && !preg_match('~^/(assets|images)/[a-zA-Z0-9_@./-]+$~D', $path)) stopRequest(404);
$file = __DIR__ . $path;
$types = ['js'=>'text/javascript','css'=>'text/css','png'=>'image/png','svg'=>'image/svg+xml',
    'webp'=>'image/webp','jpg'=>'image/jpeg','ico'=>'image/x-icon','woff'=>'font/woff','woff2'=>'font/woff2'];
$type = $types[pathinfo($path, PATHINFO_EXTENSION)] ?? null;
if (!$type || !is_file($file)) stopRequest(404);
header('Content-Type: ' . $type);
if (str_starts_with($path, '/assets/')) header('Cache-Control: private, max-age=86400');
readfile($file);
