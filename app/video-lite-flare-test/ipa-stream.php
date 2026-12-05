<?php
declare(strict_types=1);

function streamVideoIpa($file, int $size, string $method, string $filename = 'VideoLite.ipa'): void
{
    $start = 0;
    $end = $size - 1;
    $range = $_SERVER['HTTP_RANGE'] ?? '';
    header('Accept-Ranges: bytes');
    if ($range !== '') {
        if (!preg_match('/\Abytes=([0-9]{0,20})-([0-9]{0,20})\z/', trim($range), $match)
            || ($match[1] === '' && (int) $match[2] < 1)) {
            header('Content-Range: bytes */' . $size);
            http_response_code(416);
            exit;
        }
        if ($match[1] === '') {
            $start = max(0, $size - (int) $match[2]);
        } else {
            $start = (int) $match[1];
            if ($match[2] !== '') $end = min($end, (int) $match[2]);
        }
        if ($start > $end) {
            header('Content-Range: bytes */' . $size);
            http_response_code(416);
            exit;
        }
        header("Content-Range: bytes $start-$end/" . $size);
        http_response_code(206);
    }

    ini_set('zlib.output_compression', '0');
    while (ob_get_level() > 0) {
        if (!ob_end_clean()) break;
    }
    header('Content-Type: application/octet-stream');
    header('Content-Disposition: attachment; filename="' . $filename . '"');
    header('Content-Length: ' . ($end - $start + 1));
    if ($method === 'GET') {
        fseek($file, $start);
        $left = $end - $start + 1;
        while ($left > 0 && !connection_aborted()) {
            $data = fread($file, min($left, 1024 * 1024));
            if ($data === false || $data === '') break;
            echo $data;
            $left -= strlen($data);
        }
    }
    fclose($file);
}
