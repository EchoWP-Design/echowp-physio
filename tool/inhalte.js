#!/usr/bin/env node
/*
 * EchoPhysio-Inhalte: liest alle Textdateien aus inhalte/ und macht daraus die Daten für die App.
 *
 *   node tool/inhalte.js            prüfen und Übersicht zeigen (Fehler auf Deutsch, mit Datei und Zeile)
 *   node tool/inhalte.js --json     prüfen und die Daten als JSON ausgeben (nutzt tool/build_web.py)
 *
 * Das Format ist in inhalte/README.md beschrieben, eine Vorlage liegt in inhalte/VORLAGE.md.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const DIR = path.join(ROOT, 'inhalte');

const STUFE = { 'basis': 'basis', 'fortgeschritten': 'fort', 'experte': 'experte' };
const KOMPETENZ = { 'anatomie': 'anatomie', 'physiologie': 'physiologie', 'befund': 'befund', 'behandlung': 'behandlung' };
const ABSCHNITTE = { 'frage': 'mc', 'reihenfolge': 'order', 'zuordnen': 'match', 'befund': 'assess' };
const PANEL = ['info-titel', 'info', 'tabelle'];
const KEYS = {
  mc: ['schwierigkeit', 'frage', 'tipp', 'erklärung', 'quelle', 'zeit', 'mischen', ...PANEL],
  order: ['schwierigkeit', 'frage', 'erklärung', 'quelle', ...PANEL],
  match: ['schwierigkeit', 'frage', 'erklärung', 'quelle', ...PANEL],
  assess: ['schwierigkeit', 'frage', 'patient', 'geschichte', 'erklärung', 'quelle', ...PANEL],
  modul: ['kürzel', 'untertitel', 'level'],
  zweig: ['kürzel', 'für', 'beschreibung', 'reihenfolge', 'abzeichen'],
  level: ['kompetenz', 'beschreibung']
};

const errors = [], warnings = [];
let CUR = '';
const rel = f => path.relative(ROOT, f).split(path.sep).join('/');
const err = (n, msg) => errors.push(`${CUR}${n ? ', Zeile ' + n : ''}: ${msg}`);
const warn = (n, msg) => warnings.push(`${CUR}${n ? ', Zeile ' + n : ''}: ${msg}`);
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
// **fett** im Text erlauben
const fmt = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');

function readLines(file) { return fs.readFileSync(file, 'utf8').replace(/^﻿/, '').split(/\r?\n/); }

// Zeilen eines Blocks in Felder zerlegen
function fields(lines, allowed) {
  const out = { keys: {}, plus: [], minus: [], numbered: [], pipes: [], pairs: [] };
  let last = null;
  for (const { n, text } of lines) {
    const t = text.trim();
    if (!t || t.startsWith('<!--')) { last = null; continue; }
    let m;
    if ((m = t.match(/^\+\s+(.*)$/))) { out.plus.push({ v: m[1], n }); last = null; continue; }
    if ((m = t.match(/^-\s+(.*)$/))) { out.minus.push({ v: m[1], n }); last = null; continue; }
    if ((m = t.match(/^(\d+)\.\s+(.*)$/))) { out.numbered.push({ nr: +m[1], v: m[2], n }); last = null; continue; }
    if ((m = t.match(/^([A-Za-zÄÖÜäöüß-]+(?: [A-Za-zÄÖÜäöüß-]+)?):\s*(.*)$/)) && allowed.includes(m[1].toLowerCase())) {
      const k = m[1].toLowerCase();
      if (out.keys[k]) err(n, `„${m[1]}“ steht doppelt im Abschnitt.`);
      out.keys[k] = { v: m[2], n }; last = out.keys[k]; continue;
    }
    if (t.includes(' | ')) { out.pipes.push({ v: t, n }); last = null; continue; }
    if (t.includes(' = ')) { out.pairs.push({ v: t, n }); last = null; continue; }
    if (last) { last.v += ' ' + t; continue; }
    err(n, `Zeile nicht verstanden: „${t.slice(0, 60)}“. Erlaubt sind hier: ${allowed.join(', ')}.`);
  }
  return out;
}

function panel(f) {
  const k = f.keys;
  if (!k['info-titel'] && !k.info && !k.tabelle) return null;
  const p = { titel: k['info-titel'] ? fmt(k['info-titel'].v) : '', text: k.info ? fmt(k.info.v) : '' };
  if (k.tabelle) {
    p.tabelle = k.tabelle.v.split(';').map(x => x.trim()).filter(Boolean).map(z => {
      const [a, ...b] = z.split('='); if (!b.length) err(k.tabelle.n, `Tabellenzeile „${z}“ braucht „Links = Rechts“.`);
      return [fmt(a.trim()), fmt(b.join('=').trim())];
    });
  }
  return p;
}

function item(typ, head, lines) {
  const f = fields(lines, KEYS[typ]);
  const k = f.keys, n = head.n;
  const need = (key, label) => { if (!k[key] || !k[key].v.trim()) { err(n, `${label} fehlt („${key[0].toUpperCase() + key.slice(1)}:“).`); return ''; } return k[key].v.trim(); };
  const d = k.schwierigkeit ? STUFE[k.schwierigkeit.v.trim().toLowerCase()] : 'basis';
  if (!d) err(k.schwierigkeit.n, 'Schwierigkeit muss Basis, Fortgeschritten oder Experte sein.');
  const it = { t: typ, d: d || 'basis', q: fmt(need('frage', 'Die Frage')), ex: fmt(need('erklärung', 'Die Erklärung')) };
  if (k.quelle) it.src = fmt(k.quelle.v);
  const p = panel(f); if (p) it.panel = p;
  if (typ === 'mc' || typ === 'assess') {
    if (f.plus.length !== 1) err(n, `Genau eine richtige Antwort mit „+“ nötig (gefunden: ${f.plus.length}).`);
    if (f.minus.length < 1) err(n, 'Mindestens eine falsche Antwort mit „-“ nötig.');
    it.o = [...f.plus, ...f.minus].map(x => fmt(x.v)); it.a = 0;
  }
  if (typ === 'mc') {
    if (k.tipp) it.hint = fmt(k.tipp.v);
    if (k.zeit) { const z = parseInt(k.zeit.v, 10); if (!(z >= 5 && z <= 120)) err(k.zeit.n, 'Zeit in Sekunden zwischen 5 und 120.'); else it.timer = z; }
    if (k.mischen && /^nein$/i.test(k.mischen.v.trim())) it.noShuffle = true;
  }
  if (typ === 'order') {
    if (f.numbered.length < 3) err(n, 'Eine Reihenfolge braucht mindestens 3 nummerierte Schritte („1. …“).');
    f.numbered.forEach((x, i) => { if (x.nr !== i + 1) err(x.n, `Nummer ${x.nr} erwartet ${i + 1}.`); });
    it.steps = f.numbered.map(x => fmt(x.v));
  }
  if (typ === 'match') {
    if (f.pairs.length < 3 || f.pairs.length > 6) err(n, 'Zuordnen braucht 3 bis 6 Zeilen „Links = Rechts“.');
    it.pairs = f.pairs.map(x => { const [a, ...b] = x.v.split(' = '); return [fmt(a.trim()), fmt(b.join(' = ').trim())]; });
    const rechts = it.pairs.map(p => p[1]); if (new Set(rechts).size !== rechts.length) err(n, 'Rechte Seiten müssen verschieden sein.');
  }
  if (typ === 'assess') {
    it.patient = fmt(need('patient', 'Der Patient'));
    it.story = fmt(need('geschichte', 'Die Geschichte'));
    if (f.pipes.length < 3) err(n, 'Ein Befund braucht mindestens 3 Untersuchungen („Bereich | Knopf | Befund“).');
    it.exams = f.pipes.map(x => {
      const parts = x.v.split(' | ').map(s => s.trim());
      if (parts.length !== 3) err(x.n, 'Untersuchung muss die Form „Bereich | Knopf | Befund“ haben.');
      let cat = parts[0] || '', key = false;
      if (cat.startsWith('*')) { key = true; cat = cat.slice(1).trim(); }
      return { cat: fmt(cat), label: fmt(parts[1] || ''), find: fmt(parts[2] || ''), key };
    });
    if (!it.exams.some(e => e.key)) err(n, 'Markiere die wichtigen Untersuchungen mit „*“ vor dem Bereich (mindestens eine).');
  }
  return it;
}

function readModule(file) {
  CUR = rel(file);
  const L = readLines(file).map((text, i) => ({ text, n: i + 1 }));
  const h = L.findIndex(l => /^#\s+/.test(l.text));
  if (h < 0) { err(0, 'Überschrift „# Name des Moduls“ fehlt.'); return null; }
  const name = L[h].text.replace(/^#\s+/, '').trim();
  const blocks = []; let cur = { head: null, lines: [] };
  for (const l of L.slice(h + 1)) {
    if (/^##\s+/.test(l.text)) { blocks.push(cur); cur = { head: l, lines: [] }; } else cur.lines.push(l);
  }
  blocks.push(cur);
  const kopf = fields(blocks[0].lines, KEYS.modul).keys;
  const id = (kopf['kürzel'] || {}).v;
  if (!id) err(L[h].n, 'Kürzel fehlt.'); else if (!/^[a-z0-9-]+$/.test(id.trim())) err(kopf['kürzel'].n, 'Kürzel nur aus Kleinbuchstaben, Ziffern und Bindestrich.');
  const lvl = kopf.level ? parseInt(kopf.level.v, 10) : NaN;
  if (!(lvl >= 1)) err(L[h].n, 'Level fehlt oder ist keine Zahl.');
  const items = [];
  for (const b of blocks.slice(1)) {
    const art = b.head.text.replace(/^##\s+/, '').trim().toLowerCase();
    const typ = ABSCHNITTE[art];
    if (!typ) { err(b.head.n, `Unbekannte Aufgabenart „${art}“. Erlaubt: ${Object.keys(ABSCHNITTE).join(', ')}.`); continue; }
    items.push(item(typ, b.head, b.lines));
  }
  if (!items.length) err(L[h].n, 'Das Modul hat keine Aufgaben.');
  return { id: (id || '').trim(), name: fmt(name), sub: kopf.untertitel ? fmt(kopf.untertitel.v) : '', level: lvl, file: path.basename(file), items };
}

function readZweig(dir) {
  const zf = path.join(dir, 'zweig.md');
  CUR = rel(zf);
  if (!fs.existsSync(zf)) { err(0, 'zweig.md fehlt.'); return null; }
  const L = readLines(zf).map((text, i) => ({ text, n: i + 1 }));
  const h = L.findIndex(l => /^#\s+/.test(l.text));
  const blocks = []; let cur = { head: null, lines: [] };
  for (const l of L.slice(h + 1)) { if (/^##\s+/.test(l.text)) { blocks.push(cur); cur = { head: l, lines: [] }; } else cur.lines.push(l); }
  blocks.push(cur);
  const k = fields(blocks[0].lines, KEYS.zweig).keys;
  const Z = { id: (k['kürzel'] || { v: '' }).v.trim(), name: fmt(L[h].text.replace(/^#\s+/, '').trim()), fuer: k['für'] ? fmt(k['für'].v) : '',
    desc: k.beschreibung ? fmt(k.beschreibung.v) : '', order: k.reihenfolge ? +k.reihenfolge.v : 99, badge: k.abzeichen ? k.abzeichen.v.trim() : '', levels: [] };
  if (!Z.id) err(0, 'Kürzel des Zweigs fehlt.');
  if (!Z.badge) err(0, 'Abzeichen fehlt (z. B. „Abzeichen: AN | Anatom“).');
  for (const b of blocks.slice(1)) {
    const m = b.head.text.match(/^##\s+Level\s+(\d+):\s*(.+)$/);
    if (!m) { err(b.head.n, 'Level-Überschrift muss „## Level 1: Name“ lauten.'); continue; }
    const lk = fields(b.lines, KEYS.level).keys;
    const comp = lk.kompetenz ? KOMPETENZ[lk.kompetenz.v.trim().toLowerCase()] : null;
    if (!comp) err(b.head.n, `Kompetenz fehlt oder unbekannt (erlaubt: ${Object.keys(KOMPETENZ).join(', ')}).`);
    Z.levels.push({ nr: +m[1], name: fmt(m[2].trim()), comp, desc: lk.beschreibung ? fmt(lk.beschreibung.v) : '', mods: [] });
  }
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.md') && f !== 'zweig.md').sort()) {
    const m = readModule(path.join(dir, f)); if (!m) continue;
    const L2 = Z.levels.find(l => l.nr === m.level);
    CUR = rel(path.join(dir, f));
    if (!L2) err(0, `Level ${m.level} gibt es in ${Z.id}/zweig.md nicht.`); else L2.mods.push(m);
  }
  CUR = rel(zf);
  Z.levels.forEach((l, i) => { if (l.nr !== i + 1) err(0, `Level ${l.nr} sollte ${i + 1} heißen.`); if (!l.mods.length) err(0, `Level ${l.nr} hat keine Module.`); });
  return Z;
}

const zweige = fs.readdirSync(DIR, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => readZweig(path.join(DIR, d.name))).filter(Boolean).sort((a, b) => a.order - b.order);
const ids = new Map();
for (const z of zweige) for (const l of z.levels) for (const m of l.mods) {
  if (ids.has(m.id)) errors.push(`Kürzel „${m.id}“ doppelt: ${ids.get(m.id)} und ${z.id}/${m.file}`); else ids.set(m.id, `${z.id}/${m.file}`);
}

if (errors.length) {
  console.error('Fehler in inhalte/:\n' + errors.map(e => '  ✗ ' + e).join('\n'));
  process.exit(1);
}
if (process.argv.includes('--json')) {
  const data = { zweige: zweige.map(z => ({ id: z.id, name: z.name, fuer: z.fuer, desc: z.desc, badge: z.badge,
    levels: z.levels.map(l => ({ nr: l.nr, name: l.name, comp: l.comp, desc: l.desc, mods: l.mods.map(({ file, level, ...m }) => m) })) })) };
  process.stdout.write(JSON.stringify(data));
} else {
  let nI = 0, nM = 0;
  for (const z of zweige) {
    console.log(`${z.id}: ${z.levels.length} Level`);
    for (const l of z.levels) { nM += l.mods.length; console.log(`  Level ${l.nr} ${l.name.replace(/<[^>]+>/g, '')}: ${l.mods.map(m => { nI += m.items.length; return `${m.id} (${m.items.length})`; }).join(', ')}`); }
  }
  warnings.forEach(w => console.log('  ! ' + w));
  console.log(`Inhalte ok: ${zweige.length} Zweige, ${nM} Module, ${nI} Aufgaben`);
}
