<?php
// Webhook бота ОК ПК: кнопка «✅ Взяв у роботу» і /start.
// Підключення один раз: відкрити https://ok-pc.in.ua/api/tg-hook.php?setup=<webhook_secret з конфігу>
require __DIR__ . '/_common.php';
$secret = $CFG['webhook_secret'] ?? '';
if (isset($_GET['setup'])) {
  if ($secret === '' || !hash_equals($secret, (string)$_GET['setup'])) out(403, ['ok' => false]);
  [$code, $res] = tg('setWebhook', ['url' => 'https://ok-pc.in.ua/api/tg-hook.php', 'secret_token' => $secret, 'allowed_updates' => ['message', 'callback_query']]);
  out(200, ['telegram' => json_decode($res, true), 'http' => $code]);
}
if ($_SERVER['REQUEST_METHOD'] !== 'POST') out(405, []);
if ($secret === '' || !hash_equals($secret, (string)($_SERVER['HTTP_X_TELEGRAM_BOT_API_SECRET_TOKEN'] ?? ''))) out(403, []);
$upd = json_decode(file_get_contents('php://input'), true) ?: [];
$cq = $upd['callback_query'] ?? null;
if ($cq && ($cq['data'] ?? '') === 'take' && !empty($cq['message'])) {
  $msg = $cq['message'];
  $who = $cq['from']['first_name'] ?? 'майстер';
  $rows = array_values(array_filter($msg['reply_markup']['inline_keyboard'] ?? [], function ($r) {
    foreach ($r as $b) if (($b['callback_data'] ?? '') === 'take') return false; return true; }));
  tg('editMessageReplyMarkup', ['chat_id' => $msg['chat']['id'], 'message_id' => $msg['message_id'], 'reply_markup' => ['inline_keyboard' => $rows]]);
  tg('sendMessage', ['chat_id' => $msg['chat']['id'], 'reply_to_message_id' => $msg['message_id'], 'text' => '✅ <b>В роботі</b> · ' . esc($who) . ' · ' . kyiv('H:i'), 'parse_mode' => 'HTML']);
  tg('answerCallbackQuery', ['callback_query_id' => $cq['id'], 'text' => '✅ Заявку взято в роботу']);
  out(200, []);
}
$t = $upd['message']['text'] ?? '';
if ($t !== '' && preg_match('/^\/(start|id)/', $t)) {
  $cid = $upd['message']['chat']['id'];
  tg('sendMessage', ['chat_id' => $cid, 'text' => "⚡ <b>ОК ПК · заявки</b>\n\nСюди приходитимуть заявки з сайту.\nВаш chat id: <code>$cid</code>", 'parse_mode' => 'HTML']);
}
out(200, []);
