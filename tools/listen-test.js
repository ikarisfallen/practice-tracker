/* SHARED FILE: change it in cellobass-tools-utils (listener/tools), never in an app, then run `node sync.js` there.
   Listener check: does the live listener (listen.js) hear the player's bass and cello right, from the low F
   (F1, 43.7 Hz) up? Used by listen-replay.js and pair-test.js (node), and by Practice Tracker's tools/listen-test.html.
   Pitches are sounding pitches as MIDI numbers (F1 = 29). Heard notes are lined up with the asked notes by order, so
   timing does not matter: this checks the pitches only. */
(function (G) {
  'use strict';
  const NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
  const pc = (m) => ((m % 12) + 12) % 12;
  const name = (m) => NAMES[pc(m)] + (Math.floor(m / 12) - 1);
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  function parse(s) {
    const r = /^([A-G])(#|b)?(-?\d)$/.exec(s); if (!r) throw new Error('bad note ' + s);
    return 12 * (+r[3] + 1) + { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[r[1]] + (r[2] === '#' ? 1 : r[2] === 'b' ? -1 : 0);
  }
  // Both instruments go down to F1: the bass's F string, and the cello's low F a fourth under its C string.
  const TESTS = [
    { id: 'open', label: 'Open strings, low to high, each twice', bass: 'F1 F1 C2 C2 G2 G2 D3 D3', cello: 'F1 F1 C2 C2 G2 G2 D3 D3 A3 A3' },
    { id: 'low', label: 'Lowest string, chromatic, F up to F', both: 'F1 F#1 G1 Ab1 A1 Bb1 B1 C2 C#2 D2 Eb2 E2 F2' },
    { id: 'line', label: 'Minor ii-V-i in G minor, low (Am7♭5 | D7 | Gm7 | G)', both: 'A1 C2 Eb2 G2 F#2 D2 C2 A1 G1 A1 Bb1 D2 G2' },
    { id: 'ring', label: 'Walking with notes left ringing: G minor line, let each note ring into the next', both: 'G1 A1 Bb1 B1 C2 D2 Eb2 E2 F2 E2 Eb2 D2 G1' },
    { id: 'repeat', label: 'Repeated notes: each note four times, letting it ring between', both: 'F1 F1 F1 F1 C2 C2 C2 C2 G2 G2 G2 G2 D3 D3 D3 D3' },
    { id: 'high', label: 'Upper register, an octave up the top string', bass: 'D3 E3 F#3 G3 A3 B3 C#4 D4', cello: 'A3 B3 C#4 D4 E4 F#4 G#4 A4' },
    { id: 'top', label: 'Cello only: above the octave (A4 to E5)', cello: 'A4 B4 C#5 D5 E5' },
    { id: 'free', label: 'Free play: no target, just shows what it hears', both: '' },
  ];
  const expected = (test, inst) => { const s = test[inst] != null ? test[inst] : test.both; return s ? s.split(/\s+/).map(parse) : null; };

  // Edit-distance alignment of heard notes (fractional MIDI) against asked notes. Kinds: right, octave (right note
  // name, wrong octave), wrong, missed, extra.
  function align(exp, heard) {
    const n = exp.length, m = heard.length, D = [], gap = 1;
    const sub = (e, h) => (Math.round(h) === e ? 0 : pc(Math.round(h)) === pc(e) ? 0.4 : 1);
    for (let i = 0; i <= n; i++) { D.push(new Float64Array(m + 1)); D[i][0] = i * gap; }
    for (let j = 0; j <= m; j++) D[0][j] = j * gap;
    for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) D[i][j] = Math.min(D[i - 1][j - 1] + sub(exp[i - 1], heard[j - 1]), D[i - 1][j] + gap, D[i][j - 1] + gap);
    const rows = []; let i = n, j = m;
    while (i > 0 || j > 0) {
      if (i > 0 && j > 0 && D[i][j] === D[i - 1][j - 1] + sub(exp[i - 1], heard[j - 1])) {
        const e = exp[i - 1], h = heard[j - 1];
        rows.push({ exp: e, heard: h, kind: Math.round(h) === e ? 'right' : pc(Math.round(h)) === pc(e) ? 'octave' : 'wrong' }); i--; j--;
      } else if (i > 0 && D[i][j] === D[i - 1][j] + gap) { rows.push({ exp: exp[i - 1], heard: null, kind: 'missed' }); i--; }
      else { rows.push({ exp: null, heard: heard[j - 1], kind: 'extra' }); j--; }
    }
    rows.reverse();
    const c = { right: 0, octave: 0, wrong: 0, missed: 0, extra: 0 };
    rows.forEach((r) => c[r.kind]++);
    const cents = rows.filter((r) => r.heard != null && r.kind !== 'extra').map((r) => (r.heard - Math.round(r.heard)) * 100);
    const abs = cents.map(Math.abs).sort((a, b) => a - b);
    return { rows, c, exact: n ? c.right / n : 0, noteName: n ? (c.right + c.octave) / n : 0, cents: abs.length ? Math.round(abs[abs.length >> 1]) : null };
  }

  // Runs a whole recording through the live listener in the blocks the app's AudioWorklet sends (2048 samples),
  // exactly as the app does. Returns { notes: [{ t, midi }], dropped: [{ t, midi, why, ... }] }.
  function replay(x, sr) {
    const dropped = [], L = G.RP.analysis.liveListener(sr, 0.5, (d) => dropped.push(d)), notes = [];
    for (let i = 0; i + 2048 <= x.length; i += 2048) L.push(x.slice(i, i + 2048), i / sr).forEach((o) => notes.push(o));
    return { notes, dropped };
  }

  // 16-bit mono WAV, and back.
  function wav(x, sr) {
    const n = x.length, b = new DataView(new ArrayBuffer(44 + n * 2));
    const str = (o, s) => { for (let i = 0; i < s.length; i++) b.setUint8(o + i, s.charCodeAt(i)); };
    str(0, 'RIFF'); b.setUint32(4, 36 + n * 2, true); str(8, 'WAVE'); str(12, 'fmt '); b.setUint32(16, 16, true);
    b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, sr, true); b.setUint32(28, sr * 2, true);
    b.setUint16(32, 2, true); b.setUint16(34, 16, true); str(36, 'data'); b.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) b.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x[i])) * 32767, true);
    return b.buffer;
  }
  function unwav(buf) { // 16-bit PCM, first channel
    const b = new DataView(buf), u8 = new Uint8Array(buf); let o = 12, sr = 0, ch = 1, bits = 16;
    const tag = (p) => String.fromCharCode(u8[p], u8[p + 1], u8[p + 2], u8[p + 3]);
    while (o + 8 <= b.byteLength) {
      const id = tag(o), len = b.getUint32(o + 4, true);
      if (id === 'fmt ') { ch = b.getUint16(o + 10, true); sr = b.getUint32(o + 12, true); bits = b.getUint16(o + 22, true); }
      if (id === 'data') {
        if (bits !== 16) throw new Error('only 16-bit WAV');
        const n = Math.floor(len / 2 / ch), x = new Float32Array(n);
        for (let i = 0; i < n; i++) x[i] = b.getInt16(o + 8 + i * 2 * ch, true) / 32768;
        return { x, sr };
      }
      o += 8 + len + (len & 1);
    }
    throw new Error('no data chunk');
  }

  G.ListenTest = { TESTS, expected, align, replay, wav, unwav, name, hz, parse, pc };
})(typeof window !== 'undefined' ? window : globalThis);
