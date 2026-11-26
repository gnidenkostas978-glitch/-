'use strict';
const STUDENT = { group: 'ТР-51', name: ' Гніденко Станіслав', variant: 1,
  topic: 'Основи JavaScript: змінні, типи даних, оператори' };

const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

function pickQuestions(bank, n, onPick) {
  var mixed = shuffle(bank);
  var chosen = mixed.slice(0, n);
  if (typeof onPick === 'function') chosen.forEach(onPick);
  return chosen;
}

class Question {
  constructor(text) { this.text = text; }
  get label() { return 'питання'; }
  body(i) { return ''; }
  check(el) { return 0; }
  html(i) {
    return `<fieldset class="q" data-i="${i}"><legend>${i + 1}. ${esc(this.text)} <small>(${this.label})</small></legend>${this.body(i)}<div class="fb"></div></fieldset>`;
  }
}
class RadioQuestion extends Question {
  constructor(text, correct, wrongs) { super(text); this.correct = correct; this.opts = shuffle([correct, ...wrongs]); }
  get label() { return 'одна відповідь'; }
  body(i) { return this.opts.map(o => `<label><input type="radio" name="q${i}" value="${esc(o)}"> ${esc(o)}</label>`).join(''); }
  check(el) { const s = $('input:checked', el); return s && s.value === this.correct ? 1 : 0; }
}
class CheckboxQuestion extends Question {
  constructor(text, corrects, wrongs) { super(text); this.corrects = corrects; this.opts = shuffle([...corrects, ...wrongs]); }
  get label() { return 'кілька відповідей'; }
  body(i) { return this.opts.map(o => `<label><input type="checkbox" value="${esc(o)}"> ${esc(o)}</label>`).join(''); }
  check(el) {
    const vals = [...el.querySelectorAll('input:checked')].map(c => c.value);
    const good = vals.filter(v => this.corrects.includes(v)).length;
    return Math.max(0, (good - (vals.length - good)) / this.corrects.length);
  }
}
class SelectQuestion extends Question {
  constructor(text, correct, wrongs) { super(text); this.correct = correct; this.opts = shuffle([correct, ...wrongs]); }
  get label() { return 'випадаючий список'; }
  body() { return `<select><option value="">— оберіть —</option>${this.opts.map(o => `<option value="${esc(o)}">${esc(o)}</option>`).join('')}</select>`; }
  check(el) { return $('select', el).value === this.correct ? 1 : 0; }
}
class TextQuestion extends Question {
  constructor(text, re, start = '') { super(text); this.re = re; this.start = start; }
  get label() { return 'напишіть код'; }
  body() { return `<textarea class="live" spellcheck="false">${esc(this.start)}</textarea>`; }
  live(el) { const t = $('textarea', el); const ok = this.re.test(t.value); t.classList.toggle('ok', ok); t.classList.toggle('no', !ok && t.value.trim() !== ''); }
  check(el) { return this.re.test($('textarea', el).value) ? 1 : 0; }
}
class DebugQuestion extends TextQuestion {
  get label() { return 'виправте помилку'; }
}
class FillQuestion extends Question {
  constructor(text, code, answers) { super(text); this.code = code; this.answers = answers; }
  get label() { return 'заповніть пропуски'; }
  body() { let n = 0; return `<pre>${this.code.split('___').map(esc).reduce((a, p) => a + `<input type="text" aria-label="пропуск ${++n - 0}">` + p)}</pre>`; }
  check(el) {
    const ins = [...el.querySelectorAll('pre input')];
    return ins.filter((x, k) => x.value.trim() === this.answers[k]).length / this.answers.length;
  }
}
class DragQuestion extends Question {
  constructor(text, pairs) { super(text); this.pairs = pairs; }
  get label() { return 'перетягніть терміни'; }
  body(i) {
    const chips = shuffle(this.pairs.map((p, k) => [p[0], k])).map(([t, k]) => `<span class="chip" draggable="true" id="c${i}_${k}" data-k="${k}">${esc(t)}</span>`).join('');
    const rows = shuffle(this.pairs.map((p, k) => [p[1], k])).map(([d, k]) => `<div class="row"><span>${esc(d)}</span><div class="zone" data-k="${k}"></div></div>`).join('');
    return `<div class="pool">${chips}</div>${rows}`;
  }
  check(el) { return [...el.querySelectorAll('.zone')].filter(z => z.firstElementChild?.dataset.k === z.dataset.k).length / this.pairs.length; }
}

const R = (t, c, w) => new RadioQuestion(t, c, w);
const C = (t, c, w) => new CheckboxQuestion(t, c, w);
const S = (t, c, w) => new SelectQuestion(t, c, w);
const T = (t, re) => new TextQuestion(t, re);
const B = (t, code, re) => new DebugQuestion(t, re, code);
const F = (t, code, a) => new FillQuestion(t, code, a);
const D = (t, p) => new DragQuestion(t, p);

const BANK = {
  easy: [
    R('Яке ключове слово оголошує змінну з блоковою областю видимості, значення якої можна змінювати?', 'let', ['final', 'dim', 'const']),
    R('Що поверне typeof 42?', '"number"', ['"int"', '"integer"', '"float"']),
    R('Який оператор виконує строге порівняння?', '===', ['==', '=', '=>']),
    R('Результат виразу 10 % 3:', '1', ['3', '0', '3.33']),
    C('Оберіть примітивні типи JavaScript:', ['number', 'boolean', 'symbol'], ['array', 'object']),
    C('Оберіть оператори порівняння:', ['<', '>=', '!=='], ['&&', '++']),
    S('Результат typeof "5":', '"string"', ['"number"', '"char"', '"text"']),
    S('Результат виразу 7 / 2:', '3.5', ['3', '4', '3.0 (ціле)']),
    T('Оголосіть змінну age зі значенням 20 за допомогою let.', /\blet\s+age\s*=\s*20\s*;?/),
    T('Виведіть у консоль суму чисел 2 і 3.', /console\.log\(\s*(2\s*\+\s*3|5)\s*\)/),
    D('Зіставте оператор та його дію:', [['+', 'додавання'], ['%', 'остача від ділення'], ['**', 'піднесення до степеня'], ['!', 'логічне НЕ']]),
    D('Зіставте значення та його тип:', [['42', 'number'], ['"hi"', 'string'], ['true', 'boolean'], ['undefined', 'undefined']]),
    F('Заповніть пропуски:', '___ PI = 3.14;\nconsole.log(typeof ___);', ['const', 'PI']),
    F('Заповніть пропуски:', 'let a = 5;\na ___ 2; // тепер a = 7\nconsole.log(a ___ 7); // true', ['+=', '===']),
    B('Константу не можна перепризначити. Виправте код так, щоб він працював:', 'const n = 1;\nn = 2;', /^\s*(let|var)\s+n\s*=\s*1\s*;\s*n\s*=\s*2\s*;?\s*$/)
  ],
  medium: [
    R('Яка відмінність var від let?', 'var має функціональну область видимості, let — блокову', ['var не можна змінювати', 'let піднімається з undefined', 'Відмінностей немає']),
    R('Що поверне "5" + 3?', '"53"', ['8', '"8"', 'NaN']),
    R('Яке значення має оголошена, але не ініціалізована змінна?', 'undefined', ['null', '0', 'NaN']),
    R('Результат null == undefined:', 'true', ['false', 'TypeError', 'NaN']),
    C('Falsy-значення:', ['0', '""', 'null'], ['"false"', '[]']),
    C('Оператори присвоєння:', ['+=', '-=', '**='], ['==', '=>']),
    S('Результат "10" / 2:', '5', ['"5"', 'NaN', '102']),
    S('Результат typeof undefined:', '"undefined"', ['"object"', '"null"', '"void"']),
    T('Тернарним оператором поверніть "adult", якщо age >= 18, інакше "minor".', /age\s*>=\s*18\s*\?\s*['"]adult['"]\s*:\s*['"]minor['"]/),
    T('Перетворіть рядок "42" на число (через Number або parseInt).', /(Number|parseInt|parseFloat)\(\s*['"]42['"]/),
    D('Зіставте вираз та результат:', [['5 + "5"', '"55"'], ['"5" * "2"', '10'], ['true + 1', '2'], ['Number("abc")', 'NaN']]),
    D('Зіставте оператор та призначення:', [['&&', 'логічне І'], ['??', 'значення за замовчуванням для null/undefined'], ['++', 'інкремент'], ['typeof', 'повертає тип значення']]),
    F('Перетворення типів:', 'const price = "100";\nconst n = ___(price);\nconsole.log(n ___ 100);', ['Number', '===']),
    F('Оператор null-злиття:', 'let name = null;\nconst r = name ___ "Гість";\nconsole.log(___ r);', ['??', 'typeof']),
    B('Очікується 8, але виводиться "53". Виправте:', 'let a = "5";\nlet b = 3;\nconsole.log(a + b);', /(Number\(\s*a\s*\)|parseInt\(\s*a\s*\)|\+\s*a)\s*\+\s*b/)
  ],
  hard: [
    R('Що виведе console.log(0.1 + 0.2 === 0.3)?', 'false', ['true', 'NaN', 'TypeError']),
    R('Результат [] + {}:', '"[object Object]"', ['0', 'NaN', '{}']),
    R('Яка область видимості у змінної, оголошеної через let?', 'Блокова', ['Глобальна завжди', 'Функціональна', 'Модульна лише']),
    R('Що станеться при зверненні до let-змінної до її оголошення?', 'ReferenceError (тимчасова мертва зона)', ['undefined', 'null', '0']),
    C('Значення x, для яких x == null дає true:', ['null', 'undefined'], ['0', '""', 'NaN']),
    C('Вирази, для яких typeof повертає "object":', ['null', '[]', '{}'], ['undefined', 'function']),
    S('Результат 2 ** 3 ** 2:', '512', ['64', '36', '8']),
    S('Результат typeof NaN:', '"number"', ['"NaN"', '"undefined"', '"object"']),
    T('Напишіть вираз, що повертає "default", якщо value дорівнює null або undefined (оператор ??).', /value\s*\?\?\s*['"]default['"]/),
    T('Безпечно прочитайте user.address.city через опціональний ланцюжок.', /user\??\.address\?\.city/),
    D('Зіставте вираз та результат:', [['"3" + 4 + 5', '"345"'], ['3 + 4 + "5"', '"75"'], ['+"7"', '7'], ['!!"0"', 'true']]),
    D('Зіставте оператор та поведінку:', [['===', 'порівняння без приведення типів'], ['==', 'порівняння з приведенням типів'], ['||', 'перше істинне значення'], ['&&', 'перше хибне значення']]),
    F('Щоб результат дорівнював 12, заповніть пропуски:', 'let i = 5;\nconsole.log(i___ + ___i);', ['++', '++']),
    F('Заповніть результат typeof:', 'console.log(typeof ___); // "undefined"\nconsole.log(typeof ___); // "object"', ['undefined', 'null']),
    B('Умова завжди істинна. Виправте помилку в порівнянні:', 'let x = 3;\nif (x = 5) { console.log("x дорівнює 5"); }', /let\s+x\s*=\s*3\s*;[\s\S]*if\s*\(\s*x\s*===?\s*5\s*\)/)
  ]
};
const LEVELS = { easy: 'Початковий', medium: 'Середній', hard: 'Складний' };

class Quiz {
  static COUNT = 10;
  constructor(level) { this.level = level; this.questions = pickQuestions(BANK[level], Quiz.COUNT);  }
  render(root) { root.innerHTML = this.questions.map((q, i) => q.html(i)).join(''); }
  evaluate(root) {
    const scores = [];
    this.questions.forEach((q, i) => {
      const el = root.children[i], s = q.check(el), fb = $('.fb', el);
      fb.className = 'fb ' + (s === 1 ? 'ok' : s > 0 ? 'part' : 'no');
      fb.textContent = s === 1 ? '✔ Вірно' : s > 0 ? `≈ Частково (${s.toFixed(2)} б.)` : '✘ Невірно';
      scores.push(s);
    });
    return scores;
  }
}

let quiz = null, user = null;
$('#who').textContent = `Група: ${STUDENT.group} · ${STUDENT.name} · Варіант ${STUDENT.variant}`;
$('#topic').textContent = STUDENT.topic.toUpperCase();

try { const u = JSON.parse(localStorage.getItem('quizUser')); if (u) { $('#uname').value = u.name; $('#ugroup').value = u.group; } } catch {}

function renderHistory() {
  const list = JSON.parse(localStorage.getItem('quizResults') || '[]');
  $('#history').innerHTML = list.length ? `<h2>Найкращі результати (localStorage)</h2><table><tr><th>Дата</th><th>Ім’я</th><th>Група</th><th>Рівень</th><th>Бали</th></tr>${
    list.slice().sort((x, y) => y.score - x.score).slice(0, 10).map(({ date, name, group, level, score }) => `<tr><td>${esc(date)}</td><td>${esc(name)}</td><td>${esc(group)}</td><td>${LEVELS[level]}</td><td>${score} / ${Quiz.COUNT}</td></tr>`).join('')}</table>` : '';
}
renderHistory();

$('#start').addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target, name = $('#uname'), group = $('#ugroup');
  [name, group].forEach(i => i.classList.add('touched'));
  group.value = group.value.trim().toUpperCase();
  const words = name.value.trim().split(/\s+/);
  name.setCustomValidity(words.length < 2 || words.some(w => w.length < 2) ? 'Введіть ім’я та прізвище' : '');
  if (!f.checkValidity()) {
    $('#err').textContent = !name.validity.valid ? 'Введіть ім’я та прізвище (мін. 2 слова).' : 'Група у форматі ІО-21.';
    return;
  }
  $('#err').textContent = '';
  const { level } = Object.fromEntries(new FormData(f));
  user = { name: name.value.trim(), group: group.value };
  localStorage.setItem('quizUser', JSON.stringify(user));
  quiz = new Quiz(level);
  quiz.render($('#quiz'));
  f.hidden = true; $('#result').hidden = true; $('#test').hidden = false;
});

const quizEl = $('#quiz');
quizEl.addEventListener('input', e => {
  const el = e.target.closest('.q');
  if (el && e.target.matches('textarea')) quiz.questions[el.dataset.i].live?.(el);
});
quizEl.addEventListener('dragstart', e => { if (e.target.matches('.chip')) e.dataTransfer.setData('text/plain', e.target.id); });
quizEl.addEventListener('dragover', e => { if (e.target.closest('.zone, .pool')) e.preventDefault(); });
quizEl.addEventListener('drop', e => {
  const target = e.target.closest('.zone, .pool');
  if (!target) return;
  e.preventDefault();
  const chip = document.getElementById(e.dataTransfer.getData('text/plain'));
  if (!chip || !target.closest('.q').contains(chip)) return;
  const home = target.closest('.q').querySelector('.pool');
  if (target.matches('.zone') && target.firstElementChild) home.appendChild(target.firstElementChild);
  target.appendChild(chip);
});

$('#finish').addEventListener('click', () => {
  const scores = quiz.evaluate(quizEl);
  const total = Math.round(scores.reduce((a, b) => a + b, 0) * 100) / 100;
  $('#finish').hidden = true;
  const res = $('#result'); res.hidden = false;
  res.innerHTML = `<h2>Результат</h2><p>${esc(user.name)} (${esc(user.group)}), рівень «${LEVELS[quiz.level]}»:<br><strong>${total} / ${Quiz.COUNT}</strong> (${Math.round(total / Quiz.COUNT * 100)}%)</p><button class="btn" onclick="location.reload()">Пройти ще раз</button>`;
  const list = JSON.parse(localStorage.getItem('quizResults') || '[]');
  const prev = list.find(r => r.name === user.name && r.level === quiz.level);
  if (prev) res.insertAdjacentHTML('beforeend', `<p><small>Попередня спроба: ${prev.score} / ${Quiz.COUNT}</small></p>`);
  list.push({ date: new Date().toLocaleString('uk-UA'), ...user, level: quiz.level, score: total });
  localStorage.setItem('quizResults', JSON.stringify(list));
  renderHistory();
  res.scrollIntoView({ behavior: 'smooth' });
});
