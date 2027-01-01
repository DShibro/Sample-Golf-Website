{
const $ = id => document.getElementById(id);

// Edit prices here. Each pair is [Monday to Thursday, Friday to Sunday], in dollars per golfer.
const RATES = {
  '18 holes': [74, 96],
  '18 holes, twilight': [49, 59],
  '9 holes': [42, 54],
  '9 holes, twilight': [32, 38],
};
const TWILIGHT = 14 * 60; // 2 PM, in minutes after midnight

// Each hole: [par, handicap, back, middle, forward]
const HOLES = [
  [4,11,388,352,296],[5,5,528,486,421],[3,17,164,141,108],[4,3,431,392,331],[4,13,372,338,284],[3,15,187,158,121],[4,7,402,365,308],[5,9,541,498,430],[4,1,446,405,343],
  [4,10,395,358,301],[4,4,428,387,326],[3,18,152,131,102],[5,8,549,503,437],[4,12,379,341,287],[4,2,441,401,338],[3,16,193,165,127],[4,14,361,329,276],[5,6,556,512,441],
];

// Menu on phones
const toggle = open => { $('nav').classList.toggle('open', open); $('menu').setAttribute('aria-expanded', open); };
$('menu').onclick = () => toggle(!$('nav').classList.contains('open'));
$('nav').onclick = e => { if (e.target.matches('a')) toggle(false); };

// Scorecard and rates
const sum = (list, i) => list.reduce((t, h) => t + h[i], 0);
const fmt = n => n.toLocaleString('en-US');
const total = (label, list) => `<tr class="sum"><td>${label}</td><td>${sum(list, 0)}</td><td>${fmt(sum(list, 2))}</td><td>${fmt(sum(list, 3))}</td><td>${fmt(sum(list, 4))}</td><td></td></tr>`;
$('cards').innerHTML = [0, 9].map(from => {
  const nine = HOLES.slice(from, from + 9);
  return `<table><thead><tr><th>Hole</th><th>Par</th><th>Back</th><th>Middle</th><th>Front</th><th>Handicap</th></tr></thead><tbody>${
    nine.map((h, i) => `<tr><td>${from + i + 1}</td><td>${h[0]}</td><td>${h[2]}</td><td>${h[3]}</td><td>${h[4]}</td><td>${h[1]}</td></tr>`).join('')
  }${total(from ? 'In' : 'Out', nine)}${from ? total('Total', HOLES) : ''}</tbody></table>`;
}).join('');
$('fwd').textContent = fmt(sum(HOLES, 4));
$('rate').innerHTML = Object.entries(RATES).map(([k, [a, b]]) => `<tr><td>${k}</td><td>$${a}</td><td>$${b}</td></tr>`).join('');

// Tee times
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const plus = n => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
const clock = m => `${(m / 60 | 0) % 12 || 12}:${String(m % 60).padStart(2, '0')} ${m < 720 ? 'AM' : 'PM'}`;
const chosen = name => +document.querySelector(`input[name=${name}]:checked`).value;
let time = null;

$('day').min = plus(1); $('day').max = plus(60); $('day').value = plus(1);

// Sample availability: 0 to 4 open spots, always the same for a given day and time.
const spots = (day, m) => { let x = m * 7919; for (const c of day) x = (x * 31 + c.charCodeAt(0)) % 1000003; return [0, 4, 2, 4, 3, 1, 4][x % 7]; };
const validDay = () => $('day').value && $('day').checkValidity();
const price = () => {
  const weekday = new Date($('day').value + 'T12:00').getDay();
  return RATES[`${chosen('h')} holes${time >= TWILIGHT ? ', twilight' : ''}`][weekday === 0 || weekday > 4 ? 1 : 0];
};

const summary = () => {
  $('done').textContent = '';
  if (time === null) { $('when').textContent = 'Pick a time to see your total.'; $('total').textContent = ''; return; }
  const n = chosen('n');
  const date = new Date($('day').value + 'T12:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  $('when').textContent = `${date} at ${clock(time)}. ${n} golfer${n > 1 ? 's' : ''}, ${chosen('h')} holes, $${price()} each.`;
  $('total').textContent = `$${price() * n}`;
};

const draw = () => {
  const day = $('day').value, n = chosen('n');
  if (!validDay()) { time = null; $('slots').innerHTML = '<h3>Choose a day within the next 60 days.</h3>'; return summary(); }
  if (time !== null && spots(day, time) < n) time = null;
  const last = chosen('h') === 9 ? 16 * 60 : 15 * 60;
  if (time > last) time = null;
  $('slots').innerHTML = [['Morning', 420, 700], ['Midday', 720, 820], ['Twilight', TWILIGHT, last]].map(([label, from, to]) => {
    let out = '';
    for (let m = from; m <= to; m += 20) {
      const full = spots(day, m) < n;
      out += `<label class="slot"><input type="radio" name="t" value="${m}" ${full ? 'disabled' : ''} ${m === time ? 'checked' : ''}><span>${clock(m)}</span></label>`;
    }
    return `<h3>${label}</h3><div class="slots">${out}</div>`;
  }).join('');
  summary();
};

$('book').addEventListener('change', e => {
  if (e.target.name === 't') { time = +e.target.value; summary(); }
  else if (e.target.id === 'day' || 'nh'.includes(e.target.name || '-')) draw();
});
$('book').addEventListener('submit', e => {
  e.preventDefault();
  $('done').textContent = time === null
    ? 'Pick a tee time first.'
    : `Thanks, ${$('name').value.trim()}. On a live site, ${clock(time)} would now be requested. This is a demo, so nothing was sent.`;
});
$('ask').addEventListener('submit', e => {
  e.preventDefault();
  $('sent').textContent = `Thanks, ${$('who').value.trim()}. On a live site this would reach the golf shop. This is a demo, so nothing was sent.`;
});

// Keep what a visitor typed if the page reloads (this tab only).
const KEEP = ['day', 'name', 'email', 'topic', 'who', 'reply', 'msg'];
try {
  const saved = JSON.parse(sessionStorage.getItem('limpkin') || '{}');
  KEEP.forEach(id => { if (saved[id]) $(id).value = saved[id]; });
  if (saved.n) $('n' + saved.n).checked = true;
  if (saved.h) $('h' + saved.h).checked = true;
  time = saved.time ?? null;
} catch {}
const save = () => { try { sessionStorage.setItem('limpkin', JSON.stringify({ ...Object.fromEntries(KEEP.map(id => [id, $(id).value])), n: chosen('n'), h: chosen('h'), time })); } catch {} };
document.addEventListener('input', save);
document.addEventListener('change', save);
draw();
}
