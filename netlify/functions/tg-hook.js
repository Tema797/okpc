// Netlify Function: webhook бота ОК ПК. Обробляє кнопку «✅ Взяв у роботу» під заявкою.
// Підключення (один раз після деплою):
//   https://api.telegram.org/bot<TOKEN>/setWebhook?url=https://<сайт>/.netlify/functions/tg-hook&secret_token=<TELEGRAM_WEBHOOK_SECRET>
// Змінні: TELEGRAM_BOT_TOKEN, TELEGRAM_WEBHOOK_SECRET (будь-який довгий випадковий рядок).

const api = (method, body) =>
  fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return { statusCode: 405, body: '' };
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;

  // Одноразове підключення вебхука: POST з заголовком x-setup-key = TELEGRAM_WEBHOOK_SECRET
  const setupKey = event.headers['x-setup-key'];
  if (setupKey) {
    if (!secret || setupKey !== secret) return { statusCode: 403, body: '' };
    const url = `https://${event.headers.host}/.netlify/functions/tg-hook`;
    const r = await api('setWebhook', { url, secret_token: secret, allowed_updates: ['message', 'callback_query'] });
    return { statusCode: 200, body: JSON.stringify(await r.json()) };
  }

  const got = event.headers['x-telegram-bot-api-secret-token'];
  if (!secret || got !== secret) return { statusCode: 403, body: '' };

  let upd;
  try { upd = JSON.parse(event.body || '{}'); } catch { return { statusCode: 200, body: '' }; }

  const cq = upd.callback_query;
  if (cq && cq.data === 'take' && cq.message) {
    const who = cq.from.first_name || 'майстер';
    const time = new Date().toLocaleString('uk-UA', { timeZone: 'Europe/Kyiv', hour: '2-digit', minute: '2-digit' });
    const msg = cq.message;
    // Залишаємо кнопки WhatsApp/Telegram, прибираємо «Взяв у роботу»
    const rows = (msg.reply_markup?.inline_keyboard || []).filter((r) => !r.some((b) => b.callback_data === 'take'));
    await api('editMessageReplyMarkup', { chat_id: msg.chat.id, message_id: msg.message_id, reply_markup: { inline_keyboard: rows } });
    await api('sendMessage', {
      chat_id: msg.chat.id,
      reply_to_message_id: msg.message_id,
      text: `✅ <b>В роботі</b> · ${who} · ${time}`,
      parse_mode: 'HTML',
    });
    await api('answerCallbackQuery', { callback_query_id: cq.id, text: '✅ Заявку взято в роботу' });
    return { statusCode: 200, body: '' };
  }

  if (upd.message && /^\/start|^\/id/.test(upd.message.text || '')) {
    await api('sendMessage', {
      chat_id: upd.message.chat.id,
      text: `⚡ <b>ОК ПК · заявки</b>\n\nСюди приходитимуть заявки з сайту.\nВаш chat id: <code>${upd.message.chat.id}</code>`,
      parse_mode: 'HTML',
    });
  }
  return { statusCode: 200, body: '' };
};
