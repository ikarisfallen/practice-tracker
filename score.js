// Draws one bar of a bass part as an SVG string: four beats of quarter notes, or two of stacked pairs. It knows nothing
// of the exercises: see drawBar in app.js for what it is given. Written an octave above the sound, as bass parts are (the
// small 8 under the clef). The symbols are Bravura's (SIL Open Font License), 100 units to a stave space.
// SHARED FILE: change it in cellobass-tools-utils (score/score.js), never in an app, then run `node sync.js` there.
(() => {
  const RP = (window.RP = window.RP || {});
  const GLYPH = {
    clef: 'M101 -105C31 -105 0 -54 0 -16C0 16 17 44 49 44C74 44 92 26 92 2C92 -24 73 -40 53 -40C43 -40 38 -37 33 -37C28 -37 27 -40 27 -44C27 -60 51 -90 92 -90C134 -90 153 -48 153 15C153 126 97 189 4 242C0 244 -2 246 -2 249C-2 252 0 254 3 254C5 254 8 253 10 252C108 204 213 133 213 11C213 -58 170 -105 101 -105ZM252 -72C239 -72 230 -62 230 -50C230 -37 239 -28 252 -28C264 -28 274 -37 274 -50C274 -62 264 -72 252 -72ZM252 28C240 28 230 38 230 50C230 63 240 72 252 72C264 72 274 63 274 50C274 38 264 28 252 28Z',
    head: 'M39 50C74 50 118 17 118 -17C118 -37 102 -50 79 -50C35 -50 0 -17 0 17C0 38 17 50 39 50Z',
    half: 'M39 50C105 50 118 -4 118 -17C118 -37 102 -50 78 -50C19 -50 0 -4 0 17C0 38 17 50 39 50ZM30 35C22 35 17 30 14 26C13 23 12 20 12 18C12 -2 70 -34 88 -34C96 -34 100 -30 103 -25C104 -23 106 -20 106 -17C106 0 49 35 30 35Z',
    flat: 'M5 68C6 70 7 70 8 70C10 70 11 69 11 69C23 63 33 52 43 45C78 20 90 -4 90 -23C90 -46 73 -60 54 -61C48 -61 38 -58 33 -54C30 -52 26 -49 24 -49C23 -49 23 -49 22 -49C19 -50 17 -53 17 -56C18 -65 20 -161 20 -169C20 -173 16 -176 13 -176C7 -176 0 -172 0 -164C0 -164 2 64 5 68ZM19 33C19 33 18 8 18 -7C18 -14 18 -19 18 -20C21 -28 37 -40 46 -40C58 -40 63 -27 63 -17C63 5 44 26 27 37C26 38 24 38 23 38C20 38 19 34 19 33Z',
    sharp: 'M95 -47C98 -48 100 -52 100 -54L100 -82C100 -84 98 -86 97 -86C96 -86 96 -86 95 -85C95 -85 87 -82 85 -82C82 -82 79 -84 79 -87L79 -136C79 -138 77 -140 74 -140C70 -140 67 -138 67 -136L67 -84C67 -80 66 -74 62 -72C57 -69 44 -64 37 -62C33 -62 32 -67 32 -70L32 -118C32 -120 29 -122 26 -122C23 -122 20 -120 20 -118L20 -64C20 -58 18 -54 15 -53C13 -52 5 -49 5 -49C2 -48 0 -45 0 -42L0 -14C0 -12 1 -10 4 -10L4 -11C5 -11 11 -13 14 -15L14 -15C18 -15 20 -11 20 -8L20 32C20 36 18 40 16 41C13 42 5 45 5 45C2 46 0 49 0 52L0 80C0 83 1 84 4 84L4 83C5 83 10 81 14 80C14 79 15 79 15 79C18 79 20 84 20 86L20 135C20 137 23 139 25 139C29 139 32 137 32 135L32 79C32 74 34 71 36 70L60 60C60 60 61 60 61 60L62 60C65 60 67 65 67 67L67 117C67 120 70 122 73 122C77 122 79 120 79 117L79 60C79 57 81 53 84 51C86 50 95 47 95 47C98 46 100 43 100 40L100 12C100 10 98 8 97 8C96 8 96 8 95 9L84 13C82 13 79 10 79 6L79 -32C79 -34 81 -42 84 -43ZM67 18C65 26 46 34 37 34C34 34 33 33 32 32C31 30 31 22 31 12C31 0 31 -14 32 -17C33 -24 51 -33 61 -33C64 -33 66 -32 67 -30C68 -28 69 -18 69 -7C69 3 68 14 67 18Z',
    nat: 'M56 -72C56 -72 55 -72 55 -72C55 -72 29 -63 19 -63C16 -63 15 -63 15 -65L15 -132C15 -134 13 -136 10 -136L5 -136C2 -136 0 -134 0 -132L0 74C0 77 1 78 4 78L4 78C5 78 6 78 6 77C12 75 34 65 46 65C50 65 53 66 53 70L53 129C53 132 54 134 57 134L63 134C65 134 67 132 67 129L67 -72C67 -74 66 -75 64 -75C64 -75 63 -75 63 -74ZM15 -16C15 -21 39 -32 49 -32C51 -32 53 -31 53 -30L53 12C53 19 30 28 20 28C17 28 15 27 15 26Z',
    dflat: 'M126 -60C118 -60 113 -57 107 -54C104 -52 101 -49 97 -49C96 -49 96 -49 95 -49C93 -50 91 -53 91 -56C91 -64 94 -161 94 -168C94 -173 90 -175 86 -175C81 -175 74 -171 74 -164C74 -164 74 -110 75 -54C69 -58 62 -60 54 -60L52 -60C44 -60 40 -57 33 -54C30 -52 27 -49 24 -49C23 -49 23 -49 22 -49C19 -50 17 -53 17 -56C17 -64 20 -161 20 -168C20 -173 16 -175 13 -175C7 -175 0 -171 0 -164C0 -164 2 64 5 68C6 70 7 70 8 70C10 70 11 69 11 69C23 63 33 52 43 45C57 34 68 24 76 14C77 44 78 67 79 68C80 70 81 70 82 70C83 70 84 69 84 69C97 63 106 52 116 45C152 20 164 -4 164 -23C164 -45 147 -60 128 -60ZM27 37C26 38 24 38 23 38C20 38 19 34 19 32C19 32 18 8 18 -7C18 -14 18 -18 18 -20C21 -28 37 -40 47 -40C59 -40 63 -26 63 -16C63 6 45 26 27 37ZM100 37C99 38 98 38 97 38C94 38 93 34 93 32C93 32 91 4 91 -11C91 -15 91 -19 92 -20C94 -28 111 -40 120 -40C124 -40 128 -39 130 -36C134 -31 136 -24 136 -16C136 6 118 26 100 37Z',
    dsharp: 'M76 13C72 10 57 3 57 0C57 -6 70 -12 76 -14C76 -14 77 -14 77 -14L80 -14C84 -14 92 -14 96 -17C98 -20 99 -26 99 -32C99 -48 98 -51 81 -51C74 -51 67 -50 65 -48C63 -47 63 -40 63 -32C61 -28 54 -14 50 -14C44 -14 38 -27 36 -32C36 -39 35 -46 33 -48C31 -50 25 -51 18 -51C12 -51 4 -50 2 -48C1 -47 0 -40 0 -33C0 -26 1 -19 2 -17C5 -15 12 -14 19 -14C20 -14 22 -14 23 -14C27 -12 42 -4 42 -1C42 4 29 11 23 13L19 13C12 13 4 14 2 16C1 17 0 24 0 31C0 38 1 45 2 46C5 48 11 50 18 50C24 50 30 49 33 46C35 44 36 37 36 31C36 30 36 30 37 29C39 24 44 13 49 13C54 13 61 25 63 31C63 38 63 45 65 46C68 48 74 50 81 50C96 50 99 46 99 32C99 25 98 18 96 16C94 14 87 13 80 13Z',
    rest: 'M31 15C38 23 43 31 48 39C49 41 51 44 51 45C51 45 51 46 50 46C50 48 48 48 46 48C44 48 41 48 40 47C39 47 38 47 38 47L35 46C14 46 0 65 0 84C0 104 18 124 47 146C50 149 54 150 57 150C60 150 63 149 63 148C64 146 64 146 64 145C64 141 61 138 58 135C53 135 48 124 47 121C46 118 46 114 46 110C46 94 54 81 71 81C83 81 96 86 103 88L103 88C104 89 105 89 106 89C107 89 108 88 108 87C108 83 98 69 93 64C78 46 66 31 66 9C66 8 66 8 66 8L66 5C66 4 66 4 66 4C68 -20 82 -39 93 -55C94 -57 94 -59 94 -61C94 -65 93 -69 93 -69C93 -69 33 -139 26 -146C24 -148 22 -149 19 -149C15 -149 11 -146 11 -141C11 -139 12 -137 13 -134C14 -130 37 -110 37 -81C37 -66 31 -49 13 -30C9 -26 8 -22 8 -18C8 -13 12 -9 12 -9Z',
    rest2: 'M113 -10L113 -46C113 -52 108 -57 103 -57L10 -57C4 -57 0 -52 0 -46L0 -10C0 -4 4 1 10 1L103 1C108 1 113 -4 113 -10Z',
  };
  const SP = 7.2, HEAD = 1.18 * SP, CLEF = 27, TOP = 26; // a stave space; a notehead's width; the clef's room; the top line's step (A3 as written: 7 steps an octave)
  const ACC = { '♭': 'flat', '♯': 'sharp', '♭♭': 'dflat', '𝄫': 'dflat', '♯♯': 'dsharp', '𝄪': 'dsharp', '': 'nat' }, WIDE = { flat: 0.9, sharp: 1, nat: 0.67, dflat: 1.65, dsharp: 1 };
  const r = (n) => Math.round(n * 10) / 10, esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const glyph = (k, x, y, s = SP) => `<path transform="translate(${r(x)} ${r(y)}) scale(${s / 100})" d="${GLYPH[k]}"/>`;
  const line = (x1, y1, x2, y2, w, c) => `<path class="${c || ''}" d="M${r(x1)} ${r(y1)}L${r(x2)} ${r(y2)}" stroke-width="${w}"/>`;
  const text = (x, y, s, size, c) => `<text class="${c || ''}" x="${r(x)}" y="${r(y)}" font-size="${size}">${esc(s)}</text>`;
  // A note's step on the stave from its name and its octave (B♭2 sounding is written B♭3)
  const read = (name, oct) => { const m = /^([A-G])(.*)$/.exec(name || ''); return m && ACC[m[2]] ? { step: (+oct + 1) * 7 + 'CDEFGAB'.indexOf(m[1]), acc: m[2] } : null; };
  // The room over the stave for notes up to `top` (a pitch, MIDI), and the height of a bar with it
  const over = (top) => { const pc = top % 12, step = Math.floor(top / 12) * 7 + [0, 1, 1, 2, 2, 3, 4, 4, 5, 5, 6, 6][pc]; return Math.max(20, (step - TOP) * SP / 2 + 9); };
  const height = (top, rows = 1) => Math.ceil(over(top) + 4 * SP + 8 + 12 * rows + 6);
  // o: { w, clef, end, top, rows, beats: [{ at: 0..1 (its middle, across the bar), cls, now, rest, half, notes: [{ name, oct, ghost }], low: [text or svg] (under the stave, last line lowest) }] }
  function bar(o) {
    const x0 = o.clef ? CLEF : 0, W = o.w - x0, y0 = over(o.top), yOf = (step) => y0 + (TOP - step) * SP / 2, base = y0 + 4 * SP, H = height(o.top, o.rows), seen = {};
    let s = '', back = '';
    for (let i = 0; i < 5; i++) s += line(0, y0 + i * SP, o.w, y0 + i * SP, 1, 'st');
    s += line(o.w - (o.end ? 5 : 0.5), y0, o.w - (o.end ? 5 : 0.5), base, 1, 'st') + (o.end ? line(o.w - 1.5, y0, o.w - 1.5, base, 3, 'st') : '');
    if (o.clef) s += `<g class="clef">${glyph('clef', 3, y0 + SP)}${text(11, base + 7, '8', 8)}</g>`;
    for (const b of o.beats) {
      const x = x0 + 7 + b.at * (W - 9), half = (W - 9) / o.beats.length / 2; let g = '';
      if (b.now) back += `<rect class="now" x="${r(x - half)}" y="1" width="${r(half * 2)}" height="${H - 6}" rx="4"/>`;
      if (b.rest) g += `<g class="gh">${b.half ? glyph('rest2', x - 0.55 * SP, y0 + 2 * SP) : glyph('rest', x - 0.54 * SP, y0 + 2 * SP)}</g>`;
      if (b.miss && !(b.notes || []).length) g += line(x - 5, y0 + SP, x + 5, y0 + 3 * SP, 2, 'ln') + line(x - 5, y0 + 3 * SP, x + 5, y0 + SP, 2, 'ln'); // (nothing was played: a cross)
      const N = (b.notes || []).map((n) => ({ ...n, ...read(n.name, n.oct) })).filter((n) => n.step !== undefined).sort((a, z) => a.step - z.step);
      if (N.length) {
        N.forEach((n) => { n.up8 = 0; while (yOf(n.step) < 6 && n.step > TOP) { n.step -= 7; n.up8++; } while (n.step < 15) { n.step += 7; n.up8--; } }); // (out of the room there is: an octave nearer, with an 8)
        const ends = N.map((n) => yOf(n.step)), lo = Math.max(...ends), hi = Math.min(...ends), dn = Math.min(lo + 3.3 * SP, base + 8), ue = Math.max(hi - 3.3 * SP, 2); // (a stem stops short of the numbers, and of the top)
        const wants = N[0].step + N[N.length - 1].step < 44, up = wants ? hi - ue > 13 || hi - ue >= dn - lo : dn - lo <= 13 && hi - ue > dn - lo, xs = up ? x + HEAD / 2 - 0.6 : x - HEAD / 2 + 0.6;
        N.forEach((n, j) => {
          const y = yOf(n.step), side = j && N[j].step - N[j - 1].step === 1 && !N[j - 1].side ? HEAD - 1 : 0; n.side = side; // (a second: the upper head beside the lower)
          let p = '';
          for (let l = TOP + 2; l <= n.step; l += 2) p += line(x - HEAD * 0.85, yOf(l), x + HEAD * 0.85 + side, yOf(l), 1.1, 'lg');
          for (let l = 16; l >= n.step; l -= 2) p += line(x - HEAD * 0.85, yOf(l), x + HEAD * 0.85 + side, yOf(l), 1.1, 'lg');
          if ((seen[n.step] || '') !== n.acc) { const k = ACC[n.acc]; p += glyph(k, x - HEAD / 2 - 1.6 - WIDE[k] * SP - (N.length > 1 && j ? 0 : 0), y); }
          seen[n.step] = n.acc;
          p += glyph(b.half ? 'half' : 'head', x - HEAD / 2 + side, y);
          if (n.up8) p += text(x + HEAD, y - 4, '8', 8);
          g += `<g class="${n.cls || ''}${n.ghost ? ' gh' : ''}">${p}</g>`;
        });
        if (!N.every((n) => n.ghost)) g += line(xs, up ? lo : hi, xs, up ? ue : dn, 1.2, 'ln ' + (N[0].cls || ''));
      }
      const low = (b.low || []).filter(Boolean), y = H - 9 - 12 * (low.length - 1);
      low.forEach((t, j) => { const yy = y + j * 12; g += t.svg ? `<svg class="${t.cls || ''}" x="${r(x - 5)}" y="${r(yy - 11)}" width="10" height="13" viewBox="0 0 14 24">${t.svg}</svg>` : t.blank ? `<rect class="blank" x="${r(x - 4.5)}" y="${r(yy - 9)}" width="9" height="9" rx="2"/>` : text(x, yy, t.text, t.text.length > 3 ? 9 : 10.5, t.cls); });
      s += `<g class="bt ${b.cls || ''}${b.now ? ' cur' : ''}">${g}</g>`;
    }
    return `<svg class="sc" width="${r(o.w)}" height="${H}" viewBox="0 0 ${r(o.w)} ${H}" aria-hidden="true">${back}${s}</svg>`;
  }
  RP.score = { bar, height, read, CLEF };
})();
