<?php
// Спільне для заявок і бота. Секрети лежать поза папкою сайту: /home/okpc/okpc-config.php
$cfgFile = dirname(__DIR__, 2) . '/../okpc-config.php';
if (!is_file($cfgFile)) $cfgFile = '/home/okpc/okpc-config.php';
$CFG = is_file($cfgFile) ? require $cfgFile : [];
function tg($method, $body) {
  global $CFG;
  $ch = curl_init('https://api.telegram.org/bot' . ($CFG['bot_token'] ?? '') . '/' . $method);
  curl_setopt_array($ch, [CURLOPT_POST => true, CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 10,
    CURLOPT_HTTPHEADER => ['Content-Type: application/json'], CURLOPT_POSTFIELDS => json_encode($body, JSON_UNESCAPED_UNICODE)]);
  $res = curl_exec($ch); $code = curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
  return [$code, $res];
}
function out($code, $arr) { http_response_code($code); header('Content-Type: application/json; charset=utf-8'); echo json_encode($arr, JSON_UNESCAPED_UNICODE); exit; }
function esc($s) { return htmlspecialchars((string)$s, ENT_NOQUOTES, 'UTF-8'); }
function kyiv($fmt) { $d = new DateTime('now', new DateTimeZone('Europe/Kyiv')); return $d->format($fmt); }
