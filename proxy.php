<?php
declare(strict_types=1);

// Only these reads are safe to replay. QRbus uses POST for settings and GET for logout.
function retryableRead(string $method, string $path): bool
{
    if ($method === 'POST') return $path === '/accountapi/getGlobalSettings';
    return $method === 'GET' && (
        in_array($path, ['/accountapi/getUId', '/accountapi/getCountries',
            '/accountapi/getLanguages', '/userapi/getAccountDetail'], true)
        || str_starts_with($path, '/index/get')
    );
}

function forward(string $uri, string $method): string
{
    $path = explode('?', $uri, 2)[0];
    $ch = curl_init('https://dpmhk.qrbus.me' . $uri);
    $headers = ['Accept: ' . ($_SERVER['HTTP_ACCEPT'] ?? '*/*')];
    if (isset($_SERVER['HTTP_X_REQUESTED_WITH'])) $headers[] = 'X-Requested-With: XMLHttpRequest';
    if (isset($_COOKIE['SSID'])) curl_setopt($ch, CURLOPT_COOKIE, 'SSID=' . rawurlencode($_COOKIE['SSID']));
    if ($method === 'POST') {
        $headers[] = 'Content-Type: ' . ($_SERVER['CONTENT_TYPE'] ?? 'application/x-www-form-urlencoded');
        curl_setopt($ch, CURLOPT_POSTFIELDS, file_get_contents('php://input'));
    }
    if (PHP_OS_FAMILY === 'Windows') curl_setopt($ch, CURLOPT_SSL_OPTIONS, CURLSSLOPT_NATIVE_CA);
    curl_setopt_array($ch, [
        CURLOPT_CUSTOMREQUEST => $method, CURLOPT_HTTPHEADER => $headers,
        CURLOPT_RETURNTRANSFER => true, CURLOPT_ENCODING => '', CURLOPT_HEADER => true,
        CURLOPT_CONNECTTIMEOUT => 15, CURLOPT_TIMEOUT => 90,
    ]);

    // Do not send headers (especially Set-Cookie) from a failed attempt.
    for ($attempt = 1; ; $attempt++) {
        $response = curl_exec($ch);
        $status = curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
        $errno = curl_errno($ch);
        if ($response !== false && $status < 400) break;

        // No query, card number, request body or credentials in diagnostics.
        $route = implode('/', array_slice(explode('/', $path), 0, 3));
        error_log("QRbus $method $route HTTP=$status curl=$errno attempt=$attempt");
        $temporary = in_array($status, [502, 503, 504], true) ||
            in_array($errno, [CURLE_COULDNT_RESOLVE_HOST, CURLE_COULDNT_CONNECT,
                CURLE_OPERATION_TIMEDOUT, CURLE_GOT_NOTHING, CURLE_RECV_ERROR, CURLE_PARTIAL_FILE], true);
        if ($attempt >= 2 || !$temporary || !retryableRead($method, $path) || connection_aborted()) break;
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
        if (preg_match('/^Set-Cookie: SSID=([^;\s]*)/i', $line, $match)) {
            setcookie('SSID', $match[1], [
                'path' => '/', 'httponly' => true, 'samesite' => 'Lax',
                'secure' => in_array($_SERVER['HTTPS'] ?? '', ['on', '1'], true),
            ]);
        } elseif (preg_match('/^(Content-Type|Content-Disposition|Location):/i', $line)) {
            header($line);
        }
    }
    http_response_code($status);
    return substr($response, $size);
}
