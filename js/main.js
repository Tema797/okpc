/* ОК ПК — скрипти лендінгу */
(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* 1. Лічильники «набігають», коли блок зʼявляється на екрані */
  const counters = document.querySelectorAll('[data-count]');
  const run = (el) => {
    const target = Number(el.dataset.count);
    if (reduce) { el.textContent = target.toLocaleString('uk-UA'); return; }
    const t0 = performance.now(), dur = 1600;
    const tick = (now) => {
      const k = Math.min(1, (now - t0) / dur);
      el.textContent = Math.round(target * (1 - Math.pow(1 - k, 3))).toLocaleString('uk-UA');
      if (k < 1) requestAnimationFrame(tick);
    };
    el.textContent = '0';
    requestAnimationFrame(tick);
  };
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { run(e.target); io.unobserve(e.target); } });
    }, { threshold: 0.4 });
    counters.forEach((c) => io.observe(c));
  }

  /* 2. Питання-відповіді (акордеон) */
  const items = document.querySelectorAll('.faq__item');
  items.forEach((item) => {
    const btn = item.querySelector('.faq__q');
    const ans = item.querySelector('.faq__a');
    btn.addEventListener('click', () => {
      const open = btn.getAttribute('aria-expanded') !== 'true';
      items.forEach((other) => {
        other.classList.remove('is-open');
        other.querySelector('.faq__q').setAttribute('aria-expanded', 'false');
        other.querySelector('.faq__a').hidden = true;
      });
      if (open) { item.classList.add('is-open'); btn.setAttribute('aria-expanded', 'true'); ans.hidden = false; }
    });
  });

  /* 3. Спливаюче вікно «Виклик майстра» для всіх кнопок з data-modal */
  const modal = document.getElementById('lead-modal');
  const mTitle = document.getElementById('modal-title');
  const mText = document.getElementById('modal-text');
  const defTitle = mTitle ? mTitle.textContent : '';
  const defText = mText ? mText.textContent : '';
  let lastFocus = null;
  const openModal = (trigger) => {
    if (!modal || typeof modal.showModal !== 'function') return false; // старі браузери — просто скрол до форми
    const form = modal.querySelector('form');
    const thanks = modal.querySelector('.thanks');
    form.hidden = false; thanks.hidden = true;
    form.querySelector('[name="source"]').value = trigger.dataset.modal || 'Виклик майстра';
    const itemInput = form.querySelector('[name="item"]');
    if (itemInput) itemInput.value = trigger.dataset.title || 'Виклик майстра';
    const prob = form.querySelector('.field--problem');
    if (prob) {
      const on = 'describe' in trigger.dataset;
      prob.hidden = !on;
      const ta = prob.querySelector('textarea'); ta.disabled = !on; ta.value = '';
    }
    mTitle.textContent = trigger.dataset.title || defTitle;
    mText.textContent = trigger.dataset.text || defText;
    lastFocus = trigger;
    modal.showModal();
    document.body.classList.add('is-modal-open');
    setTimeout(() => form.querySelector('describe' in trigger.dataset ? '[name="problem"]' : '[name="name"]').focus(), 50);
    return true;
  };
  const closeModal = () => { if (modal && modal.open) modal.close(); };
  if (modal) {
    modal.addEventListener('close', () => {
      document.body.classList.remove('is-modal-open');
      if (lastFocus) lastFocus.focus({ preventScroll: true });
    });
    modal.addEventListener('click', (e) => {
      if (e.target === modal || e.target.closest('[data-close]')) closeModal(); // клік по фону або хрестику
    });
  }
  document.querySelectorAll('[data-modal]').forEach((a) => {
    a.addEventListener('click', (e) => { if (openModal(a)) e.preventDefault(); });
  });

  /* 4. Відправка будь-якої форми заявки → Netlify Function → Telegram */
  document.querySelectorAll('form.js-lead').forEach((form) => {
    const phone = form.querySelector('[name="phone"]');
    const err = form.querySelector('.field__error');
    const thanks = form.parentElement.querySelector('.thanks');
    const btn = form.querySelector('button[type="submit"]');
    const btnText = btn.textContent;
    phone.addEventListener('input', () => { phone.removeAttribute('aria-invalid'); err.textContent = ''; });
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const digits = phone.value.replace(/\D/g, '');
      if (digits.length < 10) {
        phone.setAttribute('aria-invalid', 'true');
        err.textContent = 'Введіть номер телефону, наприклад +380 67 123 45 67';
        phone.focus();
        return;
      }
      btn.disabled = true; btn.textContent = 'Надсилаємо…';
      try {
        const res = await fetch('https://okpc-ueb6.netlify.app/.netlify/functions/lead', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(Object.fromEntries(new FormData(form)))
        });
        if (!res.ok) throw new Error('send');
        try { const fd = new FormData(form); window.okpcLead && window.okpcLead(fd.get('item') || '', fd.get('source') || ''); } catch (e) {}
        form.reset(); form.hidden = true; thanks.hidden = false;
      } catch {
        err.textContent = 'Не вдалося надіслати. Зателефонуйте нам або напишіть у Telegram.';
      } finally {
        btn.disabled = false; btn.textContent = btnText;
      }
    });
  });

  /* 5. Рік у підвалі */
  const y = document.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();
})();

/* Картка «На звʼязку»: текст залежить від часу в Києві */
(() => {
  const t = document.getElementById('live-title');
  if (!t) return;
  const l = document.getElementById('live-label'), x = document.getElementById('live-text');
  const hb = document.getElementById('hero-badge');
  const badge = (txt) => { if (hb) hb.textContent = txt; };
  let now;
  try { now = new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Kyiv' })); } catch (e) { now = new Date(); }
  const day = now.getDay(), h = now.getHours() + now.getMinutes() / 60;
  const hours = { 1: [9, 19], 2: [9, 19], 3: [9, 19], 4: [9, 19], 5: [9, 19], 6: [10, 16] };
  const open = hours[day] && h >= hours[day][0] && h < hours[day][1];
  const sameDay = hours[day] && h < hours[day][1] - 2; // ще встигаємо приїхати сьогодні
  if (open && sameDay) {
    l.textContent = 'На звʼязку зараз';
    t.textContent = 'Сьогодні ще можемо приїхати';
    badge('Сьогодні ще є вільні вікна для виїзду');
    x.textContent = 'Передзвонимо за 15 хвилин і узгодимо час';
    return;
  }
  if (hours[day] && h < hours[day][0]) {
    l.textContent = 'Приймаємо заявки';
    t.textContent = 'Сьогодні можемо приїхати';
    badge('Сьогодні з ' + hours[day][0] + ':00 є вільні вікна для виїзду');
    x.textContent = 'Залиште заявку — передзвонимо о ' + hours[day][0] + ':00';
    return;
  }
  // наступний робочий день
  let d = (day + 1) % 7, n = 1;
  while (!hours[d]) { d = (d + 1) % 7; n++; }
  if (open && !sameDay) { d = day === 6 ? 1 : (hours[(day + 1) % 7] ? (day + 1) % 7 : 1); n = d === (day + 1) % 7 ? 1 : 2; }
  const names = ['неділю', 'понеділок', 'вівторок', 'середу', 'четвер', 'пʼятницю', 'суботу'];
  l.textContent = open ? 'На звʼязку зараз' : 'Приймаємо заявки';
  t.textContent = n === 1 ? 'Приїдемо завтра' : 'Приїдемо в ' + names[d];
  badge(n === 1 ? 'Запис на виїзд на завтра відкрито' : 'Запис на виїзд на ' + names[d] + ' відкрито');
  x.textContent = 'Залиште заявку — передзвонимо ' + (open ? 'за 15 хвилин' : 'о ' + hours[d][0] + ':00', true);
})();

/* Статус у шапці: «Працюємо до 19:00» / «Зачинено · з 9:00» */
(() => {
  const els = ['hdr-status', 'hdr-status-m'].map((id) => document.getElementById(id)).filter(Boolean);
  if (!els.length) return;
  let now;
  try { now = new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Kyiv' })); } catch (e) { now = new Date(); }
  const day = now.getDay(), h = now.getHours() + now.getMinutes() / 60;
  const hours = { 1: [9, 19], 2: [9, 19], 3: [9, 19], 4: [9, 19], 5: [9, 19], 6: [10, 16] };
    const set = (long, short, closed) => els.forEach((el) => { el.classList.toggle('is-closed', !!closed); el.querySelector('b').innerHTML = '<span class="hl">' + long + '</span><span class="hs">' + short + '</span>'; });
  if (hours[day] && h >= hours[day][0] && h < hours[day][1]) { set('Працюємо до ' + hours[day][1] + ':00', 'до ' + hours[day][1] + ':00'); return; }
  let d = day, n = 0;
  if (!(hours[day] && h < hours[day][0])) { d = (day + 1) % 7; n = 1; while (!hours[d]) { d = (d + 1) % 7; n++; } }
  const names = ['нд', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
  set('Зачинено · ' + (n === 0 ? 'з ' : n === 1 ? 'завтра з ' : names[d] + ' з ') + hours[d][0] + ':00', (n === 0 ? 'з ' : n === 1 ? 'з ' : names[d] + ' ') + hours[d][0] + ':00', true);
})();

/* Кнопки проблем під першим екраном: обирають проблему у формі першого екрана (без спливаючого вікна) */
(() => {
  const form = document.getElementById('hero-form');
  if (!form) return;
  const note = document.getElementById('hero-problem');
  const src = form.querySelector('[name="source"]');
  document.querySelectorAll('.chip[data-problem]').forEach((chip) => {
    chip.addEventListener('click', (e) => {
      e.preventDefault();
      const p = chip.dataset.problem;
      document.querySelectorAll('.chip.is-active').forEach((c) => c.classList.remove('is-active'));
      chip.classList.add('is-active');
      src.value = 'Перший екран · ' + p;
      note.textContent = 'Проблема: ' + p;
      note.hidden = false;
      form.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(() => form.querySelector('[name="phone"]').focus({ preventScroll: true }), 450);
    });
  });
  form.addEventListener('submit', () => setTimeout(() => {
    if (form.hidden) { document.querySelectorAll('.chip.is-active').forEach((c) => c.classList.remove('is-active')); }
  }, 1500));
})();

/* Аналітика: дзвінки, месенджери, заявки → події GA4 */
(() => {
  const ev = (name, params) => { try { if (typeof gtag === 'function') gtag('event', name, params || {}); } catch (e) {} };
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    const h = a.getAttribute('href');
    const place = (a.closest('header') && 'шапка') || (a.closest('.mbar') && 'нижня панель') || (a.closest('footer') && 'підвал') || (a.closest('.hero') && 'перший екран') || 'сторінка';
    if (h.startsWith('tel:')) ev('click_phone', { place });
    else if (h.includes('t.me/')) ev('click_telegram', { place });
    else if (h.startsWith('viber:')) ev('click_viber', { place });
    else if (h.includes('instagram.com')) ev('click_instagram', { place });
    else if (h.includes('wa.me/')) ev('click_whatsapp', { place });
  }, true);
  window.okpcLead = (item, source) => ev('generate_lead', { item, source, currency: 'UAH', value: 700 });
})();
