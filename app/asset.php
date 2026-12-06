<?php
$assets = [
    'catalog-ui.js' => 'application/javascript; charset=utf-8',
    'catalog-visuals.js' => 'application/javascript; charset=utf-8',
    'catalog-categories.js' => 'application/javascript; charset=utf-8',
    'style.css' => 'text/css; charset=utf-8',
];
$file = $_GET['file'] ?? '';
if (!is_string($file) || !isset($assets[$file])) {
    http_response_code(404);
    exit;
}
header('Cache-Control: no-store');
header('Content-Type: ' . $assets[$file]);
readfile(__DIR__ . '/' . $file);
