/* ═══════════════════════════════════════════════
   ФЕМИДА Mini App — JavaScript
═══════════════════════════════════════════════ */

const tg = window.Telegram?.WebApp;
if (tg) {
  tg.ready();
  tg.expand();
  tg.setHeaderColor('#0a0a0f');
  tg.setBackgroundColor('#0a0a0f');
}

// ─── Состояние ───────────────────────────────
const state = {
  selectedDocType: '',
  selectedRole: '',
  selectedLaw: '',
  selectedLawCb: '',
  selectedStrategy: '',
};

// ─── Согласие ─────────────────────────────────
function acceptConsent() {
  localStorage.setItem('femida_consent', '1');
  showScreen('screen-main');
  if (tg) tg.HapticFeedback.notificationOccurred('success');
}

function declineConsent() {
  if (tg) {
    tg.showAlert('Для использования сервиса необходимо принять условия.');
  } else {
    alert('Для использования сервиса необходимо принять условия.');
  }
}

// ─── Навигация ────────────────────────────────
function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(id)?.classList.add('active');
  if (tg) tg.HapticFeedback.selectionChanged();
}

// ─── Инициализация ────────────────────────────
window.addEventListener('DOMContentLoaded', () => {
  if (localStorage.getItem('femida_consent')) {
    showScreen('screen-main');
  } else {
    showScreen('screen-consent');
  }

  // Счётчик символов
  const docText = document.getElementById('doc-text');
  if (docText) {
    docText.addEventListener('input', () => {
      document.getElementById('doc-char-count').textContent =
        docText.value.length + ' символов';
    });
  }
});

// ─── Анализ документа ─────────────────────────
function analyzeDoc(block) {
  const text = document.getElementById('doc-text')?.value?.trim();
  if (!text || text.length < 30) {
    showAlert('Введите текст документа (минимум 30 символов)');
    return;
  }

  const blockNames = {
    summary:    '📋 Краткая справка',
    errors:     '🔧 Технические ошибки',
    compliance: '⚖️ Нормативные нарушения',
    risks:      '🎯 Скрытые риски',
    proposals:  '💡 Рекомендации',
    full:       '📄 Полный анализ',
  };

  // Отправляем в бот через sendData
  const payload = {
    action: 'doc_analysis',
    block: block,
    text: text.substring(0, 3000),
  };

  sendDataToBot(payload, blockNames[block] || 'Анализ');
}

// ─── Калькулятор госпошлин ────────────────────
function calcDuty() {
  const amount = parseFloat(document.getElementById('duty-amount')?.value);
  if (!amount || amount <= 0) { showAlert('Введите сумму иска'); return; }

  const courtType = document.querySelector('input[name="court-type"]:checked')?.value || 'civil';
  let duty, norm;

  if (courtType === 'civil') {
    norm = 'ст. 333.19 НК РФ';
    if (amount <= 20000)        duty = Math.max(400, amount * 0.04);
    else if (amount <= 100000)  duty = 800 + (amount - 20000) * 0.03;
    else if (amount <= 200000)  duty = 3200 + (amount - 100000) * 0.02;
    else if (amount <= 1000000) duty = 5200 + (amount - 200000) * 0.01;
    else                        duty = Math.min(60000, 13200 + (amount - 1000000) * 0.005);
  } else {
    norm = 'ст. 333.21 НК РФ (ред. ФЗ №259-ФЗ от 08.08.2024)';
    if (amount <= 100000)       duty = Math.max(10000, amount * 0.04);
    else if (amount <= 300000)  duty = 10000 + (amount - 100000) * 0.03;
    else if (amount <= 700000)  duty = 16000 + (amount - 300000) * 0.02;
    else if (amount <= 2000000) duty = 24000 + (amount - 700000) * 0.01;
    else                        duty = Math.min(900000, 37000 + (amount - 2000000) * 0.005);
  }

  duty = Math.round(duty * 100) / 100;
  const courtName = courtType === 'civil' ? 'Суд общей юрисдикции' : 'Арбитражный суд';

  showResult('duty-result',
    `💰 РАСЧЁТ ГОСПОШЛИНЫ\n\n` +
    `Суд: ${courtName}\n` +
    `Норма: ${norm}\n` +
    `Сумма иска: ${formatMoney(amount)} ₽\n\n` +
    `━━━━━━━━━━━━━━━━━━━━\n` +
    `Госпошлина: ${formatMoney(duty)} ₽\n` +
    `━━━━━━━━━━━━━━━━━━━━\n\n` +
    `⚠️ Расчёт носит информационный характер.`
  );
}

// ─── Неустойка 395 ГК РФ ─────────────────────
function calcPenalty() {
  const debt = parseFloat(document.getElementById('pen-debt')?.value);
  const startVal = document.getElementById('pen-start')?.value;
  const endVal = document.getElementById('pen-end')?.value;

  if (!debt || debt <= 0) { showAlert('Введите сумму долга'); return; }
  if (!startVal || !endVal) { showAlert('Введите даты'); return; }

  const start = new Date(startVal);
  const end = new Date(endVal);
  const days = Math.floor((end - start) / (1000 * 60 * 60 * 24));

  if (days <= 0) { showAlert('Дата окончания должна быть позже начала'); return; }

  const rate = 21.0; // Ключевая ставка ЦБ 2025-2026
  const penalty = debt * (rate / 100) / 365 * days;
  const total = debt + penalty;

  showResult('penalty-result',
    `📊 НЕУСТОЙКА ПО СТ. 395 ГК РФ\n\n` +
    `Сумма долга: ${formatMoney(debt)} ₽\n` +
    `Период: ${formatDate(start)} — ${formatDate(end)}\n` +
    `Дней: ${days}\n` +
    `Ключевая ставка ЦБ: ${rate}% (2025-2026)\n\n` +
    `━━━━━━━━━━━━━━━━━━━━\n` +
    `Неустойка: ${formatMoney(Math.round(penalty * 100)/100)} ₽\n` +
    `Итого к взысканию: ${formatMoney(Math.round(total * 100)/100)} ₽\n` +
    `━━━━━━━━━━━━━━━━━━━━\n\n` +
    `⚠️ Расчёт носит информационный характер.`
  );
}

// ─── Договорная неустойка ─────────────────────
function calcContractPenalty() {
  const debt = parseFloat(document.getElementById('cp-debt')?.value);
  const rate = parseFloat(document.getElementById('cp-rate')?.value);
  const days = parseInt(document.getElementById('cp-days')?.value);

  if (!debt || !rate || !days) { showAlert('Заполните все поля'); return; }

  const penalty = debt * (rate / 100) * days;
  const total = debt + penalty;

  showResult('cp-result',
    `📋 ДОГОВОРНАЯ НЕУСТОЙКА (СТ. 330 ГК РФ)\n\n` +
    `Сумма долга: ${formatMoney(debt)} ₽\n` +
    `Ставка: ${rate}% в день\n` +
    `Дней: ${days}\n\n` +
    `━━━━━━━━━━━━━━━━━━━━\n` +
    `Неустойка: ${formatMoney(Math.round(penalty * 100)/100)} ₽\n` +
    `Итого: ${formatMoney(Math.round(total * 100)/100)} ₽\n` +
    `━━━━━━━━━━━━━━━━━━━━\n\n` +
    `⚠️ Расчёт носит информационный характер.`
  );
}

// ─── Сроки ────────────────────────────────────
function calcLimitation() {
  const dateVal = document.getElementById('lim-date')?.value;
  if (!dateVal) { showAlert('Введите дату'); return; }

  const start = new Date(dateVal);
  const end = new Date(start);
  end.setFullYear(end.getFullYear() + 3);

  // Перенос на рабочий день
  while (end.getDay() === 0 || end.getDay() === 6) {
    end.setDate(end.getDate() + 1);
  }

  const today = new Date();
  const daysLeft = Math.floor((end - today) / (1000 * 60 * 60 * 24));
  const status = daysLeft > 0
    ? `✅ Срок не истёк (осталось ${daysLeft} дн.)`
    : `❌ Срок истёк ${Math.abs(daysLeft)} дней назад`;

  showResult('lim-result',
    `⏳ СРОК ИСКОВОЙ ДАВНОСТИ\n\n` +
    `Норма: ст. 196 ГК РФ (3 года)\n` +
    `Начало: ${formatDate(start)}\n` +
    `Истекает: ${formatDate(end)}\n\n` +
    `━━━━━━━━━━━━━━━━━━━━\n` +
    `${status}\n` +
    `━━━━━━━━━━━━━━━━━━━━\n\n` +
    `⚠️ Расчёт носит информационный характер.`
  );
}

function calcAppeal() {
  const dateVal = document.getElementById('appeal-date')?.value;
  if (!dateVal) { showAlert('Введите дату решения'); return; }

  const decision = new Date(dateVal);
  const type = document.querySelector('input[name="appeal-type"]:checked')?.value || 'civil';

  let deadlines = [];
  if (type === 'civil') {
    deadlines = [
      { name: 'Апелляция (ГПК ст.321)', days: 30, unit: 'calendar' },
      { name: 'Кассация (ГПК ст.376)', months: 3 },
    ];
  } else if (type === 'arb') {
    deadlines = [
      { name: 'Апелляция (АПК ст.259)', months: 1 },
      { name: 'Кассация (АПК ст.276)', months: 2 },
    ];
  } else {
    deadlines = [
      { name: 'Апелляция (УПК ст.389.4)', days: 10, unit: 'calendar' },
      { name: 'Кассация (УПК ст.401.3)', months: 6 },
    ];
  }

  const today = new Date();
  let result = `🔄 СРОКИ ОБЖАЛОВАНИЯ\n\nДата решения: ${formatDate(decision)}\n\n`;

  deadlines.forEach(d => {
    const end = new Date(decision);
    if (d.months) end.setMonth(end.getMonth() + d.months);
    else end.setDate(end.getDate() + d.days);

    const left = Math.floor((end - today) / (1000 * 60 * 60 * 24));
    const status = left > 0 ? `✅ ${left} дн.` : '❌ Истёк';
    result += `${d.name}:\n${formatDate(end)} — ${status}\n\n`;
  });

  result += '⚠️ Расчёт носит информационный характер.';
  showResult('appeal-result', result);
}

function calcClaim() {
  const dateVal = document.getElementById('claim-date')?.value;
  if (!dateVal) { showAlert('Введите дату'); return; }

  const sent = new Date(dateVal);
  const type = document.querySelector('input[name="claim-type"]:checked')?.value || 'general';

  const daysMap = { general: 30, consumer: 10, transport: 30 };
  const nameMap = {
    general: 'Общая претензия (ч.5 ст.4 АПК)',
    consumer: 'Потребительская (ЗоЗПП)',
    transport: 'Транспортная (УЖТ)',
  };

  const end = new Date(sent);
  end.setDate(end.getDate() + daysMap[type]);

  const today = new Date();
  const left = Math.floor((end - today) / (1000 * 60 * 60 * 24));
  const status = left > 0 ? `✅ Осталось ${left} дн.` : '❌ Срок истёк';

  showResult('claim-result',
    `📬 СРОК ОТВЕТА НА ПРЕТЕНЗИЮ\n\n` +
    `Тип: ${nameMap[type]}\n` +
    `Отправлена: ${formatDate(sent)}\n` +
    `Ответить до: ${formatDate(end)}\n\n` +
    `━━━━━━━━━━━━━━━━━━━━\n` +
    `${status}\n` +
    `━━━━━━━━━━━━━━━━━━━━\n\n` +
    `⚠️ Расчёт носит информационный характер.`
  );
}

// ─── Составить документ ───────────────────────
function selectDocType(type) {
  state.selectedDocType = type;
  document.getElementById('compose-type-label').textContent = type;
  document.getElementById('compose-form').classList.remove('hidden');
  document.querySelectorAll('.doc-type-card').forEach(c => c.classList.remove('selected'));
  event.target.classList.add('selected');
}

// ─── Стратегия ────────────────────────────────
function selectStrategy(type) {
  state.selectedStrategy = type;
  document.querySelectorAll('.strategy-option').forEach(o => o.classList.remove('selected'));
  event.currentTarget.classList.add('selected');
}

// ─── Роль суда ────────────────────────────────
function selectRole(role) {
  state.selectedRole = role;
  document.querySelectorAll('.role-card').forEach(c => c.classList.remove('selected'));
  event.currentTarget.classList.add('selected');
  document.getElementById('court-form').classList.remove('hidden');
}

// ─── Кодекс ───────────────────────────────────
function selectLaw(name, cb) {
  state.selectedLaw = name;
  state.selectedLawCb = cb;
  document.getElementById('law-name-label').textContent = `Поиск в ${name}`;
  document.getElementById('law-search-form').classList.remove('hidden');
  document.querySelectorAll('.law-card').forEach(c => c.classList.remove('selected'));
  event.target.classList.add('selected');
}

// ─── Отправка в бот ───────────────────────────
function sendToBot(action) {
  let payload = { action };

  if (action === 'compose') {
    const details = document.getElementById('compose-details')?.value?.trim();
    if (!details) { showAlert('Опишите детали документа'); return; }
    payload.doc_type = state.selectedDocType;
    payload.details = details;
  } else if (action === 'strategy') {
    const text = document.getElementById('strategy-text')?.value?.trim();
    if (!text) { showAlert('Опишите проблему'); return; }
    payload.problem = text;
    payload.strategy_type = state.selectedStrategy;
  } else if (action === 'contractor') {
    const inn = document.getElementById('inn-input')?.value?.trim();
    if (!inn || !/^\d{10}$|^\d{12}$/.test(inn)) {
      showAlert('Введите корректный ИНН (10 или 12 цифр)');
      return;
    }
    payload.inn = inn;
  } else if (action === 'court') {
    const caseText = document.getElementById('court-case')?.value?.trim();
    if (!caseText) { showAlert('Опишите суть дела'); return; }
    if (!state.selectedRole) { showAlert('Выберите роль'); return; }
    payload.role = state.selectedRole;
    payload.case = caseText;
  } else if (action === 'laws') {
    const query = document.getElementById('law-query')?.value?.trim();
    if (!query) { showAlert('Введите запрос'); return; }
    payload.code = state.selectedLaw;
    payload.code_cb = state.selectedLawCb;
    payload.query = query;
  }

  sendDataToBot(payload, 'Отправляю в бот...');
}

// ─── Отправка данных в Telegram ───────────────
function sendDataToBot(payload, label) {
  if (tg) {
    tg.sendData(JSON.stringify(payload));
    tg.HapticFeedback.notificationOccurred('success');
  } else {
    // Режим разработки — показываем что будет отправлено
    console.log('Payload:', payload);
    showAlert(`Данные готовы к отправке:\n${label}\n\nОткройте бот в Telegram для получения ответа.`);
  }
}

// ─── Табы ─────────────────────────────────────
function switchTab(tab) {
  document.querySelectorAll('#screen-calc .tab').forEach((t, i) => {
    t.classList.toggle('active', ['duty','penalty','contract-penalty'][i] === tab);
  });
  document.querySelectorAll('#screen-calc .tab-content').forEach(c => c.classList.remove('active'));
  document.getElementById(`tab-${tab}`)?.classList.add('active');
}

function switchDeadlineTab(tab) {
  document.querySelectorAll('#screen-deadline .tab').forEach((t, i) => {
    t.classList.toggle('active', ['limitation','appeal','claim'][i] === tab);
  });
  document.querySelectorAll('#screen-deadline .tab-content').forEach(c => c.classList.remove('active'));
  document.getElementById(`dtab-${tab}`)?.classList.add('active');
}

// ─── Утилиты ──────────────────────────────────
function showResult(id, text) {
  const el = document.getElementById(id);
  if (el) {
    el.textContent = text;
    el.classList.remove('hidden');

    // Добавляем дисклеймер только после результата анализа документа
    if (id === 'doc-result') {
      let disclaimer = document.getElementById('doc-disclaimer');
      if (!disclaimer) {
        disclaimer = document.createElement('div');
        disclaimer.id = 'doc-disclaimer';
        disclaimer.className = 'disclaimer-box';
        disclaimer.innerHTML = '🔍 <b>ИИ закончил проверку!</b> Помните, что нейросеть — это отличный цифровой помощник, который видит скрытые детали, но она не является дипломированным юристом. Все подсказки даны для справки. Чтобы спать спокойно и защитить свои права на 100%, покажите этот отчёт профессиональному адвокату или юристу.';
        el.parentNode.insertBefore(disclaimer, el.nextSibling);
      }
      disclaimer.classList.remove('hidden');
    }

    el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  if (tg) tg.HapticFeedback.notificationOccurred('success');
}

function showAlert(msg) {
  if (tg) tg.showAlert(msg);
  else alert(msg);
}

function formatMoney(n) {
  return n.toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatDate(d) {
  return d.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' });
}
