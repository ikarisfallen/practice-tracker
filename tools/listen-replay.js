// SHARED FILE: change it in cellobass-tools-utils (listener/tools), never in an app, then run `node sync.js` there.
// Plays a saved take back through the live listener, the way the apps feed it, and scores it.
//   node tools/listen-replay.js <take.wav> [test] [bass|cello]   (test and instrument are read from the file name
//                                                                  listen-test.html gives it, if not given)
//   node tools/listen-replay.js --synth [bass|cello]              (synthetic plucked notes: checks the plumbing,
//                                                                  including a quiet fundamental; not a real instrument)
'use strict';
const fs = require('fs'), path = require('path');
globalThis.window = globalThis;
require(path.join(__dirname, '..', 'listen.js'));
require(path.join(__dirname, 'listen-test.js'));
const T = globalThis.ListenTest;

function report(label, exp, got) {
  const heard = got.notes.map((o) => o.midi);
  if (!exp) { console.log(label + ': ' + heard.map((m) => T.name(Math.round(m))).join(' ')); return null; }
  const a = T.align(exp, heard);
  console.log(`${label}: ${Math.round(a.exact * 100)}% exact, ${Math.round(a.noteName * 100)}% note name (right ${a.c.right}, octave ${a.c.octave}, wrong ${a.c.wrong}, missed ${a.c.missed}, extra ${a.c.extra}); median ${a.cents ?? '-'} cents; dropped ${got.dropped.length}`);
  const bad = a.rows.filter((r) => r.kind !== 'right');
  if (bad.length) console.log('   ' + bad.map((r) => `${r.exp == null ? '·' : T.name(r.exp)}>${r.heard == null ? '·' : T.name(Math.round(r.heard))} ${r.kind}`).join(', '));
  return a;
}

function synth(notes, tempo, sr, fund, ring, soft) { // soft: a repeated note is plucked this much softer (and on top of its own ring)
  const beat = 60 / tempo, lead = 0.6, x = new Float32Array(Math.ceil((lead + (notes.length + 2) * beat) * sr));
  let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  notes.forEach((m, k) => {
    const f = T.hz(m), n0 = Math.round((lead + k * beat) * sr), len = Math.round((ring ? 2.5 : 0.92) * beat * sr), amp = (0.25 + 0.1 * rnd()) * (soft && k && notes[k - 1] === m ? soft : 1);
    for (let i = 0; i < len && n0 + i < x.length; i++) {
      const s = i / sr, env = Math.min(1, s / 0.004) * Math.exp(-s * 2.2) * (i > len - 300 ? (len - i) / 300 : 1);
      let v = fund * Math.sin(2 * Math.PI * f * s);
      for (let h = 2; h <= 6; h++) v += (0.8 / h) * Math.sin(2 * Math.PI * f * h * s + h) * Math.exp(-s * h * 0.7);
      x[n0 + i] += amp * env * v;
    }
  });
  for (let i = 0; i < x.length; i++) x[i] += (rnd() - 0.5) * 0.002;
  return x;
}

const arg = process.argv[2];
if (!arg) { console.log('usage: node tools/listen-replay.js <take.wav> [test] [bass|cello]  |  --synth'); process.exit(1); }
if (arg === '--synth') {
  let bad = 0;
  for (const inst of ['bass', 'cello']) for (const t of T.TESTS) {
    if (process.argv[3] && process.argv[3] !== inst) continue;
    const exp = T.expected(t, inst); if (!exp) continue;
    for (const [tag, fund, ring, soft] of [['full', 1, false], ['quiet fundamental', 0.15, false], ['ringing', 1, true], ['soft repluck', 1, true, 0.25]]) {
      if (ring && t.id !== 'ring' && t.id !== 'repeat') continue;
      if (soft && t.id !== 'repeat') continue;
      const sr = 48000, a = report(`${inst} ${t.id} (${tag})`, exp, T.replay(synth(exp, 80, sr, fund, ring, soft), sr));
      if (a && a.noteName < 0.9 && !soft) bad++; // (soft replucks are only shown: a synthetic pluck has no pick noise, so it says little about a real one)
    }
  }
  console.log('problems:', bad);
  process.exit(bad ? 1 : 0);
}
const buf = fs.readFileSync(arg), { x, sr } = T.unwav(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length));
const base = path.basename(arg), m = /listen-test-(bass|cello)-(\w+)-/.exec(base);
const inst = process.argv[4] || (m && m[1]) || 'bass', test = T.TESTS.find((t) => t.id === (process.argv[3] || (m && m[2]) || 'free'));
if (!test) { console.log('unknown test'); process.exit(1); }
const got = T.replay(x, sr);
report(`${base} (${inst}, ${test.id}, ${sr} Hz, ${(x.length / sr).toFixed(1)} s)`, T.expected(test, inst), got);
console.log('heard: ' + got.notes.map((o) => `${o.t.toFixed(2)}s ${T.name(Math.round(o.midi))}`).join(', '));
if (got.dropped.length) console.log('dropped: ' + got.dropped.map((d) => `${d.t.toFixed(2)}s ${d.midi == null ? '?' : T.name(Math.round(d.midi))} (${d.why})`).join(', '));
