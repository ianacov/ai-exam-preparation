// exam-topics.json is the single source of truth; chips are matched to its
// "κεφάλαιο" by text and section titles to its "ενότητα" ("2. Αναζήτηση").
import data from './exam-topics.json';

const dialog = document.getElementById('topic-dialog');
const crumbEl = document.getElementById('dlg-crumb');
const titleEl = document.getElementById('dlg-title');
const bodyEl = document.getElementById('dlg-body');

const MONTHS = ['Ιανουάριος', 'Φεβρουάριος', 'Μάρτιος', 'Απρίλιος', 'Μάιος', 'Ιούνιος',
  'Ιούλιος', 'Αύγουστος', 'Σεπτέμβριος', 'Οκτώβριος', 'Νοέμβριος', 'Δεκέμβριος'];
const MONTH_SHORT = ['Ιαν', 'Φεβ', 'Μάρ', 'Απρ', 'Μάι', 'Ιούν', 'Ιούλ', 'Αύγ', 'Σεπ', 'Οκτ', 'Νοέ', 'Δεκ'];

const label = node => node.textContent.replace(/★/g, '').trim();

function el(tag, text, cls) {
  const e = document.createElement(tag);
  if (text != null) e.textContent = text;
  if (cls) e.className = cls;
  return e;
}

// "α" → "Θέμα 1α", "α,β,γ" → "Θέμα 1, α, β και γ", "α-δ" → "Θέμα 1, α-δ", "ενιαίο" → "Θέμα 1"
function questionTitle(q) {
  const part = q.ερώτημα;
  if (!part || part === 'ενιαίο') return `Θέμα ${q.θέμα}`;
  const parts = part.split(',');
  if (parts.length === 1) return part.includes('-') ? `Θέμα ${q.θέμα}, ${part}` : `Θέμα ${q.θέμα}${part}`;
  return `Θέμα ${q.θέμα}, ${parts.slice(0, -1).join(', ')} και ${parts.at(-1)}`;
}

function dateBadge(q) {
  const box = el('div', null, 'date');
  const m = MONTHS.indexOf(q.μήνας);
  box.append(el('div', q.έτος == null ? 'Άσκηση' : (MONTH_SHORT[m] ?? q.μήνας ?? ''), 'm'),
             el('div', q.έτος == null ? '—' : String(q.έτος), 'y'));
  return box;
}

const sortKey = q => q.έτος == null ? -1 : q.έτος * 12 + MONTHS.indexOf(q.μήνας);

// "Solved" marks are kept per browser in localStorage (there are no user accounts).
// A question is identified by file + number + sub-question, so one that is listed
// under several chapters shares a single mark. Renaming a PDF resets its marks.
const SOLVED_KEY = 'ai-exam-solved';
const questionKey = q => `${q.αρχείο}|${q.θέμα}|${q.ερώτημα}`;

function loadSolved() {
  try {
    const stored = JSON.parse(localStorage.getItem(SOLVED_KEY));
    return new Set(Array.isArray(stored) ? stored : []);
  } catch {
    return new Set(); // storage blocked or corrupt: start empty
  }
}

// Re-read before writing so marks made in another open tab are not overwritten.
function setSolved(key, solved) {
  const set = loadSolved();
  if (solved) set.add(key); else set.delete(key);
  try {
    localStorage.setItem(SOLVED_KEY, JSON.stringify([...set]));
  } catch {
    // storage unavailable (e.g. blocked): the mark lasts only until the page is closed
  }
}

function solvedToggle(q, checked) {
  const box = el('label', null, 'solved');
  const input = el('input');
  input.type = 'checkbox';
  input.checked = checked;
  input.dataset.key = questionKey(q);
  input.setAttribute('aria-label', `Λυμένο: ${questionTitle(q)}, ${q.έτος == null ? 'άσκηση εξάσκησης' : `${q.μήνας} ${q.έτος}`}`);
  box.title = 'Σημείωσε ως λυμένο';
  box.append(input);
  return box;
}

// One handler for all checkboxes; also syncs copies of the same question in the open list.
bodyEl.addEventListener('change', e => {
  const input = e.target;
  if (!input.matches('.solved input')) return;
  setSolved(input.dataset.key, input.checked);
  for (const other of bodyEl.querySelectorAll('.solved input')) {
    if (other.dataset.key !== input.dataset.key) continue;
    other.checked = input.checked;
    other.closest('li').classList.toggle('is-solved', input.checked);
  }
});

function questionList(questions) {
  if (!questions.length) return el('p', 'Δεν υπάρχουν παλιά θέματα για αυτό το κεφάλαιο.', 'empty');
  const solved = loadSolved();
  const ul = el('ul', null, 'q');
  for (const q of [...questions].sort((a, b) => sortKey(b) - sortKey(a))) {
    const text = el('div', null, 'q-text');
    text.append(el('div', questionTitle(q), 'q-title'), el('div', q.περιγραφή, 'q-desc'));
    // The whole row links to the exam's PDF in docs/ (served at the site root, see vite.config.js).
    const link = el('a', null, 'q-link');
    link.href = import.meta.env.BASE_URL + encodeURIComponent(q.αρχείο);
    link.target = '_blank';
    link.rel = 'noopener';
    link.title = `${q.αρχείο} (νέα καρτέλα)`;
    link.append(dateBadge(q), text);
    const isSolved = solved.has(questionKey(q));
    const li = el('li', null, isSolved ? 'is-solved' : null);
    li.append(link, solvedToggle(q, isSolved));
    ul.append(li);
  }
  return ul;
}

let activeTrigger = null;

function show(trigger, { crumb, title, starred, body }) {
  crumbEl.textContent = crumb;
  titleEl.replaceChildren(title);
  if (starred) {
    const badge = el('span', null, 'badge');
    const star = el('span', '★');
    star.setAttribute('aria-hidden', 'true');
    badge.append(star, 'Συχνά σε εξετάσεις');
    titleEl.append(badge);
  }
  bodyEl.replaceChildren(...body);
  bodyEl.scrollTop = 0;
  activeTrigger?.classList.remove('is-active');
  activeTrigger = trigger;
  trigger.classList.add('is-active');
  dialog.showModal();
}

function openTopic(chip) {
  const card = chip.closest('.card');
  const section = `${card.querySelector('.num').textContent} ${label(card.querySelector('.sec-name'))}`;
  const group = chip.closest('.group')?.querySelector('.group-label');
  const name = label(chip);
  const chapter = data.κεφάλαια.find(c => c.κεφάλαιο === name);
  show(chip, {
    crumb: group ? `${section} › ${label(group)}` : section,
    title: name,
    starred: chip.classList.contains('star'),
    body: [chapter ? questionList(chapter.θέματα) : el('p', 'Το κεφάλαιο δεν βρέθηκε στο exam-topics.json.', 'empty')],
  });
}

function openSection(button) {
  const num = button.querySelector('.num').textContent;
  const name = label(button.querySelector('.sec-name'));
  const chapters = data.κεφάλαια.filter(c => c.ενότητα === `${num}. ${name}`);
  const total = chapters.reduce((n, c) => n + c.θέματα.length, 0);
  show(button, {
    crumb: `Ενότητα ${num} · ${total} ${total === 1 ? 'θέμα' : 'θέματα'}`,
    title: name,
    starred: false,
    body: chapters.flatMap(c => [el('h3', `${c.κεφάλαιο} (${c.θέματα.length})`), questionList(c.θέματα)]),
  });
}

document.querySelector('main').addEventListener('click', e => {
  const chip = e.target.closest('.chip');
  if (chip) return openTopic(chip);
  const sec = e.target.closest('.sec');
  if (sec) openSection(sec);
});

dialog.addEventListener('close', () => {
  activeTrigger?.classList.remove('is-active');
  activeTrigger = null;
});
// Close when clicking the backdrop. Backdrop clicks target the dialog itself,
// as do clicks on its padding, so compare against the dialog's box.
for (const d of document.querySelectorAll('dialog')) {
  d.addEventListener('click', e => {
    if (e.target !== d) return;
    const r = d.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close();
  });
}

// Report popup. The message goes to the Cloudflare Worker in report-worker/, which
// holds the Telegram bot token (it must never ship in this static page) and forwards it.
const REPORT_URL = 'https://ai-exam-report.ai-exam-report-bot.workers.dev';
const reportDialog = document.getElementById('report-dialog');
const reportForm = document.getElementById('report-form');
const reportText = document.getElementById('report-text');
const reportStatus = document.getElementById('report-status');
const sendBtn = reportForm.querySelector('.send');

function setReportStatus(text, isError = false) {
  reportStatus.textContent = text;
  reportStatus.classList.toggle('err', isError);
}

document.getElementById('report-open').addEventListener('click', () => {
  setReportStatus('');
  reportDialog.showModal();
});

reportForm.addEventListener('submit', async e => {
  e.preventDefault();
  const text = reportText.value.trim();
  if (!text) return setReportStatus('Γράψτε πρώτα ένα μήνυμα.', true);
  sendBtn.disabled = true;
  setReportStatus('Αποστολή…');
  try {
    const res = await fetch(REPORT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, page: location.href }),
    });
    if (!res.ok) throw new Error(String(res.status));
    reportText.value = '';
    setReportStatus('Ευχαριστούμε! Το μήνυμα στάλθηκε.');
  } catch {
    setReportStatus('Η αποστολή απέτυχε. Δοκιμάστε ξανά αργότερα.', true);
  } finally {
    sendBtn.disabled = false;
  }
});
