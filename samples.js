// Recorded sounds the apps play: the drum loops (drums/) and the piano (piano/, see CREDITS.txt there). `ctx` is always a
// function that returns the page's AudioContext, as a page makes it only when it is first needed.
// SHARED FILE: change it in cellobass-tools-utils (sound/samples.js), never in an app, then run `node sync.js` there.
(() => {
  const RP = (window.RP = window.RP || {});
  const fetched = (ctx, url, what) => fetch(url).then((r) => { if (!r.ok) throw new Error('no ' + what); return r.arrayBuffer(); }).then((b) => ctx().decodeAudioData(b));

  /* ---- drums: a loop for each of these tempos, in 4/4 (160 is the 180 loop, played slower) ---- */
  const LOOPS = { 60: 'ballad-4-4-60bpm', 80: 'ballad-4-4-80bpm', 100: 'medium-4-4-100bpm', 120: 'medium-4-4-120bpm', 140: 'medium-4-4-140bpm', 160: 'up-4-4-180bpm' };
  const loops = {};
  function drumLoop(ctx, tempo) { // -> its AudioBuffer
    const url = 'drums/' + LOOPS[tempo] + '.mp3';
    if (!loops[url]) loops[url] = fetched(ctx, url, 'drum loop').catch((e) => { delete loops[url]; throw e; });
    return loops[url];
  }
  // The loops are not all as long (8, 16 or 32 beats): the number of beats comes from the tempo in the file's name.
  const loopBeats = (seconds, tempo) => Math.max(4, 4 * Math.round(seconds * +LOOPS[tempo].match(/(\d+)bpm/)[1] / 240));
  // Plays one into `out`, from `when` until `until` (null: until stopped). Its own tempo is its length over its beats, so it
  // stays with the beat however often it repeats. beat: how far into the tune it starts, so that the loop's bars stay where
  // they were. Returns its volume.
  function drums(ctx, out, buf, tempo, vol, when, until, beat) {
    const c = ctx(), src = c.createBufferSource(), g = c.createGain(), n = loopBeats(buf.duration, tempo);
    src.buffer = buf; src.loop = true; src.playbackRate.value = tempo / (60 * n / buf.duration);
    g.gain.value = vol;
    src.connect(g); g.connect(out);
    src.start(when, ((beat || 0) % n) * buf.duration / n); if (until !== null) src.stop(until);
    return g;
  }

  /* ---- piano: a note every minor third; the notes between are the nearest one, sped up or slowed down ---- */
  const NAMES = ['C', 'Cs', 'D', 'Ds', 'E', 'F', 'Fs', 'G', 'Gs', 'A', 'As', 'B'], file = (m) => NAMES[m % 12] + (Math.floor(m / 12) - 1); // (60: C4)
  // The first four seconds of a recording (they last up to 20, and nothing is held that long), and the gain that evens it
  // out: they were recorded at about a third of full level, the high ones lower still.
  function even(ctx, b) {
    const n = Math.min(b.length, Math.round(4 * b.sampleRate)), s = ctx().createBuffer(b.numberOfChannels, n, b.sampleRate); let peak = 0;
    for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c).subarray(0, n); s.copyToChannel(d, c); for (const v of d) peak = Math.max(peak, Math.abs(v)); }
    return { buf: s, gain: Math.min(4, 0.8 / (peak || 1)) };
  }
  // o: { base: the folder or site the notes are in; from, to: the lowest and highest recorded note (MIDI);
  //      even: true to bring them all to one level (a page that sets its own volumes for them as they are leaves it out) }
  function piano(ctx, o) {
    const at = [], got = {};
    for (let m = o.from; m <= o.to; m += 3) at.push(m);
    const near = (midi) => at.reduce((a, b) => (Math.abs(b - midi) < Math.abs(a - midi) ? b : a));
    const load = (m) => (got[m] = got[m] || fetched(ctx, o.base + file(m) + '.mp3', 'piano').then((b) => (o.even ? even(ctx, b) : { buf: b, gain: 1 })).catch((e) => { delete got[m]; throw e; }));
    // The recordings those notes need (none named: all of them), for key and strike
    const ready = (midis) => { const l = midis || at; return Promise.all(l.map((m) => load(near(m)))).then((k) => { const keys = {}; l.forEach((m, i) => { keys[m] = k[i]; }); return keys; }); };
    const key = (keys, midi) => { const r = near(midi), k = keys[midi] || keys[r]; return { ...k, rate: Math.pow(2, (midi - r) / 12) }; }; // (one of them, for a page that plays it itself)
    // Strikes a note: held for `dur` seconds, then let go over 1.2.
    function strike(out, keys, midi, when, dur, vel) {
      const c = ctx(), k = key(keys, midi), src = c.createBufferSource(), g = c.createGain(), v = vel * k.gain;
      src.buffer = k.buf; src.playbackRate.value = k.rate;
      g.gain.setValueAtTime(v, when); g.gain.setValueAtTime(v, when + dur); g.gain.exponentialRampToValueAtTime(0.0001, when + dur + 1.2);
      src.connect(g); g.connect(out);
      src.start(when); src.stop(when + dur + 1.3);
    }
    return { ready, key, strike };
  }

  RP.samples = { LOOPS, drumLoop, loopBeats, drums, piano };
})();
