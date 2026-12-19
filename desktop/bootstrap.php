<?php
declare(strict_types=1);

function stopRequest(int $status): never
{
    http_response_code($status);
    exit;
}

function siteConfig(string $otherKey, string $directory = __DIR__): array
{
    $file = $directory . '/config.php';
    if (!is_readable($file)) throw new RuntimeException('Copy config.php.example to config.php first.');
    $config = require $file;
    $env = $config['environment'] ?? null;
    if (!in_array($env, ['local', 'production'], true) || !is_bool($config['autoRedirect'] ?? true)) {
        throw new RuntimeException('Invalid environment or autoRedirect in config.php.');
    }
    foreach (['url', $otherKey] as $key) {
        $url = rtrim($config[$key] ?? '', '/');
        $host = parse_url($url, PHP_URL_HOST);
        $port = parse_url($url, PHP_URL_PORT);
        $scheme = $env === 'local' ? 'http' : 'https';
        if (!$host || !filter_var($host, FILTER_VALIDATE_DOMAIN, FILTER_FLAG_HOSTNAME)
            || ($env === 'local' && !in_array($host, ['127.0.0.1', 'localhost'], true))
            || $port === 0 || $url !== "$scheme://$host" . ($port ? ":$port" : '')) {
            throw new RuntimeException("Invalid $key in config.php. Use an origin without a path.");
        }
        $config[$key] = strtolower($scheme . '://' . $host)
            . ($port && $port !== ($scheme === 'http' ? 80 : 443) ? ":$port" : '');
    }
    if ($config['url'] === $config[$otherKey]) throw new RuntimeException('The two sites need different URLs.');
    $config['otherUrl'] = $config[$otherKey];
    return $config;
}

function requestContext(string $otherKey): array
{
    header('Cache-Control: no-store');
    header('X-Frame-Options: DENY');
    header('X-Content-Type-Options: nosniff');
    header('Referrer-Policy: strict-origin-when-cross-origin');
    try {
        $config = siteConfig($otherKey);
    } catch (Throwable $e) {
        error_log($e->getMessage());
        stopRequest(500);
    }
    $https = in_array($_SERVER['HTTPS'] ?? '', ['on', '1'], true);
    $origin = ($https ? 'https://' : 'http://') . strtolower($_SERVER['HTTP_HOST'] ?? '');
    if ($origin !== $config['url'] || ($_SERVER['HTTP_ORIGIN'] ?? $origin) !== $origin) stopRequest(403);
    if ($config['environment'] === 'local'
        && (!in_array($_SERVER['REMOTE_ADDR'] ?? '', ['127.0.0.1', '::1'], true)
            || (parse_url($origin, PHP_URL_PORT) ?? 80) !== (int) $_SERVER['SERVER_PORT'])) stopRequest(403);

    $uri = $_SERVER['REQUEST_URI'];
    $path = explode('?', $uri, 2)[0];
    if ($path === '/index.php') $path = '/';
    if (str_contains($path, '..') || preg_match('/%(?:2e|2f|5c|25)/i', $path)) stopRequest(404);
    $method = $_SERVER['REQUEST_METHOD'];
    $allowed = $otherKey === 'desktopUrl' ? ['GET', 'POST', 'PUT'] : ['GET', 'POST', 'DELETE'];
    if (!in_array($method, $allowed, true)) stopRequest(405);
    $navigation = $method === 'GET' && ($_SERVER['HTTP_SEC_FETCH_DEST'] ?? '') === 'document'
        && !preg_match('~^/(?:api|index|[a-z]+api|tax)/~', $path);
    if (!$navigation && !in_array($_SERVER['HTTP_SEC_FETCH_SITE'] ?? 'none', ['same-origin', 'none'], true)) {
        stopRequest(403);
    }
    return [$uri, $path, $method, $https, $config];
}

// Only navigate to a known route. Never forward query parameters or POST bodies.
function deviceSwitch(array $config, bool $mobileSite, string $target, string $path, string $method): string
{
    if (!($config['autoRedirect'] ?? true) || $method !== 'GET'
        || preg_match('~^/(?:finalize|buy|account/password-change|payment-method-password-recovery)(?:/|$)~', $path)) {
        return '';
    }
    $ua = $_SERVER['HTTP_USER_AGENT'] ?? '';
    $mobile = ($_SERVER['HTTP_SEC_CH_UA_MOBILE'] ?? '') === '?1'
        || preg_match('~Android|iPhone|iPad|iPod|Mobile|IEMobile|Opera Mini~i', $ua);
    $destination = $config['otherUrl'] . $target;
    // iPadOS can send the same user agent as macOS. Check touch support on both sites.
    if (!$mobile && str_contains($ua, 'Macintosh')) {
        $expected = $mobileSite ? 'true' : 'false';
        $url = json_encode($destination, JSON_HEX_TAG | JSON_THROW_ON_ERROR);
        return "<script>if ((navigator.maxTouchPoints > 1) !== $expected) location.replace($url)</script>";
    }
    if ($mobile !== $mobileSite) {
        header('Location: ' . $destination, true, 302);
        exit;
    }
    return '';
}

function injectDeviceCheck(string $html, string $script): string
{
    return $script === '' ? $html : str_replace('<head>', '<head>' . $script, $html);
}
