// Netlify Function: приймає заявку з форми і надсилає її в Telegram.
// Потрібні змінні середовища в Netlify: TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID
exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return { statusCode: 405, body: 'Method Not Allowed' };
  let data;
  try { data = JSON.parse(event.body || '{}'); } catch { return { statusCode: 400, body: 'Bad JSON' }; }
  if (data.website) return { statusCode: 200, body: JSON.stringify({ ok: true }) }; // honeypot від спаму
  const name = String(data.name || '').trim().slice(0, 80);
  const phone = String(data.phone || '').trim().slice(0, 30);
  const source = String(data.source || 'Форма на сайті').slice(0, 60);
  if (phone.replace(/\D/g, '').length < 10) return { statusCode: 422, body: JSON.stringify({ ok: false, error: 'phone' }) };
  const { TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID } = process.env;
  if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_CHAT_ID) return { statusCode: 500, body: JSON.stringify({ ok: false, error: 'config' }) };
  const text = `🟢 Нова заявка — ОК ПК\n\n👤 Ім'я: ${name || '—'}\n📞 Телефон: ${phone}\n📍 Джерело: ${source}\n🕒 ${new Date().toLocaleString('uk-UA', { timeZone: 'Europe/Kyiv' })}`;
  const res = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: TELEGRAM_CHAT_ID, text })
  });
  return { statusCode: res.ok ? 200 : 502, body: JSON.stringify({ ok: res.ok }) };
};
