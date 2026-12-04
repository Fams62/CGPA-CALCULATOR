const SEMS = 8, MAX = 10;
// [grade, point, min mark, max mark]. Both universities currently use this scale.
const SCALE = [['A',4,80,100],['B+',3.5,75,79],['B',3,70,74],['C+',2.5,65,69],['C',2,60,64],['D+',1.5,55,59],['D',1,50,54],['E',0,0,49]];
const UNIS = { usted: SCALE, uew: SCALE };
const $ = id => document.getElementById(id);
const blank = () => ({ code: '', credits: 3, grade: '' });
const fresh = () => ({ current: 0, sems: Array.from({ length: SEMS }, () => [blank()]) });

function read(key) { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } }
function save() { try { localStorage.setItem('gt-' + uni, JSON.stringify(data)); localStorage.setItem('gt-uni', JSON.stringify(uni)); } catch {} }
function load(u) { const d = read('gt-' + u); return d && d.sems && d.sems.length === SEMS ? d : fresh(); }

let uni = read('gt-uni') === 'uew' ? 'uew' : 'usted';
let data = load(uni);

const pointFor = grade => { const g = UNIS[uni].find(s => s[0] === grade); return g ? g[1] : null; };
const counts = c => pointFor(c.grade) !== null && c.credits >= 1 && c.credits <= 12;

function totals(courses) {
  return courses.filter(counts).reduce((t, c) => ({ cr: t.cr + Number(c.credits), gp: t.gp + c.credits * pointFor(c.grade) }), { cr: 0, gp: 0 });
}
const avg = t => t.cr ? t.gp / t.cr : 0;
const fmt = t => t.cr ? avg(t).toFixed(2) : '–';

function classify(t) {
  if (!t.cr) return 'No courses yet';
  const g = Number(avg(t).toFixed(2));
  return g >= 3.5 ? 'First Class' : g >= 3 ? 'Second Class Upper' : g >= 2.5 ? 'Second Class Lower' : g >= 2 ? 'Third Class' : g >= 1 ? 'Pass' : 'Fail';
}

function renderRows() {
  const list = data.sems[data.current];
  $('rows').innerHTML = '';
  list.forEach((c, i) => {
    const row = document.createElement('div');
    row.className = 'row';
    row.innerHTML = `<input class="code" id="code${i}" placeholder="Course name ${i + 1}" aria-label="Course name">
      <input class="cr" id="cr${i}" type="number" min="1" max="12" step="1" aria-label="Credit hours" placeholder="Credits">
      <select id="gr${i}" aria-label="Grade"><option value="">Grade</option>${UNIS[uni].map(s => `<option>${s[0]}</option>`).join('')}</select>
      <button type="button" class="del" aria-label="Remove course">✕</button>`;
    const [code, cr, gr] = row.querySelectorAll('input,select');
    code.value = c.code; cr.value = c.credits; gr.value = c.grade;
    code.oninput = () => { c.code = code.value; save(); };
    cr.oninput = () => { c.credits = cr.value === '' ? '' : Number(cr.value); update(); };
    gr.onchange = () => { c.grade = gr.value; update(); };
    row.querySelector('.del').onclick = () => { list.splice(i, 1); if (!list.length) list.push(blank()); renderRows(); update(); };
    $('rows').appendChild(row);
  });
  $('semTitle').textContent = `Level ${(Math.floor(data.current / 2) + 1) * 100}, Semester ${data.current % 2 + 1}`;
  $('count').textContent = `${list.length} of ${MAX} courses`;
  $('add').disabled = list.length >= MAX;
  $('prev').disabled = data.current === 0;
  $('next').disabled = data.current === SEMS - 1;
}

function update() {
  const per = data.sems.map(totals);
  const run = { cr: 0, gp: 0 };
  $('summary').innerHTML = per.map((t, i) => {
    run.cr += t.cr; run.gp += t.gp;
    return `<tr><td>${i + 1}</td><td>${t.cr}</td><td>${t.gp.toFixed(1)}</td><td>${fmt(t)}</td><td>${t.cr ? fmt(run) : '–'}</td></tr>`;
  }).join('');
  $('chart').innerHTML = per.map((t, i) => `<div class="bar"><b>${t.cr ? fmt(t) : "·"}</b><div class="track"><div class="fill" style="height:${avg(t) / 4 * 100}%"></div></div><span>S${i + 1}</span></div>`).join('');
  document.querySelectorAll('#rows select').forEach(s => s.dataset.g = s.value);
  $('cgpa').textContent = avg(run).toFixed(2);
  $('class').textContent = classify(run);
  $('ring').style.setProperty('--p', avg(run) / 4 * 100);
  $('sgpa').textContent = avg(per[data.current]).toFixed(2);
  $('credits').textContent = run.cr;
  $('points').textContent = run.gp.toFixed(1);
  $('filled').textContent = `${per.filter(t => t.cr).length} / ${SEMS}`;
  $('tabs').innerHTML = per.map((t, i) => `<button type="button" data-i="${i}" aria-current="${i === data.current}">Sem ${i + 1}<span>${fmt(t)}</span></button>`).join('');
  save();
}

function go(i) { data.current = i; disarm(); renderRows(); update(); }

function setUni(u) {
  uni = u; data = load(u);
  document.body.dataset.uni = u;
  document.querySelectorAll('[data-uni]').forEach(b => b.tagName === 'BUTTON' && b.setAttribute('aria-pressed', b.dataset.uni === u));
  $('scale').innerHTML = UNIS[u].map(s => `<div class="chip"><b>${s[0]}</b>${s[2]}–${s[3]}<br>${s[1].toFixed(1)} pts</div>`).join('');
  go(data.current);
}

let armed;
function disarm() { clearTimeout(armed); armed = null; $('clear').textContent = 'Clear semester'; }
$('clear').onclick = () => {
  if (!armed) { $('clear').textContent = 'Tap again to clear'; armed = setTimeout(disarm, 4000); return; }
  data.sems[data.current] = [blank()]; go(data.current);
};
$('add').onclick = () => { const l = data.sems[data.current]; if (l.length < MAX) { l.push(blank()); renderRows(); update(); } };
$('prev').onclick = () => go(Math.max(0, data.current - 1));
$('next').onclick = () => go(Math.min(SEMS - 1, data.current + 1));
$('tabs').onclick = e => { const b = e.target.closest('button'); if (b) go(+b.dataset.i); };
document.querySelectorAll('button[data-uni]').forEach(b => b.onclick = () => setUni(b.dataset.uni));
$('theme').onclick = () => {
  const r = document.documentElement;
  const dark = r.dataset.theme ? r.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  r.dataset.theme = dark ? 'light' : 'dark';
};
setUni(uni);
