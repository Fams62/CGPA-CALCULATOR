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
    if (!t.cr) return '';
    run.cr += t.cr; run.gp += t.gp;
    return `<tr><td>${i + 1}</td><td>${t.cr}</td><td>${t.gp.toFixed(1)}</td><td>${fmt(t)}</td><td>${t.cr ? fmt(run) : '–'}</td></tr>`;
  }).join('') || '<tr><td colspan="5">No semester data yet</td></tr>';
  $('chart').innerHTML = per.map((t, i) => !t.cr ? '' : `<div class="bar"><b>${t.cr ? fmt(t) : "·"}</b><div class="track"><div class="fill" style="height:${avg(t) / 4 * 100}%"></div></div><span>S${i + 1}</span></div>`).join('') || '<p class="empty">Add a grade to see progress.</p>';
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

// Unofficial transcript PDF
const who = read('gt-who') || {};
$('sname').value = who.name || ''; $('sindex').value = who.index || '';
$('sname').oninput = $('sindex').oninput = () => { try { localStorage.setItem('gt-who', JSON.stringify({ name: $('sname').value, index: $('sindex').value })); } catch {} };

function buildPdf(name, index) {
  const doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4' });
  let y;
  const text = (s, x, size = 10, bold = false) => { doc.setFont('helvetica', bold ? 'bold' : 'normal'); doc.setFontSize(size); doc.text(String(s), x, y); };
  const header = () => {
    doc.setTextColor(232, 222, 225); doc.setFont('helvetica', 'bold'); doc.setFontSize(80);
    doc.text('UNOFFICIAL', 45, 230, { angle: 52 });
    doc.setTextColor(30, 20, 24); y = 18;
    if (logo) { const w = Math.min(30, 16 * logo.ratio); doc.addImage(logo.data, 'PNG', 195 - w, 24, w, w / logo.ratio); }
    text('UNOFFICIAL TRANSCRIPT (SELF-REPORTED)', 15, 15, true); y += 6;
    text('Generated by EdgeNova GradeTrack. Not issued or verified by any university.', 15, 9); y += 8;
    text('Name: ' + name, 15, 11, true); y += 6;
    text('Index number: ' + index, 15, 11); y += 6;
    text('Grading scale: ' + uni.toUpperCase() + '     Date: ' + new Date().toLocaleDateString('en-GB'), 15, 10); y += 9;
  };
  const room = h => { if (y + h > 280) { doc.addPage(); header(); } };
  header();
  const run = { cr: 0, gp: 0 };
  data.sems.forEach((list, i) => {
    const done = list.filter(counts);
    if (!done.length) return;
    const t = totals(list); run.cr += t.cr; run.gp += t.gp;
    room(22 + done.length * 6);
    text(`Level ${(Math.floor(i / 2) + 1) * 100}, Semester ${i % 2 + 1}`, 15, 11, true); y += 6;
    text('Course name', 15, 9, true); text('Credit hours', 125, 9, true); text('Grade', 155, 9, true); text('Points', 178, 9, true);
    doc.line(15, y + 2, 195, y + 2); y += 7;
    done.forEach(c => {
      text(doc.splitTextToSize(c.code || '(unnamed course)', 105)[0], 15); text(c.credits, 125); text(c.grade, 155); text((c.credits * pointFor(c.grade)).toFixed(1), 178); y += 6;
    });
    text(`SGPA: ${fmt(t)}     CGPA to date: ${fmt(run)}`, 15, 10, true); y += 10;
  });
  room(14);
  text(`Final CGPA: ${avg(run).toFixed(2)}   (${classify(run)})`, 15, 13, true); y += 6;
  text(`Total credit hours: ${run.cr}     Total grade points: ${run.gp.toFixed(1)}`, 15, 10);
  const n = doc.getNumberOfPages();
  for (let p = 1; p <= n; p++) { doc.setPage(p); y = 290; text(`Unofficial. Entered by the student. Page ${p} of ${n}`, 15, 8); }
  return doc;
}

$('pdf').onclick = async () => {
  const say = m => $('msg').textContent = m;
  const name = $('sname').value.trim(), index = $('sindex').value.trim();
  if (!name || !index) return say('Enter your full name and index number.');
  if (!data.sems.some(l => l.some(counts))) return say('Add at least one course with credit hours and a grade.');
  if (!window.jspdf) return say('The PDF tool did not load. Check your internet connection and reload.');
  const doc = buildPdf(name, index);
  const filename = 'Unofficial-Transcript-' + (index.replace(/[^a-z0-9]+/gi, '-') || 'student') + '.pdf';
  try {
    if (window.claude && window.claude.use) {
      const downloads = await window.claude.use('downloads');
      if (!downloads) return say('Downloads are not available in this view.');
      await downloads.save({ filename, data: doc.output('blob') });
    } else doc.save(filename);
    say('PDF ready. Open it to print.');
  } catch { say('The PDF was not saved. Tap Download PDF to try again.'); }
};

// EdgeNova logo: uses logo.png beside index.html, otherwise the copy on the EdgeNova website
let logo = null;
(function loadLogo(sources) {
  if (!sources.length) return;
  const img = new Image();
  if (sources[0].startsWith('http')) img.crossOrigin = 'anonymous';
  img.onerror = () => loadLogo(sources.slice(1));
  img.onload = () => {
    const mark = document.querySelector('.brand i');
    const shown = img.cloneNode(); shown.alt = ''; shown.className = 'logo';
    mark.replaceWith(shown);
    try {
      const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
      c.getContext('2d').drawImage(img, 0, 0);
      logo = { data: c.toDataURL('image/png'), ratio: c.width / c.height };
    } catch {} // browsers block this for pages opened straight from disk
  };
  img.src = sources[0];
})(['logo.png', 'https://website-two-vert-26.vercel.app/images/logo.png']);

// Hide / show sections
const hidden = read('gt-hidden') || {};
document.querySelectorAll('.panel, .stats').forEach((sec, i) => {
  const h2 = sec.querySelector('h2');
  const name = i === 0 ? 'Summary' : sec.querySelector('#semTitle') ? 'Courses' : h2.textContent;
  const key = ['summary', 'courses', 'progress', 'scale', 'transcript'][i];
  const box = document.createElement('div'); box.className = 'fold';
  const bar = document.createElement('div'); bar.className = 'foldbar';
  const label = document.createElement('span'); label.textContent = name;
  const btn = document.createElement('button'); btn.type = 'button';
  sec.before(box); bar.append(label, btn); box.append(bar, sec);
  const apply = () => { sec.hidden = !!hidden[key]; label.style.visibility = hidden[key] ? 'visible' : 'hidden'; btn.textContent = hidden[key] ? 'Show' : 'Hide'; btn.setAttribute('aria-expanded', !hidden[key]); btn.setAttribute('aria-label', `${btn.textContent} ${key} section`); };
  btn.onclick = () => { hidden[key] = !hidden[key]; apply(); try { localStorage.setItem('gt-hidden', JSON.stringify(hidden)); } catch {} };
  apply();
});

// Phone dock and swipeable semester tabs
const syncDock = () => {
  $('dsgpa').textContent = $('sgpa').textContent;
  $('dcgpa').textContent = $('cgpa').textContent;
  $('dadd').disabled = $('add').disabled;
  $('dnext').disabled = $('next').disabled;
};
const showTab = () => {
  const t = $('tabs'), b = t.querySelector('[aria-current=true]');
  if (b) t.scrollLeft = b.offsetLeft - t.offsetLeft - (t.clientWidth - b.offsetWidth) / 2;
};
const baseUpdate = update;
update = function () { const x = $('tabs').scrollLeft; baseUpdate(); $('tabs').scrollLeft = x; syncDock(); };
const baseGo = go;
go = function (i) { baseGo(i); showTab(); };
function openCourses() { const p = $('add').closest('.panel'); if (p.hidden) p.previousElementSibling.querySelector('button').click(); }
$('dadd').onclick = () => {
  openCourses(); $('add').click();
  const last = $('rows').lastElementChild.querySelector('input');
  last.focus({ preventScroll: true }); last.scrollIntoView({ block: 'center' });
};
$('dnext').onclick = () => { openCourses(); $('next').click(); $('semTitle').scrollIntoView({ block: 'center' }); };
update(); showTab();
