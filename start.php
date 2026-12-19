<?php
declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

require __DIR__ . '/desktop/bootstrap.php';
$servers = [];
try {
    if (!extension_loaded('curl')) throw new RuntimeException('Enable the PHP cURL extension.');
    $sites = [];
    foreach (['desktop' => 'mobileUrl', 'mobile' => 'desktopUrl'] as $name => $otherKey) {
        $directory = __DIR__ . "/$name";
        $file = "$directory/config.php";
        if (!file_exists($file) && !copy("$file.example", $file)) {
            throw new RuntimeException("Cannot create $name/config.php");
        }
        $sites[$name] = siteConfig($otherKey, $directory);
        if ($sites[$name]['environment'] !== 'local') throw new RuntimeException('Use local mode for the launcher.');
    }
    if ($sites['desktop']['otherUrl'] !== $sites['mobile']['url']
        || $sites['mobile']['otherUrl'] !== $sites['desktop']['url']) {
        throw new RuntimeException('Check both config.php files. The links must point to the other site.');
    }
    foreach ($sites as $name => $config) {
        $url = $config['url'];
        $address = substr($url, strlen('http://'));
        if (!parse_url($url, PHP_URL_PORT)) $address .= ':80';
        $test = @stream_socket_server("tcp://$address", $errno, $error);
        if (!$test) throw new RuntimeException("Cannot listen on $address ($error)");
        fclose($test);
        $process = proc_open([PHP_BINARY, '-d', 'enable_post_data_reading=0', '-d', 'display_errors=0',
            '-S', $address, 'index.php'], [STDIN, STDOUT, STDERR], $pipes, __DIR__ . "/$name");
        if (!$process) throw new RuntimeException("Cannot start $name");
        $servers[$name] = $process;
        echo "$name  $url/", PHP_EOL;
    }
    echo "Press Ctrl+C to stop both servers.", PHP_EOL;
    while (true) {
        usleep(500000);
        foreach ($servers as $name => $process) {
            if (!proc_get_status($process)['running']) throw new RuntimeException("$name stopped.");
        }
    }
} catch (Throwable $e) {
    fwrite(STDERR, $e->getMessage() . PHP_EOL);
} finally {
    foreach ($servers as $process) {
        if (proc_get_status($process)['running']) proc_terminate($process);
        proc_close($process);
    }
}
exit(1);
