// Reads a songbook chord chart ("<title> - Chords.musicxml", or MuseScore's export of one) into plain chords.
//   RP.chart.read(text) -> { fifths, minor (null when the file does not say), beats (quarter notes a bar),
//     bars: [[[at, root, kind, degrees]]] }   at: quarter notes into the bar; root 'Bb'; kind: MusicXML's own word
//     ('dominant'), 'none' for N.C.; degrees: '9b,13b', or left out. A bar with no chord of its own is an empty list.
// A chord sits where the notes and rests before it end, plus its own <offset>. Text only, so it also runs in Node.
(function (root) {
  const one = (s, re) => { const m = re.exec(s); return m ? m[1] : null; };
  const alter = (n) => (n > 0 ? '#' : 'b').repeat(Math.abs(n));
  function read(text) {
    const part = one(text, /<part\s[^>]*>([\s\S]*?)<\/part>/) || '', bars = [];
    let div = 1, beats = 0;
    for (const [, inside] of part.matchAll(/<measure\b[^>]*>([\s\S]*?)<\/measure>/g)) {
      const bar = []; let at = 0;
      for (const [x, tag] of inside.matchAll(/<(attributes|harmony|note|forward|backup)\b[^>]*>[\s\S]*?<\/\1>/g)) {
        if (tag === 'attributes') {
          div = +one(x, /<divisions>\s*([\d.]+)/) || div;
          if (!beats) { const n = +one(x, /<beats>\s*(\d+)/), t = +one(x, /<beat-type>\s*(\d+)/); if (n && t) beats = n * 4 / t; }
        } else if (tag === 'harmony') {
          const kind = one(x, /<kind\b[^>]*>\s*([\w-]+)/), step = one(x, /<root-step\b[^>]*>\s*([A-G])/), off = +one(x, /<offset\b[^>]*>\s*(-?[\d.]+)/) || 0;
          if (!kind || !(step || kind === 'none')) continue; // (a chord as a number or a function: there is no root to play)
          const degs = [...x.matchAll(/<degree\b[^>]*>([\s\S]*?)<\/degree>/g)].map(([, d]) => one(d, /<degree-value\b[^>]*>\s*(\d+)/) + alter(+one(d, /<degree-alter\b[^>]*>\s*(-?\d+)/) || 0)).join(',');
          bar.push([Math.round((at + off / div) * 1000) / 1000, (step || 'C') + alter(+one(x, /<root-alter\b[^>]*>\s*(-?\d+)/) || 0), kind].concat(degs || []));
        } else {
          const d = (+one(x, /<duration>\s*([\d.]+)/) || 0) / div;
          if (tag === 'backup') at -= d; else if (tag === 'forward' || !/<(chord|grace)\b/.test(x)) at += d;
        }
      }
      bars.push(bar.sort((a, b) => a[0] - b[0]));
    }
    const mode = one(part, /<mode>\s*(\w+)/);
    return { fifths: +one(part, /<fifths>\s*(-?\d+)/) || 0, minor: mode ? mode === 'minor' : null, beats: beats || 4, bars };
  }
  root.RP = root.RP || {}; root.RP.chart = { read };
})(typeof window === 'undefined' ? globalThis : window);
