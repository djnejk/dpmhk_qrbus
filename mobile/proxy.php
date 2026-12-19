<?php
declare(strict_types=1);

// Browsers share cookies between ports. Only relay the current backend's cookies.
function upstreamCookies(): string
{
    $cookies = [];
    foreach ($_COOKIE as $key => $value) {
        if (!is_string($value) || !preg_match('/^qrm_((?:[a-f0-9]{2})+)$/D', (string) $key, $matches)) continue;
        $name = hex2bin($matches[1]);
        if (preg_match('/^[a-zA-Z0-9_.-]+$/D', $name)) $cookies[] = $name . '=' . rawurlencode($value);
    }
    return implode('; ', $cookies);
}

function relayCookie(string $line): void
{
    if (!preg_match('/^Set-Cookie: *([a-zA-Z0-9_.-]+)=([^;\s]*)/i', $line, $match)) return;
    $name = 'qrm_' . bin2hex($match[1]);
    $expires = 0;
    if (preg_match('/; *Max-Age=(-?\d+)/i', $line, $age)) {
        $expires = time() + (int) $age[1];
    } elseif (preg_match('/; *Expires=([^;]+)/i', $line, $date)) {
        $expires = strtotime($date[1]) ?: 0;
    }
    setcookie($name, rawurldecode($match[2]), [
        'expires' => $expires, 'path' => '/', 'httponly' => true, 'samesite' => 'Lax',
        'secure' => in_array($_SERVER['HTTPS'] ?? '', ['on', '1'], true),
    ]);
}

// Only these reads are safe to replay.
function retryableRead(string $method, string $path): bool
{
    return $method === 'POST' && in_array($path, [
        '/api/settings/getGlobalSettings', '/api/rest/cards/getCountries',
        '/api/rest/rtdwebglobal/getElements',
    ], true);
}

function forward(string $uri, string $method, bool $initializeView = false): string
{
    $path = explode('?', $uri, 2)[0];
    $read = retryableRead($method, $path);
    $backend = 'https://m.dpmhk.qrbus.me';
    $ch = curl_init($backend . $uri);
    $headers = ['Accept: ' . ($_SERVER['HTTP_ACCEPT'] ?? '*/*')];
    if (isset($_SERVER['HTTP_X_REQUESTED_WITH'])) $headers[] = 'X-Requested-With: XMLHttpRequest';
    if (isset($_SERVER['HTTP_ACCEPT_LANGUAGE'])) $headers[] = 'Accept-Language: ' . $_SERVER['HTTP_ACCEPT_LANGUAGE'];
    $cookies = upstreamCookies();
    if ($cookies !== '') curl_setopt($ch, CURLOPT_COOKIE, $cookies);
    if ($method === 'POST' || $method === 'PUT') {
        $headers[] = 'Content-Type: ' . ($_SERVER['CONTENT_TYPE'] ?? 'application/x-www-form-urlencoded');
        curl_setopt($ch, CURLOPT_POSTFIELDS, file_get_contents('php://input'));
    }
    if (PHP_OS_FAMILY === 'Windows') curl_setopt($ch, CURLOPT_SSL_OPTIONS, CURLSSLOPT_NATIVE_CA);
    curl_setopt_array($ch, [
        CURLOPT_CUSTOMREQUEST => $method, CURLOPT_HTTPHEADER => $headers,
        CURLOPT_RETURNTRANSFER => true, CURLOPT_ENCODING => '', CURLOPT_HEADER => true,
        CURLOPT_CONNECTTIMEOUT => $initializeView ? 5 : 15,
        CURLOPT_TIMEOUT => $initializeView ? 12 : ($read ? 20 : 90),
    ]);

    // Do not send headers (especially Set-Cookie) from a failed attempt.
    for ($attempt = 1; ; $attempt++) {
        $response = curl_exec($ch);
        $status = curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
        $errno = curl_errno($ch);
        if ($response !== false && $status < 400) break;

        // No query, card number, request body or credentials in diagnostics.
        $route = $initializeView ? 'view' : implode('/', array_slice(explode('/', $path), 0, 3));
        error_log("QRbus $method $route HTTP=$status curl=$errno attempt=$attempt");
        $temporary = in_array($status, [500, 502, 503, 504], true) ||
            in_array($errno, [CURLE_COULDNT_RESOLVE_HOST, CURLE_COULDNT_CONNECT,
                CURLE_OPERATION_TIMEDOUT, CURLE_GOT_NOTHING, CURLE_RECV_ERROR, CURLE_PARTIAL_FILE], true);
        if ($attempt >= 2 || !$temporary || !$read || connection_aborted()) break;
        usleep(250000);
    }
    if ($response === false) {
        http_response_code(502);
        header("X-QRbus-Curl-Error: $errno");
        header('Content-Type: application/json');
        exit('{"error":"QRbus unavailable"}');
    }

    $size = curl_getinfo($ch, CURLINFO_HEADER_SIZE);
    foreach (explode("\r\n", substr($response, 0, $size)) as $line) {
        if (stripos($line, 'Set-Cookie:') === 0) {
            relayCookie($line);
        } elseif (!$initializeView && preg_match('/^(Content-Type|Content-Disposition|Location):/i', $line)) {
            header($line);
        }
    }
    if ($initializeView) {
        if ($status < 200 || $status >= 400) stopRequest($status === 404 ? 404 : 502);
        return '';
    }
    http_response_code($status);
    return substr($response, $size);
}
