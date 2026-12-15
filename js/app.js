import { EX } from './exercises.js';
import { WORKOUTS } from './workouts.js';
import { VARIANTS, TOTAL_DAYS, dayPlan, phaseInfo } from './plan.js';

// ---------- Speicher ----------
const KEY_SETTINGS = 'p90x.settings';
const KEY_LOG = 'p90x.log';
const today = () => new Date().toLocaleDateString('sv-SE'); // lokales Datum JJJJ-MM-TT

const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const save = (k, v) => localStorage.setItem(k, JSON.stringify(v));

// Dree startet Classic am 15.12.2026 (änderbar unter Einstellungen).
let settings = { variant: 'classic', start: '2026-12-15', equip: 'hanteln', ...load(KEY_SETTINGS, {}) };
let log = load(KEY_LOG, {});
if (!localStorage.getItem(KEY_SETTINGS)) save(KEY_SETTINGS, settings);

const saveSettings = () => save(KEY_SETTINGS, settings);
const saveLog = () => save(KEY_LOG, log);
const logKey = (day, wid) => `${day}|${wid}`;
const getEntry = (day, wid) => log[logKey(day, wid)];
const ensureEntry = (day, wid) => (log[logKey(day, wid)] ??= { sets: {}, equip: settings.equip });

// ---------- Datum ----------
const parseDate = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const fmtDate = (d) => d.toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'short' });
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const dayDate = (day) => addDays(parseDate(settings.start), day - 1);
function currentDay() {
  const t = parseDate(today());
  return Math.round((t - parseDate(settings.start)) / 86400000) + 1;
}

// ---------- Hilfen ----------
const $ = (sel) => document.querySelector(sel);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const disc = (n) => String(n).padStart(2, '0');
const workoutDone = (day, wid) => !!getEntry(day, wid)?.done;
function dayStatus(day) {
  const p = dayPlan(settings.variant, day);
  if (p.rest) return getEntry(day, 'rest')?.done || workoutDone(day, 'xStretch') ? 'done' : 'rest';
  const all = p.sessions.flatMap((s) => s.w);
  const n = all.filter((w) => workoutDone(day, w)).length;
  return n === 0 ? 'open' : n === all.length ? 'done' : 'partial';
}

// Letzter Wert derselben Übung an derselben Stelle im selben Workout (vor diesem Tag).
function previous(wid, idx, day) {
  let best = null;
  for (const [k, e] of Object.entries(log)) {
    const [d, w] = k.split('|');
    if (w !== wid || +d === day || !e.sets?.[idx]) continue;
    const v = e.sets[idx];
    if (!Object.values(v).some((x) => x !== '' && x != null)) continue;
    if (!best || +d > best.day) best = { day: +d, v };
  }
  return best;
}

// ---------- Ansichten ----------
function viewToday() {
  const d = currentDay();
  if (d < 1) {
    return `<section class="card"><h2>Noch ${1 - d} Tag(e) bis zum Start</h2>
      <p>Tag 1 ist am ${fmtDate(parseDate(settings.start))}.</p>
      <a class="btn" href="#/tag/1">Tag 1 ansehen</a></section>`;
  }
  if (d > TOTAL_DAYS) {
    return `<section class="card"><h2>Geschafft!</h2><p>Die 13 Wochen sind vorbei. Unter Verlauf siehst du alle Einträge.</p>
      <a class="btn" href="#/verlauf">Zum Verlauf</a></section>`;
  }
  return viewDay(d);
}

function discCard(day, wid, when) {
  const w = WORKOUTS[wid];
  const done = workoutDone(day, wid);
  return `<a class="disc ${done ? 'done' : ''}" href="#/workout/${day}/${wid}">
    <div class="disc-no"><small>Disc</small>${disc(w.disc)}</div>
    <div class="disc-info">${when ? `<span class="when">${when}</span>` : ''}
      <strong>${esc(w.name)}</strong><span>${esc(w.de)} · ca. ${w.min} min</span></div>
    <div class="disc-check">${done ? '✓' : '›'}</div></a>`;
}

function viewDay(day) {
  const isToday = day === currentDay();
  const p = dayPlan(settings.variant, day);
  const { block, phase } = phaseInfo(p.week);
  let body = '';
  if (p.rest) {
    const restDone = getEntry(day, 'rest')?.done;
    body = `<p class="muted">Tag 7: Pause oder X Stretch, du hast die Wahl.</p>
      ${discCard(day, 'xStretch')}
      <button class="btn ${restDone ? 'ghost' : ''}" data-act="rest" data-day="${day}">${restDone ? 'Pause eingetragen ✓' : 'Heute Pause eintragen'}</button>`;
  } else {
    body = p.sessions.map((s) => s.w.map((wid, i) => discCard(day, wid, i === 0 ? s.when : null)).join('')).join('');
    const discs = [...new Set(p.sessions.flatMap((s) => s.w).map((w) => disc(WORKOUTS[w].disc)))];
    body = `<p class="muted">Bereitlegen: Disc ${discs.join(' + ')}</p>` + body;
  }
  return `<section class="dayhead">
      <div class="nav-day">
        ${day > 1 ? `<a href="#/tag/${day - 1}" aria-label="Vortag">‹</a>` : '<span></span>'}
        <div><h1>${isToday ? 'Heute · ' : ''}Tag ${day} <small>von ${TOTAL_DAYS}</small></h1>
        <p>${fmtDate(dayDate(day))} · Woche ${p.week} · Block ${block}<br>${phase} · ${VARIANTS[settings.variant].label}</p></div>
        ${day < TOTAL_DAYS ? `<a href="#/tag/${day + 1}" aria-label="Folgetag">›</a>` : '<span></span>'}
      </div></section>
    <section>${body}</section>
    ${!isToday && day !== currentDay() && currentDay() >= 1 && currentDay() <= TOTAL_DAYS ? '<a class="link" href="#/heute">Zurück zu heute</a>' : ''}`;
}

function inputsFor(type, v = {}, prev) {
  const pv = prev?.v || {};
  const num = (field, label, ph, step = 1) => `
    <label class="num"><span>${label}</span>
      <div class="stepper">
        <button type="button" data-step="-${step}" aria-label="${label} weniger">−</button>
        <input type="number" inputmode="decimal" step="${step}" min="0" data-f="${field}" value="${esc(v[field] ?? '')}" placeholder="${esc(ph ?? '')}">
        <button type="button" data-step="${step}" aria-label="${label} mehr">+</button>
      </div></label>`;
  const parts = [];
  if (type === 'r' || type === 'rw') parts.push(num('r', 'Wdh.', pv.r));
  if (type === 'lr' || type === 'lrw') parts.push(num('l', 'Links', pv.l), num('rr', 'Rechts', pv.rr));
  if (type === 'sec') parts.push(num('sec', 'Sekunden', pv.sec, 5));
  if (type === 'rw' || type === 'lrw') parts.push(num('w', 'kg', pv.w, 0.5));
  return parts.join('');
}

function viewWorkout(day, wid) {
  const w = WORKOUTS[wid];
  if (!w) return '<p>Workout nicht gefunden.</p>';
  const e = getEntry(day, wid) || { sets: {}, equip: settings.equip };
  const equip = e.equip || settings.equip;
  const usesWeights = w.sets?.some((s) => s.t.endsWith('w'));
  let list = '';
  if (w.sets) {
    list = w.sets.map((s, i) => {
      const x = EX[s.id];
      const prev = previous(wid, i, day);
      const prevTxt = prev ? fmtPrev(s.t, prev.v) : '';
      return `<li class="set ${s.bonus ? 'bonus' : ''}" data-idx="${i}">
        <div class="set-head">
          <span class="nr">${i + 1}</span>
          <div class="set-name"><strong>${esc(x.de)}${s.label ? ` · ${esc(s.label)}` : ''}</strong>
            <small>${esc(x.n)}${s.bonus ? ' · Bonusrunde, optional' : ''}${w.target ? ` · Ziel ${w.target}` : ''}</small></div>
          <button type="button" class="info" data-toggle="${i}" aria-label="Beschreibung">?</button>
        </div>
        <div class="desc" id="desc-${i}" hidden><p>${esc(x.d)}</p><p><em>Leichter:</em> ${esc(x.e)}</p>
          <a href="#/uebung/${s.id}">Verlauf dieser Übung</a></div>
        <div class="inputs">${inputsFor(s.t, e.sets[i], prev)}</div>
        ${prevTxt ? `<small class="prev">Letztes Mal (Tag ${prev.day}): ${prevTxt}</small>` : ''}
      </li>`;
    }).join('');
    list = `<ol class="sets">${list}</ol>`;
  } else {
    list = `${w.note ? `<p class="muted">${esc(w.note)}</p>` : ''}<ol class="moves">${w.moves.map(([n, d]) => `<li><strong>${esc(n)}</strong><span>${esc(d)}</span></li>`).join('')}</ol>`;
  }
  return `<section class="dayhead"><a class="link" href="#/tag/${day}">‹ Tag ${day}</a>
      <h1><span class="badge">Disc ${disc(w.disc)}</span> ${esc(w.name)}</h1>
      <p>${esc(w.de)} · ca. ${w.min} min<br><small>Du brauchst: ${esc(w.gear)}</small></p>
      ${usesWeights ? `<div class="switch" role="radiogroup" aria-label="Widerstand">
        <button role="radio" aria-checked="${equip === 'hanteln'}" data-equip="hanteln" data-day="${day}" data-wid="${wid}">Hanteln</button>
        <button role="radio" aria-checked="${equip === 'baender'}" data-equip="baender" data-day="${day}" data-wid="${wid}">Bänder</button>
        <span class="knob ${equip === 'baender' ? 'right' : ''}"></span></div>` : ''}
    </section>
    <form id="wlog" data-day="${day}" data-wid="${wid}">${list}
      <label class="note"><span>Notiz</span><textarea data-note rows="2" placeholder="z. B. Klimmzüge mit Stuhl">${esc(e.note || '')}</textarea></label>
      <button type="button" class="btn ${e.done ? 'ghost' : ''}" data-act="done" data-day="${day}" data-wid="${wid}">${e.done ? 'Erledigt ✓ (zum Zurücknehmen tippen)' : 'Workout erledigt'}</button>
    </form>`;
}

function fmtPrev(t, v) {
  const p = [];
  if (v.r) p.push(`${v.r} Wdh.`);
  if (v.l || v.rr) p.push(`L ${v.l || 0} / R ${v.rr || 0}`);
  if (v.sec) p.push(`${v.sec} s`);
  if (v.w) p.push(`${v.w} kg`);
  return p.join(', ');
}

function viewPlan() {
  const cd = currentDay();
  let html = `<h1>13-Wochen-Plan <small>${VARIANTS[settings.variant].label}</small></h1>
    <p class="muted">Tippe auf einen Tag. Grün = erledigt, Gelb = teilweise.</p>`;
  for (let wk = 1; wk <= 13; wk++) {
    const { block } = phaseInfo(wk);
    const rec = wk === 4 || wk === 8 || wk === 13;
    html += `<div class="week ${rec ? 'rec' : ''}"><div class="wk">W${wk}<small>B${block}</small></div>`;
    for (let i = 1; i <= 7; i++) {
      const day = (wk - 1) * 7 + i;
      const p = dayPlan(settings.variant, day);
      const label = p.rest ? '–' : p.sessions.map((s) => disc(WORKOUTS[s.w[0]].disc)).join('/');
      html += `<a href="#/tag/${day}" class="cell ${dayStatus(day)} ${day === cd ? 'today' : ''}" title="Tag ${day}">
        <small>${day}</small>${label}</a>`;
    }
    html += '</div>';
  }
  html += `<p class="muted">Zahlen in den Feldern = Disc-Nummer des Haupt-Workouts. „–“ = Pause oder X Stretch.</p>`;
  return html;
}

function viewExercises() {
  const items = Object.values(WORKOUTS).sort((a, b) => a.disc - b.disc).map((w, i) => {
    const wid = Object.keys(WORKOUTS).find((k) => WORKOUTS[k] === w);
    let inner;
    if (w.sets) {
      const ids = [...new Set(w.sets.map((s) => s.id))];
      inner = ids.map((id) => `<li><a href="#/uebung/${id}"><strong>${esc(EX[id].de)}</strong><small>${esc(EX[id].n)}</small></a></li>`).join('');
    } else {
      inner = w.moves.map(([n, d]) => `<li class="plain"><strong>${esc(n)}</strong><small>${esc(d)}</small></li>`).join('');
    }
    return `<details><summary><span class="badge">Disc ${disc(w.disc)}</span> ${esc(w.name)} <small>${esc(w.de)}</small></summary>
      ${w.note ? `<p class="muted">${esc(w.note)}</p>` : ''}<p class="muted">Du brauchst: ${esc(w.gear)}</p><ul class="exlist">${inner}</ul></details>`;
  }).join('');
  return `<h1>Übungen</h1><p class="muted">Kurzbeschreibungen in eigenen Worten, für Tage ohne DVD-Player.</p>${items}`;
}

function viewExercise(id) {
  const x = EX[id];
  if (!x) return '<p>Übung nicht gefunden.</p>';
  const hist = [];
  for (const [k, e] of Object.entries(log)) {
    const [d, wid] = k.split('|');
    const w = WORKOUTS[wid];
    if (!w?.sets) continue;
    w.sets.forEach((s, i) => {
      const v = e.sets?.[i];
      if (s.id === id && v && Object.values(v).some((z) => z !== '' && z != null)) hist.push({ day: +d, txt: fmtPrev(s.t, v), wid, label: s.label });
    });
  }
  hist.sort((a, b) => b.day - a.day);
  const used = Object.entries(WORKOUTS).filter(([, w]) => w.sets?.some((s) => s.id === id)).map(([, w]) => `Disc ${disc(w.disc)} ${w.name}`);
  return `<a class="link" href="javascript:history.back()">‹ Zurück</a>
    <h1>${esc(x.de)}</h1><p class="muted">${esc(x.n)} · in ${esc(used.join(', '))}</p>
    <section class="card"><h3>So geht's</h3><p>${esc(x.d)}</p><h3>Leichter</h3><p>${esc(x.e)}</p></section>
    <h3>Dein Verlauf</h3>
    ${hist.length ? `<ul class="hist">${hist.map((h) => `<li><a href="#/workout/${h.day}/${h.wid}">Tag ${h.day}</a> ${h.label ? `(${esc(h.label)}) ` : ''}${esc(h.txt)}</li>`).join('')}</ul>` : '<p class="muted">Noch keine Einträge.</p>'}`;
}

function viewHistory() {
  const days = Object.keys(log).map((k) => +k.split('|')[0]);
  const doneDays = new Set();
  for (let d = 1; d <= TOTAL_DAYS; d++) if (dayStatus(d) === 'done') doneDays.add(d);
  const cd = Math.min(Math.max(currentDay(), 0), TOTAL_DAYS);
  const missed = [];
  for (let d = 1; d < cd; d++) if (!doneDays.has(d)) missed.push(d);
  const pct = Math.round((doneDays.size / TOTAL_DAYS) * 100);
  const recent = [...new Set(days)].sort((a, b) => b - a).slice(0, 14);
  return `<h1>Verlauf</h1>
    <section class="card"><div class="progress"><div style="width:${pct}%"></div></div>
      <p><strong>${doneDays.size}</strong> von ${TOTAL_DAYS} Tagen erledigt (${pct} %).</p>
      ${missed.length ? `<p class="muted">Offen geblieben: ${missed.map((d) => `<a href="#/tag/${d}">Tag ${d}</a>`).join(', ')}</p>` : ''}
    </section>
    <h3>Zuletzt eingetragen</h3>
    ${recent.length ? `<ul class="hist">${recent.map((d) => {
      const ws = Object.keys(log).filter((k) => +k.split('|')[0] === d).map((k) => k.split('|')[1]).filter((w) => WORKOUTS[w]);
      return `<li><a href="#/tag/${d}">Tag ${d}</a> · ${fmtDate(dayDate(d))} · ${ws.map((w) => esc(WORKOUTS[w].de)).join(', ') || 'Pause'}</li>`;
    }).join('')}</ul>` : '<p class="muted">Noch nichts eingetragen.</p>'}
    <p class="muted">Den Verlauf einzelner Übungen findest du unter Übungen.</p>`;
}

function viewSettings() {
  return `<h1>Einstellungen</h1>
    <section class="card form">
      <label><span>Variante</span><select id="s-variant">
        ${Object.entries(VARIANTS).map(([k, v]) => `<option value="${k}" ${settings.variant === k ? 'selected' : ''}>${v.label}</option>`).join('')}
      </select></label>
      <label><span>Starttag (Tag 1)</span><input type="date" id="s-start" value="${settings.start}"></label>
      <div class="row"><button class="btn ghost" data-act="shift" data-n="1">Plan 1 Tag nach hinten</button>
        <button class="btn ghost" data-act="shift" data-n="-1">1 Tag nach vorn</button></div>
      <p class="muted">Hast du einen Tag ausgesetzt? Schieb den Plan einen Tag nach hinten. Deine Einträge bleiben am jeweiligen Trainingstag.</p>
      <label><span>Standard-Widerstand</span><select id="s-equip">
        <option value="hanteln" ${settings.equip === 'hanteln' ? 'selected' : ''}>Hanteln</option>
        <option value="baender" ${settings.equip === 'baender' ? 'selected' : ''}>Bänder</option></select></label>
      <p class="muted">Gewichte werden immer in kg eingetragen.</p>
    </section>
    <section class="card form"><h3>Datensicherung</h3>
      <p class="muted">Deine Einträge liegen nur auf diesem Gerät. Sichere sie ab und zu als Datei.</p>
      <div class="row"><button class="btn" data-act="export">Sichern (Datei)</button>
        <label class="btn ghost filebtn">Wiederherstellen<input type="file" accept="application/json" id="s-import" hidden></label></div>
    </section>
    <p class="muted small">Privates Trainingstagebuch. Workout-Namen und Disc-Nummern entsprechen deinem DVD-Set; Beschreibungen sind eigene Kurzfassungen. Bei Beschwerden Training abbrechen und ärztlich abklären.</p>`;
}

// ---------- Router ----------
function render() {
  const h = location.hash.replace(/^#\/?/, '') || 'heute';
  const [route, a, b] = h.split('/');
  let html;
  switch (route) {
    case 'tag': html = viewDay(Math.min(Math.max(+a || 1, 1), TOTAL_DAYS)); break;
    case 'workout': html = viewWorkout(+a, b); break;
    case 'plan': html = viewPlan(); break;
    case 'uebungen': html = viewExercises(); break;
    case 'uebung': html = viewExercise(a); break;
    case 'verlauf': html = viewHistory(); break;
    case 'einstellungen': html = viewSettings(); break;
    default: html = viewToday();
  }
  $('#main').innerHTML = html;
  const tab = { tag: 'heute', workout: 'heute', uebung: 'uebungen' }[route] || route || 'heute';
  document.querySelectorAll('nav a').forEach((n) => n.classList.toggle('active', n.dataset.tab === tab));
  if (route !== 'workout') window.scrollTo(0, 0);
}

// ---------- Eingaben ----------
document.addEventListener('input', (ev) => {
  const t = ev.target;
  const form = t.closest('#wlog');
  if (form) {
    const day = +form.dataset.day, wid = form.dataset.wid;
    const e = ensureEntry(day, wid);
    if (t.dataset.note !== undefined) e.note = t.value;
    else if (t.dataset.f) {
      const idx = t.closest('.set').dataset.idx;
      (e.sets[idx] ??= {})[t.dataset.f] = t.value;
      e.date = today();
    }
    saveLog();
  }
});

document.addEventListener('change', (ev) => {
  const t = ev.target;
  if (t.id === 's-variant') { settings.variant = t.value; saveSettings(); }
  if (t.id === 's-start' && t.value) { settings.start = t.value; saveSettings(); }
  if (t.id === 's-equip') { settings.equip = t.value; saveSettings(); }
  if (t.id === 's-import' && t.files[0]) {
    t.files[0].text().then((txt) => {
      const data = JSON.parse(txt);
      if (!data.log || !data.settings) throw new Error('Datei passt nicht');
      if (!confirm('Alle Einträge auf diesem Gerät durch die Sicherung ersetzen?')) return;
      log = data.log; settings = { ...settings, ...data.settings }; saveLog(); saveSettings(); render();
      alert('Wiederhergestellt.');
    }).catch((err) => alert('Konnte die Datei nicht lesen: ' + err.message));
  }
});

document.addEventListener('click', (ev) => {
  const t = ev.target.closest('button, [data-act]');
  if (!t) return;
  if (t.dataset.step) {
    const input = t.parentElement.querySelector('input');
    const step = parseFloat(t.dataset.step);
    const base = input.value === '' ? parseFloat(input.placeholder) || 0 : parseFloat(input.value);
    input.value = Math.max(0, Math.round((base + step) * 10) / 10);
    input.dispatchEvent(new Event('input', { bubbles: true }));
    return;
  }
  if (t.dataset.toggle !== undefined) {
    const d = document.getElementById('desc-' + t.dataset.toggle);
    d.hidden = !d.hidden;
    return;
  }
  if (t.dataset.equip) {
    const e = ensureEntry(+t.dataset.day, t.dataset.wid);
    e.equip = t.dataset.equip; saveLog();
    const sw = t.closest('.switch');
    sw.querySelectorAll('button').forEach((b) => b.setAttribute('aria-checked', b === t));
    sw.querySelector('.knob').classList.toggle('right', e.equip === 'baender');
    return;
  }
  const act = t.dataset.act;
  if (act === 'done') {
    const e = ensureEntry(+t.dataset.day, t.dataset.wid);
    e.done = !e.done; e.date = today(); saveLog();
    if (e.done) location.hash = `#/tag/${t.dataset.day}`; else render();
  } else if (act === 'rest') {
    const e = ensureEntry(+t.dataset.day, 'rest');
    e.done = !e.done; e.date = today(); saveLog(); render();
  } else if (act === 'shift') {
    settings.start = addDays(parseDate(settings.start), +t.dataset.n).toLocaleDateString('sv-SE');
    saveSettings(); render();
  } else if (act === 'export') {
    const blob = new Blob([JSON.stringify({ app: 'Plaudia90X', exported: new Date().toISOString(), settings, log }, null, 1)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `plaudia90x-sicherung-${today()}.json`; a.click();
  }
});

document.addEventListener('submit', (ev) => ev.preventDefault());
window.addEventListener('hashchange', render);
render();

if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
