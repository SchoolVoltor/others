/**
 * Практична № 5 «Проєкти з розгалуженнями», 8 клас — прийом результатів зі сторінки.
 * Аркуш «Журнал»: кожна подія (вхід, відкриття завдання, підказка, перевірка з кодом, завершення).
 * «Час» — коли подія дійшла до таблиці; «Час на телефоні» — коли учень її зробив (важливо для офлайн-роботи).
 * Аркуш «Підсумок»: один рядок на учня (пристрій) — кращі бали; для завдань 1–3 кількість помилок, для 4–5 останній код.
 *
 * Розгортання: Розгортання → Нове розгортання → Вебзастосунок,
 * «Виконувати від імені: я», «Хто має доступ: усі». Адресу /exec вставити в SHEET_URL на сторінці.
 */
const KEY = 'pr5-8kl';
const MAXES = [1, 2, 2, 3, 4];

const LOG_HEAD = ['Час', 'ID пристрою', 'Прізвище', "Ім'я", 'Клас', 'Подія', 'Завдання',
  'Тестів пройдено', 'Бали за перевірку', 'Разом (з 12)', 'Код', 'Час на телефоні'];
const SUM_HEAD = ['ID пристрою', 'Прізвище', "Ім'я", 'Клас', '1. Що виведе (з 1)', '2. Пропуски (з 2)', '3. Збери (з 2)',
  '4. Куртка, код (з 3)', '5. Оцінка, код (з 4)', 'Разом (з 12)', 'Завершив', 'Остання подія', 'Оновлено',
  'Завд. 1: помилок', 'Завд. 2: помилок', 'Завд. 3: помилок', 'Код 4', 'Код 5'];

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.key !== KEY) return text_('bad key');
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const log = sheet_(ss, 'Журнал', LOG_HEAD);
    const sum = sheet_(ss, 'Підсумок', SUM_HEAD);
    const now = new Date();
    const at = d.at ? new Date(d.at) : null;
    const atOk = at && !isNaN(at.getTime()) ? at : '';
        const scores = MAXES.map((m, i) => clamp_(Array.isArray(d.scores) ? d.scores[i] : 0, m));
    const total = scores.reduce((a, b) => a + b, 0);
    const task = num_(d.task, 1, 5);
    const isCheck = typeof d.passed !== 'undefined';

    log.appendRow([now, s_(d.id, 40), s_(d.sur, 40), s_(d.first, 40), s_(d.cls, 10), s_(d.event, 60),
      task || '', isCheck ? num_(d.passed, 0, 20) + ' з ' + num_(d.ntests, 0, 20) : '',
      isCheck ? clamp_(d.score, MAXES[task - 1] || 0) : '', total, isCheck ? s_(d.code, 5000) : '', atOk]);

    const id = s_(d.id, 40);
    const ids = sum.getLastRow() > 1 ? sum.getRange(2, 1, sum.getLastRow() - 1, 1).getValues().flat() : [];
    let r = ids.indexOf(id);
    if (r === -1) { sum.appendRow([id]); r = sum.getLastRow(); } else { r += 2; }
    const fin = sum.getRange(r, 11).getValue() === 'так' || d.event === 'Завершив роботу' ? 'так' : '';
    sum.getRange(r, 2, 1, 12).setValues([[s_(d.sur, 40), s_(d.first, 40), s_(d.cls, 10),
      ...scores, total, fin, s_(d.event, 60), now]]);
    if (isCheck && task) sum.getRange(r, 13 + task).setValue(s_(d.code, 5000));
    return text_('ok');
  } catch (err) {
    return text_('error');
  } finally {
    lock.releaseLock();
  }
}

function doGet() { return text_('Практична 5, 8 клас: прийом результатів працює.'); }

function sheet_(ss, name, head) {
  let sh = ss.getSheetByName(name);
  if (!sh) sh = ss.insertSheet(name);
  /* заголовки завжди актуальні, навіть якщо структура завдань змінилась */
  const h = sh.getRange(1, 1, 1, head.length);
  if (h.getValues()[0].join('|') !== head.join('|')) {
    h.setValues([head]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return sh;
}

/* Текст: обрізаємо й захищаємо від формул (=, +, -, @ на початку клітинки). */
function s_(v, max) {
  let t = String(v == null ? '' : v).slice(0, max);
  if (/^[=+\-@\t\r]/.test(t)) t = "'" + t;
  return t;
}
function num_(v, lo, hi) { const n = Math.round(Number(v)); return isFinite(n) ? Math.min(hi, Math.max(lo, n)) : 0; }
function clamp_(v, max) { return num_(v, 0, max); }
function text_(t) { return ContentService.createTextOutput(t); }
