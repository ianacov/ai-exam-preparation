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

function questionList(questions) {
  if (!questions.length) return el('p', 'Δεν υπάρχουν παλιά θέματα για αυτό το κεφάλαιο.', 'empty');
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
    const li = el('li');
    li.append(link);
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
dialog.addEventListener('click', e => {
  if (e.target !== dialog) return;
  const r = dialog.getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
});
