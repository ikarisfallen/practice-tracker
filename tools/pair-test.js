// SHARED FILE: change it in cellobass-tools-utils (listener/tools), never in an app, then run `node sync.js` there.
// Two notes struck together (Double Stops): does the listener's second read of an attack say that both notes of a
// pair are there, and that the second one is not there when only one note was played?
//   node tools/pair-test.js [verbose] [7] [part=1/6]   simulated strings, every pair the exercise asks for (about 17
//                                                minutes in one go; a number: only the pairs that many semitones
//                                                apart; part: one share of the pairs, to run several side by side)
//   node tools/pair-test.js <take.wav> ...       real takes of single notes: nothing may be heard as a pair
// The simulated strings are the cellordie app's (its tools/test-stops.js): every note up to 25 cents out of tune,
// the second string 35% to 100% as loud as the first and up to 25 ms late, harmonics missing where the string was
// plucked and sharp from stiffness, some cases with another note still ringing. A simulation shows the method works
// on the cases it was built for; real playing is the real test.
'use strict';
const fs = require('fs'), path = require('path');
globalThis.window = globalThis;
require(path.join(__dirname, '..', 'listen.js'));
require(path.join(__dirname, 'listen-test.js'));
const A = globalThis.RP.analysis, T = globalThis.ListenTest, SR = 48000, verbose = process.argv.includes('verbose');
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

function note(x, t0, midi, len, level, cents) {
  const f = hz(midi) * Math.pow(2, (cents || 0) / 1200), n0 = Math.round(t0 * SR), total = Math.round(len * SR);
  const where = 0.08 + 0.17 * rnd(), B = 0.00005 + 0.0003 * rnd(), H = 14, amps = [], ph = [], phase = new Float64Array(H);
  for (let h = 1; h <= H; h++) { amps.push(Math.pow(h, -1.25) * (0.15 + 0.85 * Math.abs(Math.sin(Math.PI * h * where)))); ph.push(rnd() * 2 * Math.PI); }
  for (let i = 0; i < total && n0 + i < x.length; i++) {
    const s = i / SR; let v = 0;
    for (let h = 0; h < H; h++) {
      const fh = f * (h + 1) * Math.sqrt(1 + B * (h + 1) * (h + 1)); if (fh > 5000) break;
      phase[h] += (2 * Math.PI * fh) / SR;
      v += amps[h] * Math.exp(-s * (1.0 + 0.8 * h)) * Math.sin(phase[h] + ph[h]);
    }
    const rel = i > total - 0.02 * SR ? Math.max(0, (total - i) / (0.02 * SR)) : 1;
    x[n0 + i] += level * 0.3 * Math.min(1, s / 0.003) * rel * v + (s < 0.008 ? level * 0.06 * (rnd() - 0.5) : 0);
  }
}
// The take through the live listener, in blocks of 2048 samples as the app feeds it: every second read it gives.
function finals(x, sr) {
  const L = A.liveListener(sr, 0.5, null, { pairs: true }), out = [];
  for (let i = 0; i + 2048 <= x.length; i += 2048) for (const n of L.push(x.subarray(i, i + 2048), i / sr)) if (n.final) out.push(n);
  return out;
}

const takes = process.argv.slice(2).filter((a) => /\.wav$/i.test(a));
if (takes.length) {
  // Real single notes: asked whether a 5th, a 4th, a ♭5, a minor or a major 10th is sounding above each note read,
  // or the same below it. Each yes is a pair heard that was not played.
  let asked = 0, wrong = 0;
  for (const file of takes) {
    const buf = fs.readFileSync(file), { x, sr } = T.unwav(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length)), bad = [];
    const F = finals(x, sr);
    for (const n of F) {
      const m = Math.round(n.midi);
      for (const g of [5, 6, 7, 15, 16]) {
        const up = n.has(m, m + g), down = n.has(m - g, m);
        if (up) { asked++; if (up.hi) { wrong++; bad.push(`${n.t.toFixed(2)}s ${T.name(m)} +${g}`); } if (!up.lo) bad.push(`${n.t.toFixed(2)}s ${T.name(m)} itself not found`); }
        if (down && m - g >= 29) { asked++; if (down.lo) { wrong++; bad.push(`${n.t.toFixed(2)}s ${T.name(m)} -${g}`); } }
      }
    }
    console.log(`${path.basename(file)}: ${F.length} notes` + (bad.length ? ', problems: ' + bad.join(', ') : ', nothing heard as a pair'));
  }
  console.log(`asked ${asked}, heard a note that was not played ${wrong}`);
  process.exit(wrong ? 1 : 0);
}

// One case: the notes start at 0.8 s. Returns what has(lo, hi) says of the attack, or null if it was never read.
function ask(played, lo, hi, o) {
  o = o || {};
  const x = new Float32Array(SR * 2.4); for (let i = 0; i < x.length; i++) x[i] += 0.003 * (rnd() - 0.5);
  if (o.ring) o.ring.forEach((m) => note(x, 0.1, m, 2, 0.8, 0));
  played.forEach((m, i) => note(x, 0.8 + (i ? 0.025 * rnd() : 0), m, 1.3, i ? 0.35 + 0.65 * rnd() : 1, (rnd() - 0.5) * 50));
  const F = finals(x, SR).filter((n) => Math.abs(n.t - 0.8) < 0.08);
  if (!F.length) return null;
  // (Struck a little apart, the two strings can be read as two attacks: either may say yes, as in the app.)
  return F.map((n) => n.has(lo, hi)).filter(Boolean).reduce((a, b) => (!a || (b.lo && b.hi) ? b : a), null);
}
const GAPS = [[7, '5th'], [6, '♭5'], [5, '4th'], [16, '10th'], [15, '♭10'], [12, 'octave']];
const tally = {}, add = (k, ok, what) => { const c = tally[k] = tally[k] || [0, 0, []]; c[1]++; if (ok) c[0]++; else c[2].push(what); };
const only = process.argv.slice(2).find((a) => /^\d+$/.test(a)); // (a number: only the pairs that many semitones apart)
const [part, parts] = (/^part=(\d+)\/(\d+)$/.exec(process.argv.slice(2).find((a) => a.startsWith('part=')) || '') || [0, 1, 1]).slice(1).map(Number);
let nth = 0;
for (const [g, gname] of GAPS) for (let lo = 29; lo + g <= 64; lo++) {
  if (only && +only !== g) continue;
  if (nth++ % parts !== part - 1) continue;
  seed = 7 + 1000 * g + lo; // (each pair its own random numbers, so the result is the same however the work is shared out)
  const hi = lo + g, nm = T.name(lo) + '+' + gname;
  for (let rep = 0; rep < 2; rep++) {
    const order = rep ? [hi, lo] : [lo, hi]; // (which string is the louder one)
    let r = ask(order, lo, hi); add(gname + ': both played', !!r && r.lo && r.hi, nm + (r ? (r.lo ? '' : ' no low') + (r.hi ? '' : ' no high') : ' not read'));
    if (g === 12) continue; // (an octave cannot be told from its lower note: see pairSound)
    r = ask([lo], lo, hi); add(gname + ': low alone', !!r && r.lo && !r.hi, nm + (r ? (r.hi ? ' heard high' : ' no low') : ' not read'));
    r = ask([hi], lo, hi); add(gname + ': high alone', !!r && !r.lo && r.hi, nm + (r ? (r.lo ? ' heard low' : ' no high') : ' not read'));
  }
  // The pair before still ringing (a 5th on the chord a 4th below, as the exercise would leave it).
  if (lo - 5 >= 29) { const r = ask([lo, hi], lo, hi, { ring: [lo - 5, lo + 2] }); add(gname + ': both, over a ringing pair', !!r && r.lo && r.hi, nm); }
  if (g !== 12 && lo - 5 >= 29) { const r = ask([lo], lo, hi, { ring: [lo - 5, lo + 2] }); add(gname + ': low alone, over a ringing pair', !!r && r.lo && !r.hi, nm + (r && r.hi ? ' heard high' : '')); }
}
let bad = 0;
for (const k of Object.keys(tally)) { const [ok, n, l] = tally[k]; if (ok < n) bad += n - ok; console.log(`${k}: ${ok} of ${n}` + (verbose && l.length ? '\n   ' + l.join(', ') : '')); }
console.log('wrong:', bad);
