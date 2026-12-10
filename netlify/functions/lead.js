// Netlify Function: приймає заявку з сайту ОК ПК і надсилає її в Telegram.
// Потрібні змінні середовища в Netlify: TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID
// (можна кілька chat id через кому — заявка прийде всім).

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Звідки прийшла заявка (перша частина data-modal / source на сайті)
const WHERE = [
  [/^Перший екран · Замовити дзвінок/, 'Перший екран → кнопка «Замовити дзвінок»'],
  [/^Перший екран/, 'Смуга «Що сталося?» під першим екраном'],
  [/^Послуга/, 'Картка послуги → кнопка «Замовити»'],
  [/^Для бізнесу/, 'Блок «Для бізнесу»'],
  [/^Блекаут/, 'Блок «Блекаут»'],
  [/^Виклик майстра · як працюємо/, 'Блок «Як ми працюємо» → «Викликати майстра»'],
  [/^Форма внизу сторінки|^Форма на сайті/, 'Форма внизу сторінки'],
];

// Що саме потрібно клієнту — зрозумілою мовою
const ITEM = {
  'Замовити дзвінок': 'Передзвонити клієнту (запит дзвінка)',
  'Загальна заявка': 'Загальна заявка — уточнити, що сталося',
  'Виклик майстра': 'Виклик майстра',
};

const handler = async (event) => {
  if (event.httpMethod !== 'POST') return { statusCode: 405, body: 'Method Not Allowed' };
  let data;
  try { data = JSON.parse(event.body || '{}'); } catch { return { statusCode: 400, body: 'Bad JSON' }; }
  if (data.website) return { statusCode: 200, body: JSON.stringify({ ok: true }) }; // honeypot від спаму

  const name = String(data.name || '').trim().slice(0, 80);
  const phone = String(data.phone || '').trim().slice(0, 30);
  const problem = String(data.problem || '').trim().replace(/\s+/g, ' ').slice(0, 500);
  const source = String(data.source || 'Форма внизу сторінки').slice(0, 120);
  const rawItem = String(data.item || '').trim().slice(0, 120) || source.split(' · ').pop();
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 10) return { statusCode: 422, body: JSON.stringify({ ok: false, error: 'phone' }) };

  const { TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID } = process.env;
  if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_CHAT_ID) return { statusCode: 500, body: JSON.stringify({ ok: false, error: 'config' }) };

  const where = (WHERE.find(([re]) => re.test(source)) || [null, source])[1];
  const item = ITEM[rawItem] || rawItem;
  const tel = '+' + (digits.length === 10 ? '38' + digits : digits);
  const time = new Date().toLocaleString('uk-UA', { timeZone: 'Europe/Kyiv', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

  const text = [
    '⚡ <b>ОК ПК · НОВА ЗАЯВКА</b>',
    '',
    `<blockquote>🛠 <b>${esc(item)}</b>${problem ? `\n💬 ${esc(problem)}` : ''}</blockquote>`,
    '',
    `👤 <b>Ім'я:</b> ${esc(name || '— не вказано')}`,
    `📞 <b>Телефон:</b> ${esc(tel)}`,
    `📍 <b>Звідки:</b> ${esc(where)}`,
    `🕒 ${esc(time)}`,
    '',
    '➡️ <b>Передзвоніть клієнту</b>',
  ].join('\n');

  // Кнопки під заявкою (Telegram дозволяє в кнопках лише https/tg-посилання, тому дзвінок — через номер у тексті)
  const reply_markup = {
    inline_keyboard: [
      [{ text: '✅ Взяв у роботу', callback_data: 'take' }],
      [
        { text: '💬 WhatsApp', url: `https://wa.me/${tel.slice(1)}` },
        { text: '✈️ Telegram', url: `https://t.me/${tel}` },
      ],
    ],
  };

  const chats = String(TELEGRAM_CHAT_ID).split(',').map((s) => s.trim()).filter(Boolean);
  const results = await Promise.all(chats.map((chat_id) =>
    fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id, text, parse_mode: 'HTML', disable_web_page_preview: true, reply_markup }),
    }).then((r) => r.ok).catch(() => false)
  ));
  const ok = results.some(Boolean);
  return { statusCode: ok ? 200 : 502, body: JSON.stringify({ ok }) };
};

// Сайт живе на Хостинг Україна (ok-pc.in.ua), а ця функція — на Netlify, тому дозволяємо запити з домену сайту.
const ALLOWED = ['https://ok-pc.in.ua', 'https://www.ok-pc.in.ua'];
exports.handler = async (event) => {
  const origin = (event.headers && (event.headers.origin || event.headers.Origin)) || '';
  const cors = {
    'Access-Control-Allow-Origin': ALLOWED.includes(origin) ? origin : ALLOWED[0],
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Vary': 'Origin',
  };
  if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers: cors, body: '' };
  const r = await handler(event);
  return { ...r, headers: { ...(r.headers || {}), ...cors } };
};
