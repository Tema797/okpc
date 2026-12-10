<?php
// Приймає заявку з форми сайту ОК ПК і надсилає її в Telegram.
require __DIR__ . '/_common.php';
if ($_SERVER['REQUEST_METHOD'] !== 'POST') out(405, ['ok' => false]);
$data = json_decode(file_get_contents('php://input'), true);
if (!is_array($data)) out(400, ['ok' => false, 'error' => 'json']);
if (!empty($data['website'])) out(200, ['ok' => true]); // honeypot

$cut = fn($v, $n) => mb_substr(trim((string)($v ?? '')), 0, $n);
$name = $cut($data['name'] ?? '', 80);
$phone = $cut($data['phone'] ?? '', 30);
$problem = mb_substr(preg_replace('/\s+/u', ' ', trim((string)($data['problem'] ?? ''))), 0, 500);
$source = $cut($data['source'] ?? 'Форма внизу сторінки', 120);
$rawItem = $cut($data['item'] ?? '', 120);
if ($rawItem === '') { $p = explode(' · ', $source); $rawItem = end($p); }
$digits = preg_replace('/\D/', '', $phone);
if (strlen($digits) < 10) out(422, ['ok' => false, 'error' => 'phone']);
if (empty($CFG['bot_token']) || empty($CFG['chat_id'])) out(500, ['ok' => false, 'error' => 'config']);

$WHERE = [
  ['/^Перший екран · Замовити дзвінок/u', 'Перший екран → кнопка «Замовити дзвінок»'],
  ['/^Перший екран/u', 'Смуга «Що сталося?» під першим екраном'],
  ['/^Послуга/u', 'Картка послуги → кнопка «Замовити»'],
  ['/^Для бізнесу/u', 'Блок «Для бізнесу»'],
  ['/^Блекаут/u', 'Блок «Блекаут»'],
  ['/^Виклик майстра · як працюємо/u', 'Блок «Як ми працюємо» → «Викликати майстра»'],
  ['/^Форма внизу сторінки|^Форма на сайті/u', 'Форма внизу сторінки'],
];
$ITEM = ['Замовити дзвінок' => 'Передзвонити клієнту (запит дзвінка)', 'Загальна заявка' => 'Загальна заявка — уточнити, що сталося', 'Виклик майстра' => 'Виклик майстра'];
$where = $source; foreach ($WHERE as [$re, $txt]) if (preg_match($re, $source)) { $where = $txt; break; }
$item = $ITEM[$rawItem] ?? $rawItem;
$tel = '+' . (strlen($digits) === 10 ? '38' . $digits : $digits);

$text = implode("\n", [
  '⚡ <b>ОК ПК · НОВА ЗАЯВКА</b>', '',
  '<blockquote>🛠 <b>' . esc($item) . '</b>' . ($problem !== '' ? "\n💬 " . esc($problem) : '') . '</blockquote>', '',
  "👤 <b>Ім'я:</b> " . esc($name !== '' ? $name : '— не вказано'),
  '📞 <b>Телефон:</b> ' . esc($tel),
  '📍 <b>Звідки:</b> ' . esc($where),
  '🕒 ' . kyiv('d.m, H:i'), '',
  '➡️ <b>Передзвоніть клієнту</b>',
]);
$markup = ['inline_keyboard' => [
  [['text' => '✅ Взяв у роботу', 'callback_data' => 'take']],
  [['text' => '💬 WhatsApp', 'url' => 'https://wa.me/' . substr($tel, 1)], ['text' => '✈️ Telegram', 'url' => 'https://t.me/' . $tel]],
]];
$ok = false;
foreach (array_filter(array_map('trim', explode(',', (string)$CFG['chat_id']))) as $chat) {
  [$code] = tg('sendMessage', ['chat_id' => $chat, 'text' => $text, 'parse_mode' => 'HTML', 'disable_web_page_preview' => true, 'reply_markup' => $markup]);
  if ($code === 200) $ok = true;
}
out($ok ? 200 : 502, ['ok' => $ok]);
