// Changes (called Practice Tracker until 31 Dec 2026; the repo, the storage keys and the backups keep the old name): play a tune, and the app picks exercises from how you played it, then follows them from session
// to session. Built from Walker: the listener, the bars and the exercises are Walker's.
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };

  const ROOTS = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
  const SHARPS = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
  const TYPES = [
    { id: 'maj7', label: '△7', iv: [0, 4, 7, 11], deg: ['1', '3', '5', '7'] },
    { id: '7', label: '7', iv: [0, 4, 7, 10], deg: ['1', '3', '5', '♭7'] },
    { id: 'm7', label: 'm7', iv: [0, 3, 7, 10], deg: ['1', '♭3', '5', '♭7'] },
    { id: 'm7b5', label: 'ø7', iv: [0, 3, 6, 10], deg: ['1', '♭3', '♭5', '♭7'] },
    { id: 'dim7', label: '°7', iv: [0, 3, 6, 9], deg: ['1', '♭3', '♭5', '♭♭7'] },
    // Three more, only met on songbook tunes (29 Dec 2026): playing them as one of the five above would call a wrong note right.
    { id: 'sus7', label: '7sus', iv: [0, 5, 7, 10], deg: ['1', '4', '5', '♭7'], st: [0, 3, 4, 6] }, // (st: how many letters above the root each note is, where they are not thirds)
    { id: 'aug7', label: '7♯5', iv: [0, 4, 8, 10], deg: ['1', '3', '♯5', '♭7'] },
    { id: 'mmaj7', label: 'm△7', iv: [0, 3, 7, 11], deg: ['1', '♭3', '5', '7'] },
  ], FIVE = TYPES.slice(0, 5); // (FIVE: the ones the grid of the Progress page has columns for)
  let BARS = 16; // the bars in a run: 16, or on a tune its whole chorus (set when a page opens)
  const CELL = 4;       // grid scoring: how many marks one square (a chord tone on a beat) holds
  // first = the chord tone every bar must start on (0 root, 1 third, 2 fifth), or null for any. (No exercise sets
  // one at the moment.)
  // noRepeat = an order can't come back within this many bars (0 = no such rule).
  // tones = how many of the chord's notes are used: 4 (1 3 5 7) or 3 (the triad, one note played twice).
  // join = the Approach notes exercise, scored by landings (see placeJoin).
  // grid = scored by the tone-by-beat grid, not bar by bar. play / no / half / zero = what the exercise picker says.
  const EXERCISES = [
    { id: 'tones', demo: 'C2:1 G2:5 E2:3 B2:7 | E2:3 C3:1 B2:7 G2:5', label: 'Chord tones', tones: 4, first: null, noRepeat: 0, grid: true, moves: 3, max: 100, pass: 85,
      // moves: how many marks each move from one chord tone to another holds (see moveCounts)
      play: 'Play the 1 3 5 7 of the chord, in as many different orders as you can. Two grids at the bottom score it. The first has a square for each chord tone on each beat: every chord tone you play adds a mark to its square, and a square holds 4, 64 in all. The second has a square for each move from one chord tone to a different one (1 to 3, 1 to 5, 7 to 3 and so on, 12 moves): every time you play one chord tone straight after another inside a bar it adds a mark, and a square holds 3, 36 in all. One pattern played over and over fills the first grid but not the second. One way to fill both: a line of four bars going up (1 3 5 7, 3 5 7 1, 5 7 1 3, 7 1 3 5), a line coming down (7 5 3 1, 5 3 1 7, 3 1 7 5, 1 7 5 3), a line of 1 5 3 7 (then 5 3 7 1, 3 7 1 5, 7 1 5 3) and a line of 7 3 5 1 (then 3 5 1 7, 5 1 7 3, 1 7 3 5).' },
    { id: 'triad', demo: 'C2:1 G2:5 E2:3 C3:1 | E2:3 C2:1 G2:5 E3:3', label: 'Triads', tones: 3, first: null, noRepeat: 0, grid: true, cell: 5, max: 60, pass: 52,
      play: 'Play only the 1 3 5 of the chord. The grid at the bottom has a square for each of the three notes on each beat. Every one you play adds a mark to its square, and a square holds 5. Fill all 60: each note on each beat, five times.' },
    { id: 'approach', demo: 'C2:1 D2:any F2:any D♯2:→ | E2:3 G2:any A2:any A♭2:→ | G2:5', label: 'Approach notes, up', tones: 4, first: null, noRepeat: 0, join: true, max: 16, pass: 14,
      play: 'In each line of four bars, the bars start on the 1, the 3, the 5, then the 7. Beats 2 and 3 are free: play anything. Beat 4 is an approach note: it leads into the note that starts the next bar by a half step above or below it (marked ½), a scale step, which is a whole step above or below it on a note of the scale (S), or the fifth above it, kept in the scale (V). Then you land on that very note. The last bar leads back to the 1. Every landing adds a mark. Fill the grid: land on each of the four notes from below and from above.' },
    { id: 'approachdown', demo: 'C3:1 A2:any G2:any A♯2:→ | B2:7 G2:any E2:any A♭2:→ | G2:5', label: 'Approach notes, down', tones: 4, first: null, noRepeat: 0, join: true, starts: [0, 3, 2, 1], max: 16, pass: 14,
      play: 'Approach notes with the bar starts going down the chord: in each line of four bars, the bars start on the 1, the 7, the 5, then the 3. Beats 2 and 3 are free: play anything. Beat 4 is an approach note: it leads into the note that starts the next bar by a half step above or below it (marked ½), a scale step, which is a whole step above or below it on a note of the scale (S), or the fifth above it, kept in the scale (V). Then you land on that very note. The last bar leads back to the 1. Every landing adds a mark. Fill the grid: land on each of the four notes from below and from above.' },
    { id: 'climb', demo: 'C2:1 E2:3 G2:5 F2:→ | E2:3 G2:5 B2:7 F♯2:→ | G2:5', label: 'Climb', tones: 4, first: null, noRepeat: 0, join: true, climb: true, max: 16, pass: 14,
      play: 'In each line of four bars, the bars start on the 1, the 3, the 5, then the 7. Beats 2 and 3 climb: each is the next chord tone up from the note before it (from the 3: 5 then 7; from the 7: 1 then 3). Beat 4 is an approach note: it leads into the note that starts the next bar by a half step above or below it (marked ½), a scale step, which is a whole step above or below it on a note of the scale (S), or the fifth above it, kept in the scale (V). Then you land on that very note. The last bar leads back to the 1. Every landing after a clean climb adds a mark. Fill the grid: land on each of the four notes from below and from above.' },
    { id: 'enclose', demo: 'C2:1 G2:any F2:↑ D♯2:↓ | E2:3 C3:any F♯2:↓ A2:↑ | G2:5', label: 'Enclosures', tones: 4, first: null, noRepeat: 0, join: true, enc: true, max: 16, pass: 14,
      play: 'In each line of four bars, the bars start on the 1, the 3, the 5, then the 7. Beat 2 is free: play anything. Beats 3 and 4 enclose the note that starts the next bar: one of them is just above it (a half step or a whole step), the other a half step below it, in either order, and then you land on that very note. The last bar leads back to the 1. Every landing adds a mark. Fill the grid: land on each of 1, 3, 5 and 7 twice from above-then-below and twice from below-then-above.' },
    { id: 'free', label: 'Free play', fp: true,
      play: 'Play along with the track, any notes you like, for as many times round as you choose. Nothing is passed or failed. Every note earns points for how close it stays to the chord and its scale, the range you cover adds a few, and at the end the chords are listed lowest first, each with what cost it points.' },
    { id: 'walk', demo: 'C2:ct A2:any G2:ct D♯2:→ | E2:ct D2:any B2:ct F♯2:→ | G2:ct', label: 'Walking', tones: 4, first: null, noRepeat: 0, walk: true, max: 16, pass: 14,
      play: 'Beat 1 is a chord tone, any one. Beat 2 is free: play anything. Beat 3 is a chord tone again. Beat 4 is an approach note: it leads into the note you play next, and that next note, beat 1 of the following bar, is a chord tone of your choosing. Three approaches are right: a half step above or below it (marked ½), a scale step, which is a whole step above or below it on a note of the scale (S), or the fifth above it, kept in the scale (V). Until you play it, beat 4 shows an arrow. So the approach note cannot be judged when you play it: it stays white until you land, and then turns green or red. A bar earns its point when all of that is right. It is four times round: after the last bar it goes straight back to the first, the bars are cleared, and each round is scored on its own (on a chord or a progression, a round that passes counts as a pass). On a tune, after the fourth round or when you press Stop, a report says what went well, compares the session with your earlier ones, and gives or follows the tune’s exercises.' },
    { id: 'targets', demo: 'C2:1 D2:any G2:5 F2:→ | E2:3 G♭2:any B2:7 A♭2:→ | G2:5', label: 'Targets on 1 and 3', tones: 4, first: null, noRepeat: 0, join: true, beat3: true, max: 16, pass: 14,
      play: 'In each line of four bars, the bars start on the 1, the 3, the 5, then the 7. Beat 2 is free: play anything. Beat 3 is a chord tone, any one but the note the bar started on. Beat 4 is an approach note: it leads into the note that starts the next bar by a half step above or below it (marked ½), a scale step, which is a whole step above or below it on a note of the scale (S), or the fifth above it, kept in the scale (V). Then you land on that very note. The last bar leads back to the 1. Every bar that gets all of that right adds a mark for its beat 3 note. Fill the grid: put each of the four notes on beat 3 four times.' },
    { id: 'arpexit', demo: 'C2:1 E2:3 G2:5 B2:7 | A2:any G2:any D2:any D♯2:→ | E2:3 G2:5 B2:7 C3:1', label: 'Arpeggio, then exit', tones: 4, first: null, noRepeat: 0, join: true, two: true, units: [0, 1, 2, 3, 3, 2, 1, 0], max: 8, pass: 7,
      play: 'Two bars at a time. Bar one is the arpeggio going up, starting one chord tone higher each time and then coming back down: 1 3 5 7, 3 5 7 1, 5 7 1 3, 7 1 3 5, then 7 1 3 5, 5 7 1 3, 3 5 7 1, 1 3 5 7. Bar two is the way out: beats 1 to 3 are free, and beat 4 is an approach note into the note that starts the next arpeggio: a half step or a scale step above or below it, or the fifth above it. Then you land on that very note. The last bar leads back to the 1. Every landing after a clean arpeggio adds a mark. Fill the grid: land on each of the four notes once from below and once from above.' },
    { id: 'called', demo: 'C2:1 D2:any F2:any D♯2:→ | E2:3 G2:any A2:any A♯2:→ | B2:7', label: 'Called tones', tones: 4, first: null, noRepeat: 0, join: true, called: true, max: 16, pass: 14,
      play: 'The app calls the notes. Beat 1 of every bar is a chord tone the app picks, in a new random order each run, and you have to find it. The first two are showing before you start. After that each note stays hidden (a small empty square) until you are in the bar before it. Beats 2 and 3 are free: play anything. Beat 4 is an approach note into the called note of the next bar: a half step above or below it (marked ½), a scale step, which is a whole step above or below it on a note of the scale (S), or the fifth above it, kept in the scale (V). Then you land on that very note. The last bar leads back to the 1. Every called note you land on from its approach note adds a mark. In stepped mode it only counts if you find the called note on the first try.' },
    { id: 'bebop', cap: 'Example, the first round in C△7 (it leads into the second, which starts on the 3):', demo: 'C2:1 E2:3 G2:5 B2:7 | C3:1 B2:7 A2:6 A♭2:♭6 | G2:5 F2:4 E2:3 D2:2 | C2:1 D2:±2 F2:↑ D♯2:↓ | E2:3', label: 'Bebop scale', tones: 4, first: null, noRepeat: 0, line: true,
      play: 'Four rounds of four bars. The first round starts on the 1, the second on the 3, the third on the 5 and the fourth on the 7 (on a major chord the fourth starts on the 6). Bar 1 is the arpeggio going up from the round’s starting note: 1 3 5 7, then 3 5 7 1, 5 7 1 3 and 7 1 3 5. Bars 2 and 3 are the chord’s bebop scale coming down from that same note an octave up, eight notes, one to a beat: it ends one step above the note the round started on. Bar 4 starts on that very note. Its beat 2 is a whole step (two semitones) above or below the note the next round starts on, and beats 3 and 4 enclose that note: one of them is just above it (a half step or a whole step), the other a half step below it, in either order. Then you land on it and the next round begins. The last bar leads back to the 1. The bebop scale is the chord’s scale with one extra passing note, which makes it eight notes long, so that starting on a chord tone puts a chord tone on every beat 1 and beat 3: on a dominant, minor or half-diminished chord the extra note is the major 7 between the 1 and the ♭7; on a major chord it is the ♭6 between the 6 and the 5, and the chord tones are 1 3 5 6, which is why the fourth round starts on the 6 there. A bar scores when all four of its notes are right.' },
    { id: 'cells', demo: 'C3:1 B2:7 B♭2:♭7 A2:6 | G2:5 A2:any F2:ct G♭2:→ | F2:1', label: 'Masters\u2019 cells', tones: 4, first: null, noRepeat: 0, walk: true, max: 16, pass: 14,
      play: 'A short pattern of a master\u2019s, played wherever it fits the chords: every note of it is written in its beat (in any octave). The bars around it are Walking: chord tones on beats 1 and 3, anything on beat 2, and beat 4 leading into the next note. A cell with several forms (Chambers\u2019s slide, Brown\u2019s walk-ups) takes any of them. Every bar with all four beats right is a mark: 14 of 16 to pass.' },
    { id: 'sweep', label: 'Top to bottom', tones: 4, first: null, noRepeat: 0, sweep: true, max: 16, pass: 14,
      play: 'Through the whole range on the chord tones, one note a beat. Start on the note written in the first beat, going the way its arrow points (with none written: the lowest chord tone from F1, going up), and carry on: every note is the next chord tone above the one before, of the chord sounding on that beat (1 3 5 7, in any inversion). At your top note (set in Settings, on the home screen), turn and come down the same way to F1, then up again. The note is exact, octave and all. Nothing is written in: finding it is the exercise. Notes are sounding pitch (E4 is written E5 in bass clef). Each note you play shows above it which chord tone it is (1, 3, 5, 7), so the number goes in with the sound. In Real-Time, if you slip, the next note is judged from the one you played, so carry on from there; or start again on beat 1 of the next bar, where any chord tone is right and the line goes on from it. The bar with the slip loses its mark, the ones after it do not. In Stepped a wrong note does not move you on: find the right one. After each run the app says which chords you missed most, and the home page keeps that over your last ten runs. Every bar with all four right is a mark.' },
    { id: 'pattern', label: 'Pattern', tones: 4, first: null, noRepeat: 0, pat: true, max: 16, pass: 14,
      play: 'One master\u2019s pattern on every chord of the tune, four notes a bar, each written in its beat by its degree (in any octave). In a bar with two chords, play the first half of the pattern on each.' },
    { id: 'updown', label: 'Up the chord, down the scale', tones: 4, first: null, noRepeat: 0, updown: true, max: 16, pass: 14,
      play: 'Three bars, over and over, through the whole tune. Bar 1 (\u2191): start on a chord tone between B\u266d1 and F2 and climb, each beat the next chord tone up. The first one is written in the first beat, a new one each run; after that you choose each climb\u2019s start. Bar 2, beat 1 (\u2191\u2193) is any chord tone of the new chord, your choice each time: the next one up or down, or a bigger jump either way, as high as G3 and as low as leaves room for the way down. (On a \u25b37 its 6 is right as well.) From there bars 2 and 3 come down: chord tones on beats 1 and 3, any note in between on 2 (from B\u266d on Gm7 down to G: A or A\u266d), and on 4 (\u2192) a half step, from above or below, into the next beat 1. Beat 1 of bar 3 is the nearest chord tone, of the chord in that bar, below beat 3 of bar 2. (On a \u25b37 that can be its 6 or the chord\u2019s own next tone: from A on B\u266d\u25b37, G or F.) The half step at the end of bar 3 leads to the start of the next climb, which you choose. A \u25b37 chord counts its 6 as a chord tone on the way down, so from the root, beat 2 is the 7 or the \u266d7. (From the 7 itself, beat 2 can be the 6 or the note before it: from D on E\u266d\u25b37, C or D\u266d.) On a 7, m7 or \u00f87 the note between the root and the \u266d7 is the natural 7. Starting each climb between B\u266d1 and F2 keeps the whole line between F1 and G3, whichever way you turn. The notes are exact, octave and all, and nothing is written in but the arrows, and (up) or (down) beside each bar\u2019s chord; the number over a note you play is its place in the chord or the scale. After a slip in Real-Time, go straight back to the line, or carry on from the note you played, or start again on beat 1 of the next bar with any chord tone.' },
    { id: 'names', label: 'Chord quiz', tones: 4, first: null, noRepeat: 0, names: true, max: 12, pass: 11,
      play: 'One note a bar. Each bar has a chord above it and a number in it: the 3, the 5 or the 7 of that chord. Say the note\u2019s name, then play it on beat 1, in any octave, on your bass or on the keys on the screen (nothing has to be plugged in, and a tap may come early or a little late: it goes to the nearest bar). Beats 2, 3 and 4 are rests, for finding the next one: its number shows a bar ahead. The numbers come in random order and the chord changes every bar, so there is no shape to repeat: each note has to be known. What a missed note was is written on its bar afterwards.' },
    { id: 'intone', label: 'In tune', tones: 4, first: null, noRepeat: 0, pitch: true, max: 32, pass: 26,
      play: 'One pitch, played in tune from wherever you are. Beats 2 and 4 of every bar are that pitch, in that octave: it is written in the bar. Beats 1 and 3 are anything else, so that you leave the note and have to find it again, from below and from above, from near and from far. Each time you play it, the number under it is how many cents sharp (+) or flat (−) it was. Within 20 cents it is green and scores; further out it is orange and does not. There are 32 of them, and 26 pass. Stepped is the place to start: there is no beat to keep, so you can listen to each one.' },
  ];
  // The Bebop scale exercise: what each beat of its four-bar line is, as semitones above the root and as a label.
  // Four rounds of four bars, starting on the 1, the 3, the 5 and the 7 (the 6 on a major chord, whose bebop scale
  // has 1 3 5 6 as its chord tones). Bar 1 is the arpeggio going up from the round's starting note, bars 2 and 3 are
  // the eight-note scale coming down from that note an octave up, and bar 4 is the starting note again, a note a
  // whole step from the next round's starting note, and an enclosure of that note.
  const BEBOP = {
    maj7: [[0, 11, 9, 8, 7, 5, 4, 2], ['1', '7', '6', '♭6', '5', '4', '3', '2']],
    7: [[0, 11, 10, 9, 7, 5, 4, 2], ['1', '7', '♭7', '6', '5', '4', '3', '2']],
    m7: [[0, 11, 10, 9, 7, 5, 3, 2], ['1', '7', '♭7', '6', '5', '4', '♭3', '2']],
    m7b5: [[0, 11, 10, 8, 6, 5, 3, 1], ['1', '7', '♭7', '♭6', '♭5', '4', '♭3', '♭2']],
    dim7: [[0, 11, 9, 8, 6, 5, 3, 2], ['1', '7', '♭♭7', '♭6', '♭5', '4', '♭3', '2']], // the whole-half diminished scale, already eight notes
    sus7: [[0, 11, 10, 9, 7, 5, 4, 2], ['1', '7', '♭7', '6', '5', '4', '3', '2']],
    aug7: [[0, 11, 10, 8, 6, 5, 4, 2], ['1', '7', '♭7', '♭6', '♭5', '4', '3', '2']],
    mmaj7: [[0, 11, 9, 8, 7, 5, 3, 2], ['1', '7', '6', '♭6', '5', '4', '♭3', '2']],
  };
  function lineTones(r) { // round r: the arpeggio from its starting note, as [semitones above the root], [labels]
    const t = cur.type;
    if (t.id === 'maj7' && r === 3) return [[9, 0, 4, 7], ['6', '1', '3', '5']];
    return [[0, 1, 2, 3].map((j) => t.iv[(r + j) % 4]), [0, 1, 2, 3].map((j) => t.deg[(r + j) % 4])];
  }
  // Slot i of the line: { off, label, dir } (dir: -1 the note comes down from the one before, 1 up, 0 either), or
  // { step, target } or { enc, target } for the notes of bar 4 that aim at the next round's starting note.
  function lineAt(i) {
    const r = (i >> 4) & 3, u = (i >> 2) & 3, slot = i & 3, sc = BEBOP[cur.type.id], tn = lineTones(r);
    if (u === 0) return { off: tn[0][slot], label: tn[1][slot], dir: slot ? 1 : 0 };
    if (u < 3) { const n = (u - 1) * 4 + slot, j = (sc[0].indexOf(tn[0][0]) + n) % 8; return { off: sc[0][j], label: sc[1][j], dir: n ? -1 : 1 }; }
    const target = lineTones((r + 1) & 3)[0][0];
    return slot === 0 ? { off: tn[0][0], label: tn[1][0], dir: -1 } : slot === 1 ? { step: true, label: '±2', target } : { enc: true, label: '↕', target };
  }
  // The masters' cells (PLAN.md Phase 3, built 22 Dec 2026): short patterns in scale degrees, each tied to the chord
  // motion the master used it on, from the walking-bass reference (cellobass-tools-utils/research/reports/Walking bass expert
  // reference.md). A note is { d: k } (the chord's own tone k: 0 root, 1 3rd, 2 5th, 3 7th) or { s, l } (semitones
  // above the root, with its label). vs(a, nx, j): the forms bar j may take (any one is right); land(a, nx): the note
  // beat 1 of the bar after it has to be, or null. kind: the progression it is practised on (progChords).
  const ivOf = (a, b) => (b.root - a.root + 12) % 12, hasB7 = (c) => c.type.deg[3] === '♭7';
  const CELLS = [
    { id: 'pc1', name: 'The slide down to the 5th', who: 'Paul Chambers', kind: 25, len: 1,
      where: 'A chord that lasts more than a bar, a ii going to its V (the 5th lands as the V\u2019s 9th), or a chord going to its own 5th.',
      src: 'DeBoo, Walk Like Paul Chambers: the "PC-isms", chromatic slides from the root down to the 5th, which lands on the next downbeat. Four forms: 1-7-♭7-6, 1-♭7-6-♭6, 1-7-6-♭6 and 1-3-6-♭6.',
      ex: 'Cm7 → F7: C B B♭ A → G (the 9th of F7)',
      fits: (a, nx) => !['m7b5', 'dim7'].includes(a.type.id) && (a.name === nx.name || [5, 7].includes(ivOf(a, nx))),
      vs: () => [[{ d: 0 }, { s: 11, l: '7' }, { s: 10, l: '♭7' }, { s: 9, l: '6' }], [{ d: 0 }, { s: 10, l: '♭7' }, { s: 9, l: '6' }, { s: 8, l: '♭6' }], [{ d: 0 }, { s: 11, l: '7' }, { s: 9, l: '6' }, { s: 8, l: '♭6' }], [{ d: 0 }, { d: 1 }, { s: 9, l: '6' }, { s: 8, l: '♭6' }]],
      land: (a) => ({ pc: (a.root + 7) % 12, l: '5' }) },
    { id: 'rb1', name: 'Root, ♭7, 5th below, root', who: 'Ray Brown', kind: 51, len: 1,
      where: 'A chord with a ♭7 going up a fourth (V to I, ii to V): the root on beat 4 leaps a fourth into the next root.',
      src: 'DeBoo, Walk Like Ray Brown: the "1-7-5-1 Pattern", root, ♭7, the 5th below, the root again on beat 4, then a chord a fourth up.',
      ex: 'F7 → B♭: F E♭ C (below) F → B♭',
      fits: (a, nx) => hasB7(a) && ivOf(a, nx) === 5,
      vs: () => [[{ d: 0 }, { d: 3 }, { d: 2 }, { d: 0 }]], land: (a, nx) => ({ pc: nx.root, l: '1' }) },
    { id: 'rb2', name: 'Walk-ups by root motion', who: 'Ray Brown', kind: 25, len: 1,
      where: 'Chosen by how far the root moves: up a fourth (ii to V, V to I), up a fifth, or up a whole step.',
      src: 'DeBoo, Walk Like Ray Brown: up a fourth 1-2-♭3-3 or 1-♯1-2-3; up a whole step 1-7-1-♯1; up to the V 1, the 3rd an octave down, 4, ♯4.',
      ex: 'Cm7 → F7: C D E♭ E → F; F7 → Cm7: F A (down) B♭ B → C',
      fits: (a, nx) => [5, 7, 2].includes(ivOf(a, nx)),
      vs: (a, nx) => ({ 5: [[{ d: 0 }, { s: 2, l: '2' }, { s: 3, l: '♭3' }, { s: 4, l: '3' }], [{ d: 0 }, { s: 1, l: '♯1' }, { s: 2, l: '2' }, { s: 4, l: '3' }]], 7: [[{ d: 0 }, { d: 1 }, { s: 5, l: '4' }, { s: 6, l: '♯4' }]], 2: [[{ d: 0 }, { s: 11, l: '7' }, { d: 0 }, { s: 1, l: '♯1' }]] }[ivOf(a, nx)]),
      land: (a, nx) => ({ pc: nx.root, l: '1' }) },
    { id: 'ic1', name: 'The ii–V in one shape', who: 'Israel Crosby', kind: 251, len: 2,
      where: 'A ii–V, a bar of each: up the ii, its 7th falling to the 3rd of the V, then the root of the V delayed to beat 4.',
      src: 'Khan 2017 (dissertation on Crosby), pp. 56-57: 1-3-5-7 up the ii, then 3-5-9-1 on the V; pp. 44-45: his "delayed resolution", the root kept for beat 4. Derived from Khan\u2019s description; his examples were not read note by note.',
      ex: 'Cm7 F7: C E♭ G B♭ | A C G F',
      fits: (a, nx) => /^m7/.test(a.type.id) && nx.type.id === '7' && ivOf(a, nx) === 5,
      vs: (a, nx, j) => (j ? [[{ d: 1 }, { d: 2 }, { s: 2, l: '9' }, { d: 0 }]] : [[{ d: 0 }, { d: 1 }, { d: 2 }, { d: 3 }]]), land: () => null },
  ];
  const cellNote = (x, ch) => (x.d !== undefined ? { pc: ch.pcs[x.d], l: ch.type.deg[x.d] } : { pc: (ch.root + x.s) % 12, l: x.l });
  // Where the page's cell goes: { bars: { b: [forms] }, land: { b: note } } over the page's BARS, from bar 0 on, a cell
  // starting wherever it fits (whole bars only) and is not in the way of the one before.
  function cellPlan() {
    if (cur._plan) return cur._plan;
    const c = CELLS.find((x) => x.id === opt().cell), P = { bars: {}, land: {} };
    if (c) for (let b = 0; b < BARS;) {
      const a = chordAt(b), nx = chordAt(b + c.len), whole = Array.from({ length: c.len }, (_, j) => !halfAt(b + j)).every(Boolean);
      const fit = whole && b + c.len < BARS && c.fits(a, c.len > 1 ? chordAt(b + 1) : nx);
      const forms = fit ? Array.from({ length: c.len }, (_, j) => c.vs(a, c.len > 1 ? chordAt(b + 1) : nx, j).map((v) => v.map((x) => cellNote(x, chordAt(b + j))))) : null;
      if (fit && (!P.land[b] || forms[0].some((v) => v[0].pc === P.land[b].pc))) {
        forms.forEach((f, j) => { P.bars[b + j] = f; });
        const ld = c.land(a, nx); if (ld) P.land[b + c.len] = ld;
        b += c.len;
      } else b++;
    }
    return (cur._plan = P);
  }
  // What beat i of a cell page has to be: { pcs, l } (the forms still possible after the bar's notes so far), or null.
  function cellWant(i) {
    const P = cellPlan(), b = i >> 2, s = i & 3, F = P.bars[b];
    if (F) { const bar = run && run.bars[b]; let vs = F.filter((v) => [0, 1, 2].slice(0, s).every((t) => { const n = bar && bar.notes[t]; return !n || n.pc === v[t].pc; })); if (!vs.length) vs = F; return { pcs: vs.map((v) => v[s].pc), l: vs[0][s].l }; }
    return s === 0 && P.land[b] ? { pcs: [P.land[b].pc], l: P.land[b].l } : null;
  }
  // Where a cell fits on a tune: the bar numbers (1 on) where it could start.
  const cellSpots = (c, key) => { const tc = tuneChords(key), L = tc.prog.length, out = []; for (let b = 0; b < L; b++) { const whole = Array.from({ length: c.len }, (_, j) => !tc.half[(b + j) % L]).every(Boolean); if (whole && c.fits(tc.prog[b], tc.prog[(b + 1) % L])) out.push(b + 1); } return out; };
  // Top to bottom (22 Dec 2026, the player's design): one note a beat, the next chord tone up (or down) from the note
  // before, of the chord on that beat, turning at the top (prefs.top, set in Settings, G3 to begin with) and at F1 (LOW).
  const sweepTop = () => +prefs.top || HIGH;
  function sweepNext(prev, dir, ch) { // [midi, dir]: the next chord tone from prev, turning at an end
    const t = []; for (let m = LOW; m <= sweepTop(); m++) if (ch.pcs.includes(m % 12)) t.push(m);
    const up = t.find((m) => m > prev), dn = t.slice().reverse().find((m) => m < prev);
    return dir > 0 ? (up !== undefined ? [up, 1] : [dn, -1]) : dn !== undefined ? [dn, -1] : [up, 1];
  }
  // The line played right, from the lowest chord tone of the first chord: [{ midi, dir }] for every beat of the page.
  function sweepPath() {
    if (cur._sweep && cur._sweep.top === sweepTop() && cur._sweep.from === cur.start) return cur._sweep;
    const ch0 = chordOn(0), p = [];
    let m = LOW; while (!ch0.pcs.includes(m % 12) || (m < sweepTop() - 12 && !zigFits({ midi: m, dir: 1 }))) m++; // (the zigzag on a ii–V in one bar: the lowest note its line can start on)
    p.push(cur.start && cur.start.midi <= sweepTop() ? cur.start : { midi: m, dir: 1 }); // (a test or a drill: its start note)
    p.from = cur.start;
    for (let i = 1; i < BARS * 4; i++) { if (opt().zig) { const z = zigStep(i, p[i - 1], p[i - 2], chordOn(i), i > 1 ? chordOn(i - 2) : null); p.push({ midi: z.want, dir: z.dir }); continue; } if ((opt().half || opt().fill) && (i & 1)) { p.push(p[i - 1]); continue; } const [n, d] = sweepNext(p[i - 1].midi, p[i - 1].dir, chordOn(i)); p.push({ midi: n, dir: d }); }
    p.top = sweepTop();
    return (cur._sweep = p);
  }
  // Top to bottom, zigzag (opt.zig; 28 Dec 2026, the player's design): the same climb, two chord tones on and one
  // back. Beats 2 and 4 leap past a chord tone, the way the line is going; beats 1 and 3 are the chord tone between
  // the last two notes, of the chord on that beat (C G E B♭ | G C B♭ E on C7). The line turns where a whole leap no
  // longer fits under the top note or over F1. zigStep(i, prev, prev2, ch, was) gives beat i from the two notes
  // before it ({ midi, dir }; was: the chord prev2 was on): { oks, want, dir }. On a beat that fills in, every chord
  // tone between the two is right (a new chord may have two there; want is the one nearest the note before last),
  // and so is the note before last again when the chord has changed and has it too (the player's rule). With none
  // between, which only a slip brings about: that note again, or the chord tone nearest it.
  // A bar with two chords that have six notes between them (a ii–V or a V–I in one bar: two notes are in both): the
  // leap is two notes on in those six, not two of the chord's own (28 Dec 2026, the player's design: on Bm7 E7 the six
  // are B D E F♯ G♯ A, and two on and one back gives F♯ A G♯ B | A D B E | D F♯ E G♯, a chord tone of its own chord on
  // every beat, up and down alike, so long as the bar starts on the first chord's 3, 5 or 7). hexOf(i): the six pitch
  // classes of beat i's bar, or null. Where that leap would not be a tone of the beat's chord (after a slip, or
  // coming in from another bar) the leap is the chord's own, as before. The beats that fill in are as they were.
  const hexOf = (i) => { const a = chordOn(i & ~3), b = chordOn((i & ~3) + 2), u = a.key === b.key ? [] : a.pcs.concat(b.pcs.filter((x) => !a.pcs.includes(x))); return u.length === 6 ? u : null; };
  function zigStep(i, prev, prev2, ch, was) {
    const t = []; for (let m = LOW; m <= sweepTop(); m++) if (ch.pcs.includes(m % 12)) t.push(m);
    let d = prev.dir || 1;
    if (i & 1) {
      const U = hexOf(i);
      if (U) {
        const u = []; for (let m = LOW; m <= sweepTop(); m++) if (U.includes(m % 12)) u.push(m);
        const k = u.indexOf(prev.midi), turn = k >= 0 && u[k + 2 * d] === undefined, m = k < 0 ? undefined : u[k + (turn ? -2 : 2) * d];
        if (m !== undefined && t.includes(m)) return { oks: [m], want: m, dir: turn ? -d : d, leap: true, hex: true };
      }
      const go = (x) => (x > 0 ? t.filter((m) => m > prev.midi) : t.filter((m) => m < prev.midi).reverse())[1];
      let m = go(d);
      if (m === undefined) { d = -d; m = go(d); }
      if (m === undefined) [m, d] = sweepNext(prev.midi, d, ch); // (a range too small to leap in)
      return { oks: [m], want: m, dir: d, leap: true };
    }
    if (!prev2) return { oks: t, want: sweepNext(prev.midi, -d, ch)[0], dir: d };
    const lo = Math.min(prev.midi, prev2.midi), hi = Math.max(prev.midi, prev2.midi), far = (m) => Math.abs(m - prev2.midi), back = t.includes(prev2.midi);
    let oks = t.filter((m) => m > lo && m < hi);
    const none = !oks.length;
    if (none) oks = back ? [prev2.midi] : t.filter((m) => far(m) === Math.min(...t.map(far)));
    const want = oks.slice().sort((x, y) => far(x) - far(y) || (y - x) * d)[0];
    if (back && was && was.key !== ch.key && !oks.includes(prev2.midi)) oks = oks.concat(prev2.midi);
    return { oks, want, dir: d, none };
  }
  // Beat i of a run, from the last two notes played before it, right or wrong (the player's rule in Top to bottom:
  // after a slip the line goes on from the notes played): zigStep's answer, with why in words. With nothing played
  // yet it is the line's own note.
  function zigFor(i, bars) {
    const last = [];
    for (let j = i - 1; j >= 0 && last.length < 2; j--) { const n = bars[j >> 2].notes[j & 3]; if (n && !n.rest) last.push([n, j]); }
    if (!last.length) { const P = sweepPath()[i]; return { oks: [P.midi], want: P.midi, dir: P.dir, why: 'had to be ' + sweepName(i, P.midi) }; }
    const z = zigStep(i, last[0][0], last[1] ? last[1][0] : null, chordOn(i), last[1] ? chordOn(last[1][1]) : null), names = z.oks.map((m) => sweepName(i, m)).join(' or ');
    z.prev = last[0][0];
    z.why = 'had to be ' + names + (z.hex ? ', two notes ' + (z.dir > 0 ? 'up' : 'down') + ' from the note before in the six notes of the bar’s two chords' : z.leap ? ', two chord tones ' + (z.dir > 0 ? 'up' : 'down') + ' from the note before' : z.none ? ', as no chord tone lies between the last two notes' : ', between the last two notes');
    return z;
  }
  // Top to bottom, walking (opt.fill; 24 Dec 2026, the player's design): beats 1 and 3 are the line of two a bar, beat 2
  // is any note, beat 4 a half step from the next beat 1. fillAt(i): where the line can be after beat i (1 or 3), as
  // [midi, dir]: the note played, or after a slip that note or the one it should have been. fillNext(i): the chord tones
  // beat i may take from there. fillWant(i) judges any beat: { ok(m), why(), next }.
  function fillAt(i) {
    const n = run.bars[i >> 2].notes[i & 3];
    if (n && n.state === 'ok') return [[n.midi, n.dir]];
    const w = fillNext(i);
    return n ? w.concat([[n.midi, n.dir]]) : w;
  }
  function fillNext(i) {
    if (i <= 0) { const s = sweepPath()[0]; return [[s.midi, s.dir]]; }
    const out = [], ch = chordOn(i);
    fillAt(i - 2).forEach(([m, d]) => { const x = sweepNext(m, d, ch); if (!out.some((y) => y[0] === x[0])) out.push(x); });
    return out;
  }
  // Beat 4 into the next beat 1, the same in Walking as in Approach notes (the evening of 1 Jan 2027, the player's rule: one set
  // of rules for every exercise): a half step either side ('h'), a whole step above ('w') or the fifth above, which is
  // also the fourth below ('v'). Null: none of them.
  const fillLead = (m, x) => (Math.abs(m - x) === 1 ? 'h' : m - x === 2 ? 'w' : m - x === 7 || x - m === 5 ? 'v' : null);
  function fillWant(i) {
    if (cur.q) return askWant(i); // (the custom quiz, walking)
    const s = i & 3, b = i >> 2;
    if (s === 1) return { ok: () => true, next: [] };
    const next = fillNext(s === 3 ? i + 1 : i), names = next.map((x) => sweepName(s === 3 ? i + 1 : i, x[0])).join(' or ');
    if (s === 3) return { next, ok: (m) => next.some((x) => fillLead(m, x[0])), why: () => 'had to be a half step above or below ' + names + ', where the next bar starts, a whole step above it, or the fifth above it' };
    const fresh = s === 0 && b > 0 && [0, 2].some((x) => { const n = run.bars[b - 1].notes[x]; return !n || n.state === 'no'; }); // a new start after a slip
    return { next, ok: (m) => next.some((x) => x[0] === m) || (fresh && m <= sweepTop() && chordOn(i).pcs.includes(m % 12)), why: () => 'had to be ' + names + ', the next chord tone ' + (next[0][1] > 0 ? 'up' : 'down') };
  }
  // Approach notes (opt.aim; 25 Dec 2026, the player's design): beat 1 is the chord tone the app picked for the bar
  // (cur.aim[bar], 0 to 3), beat 2 any note between beats 1 and 3 (27 Dec 2026, it was a rest: see aimMid), beat 3 the nearest note of the chord it is on above or below the next bar's
  // beat 1, or that very note when both chords have it, beat 4 a half step above or below it. Any octave from F1 to the top note, but the three belong together:
  // aimWant(i) narrows beat 4 to the octave beat 3 was in, and beat 1 to the note beat 4 was a half step from.
  // Its training wheels (25 Dec 2026, the player's design), kept in prefs.ap: no3, beats 2 and 3 are
  // rests; ks, the chord tones beat 1 is picked from (0 to 3 for 1 3 5 7; only the 1 to begin with);
  // same, the numbers of a run that was not passed come again (cur.aimRep: this deal has been played before). A run
  // counts only with all of it on, on new numbers (aimFull): anything less is practice, at any tempo.
  const AP_K = ['1', '3', '5', '7'];
  // Beat 1 is dealt as often as the masters play each chord tone there (1 Jan 2027, the player's ask; it was a switch,
  // Records, for an hour, and before that the four came equally often): beat 1 dealt as often as the masters play each chord
  // tone there. Of the beat 1s that are chord tones in 5,809 bars of two books of transcriptions (this project's own
  // count, in the reference): the 1 73%, the 3 9%, the 5 16%, the 7 2%. A run with all four numbers on counts.
  const AP_REC = [71, 10, 17, 2]; // (with Red Mitchell's Four! added the same day: 7,164 bars)
  const apP = () => { const p = prefs.ap = prefs.ap || {}; if (!Array.isArray(p.ks) || !p.ks.length) p.ks = [0]; p.no3 = false; return p; }; // (no3: beat 3 could be turned off, and beats 2 and 3 were then rests, until 1 Jan 2027, when the player took the switch out; the code for it is still there)
  // One exercise for each beat (2 Jan 2027, the player's ask, in place of 1 and 3, Walking and Approach notes), on the same
  // deals and judging. opt.m says which: 'lm' Landmarks (beat 1 alone), 'br' Bridge (beat 2, with beats 1 and 3 written),
  // 'wi' Ways in (beats 4 and 1, the way in named), 'ru' Run-up (beats 3, 4 and 1 from one side), 'en' Enclosing (the same
  // from both sides). Without opt.m it is Approach notes. cur.aim has one entry a bar: for 'lm' { first: the first note (bar 1 only), n: how many bars a climb or descent starting here lasts, t: the way the line sets off
  // from this bar, 1 up or -1 down }; for 'br' { one, three: the two pitches written }; for the others { k: the number
  // on beat 1, w: the way into the next bar }. w is 'u' (moving up into it, so from below), 'd' (moving down), 'w' (the whole step
  // above) or 'v' (the fifth); in Run-up and Enclosing it is the way beat 3 moves, 'u' or 'd'.
  const AIM_ON = { lm: [0], br: [0, 1, 2], wi: [0, 3], ru: [0, 2, 3], en: [0, 2, 3] };
  const aimM = () => opt().m || '', aimNums = () => !!opt().aim && !['lm', 'br'].includes(aimM()); // (aimNums: beat 1 is a number dealt, so the switches for it apply)
  const aimOn = (s) => (aimM() ? AIM_ON[aimM()].includes(s) : s === 0 || s === 3 || !apP().no3); // is beat s + 1 asked for?
  const aimLast = () => [3, 2, 1, 0].find(aimOn); // the bar's last beat that is asked for
  const aimSame = () => aimNums() && !!apP().same;
  const UP = '\u25b2', DOWN = '\u25bc', aimWay = (b) => cur.aim[b % BARS].w;
  // How far over the note it leads to beat 4 may be, in half steps (the same rules in every exercise).
  const aimLead = (b) => { const w = aimWay(b); return aimM() === 'wi' ? { u: [-1], d: [1], w: [2], v: [7, -5] }[w] : (aimM() === 'ru') === (w === 'u') ? [-1] : [1, 2]; };
  // Run-up and Enclosing: does beat 3 on m, in bar b, go with landing on p? It comes from the side asked for, a fifth away at
  // most, and is a chord tone, or a whole step away (a run in: beat 4 is then the half step between), or when enclosing a half or whole step away.
  function aimThird(b, m, p) {
    const d = (m - p) * (aimWay(b) === 'd' ? 1 : -1), ct = chordOn(b * 4 + 2).pcs.includes(m % 12);
    if (aimLead(b)[0] < 0 ? p - 1 < LOW : p + 1 > sweepTop()) return false; // (no room for beat 4 at that end of the range: another octave, then)
    return d <= 7 && (aimM() === 'ru' ? d >= 2 && (ct || d === 2) : d >= 1 && (ct || d <= 2));
  }
  // Landmarks: the first note is written in, a chord tone picked at random, and the line then goes one way for 2 to 5 bars and
  // turns, always between F1 and G3 (2 Jan 2027, the player's ask; for a day it went on until the range ran out, and the
  // triangle could point where there was no note left). The way into the bar after next is settled before the next note is
  // played, from every note that could be right there, so a triangle on the page never changes and always has a note to go to.
  const LM_FAR = 7, LM_TOP = 55, LM_MOST = 5; // (a fifth: 63% of the masters' moves from one beat 1 to the next are a fourth or less, 81% a fifth or less: this project's own count of 7,214 bars)
  let lmLast = null, lmUsed = null; // the first note and the id of the deal last played with its notes hidden
  const lmTones = (b) => { const l = []; for (let m = LOW; m <= LM_TOP; m++) if (chordAt(b % BARS).pcs.includes(m % 12)) l.push(m); return l; };
  const lmGo = (b, from, d) => lmTones(b).filter((q) => from.some((m) => (q - m) * d > 0 && Math.abs(q - m) <= LM_FAR)); // beat 1 of bar b, going the way d from any of these notes
  const lmRoom = (b, l, d) => l.every((m) => lmGo(b, [m], d).length), lmTwo = (b, l, d) => lmRoom(b, l, d) && lmRoom(b + 1, lmGo(b, l, d), d); // is there a note that way from all of them? And two bars running?
  function lmNext(b, l, t, n, len) { // the way into bar b from any of the notes l, after n bars going the way t (len: how many were dealt)
    const on = lmRoom(b, l, t), back = lmRoom(b, l, -t);
    if (on && n < LM_MOST && (n < len || !lmTwo(b, l, -t))) return t; // (it turns only where it can go back two bars at least)
    return back ? -t : on ? t : l[0] > (LOW + LM_TOP) / 2 ? -1 : 1;
  }
  const lmPlayed = (x) => { const n = run && run.bars[x].notes[0]; return n ? n.midi : undefined; };
  function lmAt(b, note) { // bar b: { l: the notes that are right, t: the way into it, free: any chord tone will do }. note(x): what was played in bar x
    const A = cur.aim, first = A[0].first;
    let t = A[0].t, n = 1, len = A[0].n, l = first ? [first] : lmTones(0);
    if (!b) return { l, t };
    for (let x = 1; ; x++) {
      const m = note(x - 1), from = m === undefined ? l : [m]; // (nothing played there: any of the notes that were right)
      l = lmGo(x, from, t);
      if (!l.length) { t = -t; n = 1; l = lmGo(x, from, t); } // (only after a slip near an end of the range)
      if (!l.length) l = lmTones(x);
      if (x === b) return m === undefined ? { l: lmTones(x), t, free: true } : { l, t };
      const way = lmNext(x + 1, l, t, n, len);
      if (way === t) n++; else { t = way; n = 1; len = A[x + 1].n; }
    }
  }
  // The arrow on a beat 1: this note is above or below the one before it. It is on the bar being played and
  // the next one, until the note is played (then only its number is shown, the player's ask, 2 Jan 2027).
  function lmArrow(b) {
    const s = slots[b * 4]; if (b < 1 || !s) return;
    const blank = ![...s.children].some((e) => !e.matches('.ghost')), here = run ? Math.max(0, nowSlot) >> 2 : 0;
    s.querySelectorAll('.dir, .tn').forEach((e) => e.remove());
    if (written() || !blank || (b !== here && b !== here + 1)) return;
    const had = (run && run.fix && run.fix.had) || {}, a = lmAt(b, (x) => { const m = lmPlayed(x); return m === undefined && had[x * 4] ? had[x * 4].midi : m; }).t > 0 ? UP : DOWN; // (in Fix mistakes, a note written in counts as played)
    s.append(el('span', 'ghost tn dir', a));
  }
  function fiveWant(i) { // aimWant for these five
    const s = i & 3, b = i >> 2, M = aimM(), at = (x, j) => { const n = x >= 0 ? run.bars[x].notes[j] : null; return n && n.state === 'ok' ? n : null; };
    if (M === 'lm') {
      const p = b ? run.bars[b - 1].notes[0] : null, w = lmAt(b, lmPlayed);
      const ch = chordAt(b), from = p && sweepName(i - 4, p.midi);
      if (!b && cur.aim[0].first) return { next: w.l, ok: (m) => w.l.includes(m), why: () => 'had to be the ' + sweepName(i, w.l[0]) + ' written there' };
      return { next: w.l, ok: (m) => w.l.includes(m), why: (m) => { // (what was wrong with this note: not in the chord, the wrong way, or too far)
        const k = ch.pcs.indexOf(m % 12), nm = k >= 0 ? sweepName(i, m) + ' is the ' + ch.degs[k] + ' of ' + ch.name + ', but ' : '';
        if (k < 0) return 'had to be a chord tone of ' + ch.name + ' (' + ch.names.join(', ') + ')' + (w.free ? '' : ', a fifth or less ' + (w.t > 0 ? 'above' : 'below') + ' the ' + from + ' before it');
        if (m > LM_TOP || w.free) return 'is above G3: stay between F1 and G3';
        if ((m - p.midi) * w.t < 0) return 'is going the wrong way: ' + nm + (w.t > 0 ? 'the arrow up means above' : 'the arrow down means below') + ' the ' + from + ' before it';
        return m === p.midi ? 'is the same note again: play a different one' : 'is too far: ' + nm + 'it has to be a fifth or less from the ' + from + ' before it';
      } };
    }
    if (M === 'br') {
      if (s === 1) return { next: [], ok: () => true, key: (m) => m !== cur.aim[b].one && m !== cur.aim[b].three, why: () => '' }; // (judged when beat 3 lands: aimMid)
      const m0 = s ? cur.aim[b].three : cur.aim[b].one;
      return { next: [m0], ok: (m) => m === m0, why: () => 'had to be the ' + sweepName(i, m0) + ' written there' };
    }
    const to = s ? b + 1 : b, all = [], three = M !== 'wi', some = (l, x) => (l.length ? l : x);
    for (let m = LOW; m <= sweepTop(); m++) if (m % 12 === chordAt(to).pcs[aimK(to)]) all.push(m);
    const side = aimWay(s ? b : (b - 1 + BARS) % BARS) === 'd' ? 'above' : 'below';
    if (s === 2) return { next: all, ok: (m) => all.some((p) => aimThird(b, m, p)), why: () => 'had to be ' + side + ' ' + aimTone(to) + ', a fifth away at most: a chord tone of ' + chordOn(i).name + ' (' + chordOn(i).names.join(', ') + ')' + (M === 'ru' ? ' with room for beat 4 between, or a whole step away' : ', or a half or whole step away') };
    const fits4 = (x, m, p, n) => aimLead(x).includes(m - p) && (M !== 'ru' || !n || Math.abs(m - p) < Math.abs(n.midi - p)); // (Run-up: beat 4 lies between beat 3 and the landing)
    if (s === 3) {
      const n = three ? at(b, 2) : null, next = n ? some(all.filter((p) => aimThird(b, n.midi, p)), all) : all, w = aimWay(b);
      const say = M === 'wi' ? { u: 'a half step below ', d: 'a half step above ', w: 'a whole step above ', v: 'the fifth above (or the fourth below) ' }[w] + aimTone(to)
        : aimLead(b).length === 1 ? 'a half step below ' + aimTone(to) : n && M === 'ru' && next.every((p) => n.midi - p === 2) ? 'the half step between the ' + sweepName(i - 1, n.midi) + ' on beat 3 and ' + aimTone(to) : 'a half step or a whole step above ' + aimTone(to);
      return { next, ok: (m) => next.some((p) => fits4(b, m, p, n)), why: () => 'had to be ' + say };
    }
    const n = at(b - 1, 3), n3 = three && b ? at(b - 1, 2) : null, next = n ? some(all.filter((p) => aimLead(b - 1).includes(n.midi - p) && (!n3 || aimThird(b - 1, n3.midi, p))), all) : all;
    return { next, ok: (m) => next.includes(m), why: () => 'had to be ' + aimTone(b) + (n ? ', where the ' + sweepName(i - 1, n.midi) + ' you led in with was going' : '') };
  }
  const evenly = (l) => mixed(Array.from({ length: BARS }, (_, x) => l[x % l.length]));
  function fiveDeal(ks) { // one deal for them (ks: the numbers for beat 1, where there are any)
    const M = aimM();
    if (M === 'lm') { // the first note, never the one the last run began on, in any octave; the way it sets off, with room for two bars; and how long each climb or descent is
      const l = lmTones(0).filter((m) => lmLast === null || m % 12 !== lmLast % 12), first = l[Math.floor(Math.random() * l.length)], ways = [1, -1].filter((d) => lmTwo(1, [first], d));
      const t = ways.length ? ways[Math.floor(Math.random() * ways.length)] : first > (LOW + LM_TOP) / 2 ? -1 : 1, id = Math.random();
      return Array.from({ length: BARS }, (_, b) => ({ t, n: 2 + Math.floor(Math.random() * (LM_MOST - 1)), ...(b ? {} : { first, id }) })); // (the id tells one deal from another)
    }
    if (M !== 'br') { const w = evenly(M === 'wi' ? ['u', 'd', 'w', 'v'] : ['u', 'd']); return ks.map((k, b) => ({ k, w: w[b] })); }
    // Bridge: beat 1 a chord tone as often as the masters play each there, a fifth or less from the last; beat 3 another chord tone, a third to a sixth away, four times in five on the side the next beat 1 is (81% of their bars).
    const tones = (ch) => { const l = []; for (let m = LOW; m <= sweepTop(); m++) if (ch.pcs.includes(m % 12)) l.push(m); return l; };
    const byRec = (ch, l) => { const W = l.map((m) => AP_REC[ch.pcs.indexOf(m % 12)] || 2); let x = Math.random() * W.reduce((a, v) => a + v, 0); return l.find((m, j) => (x -= W[j]) < 0) || l[0]; };
    const ones = []; for (let b = 0; b <= BARS; b++) { const ch = chordAt(b), l = tones(ch), near = b ? l.filter((m) => m !== ones[b - 1] && Math.abs(m - ones[b - 1]) <= LM_FAR) : l; ones.push(byRec(ch, near.length ? near : l)); }
    return Array.from({ length: BARS }, (_, b) => {
      const one = ones[b], l = tones(chordOn(b * 4 + 2)).filter((m) => m % 12 !== one % 12), gap = (m) => Math.abs(m - one), good = l.filter((m) => gap(m) >= 3 && gap(m) <= 9), way = good.filter((m) => (m - one) * (ones[b + 1] - one) > 0);
      const from = way.length && Math.random() < 0.8 ? way : good.length ? good : l;
      return { one, three: from[Math.floor(Math.random() * from.length)] };
    });
  }
  function fiveLine() { // a line to read for them (see writeLine)
    const M = aimM(), l = Array(BARS * 4).fill(null), pick = (x) => x[Math.floor(Math.random() * x.length)], top = sweepTop(), span = (a, z) => Array.from({ length: Math.max(0, z - a + 1) }, (_, n) => a + n);
    if (M === 'lm') { for (let b = 0; b < BARS; b++) l[b * 4] = pick(lmAt(b, (x) => l[x * 4]).l); return l; }
    if (M === 'br') {
      for (let b = 0; b < BARS; b++) {
        const { one, three } = cur.aim[b], ch = chordOn(b * 4 + 1), other = (x) => x.filter((m) => m !== one && m !== three), btw = other(span(Math.min(one, three) + 1, Math.max(one, three) - 1)), past = other(span(Math.max(LOW, three - 5), Math.min(top, three + 5)).filter((m) => ch.pcs.includes(m % 12) && !btw.includes(m))), sc = btw.filter((m) => ch.inside[m % 12]);
        l[b * 4] = one; l[b * 4 + 2] = three; l[b * 4 + 1] = pick(past.length && (Math.random() < 0.3 || !btw.length) ? past : sc.length ? sc : btw.length ? btw : other([three + 2, three - 2, one + 2, one - 2].filter((m) => m >= LOW && m <= top)));
      }
      return l;
    }
    const ones = (b) => span(LOW, top).filter((m) => m % 12 === chordAt(b).pcs[aimK(b)]), inr = (m) => m >= LOW && m <= top;
    let p = pick(ones(0));
    for (let b = 0; b < BARS; b++) {
      const ways = ones(b + 1).flatMap((q) => aimLead(b).map((d) => q + d).filter(inr).flatMap((h) => (M === 'wi' ? [[q, null, h]] : span(Math.max(LOW, q - 7), Math.min(top, q + 7)).filter((m) => aimThird(b, m, q) && (M !== 'ru' || Math.abs(h - q) < Math.abs(m - q))).map((m) => [q, m, h]))));
      const far = Math.min(...ways.map(([q]) => Math.abs(q - p))), near = ways.filter(([q]) => Math.abs(q - p) <= Math.max(7, far)), [q, m, h] = pick(near);
      l[b * 4] = p; l[b * 4 + 2] = m; l[b * 4 + 3] = h; p = q;
    }
    return l;
  }
  const aimWheels = () => aimNums() && (apP().ks.length < 4 || triOn()), aimFull = () => !aimWheels() && !cur.aimRep;
  function dealAim() { return aimM() ? fiveDeal(aimNums() ? dealNums() : null) : dealNums(); }
  function dealNums() { // the numbers chosen, equally often; never the same note two bars running (with only two chosen, never three: or they would just take turns). The last bar leads back to the first
    const all = apP().ks, tri = all.filter((k) => k < 3), ks = !triOn() ? all : tri.length ? tri : [0], pc = (b, k) => chordAt(b).pcs[k], most = ks.length > 2 ? 1 : 2; // (Triads: no 7)
    const fits = (o) => o.every((k, b) => { let n = 1; while (n <= most && pc((b + n) % BARS, o[(b + n) % BARS]) === pc(b, k)) n++; return n <= most; });
    let out = [];
    for (let x = 0; x < 500; x++) {
      const byRec = () => { let x = Math.random() * ks.reduce((a, k) => a + AP_REC[k], 0); return ks.find((k) => (x -= AP_REC[k]) < 0) || ks[0]; };
      const bag = Array.from({ length: BARS }, byRec); out = [];
      for (let b = 0; b < BARS; b++) {
        const can = most === 1 ? bag.filter((k) => !b || pc(b, k) !== pc(b - 1, out[b - 1])) : bag.filter((k) => b < 2 || pc(b, k) !== pc(b - 1, out[b - 1]) || pc(b, k) !== pc(b - 2, out[b - 2]));
        const from = can.length ? can : bag, k = from[Math.floor(Math.random() * from.length)]; out.push(k); bag.splice(bag.indexOf(k), 1);
      }
      return out; // (the 1 may well come on three bars running; the same note two bars running is still avoided where another is in the bag)
    }
    return out;
  }
  const aimK = (b) => Math.min(aimM() ? cur.aim[b % BARS].k : cur.aim[b % BARS], chordAt(b).pcs.length - 1), // (a 7 dealt before Triads was turned on: the 5)
     aimTone = (b) => 'the ' + chordAt(b).degs[aimK(b)] + ' of ' + chordAt(b).name + ', ' + chordAt(b).names[aimK(b)];
  // What beat 3 may be: any note of its chord, in any octave (1 Jan 2027, the player's ask: the nearest one above or
  // below the note led to was too hard to find in time, and the masters play any chord tone there: 66% of 5,809 bars
  // in two books of transcriptions, this project's own count, against 35% for the nearest one). The note led to
  // itself, when the chord has it, is in the list too: it earns half (see placeAim).
  function aimSides(p, ch) { const out = []; for (let m = LOW; m <= HIGH; m++) if (ch.pcs.includes(m % 12)) out.push(m); return out; }
  function aimWant(i) {
    const s = i & 3, b = i >> 2, to = s ? b + 1 : b, all = [], narrow = (f) => { const l = all.filter(f); return l.length ? l : all; };
    const sides = aimSides;
    if (!aimOn(s)) return { ok: () => false, next: [], why: () => 'is a rest' };
    if (aimM()) return fiveWant(i);
    for (let m = LOW; m <= sweepTop(); m++) if (m % 12 === chordAt(to).pcs[aimK(to)]) all.push(m);
    if (s === 1) return { next: [], ok: () => true, key: (m) => m !== (run.bars[b].notes[0] || {}).midi, why: () => '' }; // (beat 3 decides: see aimMid)
    // Beat 3: any chord tone, or a note outside the chord a whole step from the note led to (the run in: beat 4 then has
    // to be the half step between them). Beat 4: a half step from the note led to, or a whole step above it. Both
    // widenings are 1 Jan 2027, the player's choice, from the count of the masters' bars: whole step then half step from
    // one side is their commonest pair (12% of bars), and a whole step above is 16% of their beat 4s. Each is marked W.
    const stepIn = (m) => all.some((p) => Math.abs(m - p) === 2);
    if (s === 2) return { next: all, ok: (m) => chordOn(i).pcs.includes(m % 12) || stepIn(m), key: (m) => m <= sweepTop() && (chordOn(i).pcs.includes(m % 12) || stepIn(m)), why: () => 'had to be a chord tone of ' + chordOn(i).name + ' (' + chordOn(i).names.join(', ') + '), or a whole step from ' + aimTone(to) + ' to run in' };
    const n = s === 3 ? run.bars[b].notes[2] : b ? run.bars[b - 1].notes[3] : null, led = !!n && n.state === 'ok';
    const thru = s === 3 && led && !chordOn(i - 1).pcs.includes(n.midi % 12); // (beat 3 was a passing note)
    const next = !led ? all : s === 3 ? (thru ? narrow((p) => Math.abs(p - n.midi) === 2) : all) : narrow((p) => Math.abs(p - n.midi) === 1 || n.midi - p === 2 || n.midi - p === 7 || p - n.midi === 5); // (after the fifth on beat 4, beat 1 is a fifth below it or a fourth above)
    if (thru) return { next, ok: (m) => next.some((p) => m * 2 === p + n.midi), why: () => 'had to be the half step between the ' + sweepName(i - 1, n.midi) + ' you played on beat 3, which is not in the chord, and ' + aimTone(to) };
    if (s === 3) return { next, ok: (m) => next.some((p) => Math.abs(m - p) === 1 || m - p === 2 || m - p === 7), why: () => 'had to be a half step above or below ' + aimTone(to) + ', a whole step above it, or the fifth above it' }; // (the fifth: the evening of 1 Jan 2027, the player's choice: a fourth or fifth is 15% of the masters' beat 4s, the most common way in that the exercise left out. Marked V.)
    return { next, ok: (m) => next.includes(m), why: () => 'had to be ' + aimTone(to) + (led ? ', where the ' + sweepName(i - 1, n.midi) + ' you led in with was going' : '') };
  }
  // Beat 2 is a chord tone, or lies between beats 1 and 3 (the chord tone since 1 Jan 2027, the player's choice, from this
  // project's count of the masters' bars: between in 65%, a chord tone from outside in most of the rest), so it waits for beat 3 and is judged then (drawn plain until it is), and
  // again if beat 3 is taken back. Beats 1 and 3 on the same note or a half step apart leave nothing between: any note
  // will do. So it will when either of them was missed or wrong: that beat has cost its note already.
  const aimFits = (a, m, c) => Math.abs(a - c) < 2 || (m > Math.min(a, c) && m < Math.max(a, c));
  const aimOcts = (m) => [m, m - 12, m + 12, m - 24, m + 24].filter((x) => x >= LOW && x <= HIGH); // (a tap has no octave of its own: beat 2 takes the one that fits)
  function aimMid(b) {
    if (written() || (opt().fill ? !!cur.q : !aimOn(1))) return; // (Walking has the same beat 2 since 1 Jan 2027, the player's ask: before, any note was taken there)
    const [one, n, three] = run.bars[b].notes, i = b * 4 + 1, ch = chordOn(i), ends = [one, three];
    if (!n) return;
    const known = ends.every((x) => x && x.state === 'ok'), fits = (m) => !known || ((aimFits(one.midi, m, three.midi) || ch.pcs.includes(m % 12)) && (aimM() !== 'br' || (m !== one.midi && m !== three.midi))); // (or a chord tone, wherever it lies: see above)
    if (n.raw === undefined) n.raw = n.midi;
    let m = n.raw; n.near = false;
    if (n.kb && !fits(m)) m = aimOcts(m).find(fits) || m;
    if (!fits(m) && n.exact !== undefined && Math.abs(n.exact - m) >= 1 - NEAR) { const alt = m + (n.exact > m ? 1 : -1); if (fits(alt)) { m = alt; n.near = true; } } // (out of tune, but nearly there: see take)
    n.midi = m; n.pc = m % 12; n.k = ch.pcs.indexOf(n.pc); n.state = !known ? 'free' : fits(m) ? 'ok' : 'no';
    if (n.exact !== undefined) n.cents = Math.round((n.exact - m) * 100);
    n.why = n.state === 'no' ? 'had to be between ' + sweepName(b * 4, one.midi) + ' and ' + sweepName(b * 4 + 2, three.midi) + ', the notes you played on beats 1 and 3, or a chord tone of ' + ch.name + (aimM() === 'br' ? ', and not either of those two' : '') : '';
    if (opt().fill) { const name = ch.scale[n.pc]; show(i, n.state, name, Math.floor(m / 12) - 1 + (name[0] === 'C' && n.pc === 11 ? 1 : 0)); slots[i].append(el('span', 'deg', n.k >= 0 ? ch.degs[n.k] : CL_DEG[(n.pc - ch.root + 12) % 12])); }
    else aimShow(i, n.state);
    if (n.near) slots[i].classList.add('near');
  }
  // Written (27 Dec 2026, the player's design): every beat of a Top to bottom exercise or Approach notes filled in with
  // a note that fits it, to read and play. cur.wOn: the switch. cur.w = { key, l }: the line, a pitch for each beat or
  // null for a rest, made for one deal (its start note, or its numbers) and kept until that changes. The line is judged
  // as it stands, pitch and octave: after a slip it goes on as written. A run of it is practice and passes nothing, and
  // so is one with the notes hidden again on a deal that has been seen written (cur.wSeen). cur.wNew: a new line is dealt
  // but not shown yet.
  const canWrite = () => !!(cur && cur.tex && exercise().sweep && !opt().any); // (Any chord tones has no line to write or to put right)
  const dealKey = () => JSON.stringify([cur.start || 0, cur.aim || 0].concat(cur.quiz ? cur.prog.map((c) => c.key) : []));
  const seenLine = () => canWrite() && !cur.next && cur.wSeen === dealKey();
  function written() {
    if (!cur || !cur.wOn || !canWrite()) return null;
    const key = dealKey() + sweepTop() + (triOn() ? 'tri' : '');
    if (!cur.w || cur.w.key !== key) cur.w = { key, l: writeLine() };
    return opt().aim ? cur.w.l.map((m, i) => (aimOn(i & 3) ? m : null)) : cur.w.l; // (beat 3 off: the same line without it)
  }
  function newLine() { // another start note, or other numbers, and so another line
    if (cur.quiz) { cur.next = quizDeal(); return; } // (and the chords in another order)
    const was = dealKey();
    if (opt().aim) { cur.aim = dealAim(); cur.aimRep = false; cur.aimMiss = null; }
    else for (let n = 0; n < 50 && dealKey() === was; n++) cur.start = zigStart();
    cur.w = null;
  }
  function writeLine() {
    const l = Array(BARS * 4).fill(null), top = sweepTop(), pick = (x) => x[Math.floor(Math.random() * x.length)], span = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, n) => a + n);
    const mid = (a, c, ch) => { // beat 2: one of the chord's scale between beats 1 and 3, or beside beat 3 when they are neighbours
      const btw = span(Math.min(a, c) + 1, Math.max(a, c) - 1), by = span(Math.max(LOW, c - 3), Math.min(top, c + 3)).filter((m) => m !== a && m !== c), scale = (x) => x.filter((m) => ch.inside[m % 12]);
      return pick([scale(btw), btw, scale(by), by].find((x) => x.length));
    };
    if (aimM()) return fiveLine();
    if (opt().aim) {
      const ones = (b) => span(LOW, top).filter((m) => m % 12 === chordAt(b).pcs[aimK(b)]);
      let p = pick(ones(0));
      for (let b = 0; b < BARS; b++) { // every way into the next beat 1: beat 3 a chord tone near it (never that note: it earns half), beat 4 a half step from it on either side. Within a sixth of this beat 1 when there is one, and a new note on beat 3
        // Three kinds of way in, about as often as on the records: a chord tone then a half step (most), a whole step
        // then the half step from one side with the first note outside the chord, and a chord tone then a whole step
        // above. The half step comes from below when the line is going up and from above when it is going down three
        // times in four. Beat 3 stays within a fifth of the note it leads to.
        const q1 = ones(b + 1), ch3 = chordOn(b * 4 + 2), inr = (x) => x >= LOW && x <= top, cts = (q) => aimSides(q, ch3).filter((m) => m % 12 !== q % 12 && Math.abs(m - q) <= 7 && m <= top);
        const fam = [q1.flatMap((q) => cts(q).flatMap((m) => [q - 1, q + 1].filter((h) => h !== m && inr(h)).map((h) => [q, m, h]))),
          q1.flatMap((q) => [2, -2].filter((d) => inr(q + d) && !ch3.pcs.includes((q + d) % 12)).map((d) => [q, q + d, q + d / 2])),
          q1.flatMap((q) => (inr(q + 2) ? cts(q).filter((m) => m !== q + 2).map((m) => [q, m, q + 2]) : []))];
        const close = (x) => x.filter(([q, m]) => Math.abs(q - p) <= 9 && m !== p), roll = Math.random();
        let ways = roll < 0.15 && close(fam[2]).length ? fam[2] : roll < 0.3 && close(fam[1]).length ? fam[1] : fam[0];
        const side = close(ways).filter(([q, , h]) => (q > p ? h < q : q < p ? h > q : true)); if (side.length && Math.random() < 0.75) ways = side;
        const near = close(ways), far = Math.min(...ways.map(([q]) => Math.abs(q - p))), [q, m, h] = pick(near.length ? near : ways.filter(([q]) => Math.abs(q - p) === far)); // (none that near, at an end of the range: the nearest there is)
        l[b * 4] = p; l[b * 4 + 1] = mid(p, m, chordOn(b * 4)); l[b * 4 + 2] = m; l[b * 4 + 3] = h; p = q;
      }
      return l;
    }
    const P = sweepPath();
    for (let i = 0; i < BARS * 4; i++) if (!((opt().half || opt().fill) && (i & 1))) l[i] = P[i].midi;
    if (opt().fill) for (let b = 0; b < BARS; b++) {
      const a = l[b * 4], c = P[b * 4 + 2], ch = chordOn(b * 4), next = b + 1 < BARS ? l[b * 4 + 4] : sweepNext(c.midi, c.dir, chordOn(BARS * 4))[0];
      l[b * 4 + 1] = mid(a, c.midi, ch);
      const h = [next - 1, next + 1].filter((m) => m >= LOW && m <= top), free = h.filter((m) => m !== c.midi);
      l[b * 4 + 3] = pick(free.length ? free : h);
    }
    return l;
  }
  // Up the chord, down the scale (24 Dec 2026, the player's design): three bars, round and round. Bar 1 climbs by
  // chord tones from a start the player picks (the run's first is picked by the app: clPick); bar 2 beat 1 is any chord tone, near or a jump away, the player's choice (clTops); then down: chord tones on beats 1 and
  // 3, on 2 any note between them, the scale's or a chromatic one (on a △7 the 6 is the chord tone and the 7 the note
  // between, as Barry Harris has it), and on 4 a half step into the next beat 1: in bar 2 the nearest chord tone below
  // beat 3 of the chord that comes, in bar 3 the next start. Starts from CL_LO to CL_HI keep every way through the
  // three bars between F1 and G3 on these tunes
  // (check again when a tune is added). The range is this exercise's own: Settings' top note does not change it.
  const CL_LO = 34, CL_HI = 41, CL_TOP = 55, CL_RANGE = 'B♭1 and F2';
  const CL_DOWN = { maj7: [[0, 4, 7, 9], [0, 2, 4, 5, 7, 8, 9, 11]], 7: [[0, 4, 7, 10], [0, 2, 4, 5, 7, 9, 10, 11]], m7: [[0, 3, 7, 10], [0, 2, 3, 5, 7, 9, 10, 11]], m7b5: [[0, 3, 6, 10], [0, 1, 3, 5, 6, 8, 10, 11]], dim7: [[0, 3, 6, 9], [0, 2, 3, 5, 6, 8, 9, 11]], sus7: [[0, 5, 7, 10], [0, 2, 4, 5, 7, 9, 10, 11]], aug7: [[0, 4, 8, 10], [0, 2, 4, 5, 6, 8, 10, 11]], mmaj7: [[0, 3, 7, 9], [0, 2, 3, 5, 7, 8, 9, 11]] };
  const CL_DEG = ['1', '♭2', '2', '♭3', '3', '4', '♭5', '5', '♭6', '6', '♭7', '7'];
  const clPart = (i) => { const u = (i >> 2) % 3, s = i & 3; return u === 0 ? (s ? 'up' : 'start') : u === 1 && !s ? 'top' : u === 2 && s === 3 ? 'lead' : s === 3 ? 'pass' : s & 1 ? 'step' : 'tone'; };
  const clStart = (ch, m) => m >= CL_LO && m <= CL_HI && ch.pcs.includes(m % 12);
  // The run's first note: a chord tone of the first chord, picked by the app at random, not the last run's again.
  function clPick(ch, not) {
    const t = []; for (let m = CL_LO; m <= CL_HI; m++) if (clStart(ch, m) && m !== not) t.push(m);
    return { midi: t[Math.floor(Math.random() * t.length)], dir: 1 };
  }
  // What beat i wants after the notes played so far: { ok(midi), want (the one pitch, or null when there is a choice), why(midi) }.
  function clWant(i) {
    const part = clPart(i), ch = chordOn(i), b = i >> 2, s = i & 3, at = (j) => (j < 0 ? null : run.bars[j >> 2].notes[j & 3]);
    const nm = (m) => noteName(m), range = CL_RANGE;
    if (part === 'lead') {
      const next = chordAt((b + 1) % BARS);
      return { want: null, ok: (m) => clStart(next, m - 1) || clStart(next, m + 1), why: () => 'has to be a half step above or below a chord tone of ' + next.name + ' between ' + range };
    }
    if (i === 0 && cur.start) return { want: cur.start.midi, ok: (m) => m === cur.start.midi, why: () => 'has to be the ' + nm(cur.start.midi) + ' written there' };
    if (part === 'start') {
      const lead = at(i - 1), from = lead && lead.state !== 'no' ? lead.midi : null;
      return { want: null, ok: (m) => clStart(ch, m) && (from === null || Math.abs(m - from) === 1),
        why: (m) => (m < CL_LO || m > CL_HI ? 'has to be between ' + range + ', to leave room for the climb and the way down' : !ch.pcs.includes(m % 12) ? 'has to be a chord tone of ' + ch.name : 'has to be a half step from the ' + nm(from) + ' before it') };
    }
    if (part === 'pass') { // a half step from the chord tone that beat 1 of the next bar has to be
      const T = clNext(i + 1), next = chordOn(i + 1);
      return { want: null, ok: (m) => (T.length ? T.some((x) => Math.abs(m - x) === 1) : clFits(i + 1, m - 1) || clFits(i + 1, m + 1)), why: () => (T.length ? 'had to be a half step above or below ' + T.map((x) => sweepName(i + 1, x)).join(' or ') + ', where the next bar starts' : 'has to be a half step from a chord tone of ' + next.name) };
    }
    if (part === 'top') { // the player's choice: any chord tone, near or far, with room under it for the way down
      const t = clTops(i);
      return { want: null, ok: (m) => t.includes(m), why: () => 'has to be a chord tone of ' + ch.name + ' between ' + sweepName(i, t[0]) + ' and ' + nm(CL_TOP) + ', to leave room for the way down' };
    }
    const climbs = part === 'up', wants = clNext(i), any = { want: null, ok: (m) => clFits(i, m), why: () => 'has to be a chord tone of ' + ch.name };
    if (!wants.length || (s === 0 && run.bars[b - 1].notes.some((n) => !n || n.state === 'no'))) return any; // a new start after a slip (or out of room after one: turn anywhere)
    const two = part === 'step' || (part === 'tone' && s === 0); // (beats that can have two right notes)
    return { want: wants.length > 1 && two ? null : wants[0], ok: (m) => wants.includes(m), why: () => 'had to be ' + (two ? wants.map((x) => sweepName(i, x)).join(' or ') : sweepName(i, wants[0])) + (part === 'step' ? ', on the way down to the next chord tone' : ', the next chord tone ' + (climbs ? 'up' : 'down')) };
  }
  // Is a pitch of the kind beat i takes: a chord tone, or on beat 2 of the way down a note of the scale?
  function clFits(i, m) {
    const part = clPart(i), ch = chordOn(i), [tones, scale] = CL_DOWN[ch.type.id], rel = (((m - ch.root) % 12) + 12) % 12;
    return part === 'tone' ? tones.includes(rel) : part === 'step' ? scale.includes(rel) : ch.pcs.includes(m % 12);
  }
  // The pitches the line can be on at beat j. After a slip there are two: where it should have been, for a player who
  // goes straight back to it, and the note played, for one who carries on from there. A missed beat: where it should have been.
  function clAt(j) {
    const n = run.bars[j >> 2].notes[j & 3], part = clPart(j);
    if (n && n.state !== 'no') return [n.midi];
    if (j === 0 && cur.start) return [cur.start.midi].concat(n ? [n.midi] : []);
    return (['start', 'lead', 'pass'].includes(part) ? [] : clNext(j)).concat(n ? [n.midi] : []);
  }
  // Bar 2 beat 1: every chord tone (on a \u25b37 the 6 too) up to CL_TOP from which the two bars down stay on F1 or above.
  function clTops(i) {
    const below = (j, p, pcs) => { const r = chordOn(j).root; let m = p - 1; while (!pcs.includes((((m - r) % 12) + 12) % 12)) m--; return m; }, down = (j) => CL_DOWN[chordOn(j).type.id];
    const beat3 = (j, p) => below(j + 2, Math.min(p, below(j, p, down(j)[1])), down(j + 2)[0]); // (the lower of the ways there: from a \u25b37's 7 by the 6 on beat 2)
    const low = (p) => { const q = beat3(i, p), next = Math.min(below(i + 4, q, down(i + 4)[0]), below(i + 4, q, chordOn(i + 4).type.iv)); return i + 4 >= BARS * 4 ? next : beat3(i + 4, next); }; // (the tune's last bar: only the half step into the next chorus)
    const ch = chordOn(i), tones = down(i)[0], out = [];
    for (let m = LOW; m <= CL_TOP; m++) if ((ch.pcs.includes(m % 12) || tones.includes((((m - ch.root) % 12) + 12) % 12)) && low(m) >= LOW) out.push(m);
    return out;
  }
  function clNext(i) {
    if (clPart(i) === 'top') return clTops(i);
    // the next note up or down from each of those (bar 3 beat 1: from bar 2 beat 3, over the half step)
    const d = clPart(i) === 'up' ? 1 : -1, out = [];
    clAt(i - (clPart(i - 1) === 'pass' ? 2 : 1)).forEach((p) => { for (let m = p + d; m >= LOW && m <= HIGH; m += d) if (clFits(i, m)) { if (!out.includes(m)) out.push(m); break; } });
    // Beat 2 on the way down (the player's rule): the next scale note, or any note between beat 1 and the next chord tone.
    if (clPart(i) === 'step') clAt(i - 1).forEach((p) => { const ch = chordOn(i), tones = CL_DOWN[ch.type.id][0]; for (let m = p - 1; m >= LOW && !tones.includes((((m - ch.root) % 12) + 12) % 12); m--) if (!out.includes(m)) out.push(m); });
    // Bar 3 beat 1 on a \u25b37 may also be the chord's own next tone down (the 5, or the 7), not only its 6; the half step
    // played before it says which, unless it leads to both.
    if (clPart(i) === 'tone' && !(i & 3)) {
      const ch = chordOn(i), pass = run.bars[(i >> 2) - 1].notes[3];
      clAt(i - 2).forEach((p) => { let m = p - 1; while (m >= LOW && !ch.pcs.includes(m % 12)) m--; if (m >= LOW && !out.includes(m)) out.push(m); });
      const led = pass && pass.state !== 'no' ? out.filter((m) => Math.abs(m - pass.midi) === 1) : [];
      if (led.length) return led;
    }
    return out;
  }
  const sweepName = (i, midi) => chordOn(i).scale[midi % 12] + (Math.floor(midi / 12) - 1);
  // Progressions. A row of the home page has three: the ii-V and the V-I (a bar of each, back and forth) and the
  // ii-V-I (a bar of the ii, a bar of the V, two of the I). They take the Required exercises and these Additional
  // ones, each bar on its own chord.
  const LOW = 29, HIGH = 64; // notes taken: F1 to E4, three full octaves (every note name three times)
  // The drum loops are four bars of 4/4 each. There is no 160 loop, so 160 plays the 180 one slowed down.
  const { LOOPS } = window.RP.samples; // the tempos that have a drum loop
  const BUILD = '2 Jan e'; // when this version was made: shown in Settings, so it can be checked on the phone
  const ANY_INPUT = new URLSearchParams(location.search).has('any'); // ?any = accept the default input (for trying it on a laptop)

  const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v === null ? d : v; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage full or off */ } };
  const progress = load('tracker-progress', {}); // { 'called:p25-maj-10': { s: 16, 80: 12 } } = best score per stage, for an exercise on a chord or progression
  const prefs = Object.assign({ mode: 'rt', backing: 'click', tempo: '80', drumVol: 40, pianoVol: 50 }, load('tracker-prefs', {})); // (the volumes: 0 to 100)
  if (!prefs.topG3) { prefs.top = '55'; prefs.topG3 = 1; save('tracker-prefs', prefs); } // the top note is G3 (29 Dec 2026, the player's rule: never above it). Set once, over the E4 it was before; Settings can still raise it
  // Music has a drum loop for some tempos only (LOOPS); the metronome has more. With Music on, a tempo it has no loop for gives way to the nearest one that it has (the lower of two as near).
  const musicTempo = () => { if (prefs.backing === 'drums' && !LOOPS[prefs.tempo]) { prefs.tempo = String(Object.keys(LOOPS).map(Number).sort((a, b) => Math.abs(a - prefs.tempo) - Math.abs(b - prefs.tempo) || a - b)[0]); save('tracker-prefs', prefs); } };
  // The exercise is set by the page: Walking on a tune, and on a chord or progression whatever the exercise that led there asks for.
  const exercise = () => EXERCISES.find((e) => e.id === (cur && cur.exId)) || EXERCISES.find((e) => e.id === 'walk');
  // An approach note: beat 4, leading into the chord tone that starts the next bar. Three kinds are right:
  //   h  a half step above or below it
  //   s  a scale step: a whole step above or below it, on a note of the scale of the chord being left or of the one arrived at
  //   d  the dominant: the note a fifth above it (or a fourth below), in any octave. The fifth follows the scale: where
  //      the perfect fifth is in neither chord's scale and the flat fifth is (A over Fm7 into the D of B♭7: the scale
  //      has A♭), it is the flat fifth that counts, and the perfect one does not. See isFifth.
  // (A scale step that is a half step counts as a half step.) Null: none of them.
  const SCALES = { maj7: [0, 2, 4, 5, 7, 9, 11], 7: [0, 2, 4, 5, 7, 9, 10], m7: [0, 2, 3, 5, 7, 9, 10], m7b5: [0, 1, 3, 5, 6, 8, 10], dim7: [0, 2, 3, 5, 6, 8, 9, 11], sus7: [0, 2, 4, 5, 7, 9, 10], aug7: [0, 2, 4, 6, 8, 10], mmaj7: [0, 2, 3, 5, 7, 9, 11] }; // (7♯5: the whole-tone scale; m△7: the melodic minor)
  const inScale = (ch, pc) => SCALES[ch.type.id].includes((pc - ch.root + 12) % 12);
  // pc: the approach note; d: how many semitones above the note it leads to (7 a perfect fifth, 6 a flat one).
  const isFifth = (pc, d, leaving, arriving) => { const sc = (p) => inScale(leaving, p) || inScale(arriving, p); return d === 7 ? sc(pc) || !sc((pc + 11) % 12) : d === 6 ? sc(pc) && !sc((pc + 1) % 12) : false; };
  const apKind = (from, to, leaving, arriving) => { const d = Math.abs(to - from); return d === 1 ? 'h' : d === 2 && (inScale(leaving, from % 12) || inScale(arriving, from % 12)) ? 's' : isFifth(from % 12, (from - to + 120) % 12, leaving, arriving) ? 'd' : null; };
  const AP = { h: 'half step', s: 'scale step', d: 'fifth' }, AP_MARK = { h: '½', s: 'S', d: 'V' };
  musicTempo();
  const opt = () => (cur && cur.opt) || {}; // what the exercise that led to this page changes about it (see drillFor)
  const pre = (id) => ({ tones: 'g', triad: 'g3' }[id] || id);
  const pkey = (chord) => pre(exercise().id) + (opt().cell ? '-' + opt().cell : '') + ':' + chord; // (each cell keeps its own)
  const cellOf = (ex) => (ex.cell || CELL) * SCALE(); // (SCALE: a chorus longer than 16 bars holds more marks a square)
  const beatsOf = (ex) => ex.beats || [0, 1, 2, 3]; // the beats a grid exercise scores
  const marks = (ex) => !!(ex.grid || ex.join); // scored by marks in a grid drawn at the bottom, not by bars
  const SCALE = () => BARS / 16; // a tune's chorus is not 16 bars: its marks and its pass mark change with it
  const maxOf = (ex) => (ex.max || 16) * SCALE(), passOf = (ex) => (ex.pass || 14) * SCALE(); // bar-scored exercises: 14 of 16 bars
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  // Time practising per day, in seconds ('tracker-time'): counted only while something is running, from Start to its
  // end or Stop, and not through a stepped run in which no note has been heard for half a minute.
  const time = load('tracker-time', {});
  // Everything played, for the practice history ('tracker-log'): { day: { key: [how] } }, where how is 's' (stepped) or a tempo.
  const log = load('tracker-log', {});
  const sweepLog = load('tracker-sweep', []); // Top to bottom, run by run: [{ d, key, m: { chord name: [missed, played] } }] (see record)
  setInterval(() => { if (run && !document.hidden && (run.rt || Date.now() - run.act < 30000)) { time[today()] = (time[today()] || 0) + 1; save('tracker-time', time); } }, 1000);
  const OPEN_ALL = new URLSearchParams(location.search).has('all'); // ?all opens every tune
  const SIM = new URLSearchParams(location.search).has('sim'); // ?sim = for trying the app with no instrument: Start needs no input, and window.sim.heard({ t, midi }) plays a note

  // Chords and progressions, as an exercise names them. A progression is the ii-V or the V-I (a bar of each, back and
  // forth) or the ii-V-I (a bar of the ii, a bar of the V, two of the I) of a major key or a minor one.
  const KINDS = [25, 51, 251], PBARS = { 25: [0, 1, 0, 1], 51: [1, 2, 1, 2], 251: [0, 1, 2, 2] }; // the chord of each bar, as an index into the trio
  // A diminished chord is named as the vii° of its minor key, so five of them go by their sharp names (G♯°7 in A minor).
  const rootName = (root, type) => (type.id === 'dim7' && { 8: 'G♯', 1: 'C♯', 3: 'D♯', 6: 'F♯', 10: 'A♯' }[root]) || ROOTS[root];
  const REL = (k) => (k + 9) % 12; // the relative minor of a major key
  const trio = (k, minor) => [[(k + 2) % 12, minor ? 3 : 2], [(k + 7) % 12, 1], [k, minor ? 2 : 0]]; // ii, V, I as [root, index into TYPES]
  const pkeyOf = (kind, k, minor) => 'p' + kind + '-' + (minor ? 'min' : 'maj') + '-' + k;
  const pname = (kind, minor) => (kind === 25 ? (minor ? 'iiø–V' : 'ii–V') : kind === 51 ? (minor ? 'V–i' : 'V–I') : minor ? 'iiø–V–i' : 'ii–V–I');
  const kroot = (k, minor) => (minor && { 6: 'F♯', 1: 'C♯', 8: 'G♯' }[k]) || ROOTS[k]; // three minor keys go by their sharp names
  const keyLabel = (k, minor) => kroot(k, minor) + (minor ? ' minor' : ' major');
  const cname = (root, t) => rootName(root, TYPES[t]) + TYPES[t].label;

  // Tunes: one chorus, in the key k (for a minor tune k is the relative major, so Autumn Leaves in G minor is k = 10).
  // A chord is [semitones above k, index into TYPES, spell the root as a sharp]. 'form' is a letter for each bar;
  // 'bars' is a word for each bar, of one chord or two: the second chord starts on beat 3.
  // The changes are checked against the iReal Pro charts in the song-practice app (songs/<title>.musicxml).
  const TUNES = [
    { id: 'bl', name: 'Blues', title: (k) => ROOTS[k] + ' blues', chords: { a: [0, 1], b: [5, 1], g: [2, 2], h: [7, 1] }, bars: 'a b a a b b a a g h a h' }, // the plain blues of Tenor Madness (the player's choice as a first tune): I7 IV7 I7 I7 | IV7 IV7 I7 I7 | ii7 V7 I7 V7
    { id: 'al', name: 'Autumn Leaves', minor: true, chords: { a: [2, 2], b: [7, 1], c: [0, 0], d: [5, 0], e: [11, 3], f: [4, 1], g: [9, 2], h: [2, 1], i: [7, 2], j: [0, 1] }, bars: 'a b c d e f g g a b c d e f g g e f g g a b c d e f gh ij e f g g' }, // (bars 27 and 28: Gm7 C7, Fm7 B♭7)
    { id: 'am', name: 'All of Me', chords: { a: [0, 0], b: [4, 1], c: [9, 1], d: [2, 2], e: [9, 2], f: [2, 1], g: [7, 1], h: [5, 0], i: [5, 2], k: [4, 2] }, bars: 'a a b b c c d d b b e e f f d g a a b b c c d d h i k c d g a dg' }, // the common changes (lead sheets differ in bars 25-26 and 31); C6 and F6 are played as △7 and Fm6 as Fm7, as the app has no 6 chords
    { id: 'gh', name: 'Groovin\u2019 High', chords: { a: [0, 0], b: [6, 3], c: [11, 1], d: [4, 3], e: [9, 1], f: [2, 1], g: [2, 2], h: [7, 1], i: [4, 2], j: [3, 2, 1], k: [5, 2], l: [10, 1] }, bars: 'a a b c a a d e f f g h i j g h a a b c a a d e f f g h g kl a gh' }, // Gillespie, on the changes of Whispering: as the Weimar Jazz Database annotates his solo on the 29 Dec 1945 recording (with Parker, Ray Brown), two 16-bar halves that differ only in bars 13-16 (F♯m7 in bar 14, spelled with sharps as the database writes it); E\u266d6 in bar 31 is played as \u25b37. Lead sheets differ (and leave out the original's intro and key-change bars).
    { id: 'ft', name: 'Freight Trane', chords: { a: [0, 0], b: [11, 3], c: [4, 1], d: [9, 2], e: [8, 2], f: [7, 2], g: [0, 1], h: [5, 0], i: [5, 2], j: [10, 1], k: [4, 2], l: [9, 1], m: [3, 2], n: [8, 1], o: [2, 2], p: [7, 1] }, bars: 'a bc de fg h ij kl mn o p gl op' }, // Tommy Flanagan, a 12-bar blues from Kenny Burrell and John Coltrane’s record: the changes of the chart the player gave, which Paul Chambers’s line on the record broadly fits. Its A♭7♯9 and F7♯9 (bar 11) are played as plain 7s, as the app has only 1 3 5 7
    { id: 'gs', name: 'Giant Steps', chords: { a: [0, 0], b: [3, 1], c: [8, 0], d: [11, 1], e: [4, 0], f: [10, 2], g: [7, 1, 1], h: [6, 2], i: [2, 2, 1] }, bars: 'ab cd e fb cd eg a hd e fb c ig a hd e ig' },
  ];
  // The order tunes open in: [tune, key]. The first two are there from the start. Another opens each time one of the
  // open ones is settled: played three times or more, with no exercise open on it.
  const PATH = [['bl', 10], ['al', 10], ['bl', 5], ['al', 7], ['bl', 0], ['al', 0], ['al', 5], ['bl', 3], ['al', 3], ['bl', 7], ['al', 2], ['gs', 11]];
  // Each bar of the chorus: its chord, and its second chord or null. A chord is [root, type, spell the root as a sharp].
  const tuneSpec = (t, k) => { if (t.sb) return sbSpec(t.sb); const one = (ch) => (ch ? [(k + t.chords[ch][0]) % 12, t.chords[ch][1], t.chords[ch][2]] : null); return (t.bars ? t.bars.split(' ') : t.form.replace(/ /g, '').split('')).map((w) => [one(w[0]), one(w[1])]); };
  const tkeyOf = (t, k) => 'pt-' + t.id + '-' + k;
  const isTune = (key) => key.startsWith('pt-');
  const tuneName = (o) => (o.t.title ? o.t.title(o.k) : o.t.name);
  const tname = (t, k) => (t.title ? t.title(k) : t.name + (t.minor ? ' in ' + keyLabel(REL(k), true) : ' in ' + ROOTS[k]));
  const tuneOf = (key) => { const m = /^pt-(\w+)-(\d+)$/.exec(key), t = m && (TUNES.find((x) => x.id === m[1]) || (sbTunes.find((o) => o.key === key) || {}).t); return t ? { t, k: +m[2], key } : null; };
  // ---------------- The songbook (29 Dec 2026, the player's ask) ----------------
  // The chord charts in the player's own Google Drive (songbook.js and chart.js, shared files). 'tracker-songbook' keeps a
  // copy of every chart on this device, so the tunes open with no connection: { at, tunes: [{ name, k, minor, beats, id
  // and v (the Drive file and its version), bars (as chart.js gives them) }] }. It is not in the backup: Update brings it back.
  // A songbook tune is a tune like the others (t.sb: its row here), with the key 'pt-sb<its name>-<k>'.
  const tcs = {}; // (each tune's chords, once worked out: see tuneChords)
  let songbook = load('tracker-songbook', null), sbTunes = [], sbBusy = '', sbSaid = ''; // (sbSaid: how the last Update went)
  const plain = (x) => x.normalize('NFD').replace(/[^\p{L}\p{N} ]/gu, '').toLowerCase(); // for finding a name: no accents, no punctuation
  // The tunes the app had already, by their name in the songbook: they stay as they are, with the player's results on them.
  const SB_HAVE = { autumnleaves: 'pt-al-10', allofme: 'pt-am-0', groovinhigh: 'pt-gh-3', freighttrain: 'pt-ft-8' };
  function sbMake() { // the tunes from the kept copy
    const seen = {};
    sbTunes = ((songbook && songbook.tunes) || []).map((x) => {
      const name = plain(x.name).replace(/ /g, ''), id = 'sb' + (name.replace(/[^a-z0-9]/g, '') || hashOf(x.name)), key = 'pt-' + id + '-' + x.k;
      if ((SB_HAVE[name] || '').endsWith('-' + x.k) || seen[key]) return null;
      seen[key] = 1; delete tcs[key];
      return { t: { id, name: x.name, minor: x.minor, sb: x }, k: x.k, key };
    }).filter(Boolean);
  }
  // A chord of the chart as [root, type, spelled as a sharp]. The app plays the 1 3 5 7 of a chord, so a 9, 11 or 13 is left
  // off, and a chord with a 6, or with three notes, is played as the seventh chord of its kind, as on the first tunes.
  const SB_PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, typeIx = (id) => TYPES.findIndex((t) => t.id === id);
  function sbChord([, root, kind, degs]) {
    const d = (degs || '').split(','), up5 = d.includes('5#'), low5 = d.includes('5b');
    const id = /^suspended/.test(kind) ? 'sus7' : /^augmented/.test(kind) || (/^dominant/.test(kind) && up5) ? 'aug7' : /^dominant/.test(kind) ? '7' : kind === 'major-minor' ? 'mmaj7'
      : kind === 'half-diminished' || (/^minor/.test(kind) && low5) ? 'm7b5' : /^diminished/.test(kind) ? 'dim7' : /^minor/.test(kind) ? 'm7' : 'maj7';
    return [(SB_PC[root[0]] + [...root.slice(1)].reduce((a, c) => a + (c === '#' ? 1 : -1), 0) + 24) % 12, typeIx(id), root[1] === '#' ? 1 : 0];
  }
  const sbNamed = (c) => c[1].replace('b', '♭').replace('#', '♯') + ({ major: '', minor: 'm', 'major-sixth': '6', 'minor-sixth': 'm6', augmented: '+', diminished: '°', dominant: '7', 'major-seventh': '△7' }[c[2]] || '') + (c[3] || '').split(',').filter((x) => /^5/.test(x)).map((x) => (x[1] === '#' ? '♯5' : '♭5')).join('');
  // The chord sounding at beat 1 of each bar and the one at beat 3: the app has room for two a bar. A bar with no chord
  // (or N.C.) goes on with the chord before it; a chart that starts with none, with the first it has.
  function sbHeld(x) {
    const all = x.bars.flat().filter((c) => c[2] !== 'none'); let on = all[0] || [0, 'C', 'major'];
    return x.bars.map((bar) => { const l = bar.filter((c) => c[2] !== 'none'), at = (q) => l.filter((c) => c[0] <= q).pop(), a = at(0) || on, b = at(2) || a; on = l[l.length - 1] || on; return [a, b]; });
  }
  const sbSpec = (x) => sbHeld(x).map((p) => { const [a, b] = p.map(sbChord); return [a, a[0] === b[0] && a[1] === b[1] ? null : b]; });
  // What the exercises change about the chart, in words, for the tune's page.
  function sbChanged(x) {
    const held = sbHeld(x), sw = {}, out = [];
    held.flat().forEach((c) => { const n = sbNamed(c); if (/sixth$/.test(c[2]) || ['major', 'minor', 'augmented', 'diminished'].includes(c[2]) || /5b/.test(c[3] || '') || (/^major/.test(c[2]) && /5#/.test(c[3] || ''))) { const [r, t, sh] = sbChord(c); sw[n] = chordOf(r, TYPES[t], sh).name; } });
    const s = Object.keys(sw).filter((n) => sw[n] !== n).map((n) => n + ' as ' + sw[n]);
    if (s.length) out.push('Played ' + s.join(', ') + '.');
    const lost = held.map((p, b) => (x.bars[b].some((c) => c[2] !== 'none' && !p.includes(c)) ? b + 1 : 0)).filter(Boolean);
    if (lost.length) out.push((lost.length > 1 ? 'Bars ' : 'Bar ') + lost.join(', ') + (lost.length > 1 ? ' have' : ' has') + ' more chords than the exercises can use: they take the ones on beats 1 and 3.');
    if (x.bars.some((bar) => bar.some((c) => c[2] === 'none'))) out.push('Where the chart has no chord (N.C.), the one before it goes on.');
    return out.join(' ');
  }
  // Update: ask Drive what is there, and fetch the charts that are new or were changed since (MuseScore saves over them).
  async function sbUpdate(id) {
    if (sbBusy) return;
    const D = window.RP.songbook, tell = (t) => { sbBusy = t; sbLine(); };
    sbSaid = ''; tell('Connecting to Google Drive…');
    try {
      if (!D.connected()) await D.connect(id);
      tell('Looking for the songbook…');
      const files = await D.list(true), J = files.find((f) => f.name === 'songbook.json'), had = (songbook && songbook.tunes) || [], charts = {};
      const rows = (J && JSON.parse(await D.read(J.id)).tunes) || [], END = / - Chords\.(musicxml|xml)$/;
      files.filter((f) => END.test(f.name)).forEach((f) => { const n = f.name.replace(END, ''); if (!charts[n] || (f.at || '') > (charts[n].at || '')) charts[n] = f; }); // (two of a name: the one saved last)
      const names = Object.keys(charts), got = [], failed = []; let next = 0, done = 0;
      if (!names.length) throw Error('There are no chord charts in the songbook');
      const one = async () => {
        while (next < names.length) {
          const i = next++, n = names[i], f = charts[n], old = had.find((x) => x.id === f.id), row = rows.find((x) => (x.files || []).some((y) => y.file === f.name)) || {};
          if (old && f.at && old.v === f.at) got[i] = old;
          else try {
            const c = window.RP.chart.read(await D.read(f.id)), minor = c.minor === null ? /-$/.test(row.key || '') : c.minor;
            if (!c.bars.length || !c.bars.flat().length) throw Error('no chords');
            got[i] = { name: row.title || n, k: (c.fifths * 7 % 12 + 12) % 12, minor, beats: c.beats, id: f.id, v: f.at, bars: c.bars };
          } catch (e) { if (!D.connected()) throw e; failed.push(n); got[i] = old; }
          tell('Reading the charts: ' + ++done + ' of ' + names.length);
        }
      };
      await Promise.all([1, 2, 3, 4, 5, 6].map(one));
      const tunes = got.filter(Boolean), fresh = tunes.filter((x) => !had.includes(x)).length;
      songbook = { at: Date.now(), tunes };
      try { localStorage.setItem('tracker-songbook', JSON.stringify(songbook)); sbSaid = fresh ? fresh + (fresh === 1 ? ' chart' : ' charts') + ' new or changed.' : failed.length ? '' : 'Nothing has changed.'; } catch (e) { sbSaid = 'There was no room to keep the charts on this device: they are here until the app closes.'; }
      if (failed.length) sbSaid = (sbSaid + ' Could not read ' + failed.join(', ') + ': as it was before, if it was here.').trim();
      sbMake();
    } catch (e) { sbSaid = 'Not updated: ' + ((e && e.message) || e) + '.'; }
    sbBusy = '';
    if (!cur && !homeTune) renderHome();
  }
  // A tune's chords as the pages use them: { prog: the chord of each bar, half: its second chord or null }.
  const tuneChords = (key) => { if (!tcs[key]) { const o = tuneOf(key), spec = tuneSpec(o.t, o.k), mk = (x) => (x ? chordOf(x[0], TYPES[x[1]], x[2]) : null); tcs[key] = { prog: spec.map((w) => mk(w[0])), half: spec.map((w) => mk(w[1])) }; } return tcs[key]; };
  const chordOnT = (tc, i) => ((i & 3) >= 2 && tc.half[i >> 2]) || tc.prog[i >> 2]; // the chord beat i of the chorus is on
  const chordsOf = (tc) => { const out = []; tc.prog.forEach((ch, b) => [ch, tc.half[b]].forEach((c) => { if (c && !out.some((o) => o.name === c.name)) out.push(c); })); return out; }; // each chord once, in the order it first comes
  const rowsOf = (ch) => { const out = []; for (let m = LOW; m <= HIGH; m++) if (ch.pcs.includes(m % 12)) out.push(m); return out; }; // a chord's notes, every octave
  const noteAs = (ch, m) => { const nm = ch.scale[m % 12]; return nm + (Math.floor(m / 12) - 1 + (nm[0] === 'C' && m % 12 === 11 ? 1 : 0)); }; // a pitch as this chord spells it

  // What is kept. 'tracker-sessions': every Walking session on a tune of eight bars or more, with every note of it
  // (see closeSession). 'tracker-work': the exercises each tune has been given, by tune: { 'pt-al-10': [exercise] }.
  const sessions = load('tracker-sessions', []), work = load('tracker-work', {});
  // 'tracker-levels': where each tune is on the levels (see LEVELS): { 'pt-al-10': { lv: 3, tempo: '80', target: '140', done } }.
  const levels = load('tracker-levels', {});
  Object.keys(work).forEach((key) => work[key].forEach((w) => { if (w.kind === 'mix' && w.drill && w.drill.ex === 'walk') w.drill.ex = 'approach'; })); // (this exercise was Walking at first: see drillFor)
  const sessionsOf = (key) => sessions.filter((x) => x.key === key);
  const openWork = (key) => (work[key] || []).filter((w) => !w.won && !w.parked); // (parked: set aside for now, see stuck)
  const settled = (key) => sessionsOf(key).length >= 3 && !openWork(key).length;
  // ---------------- Top to bottom first (22 Dec 2026, the player's plan) ----------------
  // Levels, the masters' cells and the other exercises are on hold (FOCUS): their code and data stay. Each tune has a
  // daily test: Top to bottom through its chorus, cold, from a start note picked for the day. Only the first full run
  // of the day at the tune's test tempo counts. Scored by notes: 90% passes (F_PASS); three passes in a row move the
  // test up a tempo (FSTAGES, Stepped first), two misses in a row bring it down one. In Stepped a note counts only if
  // it was right the first time. Misses are sorted by where they were (see spotOfMiss): a miss on the first note of a
  // chord is the change into it, one inside a chord is the chord. A spot missed in 2 of the last 5 tests becomes a
  // drill (Top to bottom looped on that spot, a new start each run), up to F_SPOTS open per tune; it is done for the
  // day by CLEAN runs in a row at 90%, and closes when the test is clean there three times running. A tune's drills
  // open only after its test that day, so that the test is always cold.
  const FOCUS = true;
  // ---------------- The exercise list (22 Dec 2026, the player's design; EXLIST) ----------------
  // Home is the list of tunes; a tune is a list of exercises, each with its tempos (Stepped, then 60 to 160) like
  // Guitar Hero's levels. One run at 90% passes a tempo (fOK: one miss is always allowed). A tempo opens when the one
  // below it is passed; an exercise opens when the one before it is passed at any tempo. Each tempo keeps its best
  // score and the day it was last passed, so the list shows how fresh it is (FRESH, FADING days). Two runs in a row
  // under 90% at a tempo suggest the one below. The daily test and its drills (FOCUS) are on hold, like the levels.
  const EXLIST = true;
  const EXSTAGES = ['s', '60', '80', '100', '120', '140', '160'], FRESH = 7, FADING = 30;
  const EXALL = [
    { id: 'act', hide: true, side: true, name: 'Any chord tones', line: 'Any chord tone on every beat, in any order and any octave. The more different chord tones each chord gets, the more points.', ex: 'sweep', any: true,
      play: 'Play a chord tone of the chord on every beat: any of its 1, 3, 5 and 7, in any order and any octave. The score is for variety. The first time a chord tone is played on a chord it earns a whole point, the second time half a point, and after that a quarter; a note that is not a chord tone earns nothing. So all four chord tones in a bar is 4 points, 1 5 1 5 is 3, and the same note four times is 2. In a bar with two chords each chord has two beats: two different chord tones of each is full marks. The count starts again on every new chord. A repeated chord tone is drawn purple. In Stepped the same pitch straight again is not taken, as it could be the note still ringing: play it in another octave.',
      why: 'Before any rule about order, the four notes of each chord have to be under the hand, and not only the root and the 5th. Chord tones are what the teachers put on the strong beats: Pinheiro read ten walking methods and found them all agreeing on it. Scoring by how many different chord tones a bar has is the player\u2019s own design, not a documented habit of the masters.' },
    // One exercise for each beat, easiest first (2 Jan 2027, the player's ask): see aimM. 1 and 3, Walking and Approach notes, which they took the place of, are hidden with their results kept.
    { id: 'lm', demo: [[['E♭',2,'♭3'],null,null,null],[['A',2,'3'],null,null,null],[['F',2,'5']]], links: [[0,4,8]], cap: 'Up from E♭ to A, then the line turns and comes down to F. Each move is a fifth or less.', name: 'Landmarks', line: 'Play beat 1 only: any chord tone, a fifth or less from your last one, above it or below it as the arrow says, between F1 and G3.', ex: 'sweep', aim: true, m: 'lm', deal: 'a new first note', count: 'One note a bar is counted.',
      play: 'Beat 1 of each bar is a chord tone, 1, 3, 5 or 7, and beats 2, 3 and 4 are rests. The first note is written in, a different one every time you press Start: play it in the octave written. (A line you have seen with Written comes once more with its notes hidden.) From then on you choose, and the arrow on each beat 1 is about that note: up means it is above the note before it, down means below. You see it on the staff, where the note will go, for the bar you are on and the next one. Once you have played the note, its number in the chord is under it. Each note is a fifth or less from the last, so there are usually one to three right notes. The line turns every 2 to 5 bars and stays between F1 and G3: there is always a right note the way the arrow points. In Stepped a wrong note does not move you on. In Real-Time, after a slip, go on from the note you played. After a missed beat any chord tone is right.',
      why: 'These are the notes the rest of the bar leads to. Evan DeBoo’s Walk Like Paul Chambers takes a chorus down to its beat 1s in the same way before walking through them. In this project’s count of 7,214 walking bars the next beat 1 is a fourth or less away in 63% and a fifth or less in 81%. Christian McBride asks for lines that go “up and down hill”. The masters’ beat 1s turn sooner than here, at the next bar about six times in ten. Turning every 2 to 5 bars is this app’s own, to take you through more of the range, and so are the arrows and the limit of a fifth.' },
    { id: 'br', demo: [[['C',2,'1'],['D',2,'2'],['E♭',2,'♭3'],null],[['F',2,'1'],['C',3,'5'],['A',2,'3'],null],[['B♭',2,'1']]], links: [[1],[5]], cap: 'In blue, beat 2: a note between (D), or a chord tone from beyond beat 3 (C, the 5 of F7).', name: 'Bridge', line: 'Beats 1 and 3 are written. You choose beat 2: a note between them, or any chord tone.', ex: 'sweep', aim: true, m: 'br', deal: 'new notes', count: 'Beat 2 is the note counted, and missing a written note costs one.',
      play: 'Play the notes written on beats 1 and 3, in the octave written, and choose the note on beat 2 that joins them. It can be any note between the two, in the scale or not, or any chord tone, wherever it lies: past beat 3 and back (F C A on F7) is right too. It cannot be either of the two written notes. Beat 4 is a rest. Beat 2 is checked when beat 3 comes. The written notes rise and fall in short hills, and beat 3 is usually on the way to the next beat 1. In Stepped a wrong written note does not move you on. In Real-Time, after a slip, carry on with the page. A note heard on the rest is grey and costs nothing.',
      why: 'In this project’s count of 7,214 walking bars, beat 2 lies between beats 1 and 3 in 65%, and is between them or a chord tone in 93%. Most of the others go past beat 3 and come back. Beat 3 is already on the side of the next beat 1 in 81% of bars, so the written notes lean that way too. Playing these beats by themselves, with rests in place of the others, is this app’s own way of practising them.' },
    { id: 'wi', demo: [[['C',2,'1'],null,null,['E',2,'½']],[['F',2,'1'],null,null,['C',3,'W']],[['B♭',2,'1']]], links: [[3,4],[7,8]], cap: 'In blue: up a half step into F (½▲), then down a whole step into B♭ (W▼).', name: 'Ways in', line: 'Play beats 4 and 1. The app names the way into each beat 1: a half step from below or above, a whole step from above, or the fifth.', ex: 'sweep', aim: true, m: 'wi', count: 'Beats 1 and 4 are the notes counted, two a bar.',
      play: 'The number on beat 1 is the chord tone to play. Beat 4 has two things under it: the way in, and after the arrow the number you are going to in the next bar. ½▲ is a half step below it, moving up. ½▼ is a half step above, moving down. W▼ is a whole step above, moving down. V is the fifth above, or the same note an octave lower, which is a fourth below. Into F those are E, G♭, G and C. Any octave will do, but the two notes belong together: play beat 1 where beat 4 was leading. The four ways come equally often, so that all of them are ready. The last bar leads back to bar 1. In Stepped a wrong note does not move you on: find the right one. In Real-Time, after a slip, just play the next beat 1, in any octave. A note heard on a rest is grey and costs nothing.',
      wheels: 'The buttons 1, 3, 5 and 7 are the chord tones beat 1 is picked from: start with the 1, then add the others. With all four on, the 1 comes about seven times in ten, then the 5, the 3 and now and then the 7, as the masters play beat 1. Same again: after a run under 90% you get the same bars back until you pass them. With fewer than four numbers, or on bars that have come again, it is practice, at any tempo, and is not counted.',
      why: 'In this project’s count of 7,214 walking bars, beat 4 is a half step from the next beat 1 in 54%, a whole step above it in 17% and a fourth or fifth away in 15%. The half step comes from below 76% of the time when the line is going up, and from above 60% of the time when it is going down. Beat 1 is dealt as often as the masters play each chord tone there; the four ways in are dealt equally, which they do not do. Playing these beats by themselves, with rests in place of the others, is this app’s own way of practising them.' },
    { id: 'ru', demo: [[['C',2,'1'],null,['E♭',2,'♭3'],['E',2,'½']],[['F',2,'1'],null,['C',3,'5'],['B',2,'½']],[['B♭',2,'1']]], links: [[2,3,4],[6,7,8]], cap: 'In blue: E♭, E up into F, then C, B down into B♭.', name: 'Run-up', line: 'Beats 3 and 4 run into the next beat 1 from one side, up or down as the triangles say.', ex: 'sweep', aim: true, m: 'ru', count: 'Beats 1, 3 and 4 are the notes counted, three a bar.',
      play: 'The number on beat 1 is the chord tone to play, and the number after the arrow under beat 4 is the one you are going to. The triangles under beats 3 and 4 say which way the three notes move. Going up (▲ ▲), beat 3 is below the next beat 1 and beat 4 is the half step below it. Going down (▼ ▼), beat 3 is above it and beat 4 is between the two: a half step or a whole step (W) above the landing. Beat 3 is a chord tone no more than a fifth from the landing. It can also be a note outside the chord if it is a whole step from the landing, and beat 4 is then the half step between them: G, G♭, F or E♭, E, F. That note is marked W. Any octave will do, but the three notes belong together. Beat 2 is a rest. The last bar leads back to bar 1. In Stepped a wrong note does not move you on: find the right one. In Real-Time, after a slip, just play the next beat 1, in any octave. A note heard on a rest is grey and costs nothing.',
      wheels: 'The buttons 1, 3, 5 and 7 are the chord tones beat 1 is picked from: start with the 1, then add the others. With all four on, the 1 comes about seven times in ten, then the 5, the 3 and now and then the 7, as the masters play beat 1. Same again: after a run under 90% you get the same bars back until you pass them. With fewer than four numbers, or on bars that have come again, it is practice, at any tempo, and is not counted.',
      why: 'When beat 4 is a step from the next beat 1, the masters have beat 3 on the same side of it in 71% of bars (this project’s own count). A whole step and then the half step, from one side, is 18%. Beat 3 is a chord tone in two bars out of three. Going up and down equally often is this app’s choice. Playing these beats by themselves, with rests in place of the others, is this app’s own way of practising them.' },
    { id: 'en', demo: [[['C',2,'1'],null,['G',2,'5'],['E',2,'½']],[['F',2,'1'],null,['A',2,'3'],['B',2,'½']],[['B♭',2,'1']]], links: [[2,3,4],[6,7,8]], cap: 'In blue: G above and E below, into F. Then A below and B above, into B♭.', name: 'Enclosing', line: 'Beats 3 and 4 close in on the next beat 1 from both sides. The triangles say which side comes first.', ex: 'sweep', aim: true, m: 'en', count: 'Beats 1, 3 and 4 are the notes counted, three a bar.',
      play: 'The number on beat 1 is the chord tone to play, and the number after the arrow under beat 4 is the one you are going to. Beats 3 and 4 are on either side of it, and the triangles say which way each one moves. ▼ then ▲: beat 3 is above the landing, and beat 4 is the half step below it. ▲ then ▼: beat 3 is below the landing, and beat 4 is a half step or a whole step (W) above it. Beat 3 is a chord tone no more than a fifth from the landing, or any note a half step (½) or a whole step (W) from it, in the chord or not. Into F: G then E, G♭ then E, or E then G are all right. Any octave will do, but the three notes belong together. Beat 2 is a rest. The last bar leads back to bar 1. In Stepped a wrong note does not move you on: find the right one. In Real-Time, after a slip, just play the next beat 1, in any octave. A note heard on a rest is grey and costs nothing.',
      wheels: 'The buttons 1, 3, 5 and 7 are the chord tones beat 1 is picked from: start with the 1, then add the others. With all four on, the 1 comes about seven times in ten, then the 5, the 3 and now and then the 7, as the masters play beat 1. Same again: after a run under 90% you get the same bars back until you pass them. With fewer than four numbers, or on bars that have come again, it is practice, at any tempo, and is not counted.',
      why: 'When beat 4 is a step from the next beat 1, the masters come from both sides in 27% of bars, about one bar in five of all (this project’s own count). Three tight shapes are the commonest: a whole step above then a half step below, which Khan documents in Israel Crosby’s lines; a half step below then a whole step above; and a half step above then a half step below, Christian McBride’s favourite in this count. Playing these beats by themselves, with rests in place of the others, is this app’s own way of practising them.' },
    { id: 'tb2', hide: true, demo: [[['C', 2, '1'], null, ['E♭', 2, '♭3'], null], [['F', 2, '1'], null, ['A', 2, '3'], null]], cap: 'Each note is the next chord tone up, or down on the way back.', name: '1 and 3', line: 'A chord tone on beats 1 and 3 and rests on 2 and 4, each the next chord tone up or down, through the range and back.', ex: 'sweep', half: true },
    { id: 'tb4', hide: true, name: 'Top to bottom', line: 'A chord tone on every beat, each the next one up or down, through the range and back.', ex: 'sweep' },
    { id: 'tbz', hide: true, side: true, name: 'Top to bottom, zigzag', line: 'A chord tone on every beat, two on and one back: a leap past a chord tone, then the one between the last two notes, through the range and back.', ex: 'sweep', zig: true,
      play: 'Top to bottom, in a zigzag. Start on the note written in the first beat, going the way its arrow points. Beats 2 and 4 leap: past the next chord tone to the one after it, of the chord sounding on that beat. Beats 1 and 3 fill in: the chord tone that lies between the last two notes you played. On C7 going up from C: C G E B♭, then G C B♭ E, and so on, two on and one back; coming down it is the same the other way round. In a bar with two chords that share two notes, a ii–V or a V–I, the leap is two notes on in the six notes the two chords have between them: on Bm7 E7 those are B D E F♯ G♯ A, and from F♯ it goes F♯ A G♯ B, then A D B E, then D F♯ E G♯, every note still a tone of its own chord. When the chord changes on a beat that fills in, the new chord may have two notes between the last two: either is right, and so is the note before last again if the new chord has it too. The line turns where a whole leap no longer fits under your top note (set in Settings) or over F1. The note is exact, octave and all, and nothing is written in. In Real-Time, if you slip, the next note is judged from the notes you played, so carry on from there; or start again on beat 1 of the next bar, where any chord tone is right. In Stepped a wrong note does not move you on: find the right one.',
      why: 'The same chord tones as Top to bottom in a broken order, so that the hand cannot run up one shape: each note has to be found from the two before it. It is the usual way of practising a scale in thirds, done on the chord tones. The exercise is the player’s own design, not a documented habit of the masters.' },
    { id: 'tbw', hide: true, demo: [[['C', 2, '1'], ['D', 2, '2'], ['E♭', 2, '♭3'], ['E', 2, '½']], [['F', 2, '1'], ['C', 3, '5'], ['A', 2, '3'], ['B', 2, '½']], [['B♭', 2, '1']]], links: [[3, 4], [7, 8]], cap: 'Beat 2: a note between (the D), or a chord tone from anywhere (the C, the 5 of F7). In blue: beat 4 is a half step from the next beat 1, from below (E to F) or from above (B to B♭).', name: 'Walking', line: 'Beats 1 and 3 are chord tones, going up and down through the range as in 1 and 3. Beat 2 is any note between them, or any chord tone. Beat 4 leads into the next beat 1: a half step above or below it, a whole step above it (W) or the fifth above it (V).', ex: 'sweep', fill: true,
      play: '1 and 3, with the rests filled in. Beats 1 and 3 are the same line: start on the note written in the first beat, going the way its arrow points, and each one after it is the next chord tone up (or down) of the chord sounding on that beat, through the whole range, turning at your top note (set in Settings) and at F1. Beat 2 is any note between the ones you play on beats 1 and 3, in the scale or not, or any chord tone, wherever it lies (F C A on F7: up to the 5 and back to the 3); when beats 1 and 3 are the same note or a half step apart, any note will do. It is checked when beat 3 comes. Beat 4 leads into the next bar\u2019s beat 1, which is the next chord tone on your way, of the next bar\u2019s chord: a half step above or below it (\u00bd), a whole step above it (W) or the fifth above it (V), as in Approach notes. So on beat 3 you already have to know where you are going. In Stepped a wrong note does not move you on: find the right one. In Real-Time, after a slip, go back to the line, or carry on from the note you played, or start again on beat 1 of the next bar, where any chord tone is right and the line goes on from it. Beats 1, 3 and 4 are what is scored, three notes a bar; beat 2 earns nothing, but a note that is neither between nor a chord tone, or none at all, costs a note. Once played, each note has its octave above it and its number in the chord under it (beat 4 has its \u00bd, W or V).',
      why: 'It is the plain frame of a walking bar. In counted transcriptions a chord tone falls on beat 3 about four times in five, and the last beat is a half or whole step from the next downbeat about two times in three. The masters do not climb through the whole range like this: that part is the drill.' },
    { id: 'ap', hide: true, demo: [[['C', 2, '1'], ['D', 2, '2'], ['B♭', 2, '♭7'], ['G♯', 2, '½']], [['A', 2, '3'], ['F', 2, '1'], ['C', 3, '5'], ['B', 2, '½']], [['B♭', 2, '1']]], links: [[2, 3, 4], [6, 7, 8]], cap: 'Beat 2: a note between (the D), or a chord tone from anywhere (the F, the 1 of F7). In blue: a chord tone, then a half step, into the next beat 1. Over and under into A (B♭ above it, then G♯ below), then both from above into B♭.', name: 'Approach notes', line: 'Beat 1 is a chord tone the app picks, the 1 most often, as on the records. Beat 2 is any note between beats 1 and 3, or any chord tone. Then two notes lead into the next beat 1: any chord tone above or below it (the same note, if both chords have it, earns half a point), and a half step above or below it. Three more ways in are taken: on beat 3 a whole step from the next beat 1 that beat 4 carries on by half step (W), and on beat 4 a whole step above (W) or the fifth above (V).', ex: 'sweep', aim: true,
      play: 'The number on beat 1 is the chord tone to play: 1, 3, 5 or 7, picked at random, new each run. Beat 2 is any note between the ones you play on beats 1 and 3, in the scale or not, or any chord tone, wherever it lies (C G E on C7: up to the 5 and back to the 3). It is checked when beat 3 comes. Beats 3 and 4 lead into the next bar’s beat 1, so look one bar ahead. Beat 3 is any chord tone of the chord you are on, above or below that next note. If it is that very note, which both chords then have, it turns purple and earns half a point: it connects the chords, but it gives the next note away. Beat 4 (½) is a half step above or below the next note. Say G7 goes to C△7 and the next number is 3, an E: beat 3 is G, B, D or F, beat 4 is F or E♭. If the next number is 5, a G, beat 3 can also be that G, for half a point. Coming from both sides (D then F, or F then E♭) surrounds the note. Two more ways in are taken, because the masters use them, and each is marked W under the note. On beat 3, a note that is not in the chord, if it is a whole step from the next note and beat 4 is then the half step between them: F♯ then F into E, or D then E♭ into E. On beat 4, a whole step above the next note: F♯ into E. Beat 4 may also be the fifth above the next note, marked V: B into E, or the G of G7 into a C. Nothing else is taken: not a whole step below on beat 4, not any other leap into the next bar, not a note outside the chord on beat 3 that does not run in. Beat 1 is dealt as often as the masters play each chord tone there: the 1 about seven times in ten, then the 5, the 3 and now and then the 7. The octave is up to you, anywhere from F1 to your top note, but beat 4 and the next beat 1 belong together: a half step apart (or the whole step, or the fifth, that you played). A plain number under a note is that note’s own number in its chord; the number after the arrow under beat 4 (→3) is the note you are going to. Before it is played, beat 4 shows only the arrow and the number; once played it has ½ or W in front. Beats 2 and 3 have no mark before they are played: they are the same in every bar. The last bar leads back to bar 1. In Stepped a wrong note does not move you on. In Real-Time, after a slip, beat 1 of the next bar is right in any octave. Beats 1, 3 and 4 are what is scored, three notes a bar; beat 2 earns nothing, but a note that is neither between nor a chord tone, or none at all, costs a note.',
      wheels: 'The row of buttons makes the exercise easier. 1, 3, 5 and 7 are the chord tones beat 1 is picked from: start with the 1, then try the 3 alone, then mix them. With all four on, the 1 comes about seven times in ten, then the 5, the 3 and now and then the 7, as the masters play beat 1. Same again: after a run under 90% you get the same numbers back until you pass them; turned on after such a run, it brings back the ones you just missed. With fewer than four numbers, or with Same again\u2019s repeat, it is practice, at any tempo, and is not counted. To pass a tempo, play it with 1, 3, 5 and 7 all on, on new numbers. Starting from the target and adding the approach behind it is Hal Galper\u2019s idea (Forward Motion); using it for walking bass is this app\u2019s.',
      why: 'The teachers put chord tones on 1 and 3 and the notes that connect on 2 and 4: Pinheiro read ten walking methods and found them all agreeing on it. In the FiloBass transcriptions a half step is the commonest way into a new chord, 47.7% of the time, a little more often from above than from below. Coming from both sides is an enclosure: Khan documents it in Israel Crosby\u2019s lines, mostly a whole step above and then a half step below. Beat 1 is dealt as the masters play it: the 1 on most downbeats.' },
    { id: 'ds', hide: true, name: 'Double Stops', who: 'Scott LaFaro', degs: 'Two notes at once on every chord: the root with its 5th, then the root with its 10th, turn about', pat: [[]], ds: true,
      play: 'Every chord has one pair of notes, drawn as a stack: the low note at the bottom, the high one above it. Play both strings at once on the chord\u2019s first beat and let them ring; a chord that has a whole bar rings through it. The low note is written by its number and the high one with a +: +5 is the 5th above the low note, +10 the 3rd an octave higher. The low note can be in any octave; the high one has to be that distance above it. The app listens for both notes about half a second after you strike them, so the stack fills in a moment late. If only one is heard, it says which. The two pairs take turns from chord to chord, and the next run starts with the other one, so every chord gets both; a 10th that would go over your top note (set in Settings) is a 5th instead. A note heard on a rest is grey and costs nothing. The menus pick the pairs (5ths and 10ths, 5ths alone, 10ths alone, or octaves and 4ths) and how they are played: both at once, or one after the other (the low note on the first beat, the high one on the next, over the low one still ringing). An octave struck at once cannot be told from its low note alone, so there only the low note is checked. With the screen keys, tap the low note.',
      why: 'In the transcriptions of LaFaro\u2019s 1961 trio playing in the player\u2019s library, the double stops are 5ths (36%), octaves (23%), 4ths (22%) and 10ths (10%); plain 3rds are under 2%, and what sounds like thirds on My Foolish Heart is 10ths. He used them in ballads, ostinatos and fills, not while walking. The app hears one note at a time, so the pair is played one note after the other with the first left ringing: that way of practising is the app\u2019s own, not his.',
      src: 'This project\u2019s own count of 1,969 double stops in 23 LaFaro transcriptions (interval sizes; major against minor was not read). Ray Brown calls tenths his main source of colour. In fifths tuning a 5th is the next string at the same place and a 10th two strings over, one or two half steps up: that is worked out here, not taken from a source.' },
    { id: 'cs', hide: true, name: 'Up the chord, down the scale', line: 'Three bars, over and over: up by chord tones, then any chord tone, near or a jump away, then down with chord tones on 1 and 3, any note between them on 2, and a half step into the next bar on 4. F1 to G3.', updown: true },
    { id: 'pc', hide: true, name: 'The slide', who: 'Paul Chambers', degs: '1 7 ♭7 6', pat: [[{ d: 0 }, { s: 11, l: '7' }, { s: 10, l: '♭7' }, { s: 9, l: '6' }]],
      src: 'DeBoo, Walk Like Paul Chambers: his "PC-isms", chromatic slides from the root down to the 5th, which lands on the next downbeat; 1-7-♭7-6 is the first of four forms. He used it on a ii going to its V and on a chord lasting more than a bar.' },
    { id: 'rb', hide: true, name: 'Root, 7, 5, root', who: 'Ray Brown', degs: '1 7 5 1', pat: [[{ d: 0 }, { d: 3 }, { d: 2 }, { d: 0 }]],
      src: 'DeBoo, Walk Like Ray Brown: the "1-7-5-1 Pattern", root, ♭7, the 5th below, the root again on beat 4, on a chord going up a fourth. Here the 7 is the chord\u2019s own 7th, and any octave counts.' },
    { id: 'rbw', hide: true, name: 'The walk-up', who: 'Ray Brown', degs: '1 2 ♭3 3', pat: [[{ d: 0 }, { s: 2, l: '2' }, { s: 3, l: '♭3' }, { s: 4, l: '3' }]],
      src: 'DeBoo, Walk Like Ray Brown: his walk-up into a chord a fourth up, 1-2-♭3-3 (he also used 1-♯1-2-3 there, and other walk-ups for other root motions).' },
    { id: 'rm1', hide: true, name: 'The chromatic climb', who: 'Red Mitchell', degs: '1 ♯1 2 3', pat: [[{ d: 0 }, { s: 1, l: '♯1' }, { s: 2, l: '2' }, { d: 1 }]],
      src: 'Hampton Hawes, Four! (1958), Mike Benning\u2019s transcription, tallied for this app: bar 1 of "Up Blues" is 1-♯1-2-3 in 10 of 20 choruses. On a minor chord the app ends on its ♭3 (the app\u2019s choice, not his).' },
    { id: 'rm2', hide: true, name: '5 6 1 2', who: 'Red Mitchell', degs: '5 6 1 2', pat: [[{ d: 2 }, { s: 9, l: '6' }, { d: 0 }, { s: 2, l: '2' }]],
      src: 'Hampton Hawes, Four! (1958), Mike Benning\u2019s transcription, tallied for this app: bar 7 of "Up Blues" is 5-6-1-2 in 11 of 20 choruses.' },
    { id: 'ic', hide: true, name: 'The two-bar shape', who: 'Israel Crosby', degs: '1 3 5 7 | 3 5 9 1', pat: [[{ d: 0 }, { d: 1 }, { d: 2 }, { d: 3 }], [{ d: 1 }, { d: 2 }, { s: 2, l: '9' }, { d: 0 }]],
      src: 'Khan 2017 (dissertation on Crosby), pp. 56-57: up the ii 1-3-5-7, then 3-5-9-1 on the V, the V\u2019s root kept for beat 4. Here every odd bar is the first shape and every even bar the second, each on its own chord.' },
  ];
  // The list shown. The others (hide) were put away on 24 Dec 2026, at the player's wish, to keep to a few things: what
  // was done on them is kept, and taking hide off brings one back.
  const EXL = EXALL.filter((e) => !e.hide);
  const exDef = (id) => EXALL.find((e) => e.id === id), exIx = (id) => EXL.findIndex((e) => e.id === id);
  const notesData = load('tracker-notes', {}); // every note played with the instrument, by week and chord: { week (its Monday, ms): { chord key: { midi: [played, measured, within 20 cents, cents added up, cents off added up] } } } (see keepNotes)
  const exData = load('tracker-ex', {}); // { tune key: { exercise id: { stage: { best, passed (day), runs, fails } } } }
  const stRec = (key, id, st) => { const t = exData[key] = exData[key] || {}, e = t[id] = t[id] || {}; return (e[st] = e[st] || {}); };
  const stGet = (key, id, st) => ((exData[key] || {})[id] || {})[st] || {};
  const passedAt = (key, id, st) => !!stGet(key, id, st).passed;
  const exGate = (i) => { let j = i - 1; while (j >= 0 && EXL[j].side && !EXL[i].side) j--; return j; }, exOpen = (key, i) => exGate(i) < 0 || EXSTAGES.some((st) => passedAt(key, EXL[exGate(i)].id, st)); // (an exercise marked side, added to the list later, opens after the one before it but is not asked of the ones after it)
  const EX_FREE = ['s', '60']; // always open, on every exercise, so that something else can be tried when one is stuck
  const stageOpen = (key, id, st) => EX_FREE.includes(st) || passedAt(key, id, st) || (exOpen(key, exIx(id)) && passedAt(key, id, EXSTAGES[EXSTAGES.indexOf(st) - 1]));
  const stShort = (st) => (st === 's' ? 'Step' : st);
  const daysSince = (d) => { const [y, m, dd] = d.split('-').map(Number), [y2, m2, d2] = today().split('-').map(Number); return Math.round((new Date(y2, m2 - 1, d2) - new Date(y, m - 1, dd)) / 864e5); };
  const freshOf = (d) => (!d ? '' : daysSince(d) <= FRESH ? 'fresh' : daysSince(d) <= FADING ? 'fading' : 'stale');
  const agoLine = (d) => { const n = daysSince(d); return n === 0 ? 'today' : n === 1 ? 'yesterday' : n + ' days ago'; };
  const topPassed = (key, id) => [...EXSTAGES].reverse().find((st) => passedAt(key, id, st)) || null;
  const lastPass = (key, id) => EXSTAGES.map((st) => stGet(key, id, st).passed).filter(Boolean).sort((a, b) => daysSince(a) - daysSince(b))[0] || null;
  let homeTune = null; // the tune whose exercises the home page shows, or null for the list of tunes
  const FOCUS_TUNES = [['bl', 10], ['al', 10], ['am', 0], ['gh', 3, true], ['ft', 8]]; // [tune, key, hidden]. A hidden one is off the home page, but what was done on it is kept (Groovin’ High: 27 Dec 2026, the player’s wish; take its true off to bring it back). In order, fewest tonal centres first: B♭ blues, Autumn Leaves in G minor, All of Me in C; then the player’s own additions, Groovin’ High in E♭ and Freight Trane in A♭
  const FSTAGES = ['s', '60', '80', '100', '120', '140', '160'];
  const F_PASS = 0.9, F_PCT = Math.round(F_PASS * 100) + '%', F_RUN = 3, F_SPOTS = 3, F_LOOK = 5, F_TWICE = 2;
  const ftests = load('tracker-tests', []); // [{ d, t, key, stage, n, ok, miss: [beat], tn, out, start }]
  const fstate = load('tracker-focus', {}); // { tune key: { stage, since, drills: [{ id, t, where, won, days, row, rowDay, runs }] } }
  const listTunes = () => FOCUS_TUNES.map(([id, k, hide]) => { const t = TUNES.find((x) => x.id === id); return { t, k, key: tkeyOf(t, k), hide }; }), focusTunes = () => listTunes().filter((o) => !o.hide);
  const fOf = (key) => (fstate[key] = fstate[key] || { stage: 's', since: 0, drills: [] });
  const testsOf = (key) => ftests.filter((x) => x.key === key);
  const testToday = (key) => testsOf(key).find((x) => x.d === today());
  // 90% of the notes (F_PASS: 95% until 25 Dec 2026, the player's change), and one miss is always allowed, however short
  // the run is. The messages take the number from F_PCT.
  const fMark = (n) => { const h = cur && cur.tex ? 2 : 1; return n - Math.max(1, Math.floor(n * (1 - F_PASS) * h + 1e-9) / h); }; // the notes needed (a tune's exercises give halves, so their mark may be one)
  const fOK = (ok, n) => ok >= fMark(n);
  const fpass = (x) => fOK(x.ok, x.n);
  const stName = (st) => (st === 's' ? 'Stepped' : 'at ' + st);
  const fStreak = (key) => { const F = fOf(key), l = testsOf(key).filter((x) => x.stage === F.stage && x.t > (F.since || 0)); let n = 0; while (n < l.length && fpass(l[l.length - 1 - n])) n++; return n; };
  const openDrills = (key) => fOf(key).drills.filter((d) => !d.won);
  const hashOf = (str) => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  function pickStart(ch, seed) { // a chord tone of the first chord, anywhere from F1 to the top note, and a way to go
    const t = []; for (let m = LOW; m <= sweepTop(); m++) if (ch.pcs.includes(m % 12)) t.push(m);
    const h = typeof seed === 'number' ? Math.floor(seed * 1e9) : hashOf(seed), j = h % t.length;
    return { midi: t[j], dir: j === 0 ? 1 : j === t.length - 1 ? -1 : (h >> 5) & 1 ? 1 : -1 };
  }
  // The zigzag on a page whose first bar has two chords with six notes between them (see hexOf): a start from which
  // both leaps of that bar are in the six notes, which is the first chord's 3, 5 or 7 with room to leap. zigStart()
  // picks one at random; any other page takes pickStart's.
  const zigFits = (st) => { if (!opt().zig || !hexOf(0)) return true; const a = zigStep(1, st, null, chordOn(1)), p1 = { midi: a.want, dir: a.dir }, p2 = { midi: zigStep(2, p1, st, chordOn(2), chordOn(0)).want, dir: a.dir }; return !!a.hex && !!zigStep(3, p2, p1, chordOn(3)).hex; };
  function zigStart() { let st = pickStart(chordOn(0), Math.random()); for (let n = 0; n < 200 && !zigFits(st); n++) st = pickStart(chordOn(0), Math.random()); return st; }
  // (ch: the chord the note is on, the page's first when not given. It is named as that chord spells it: F♯ on Bm7, not G♭)
  const startLine = (st, ch) => 'start on ' + (ch || cur ? noteAs(ch || chordOn(0), st.midi) : noteName(st.midi)) + ', going ' + (st.dir > 0 ? 'up' : 'down');
  // The chorus as chords one after another: [{ ch, at (its first beat), len (beats) }].
  const segsC = {};
  function segsOf(key) {
    if (segsC[key]) return segsC[key];
    const tc = tuneChords(key), out = [];
    for (let i = 0; i < tc.prog.length * 4; i++) { const c = chordOnT(tc, i), l = out[out.length - 1]; if (l && l.ch.name === c.name) l.len++; else out.push({ ch: c, at: i, len: 1 }); }
    return (segsC[key] = out);
  }
  const fourthUp = (a, b) => (b.root - a.root + 12) % 12 === 5, minorish = (a) => a.type.deg[1] === '♭3', isDom = (a) => a.type.id === '7';
  // A missed beat's spot: { id, name, segs }. A change that is part of a ii–V–I is the whole ii–V–I, so that both of
  // its changes drill the same thing.
  function spotOfMiss(key, i) {
    const segs = segsOf(key), s = segs.findIndex((x) => i >= x.at && i < x.at + x.len), g = segs[s];
    if (i !== g.at || s === 0) return { id: 'c-' + g.ch.name, name: g.ch.name, segs: [{ ch: g.ch, len: 4 }] };
    const p = segs[s - 1], n = segs[s + 1], pp = segs[s - 2];
    let l = [p, g], kind = '';
    if (minorish(p.ch) && isDom(g.ch) && fourthUp(p.ch, g.ch)) { if (n && fourthUp(g.ch, n.ch)) { l = [p, g, n]; kind = 'ii–V–I'; } else kind = 'ii–V'; }
    else if (isDom(p.ch) && fourthUp(p.ch, g.ch) && pp && minorish(pp.ch) && fourthUp(pp.ch, p.ch)) { l = [pp, p, g]; kind = 'ii–V–I'; }
    const segs2 = l.map((x) => ({ ch: x.ch, len: Math.min(4, x.len) }));
    return { id: 'x-' + segs2.map((x) => x.ch.name + '/' + x.len).join('>'), name: segs2.map((x) => x.ch.name).join(' → ') + (kind ? ' (' + kind + ')' : '') + (segs2.some((x) => x.len === 2) ? ', two beats each' : ''), segs: segs2 };
  }
  function spotById(key, id) { // back from a stored id to its chords
    const all = chordsOf(tuneChords(key)), find = (nm) => all.find((c) => c.name === nm);
    if (id.startsWith('c-')) { const ch = find(id.slice(2)); return ch && { id, name: ch.name, segs: [{ ch, len: 4 }] }; }
    const segs = id.slice(2).split('>').map((x) => { const j = x.lastIndexOf('/'); return { ch: find(x.slice(0, j)), len: +x.slice(j + 1) }; });
    if (segs.some((x) => !x.ch)) return null;
    const sp = segs.length > 1 && minorish(segs[0].ch) && isDom(segs[1].ch) && fourthUp(segs[0].ch, segs[1].ch) ? (segs[2] ? 'ii–V–I' : 'ii–V') : '';
    return { id, name: segs.map((x) => x.ch.name).join(' → ') + (sp ? ' (' + sp + ')' : '') + (segs.some((x) => x.len === 2) ? ', two beats each' : ''), segs };
  }
  // A test's spots: { id: { sp, n (beats missed), bars: [bar numbers] } }.
  function spotsOf(x) {
    const out = {};
    x.miss.forEach((i) => { const sp = spotOfMiss(x.key, i), o = out[sp.id] = out[sp.id] || { sp, n: 0, bars: [] }; o.n++; if (!o.bars.includes((i >> 2) + 1)) o.bars.push((i >> 2) + 1); });
    return out;
  }
  const barsLine = (l) => (l.length === 1 ? 'bar ' : 'bars ') + l.slice(0, 6).join(', ') + (l.length > 6 ? '…' : '');
  // After a counted test: drills close (clean in the test on F_RUN tests since they opened) and open (a spot missed
  // in F_TWICE of the last F_LOOK tests, or in the first test while there is only one). Says what changed.
  function fSpots(key) {
    const F = fOf(key), l = testsOf(key), sets = l.map((x) => spotsOf(x)), said = [];
    F.drills.forEach((d) => { if (d.won) return; const since = l.map((x, j) => [x, sets[j]]).filter(([x]) => x.t > d.t).slice(-F_RUN); if (since.length === F_RUN && since.every(([, st]) => !st[d.id])) { d.won = Date.now(); const sp = spotById(key, d.id); said.push('Drill closed: ' + (sp ? sp.name : d.id) + ', clean in the test ' + F_RUN + ' times running.'); } });
    const recent = sets.slice(-F_LOOK), rt = l.slice(-F_LOOK), count = {}, closed = (id) => Math.max(0, ...F.drills.filter((d) => d.id === id && d.won).map((d) => d.won)); // (misses from before a spot's drill closed do not open it again)
    recent.forEach((st, j) => Object.keys(st).forEach((id) => { if (rt[j].t <= closed(id)) return; const c = count[id] = count[id] || { k: 0, n: 0, sp: st[id].sp, bars: [] }; c.k++; c.n += st[id].n; st[id].bars.forEach((b) => { if (!c.bars.includes(b)) c.bars.push(b); }); }));
    const need = Math.min(F_TWICE, recent.length);
    Object.keys(count).filter((id) => count[id].k >= need && !F.drills.some((d) => d.id === id && !d.won)).sort((a, b) => count[b].k - count[a].k || count[b].n - count[a].n).forEach((id) => {
      if (openDrills(key).length >= F_SPOTS) return;
      const c = count[id];
      F.drills.push({ id, t: Date.now(), where: barsLine(c.bars.sort((a, b) => a - b)), found: recent.length === 1 ? 'your first test' : c.k + ' of your last ' + recent.length + ' tests', won: null, days: [], row: 0, rowDay: null, runs: {} });
      said.push('New drill: ' + c.sp.name + ' (missed in ' + (recent.length === 1 ? 'your first test' : c.k + ' of your last ' + recent.length + ' tests') + ').');
    });
    save('tracker-focus', fstate);
    return said.length ? ' ' + said.join(' ') : '';
  }
  // After a counted test: the test's tempo moves (three passes in a row up, two misses in a row down).
  function fClimb(key) {
    const F = fOf(key), l = testsOf(key).filter((x) => x.stage === F.stage && x.t > (F.since || 0)), i = FSTAGES.indexOf(F.stage), n = fStreak(key);
    let out = '';
    if (n >= F_RUN && i < FSTAGES.length - 1) { F.stage = FSTAGES[i + 1]; F.since = Date.now(); out = ' Passed ' + F_RUN + ' test days in a row: from tomorrow the test is ' + stName(F.stage) + '.'; }
    else if (l.length >= 2 && !fpass(l[l.length - 1]) && !fpass(l[l.length - 2]) && i > 0) { F.stage = FSTAGES[i - 1]; F.since = Date.now(); out = ' Two test days in a row under ' + F_PCT + ': from tomorrow the test is ' + stName(F.stage) + '. Get it right there, then it goes back up.'; }
    else if (n) out = ' Passed ' + n + ' of ' + F_RUN + ' days in a row ' + stName(F.stage) + '.';
    save('tracker-focus', fstate);
    return out;
  }
  function openTunes() {
    const out = [];
    let going = 0; // open and not settled: there are always two of those, while the list lasts
    PATH.forEach(([id, k]) => {
      const t = TUNES.find((x) => x.id === id), key = tkeyOf(t, k);
      if (!OPEN_ALL && !sessionsOf(key).length && going >= 2) return;
      out.push({ t, k, key });
      if (!settled(key)) going++;
    });
    return out;
  }

  /* ---------------- what a session shows ---------------- */

  // A session's notes are a flat list, four numbers a note: where it was (round, bar and beat as one number: beat 0
  // is beat 1 of bar 1 of round 1), its pitch (the half step it was taken as), how many cents it was off that (null:
  // not measured), and what became of it: 0 wrong for its beat, 1 right, 2 right but 50 to 75 cents out, 3 an approach
  // note that was never judged (the run stopped), 4 nothing was played on that beat.
  const EV = 4;
  // Everything measured in these sessions, by name. Each is { a, n, v }: a out of n, and v = a / n, where more is better.
  //   ct                every beat that was a chord tone (a beat with no note counts as not)   ct:Cm7   on one chord
  //   b1, b3            beats 1 and 3 that were a chord tone         b1:Cm7, b3:Cm7   the same on one chord
  //   ap                beat 4s a half step from the next note       ap>Cm7           the ones that lead into Cm7
  //   deg:Cm7:1         of the chord tones on beats 1 and 3 of Cm7, how many were its 3rd (0 root, 1 third, 2 fifth, 3 seventh)
  //   nr1:Cm7           of the chord tones on beat 1 of Cm7, how many were not the root (nr1: on every chord)
  //   ord:Cm7           of the bars on Cm7, how many did not use the commonest pair of notes on beats 1 and 3 (top: that pair)
  //   mix:h, mix:s, mix:d   of the approach notes that were right, how many were half steps, scale steps, fifths
  //   bal:Cm7           of the half steps into Cm7, how many came from the side used less (lo: from below, hi: from above)
  //   rng:Cm7           how far apart the lowest and the highest right note on Cm7 were (a: half steps, n: the notes
  //                     counted, x: [lowest, highest]), v: that as a share of the player's own range (see reach)
  //   in:43             of the times that pitch was played (43 = G2), how many were within 20 cents (lean: the middle one's cents)
  // The player's own range: the lowest and the highest right note in the sessions kept. A chord's range is judged
  // against it (between one and two octaves of it), so nobody is asked for notes they never play.
  let rangeMemo = null;
  function myRange() {
    const key = sessions.length + ':' + (sessions.length ? sessions[sessions.length - 1].t : 0);
    if (!rangeMemo || rangeMemo.key !== key) {
      let lo = 999, hi = 0;
      sessions.forEach((x) => { const ev = x.ev; if (ev) for (let i = 0; i < ev.length; i += EV) if (ev[i + 3] === 1 || ev[i + 3] === 2) { lo = Math.min(lo, ev[i + 1]); hi = Math.max(hi, ev[i + 1]); } });
      rangeMemo = { key, lo, hi };
    }
    return rangeMemo;
  }
  const reach = () => { const r = myRange(); return Math.max(12, Math.min(24, r.hi - r.lo)); };
  const SPANS = ['one note', 'a half step', 'a whole step', 'a minor third', 'a major third', 'a fourth', 'a tritone', 'a fifth', 'a minor sixth', 'a sixth', 'a minor seventh', 'a major seventh', 'an octave'];
  const spanName = (n) => (n <= 12 ? SPANS[n] : n < 24 ? 'an octave and ' + SPANS[n - 12] : n === 24 ? 'two octaves' : 'more than two octaves');
  function facets(tc, list) {
    const N = tc.prog.length * 4, F = {}, raw = {};
    const hit = (id, good) => { const f = F[id] = F[id] || { a: 0, n: 0 }; f.n++; if (good) f.a++; };
    const R = (id, init) => (raw[id] = raw[id] || init);
    list.forEach((s) => {
      const ev = s.ev, at = {};
      if (!ev) return;
      for (let i = 0; i < ev.length; i += EV) at[ev[i]] = i;
      for (let i = 0; i < ev.length; i += EV) {
        const pos = ev[i], midi = ev[i + 1], cents = ev[i + 2], st = ev[i + 3], slot = pos & 3, bi = pos % N, ch = chordOnT(tc, bi), ok = st === 1 || st === 2;
        if (st !== 4 && st !== 0 && cents !== null) R('in:' + midi, { c: [] }).c.push(cents);
        if (st !== 3) { const ct = st !== 4 && ch.pcs.includes(midi % 12); hit('ct', ct); hit('ct:' + ch.name, ct); } // every beat a chord tone (level 2)
        if (st !== 3 && st !== 4) { // (level 2, so that roots alone do not pass it) a new note: not the one on the beat before (another octave is new); and a 3rd or 7th
          const pj = at[pos - 1];
          if (pj !== undefined && ev[pj + 3] !== 3 && ev[pj + 3] !== 4) { hit('nw', midi !== ev[pj + 1]); hit('nw:' + ch.name, midi !== ev[pj + 1]); }
          const kk = ch.pcs.indexOf(midi % 12); hit('g37', kk === 1 || kk === 3); hit('g37:' + ch.name, kk === 1 || kk === 3); hit('g0', kk === 0); // (g0: roots, to say where the 3rds and 7ths went)
        }
        if (ok) { const g = R('rng:' + ch.name, { lo: 999, hi: 0, n: 0 }); g.lo = Math.min(g.lo, midi); g.hi = Math.max(g.hi, midi); g.n++; }
        if (slot === 0 || slot === 2) {
          hit('b' + (slot + 1), ok); hit('b' + (slot + 1) + ':' + ch.name, ok);
          const k = ch.pcs.indexOf(midi % 12);
          if (!ok || k < 0) continue;
          R('deg:' + ch.name, { k: [0, 0, 0, 0] }).k[k]++;
          if (slot === 2) continue;
          hit('nr1:' + ch.name, k !== 0); hit('nr1', k !== 0);
          const j = at[pos + 2], k3 = j === undefined ? -1 : ch.pcs.indexOf(ev[j + 1] % 12);
          if (!tc.half[bi >> 2] && k3 >= 0 && (ev[j + 3] === 1 || ev[j + 3] === 2)) { const o = R('ord:' + ch.name, { p: {} }); o.p['' + k + k3] = (o.p['' + k + k3] || 0) + 1; }
        } else if (slot === 3 && st !== 3) {
          const into = chordOnT(tc, (bi + 1) % N), j = at[pos + 1], landed = j !== undefined && (ev[j + 3] === 1 || ev[j + 3] === 2);
          const kind = landed ? apKind(midi, ev[j + 1], ch, into) : null, right = landed ? kind !== null : ok; // (judged again from the notes, so sessions from before scale steps and fifths counted go by the same rule)
          hit('ap', right); hit('ap>' + into.name, right);
          if (kind) R('mix:', { h: 0, s: 0, d: 0 })[kind]++;
          if (kind === 'h') { const b = R('bal:' + into.name, { lo: 0, hi: 0 }); if (midi < ev[j + 1]) b.lo++; else b.hi++; }
        }
      }
      // A bar's shape (level 2): the order of its four chord tones, by degree (0 root, 1 3rd, 2 5th, 3 7th), so 1-3-5-7
      // up, 7-5-3-1 down and 3-5-7-1 are three shapes. Only bars of one chord with four right chord tones.
      Object.keys(at).forEach((p0) => {
        const pos = +p0, bi = pos % N; if (pos & 3 || tc.half[bi >> 2]) return;
        const ch = chordOnT(tc, bi); let sh = '';
        for (let b = 0; b < 4 && sh !== null; b++) { const j = at[pos + b], k = j === undefined || !(ev[j + 3] === 1 || ev[j + 3] === 2) ? -1 : ch.pcs.indexOf(ev[j + 1] % 12); sh = k < 0 ? null : sh + k; }
        if (sh) { [R('shp:', { p: {} }), R('shp:' + ch.name, { p: {} })].forEach((o) => { o.p[sh] = (o.p[sh] || 0) + 1; }); } // (in all, and by chord: a chord's own shapes give its exercise)
      });
    });
    Object.keys(F).forEach((id) => { F[id].v = F[id].a / F[id].n; });
    Object.keys(raw).forEach((id) => {
      const r = raw[id], kind = id.slice(0, id.indexOf(':'));
      if (kind === 'deg') { const n = r.k.reduce((x, y) => x + y, 0); r.k.forEach((a, k) => { F[id + ':' + k] = { a, n, v: a / n }; }); }
      else if (kind === 'mix') { const n = r.h + r.s + r.d; ['h', 's', 'd'].forEach((k) => { F['mix:' + k] = { a: r[k], n, v: r[k] / n }; }); }
      else if (kind === 'bal') { const n = r.lo + r.hi, a = Math.min(r.lo, r.hi); F[id] = { a, n, v: a / n, x: r.lo >= r.hi ? 'below' : 'above' }; }
      else if (kind === 'rng') F[id] = { a: r.hi - r.lo, n: r.n, v: Math.min(1, (r.hi - r.lo) / reach()), x: [r.lo, r.hi] };
      else if (kind === 'shp') { const c = Object.values(r.p), n = c.reduce((x, y) => x + y, 0), top = Math.max(...c); F[id === 'shp:' ? 'shp' : id] = { a: n - top, n, v: 1 - top / n, x: c.length, p: r.p }; } // v: bars not in the most-used shape; x: how many shapes
      else if (kind === 'ord') { const keys = Object.keys(r.p), n = keys.reduce((x, k) => x + r.p[k], 0), top = keys.sort((x, y) => r.p[y] - r.p[x])[0]; F[id] = { a: n - r.p[top], n, v: 1 - r.p[top] / n, x: top }; }
      else { const c = r.c.slice().sort((x, y) => x - y), a = c.filter((x) => Math.abs(x) <= 20).length; F[id] = { a, n: c.length, v: a / c.length, x: c[c.length >> 1] }; }
    });
    return F;
  }
  // When one of those is a weakness, and when it is not one any more. min: how many times it has to have come up
  // before anything is said. bad: an exercise is given when v is under this. goal: the exercise is over when v has been
  // at or over this on three days running (see histOf). sev: which weaknesses come first (getting the notes right, before variety).
  const RULES = {
    ct: { min: 8, bad: 0.7, goal: 0.9, sev: 0.95 }, // (only at level 2: see LEVELS)
    b1: { min: 4, bad: 0.7, goal: 0.9, sev: 0.9 }, b3: { min: 4, bad: 0.7, goal: 0.9, sev: 0.85 }, ap: { min: 4, bad: 0.6, goal: 0.9, sev: 0.8 }, // getting the notes right: 90% (not 95%, as the listener still misreads the odd note)
    deg: { min: 8, bad: 0.06, goal: 0.12, sev: 0.6 }, nr1: { min: 6, bad: 0.25, goal: 0.4, sev: 0.55 }, in: { min: 8, bad: 0.5, goal: 0.7, sev: 0.5 },
    ord: { min: 6, bad: 0.41, goal: 0.55, sev: 0.45 }, bal: { min: 6, bad: 0.12, goal: 0.25, sev: 0.4 },
    rng: { min: 12, bad: 0.5, goal: 0.75, sev: 0.5 }, // a chord played in a tight box: under half of the player's own range (see reach), over 12 right notes or more
    mix: { min: 16, bad: 0.15, goal: 0.25, sev: 0.75 },
    shp: { min: 4, bad: 0.5, goal: 0.66, sev: 0.6 }, // (level 2) a chord played in one shape in over half its bars: Chord tones, which goes through every order // a kind of approach hardly used (the fifth is the rarest in any line: see MIX_D)
  };
  const MIX_D = { bad: 0.05, goal: 0.1 }; // the fifth: under 5% of approaches is too few, 10% is enough
  const goalOf = (w) => (w.id === 'mix:d' ? MIX_D.goal : RULES[w.kind].goal);
  const OPEN_MAX = 3; // exercises open on a tune at once (and one more for a chord's range, and one for a pitch's tuning: see review)
  // Levels (PLAN.md): what a tune is being played for. Every number above is still measured and shown, but on a tune
  // only the kinds of its level give exercises (kinds; a pitch's tuning always may), and the level is passed by its
  // checks alone. Each level keeps the one before it, except that from level 3 beat 4 is an approach note and need not
  // be a chord tone. A level is passed at a tempo when all its checks are met on three days running there (RUN, see streakAt);
  // the tune then moves up a tempo (STAGES), and at its goal tempo (target) up a level. After level 5 at the goal
  // every kind gives exercises again (levels 6 and 7, line shape and the masters' cells, are still to come).
  const LEVELS = {
    2: { name: 'Chord tones', aim: 'Every beat a chord tone, four to the bar, moving: a new note on most beats, plenty of 3rds and 7ths, and the bars in mixed shapes (up, down, skipping, from any chord tone), not one arpeggio over and over. Beat 4 does not have to lead into the next note yet. On every level: in tune, 70% of notes within 20 cents.', kinds: ['ct', 'b1', 'shp'], checks: ['ct', 'nw', 'g37', 'shp', 'in'] },
    3: { name: 'Step into the change', aim: 'Beats 1 and 3 on chord tones, and beat 4 leading into the next note.', kinds: ['b1', 'b3', 'ap'], checks: ['b1', 'b3', 'ap', 'in'] },
    4: { name: 'Both sides, every kind', aim: 'As level 3, with beat 4 coming from above and from below, by half steps, scale steps and fifths.', kinds: ['b1', 'b3', 'ap', 'mix', 'bal'], checks: ['b1', 'b3', 'ap', 'mix:h', 'mix:s', 'mix:d', 'bal', 'in'] },
    5: { name: 'Off the root', aim: 'As level 4, with beat 1 off the root a quarter of the time or more, and the 3rd and 7th on beats 1 and 3.', kinds: ['b1', 'b3', 'ap', 'mix', 'bal', 'nr1', 'deg'], checks: ['b1', 'b3', 'ap', 'mix:h', 'mix:s', 'mix:d', 'bal', 'nr1', 'deg:1', 'deg:3', 'in'] },
  };
  const TOP = 5, RUN = 3, STAGES = ['60', '80', '100', '120', '140', '160'];
  // What a check counts, its goal, and how many times it has to come up in a session for that session to count.
  // The goals are the exercises' own (RULES, MIX_D). The root on beat 1 in at most three bars in four: the research
  // puts the masters at 54% (Chambers, Carter) to 77% (Brown).
  const CHECKS = {
    ct: { label: 'Every beat a chord tone', goal: 0.9, min: 16 },
    nw: { label: 'A new note each beat', goal: 0.85, min: 16 }, // the same note again now and then is fine (the masters do it), as a habit it is not
    g37: { label: '3rds and 7ths', goal: 0.3, min: 16 },
    in: { label: 'In tune', goal: 0.7, min: 16 }, // every level (the player's instruments are fretless): notes within 20 cents, as the In tune exercise (RULES.in)
    shp: { label: 'Mixed shapes', goal: 0.66, min: 8, shapes: 4 }, // 4 shapes or more, none in over a third of the bars (min: bars) // of all beats: an arpeggio 1-3-5-7 is 50%, roots and fifths 0%
    b1: { label: 'Beat 1 a chord tone', goal: 0.9, min: 8 },
    b3: { label: 'Beat 3 a chord tone', goal: 0.9, min: 8 },
    ap: { label: 'Beat 4 leading in', goal: 0.9, min: 8 },
    'mix:h': { label: 'Half steps on beat 4', goal: 0.25, min: 16 },
    'mix:s': { label: 'Scale steps on beat 4', goal: 0.25, min: 16 },
    'mix:d': { label: 'Fifths on beat 4', goal: MIX_D.goal, min: 16 },
    bal: { label: 'Half steps from the other side', goal: 0.25, min: 8 },
    nr1: { label: 'Beat 1 off the root', goal: 0.25, min: 8 },
    'deg:1': { label: '3rds on beats 1 and 3', goal: 0.12, min: 16 },
    'deg:3': { label: '7ths on beats 1 and 3', goal: 0.12, min: 16 },
  };
  const TARGET = { bl: '160', al: '140', gs: '100' }; // a tune's goal tempo to begin with (it can be changed on the tune)
  const stageAdd = (st, n) => STAGES[Math.max(0, Math.min(STAGES.length - 1, STAGES.indexOf(st) + n))];
  // A tune's place on the levels, made the first time it is asked for. A tune opened later starts at the highest level
  // passed on any tune, one tempo under its goal; the first tunes start at level 2 at 80.
  function levelOf(key) {
    if (levels[key]) return levels[key];
    const o = tuneOf(key), target = (o && TARGET[o.t.id]) || '140', passed = Math.max(1, ...Object.values(levels).map((x) => (x.done ? TOP : x.lv - 1)));
    levels[key] = passed >= 2 ? { lv: Math.min(TOP, passed), tempo: stageAdd(target, -1), target } : { lv: 2, tempo: +target < 80 ? target : '80', target };
    save('tracker-levels', levels);
    return levels[key];
  }
  // The kinds that may give an exercise on a tune now (null: all of them).
  const kindsNow = (key) => { const L = levelOf(key); return L.done ? null : LEVELS[L.lv].kinds; };
  // A level's checks in one session: [{ id, label, goal, a, n, v, ok, few }], and whether they were all met.
  function levelCheck(s, lv) {
    const F = facets(tuneChords(s.key), [s]), sum = (pre, k) => { let a = 0, n = 0; Object.keys(F).forEach((id) => { if (id.startsWith(pre) && (k === undefined || id.endsWith(':' + k))) { a += F[id].a; n += F[id].n; } }); return { a, n }; };
    let lo = 0, hi = 0;
    Object.keys(F).forEach((id) => { if (id.startsWith('bal:')) { const f = F[id], more = f.n - f.a; lo += f.x === 'below' ? more : f.a; hi += f.x === 'below' ? f.a : more; } });
    const got = (id) => (id === 'in' ? sum('in:') : id === 'bal' ? { a: Math.min(lo, hi), n: lo + hi } : id.startsWith('deg:') ? sum('deg:', id.slice(4)) : F[id] || { a: 0, n: 0 });
    const rows = LEVELS[lv].checks.map((id) => { const c = CHECKS[id], g = got(id), v = g.n ? g.a / g.n : 0, few = g.n < c.min; return { id, label: c.label, goal: c.goal, a: g.a, n: g.n, v, x: g.x, few, ok: !few && v >= c.goal && (!c.shapes || (g.x || 0) >= c.shapes) }; });
    return { rows, ok: rows.every((r) => r.ok) };
  }
  // A level check that lost points in a session: where, in words ('' if nothing to say). F: the session's facets.
  const DEG = ['root', '3rd', '5th', '7th'], DEGN = ['1', '3', '5', '7'];
  function shapeName(sh) {
    const d = sh.split('').map(Number);
    for (const [name, base] of SHAPES) for (let r = 0; r < 4; r++) if (base.slice(r).concat(base.slice(0, r)).join('') === sh) return name + ' from the ' + DEG[d[0]] + ' (' + d.map((k) => DEGN[k]).join('-') + ')';
    return d.map((k) => DEGN[k]).join('-');
  }
  function lostWhere(r, F) {
    if (r.few) return '';
    const per = (pre, bad) => Object.keys(F).filter((id) => id.startsWith(pre + ':')).map((id) => ({ c: id.slice(pre.length + 1), a: F[id].a, n: F[id].n, bad: bad(F[id]) })).filter((x) => x.bad > 0).sort((x, y) => y.bad - x.bad).slice(0, 2);
    if (r.id === 'ct') { const l = per('ct', (f) => f.n - f.a); return l.length ? 'Most misses on ' + l.map((x) => x.c + ' (' + (x.n - x.a) + ' of ' + x.n + ' beats)').join(', ') + '.' : ''; }
    if (r.id === 'nw') { const l = per('nw', (f) => f.n - f.a); return l.length ? 'The same note again, mostly on ' + l.map((x) => x.c + ' (' + (x.n - x.a) + ' of ' + x.n + ' beats)').join(', ') + '.' : ''; }
    if (r.id === 'g37' && !r.ok) { const l = per('g37', (f) => (f.n >= 4 ? 1 - f.a / f.n : 0)); return (l.length ? 'Fewest on ' + l.map((x) => x.c + ' (' + x.a + ' of ' + x.n + ' beats)').join(', ') + '. ' : '') + (F.g0 ? 'Roots on ' + pct(F.g0.v) + ' of beats.' : ''); }
    if (r.id === 'in') { // the pitches most often out, and which way (by their middle reading)
      const l = Object.keys(F).filter((id) => id.startsWith('in:') && F[id].n - F[id].a > 0).sort((x, y) => (F[y].n - F[y].a) - (F[x].n - F[x].a)).slice(0, 3);
      return l.length ? 'Most often out: ' + l.map((id) => { const f = F[id]; return noteName(+id.slice(3)) + (Math.abs(f.x) >= 10 ? (f.x < 0 ? ' flat' : ' sharp') : '') + ' (' + (f.n - f.a) + ' of ' + f.n + ')'; }).join(', ') + '.' : '';
    }
    if (r.id === 'shp' && F.shp) {
      const p = F.shp.p, keys = Object.keys(p).sort((x, y) => p[y] - p[x]), used = (name) => keys.some((k) => shapeName(k).startsWith(name + ' '));
      const starts = [1, 2, 3].filter((k) => !keys.some((x) => +x[0] === k)).map((k) => DEG[k]), none = SHAPES.map(([n]) => n).filter((n) => !used(n));
      return keys.slice(0, 3).map((k) => shapeName(k) + ' ' + p[k] + (p[k] === 1 ? ' bar' : ' bars')).join(', ') + '.' + (none.length ? ' Not used yet: ' + none.join(', ') + '.' : '') + (starts.length ? ' No bar started on the ' + (starts.length > 1 ? starts.slice(0, -1).join(', ') + ' or ' + starts[starts.length - 1] : starts[0]) + '.' : '');
    }
    return '';
  }
  // Sessions passed out of those judged at a level and tempo on a tune, in all and today: [right, all, right today, all today].
  // [days passed, days played, sessions passed today, sessions today] at a level and tempo (days: their first session).
  const passTally = (key, lv, st) => { const l = sessionsOf(key).filter((x) => x.lv === lv && x.stage === st && !x.few), f = firstOf(l), d = l.filter((x) => x.d === today()); return [f.filter((x) => x.pass).length, f.length, d.filter((x) => x.pass).length, d.length]; };
  const tallyLine = (q, st) => (q[1] ? 'Days passed at ' + st + ': ' + q[0] + ' of ' + q[1] + (q[3] ? ' (today: ' + q[2] + ' of ' + q[3] + ' sessions).' : '.') : '');
  // A level is judged by DAYS, not sessions: playing well three times in one sitting shows less than playing well cold on
  // three days (what sticks is what is there the next day, after sleep). On each day the first session judged at a
  // level and tempo is the one that counts (s.first: the cold test); later ones that day are practice, shown but not
  // counted. Days in a row, the latest first, whose counted session passed level lv at tempo st (at most RUN); a failed
  // day starts the count again, a day not played does not.
  const firstOf = (l) => { const seen = {}; return l.filter((x) => !x.few && !seen[x.d] && (seen[x.d] = true)); };
  const daysAt = (key, lv, st) => firstOf(sessionsOf(key).filter((x) => x.lv === lv && x.stage === st));
  const streakAt = (key, lv, st) => { const l = daysAt(key, lv, st); let n = 0; while (n < l.length && l[l.length - 1 - n].pass) n++; return Math.min(RUN, n); };
  // After a session: passed on RUN days running (each day's first session) at the tune's tempo or over, it goes up a tempo, or at its goal up
  // a level (starting again two tempos under the goal). Returns what changed, in words, or ''.
  // Two sessions in a row under the level at the tune's tempo (since it last moved: L.since) bring it down a tempo; it
  // comes back up the usual way. A session too short to judge (s.few) is neither.
  function climb(s) {
    const L = levelOf(s.key), lv = L.lv;
    if (!L.done && s.lv === lv && s.stage === L.tempo && !s.pass && !s.few && L.tempo !== STAGES[0]) {
      const l = sessionsOf(s.key).filter((x) => x.lv === lv && x.stage === s.stage && x.t > (L.since || 0) && !x.few);
      if (l.length >= 2 && !l[l.length - 2].pass) { L.tempo = stageAdd(L.tempo, -1); L.since = s.t; save('tracker-levels', levels); s.drop = true; return 'Two sessions in a row under level ' + lv + ' at ' + s.stage + ', so this tune is now at ' + L.tempo + '. Pass it there on ' + RUN + ' days running and it goes back up.'; }
    }
    if (L.done || s.lv !== lv || !s.first || +s.stage < +L.tempo || streakAt(s.key, lv, s.stage) < RUN) return '';
    L.since = s.t;
    let say;
    if (+s.stage >= +L.target) {
      if (lv >= TOP) { L.done = true; say = 'Level ' + lv + ' passed at your goal tempo, ' + L.target + '. That is the last level for now: every skill on this tune can give exercises again.'; }
      else {
        L.lv = lv + 1; L.tempo = stageAdd(L.target, -2);
        (work[s.key] || []).forEach((w) => { if (!w.won && !w.parked && w.kind !== 'in' && !LEVELS[L.lv].kinds.includes(w.kind)) { w.won = s.t; w.note = 'Closed: level ' + lv + ' is passed.'; } });
        save('tracker-work', work);
        say = 'Level ' + lv + ' passed at your goal tempo, ' + L.target + '. Level ' + L.lv + ' opens: ' + LEVELS[L.lv].name + ', starting at ' + L.tempo + '.';
      }
    } else { L.tempo = stageAdd(s.stage, 1); say = 'Level ' + lv + ' passed at ' + s.stage + ', ' + RUN + ' days running. Next: the same at ' + L.tempo + '.'; }
    save('tracker-levels', levels);
    return say;
  }
  const partsOf = (id) => { const p = id.split(/[:>]/); return { id, kind: p[0], c: p[0] === 'in' ? null : p[1], k: p[0] === 'deg' ? +p[2] : null, m: p[0] === 'in' ? +p[1] : null }; };
  function weaknesses(F) {
    return Object.keys(F).map((id) => Object.assign(partsOf(id), F[id])).filter((p) => {
      const r = RULES[p.kind];
      return r && (p.c || p.m !== null) && p.n >= r.min && p.v < (p.id === 'mix:d' ? MIX_D.bad : r.bad);
    }).map((p) => { const r = RULES[p.kind]; p.sev = r.sev + (p.kind === 'deg' && (p.k === 1 || p.k === 3) ? 0.1 : 0) + 0.2 * (r.bad - p.v) / r.bad; return p; }).sort((x, y) => y.sev - x.sev);
  }
  // The ii-V, V-I or ii-V-I of this tune that a chord sits in, if it sits in one: the exercise is then played on that,
  // and otherwise on the chord alone. pref: 'into' (the chord is the one arrived at), 'three' (the ii-V-I if there is one).
  function progFor(tc, ch, pref) {
    const seq = [], found = [], is = (c, x) => c.root === x[0] && c.type === TYPES[x[1]];
    tc.prog.forEach((c, b) => [c, tc.half[b]].forEach((x) => { if (x && (!seq.length || seq[seq.length - 1].key !== x.key)) seq.push(x); }));
    seq.forEach((A, i) => {
      const B = seq[(i + 1) % seq.length], C = seq[(i + 2) % seq.length];
      for (let k = 0; k < 12; k++) [false, true].forEach((minor) => {
        const tr = trio(k, minor);
        if (is(A, tr[0]) && is(B, tr[1])) { found.push({ kind: 25, k, minor, has: [A, B] }); if (is(C, tr[2])) found.push({ kind: 251, k, minor, has: [A, B, C] }); }
        if (is(A, tr[1]) && is(B, tr[2])) found.push({ kind: 51, k, minor, has: [A, B] });
      });
    });
    const mine = found.filter((f) => f.has.some((c) => c.key === ch.key));
    const best = (pref === 'three' && mine.find((f) => f.kind === 251)) || (pref === 'into' && mine.find((f) => f.kind !== 251 && f.has[1].key === ch.key)) || mine.find((f) => f.kind !== 251);
    return best ? { kind: best.kind, k: best.k, minor: best.minor } : null;
  }
  // The exercise for a weakness: which one, where it is played, and what is changed about it.
  //   one shape in most bars of a chord (level 2): Chord tones, which goes through every order of them
  //   notes that were not chord tones (level 2): Top to bottom, on the chord's place in the tune (knowing the chord tones everywhere)
  //   a chord tone missing on beat 1, or one of the chord's notes never used: Called tones (calling the unused note most of the time)
  //   a chord tone missing on beat 3, or the same two notes every bar: Targets on 1 and 3
  //   the half step missing, or always from the same side: Approach notes
  //   the root on beat 1 nearly every time: Walking, where beat 1 may not be the root
  //   a pitch out of tune: In tune, on a chord of the tune that has it
  function drillFor(tc, p) {
    const spot = (ch) => ({ root: ch.root, t: TYPES.indexOf(ch.type), sharp: ch.sharp });
    if (p.kind === 'in') {
      const bars = (c) => tc.prog.filter((x) => x.key === c.key).length, has = chordsOf(tc).filter((c) => c.pcs.includes(p.m % 12)).sort((x, y) => bars(y) - bars(x));
      return { ex: 'intone', chord: spot(has[0] || tc.prog[0]), opt: { pitch: p.m } };
    }
    if (p.kind === 'mix') { // Approach notes on a ii–V–I of the tune (or what it has), where beat 4 has to be that kind: every bar starts on a named chord tone, so beat 4 has one note to aim at, and it is played once through
      const k = p.id.slice(4);
      let pr = null;
      chordsOf(tc).forEach((c) => { const f = progFor(tc, c, 'three'); if (f && (!pr || (f.kind === 251 && pr.kind !== 251))) pr = f; });
      return pr ? { ex: 'approach', prog: pr, opt: { ap: k } } : { ex: 'approach', chord: spot(tc.prog[0]), opt: { ap: k } };
    }
    const ch = chordsOf(tc).find((c) => c.name === p.c);
    const ex = { ct: 'sweep', shp: 'tones', b1: 'called', b3: 'targets', ap: 'approach', deg: 'called', nr1: 'walk', ord: 'targets', bal: 'approach', rng: 'called' }[p.kind]; // (rng: Called tones where the app calls the exact pitch, low, middle and high)
    const pr = progFor(tc, ch, p.kind === 'ap' || p.kind === 'bal' ? 'into' : p.kind === 'nr1' ? 'three' : 'any');
    const o = p.kind === 'deg' ? { tone: p.k, on: ch.key } : p.kind === 'nr1' ? { noRoot: true } : p.kind === 'rng' ? { oct: true } : p.kind === 'b3' ? { free: true } : {};
    return pr ? { ex, prog: pr, opt: o } : { ex, chord: spot(ch), opt: o };
  }
  // An exercise in words: [what to do, what was seen, what its number counts].
  function wText(w) {
    const tc = tuneChords(w.key), ch = w.c ? chordsOf(tc).find((c) => c.name === w.c) : null, of = w.a + ' of ' + w.n;
    if (w.kind === 'mix') {
      const k = w.id.slice(4), F = facets(tc, sessions.filter((x) => x.t === w.t)), sh = (x) => (F['mix:' + x] ? pct(F['mix:' + x].v) : '0%');
      return [{ h: 'More half steps on beat 4', s: 'More scale steps on beat 4', d: 'More fifths on beat 4' }[k], 'Of ' + w.n + ' approach notes, ' + w.a + (w.a === 1 ? ' was a ' : ' were ') + AP[k] + (w.a === 1 ? '' : 's') + ' (' + sh('h') + ' half steps, ' + sh('s') + ' scale steps, ' + sh('d') + ' fifths).', 'of approaches a ' + AP[k]];
    }
    switch (w.kind) {
      case 'shp': return ['Mixed shapes on ' + w.c, 'On ' + w.c + ', ' + (w.n - w.a) + ' of ' + w.n + ' bars were the same shape.', 'of bars not in the most-used shape'];
      case 'ct': return ['Only chord tones on ' + w.c, 'On ' + w.c + ', ' + of + ' beats were a chord tone.', 'of beats on a chord tone'];
      case 'b1': return ['Chord tone on beat 1 of ' + w.c, 'Beat 1 on ' + w.c + ' was a chord tone ' + of + ' times.', 'of beat 1s on a chord tone'];
      case 'b3': return ['Chord tone on beat 3 of ' + w.c, 'Beat 3 on ' + w.c + ' was a chord tone ' + of + ' times.', 'of beat 3s on a chord tone'];
      case 'ap': return ['Lead into ' + w.c, 'Beat 4 led into ' + w.c + ' ' + of + ' times.', 'of beat 4s leading in'];
      case 'deg': return ['Use the ' + ch.degs[w.k] + ' of ' + w.c + ' (' + ch.names[w.k] + ')', 'Of the ' + w.n + ' chord tones on beats 1 and 3 of ' + w.c + ', ' + (w.a ? w.a + (w.a > 1 ? ' were' : ' was') : 'none was') + ' its ' + ch.degs[w.k] + '.', 'of your chord tones on ' + w.c];
      case 'nr1': return ['Start ' + w.c + ' off the root', 'Beat 1 of ' + w.c + ' was the root ' + (w.n - w.a) + ' of ' + w.n + ' times.', 'of beat 1s off the root'];
      case 'ord': return ['Vary beats 1 and 3 on ' + w.c, (w.n - w.a) + ' of ' + w.n + ' bars on ' + w.c + ' went ' + ch.degs[+w.x[0]] + ' then ' + ch.degs[+w.x[1]] + '.', 'of bars with another pair'];
      case 'rng': return ['Open up ' + w.c, 'On ' + w.c + ' your notes stayed inside ' + spanName(w.a) + ', ' + noteName(w.x[0]) + ' to ' + noteName(w.x[1]) + '.', 'of your range covered on ' + w.c];
      case 'bal': return ['Come into ' + w.c + ' from both sides', 'Of ' + w.n + ' half steps into ' + w.c + ', ' + (w.n - w.a) + ' came from ' + w.x + '.', 'from the other side'];
      default: return [noteName(w.m) + ' in tune', noteName(w.m) + ' was within 20 cents ' + of + ' times' + (Math.abs(w.x) >= 8 ? ', mostly ' + (w.x > 0 ? 'sharp' : 'flat') : '') + '.', 'within 20 cents'];
    }
  }
  // Where an exercise is played, in words: 'Called tones on B♭ major ii–V'.
  // What an exercise changes about its page. A beat-3 exercise is Targets on 1 and 3 played as Walking (free): also
  // for one saved before that, whose drill has no 'free'.
  const optOf = (w) => (w.kind === 'b3' ? Object.assign({}, w.drill.opt, { free: true }) : w.drill.opt || {});
  function drillName(w) {
    const d = Object.assign({}, w.drill, { opt: optOf(w) }), ex = EXERCISES.find((e) => e.id === d.ex);
    return ex.label + (d.opt.free ? ', played as Walking,' : '') + (d.opt.oct ? ', the exact pitch called,' : '') + (d.opt.noRoot ? ', no root on beat 1,' : '') + (d.opt.ap ? ', beat 4 ' + (d.opt.ap === 'd' ? 'the fifth above' : 'a ' + AP[d.opt.ap] + ' away') + ',' : '') + ' on ' + (d.prog ? keyLabel(d.prog.k, d.prog.minor) + ' ' + pname(d.prog.kind, d.prog.minor) : chordOf(d.chord.root, TYPES[d.chord.t], d.chord.sharp).name) + (w.at ? ', at ' + w.at : '');
  }
  const pct = (v) => Math.round(v * 100) + '%';
  // An exercise's number in one session, or null when the session has too little of it to say.
  const valueAt = (w, s) => { const f = facets(tuneChords(w.key), [s])[w.id]; return f && f.n >= Math.max(3, RULES[w.kind].min / 2) ? f.v : null; };
  // Its number in each session since it was given, on the same tune at the same tempo.
  // An exercise's number on the tune since it was found: one per day, from that day's first session that measured it
  // (the cold test, as for levels), so that it is fixed only when it shows on three different days.
  const histOf = (w) => { const seen = {}; return sessions.filter((x) => x.key === w.key && x.stage === w.stage && x.t > w.t && x.ev).map((x) => [x.d, valueAt(w, x)]).filter(([d, v]) => v !== null && !seen[d] && (seen[d] = true)).map(([, v]) => v); };
  const streakOf = (w) => { const h = histOf(w), g = goalOf(w); let n = 0; while (n < h.length && h[h.length - 1 - n] >= g) n++; return Math.min(3, n); };
  // After a session on a tune: close the exercises whose number has held on three days, and give new ones for
  // the weakest things in this session, up to OPEN_MAX open at once and no two on the same chord at a time.
  // An exercise that is being done but is not showing on the tune. Looked at each time it has been passed on four
  // more days (STUCK_DAYS) with the tune played since. Moved a quarter of the way to its goal or more: it stays as it
  // is. Otherwise it is brought closer to the tune, one step each time: onto the ii–V–I the chord sits in, then at the
  // tune's own tempo. With no step left it is set aside (parked), so that it holds up neither the next weakness nor
  // the next tune; it comes back once, later (see review).
  const STUCK_DAYS = 4;
  function stuck(w, s) {
    const h = histOf(w), mark = w.mark || 0;
    if (w.days.length - mark < STUCK_DAYS || !h.length) return;
    const v = h[h.length - 1], g = goalOf(w), ref = w.ref === undefined ? w.base : w.ref;
    w.mark = w.days.length;
    if (v >= g) return;
    if (v - ref >= Math.max(0.05, 0.25 * (g - w.base))) { w.ref = v; return; }
    const tc = tuneChords(w.key), ch = w.c ? chordsOf(tc).find((c) => c.name === w.c) : null, d = w.drill;
    const three = ch && w.kind !== 'in' && !(d.prog && d.prog.kind === 251) ? progFor(tc, ch, 'three') : null;
    if (three && three.kind === 251) { w.drill = { ex: d.ex, prog: three, opt: d.opt }; w.note = 'No change on the tune after ' + STUCK_DAYS + ' days of this, so it is now on the whole ii–V–I.'; }
    else if (w.stage !== 's' && !w.at) { w.at = w.stage; w.note = 'No change on the tune yet, so it now counts only at ' + w.stage + ', the tempo you play the tune at.'; }
    else { w.parked = s.t; w.note = ''; }
  }
  // An exercise that will not pass: failed on three days with no pass between. It is made easier once: the chord alone
  // in place of the progression. After that the advice is to play it Stepped.
  function tooHard(w) {
    if ((w.fails || []).length < 3) return;
    const ch = w.c ? chordsOf(tuneChords(w.key)).find((c) => c.name === w.c) : null;
    w.fails = [];
    if (w.drill.prog && ch) { w.drill = { ex: w.drill.ex, chord: { root: ch.root, t: TYPES.indexOf(ch.type), sharp: ch.sharp }, opt: w.drill.opt }; w.at = null; w.note = 'It was not passing, so it is now on ' + ch.name + ' alone.'; }
    else w.note = 'Still not passing. Study it in Stepped first (no tempo, one note at a time; it does not count), then play it in Real-Time.';
  }
  function review(s) {
    const tc = tuneChords(s.key), list = work[s.key] = work[s.key] || [], out = { won: [], fresh: [] }, allow = kindsNow(s.key);
    list.forEach((w) => { if (!w.won && w.stage === s.stage && streakOf(w) === 3) { w.won = s.t; out.won.push(w); } });
    if (s.bars >= tc.prog.length * 2) { // two times round or more: enough to go by
      const F = facets(tc, [s]), pool = facets(tc, sessions.filter((x) => x.key === s.key && x.stage === s.stage && x.ev).slice(-3)); // (a pitch comes up less often than a chord: three sessions together)
      Object.keys(F).forEach((id) => { if (id.startsWith('in:')) delete F[id]; });
      Object.keys(pool).forEach((id) => { if (id.startsWith('in:')) F[id] = pool[id]; });
      weaknesses(F).forEach((p) => {
        const open = list.filter((w) => !w.won && !w.parked);
        const own = (k) => k === 'rng' || k === 'in'; // a chord's range and a pitch's tuning each have a place of their own, over the three: the wrong notes and the variety would otherwise always come first (one of each at a time: see the two lines below)
        if ((!own(p.kind) && open.filter((w) => !own(w.kind)).length >= OPEN_MAX) || list.some((w) => w.id === p.id && (!w.won || w.won === s.t))) return;
        if (open.some((w) => (p.kind === 'mix' ? w.kind === 'mix' : p.c ? w.c === p.c : w.kind === 'in'))) return;
        if (p.kind === 'rng' && open.some((w) => w.kind === 'rng')) return; // one chord's range at a time
        if (allow && p.kind !== 'in' && !allow.includes(p.kind)) return; // not a skill of the tune's level
        const w = { id: p.id, kind: p.kind, c: p.c, k: p.k, m: p.m, key: s.key, stage: s.stage, t: s.t, base: p.v, a: p.a, n: p.n, x: p.x, drill: drillFor(tc, p), days: [] };
        list.push(w); out.fresh.push(w);
      });
    }
    list.forEach((w) => { if (!w.won && !w.parked && w.stage === s.stage) stuck(w, s); });
    // One that was set aside comes back, once, when there is room for it and it has rested two weeks.
    const back = list.find((w) => w.parked && !w.back && s.t - w.parked > 14 * 864e5);
    if (back && list.filter((w) => !w.won && !w.parked).length < OPEN_MAX) { back.parked = 0; back.back = true; back.mark = back.days.length; back.note = 'Back after a rest.'; }
    save('tracker-work', work);
    return out;
  }
  // What went well in a session, as sentences. Every one of them is a count from the session itself.
  function strengths(s) {
    const tc = tuneChords(s.key), F = facets(tc, [s]), chs = chordsOf(tc), out = [], f1 = F.b1, f3 = F.b3, fa = F.ap;
    const names = (l) => (l.length > 1 ? l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1] : l[0]);
    const prev = sessions.filter((x) => x.key === s.key && x.stage === s.stage && x.t < s.t);
    if (prev.length >= 2 && s.acc > Math.max(...prev.map((x) => x.acc))) out.push('Your best session yet on this tune at this tempo: ' + s.acc + '% of bars right.');
    if (f1 && f1.n >= 8 && f1.v >= 0.85) out.push('Beat 1 was a chord tone ' + f1.a + ' of ' + f1.n + ' times (' + pct(f1.v) + ').');
    if (f3 && f3.n >= 8 && f3.v >= 0.85) out.push('Beat 3 was a chord tone ' + f3.a + ' of ' + f3.n + ' times (' + pct(f3.v) + ').');
    if (fa && fa.n >= 8 && fa.v >= 0.75) out.push('Beat 4 led into the next note ' + fa.a + ' of ' + fa.n + ' times (' + pct(fa.v) + ').');
    const mh = F['mix:h'], ms = F['mix:s'], md = F['mix:d'];
    if (mh && mh.n >= 16 && mh.v >= 0.25 && ms.v >= 0.25 && md.v >= MIX_D.goal) out.push('You mixed your approaches: ' + mh.a + ' half steps, ' + ms.a + ' scale steps and ' + md.a + ' fifths.');
    const clean = chs.filter((c) => { const a = F['b1:' + c.name], b = F['b3:' + c.name]; return a && b && a.n >= 3 && a.v === 1 && b.v === 1; });
    if (clean.length && clean.length < chs.length) out.push('Every beat 1 and beat 3 on ' + names(clean.map((c) => c.name)) + ' was a chord tone.');
    const sure = chs.filter((c) => { const f = F['ap>' + c.name]; return f && f.n >= 4 && f.v === 1; });
    if (sure.length && !(fa && fa.v === 1)) out.push('Every beat 4 into ' + names(sure.map((c) => c.name)) + ' led in.');
    const all4 = chs.filter((c) => [0, 1, 2, 3].every((k) => { const f = F['deg:' + c.name + ':' + k]; return f && f.n >= 8 && f.v >= 0.1; }));
    if (all4.length) out.push('You used all four chord tones on ' + names(all4.map((c) => c.name)) + '.');
    const wide = chs.filter((c) => { const f = F['rng:' + c.name]; return f && f.n >= 12 && f.v >= 0.75; }).sort((x, y) => F['rng:' + y.name].a - F['rng:' + x.name].a).slice(0, 2);
    if (wide.length) out.push('You moved over the fingerboard on ' + names(wide.map((c) => c.name + ' (' + noteName(F['rng:' + c.name].x[0]) + ' to ' + noteName(F['rng:' + c.name].x[1]) + ')')) + '.');
    const off = chs.filter((c) => { const f = F['nr1:' + c.name]; return f && f.n >= 4 && f.v >= 0.5; });
    if (off.length) out.push('Beat 1 was off the root at least half the time on ' + names(off.map((c) => c.name)) + '.');
    let lo = 0, hi = 0;
    Object.keys(F).forEach((id) => { if (id.startsWith('bal:')) { const f = F[id], more = f.n - f.a; lo += f.x === 'below' ? more : f.a; hi += f.x === 'below' ? f.a : more; } });
    if (lo + hi >= 8 && Math.min(lo, hi) / (lo + hi) >= 0.3) out.push('Your half steps came from both sides: ' + lo + ' from below and ' + hi + ' from above.');
    const tuned = Object.keys(F).filter((id) => id.startsWith('in:') && F[id].n >= 5 && F[id].v >= 0.85).sort((x, y) => F[y].n - F[x].n).slice(0, 5);
    if (tuned.length) out.push('In tune nearly every time: ' + names(tuned.map((id) => noteName(+id.slice(3)) + ' (' + F[id].a + ' of ' + F[id].n + ')')) + '.');
    const avg = (f) => { const v = prev.slice(-7).map(f).filter((x) => x !== null && x !== undefined); return v.length ? v.reduce((x, y) => x + y, 0) / v.length : null; };
    const wasA = avg((x) => x.acc), wasT = avg((x) => x.tune);
    if (wasA !== null && s.acc - wasA >= 5) out.push('Bars right is up to ' + s.acc + '%, from ' + Math.round(wasA) + '% over your last sessions.');
    if (wasT !== null && s.tune !== null && s.tune - wasT >= 5) out.push('Notes in tune is up to ' + s.tune + '%, from ' + Math.round(wasT) + '%.');
    if (!out.length) { // a hard session still has a best part
      const best = chs.map((c) => ({ c, f: F['b1:' + c.name] })).filter((o) => o.f && o.f.n >= 3).sort((x, y) => y.f.v - x.f.v)[0];
      if (best && best.f.a) out.push('Your steadiest chord was ' + best.c.name + ': beat 1 was a chord tone ' + best.f.a + ' of ' + best.f.n + ' times.');
      out.push('You kept going for ' + s.bars + ' bars. This session is now the one the next is measured against.');
    }
    return out.slice(0, 7);
  }

  // A saved key ('called:p25-maj-10', 'walk:pt-al-10', 'intone:7-7') as words: the exercise and what it was played on.
  function keyName(key) {
    const i = key.indexOf(':'), p = key.slice(0, i), rest = key.slice(i + 1), j = rest.indexOf('-'), a = rest.slice(0, j), b = rest.slice(j + 1);
    const ex = EXERCISES.find((e) => pre(e.id) === p), type = TYPES.find((t) => t.id === b), m = /^p(25|51|251)-(maj|min)-(\d+)$/.exec(rest), tu = tuneOf(rest), label = ex ? ex.label : p;
    const pm = /^fp-(pt-\w+-\d+)$/.exec(rest), pt = pm && tuneOf(pm[1]); if (pt) return 'Free play (' + tname(pt.t, pt.k) + ')';
    const qm = /^cq-(\w+)$/.exec(rest); if (qm && exDef(qm[1])) return 'Custom quiz: ' + exDef(qm[1]).name;
    const xm = /^tx-(pt-\w+-\d+)-(\w+)$/.exec(rest), xt = xm && tuneOf(xm[1]);
    if (xt && exDef(xm[2])) return exDef(xm[2]).name + ' (' + tname(xt.t, xt.k) + ')';
    const fm = /^f([td])-(pt-\w+-\d+)(?:-(.+))?$/.exec(rest), ft = fm && tuneOf(fm[2]);
    if (ft) { const sp = fm[3] && spotById(fm[2], fm[3]); return fm[1] === 't' ? 'Top to bottom test, ' + tname(ft.t, ft.k) : 'Top to bottom drill, ' + (sp ? sp.name : fm[3]) + ' (' + tname(ft.t, ft.k) + ')'; }
    if (tu) return tname(tu.t, tu.k);
    if (m) return label + ' on ' + keyLabel(+m[3], m[2] === 'min') + ' ' + pname(+m[1], m[2] === 'min');
    return label + ' on ' + (type ? rootName(+a, type) + type.label : rest);
  }
  const LOGO = '<img class="logo" src="icon-192.png" alt="Changes">';
  let toastT = 0;
  function toast(text) {
    $('toast').textContent = text; $('toast').hidden = false;
    clearTimeout(toastT); toastT = setTimeout(() => { $('toast').hidden = true; }, 6000);
  }
  let latency = load('tracker-latency', null);   // seconds from a scheduled beat to that beat's note arriving at the input

  /* ---------------- chords ---------------- */

  const LETTERS = 'CDEFGAB', NATURAL = [0, 2, 4, 5, 7, 9, 11];
  // Chord tones spelled in thirds from the root's letter; a double flat falls back to the plain name.
  function spell(root, type, sharp) { // sharp: the root is spelled as a sharp (F♯, not G♭), and the chord follows
    const li = LETTERS.indexOf((sharp ? SHARPS : ROOTS)[root][0]);
    return type.iv.map((iv, k) => {
      const l = (li + (type.st ? type.st[k] : 2 * k)) % 7, pc = (root + iv) % 12, d = ((pc - NATURAL[l] + 18) % 12) - 6;
      return Math.abs(d) > 1 ? ROOTS[pc] : LETTERS[l] + (d < 0 ? '♭' : d > 0 ? '♯' : '');
    });
  }
  // Every one of the twelve notes as this chord names it. The notes of its scale (the bebop scale: the chord's scale
  // and its passing note) take the letter of their degree, so the 7 of G7 is F♯ and not G♭. The notes outside it
  // are sharps when the chord's own tones are spelled with sharps, flats otherwise.
  function scaleOf(root, type, names) {
    const li = LETTERS.indexOf(names[0][0]), sc = BEBOP[type.id]; // (the root's letter, as the chord spells it)
    const out = (names.some((n) => n.includes('♯')) && !names.some((n) => n.includes('♭')) ? SHARPS : ROOTS).slice(), inside = out.map(() => false);
    sc[0].forEach((off, n) => {
      const l = (li + +sc[1][n].replace(/♭/g, '') - 1) % 7, pc = (root + off) % 12, d = ((pc - NATURAL[l] + 18) % 12) - 6;
      out[pc] = Math.abs(d) > 1 ? ROOTS[pc] : LETTERS[l] + (d < 0 ? '♭' : d > 0 ? '♯' : '');
      inside[pc] = true;
    });
    type.iv.forEach((iv, k) => { out[(root + iv) % 12] = names[k]; inside[(root + iv) % 12] = true; });
    return { name: out, inside };
  }

  /* ---------------- start screen ---------------- */

  // The home page is the tunes that are open, each with the exercises it has been given. Nothing else is on it: a
  // chord or a progression only has a page while an exercise is played on it.
  // A tune's level in a line: 'Level 3 · Step into the change · at 80, goal 140 · 1 of 3'.
  const levelLine = (key) => { const L = levelOf(key), n = streakAt(key, L.lv, L.tempo); return L.done ? 'Level ' + TOP + ' done at ' + L.target + ' · more levels to come' : 'Level ' + L.lv + ' · ' + LEVELS[L.lv].name + ' · at ' + L.tempo + ', goal ' + L.target + (n ? ' · passed ' + n + ' of ' + RUN + ' days' : ''); };
  const playTune = (o) => {
    const last = sessionsOf(o.key).slice(-1)[0];
    if (last && last.stage === 's') prefs.mode = 'step'; else prefs.mode = 'rt';
    prefs.tempo = levelOf(o.key).tempo; save('tracker-prefs', prefs); // the tempo its level is being played at
    history.pushState({ chord: 1 }, '');
    openTune(o.t, o.k);
  };
  // Open the page an exercise is played on. ret: the tune to go back to (from its report), or nothing (from the home page).
  function openDrill(w, ret) {
    const d = w.drill, extra = { exId: d.ex, opt: optOf(w), work: w, ret: ret || null };
    if (w.tempo) { prefs.tempo = w.tempo; prefs.mode = 'rt'; save('tracker-prefs', prefs); } // brought down a tempo after two misses (see record)
    if (ret) history.replaceState({ chord: 1 }, ''); else history.pushState({ chord: 1 }, '');
    if (d.prog) openProg(d.prog.k, d.prog.minor, d.prog.kind, extra); else openChord(d.chord.root, TYPES[d.chord.t], d.chord.sharp, extra);
  }
  const lastValue = (w) => { const h = histOf(w); return h.length ? h[h.length - 1] : w.base; };
  function spark(v) {
    const W = 84, H = 30, lo = Math.min(...v), hi = Math.max(...v), span = Math.max(10, hi - lo), X = (i) => Math.round((4 + (W - 8) * i / (v.length - 1)) * 10) / 10, Y = (x) => Math.round((H - 5 - (H - 10) * (x - lo) / span) * 10) / 10;
    return '<svg class="spark" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true"><polyline points="' + v.map((x, i) => X(i) + ',' + Y(x)).join(' ') + '" fill="none" stroke="#6ea0ff" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><circle cx="' + X(v.length - 1) + '" cy="' + Y(v[v.length - 1]) + '" r="3" fill="#fff"/></svg>';
  }
  // One exercise as a button: what to do, where it is played, and its number when it was given and now.
  function workRow(w, ret) {
    const b = el('button', 'work'), h = histOf(w), g = goalOf(w), did = w.days.includes(today()), top = el('span', 'work-top');
    top.append(el('b', '', wText(w)[0]));
    if (did) top.append(el('i', 'work-done', '✓ today'));
    b.append(top, el('span', 'work-where', drillName(w)));
    b.append(el('span', 'work-val', pct(w.base) + ' when found' + (h.length ? ' → ' + pct(h[h.length - 1]) + ' last time' : '') + ' · goal ' + pct(g) + (streakOf(w) ? ' · held ' + streakOf(w) + ' of 3 days' : '')));
    const rl = runsLine(w); if (rl || w.tempo) b.append(el('span', 'work-runs', [rl, w.tempo ? 'at ' + w.tempo + ' for now (back up to ' + w.up + ')' : ''].filter(Boolean).join(' · ')));
    if (w.note) b.append(el('span', 'work-note', w.note));
    b.onclick = () => { if (ret) $('report').hidden = true; openDrill(w, ret); };
    return b;
  }
  // Top to bottom first: the home page while FOCUS was on (EXLIST took over).
  let fFirst = false;
  function renderFocus() {
    if (!fFirst) { fFirst = true; focusTunes().forEach((o) => { if (testsOf(o.key).length === 1) fSpots(o.key); }); } // a first test from before drills opened on one
    const box = $('tunes'), ts = focusTunes();
    const goTest = (o) => () => { history.pushState({ chord: 1 }, ''); openTest(o); }, goDrill = (o, d) => () => { history.pushState({ chord: 1 }, ''); openFDrill(o.key, d); };
    box.textContent = '';
    ts.forEach((o) => {
      const F = fOf(o.key), mine = testsOf(o.key), tt = testToday(o.key), sec = el('section', 'tune'), head = el('button', 'tune-head'), text = el('span', 'tune-text'), n = fStreak(o.key);
      const tc = tuneChords(o.key), st = tt ? null : pickStart(chordOnT(tc, 0), o.key + '|' + today());
      text.append(el('b', '', tname(o.t, o.k)), el('span', 'tune-lv', 'Test ' + stName(F.stage) + (n ? ' · passed ' + n + ' of ' + F_RUN + ' days in a row' : ' · pass it ' + F_RUN + ' days in a row to move up')));
      text.append(el('span', '', tt ? 'Today: ' + tt.ok + ' of ' + tt.n + ' notes (' + Math.round(tt.ok / tt.n * 100) + '%)' + (fpass(tt) ? ' ✓' : '') + (tt.tn === null ? '' : ' · in tune ' + tt.tn + '%') : 'Today\u2019s test: ' + startLine(st, chordOnT(tc, 0))));
      head.append(text);
      if (mine.length > 1) head.insertAdjacentHTML('beforeend', spark(mine.slice(-12).map((x) => Math.round(x.ok / x.n * 100))));
      head.onclick = goTest(o);
      const row = el('div', 'tune-row'), sb = el('button', 'tune-fold');
      sb.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4v16h16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M7.5 15.5l4-4 3 2.5 4.5-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      sb.setAttribute('aria-label', 'Stats for ' + tname(o.t, o.k)); sb.onclick = () => { $('progress').hidden = false; pstack = []; pushView({ kind: 'ftune', key: o.key }); };
      row.append(head, sb); sec.append(row);
      const ds = openDrills(o.key);
      if (!tt && ds.length) sec.append(el('p', 'tune-note', 'Drills open after today\u2019s test, so that the test is cold.'));
      if (!mine.length) sec.append(el('p', 'tune-note', 'No test yet. Your first one is the baseline: just play it.'));
      else if (!ds.length) sec.append(el('p', 'tune-note', mine.length === 1
        ? 'No drill open: nothing was missed in your first test.'
        : 'No drill open: no chord or change was missed in ' + F_TWICE + ' of your last ' + Math.min(F_LOOK, mine.length) + ' tests.'));
      ds.forEach((d) => {
        const sp = spotById(o.key, d.id); if (!sp) return;
        const b = el('button', 'work'), top = el('span', 'work-top'), r = (d.runs || {})[today()];
        top.append(el('b', '', sp.name)); if (d.days.includes(today())) top.append(el('i', 'work-done', '✓ today'));
        b.append(top, el('span', 'work-where', 'Called tones, rests on 2 and 3 · from ' + d.where + ' · missed in ' + d.found), el('span', 'work-val', (d.days.length ? 'Done on ' + d.days.length + (d.days.length === 1 ? ' day' : ' days') : 'Not done yet') + (r ? ' · clean today: ' + r[0] + ' of ' + r[1] : '') + ' · closes when the test is clean here ' + F_RUN + ' times running'));
        if (!tt) { b.disabled = true; b.classList.add('locked'); } else b.onclick = goDrill(o, d);
        sec.append(b);
      });
      box.append(sec);
    });
    box.append(el('p', 'tune-locked', 'Levels, the masters\u2019 cells and the other exercises are on hold while you work on Top to bottom. Your progress on them is kept.'));
  }
  // The home page (29 Dec 2026, the player's design): every tune by name and key, a box to filter them by name, a pin on
  // each to keep it at the top (prefs.pins), and Progress. What was passed on a tune is on the tune's own page only.
  // The first tunes were the whole list until then, so they start out pinned.
  const PIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3.5h8l-1 6.5 3 3.5H6L9 10z" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M12 13.5v7" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>';
  const keyShort = (o) => (o.t.minor ? kroot(REL(o.k), true) + 'm' : ROOTS[o.k]);
  const beatsNo = (o) => (o.t.sb && o.t.sb.beats !== 4 ? o.t.sb.beats : 0); // a tune not in 4/4: the exercises cannot play it yet
  let homeAt = 0; // how far down the list was, for coming back to it
  function sbLine() { // the songbook's own line, under the list
    let box = $('sb-line'); if (!box) return;
    box.textContent = '';
    if (sbBusy) { box.append(el('p', '', sbBusy)); return; }
    const n = songbook ? songbook.tunes.length : 0, id = window.RP.songbook.clientId(), b = el('button', '', n ? 'Update' : 'Open the songbook');
    box.append(el('p', '', (sbSaid ? sbSaid + ' ' : '') + (n ? n + ' songbook tunes, last read from Google Drive ' + new Date(songbook.at).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) + '. Update after you change one there.' : 'Adds the tunes of your songbook in Google Drive to this list. They are kept on this device, so they open without a connection too.')));
    if (id) b.onclick = () => sbUpdate();
    else {
      const inp = el('input'); inp.type = 'text'; inp.autocomplete = 'off'; inp.placeholder = 'Google client ID'; inp.setAttribute('aria-label', 'Google client ID');
      box.append(el('p', '', 'It needs the Google client ID that Slowdowner uses. If Slowdowner is set up in this browser, it is found by itself.'), inp);
      b.onclick = () => { if (inp.value.trim()) sbUpdate(inp.value.trim()); else inp.focus(); };
    }
    box.append(b);
  }
  function renderSongs() {
    const box = $('tunes'), want = plain($('song-filter').value).trim(), all = focusTunes().concat(sbTunes), pins = prefs.pins, on = (o) => pins.includes(o.key);
    const byName = (a, b) => plain(tuneName(a)).localeCompare(plain(tuneName(b))), l = all.filter((o) => plain(tuneName(o)).replace(/ /g, '').includes(want.replace(/ /g, ''))).sort((a, b) => on(b) - on(a) || byName(a, b));
    box.textContent = '';
    l.forEach((o, i) => {
      const row = el('div', 'song' + (on(o) ? ' pinned' : '') + (on(o) && l[i + 1] && !on(l[i + 1]) ? ' last' : '')), go = el('button', 'song-open'), pin = el('button', 'song-pin'), odd = beatsNo(o);
      go.append(el('b', '', tuneName(o)), el('span', '', (odd ? odd + '/4 · ' : '') + keyShort(o)));
      go.classList.toggle('odd', !!odd);
      go.onclick = () => {
        if (odd) { toast(tuneName(o) + ' is in ' + odd + '/4. The exercises only know 4/4 so far.'); return; }
        homeAt = box.scrollTop; $('song-filter').blur(); history.pushState({ tune: 1 }, ''); homeTune = o.key; renderHome(); box.scrollTop = 0;
      };
      pin.innerHTML = PIN; pin.setAttribute('aria-pressed', on(o)); pin.setAttribute('aria-label', 'Pin ' + tuneName(o) + ' to the top'); pin.title = on(o) ? 'Unpin' : 'Pin to the top';
      pin.onclick = () => { const at = box.scrollTop; prefs.pins = on(o) ? pins.filter((x) => x !== o.key) : pins.concat(o.key); save('tracker-prefs', prefs); renderSongs(); box.scrollTop = at; };
      row.append(go, pin); box.append(row);
    });
    if (!l.length) box.append(el('p', 'tune-locked', 'No song has “' + $('song-filter').value.trim() + '” in its name.'));
    if (!want || !songbook) { const sb = el('div'); sb.id = 'sb-line'; box.append(sb); sbLine(); }
  }
  // An exercise's card on a tune's page: two bars of what its line looks like (1 Jan 2027, the player's ask), always on
  // Cm7 | F7 (and, where the line leads on, the first note of B♭△7) so that the cards can be compared. E.demo has a bar a list of four beats: [note, octave as it sounds, the
  // number under it (0: the any-note sign)] or null for a rest. Drawn with the page's own score (score.js).
  // E.links: runs of beats (bar * 4 + beat) drawn in blue and joined by a line, to show what leads where; E.cap says it in words.
  const DEMO_CH = ['Cm7', 'F7', 'B♭△7'], DEMO_TAIL = 46, DEMO_TOP = 50;
  function demoOf(E, width) {

    const tail = E.demo.length > 2 ? DEMO_TAIL : 0, hot = (E.links || []).flat();
    const S = window.RP.score, box = el('span', 'ex-demo'), w = Math.min(300 + tail, width), each = (w - S.CLEF - tail) / 2, mid = MID_SVG.replace(/^<svg[^>]*>|<\/svg>$/g, '');
    const names = el('span', 'ex-demo-ch'), bars = el('span', 'ex-demo-bars');
    E.demo.forEach((bar, b) => {
      const bw = b > 1 ? tail : each + (b ? 0 : S.CLEF), n = el('i', '', DEMO_CH[b]); n.style.width = bw + 'px'; n.style.paddingLeft = (b ? 6 : S.CLEF + 6) + 'px'; names.append(n);
      const beats = bar.map((x, j) => (x ? { at: (j + 0.5) / bar.length, cls: hot.includes(b * 4 + j) ? 'hl' : 'free', notes: [{ name: x[0], oct: x[1] }], low: [x[2] ? { text: x[2], cls: 'deg' } : { svg: mid, cls: 'gh' }] } : { at: (j + 0.5) / bar.length, rest: true }));
      bars.insertAdjacentHTML('beforeend', S.bar({ w: bw, clef: !b, end: b === E.demo.length - 1, top: DEMO_TOP, rows: 1, beats }));
    });
    // The lines between linked notes, on a layer over the bars. A note's place is worked out as score.js does it
    // (a stave space is 7.2, its top line step 26, a beat at 7 + at * (width - 9) after the clef).
    if (E.links) {
      const at = (i) => { const b = i >> 2, j = i & 3, x = E.demo[b][j], bw = b > 1 ? tail : each + (b ? 0 : S.CLEF), x0 = b ? 0 : S.CLEF, left = b ? S.CLEF + each * b : 0; return { x: left + x0 + 7 + (j + 0.5) / E.demo[b].length * (bw - x0 - 9), y: 20 + (26 - S.read(x[0], x[1]).step) * 3.6, acc: x[0].length > 1 }; };
      let d = '';
      E.links.forEach((l) => l.slice(1).forEach((i, k) => { const p = at(l[k]), q = at(i), gap = q.acc ? 14 : 7; d += 'M' + (p.x + 7).toFixed(1) + ' ' + p.y.toFixed(1) + 'L' + (q.x - gap).toFixed(1) + ' ' + q.y.toFixed(1); }));
      bars.insertAdjacentHTML('beforeend', '<svg class="ex-demo-ln" width="' + w + '" height="75" viewBox="0 0 ' + w + ' 75" aria-hidden="true"><path d="' + d + '"/></svg>');
    }
    box.append(names, bars);
    if (E.cap) box.append(el('span', 'ex-demo-cap', E.cap));
    return box;
  }
  // What each beat takes (1 Jan 2027, the player's ask): the first thing on the home page's (i) page. Each way a beat can be
  // right has a line of its own on Cm7 | F7 into B♭△7, drawn as the cards' examples are (demoOf), with the note in
  // question in blue. [title, what it says, bars, the beats in blue, who takes it]
  const BEAT_A = [[['C', 2, '1'], ['D', 2, '2'], ['E♭', 2, '♭3'], ['E', 2, '½']], [['F', 2, '1'], ['C', 3, '5'], ['A', 2, '3'], ['B', 2, '½']], [['B♭', 2, '1']]];
  const BEAT_INFO = [
    ['Beat 1', [
      ['A chord tone', 'The 1, 3, 5 or 7 of the chord. In Landmarks the first one is written in and you choose the rest, above or below the last one as the arrow says. In Ways in, Run-up and Enclosing the app names it. In Free play it is any of them.', BEAT_A, [[0], [4], [8]]]]],
    ['Beat 2', [
      ['A note between beats 1 and 3', 'Any note, in the scale or not, that lies between them: here D, between C and E♭.', BEAT_A, [[1]]],
      ['Or any chord tone', 'From wherever it lies, beyond beat 3 too: here C, the 5 of F7, above the A on beat 3.', BEAT_A, [[5]]]]],
    ['Beat 3', [
      ['A chord tone', 'Any chord tone: here E♭, then A. In Run-up and Enclosing it is on the side the triangle says, a fifth or less from the next beat 1.', BEAT_A, [[2], [6]]],
      ['The next beat 1 itself', 'When both chords have the note: here E♭, the ♭3 of Cm7 and the ♭7 of F7. Free play takes it as the chord tone it is. Run-up and Enclosing do not: they ask for a note beside it.', [[['C', 2, '1'], ['G', 2, '5'], ['E♭', 2, '♭3'], ['D', 2, '½']], [['E♭', 2, '♭7'], ['F', 2, '1'], ['A', 2, '3'], ['B', 2, '½']], [['B♭', 2, '1']]], [[2], [4]]],
      ['A run in, marked W', 'A note outside the chord, a whole step from the next beat 1, if beat 4 is then the half step between them: here B, B♭, A. In Run-up and Free play.', [[['C', 2, '1'], ['E♭', 2, '♭3'], ['B', 2, 'W'], ['B♭', 2, '½']], [['A', 2, '3'], ['F', 2, '1'], ['C', 3, '5'], ['B', 2, '½']], [['B♭', 2, '1']]], [[2, 3, 4]]],
      ['A tight enclosure, marked ½ or W', 'A note outside the chord, a half or whole step from the next beat 1, if beat 4 is then on its other side: here F♯ above and E below, into F, then B above and A below, into B♭. In Enclosing and Free play.', [[['C', 2, '1'], ['E♭', 2, '♭3'], ['F♯', 2, '½'], ['E', 2, '½']], [['F', 2, '1'], ['C', 3, '5'], ['B', 2, '½'], ['A', 2, '½']], [['B♭', 2, '1']]], [[2, 3, 4], [6, 7, 8]]]]],
    ['Beat 4', [
      ['A half step below the next beat 1', 'Here E into F.', BEAT_A, [[3, 4]]],
      ['Or a half step above it', 'Here B into B♭.', BEAT_A, [[7, 8]]],
      ['Or a whole step above it, marked W', 'Here G into F.', [[['C', 2, '1'], ['D', 2, '2'], ['E♭', 2, '♭3'], ['G', 2, 'W']], [['F', 2, '1'], ['C', 3, '5'], ['A', 2, '3'], ['B', 2, '½']], [['B♭', 2, '1']]], [[3, 4]]],
      ['Or the fifth above it, marked V', 'Here C into F, then F into B♭.', [[['C', 2, '1'], ['E♭', 2, '♭3'], ['G', 2, '5'], ['C', 3, 'V']], [['F', 2, '1'], ['C', 3, '5'], ['A', 2, '3'], ['F', 2, 'V']], [['B♭', 2, '1']]], [[3, 4], [7, 8]]]]]];
  function beatInfo(box) {
    box.append(el('h3', '', 'What each beat takes'), el('p', '', 'Each exercise works on one or two beats and has rests on the others: Landmarks beat 1, Bridge beat 2, Ways in beat 4, and Run-up and Enclosing beats 3 and 4 together. Free play puts them all together, and is scored on how close each note comes to these rules. Every example is on Cm7 | F7 going to B♭△7, with the note in question in blue and each note\u2019s number under it. Any octave will do, up to the top note in Settings.'));
    const w = Math.min(346, (box.clientWidth || 346) - 8);
    BEAT_INFO.forEach(([beat, ways]) => {
      box.append(el('h3', 'beat-h', beat));
      ways.forEach(([title, text, demo, links]) => { const p = el('p', 'beat-p'); p.append(el('b', '', title + '. '), text); box.append(p, demoOf({ demo, links }, w)); });
    });
    box.append(el('h3', 'beat-h', 'Not taken'), el('p', '', 'A note on beat 1 or 3 that is not in the chord (but for a run in or a tight enclosure), a beat 2 that is neither between nor a chord tone, a beat 4 that is none of the four ways in (a whole step below among them), and a silent beat. In the exercises each costs that one note. Free play gives part of a point for coming close: on beats 1 and 3 the 6th or 9th earns three quarters and another note of the scale half, on beats 2 and 4 another note of the scale earns half, and a note outside the scale that fits no rule earns nothing. The same note as the beat before earns half of what it would.'),
      el('p', '', 'Where the rules come from: this project\u2019s own count of 7,214 walking bars in three books of transcriptions. Beat 2 is between beats 1 and 3 or a chord tone in 93% of them, beat 3 a chord tone in two thirds, and beat 4 a half step from the next beat 1 in just over half, a whole step above it in 17% and a fourth or fifth away in 15%. The masters play more than this: these are the commonest ways, chosen so that what is practised is what is most often heard.'));
  }
  function renderExHome() {
    const box = $('tunes');
    if (!prefs.pins) { prefs.pins = focusTunes().map((o) => o.key); save('tracker-prefs', prefs); }
    $('home-top').hidden = !!homeTune;
    if (homeTune) { const tu = tuneOf(homeTune); $('title').textContent = tname(tu.t, tu.k); $('title').classList.add('prog'); $('back').hidden = false; }
    else { $('title').innerHTML = LOGO; $('title').classList.remove('prog'); $('back').hidden = true; }
    const goTex = (key, id, st) => () => { history.pushState({ chord: 1 }, ''); openTex(key, id, st); };
    if (!homeTune) { renderSongs(); return; }
    box.textContent = '';
    const key = homeTune;
    { // Free play, first (the player's wish): not an exercise to pass, so it has no tempos to tick off
      const row = el('section', 'exrow'), top = el('button', 'exhead'), l = freeList(key).filter((r) => typeof r.d === 'string'), x = l[l.length - 1];
      top.append(el('b', '', 'Free play'), el('span', 'work-where', 'Play along with the track, any notes, as many times round as you like. Scored on how close you come to the rules for each beat.'), el('span', 'work-val', x ? 'Last score ' + x.score + ' · ' + agoLine(x.d) + ' · ' + l.length + (l.length === 1 ? ' run' : ' runs') : 'Not played yet'));
      top.onclick = () => openFree(key);
      row.append(top); if (x) row.append(freeLastBtn(key, true)); box.append(row);
    }
    { const x = tuneOf(key).t.sb, said = x && sbChanged(x); if (said) box.append(el('p', 'tune-locked', said)); }
    EXL.forEach((E, i) => {
      const open = exOpen(key, i), row = el('section', 'exrow') /* (never greyed out: Stepped and 60 are always open) */, top = el('button', 'exhead'), t = topPassed(key, E.id), lp = lastPass(key, E.id), n = EXSTAGES.find((x) => !passedAt(key, E.id, x));
      // A card is the exercise's name and an example of it, two bars on Cm7 | F7, with no words (the evening of 1 Jan 2027, the player's design; the words it had, E.line, and the example's caption, E.cap, are at the top of the exercise's own (i) page). An exercise with no example keeps its words.
      top.append(el('b', '', E.name + (E.who ? ' · ' + E.who : '')), E.demo ? demoOf({ demo: E.demo, links: E.links }, (box.clientWidth || 370) - 24) : el('span', 'work-where', E.degs ? E.degs : E.line));
      top.append(el('span', 'work-val', !open ? 'Stepped and 60 are open. 80 and up open when ' + EXL[exGate(i)].name + ' is passed at any tempo' : !t ? 'Not passed yet' : 'Passed up to ' + (t === 's' ? 'Stepped' : t) + ' · last passed ' + agoLine(lp) + (n ? '' : ' · done')));
      top.onclick = goTex(key, E.id, open ? n || EXSTAGES[EXSTAGES.length - 1] : EX_FREE.find((x) => !passedAt(key, E.id, x)) || 's');
      const chips = el('div', 'chips');
      EXSTAGES.forEach((st) => {
        const g = stGet(key, E.id, st), ok = stageOpen(key, E.id, st), c = el('button', 'chip ' + (g.passed ? 'pass ' + freshOf(g.passed) : ok ? 'open' : 'shut'));
        c.append(el('b', '', st === 's' ? 'Step' : st), el('small', '', g.passed ? '✓ ' + g.best + '%' : g.best !== undefined ? g.best + '%' : ok ? 'open' : '🔒'));
        c.setAttribute('aria-label', E.name + ', ' + stName(st) + ': ' + (g.passed ? 'passed ' + agoLine(g.passed) + ', best ' + g.best + '%' : ok ? 'open' + (g.best !== undefined ? ', best ' + g.best + '%' : '') : 'locked'));
        if (ok) c.onclick = goTex(key, E.id, st); else c.disabled = true;
        chips.append(c);
      });
      row.append(top, chips); box.append(row);
    });
  }
  function renderHome() {
    if (EXLIST) return renderExHome();
    if (FOCUS) return renderFocus();
    const box = $('tunes');
    box.textContent = '';
    const open = openTunes();
    open.forEach((o) => {
      const sec = el('section', 'tune'), mine = sessionsOf(o.key), last = mine[mine.length - 1], head = el('button', 'tune-head'), text = el('span', 'tune-text'), ws = openWork(o.key);
      // The expander on the left folds away what is under the tune (its skills to work on); which tunes are folded is kept.
      const shut = !!(prefs.shut && prefs.shut[o.key]), fold = el('button', 'tune-fold'), row = el('div', 'tune-row');
      fold.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      fold.setAttribute('aria-expanded', String(!shut)); fold.setAttribute('aria-label', (shut ? 'Show' : 'Hide') + ' the skills to work on for ' + tname(o.t, o.k));
      fold.onclick = () => { prefs.shut = prefs.shut || {}; if (shut) delete prefs.shut[o.key]; else prefs.shut[o.key] = 1; save('tracker-prefs', prefs); renderHome(); };
      sec.classList.toggle('shut', shut);
      text.append(el('b', '', tname(o.t, o.k)), el('span', 'tune-lv', levelLine(o.key)), el('span', '', last ? mine.length + (mine.length > 1 ? ' sessions' : ' session') + ' · last: ' + last.acc + '% of bars right' + (last.tune === null ? '' : ', ' + last.tune + '% in tune') : 'Not played yet'));
      if (shut && ws.length) text.append(el('span', 'tune-count', ws.length + (ws.length === 1 ? ' skill' : ' skills') + ' to work on'));
      head.append(text);
      if (mine.length > 1) head.insertAdjacentHTML('beforeend', spark(mine.slice(-12).map((x) => x.acc)));
      head.onclick = () => playTune(o);
      row.append(fold, head); sec.append(row);
      if (shut) { box.append(sec); return; }
      if (!mine.length) sec.append(el('p', 'tune-note', 'Play it once. That session is your baseline, and its exercises come from how you played.'));
      else if (!ws.length) sec.append(el('p', 'tune-note', settled(o.key) ? 'Nothing open on this tune. Play it whenever you like.' : 'No exercise open. Keep playing it: three sessions settle a tune.'));
      ws.forEach((w) => sec.append(workRow(w)));
      (work[o.key] || []).filter((w) => w.parked && !w.won).forEach((w) => sec.append(el('p', 'tune-note', 'Set aside for now: ' + wText(w)[0] + '. ' + pct(w.base) + ' when found, ' + pct(lastValue(w)) + ' last time. It comes back later.')));
      (work[o.key] || []).filter((w) => w.won).slice(-2).forEach((w) => sec.append(el('p', 'tune-won', '✓ ' + wText(w)[0] + ': shown on three days.')));
      box.append(sec);
    });
    // The masters' cells: always there to practise, each on its progression in the key chosen here (B♭ to begin with,
    // the key of the first tunes), with where it fits on the open tunes. Best score at the tempo set, as for any exercise.
    { const sec = el('section', 'cells'), head = el('div', 'cells-head'), sel = el('select', 'cells-key'), ck = prefs.cellKey === undefined ? 10 : prefs.cellKey;
      for (let i = 0; i < 12; i++) { const k = (10 + i * 5) % 12, op = el('option', '', kroot(k, false)); op.value = k; if (k === ck) op.selected = true; sel.append(op); }
      sel.setAttribute('aria-label', 'Key for the cells'); sel.onchange = () => { prefs.cellKey = +sel.value; save('tracker-prefs', prefs); renderHome(); };
      head.append(el('h2', '', 'Masters\u2019 cells'), el('span', 'cells-in', 'in'), sel); sec.append(head);
      CELLS.forEach((c) => {
        const b = el('button', 'work'), top = el('span', 'work-top'), ex = EXERCISES.find((e) => e.id === 'cells'), pk = 'cells-' + c.id + ':' + pkeyOf(c.kind, ck, false), best = progress[pk] && progress[pk][prefs.tempo];
        top.append(el('b', '', c.name)); if (log[today()] && log[today()][pk]) top.append(el('i', 'work-done', '✓ today'));
        const spots = open.map((o) => { const l = cellSpots(c, o.key); return l.length ? tname(o.t, o.k) + ' bar' + (l.length > 1 ? 's ' : ' ') + (l.length > 6 ? l.slice(0, 6).join(', ') + '…' : l.join(', ')) : ''; }).filter(Boolean);
        b.append(top, el('span', 'work-where', c.who + ' · ' + kroot(ck, false) + ' ' + pname(c.kind, false) + (best !== undefined ? ' · best at ' + prefs.tempo + ': ' + best + ' of ' + ex.max : '')), el('span', 'work-val', spots.length ? 'Fits ' + spots.join('; ') : 'Not on your open tunes yet'));
        b.onclick = () => { history.pushState({ chord: 1 }, ''); openProg(ck, false, c.kind, { exId: 'cells', opt: { cell: c.id } }); }; // (an entry of its own, for Back)
        sec.append(b);
      });
      box.append(sec); }
    // Top to bottom: on each open tune's chorus, and on the ii–V–I in the cells' key.
    { const sec = el('section', 'cells'), head = el('div', 'cells-head'), ck = prefs.cellKey === undefined ? 10 : prefs.cellKey, lv2 = open.some((o) => levelOf(o.key).lv === 2 && !levelOf(o.key).done);
      head.append(el('h2', '', 'Top to bottom')); sec.append(head);
      if (lv2) sec.append(el('p', 'tune-note', 'Level 2\u2019s warm-up: the chord tones all over the neck, before you play the tune.'));
      { const last = sweepLog.slice(-10), t = {}; last.forEach((x) => Object.keys(x.m).forEach((c) => { const y = t[c] = t[c] || [0, 0]; y[0] += x.m[c][0]; y[1] += x.m[c][1]; }));
        const l = Object.keys(t).filter((c) => t[c][0] && t[c][1] >= 8).sort((x, y) => t[y][0] / t[y][1] - t[x][0] / t[x][1]).slice(0, 3);
        if (last.length) sec.append(el('p', 'tune-note', 'Your last ' + (last.length === 1 ? 'run' : last.length + ' runs') + ': ' + (l.length ? 'chord tones missed most on ' + l.map((c) => c + ' (' + Math.round(100 * t[c][0] / t[c][1]) + '%, ' + t[c][0] + ' of ' + t[c][1] + ')').join(', ') + '.' : 'no chord stands out.'))); }
      const row = (what, where, pk, go) => { const b = el('button', 'work'), top = el('span', 'work-top'), best = progress[pk] && progress[pk][prefs.tempo]; top.append(el('b', '', what)); if (log[today()] && log[today()][pk]) top.append(el('i', 'work-done', '✓ today')); b.append(top, el('span', 'work-where', where + (best !== undefined ? ' · best at ' + prefs.tempo + ': ' + best : ''))); b.onclick = () => { history.pushState({ chord: 1 }, ''); go(); }; sec.append(b); };
      open.forEach((o) => row(tname(o.t, o.k), 'The chorus, F1 to ' + noteName(sweepTop()) + ' and back', 'sweep:sw-' + o.key, () => openSweep(o)));
      row(kroot(ck, false) + ' ii–V–I', 'F1 to ' + noteName(sweepTop()) + ' and back', 'sweep:' + pkeyOf(251, ck, false), () => openProg(ck, false, 251, { exId: 'sweep' }));
      const cellsSec = box.querySelector('section.cells');
      if (lv2 && cellsSec) box.insertBefore(sec, cellsSec); else box.append(sec); } // at level 2 it comes first: it is that level's warm-up
    const nextUp = PATH.map(([id, k]) => ({ t: TUNES.find((x) => x.id === id), k })).find((p) => !open.some((o) => o.key === tkeyOf(p.t, p.k)));
    if (nextUp) box.append(el('p', 'tune-locked', tname(nextUp.t, nextUp.k) + ' opens when a tune above has been played three times and has no exercise open.'));
  }
  /* ---------------- progress ---------------- */

  // The Progress page: every chord there is, how well it is known now, and how that has moved. It is made from the
  // tune sessions and nothing else, so a chord that no tune played so far has in it shows as a dot.
  // Each session keeps its totals for each chord it has (s.ch, by chord key '10-7'), eighteen numbers:
  //   0 1    beat 1s that were a chord tone, and beat 1s        2 3   the same for beat 3
  //   4 5    beat 4s that were a right approach into this chord (see apKind), and beat 4s before it
  //   6..9   how often each of its notes (1 3 5 7) was the chord tone on beat 1 or 3
  //   10..17 for each of those notes: times within 20 cents, and times measured
  // They are kept for good, so the page still has its history when a session's own notes are dropped (see closeSession).
  const CS = 18;
  function chordStats(s) {
    if (s.ch) return s.ch;
    const out = {}, ev = s.ev;
    if (!ev || !tuneOf(s.key)) return out;
    const tc = tuneChords(s.key), N = tc.prog.length * 4, A = (ch) => (out[ch.key] = out[ch.key] || new Array(CS).fill(0)), at = {};
    for (let i = 0; i < ev.length; i += EV) at[ev[i]] = i;
    for (let i = 0; i < ev.length; i += EV) {
      const pos = ev[i], midi = ev[i + 1], cents = ev[i + 2], st = ev[i + 3], slot = pos & 3, bi = pos % N, ok = st === 1 || st === 2;
      if (slot === 0 || slot === 2) {
        const ch = chordOnT(tc, bi), a = A(ch), k = ch.pcs.indexOf(midi % 12);
        a[slot + 1]++; if (ok) a[slot]++;
        if (!ok || k < 0) continue;
        a[6 + k]++;
        if (cents !== null) { a[11 + 2 * k]++; if (Math.abs(cents) <= 20) a[10 + 2 * k]++; }
      } else if (slot === 3 && st !== 3) { const into = chordOnT(tc, (bi + 1) % N), a = A(into), j = at[pos + 1], landed = j !== undefined && (ev[j + 3] === 1 || ev[j + 3] === 2); a[5]++; if (landed ? apKind(midi, ev[j + 1], chordOnT(tc, bi), into) !== null : ok) a[4]++; }
    }
    return (s.ch = out);
  }
  // Each session also keeps its totals for each pitch (s.pt, by midi number), four numbers: times it was a right
  // note, times its tuning was measured, times that was within 20 cents, and the cents added up (for which way it
  // leans). Like s.ch they are kept for good, so the notes map on the Progress page outlives the session's own notes.
  function pitchStats(s) {
    if (s.pt) return s.pt;
    const out = {}, ev = s.ev;
    if (!ev) return out;
    for (let i = 0; i < ev.length; i += EV) {
      const midi = ev[i + 1], cents = ev[i + 2], st = ev[i + 3];
      if (st === 0 || st === 4) continue;
      const a = out[midi] = out[midi] || [0, 0, 0, 0];
      if (st === 1 || st === 2) a[0]++;
      if (cents !== null) { a[1]++; if (Math.abs(cents) <= 20) a[2]++; a[3] += cents; }
    }
    return (s.pt = out);
  }
  // Every note the app takes, with how often it was played and how well in tune, over the last four weeks played at
  // this tempo. A row an octave (C to B), low at the top. A square's number and colour: the share within 20 cents;
  // the bar under it: how often it is played against the note played most; ♯ or ♭: it leans 8 cents or more that way.
  // Every pitch's totals (see pitchStats) over the last four weeks played at this tempo.
  function pitchTotals(stage) {
    const mine = sessions.filter((x) => x.stage === stage), weeks = [...new Set(mine.map((x) => weekOf(x.t)))].sort((x, y) => x - y).slice(-4), P = {};
    mine.filter((x) => weeks.includes(weekOf(x.t))).forEach((x) => { const p = pitchStats(x); Object.keys(p).forEach((m) => { const a = P[m] = P[m] || [0, 0, 0, 0]; p[m].forEach((v, i) => { a[i] += v; }); }); });
    return P;
  }
  // A chord's notes week by week (the chart of the report, with a column a week and every tune that has the chord
  // together), and beside each note how well in tune that pitch has been over the last four weeks.
  function chordChart(ch, stage, what) {
    const names = [ch.name, chordOf(ch.root, ch.type, !ch.sharp).name], cnt = (x, m) => names.reduce((t, n) => t + ((x.n[n] || {})[m] || 0), 0), wrap = el('div', 'nwrap');
    const mine = sessions.filter((x) => x.stage === stage && x.n && names.some((n) => x.n[n])), byWeek = {};
    mine.forEach((x) => { const w = byWeek[weekOf(x.t)] = byWeek[weekOf(x.t)] || {}; rowsOf(ch).forEach((m) => { const k = cnt(x, m); if (k) w[m] = (w[m] || 0) + k; }); });
    const weeks = Object.keys(byWeek).map(Number).sort((x, y) => x - y).slice(-12), rs = rowsOf(ch), P = pitchTotals(stage), COLS = 12, CW = 17, CH = 15, LW = 34, TW = 62, W = LW + COLS * CW + TW, H = rs.length * CH + 4, f = (v) => Math.round(v * 10) / 10;
    const used = rs.filter((m) => weeks.slice(-4).some((w) => byWeek[w][m])).length;
    let g = '<svg class="cchart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + ch.name + ', its notes week by week">';
    rs.forEach((m, i) => {
      const y = 2 + i * CH, a = P[m];
      g += '<text x="0" y="' + (y + 11) + '" font-size="11" font-weight="500" fill="#aab6c5">' + noteAs(ch, m) + '</text>';
      weeks.forEach((w, j) => {
        const k = byWeek[w][m] || 0, most = Math.max(1, ...Object.values(byWeek[w])), cx = LW + (COLS - weeks.length + j) * CW; // (the latest week sits on the right)
        g += k ? '<rect x="' + (cx + 1) + '" y="' + (y + 1) + '" width="' + (CW - 2) + '" height="' + (CH - 2) + '" rx="2.5" fill="#4d8dff" fill-opacity="' + f(0.25 + 0.75 * k / most) + '"/>' : '<circle cx="' + (cx + CW / 2) + '" cy="' + (y + CH / 2) + '" r="1.3" fill="#2f3b4d"/>';
      });
      const tx = LW + COLS * CW + TW - 3;
      if (a && a[1] >= 3) { const v = a[2] / a[1], lean = Math.round(a[3] / a[1]); g += '<text x="' + tx + '" y="' + (y + 11) + '" text-anchor="end" font-size="11" font-weight="650" fill="hsl(' + hueOf(v) + ' 60% 62%)">' + (Math.abs(lean) >= 8 ? (lean > 0 ? '♯ ' : '♭ ') : '') + Math.round(v * 100) + '%</text>'; }
      else g += '<text x="' + tx + '" y="' + (y + 11) + '" text-anchor="end" font-size="11" fill="#5a6676">' + (a && a[0] ? '…' : '–') + '</text>';
    });
    wrap.append(el('h3', 'day-head', 'Its notes, week by week'), el('p', 'pick-note', used + ' of ' + rs.length + ' notes used in the last four weeks. A row for each of the chord’s notes, low to high. A column a week from every tune ' + what + ' that has ' + ch.name + ', the latest on the right. Brighter is played more that week; a dot is not played. On the right: how often that pitch was within 20 cents over the last four weeks, on any chord (♯ or ♭: it leans that way by 8 cents or more; … too few to say; – not played).'));
    wrap.insertAdjacentHTML('beforeend', g + '</svg>');
    return wrap;
  }
  function notesMap(P, from) {
    const wrap = el('div', 'nwrap');
    const most = Math.max(1, ...Object.values(P).map((a) => a[0])), grid = el('div', 'nmap'), lean = (a) => Math.round(a[3] / a[1]);
    const say = (m) => { const a = P[m]; return noteName(m) + ': ' + (!a || !a[0] ? 'not played' : 'played ' + a[0] + (a[0] === 1 ? ' time' : ' times') + (a[1] < 3 ? ', too few measured to say how well in tune' : ', within 20 cents ' + a[2] + ' of ' + a[1] + ' times (' + pct(a[2] / a[1]) + ')' + (Math.abs(lean(a)) >= 3 ? ', on average ' + Math.abs(lean(a)) + ' cents ' + (lean(a) > 0 ? 'sharp' : 'flat') : ', centred'))) + '.'; };
    grid.append(el('span'));
    ROOTS.forEach((n) => grid.append(el('span', 'nh', n)));
    for (let oct = Math.floor(LOW / 12) - 1; oct <= Math.floor(HIGH / 12) - 1; oct++) {
      grid.append(el('span', 'nh', String(oct)));
      for (let pc = 0; pc < 12; pc++) {
        const m = (oct + 1) * 12 + pc, a = P[m];
        if (m < LOW || m > HIGH) { grid.append(el('span')); continue; }
        const b = el('button', 'ncell');
        if (!a || !a[0]) { b.classList.add('none'); b.textContent = '·'; }
        else {
          if (a[1] < 3) { b.classList.add('few'); b.append(el('span', '', '…')); }
          else { const h = hueOf(a[2] / a[1]); b.style.background = 'hsl(' + h + ' 42% 26%)'; b.style.borderColor = 'hsl(' + h + ' 55% 44%)'; b.append(el('span', '', String(Math.round(a[2] / a[1] * 100)))); if (Math.abs(lean(a)) >= 8) b.append(el('i', '', lean(a) > 0 ? '♯' : '♭')); }
          const bar = el('u'); bar.style.width = Math.max(8, Math.round(a[0] / most * 100)) + '%'; b.append(bar);
        }
        b.setAttribute('aria-label', say(m));
        b.onclick = () => toast(say(m));
        grid.append(b);
      }
    }
    wrap.append(el('h3', 'day-head', 'Every note'), grid);
    wrap.append(el('p', 'pick-note', 'A square is a note, ' + from + '. A row is an octave, low at the top. Its number and colour are how often it was within 20 cents. ♯ or ♭ means it leans that way by 8 cents or more. The bar under the number is how often you play it, against the note you play most. A dot is a note you have not played, and … is too few to say. Tap a square for its counts.'));
    const off = Object.keys(P).map(Number).filter((m) => P[m][1] >= 8 && P[m][2] / P[m][1] < 0.7).sort((x, y) => P[x][2] / P[x][1] - P[y][2] / P[y][1]).slice(0, 6);
    wrap.append(el('h3', 'day-head', 'Most often out of tune'));
    if (!off.length) wrap.append(el('p', 'pick-note', Object.values(P).some((a) => a[1] >= 8) ? 'None: every note you have played eight times or more was within 20 cents at least 70% of the time.' : 'Nothing to go by yet: a note is listed once its tuning has been measured eight times.'));
    off.forEach((m) => { const a = P[m], r = el('div', 'prow weak'); r.append(el('span', 'pk', noteName(m) + (Math.abs(lean(a)) >= 3 ? ' · ' + Math.abs(lean(a)) + ' cents ' + (lean(a) > 0 ? 'sharp' : 'flat') : '') + ' · ' + a[1] + ' times'), el('b', '', pct(a[2] / a[1]))); wrap.append(r); });
    return wrap;
  }
  const sumA = (list) => list.reduce((x, a) => x.map((v, i) => v + a[i]), new Array(CS).fill(0));
  // What those numbers say. right: beats 1 and 3 on a chord tone. vary: how evenly the four notes are used (1 when
  // each is 15% or more of them). intune: chord tones within 20 cents. Each is 0 to 1, or null with too little to go
  // by. score: the lowest of the three, since an average would hide the one that needs work; weak names it.
  function measure(a) {
    const n = a[1] + a[3], tones = a[6] + a[7] + a[8] + a[9], tn = a[11] + a[13] + a[15] + a[17], r = (x, y) => (y ? x / y : null);
    const m = { n, right: r(a[0] + a[2], n), b1: r(a[0], a[1]), b3: r(a[2], a[3]), ap: r(a[4], a[5]), share: [0, 1, 2, 3].map((k) => r(a[6 + k], tones)), tune: [0, 1, 2, 3].map((k) => (a[11 + 2 * k] >= 3 ? a[10 + 2 * k] / a[11 + 2 * k] : null)) };
    m.vary = tones >= 8 ? m.share.reduce((x, s) => x + Math.min(s, 0.15) / 0.15, 0) / 4 : null;
    m.intune = tn >= 6 ? (a[10] + a[12] + a[14] + a[16]) / tn : null;
    const parts = [['right', m.right], ['vary', m.vary], ['intune', m.intune]].filter((p) => p[1] !== null).sort((x, y) => x[1] - y[1]);
    m.score = n >= 8 && parts.length ? parts[0][1] : null; // (under eight beats: an outline, not a colour)
    m.weak = parts.length ? parts[0][0] : null;
    return m;
  }
  const weekOf = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); }; // the Monday it falls in
  // Every chord's numbers week by week, from the sessions at one tempo: { chord key: { week: numbers } }.
  function weeksAt(stage) {
    const out = {};
    sessions.forEach((s) => {
      if (s.stage !== stage) return;
      const cs = chordStats(s), w = weekOf(s.t);
      Object.keys(cs).forEach((key) => { const by = out[key] = out[key] || {}, a = by[w] = by[w] || new Array(CS).fill(0); cs[key].forEach((v, i) => { a[i] += v; }); });
    });
    return out;
  }
  // One chord, or several together (a family): its weeks in order, oldest first, leaving out weeks it was not played.
  function seriesOf(W, keys) {
    const by = {};
    keys.forEach((k) => Object.keys(W[k] || {}).forEach((w) => { by[w] = by[w] ? sumA([by[w], W[k][w]]) : W[k][w]; }));
    return Object.keys(by).map(Number).sort((x, y) => x - y).map((w) => ({ w, a: by[w] }));
  }
  // Now: the last four weeks it was played, together. Moved: up (1), down (-1) or level (0) against the four weeks
  // before those, or, with four weeks or fewer in all, the latest week against the ones before it. Null: nothing to compare.
  const nowOf = (ser) => measure(sumA(ser.slice(-4).map((x) => x.a)));
  function movedOf(ser) {
    if (ser.length < 2) return null;
    const m = (l) => measure(sumA(l.map((x) => x.a))).score, late = ser.length > 4 ? m(ser.slice(-4)) : m(ser.slice(-1)), early = ser.length > 4 ? m(ser.slice(-8, -4)) : m(ser.slice(0, -1));
    return late === null || early === null ? null : late - early >= 0.05 ? 1 : late - early <= -0.05 ? -1 : 0;
  }
  const hueOf = (v) => Math.round(Math.max(0, Math.min(1, (v - 0.4) / 0.5)) * 130); // red at 40% and under, green at 90% and over
  // A small line, a point a week; a week with nothing to show leaves a gap in the count but not in the line.
  function trend(v, col) {
    const got = v.map((x, i) => [i, x]).filter((p) => p[1] !== null);
    if (got.length < 2) return '<svg class="ptrend" viewBox="0 0 90 26" aria-hidden="true"></svg>';
    const W = 90, H = 26, X = (i) => Math.round((4 + (W - 8) * i / (v.length - 1)) * 10) / 10, Y = (x) => Math.round((H - 4 - (H - 8) * x) * 10) / 10, last = got[got.length - 1];
    return '<svg class="ptrend" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true"><polyline points="' + got.map((p) => X(p[0]) + ',' + Y(p[1])).join(' ') + '" fill="none" stroke="' + (col || '#6ea0ff') + '" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><circle cx="' + X(last[0]) + '" cy="' + Y(last[1]) + '" r="2.8" fill="#fff"/></svg>';
  }
  // Where the page is: a list of views, the last one showing. [grid], then a family ({ root } or { t }), then a chord ({ root, t }).
  let pstack = [];
  const ckey = (root, t) => root + '-' + TYPES[t].id;
  const pstage = () => { // the tempo shown: the one chosen, or the one played most
    const n = {};
    sessions.forEach((s) => { n[s.stage] = (n[s.stage] || 0) + 1; });
    const all = Object.keys(n).sort((x, y) => (x === 's' ? 0 : +x) - (y === 's' ? 0 : +y));
    return { all, at: all.includes(prefs.pstage) ? prefs.pstage : all.slice().sort((x, y) => n[y] - n[x])[0] || null };
  };
  function pushView(v) { pstack.push(v); history.pushState({ progress: pstack.length }, ''); renderProgress(); $('progress-body').scrollTop = 0; }
  // A tune's stats (Top to bottom first): its tests, and its bars redder the more of their notes were missed.
  function fTuneStats(box, key) {
    const tu = tuneOf(key), tc = tuneChords(key), mine = testsOf(key), F = fOf(key);
    $('progress-title').textContent = tname(tu.t, tu.k);
    if (!mine.length) { box.append(el('p', 'pick-note', 'No test yet.')); return; }
    if (mine.length > 1) { const c = el('div', 'pline'); c.append(el('span', '', 'Notes right in the test')); c.insertAdjacentHTML('beforeend', trend(mine.slice(-12).map((x) => x.ok / x.n))); c.append(el('b', '', Math.round(mine[mine.length - 1].ok / mine[mine.length - 1].n * 100) + '%')); box.append(c); }
    const last = mine.slice(-F_LOOK), map = el('div', 'fmap');
    for (let b = 0; b < tc.prog.length; b++) {
      let m = 0; last.forEach((x) => x.miss.forEach((i) => { if (i >> 2 === b) m++; }));
      const v = m / (4 * last.length), c = el('span', '', tc.prog[b].name + (tc.half[b] ? ' ' + tc.half[b].name : ''));
      c.style.background = 'hsl(' + Math.round(130 * Math.max(0, 1 - v / 0.25)) + ' 45% ' + (v ? 26 : 20) + '%)';
      c.title = 'Bar ' + (b + 1) + ': ' + Math.round(v * 100) + '% of its notes missed';
      map.append(c);
    }
    box.append(el('h3', '', 'Misses by bar'), el('p', 'fmap-cap', 'Last ' + (last.length === 1 ? 'test' : last.length + ' tests') + ' (redder: missed more)'), map);
    box.append(el('h3', '', 'Tests'));
    mine.slice(-14).reverse().forEach((x) => box.append(el('p', 'ftest', x.d + ' · ' + stName(x.stage) + ' · ' + x.ok + ' of ' + x.n + ' notes (' + Math.round(x.ok / x.n * 100) + '%)' + (fpass(x) ? ' ✓' : '') + (x.tn === null ? '' : ' · in tune ' + x.tn + '%'))));
    const won = F.drills.filter((d) => d.won);
    if (won.length) { box.append(el('h3', '', 'Drills closed')); won.forEach((d) => { const sp = spotById(key, d.id); box.append(el('p', 'tune-won', '✓ ' + (sp ? sp.name : d.id))); }); }
  }
  // ---------------- What was played: range by chord, tuning by note (from notesData, see keepNotes) ----------------
  // The weeks shown: the last four played (prefs.nspan 'w4', to begin with) or all of them.
  const INTV = ['1', '♭2', '2', '♭3', '3', '4', '♭5', '5', '♯5', '6', '♭7', '7']; // a note that is not a chord tone, counted from the root
  // (a chord of the tunes is spelled as the tune has it: F♯m7, not G♭m7)
  const chordByKey = (key) => { for (const o of listTunes()) /* (the hidden ones too: their chords can be on the Progress page) */ { const c = chordsOf(tuneChords(o.key)).find((x) => x.key === key); if (c) return c; } const i = key.indexOf('-'), type = TYPES.find((t) => t.id === key.slice(i + 1)); return type ? chordOf(+key.slice(0, i), type) : null; };
  function notesTotals() {
    const weeks = Object.keys(notesData).map(Number).sort((x, y) => x - y), all = prefs.nspan === 'all', use = all ? weeks : weeks.slice(-4), C = {}, P = {};
    use.forEach((w) => Object.keys(notesData[w]).forEach((key) => Object.keys(notesData[w][key]).forEach((m) => {
      const a = notesData[w][key][m], c = C[key] = C[key] || {}, x = c[m] = c[m] || [0, 0, 0, 0, 0], p = P[m] = P[m] || [0, 0, 0, 0];
      a.forEach((v, i) => { x[i] += v; });
      p[0] += a[0]; p[1] += a[1]; p[2] += a[2]; p[3] += a[3];
    })));
    return { C, P, weeks: weeks.length, span: all || weeks.length <= 4 ? (weeks.length > 1 ? 'in all ' + weeks.length + ' weeks you played' : 'so far') : 'over the last four weeks you played' };
  }
  const sumN = (c) => Object.values(c).reduce((x, a) => x.map((v, i) => v + a[i]), [0, 0, 0, 0, 0]);
  const spanSeg = () => { const seg = el('div', 'pseg'); [['w4', 'Last 4 weeks'], ['all', 'All time']].forEach(([id, label]) => { const b = el('button', (prefs.nspan || 'w4') === id ? 'on' : '', label); b.onclick = () => { prefs.nspan = id; save('tracker-prefs', prefs); renderProgress(); }; seg.append(b); }); return seg; };
  // A strip from F1 to E4, a square a semitone: brighter the more it was played, a dot for a chord tone not played,
  // a line at each C. With no chord: the scale above the strips, naming the Cs.
  function rangeStrip(ch, c) {
    const N = HIGH - LOW + 1, CW = 8, H = ch ? 16 : 12, W = N * CW, most = ch ? Math.max(1, ...Object.values(c).map((a) => a[0])) : 1, f = (v) => Math.round(v * 100) / 100;
    let g = '<svg class="rstrip" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true">';
    for (let m = LOW; m <= HIGH; m++) {
      const x = (m - LOW) * CW, a = ch && c[m];
      if (!ch) { if (m === LOW || m % 12 === 0) g += '<text x="' + x + '" y="10" font-size="10" fill="#8b98a8">' + noteName(m) + '</text>'; continue; }
      if (m % 12 === 0) g += '<rect x="' + f(x - 0.5) + '" y="0" width="1" height="' + H + '" fill="#2f3b4d"/>';
      if (a) g += '<rect x="' + f(x + 0.75) + '" y="1" width="' + (CW - 1.5) + '" height="' + (H - 2) + '" rx="2" fill="' + (ch.pcs.includes(m % 12) ? '#4d8dff' : '#b9a3ff') + '" fill-opacity="' + f(0.3 + 0.7 * a[0] / most) + '"/>';
      else if (ch.pcs.includes(m % 12)) g += '<circle cx="' + (x + CW / 2) + '" cy="' + H / 2 + '" r="1.3" fill="#3d4b60"/>';
    }
    return g + '</svg>';
  }
  const tuneB = (a) => { const b = el('b', '', a[1] >= 3 ? pct(a[2] / a[1]) : a[1] ? '…' : '–'); if (a[1] >= 3) b.style.color = 'hsl(' + hueOf(a[2] / a[1]) + ' 60% 62%)'; return b; };
  // ---------------- Chord quiz (24 Dec 2026, the player's ask: to be able to name the 3, 5 and 7 of a chord) ----------------
  // A side drill, reached only from the Progress page. toneData ('tracker-tones'): { chord key: { t: [for the 1, 3, 5
  // and 7: its last TONES askings, '1' right, '0' missed], at: the tempo to go on at, fails } }; asked by this drill
  // and by every full Top to bottom run (tallyTones). A tone is missed while one of its last four askings was.
  const toneData = load('tracker-tones', {}), TONES = 8, ALLWEAK = 'the chords you miss';
  const toneRec = (key) => (toneData[key] = toneData[key] || { t: ['', '', '', ''] });
  const toneMiss = (key, k) => (((toneData[key] || {}).t || [])[k] || '').slice(-4).split('0').length - 1;
  const chordMiss = (key) => toneMiss(key, 1) + toneMiss(key, 2) + toneMiss(key, 3);
  const weakChords = () => Object.keys(toneData).filter((key) => chordMiss(key) && chordByKey(key)).sort((x, y) => chordMiss(y) - chordMiss(x));
  function toneLine(key) { // how its 3, 5 and 7 stand, by number only: the names are for finding
    const ch = chordByKey(key), t = (toneData[key] || {}).t || [];
    return [1, 2, 3].map((k) => { const l = (t[k] || '').slice(-4), m = toneMiss(key, k); return ch.degs[k] + (!l ? ' not asked yet' : m ? ' missed ' + m + ' of ' + l.length : ' \u2713'); }).join(' \u00b7 ');
  }
  function namesSection(box) {
    const weak = weakChords();
    box.append(el('h3', 'day-head first', 'Chords to learn'));
    if (!weak.length) { box.append(el('p', 'pick-note', 'Chords whose 3, 5 or 7 you miss, in a full run of an exercise from now on, are listed here to work on. To work on any chord now, tap it below, then Quiz: its 3, 5 and 7.')); return; }
    weak.slice(0, 6).forEach((key) => {
      const b = el('button', 'rrow'), nm = el('b', '', chordByKey(key).name);
      b.append(nm, el('span', 'rsub', toneLine(key)));
      b.onclick = () => openNames(key);
      box.append(b);
    });
    if (weak.length > 1) { const b = el('button', 'lv-warm', 'Quiz: ' + weak.slice(0, 4).map((key) => chordByKey(key).name).join(', ')); b.onclick = () => openNames(ALLWEAK); box.append(b); }
    box.append(el('p', 'pick-note', 'From the last four times each was asked. Tap a chord to be quizzed on it, on your bass or on the screen. It leaves this list when each has been right four times running.'));
  }
  // ---------------- The custom quiz (25 Dec 2026, the player's design; since 27 Dec 2026 any exercise of the list) ----------------
  // Built on the Progress page: chords ticked in the range list (cqKeys) and an exercise from a drop-down (prefs.cqEx, one
  // of cqList: a new exercise in EXL is in it by itself). It is that exercise as it is on a tune (cur.tex), on the ticked
  // chords in random order (cur.quiz = { set, back }): see openCustom, quizDeal and quizRecord. Every tempo is open.
  // What follows down to askWhy (cur.q, cur.names.set) is the quiz as it was before that, not reached now: a 3, 5 or 7
  // asked at random, on beat 1, on 1 and 3, or walking.
  // It had chords ticked in the range list and what a bar is (cur.names.n: 1, a chord tone on
  // beat 1; 2, on beats 1 and 3 with rests between; 3, walking: chord tone, any note, chord tone, a half step into the
  // next beat 1). The chords and the numbers asked (3, 5 or 7) are both random (see dealCustom: taking the next one up
  // each time, as Top to bottom does, fell into a loop on two chords). The line is Top to bottom: each number is the
  // nearest one up (or down) from the note before, turning only when none of the chord's 3, 5 and 7 is left under the top note or over F1. A deal is { prog, q }: q[beat] = { midi, k, dir, turn } where a chord tone is asked. Walking has one more, past
  // the end, for the last half step to lead to: on the first chord again.
  const CUSTOM = 'your chords', mixed = (l) => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
  // Chord quizzes (28 Dec 2026, the player's ask: a manager of them at the top of the Progress page, where Chords to
  // learn was): prefs.cqSets, a list of lists of chord keys, the newest first, CQ_SETS at most. A row opens the builder
  // with its chords ticked, to pick the exercise and the order and play; the cross beside it removes it. They are added
  // with Save in the builder (customBar).
  const CQ_SETS = 20, cqSets = () => prefs.cqSets || (prefs.cqSets = []), cqSame = (a, b) => a.length === b.length && a.every((x) => b.includes(x));
  function quizSection(box) {
    box.append(el('h3', 'day-head first', 'Chord quizzes'));
    if (!cqSets().length) box.append(el('p', 'pick-note', 'None saved yet. Tap New chord quiz, tick the chords you want, then Save: they are kept here to play again with any exercise and order.'));
    cqSets().forEach((l, j) => {
      const row = el('div', 'cq-set'), b = el('button', 'rrow' + (cqOn && cqSame(l, cqKeys) ? ' picked' : '')), x = el('button', 'cq-del', '\u00d7'), names = l.map((key) => (chordByKey(key) || { name: '?' }).name);
      b.append(el('b', '', names.join('  ')), el('span', 'rsub', l.length + (l.length === 1 ? ' chord' : ' chords') + ' \u00b7 tap to pick an exercise and play'));
      b.onclick = () => { cqOn = true; cqKeys = l.slice(); cqOrder = 'r'; cqLen = 'l'; renderProgress(); box.scrollTop = 0; };
      x.setAttribute('aria-label', 'Remove ' + names.join(' '));
      x.onclick = () => { cqSets().splice(j, 1); save('tracker-prefs', prefs); const y = box.scrollTop; renderProgress(); box.scrollTop = y; };
      row.append(b, x); box.append(row);
    });
    partSection(box);
  }
  // Passages (31 Dec 2026, the player's design: the tricky bars of a song as an exercise of their own). A song is
  // chosen, its bars are tapped (they have to be next to each other: a tap beside the ones chosen adds a bar, a tap on
  // the first or last takes it off, a tap anywhere else starts again there), and any exercise of the list is played on
  // just those bars, round and round. prefs.cqParts keeps the saved ones, newest first: { key (the tune), from, n }.
  // It runs as a custom quiz whose chords are not dealt but taken from the song as they stand (cur.quiz.part).
  const cqParts = () => prefs.cqParts || (prefs.cqParts = []), partSame = (a, b) => a.key === b.key && a.from === b.from && a.n === b.n;
  const partBars = (p) => 'bar' + (p.n > 1 ? 's ' + (p.from + 1) + '\u2013' + (p.from + p.n) : ' ' + (p.from + 1));
  const partChords = (p) => { const tc = tuneChords(p.key), out = []; for (let b = p.from; b < p.from + p.n; b++) { out.push(tc.prog[b].name); if (tc.half && tc.half[b]) out.push(tc.half[b].name); } return out.filter((x, i) => !i || x !== out[i - 1]); };
  const PS_REPS = [1, 2, 3, 4, 6, 8, 0], psReps = () => (PS_REPS.includes(prefs.psReps) ? prefs.psReps : 4); // how many times round a passage is played (the player's choice, kept; four to begin with; 0: until Stop, see everAgain)
  let psOn = false, psKey = null, psFrom = -1, psN = 0; // the builder is open; the song; the bars chosen
  function partSection(box) {
    const redraw = () => { const y = box.scrollTop; renderProgress(); box.scrollTop = y; };
    box.append(el('h3', 'day-head', 'Passages from a song'));
    cqParts().filter((p) => tuneOf(p.key)).forEach((p) => {
      const o = tuneOf(p.key), row = el('div', 'cq-set'), b = el('button', 'rrow' + (psOn && psKey === p.key && psFrom === p.from && psN === p.n ? ' picked' : '')), x = el('button', 'cq-del', '\u00d7');
      b.append(el('b', '', tuneName(o) + ' \u00b7 ' + partBars(p)), el('span', 'rsub', partChords(p).join('  ')));
      b.onclick = () => { psOn = true; psKey = p.key; psFrom = p.from; psN = p.n; redraw(); };
      x.setAttribute('aria-label', 'Remove ' + tuneName(o) + ', ' + partBars(p));
      x.onclick = () => { prefs.cqParts = cqParts().filter((q) => q !== p); save('tracker-prefs', prefs); redraw(); };
      row.append(b, x); box.append(row);
    });
    const t = el('button', 'lv-warm cq-tog' + (psOn ? ' on' : ''), 'New passage');
    t.setAttribute('aria-pressed', psOn);
    t.onclick = () => { psOn = !psOn; psFrom = -1; psN = 0; redraw(); };
    box.append(t);
    if (!psOn) { if (!cqParts().length) box.append(el('p', 'pick-note', 'For the tricky bars of a song: tap New passage, choose the song, tap the bars, and play any exercise on just those bars.')); return; }
    const pins = prefs.pins || [], songs = focusTunes().concat(sbTunes).filter((o) => !beatsNo(o)).sort((a, b) => pins.includes(b.key) - pins.includes(a.key) || plain(tuneName(a)).localeCompare(plain(tuneName(b))));
    if (!songs.some((o) => o.key === psKey)) { psKey = (songs.find((o) => o.key === homeTune) || songs[0]).key; psFrom = -1; psN = 0; }
    const pan = el('div', 'ps-pan'), song = el('select', 'cq-ex'), grid = el('div', 'ps-grid'), ex = el('select', 'cq-ex'), times = el('select', 'cq-ex ps-times'), exRow = el('div', 'ps-row'), row = el('div', 'cq-sets'), make = el('button', 'cq-make'), keep = el('button', 'cq-keep');
    song.setAttribute('aria-label', 'Song'); ex.setAttribute('aria-label', 'Exercise');
    songs.forEach((o) => { const op = el('option', '', tuneName(o) + ' \u00b7 ' + keyShort(o)); op.value = o.key; song.append(op); });
    song.value = psKey;
    song.onchange = () => { psKey = song.value; psFrom = -1; psN = 0; redraw(); };
    cqList().forEach((E) => { const op = el('option', '', E.name); op.value = E.id; ex.append(op); });
    ex.value = cqEx().id;
    ex.onchange = () => { prefs.cqEx = ex.value; save('tracker-prefs', prefs); };
    times.setAttribute('aria-label', 'Times round');
    PS_REPS.forEach((n) => { const op = el('option', '', !n ? 'Until I stop' : n === 1 ? 'Once' : n + ' times'); op.value = n; times.append(op); });
    times.value = psReps();
    times.onchange = () => { prefs.psReps = +times.value; save('tracker-prefs', prefs); };
    exRow.append(ex, times);
    const tc = tuneChords(psKey), len = tc.prog.length, now = { key: psKey, from: psFrom, n: psN };
    tc.prog.forEach((ch, b) => {
      const on = psN && b >= psFrom && b < psFrom + psN, c = el('button', 'ps-bar' + (on ? ' on' : ''));
      c.append(el('i', '', String(b + 1)), el('b', '', ch.name + (tc.half && tc.half[b] ? '  ' + tc.half[b].name : '')));
      c.setAttribute('aria-pressed', !!on);
      c.onclick = () => {
        if (!psN) { psFrom = b; psN = 1; }
        else if (b === psFrom - 1) { psFrom = b; psN++; }
        else if (b === psFrom + psN) psN++;
        else if (b === psFrom && psN > 1) { psFrom++; psN--; }
        else if (b === psFrom + psN - 1) psN--;
        else { psFrom = b; psN = 1; }
        if (!psN) psFrom = -1;
        redraw();
      };
      grid.append(c);
    });
    const at = cqParts().findIndex((p) => partSame(p, now));
    make.textContent = psN ? 'Play ' + partBars(now) : 'Tap the bars you want'; make.disabled = !psN;
    make.onclick = () => openPart(now);
    keep.textContent = at >= 0 ? 'Remove' : 'Save'; keep.disabled = at < 0 && !psN;
    keep.onclick = () => { if (at >= 0) cqParts().splice(at, 1); else { cqParts().unshift(now); cqParts().splice(CQ_SETS); } save('tracker-prefs', prefs); redraw(); };
    row.append(make, keep);
    pan.append(song, el('p', 'pick-note', len + ' bars. Tap the bars you want: they have to be next to each other.'), grid, exRow, row); box.append(pan);
  }
  // The exercise chosen, on those bars of the song as they stand, as many times round as the Times menu says.
  function openPart(p) {
    const E = cqEx(), o = tuneOf(p.key), tc = tuneChords(p.key), back = pstack.slice(), key = 'cq-' + E.id, ever = !psReps(), reps = ever ? Math.max(1, Math.ceil(4 / p.n)) : psReps(), set = []; // (until Stop: a set is the passage once, or as often as fills four bars)
    for (let b = p.from; b < p.from + p.n; b++) [tc.prog[b], tc.half && tc.half[b]].forEach((ch) => { if (ch && !set.includes(ch.key)) set.push(ch.key); });
    BARS = p.n * reps;
    setStage(toneRec(key).at || 's');
    $('progress').hidden = true;
    history.pushState({ chord: 1 }, '');
    cur = Object.assign({ half: null, tune: null, key, name: tuneName(o) + ', ' + partBars(p), tex: { key: null, id: E.id }, quiz: { set, back, moves: null, vary: false, part: { key: p.key, from: p.from, n: p.n, reps, ever } } }, exKind(E));
    Object.assign(cur, quizDeal());
    page(tuneName(o) + ' \u00b7 ' + partBars(p), true);
  }
  let cqOn = false, cqKeys = []; // the checkboxes are showing; the chords ticked (none each time the builder is opened; kept on the way back from a quiz)
  let cqLen = 'l'; // how long a progression is (28 Dec 2026, the player's ask): 'l' a chord a bar (ii V over two bars, ii V I I over four), 's' two beats a chord (ii V in one bar; ii V in one bar and I in the next). See cqShort
  let cqOrder = 'r'; cqLen = 'l'; // the order asked for: 'r' random, or a kind of progression (see cqMoves). One the ticked chords cannot make gives way to random
  const cqList = () => EXL.filter((E) => !E.updown), cqEx = () => cqList().find((E) => E.id === prefs.cqEx) || cqList()[0]; // (not Up the chord, down the scale, if it is ever shown again: its three-bar lines were only checked on the tunes' own chords)
  const askGap = () => ({ 1: 4, 2: 2, 3: 1 })[cur.names.n]; // (askGap: how many beats apart its notes are)
  function quizOrder(l, n, same) { // n of the things in l, shared out evenly, in an order with nothing to predict. Two things may come
    // twice running (never three times), or they would only take turns; more than two never do.
    let out = [];
    for (let x = 0; x < 2000; x++) {
      const bag = mixed(l.slice()); out = mixed(Array.from({ length: n }, (_, b) => bag[b % bag.length]));
      if (l.length === 1 || out.every((c, b) => !b || !same(c, out[b - 1]) || (l.length === 2 && (b < 2 || !same(c, out[b - 2]))))) break;
    }
    return out;
  }
  const quizChords = (chs) => quizOrder(chs, BARS, (a, b) => a.key === b.key); // the chords of a custom quiz, one a bar
  // The progressions the ticked chords can make (27 Dec 2026, the player's design): { 25, 51, 251 }, each a list of
  // { bars, chs, name }, four bars, so one to a line of the page: ii V ii V, V I V I, ii V I I. A ii is a m7 or a m7♭5, a I is a △7, a m7 or (as in a
  // blues) a 7. Of several ways to end a ii–V, the usual ones are taken, m7 to a △7 or a 7 and m7♭5 to a m7; another only
  // for a chord that would be left with none.
  function cqMoves(chs) {
    const out = { 25: [], 51: [], 251: [] }, at = (root, ...ids) => chs.filter((c) => c.root === root % 12 && ids.includes(c.type.id));
    const two = (c) => (c.type.id === 'm7b5' ? 'iiø' : 'ii'), one = (c) => (c.type.id === 'm7' ? 'i' : 'I'), usual = (a, c) => (a.type.id === 'm7b5') === (c.type.id === 'm7');
    chs.filter((v) => v.type.id === '7').forEach((v) => {
      const iis = at(v.root + 7, 'm7', 'm7b5'), is = at(v.root + 5, 'maj7', '7', 'm7');
      iis.forEach((a) => out[25].push({ chs: [a, v], bars: [a, v, a, v], name: two(a) + '–V' }));
      is.forEach((c) => out[51].push({ chs: [v, c], bars: [v, c, v, c], name: 'V–' + one(c) }));
      iis.forEach((a) => is.forEach((c) => { if (usual(a, c) || !is.some((x) => usual(a, x)) || !iis.some((x) => usual(x, c))) out[251].push({ chs: [a, v, c], bars: [a, v, c, c], name: two(a) + '–V–' + one(c) }); }));
    });
    return out;
  }
  // A progression in its short form: still four bars, so one line of the page, but two beats a chord. ii V and V I
  // fill a bar each, four times; ii V I is ii V in one bar and I in the next, twice. half is the chord from beat 3.
  const cqShort = (m) => (m.chs.length === 2 ? { ...m, bars: [m.chs[0], m.chs[0], m.chs[0], m.chs[0]], half: [m.chs[1], m.chs[1], m.chs[1], m.chs[1]], short: true }
    : { ...m, bars: [m.chs[0], m.chs[2], m.chs[0], m.chs[2]], half: [m.chs[1], null, m.chs[1], null], short: true });
  const movesLen = (l) => (!l[0].short ? 'four bars each' : l[0].chs.length === 2 ? 'one bar each, two beats a chord' : 'two bars each, ii and V sharing a bar');
  const movesName = (l) => (l.every((m) => m.name === l[0].name) ? l[0].name : ['ii–V', 'V–I', 'ii–V–I'].find((n) => n.length === l[0].name.replace('ø', '').length)); // (major and minor ones together: the major name)
  const moveChords = (l) => l.map((m) => m.chs.map((c) => c.name).join(' ')).join(' · ');
  function dealCustom() {
    const { set, n } = cur.names, chs = set.map(chordByKey), q = Array(BARS * 4).fill(null), pick = (l) => l[Math.floor(Math.random() * l.length)];
    const prog = quizChords(chs);
    // The numbers: 3, 5 or 7 at random, none of a chord's three left far behind the others; never the note just played,
    // nor a number twice in a bar, nor (when it can be helped) the same bar this chord had the last time it came. Any
    // stricter and there is nothing left to choose: the numbers go round in a circle.
    const asked = {}, before = {}, end = BARS * 4 + (n === 3 ? 1 : 0);
    let p = null, dir = Math.random() < 0.5 ? 1 : -1;
    for (let i = 0; i < end; i += n === 1 ? 4 : 2) {
      const ch = prog[(i >> 2) % BARS], c = asked[ch.key] = asked[ch.key] || [0, 0, 0, 0], was = dir, last = n === 1 || (i & 3), inBar = (i & 3) ? q[i - 2].k : 0;
      const pitches = (k) => { const l = []; for (let m = LOW; m <= sweepTop(); m++) if (m % 12 === ch.pcs[k]) l.push(m); return l; };
      const all = [1, 2, 3].filter((k) => k !== inBar && (p === null || ch.pcs[k] !== p % 12)), ahead = p === null ? all : all.filter((k) => pitches(k).some((m) => (dir > 0 ? m > p : m < p))); // (the line goes on while any of the chord's numbers is left that way, and turns only when none is)
      const can = ahead.length ? ahead : all, fresh = can.filter((k) => !last || before[ch.key] !== inBar + ' ' + k), from = fresh.length ? fresh : can;
      const least = Math.min(c[1], c[2], c[3]), even = from.filter((k) => c[k] <= least + 1), k = pick(even.length ? even : from), t = pitches(k);
      c[k]++; if (last) before[ch.key] = inBar + ' ' + k;
      const on = () => (dir > 0 ? t.find((m) => m > p) : t.slice().reverse().find((m) => m < p)); // the nearest one ahead
      if (p === null) { p = pick(t); if (p > sweepTop() - 5) dir = -1; else if (p < LOW + 5) dir = 1; } else { if (on() === undefined) dir = -dir; p = on(); }
      q[i] = { midi: p, k, dir, turn: !i || dir !== was };
    }
    return { prog, q };
  }
  const askName = (i) => { const q = cur.q[i], ch = chordAt(i >> 2); return 'the ' + ch.degs[q.k] + ' of ' + ch.name + ' is ' + noteAs(ch, q.midi); };
  // The pitches chord tone i may be: the line's own, or, after a slip, the same tone reached from the last one played.
  function askPitches(i) {
    const q = cur.q[i], out = [q.midi]; let prev = null;
    for (let j = i - 1; j >= 0 && !prev; j--) if (cur.q[j]) prev = run.bars[j >> 2].notes[j & 3];
    if (prev) { let m = prev.midi + q.dir; while (m >= LOW && m <= HIGH && m % 12 !== q.midi % 12) m += q.dir; if (m >= LOW && m <= HIGH && m !== q.midi) out.push(m); }
    return out;
  }
  function askWant(i) { // any beat of the custom quiz: { ok(m), why() }
    if (cur.q[i]) return { ok: (m) => askPitches(i).includes(m), why: () => askName(i) };
    if ((i & 3) === 3 && cur.q[i + 1]) return { ok: (m) => askPitches(i + 1).some((x) => Math.abs(m - x) === 1), why: () => 'beat 4 had to be a half step above or below ' + noteAs(chordAt((i + 1) >> 2), cur.q[i + 1].midi) + ', where ' + (i + 1 < BARS * 4 ? 'the next bar starts' : 'the line goes on, back on the first chord') };
    return { ok: () => true, why: () => '' };
  }
  function placeAsk(i, midi) {
    const q = cur.q[i], s = i & 3, walk = cur.names.n === 3, bar = run.bars[i >> 2], pc = midi % 12, ch = chordAt(i >> 2), k = ch.pcs.indexOf(pc), name = ch.scale[pc], oc = Math.floor(midi / 12) - 1 + (name[0] === 'C' && pc === 11 ? 1 : 0);
    if (!q && !walk) { const state = opt().one ? 'over' : 'no'; bar.notes[s] = { pc, midi, k, state, rest: true }; show(i, state, name, oc); return; } // (one a bar: what is heard in the rests costs nothing; two a bar: as in Top to bottom)
    const ok = askWant(i).ok(midi), state = !q && s === 1 ? 'free' : ok ? 'ok' : 'no';
    bar.notes[s] = { pc, midi, k, state, oct: !!q && !ok && pc === q.midi % 12 };
    show(i, state, name, oc);
    if (walk || k >= 0) slots[i].append(el('span', 'deg', walk && s === 3 ? HALF : k >= 0 ? ch.degs[k] : CL_DEG[(pc - ch.root + 12) % 12]));
  }
  const customPlay = () => 'The chords you ticked, in random order. ' + { 1: 'Play one note a bar, on beat 1; beats 2, 3 and 4 are rests.', 2: 'Play on beats 1 and 3; beats 2 and 4 are rests, and a note there costs a note.', 3: 'Walk it: a chord tone on beat 1, any note on 2, a chord tone on 3, and on 4 (\u00bd) a half step above or below the next bar\u2019s beat 1. The last bar leads back to the first chord: the number it leads to is under its \u00bd.' }[cur.names.n] + ' Each chord tone is a 3, 5 or 7 picked at random. The line is Top to bottom: the first note is written in, and each number after it is the nearest one above the chord tone before, up through your range; when none of the chord\u2019s 3, 5 and 7 is left below your top note it turns, and each is the nearest one below, down to F1. A small arrow shows where it turns, and stays there after you play the note. The numbers show a bar ahead: say the name of each note, then play it. The octave counts: after a slip, go back to the line or carry on from the note you played. The keys on the screen play the right octave for you.';
  function askWhy(b) { // what a bar of the custom quiz says
    const bar = run.bars[b], out = [];
    for (let s = 0; s < 4; s++) {
      const i = b * 4 + s, q = cur.q[i], n = bar.notes[s];
      if (!q && cur.names.n === 3) { if (!n && s === 1) out.push('missed beat 2'); else if (!n || n.state === 'no') out.push(askWant(i).why()); else if (run.slip && run.slip[i]) out.push('beat 4 was not right the first time'); continue; }
      if (!q) { if (n && n.state === 'no') out.push('beat ' + (s + 1) + ' is a rest: no note there'); continue; }
      if (n && n.oct) out.push(noteAs(chordAt(b), n.midi) + ' was the right note in the wrong octave: it had to be ' + noteAs(chordAt(b), q.midi));
      else if (!n || n.state === 'no') out.push(askName(i));
      else if (run.slip && run.slip[i]) out.push(askName(i) + ' (found, but not the first time)');
    }
    return out.join('; ');
  }
  function customBar(box, picked) { // (picked(): the keys of the chords ticked) the toggle, and when it is on: the exercise, the order of the chords, and the button that opens it on the ticked chords
    const t = el('button', 'lv-warm cq-tog' + (cqOn ? ' on' : ''), 'New chord quiz');
    t.setAttribute('aria-pressed', cqOn);
    t.onclick = () => { cqOn = !cqOn; cqKeys = []; cqOrder = 'r'; cqLen = 'l'; const y = box.scrollTop; renderProgress(); box.scrollTop = y; };
    box.append(t);
    if (!cqOn) return null;
    // Save (28 Dec 2026, the player's ask: to go back to the chords of a quiz and try them with other exercises and
    // orders) keeps the chords ticked as a chord quiz (see quizSection), and reads Remove when they are one as they stand.
    const row = el('div', 'cq-sets'), keep = el('button', 'cq-keep');
    keep.onclick = () => { const l = picked(), j = cqSets().findIndex((x) => cqSame(x, l)); if (j >= 0) cqSets().splice(j, 1); else if (l.length) { cqSets().unshift(l.slice()); cqSets().splice(CQ_SETS); } save('tracker-prefs', prefs); const y = box.scrollTop; renderProgress(); box.scrollTop = y; };
    const pan = el('div', 'cq-pan'), sel = el('select', 'cq-ex'), txt = el('p', 'pick-note'), make = el('button', 'cq-make'), ord = el('select', 'cq-ex cq-ord'), len = el('select', 'cq-ex cq-ord'), ordTxt = el('p', 'pick-note');
    len.setAttribute('aria-label', 'Length of each progression');
    ord.setAttribute('aria-label', 'Order of the chords');
    sel.setAttribute('aria-label', 'Exercise');
    cqList().forEach((E) => { const o = el('option', '', E.name); o.value = E.id; sel.append(o); });
    sel.value = cqEx().id;
    const draw = () => {
      const chs = picked().map(chordByKey).filter(Boolean), k = chs.length, M = cqMoves(chs), kinds = KINDS.filter((x) => M[x].length), now = kinds.includes(+cqOrder) ? cqOrder : 'r';
      const at = cqSets().findIndex((x) => cqSame(x, picked()));
      keep.textContent = at >= 0 ? 'Remove' : 'Save'; keep.disabled = at < 0 && !k;
      txt.textContent = cqEx().line;
      ord.textContent = '';
      [['r', 'Random order']].concat(kinds.map((x) => [String(x), movesName(M[x]) + (M[x].length === 1 ? ': ' + moveChords(M[x]) : ', ' + M[x].length + ' of them')])).forEach(([v, name]) => { const o = el('option', '', name); o.value = v; ord.append(o); });
      ord.value = now; ord.disabled = !kinds.length;
      len.hidden = now === 'r'; len.textContent = '';
      (now === '251' ? [['l', 'Over four bars: ii, V, I, I'], ['s', 'Over two bars: ii V in one bar, then I']] : [['l', 'Over two bars: a chord a bar'], ['s', 'In one bar: two beats a chord']]).forEach(([v, name]) => { const o = el('option', '', name); o.value = v; len.append(o); });
      len.value = cqLen;
      const L = now === 'r' ? null : M[now], out = L ? chs.filter((c) => !L.some((m) => m.chs.includes(c))) : [];
      ordTxt.textContent = L ? (cqLen === 's' ? { 25: 'Each bar: ii for two beats, then V.', 51: 'Each bar: V for two beats, then I.', 251: 'Two bars: ii and V, two beats each, then I for a bar.' }[now] : 'Four bars each: ' + { 25: 'ii, V, ii, V', 51: 'V, I, V, I', 251: 'ii, V, I, I' }[now] + '.') + (L.length > 1 ? ' ' + moveChords(L) + ', mixed.' : '') + (out.length ? ' Left out: ' + out.map((c) => c.name).join(', ') + '.' : '') : kinds.length ? 'Your chords can also be played as ' + kinds.map((x) => movesName(M[x])).join(', ').replace(/, ([^,]*)$/, ' or $1') + '.' : 'Tick a ii and its V, or a V and its I, to play them as a progression.';
      make.disabled = !k; make.textContent = k ? 'Play it on ' + k + (k === 1 ? ' chord' : ' chords') : 'Tick the chords you want';
    };
    sel.onchange = () => { prefs.cqEx = sel.value; save('tracker-prefs', prefs); draw(); };
    ord.onchange = () => { cqOrder = ord.value; draw(); };
    len.onchange = () => { cqLen = len.value; draw(); };
    make.onclick = () => openCustom();
    row.append(make, keep); pan.append(sel, txt, ord, len, ordTxt, row); box.append(pan); draw();
    return draw;
  }
  function openCustom() {
    const E = cqEx(), T = notesTotals(), picks = cqKeys.filter((key) => T.C[key] && chordByKey(key)), back = pstack.slice(), key = 'cq-' + E.id;
    if (!picks.length) return;
    const all = cqMoves(picks.map(chordByKey))[cqOrder], moves = all && all.length ? (cqLen === 's' ? all.map(cqShort) : all) : null, set = moves ? picks.filter((x) => moves.some((m) => m.chs.some((c) => c.key === x))) : picks;
    BARS = Math.max(12, (moves ? moves.length : Math.ceil(set.length / 4)) * 4); // (every chord, or every progression, at least once)
    setStage(toneRec(key).at || 's');
    $('progress').hidden = true;
    history.pushState({ chord: 1 }, '');
    cur = Object.assign({ half: null, tune: null, key, name: CUSTOM, tex: { key: null, id: E.id }, quiz: { set, back, moves, vary: (moves || set).length > 1 } }, exKind(E)); // (vary: the order is another one each run)
    Object.assign(cur, quizDeal());
    page('Quiz \u00b7 ' + (moves ? movesName(moves).replace(/–/g, '–\u2060') : CUSTOM), true); // (no break inside the numerals)
  }
  // One deal of it: the chords in a new order, and the exercise's own start note or numbers on them. After a run it waits
  // in cur.next until the bars are drawn again (buildBars), so that the run just played stays as it was on the page.
  function quizDeal() {
    const was = cur.prog, wasH = cur.half, E = exDef(cur.tex.id), Q = cur.quiz, order = Q.moves ? quizOrder(Q.moves, BARS / 4, (a, b) => a === b) : null, P = Q.part, ptc = P && tuneChords(P.key), take = (l) => Array.from({ length: P.n * P.reps }, (_, b) => l[P.from + b % P.n]), d = P ? { prog: take(ptc.prog), half: ptc.half && take(ptc.half).some(Boolean) ? take(ptc.half) : null, start: null } : { prog: order ? order.flatMap((m) => m.bars) : quizChords(Q.set.map(chordByKey)), half: order && order[0].short ? order.flatMap((m) => m.half) : null, start: null }; // (a passage: the song's bars as they stand, round and round)
    cur.prog = d.prog; cur.half = d.half;
    if (E.aim) Object.assign(d, { aim: dealAim(), aimRep: false, aimMiss: null }); else if (!E.pat && !E.any) for (let n = 0; n < 50 && (!d.start || (cur.start && d.start.midi === cur.start.midi && d.start.dir === cur.start.dir)); n++) d.start = zigStart(); // (never the last one again: on one progression that would be the same line)
    cur.prog = was; cur.half = wasH;
    return d;
  }
  // A full run of it. A pass moves the next run up a tempo and goes in the practice history; nothing goes in the tunes'
  // own records (tracker-ex). Written, seen written and training wheels are practice, as on a tune.
  function quizRecord(r) {
    const E = exDef(cur.tex.id), N = fN(), R = fRight(r), pass = r.fixing ? !r.stops : fOK(R.ok, N), W = !!written(), free = r.fixing || W || seenLine() || triOn() || !!(E.aim && !aimFull()), rec = toneRec(cur.key), i = EXSTAGES.indexOf(r.stage);
    let up = '', more = W ? ' Written: practice, not counted.' : free ? ' Practice, not counted.' : '';
    if (!free && pass) {
      const key = pkey(cur.key), d = log[today()] = log[today()] || {}, l = d[key] = d[key] || []; if (!l.includes(r.stage)) { l.push(r.stage); save('tracker-log', log); }
      const nx = EXSTAGES[i + 1]; rec.fails = 0; rec.at = nx || r.stage; setStage(rec.at);
      if (nx) up = ' ' + stName(nx); else more = ' That is the top tempo.';
    } else if (!free) {
      rec.at = r.stage; rec.fails = (rec.fails || 0) + 1;
      more = ' Under ' + F_PCT + ': ' + fMark(N) + ' to pass.' + (rec.fails >= 2 && i > 0 ? ' ' + rec.fails + ' runs in a row under it: play it ' + stName(EXSTAGES[i - 1]) + ' for a while.' : '');
    }
    save('tracker-tones', toneData);
    const same = !pass && (W || !!(E.aim && aimSame()));
    if (E.aim) { cur.aimMiss = pass ? null : cur.aim; if (same && !W) cur.aimRep = true; }
    if (!same) { cur.next = quizDeal(); cur.wNew = W; }
    whyHere();
    const head = r.fixing ? fixSum(r) : R.ok + ' of ' + N + (opt().any ? ' points (' : ' notes (') + Math.round(R.ok / N * 100) + '%)' + (pass ? ' \u2713' : '') + '.' + more;
    const what = cur.quiz.vary ? (cur.quiz.moves ? 'the progressions in a new order' : 'the chords in a new order') : E.aim ? E.deal || 'new numbers' : E.any || E.ds ? 'the same chords' : 'a new line';
    return [head + (R.tn === null ? '' : ' In tune: ' + R.tn + '%.') + ' Next run' + up + ': ' + (same ? 'the same again.' : what + (cur.next.start && !W ? ', ' + startLine(cur.next.start, cur.next.prog[0]) : '') + '.'), pass ? '' : 'bad'];
  }
  // The run's cards, one a bar: { ch, k }. One chord: every other bar, each of its tones twice, and two other chords
  // between (missed ones first, then chords of the same tune), so that no shape can be repeated. Several: shared out evenly.
  function nameCards() {
    const mix = (l) => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
    const X = cur.names.key, one = X !== ALLWEAK, near = [], weak = weakChords().filter((key) => key !== X);
    const add = (key) => { if (key !== X && !near.includes(key)) near.push(key); };
    const tunes = focusTunes().map((o) => chordsOf(tuneChords(o.key)).map((c) => c.key)), mine = tunes.filter((l) => l.includes(X));
    (one ? mix(weak.slice(0, 4)) : weak.slice(0, 4)).forEach(add);
    if (near.length < (one ? 2 : 4)) mix([...new Set([].concat(...(mine.length ? mine : tunes)))]).forEach(add);
    const of = (key, n) => { const ch = chordByKey(key), ks = []; while (ks.length < n) ks.push(...mix([1, 2, 3])); return ks.slice(0, n).map((k) => ({ ch, k })); };
    const pc = (x) => x.ch.pcs[x.k];
    let out = [];
    for (let n = 0; n < 3000; n++) {
      if (one) { const a = mix(of(X, 6)), b = mix([...of(near[0], 3), ...of(near[1], 3)]); out = a.flatMap((x, i) => [x, b[i]]); } else out = mix([].concat(...near.slice(0, 4).map((key) => of(key, 3))));
      if (out.every((x, i) => !i || (x.ch.key !== out[i - 1].ch.key && pc(x) !== pc(out[i - 1])))) break;
    }
    return out;
  }
  function openNames(key) { // from the Progress page; Back returns to it (see popstate)
    const back = pstack.slice(), one = key !== ALLWEAK;
    BARS = 12;
    setStage(toneRec(key).at || 's');
    $('progress').hidden = true;
    history.pushState({ chord: 1 }, '');
    cur = { prog: [chordByKey(one ? key : weakChords()[0])], half: null, key, name: one ? chordByKey(key).name : ALLWEAK, exId: 'names', opt: { one: true }, names: { key, back } };
    page('Quiz' + (one ? ' \u00b7 ' + cur.name : ''), true);
  }
  const toneAt = (ch, k) => 'the ' + ch.degs[k] + ' of ' + ch.name + ' is ' + ch.names[k], toneName = (b) => toneAt(chordAt(b), calls[b]);
  function placeName(i, midi) {
    if (cur.q) return placeAsk(i, midi);
    const b = i >> 2, bar = run.bars[b], pc = midi % 12, ch = chordAt(b), k = ch.pcs.indexOf(pc), rest = (i & 3) > 0, state = rest ? 'over' : k === calls[b] ? 'ok' : 'no', name = ch.scale[pc];
    bar.notes[i & 3] = { pc, midi, k, state, rest };
    show(i, state, name, Math.floor(midi / 12) - 1 + (name[0] === 'C' && pc === 11 ? 1 : 0)); // (on a rest: a string ringing on, say. Grey, and it costs nothing)
    if (!rest && k >= 0) slots[i].append(el('span', 'deg', ch.degs[k]));
  }
  // What a full run says about each chord's tones. Top to bottom: the chord tone each beat wanted. The right note in the
  // wrong octave, one out of tune and a silent beat say nothing about knowing it; the run's first note is written in.
  function tallyTones(r) {
    const put = (key, k, ok) => { if (k < 0) return; const t = toneRec(key).t; t[k] = (t[k] + (ok ? '1' : '0')).slice(-TONES); };
    const names = !!cur.names, bad = names ? fRight(r).miss : [];
    r.bars.forEach((bar, b) => bar.notes.forEach((n, s) => {
      const i = b * 4 + s, ch = chordOn(i);
      if (cur.q) { if (i && cur.q[i] && !(n && n.oct)) put(ch.key, cur.q[i].k, !bad.includes(i)); return; } // (the first note is written in)
      if (names) { if (!s) put(ch.key, calls[b], !bad.includes(i)); return; }
      if (!n || n.rest || n.near || n.want === undefined || !i) return;
      if (n.state === 'ok' || n.pc !== n.want % 12) put(ch.key, ch.pcs.indexOf(n.want % 12), n.state === 'ok' && !(r.slip && r.slip[i]));
    }));
    save('tracker-tones', toneData);
  }
  function namesRecord(r) {
    const N = fN(), R = fRight(r), pass = fOK(R.ok, N), rec = toneRec(cur.names.key), i = EXSTAGES.indexOf(r.stage), key = pkey(cur.key);
    tallyTones(r);
    const learn = [...new Set(cur.q ? R.miss.filter((x) => cur.q[x] && !(r.bars[x >> 2].notes[x & 3] || {}).oct).map((x) => toneAt(chordAt(x >> 2), cur.q[x].k)) : R.miss.map((x) => toneName(x >> 2)))];
    let more = learn.length ? ' To learn: ' + learn.slice(0, 6).join('; ') + (learn.length > 6 ? '; and ' + (learn.length - 6) + ' more' : '') + '.' : '';
    if (pass) {
      const d = log[today()] = log[today()] || {}, l = d[key] = d[key] || []; if (!l.includes(r.stage)) { l.push(r.stage); save('tracker-log', log); }
      rec.fails = 0; rec.at = EXSTAGES[Math.min(i + 1, EXSTAGES.length - 1)]; setStage(rec.at);
      more += i + 1 < EXSTAGES.length ? ' The next run is ' + stName(rec.at) + ': less time to find each one.' : ' That was the top tempo.';
    } else {
      rec.fails = (rec.fails || 0) + 1; rec.at = r.stage;
      if (rec.fails >= 2 && i > 0) more += ' ' + rec.fails + ' misses in a row: play it ' + stName(EXSTAGES[i - 1]) + ', then come back up.';
    }
    save('tracker-tones', toneData);
    if (cur.q) { cur.next = dealCustom(); more += ' Next run: ' + startLine(cur.next.q[0]) + '.'; }
    return [R.ok + ' of ' + N + (cur.q ? ' right (' + Math.round(R.ok / N * 100) + '%)' : ' named') + (pass ? ' \u2713' : '') + '.' + more, pass ? '' : 'bad'];
  }
  function notesPage(box) {
    const T = notesTotals(), keys = Object.keys(T.C).filter(chordByKey);
    quizSection(box); // (always: a passage of a song needs no notes played yet) // (where Chords to learn was until 28 Dec 2026: namesSection is still there, and the quiz on a chord's 3, 5 and 7 opens from the chord's own page)
    if (!keys.length) { box.append(el('p', 'pick-note', 'Nothing yet. Play any exercise with your instrument, and the notes you play on each chord, and how well in tune each one was, will show here. It counts from this version on: earlier runs were not kept note by note. Notes tapped on the keyboard are not counted.')); return; }
    if (T.weeks > 4) box.append(spanSeg());
    const tot = sumN(Object.values(T.C).map(sumN)), sum = el('div', 'pline');
    sum.append(el('span', '', tot[0] + ' notes on ' + keys.length + (keys.length > 1 ? ' chords ' : ' chord ') + T.span + '. Within 20 cents:'), tuneB(tot));
    box.append(sum, el('h3', 'day-head', 'Range on each chord'));
    const redo = customBar(box, () => cqKeys.filter((key) => keys.includes(key))); // (the custom quiz: a checkbox on each chord while it is being built)
    const head = el('div', 'rrow rhead'); if (redo) head.append(el('span', 'cq-box none')); head.append(el('b', '', '')); head.insertAdjacentHTML('beforeend', rangeStrip()); head.append(el('b', '', '')); box.append(head);
    keys.map((key) => { const ch = chordByKey(key), c = T.C[key], ms = Object.keys(c).map(Number), tones = rowsOf(ch); return { key, ch, c, a: sumN(c), lo: Math.min(...ms), hi: Math.max(...ms), tones, got: tones.filter((m) => c[m]).length }; })
      .sort((x, y) => x.ch.root - y.ch.root || TYPES.indexOf(x.ch.type) - TYPES.indexOf(y.ch.type)) // (by root from C to B, and on a root from the major to the diminished, to find a chord by its name: 28 Dec 2026, the player's ask; it was the most played first)
      .forEach((x) => {
        const b = el('button', 'rrow'), top = el('span', 'rtop');
        top.append(el('b', '', x.ch.name)); top.insertAdjacentHTML('beforeend', rangeStrip(x.ch, x.c)); top.append(tuneB(x.a));
        b.append(top, el('span', 'rsub', noteAs(x.ch, x.lo) + (x.hi > x.lo ? ' to ' + noteAs(x.ch, x.hi) : '') + ' · ' + x.got + ' of its ' + x.tones.length + ' chord tones · ' + x.a[0] + (x.a[0] === 1 ? ' note' : ' notes')));
        b.setAttribute('aria-label', x.ch.name + ': played from ' + noteName(x.lo) + ' to ' + noteName(x.hi) + ', ' + x.got + ' of its ' + x.tones.length + ' chord tones' + (x.a[1] >= 3 ? ', within 20 cents ' + pct(x.a[2] / x.a[1]) : ''));
        b.onclick = () => pushView({ kind: 'nchord', key: x.key });
        if (redo) {
          const mark = el('span', 'cq-box'), set = () => { const on = cqKeys.includes(x.key); b.classList.toggle('picked', on); b.setAttribute('aria-checked', on); mark.textContent = on ? '\u2713' : ''; };
          top.prepend(mark); b.setAttribute('role', 'checkbox'); set();
          b.onclick = () => { const j = cqKeys.indexOf(x.key); if (j < 0) cqKeys.push(x.key); else cqKeys.splice(j, 1); set(); redo(); };
        }
        box.append(b);
      });
    box.append(el('p', 'pick-note', 'A line is a chord, in order of its root from C to B. The strip runs from F1 to E4, a square a semitone: blue is a chord tone you played, violet another note you played on that chord, brighter is more often, and a dot is a chord tone you have not played. On the right: how often your notes on that chord were within 20 cents. Tap a chord for each of its notes.'));
    box.append(notesMap(T.P, 'from everything you played with your instrument ' + T.span + ', on any chord'));
  }
  // One chord: every note played on it and every chord tone not played, low to high, each with how often and how well in tune.
  function notesChord(box, key) {
    const ch = chordByKey(key), c = notesTotals().C[key] || {}, ms = Object.keys(c).map(Number), tones = rowsOf(ch), a = sumN(c);
    $('progress-title').textContent = ch.name;
    if (Object.keys(notesData).length > 4) box.append(spanSeg());
    { const b = el('button', 'lv-warm', 'Quiz: its 3, 5 and 7'); b.onclick = () => openNames(key); box.append(b, el('p', 'pick-note', 'Asked so far: ' + toneLine(key) + '.')); }
    if (!ms.length) { box.append(el('p', 'pick-note', 'Not played in these weeks.')); return; }
    const lo = Math.min(...ms), hi = Math.max(...ms), got = tones.filter((m) => c[m]), not = tones.filter((m) => !c[m]), most = Math.max(...ms.map((m) => c[m][0]));
    box.append(el('p', 'pick-note', 'Played from ' + noteAs(ch, lo) + ' to ' + noteAs(ch, hi) + ' (' + (hi - lo) + ' semitones of the ' + (HIGH - LOW) + ' from F1 to E4). ' + got.length + ' of its ' + tones.length + ' chord tones played' + (a[1] >= 3 ? ', and ' + pct(a[2] / a[1]) + ' of your notes on it within 20 cents, on average ' + Math.round(a[4] / a[1]) + ' cents off' : '') + '.'));
    const tab = el('div', 'ntab');
    ['Note', 'Played', 'In tune', 'Leans'].forEach((h) => tab.append(el('span', 'ph', h)));
    [...new Set(tones.concat(ms))].sort((x, y) => x - y).forEach((m) => {
      const x = c[m], k = ch.pcs.indexOf(m % 12), nm = el('span', 'pk' + (x ? '' : ' off'), noteAs(ch, m));
      nm.append(el('i', k >= 0 ? 'ct' : '', k >= 0 ? ch.degs[k] : INTV[(m - ch.root + 120) % 12]));
      tab.append(nm);
      if (!x) { const e = el('span', 'nnone', 'not played'); tab.append(e); return; }
      const bar = el('span', 'nbar'), u = el('u'); u.style.width = Math.max(4, Math.round(x[0] / most * 100)) + '%'; if (k < 0) u.classList.add('other'); bar.append(u, el('em', '', String(x[0]))); tab.append(bar, tuneB(x));
      const lean = x[1] >= 3 ? Math.round(x[3] / x[1]) : null;
      tab.append(el('span', 'nlean' + (lean !== null && Math.abs(lean) >= 8 ? ' out' : ''), lean === null ? '' : Math.abs(lean) < 3 ? 'centred' : Math.abs(lean) + '¢ ' + (lean > 0 ? 'sharp' : 'flat')));
    });
    box.append(tab, el('p', 'pick-note', 'A row is a note, low at the top, with the chord tone it is (1 3 5 7) or, in violet, what other note of the chord’s key it is. Played: how often, against the note you played most on this chord. In tune: how often it was within 20 cents (… too few to say, – not measured). Leans: its average, when that is 3 cents or more off.'));
    const worst = ms.filter((m) => c[m][1] >= 5 && c[m][2] / c[m][1] < 0.7).sort((x, y) => c[x][2] / c[x][1] - c[y][2] / c[y][1]).slice(0, 4);
    if (worst.length) box.append(el('p', 'rep-line', 'Most often out on this chord: ' + worst.map((m) => { const l = Math.round(c[m][3] / c[m][1]); return noteAs(ch, m) + ' (' + pct(c[m][2] / c[m][1]) + (Math.abs(l) >= 3 ? ', ' + (l > 0 ? 'sharp' : 'flat') : '') + ')'; }).join(', ') + '.'));
    if (not.length) box.append(el('p', 'rep-line', 'Chord tones not played yet: ' + not.map((m) => noteAs(ch, m)).join(', ') + '.'));
  }
  function renderProgress() {
    const box = $('progress-body'), v = pstack[pstack.length - 1], st = pstage(), W = st.at ? weeksAt(st.at) : {};
    box.textContent = '';
    if (v.kind === 'ftune') return fTuneStats(box, v.key);
    if (v.kind === 'nchord') return notesChord(box, v.key);
    if (v.kind === 'grid') { // first what was played, in any exercise; under it the tune sessions, when there are any
      $('progress-title').textContent = 'Progress';
      notesPage(box);
      if (!st.at) return;
      box.append(el('h3', 'day-head', 'Tune sessions'));
    }
    if (!st.at) { $('progress-title').textContent = 'Progress'; box.append(el('p', 'pick-note', 'Nothing yet. Play a tune, and every chord in it will show here.')); return; }
    // The tempo: sessions at different tempos are not mixed, since the same chord is harder faster.
    const seg = el('div', 'pseg');
    st.all.forEach((s) => { const b = el('button', s === st.at ? 'on' : '', s === 's' ? 'Stepped' : s); b.onclick = () => { prefs.pstage = s; save('tracker-prefs', prefs); renderProgress(); }; seg.append(b); });
    if (st.all.length > 1) box.append(seg);
    const what = st.at === 's' ? 'stepped' : 'at ' + st.at;
    if (v.kind === 'grid') {
      $('progress-title').textContent = 'Progress';
      const allKeys = Object.keys(W), ser = seriesOf(W, allKeys), grid = el('div', 'pgrid');
      if (ser.length > 1) { const c = el('div', 'pline'); c.append(el('span', '', 'Beats 1 and 3 on a chord tone, all chords, by week')); c.insertAdjacentHTML('beforeend', trend(ser.slice(-12).map((x) => measure(x.a).right))); c.append(el('b', '', pct(measure(ser[ser.length - 1].a).right))); box.append(c); }
      grid.append(el('span'));
      FIVE.forEach((type, t) => { const b = el('button', 'phead', type.label); b.setAttribute('aria-label', 'All ' + type.label + ' chords'); b.onclick = () => pushView({ kind: 'fam', t }); grid.append(b); });
      ROOTS.forEach((name, root) => {
        const rb = el('button', 'phead', name);
        rb.setAttribute('aria-label', 'All ' + name + ' chords');
        rb.onclick = () => pushView({ kind: 'fam', root });
        grid.append(rb);
        FIVE.forEach((type, t) => {
          const s1 = seriesOf(W, [ckey(root, t)]), b = el('button', 'pcell'), full = cname(root, t);
          if (!s1.length) { b.classList.add('none'); b.textContent = '·'; b.setAttribute('aria-label', full + ', not met yet'); b.onclick = () => toast('No tune you have played ' + what + ' has ' + full + ' in it yet.'); grid.append(b); return; }
          const m = nowOf(s1), mv = movedOf(s1);
          if (m.score === null) { b.classList.add('few'); b.append(el('span', '', '…')); }
          else { const h = hueOf(m.score); b.style.background = 'hsl(' + h + ' 42% 26%)'; b.style.borderColor = 'hsl(' + h + ' 55% 44%)'; b.append(el('span', '', String(Math.round(m.score * 100)))); }
          if (mv) b.append(el('i', mv > 0 ? 'up' : 'down', mv > 0 ? '▲' : '▼'));
          b.setAttribute('aria-label', full + (m.score === null ? ', too few notes yet' : ', ' + pct(m.score)) + (mv ? (mv > 0 ? ', up' : ', down') : ''));
          b.onclick = () => pushView({ kind: 'chord', root, t });
          grid.append(b);
        });
      });
      box.append(grid, el('p', 'pick-note', 'A square is a chord, from your tune sessions ' + what + '. Its number and colour are the weakest of three things over the last four weeks you played it: beats 1 and 3 on a chord tone, all four notes used, and those notes in tune. ▲ and ▼ are against the weeks before. … is too few notes to say, and a dot is a chord no tune has given you yet. Tap a square for the chord, or a name at the edge for the whole row or column.'));
      box.append(notesMap(pitchTotals(st.at), 'from your tune sessions ' + what + ' over the last four weeks you played')); // every note, with its tuning
      return;
    }
    // A chord, or a family of them: the same page.
    const one = v.kind === 'chord', ch = one ? chordOf(v.root, TYPES[v.t]) : null;
    const members = [];
    ROOTS.forEach((_, root) => FIVE.forEach((_t, t) => { if (one ? root === v.root && t === v.t : v.root !== undefined ? root === v.root : t === v.t) members.push({ root, t, key: ckey(root, t) }); }));
    const ser = seriesOf(W, members.map((x) => x.key)), title = one ? ch.name : v.root !== undefined ? 'All ' + ROOTS[v.root] + ' chords' : 'All ' + TYPES[v.t].label + ' chords';
    $('progress-title').textContent = title;
    if (!ser.length) { box.append(el('p', 'pick-note', 'No tune you have played ' + what + ' has ' + (one ? 'this chord' : 'any of these chords') + ' in it yet.')); return; }
    const m = nowOf(ser), wk = ser.slice(-12), per = (f) => wk.map((x) => f(measure(x.a)));
    const NAMES = { right: 'beats 1 and 3 on a chord tone', vary: 'using all four notes', intune: 'playing them in tune' };
    box.append(el('p', 'pick-note', ser.length + (ser.length > 1 ? ' weeks' : ' week') + ' of sessions ' + what + '. The numbers are the last four of them together; each line is a point a week.' + (m.score === null ? ' Too few notes yet for an overall number.' : ' Overall ' + pct(m.score) + ': the weakest part is ' + NAMES[m.weak] + '.')));
    const row = (label, val, vals, weak, col) => { const r = el('div', 'prow' + (weak ? ' weak' : '')); r.append(el('span', 'pk', label), el('b', '', val === null ? '–' : pct(val))); r.insertAdjacentHTML('beforeend', trend(vals, col)); return r; };
    box.append(el('h3', 'day-head', 'The three parts'));
    box.append(row('Beats 1 and 3 on a chord tone', m.right, per((x) => x.right), m.weak === 'right'), row('All four notes used', m.vary, per((x) => x.vary), m.weak === 'vary'), row('Chord tones in tune', m.intune, per((x) => x.intune), m.weak === 'intune'));
    // Its four notes: how much each is used, and how often each is in tune.
    const degs = one ? ch.degs : v.root === undefined ? TYPES[v.t].deg : ['1', '3', '5', '7'];
    const tones = el('div', 'ptones');
    ['', 'used', '', 'in tune', ''].forEach((h) => tones.append(el('span', 'ph', h)));
    degs.forEach((d, k) => {
      tones.append(el('span', 'pk', d + (one ? ' · ' + ch.names[k] : '')), el('b', m.share[k] !== null && m.share[k] < 0.06 ? 'low' : '', m.share[k] === null ? '–' : pct(m.share[k])));
      tones.insertAdjacentHTML('beforeend', trend(per((x) => x.share[k]).map((x) => (x === null ? null : Math.min(1, x * 2))))); // (drawn to 50%: a quarter each is even)
      tones.append(el('b', m.tune[k] !== null && m.tune[k] < 0.5 ? 'low' : '', m.tune[k] === null ? '–' : pct(m.tune[k])));
      tones.insertAdjacentHTML('beforeend', trend(per((x) => x.tune[k]), '#4cc274'));
    });
    box.append(el('h3', 'day-head', one ? 'Its four notes' : 'The four notes'), el('p', 'pick-note', 'Used: the share of your chord tones on beats 1 and 3 that were this note. A quarter each is even. In tune: within 20 cents.'), tones);
    if (one) box.append(chordChart(ch, st.at, what));
    box.append(el('h3', 'day-head', 'Beat by beat'));
    box.append(row('Beat 1 on a chord tone', m.b1, per((x) => x.b1)), row('Beat 3 on a chord tone', m.b3, per((x) => x.b3)), row('Beat 4 leading into ' + (one ? 'it' : 'them'), m.ap, per((x) => x.ap)));
    if (one) {
      const from = openTunes().filter((o) => chordsOf(tuneChords(o.key)).some((c) => c.key === ch.key)), ws = [];
      Object.keys(work).forEach((key) => work[key].forEach((w) => { if (!w.won && !w.parked && w.c && chordsOf(tuneChords(key)).some((c) => c.name === w.c && c.key === ch.key)) ws.push(w); }));
      box.append(el('h3', 'day-head', 'Where it comes from'), el('p', 'rep-line', from.length ? from.map((o) => tname(o.t, o.k)).join(', ') + '.' : 'A tune that is not open now.'));
      ws.forEach((w) => { const tu = tuneOf(w.key); box.append(el('p', 'rep-line', 'Exercise open on ' + tname(tu.t, tu.k) + ': ' + wText(w)[0] + '.')); });
      return;
    }
    // A family's chords, the weakest first.
    const list = members.map((x) => { const s1 = seriesOf(W, [x.key]); return s1.length ? Object.assign({ m: nowOf(s1), mv: movedOf(s1) }, x) : null; }).filter(Boolean).sort((x, y) => (x.m.score === null ? 2 : x.m.score) - (y.m.score === null ? 2 : y.m.score));
    box.append(el('h3', 'day-head', 'Its chords, weakest first'));
    list.forEach((x) => {
      const b = el('button', 'pmember');
      b.append(el('b', '', cname(x.root, x.t)), el('span', '', x.m.score === null ? 'too few notes yet' : pct(x.m.score) + (x.m.weak ? ' · weakest: ' + NAMES[x.m.weak] : '')));
      if (x.mv) b.append(el('i', x.mv > 0 ? 'up' : 'down', x.mv > 0 ? '▲' : '▼'));
      if (x.m.score !== null) b.style.borderColor = 'hsl(' + hueOf(x.m.score) + ' 55% 44%)';
      b.onclick = () => pushView({ kind: 'chord', root: x.root, t: x.t });
      box.append(b);
    });
    const missing = members.length - list.length;
    if (missing) box.append(el('p', 'pick-note', missing + ' more ' + (missing > 1 ? 'have' : 'has') + ' not come up in a tune yet.'));
  }
  function openProgress() { cqOn = false; psOn = false; cqKeys = []; cqOrder = 'r'; cqLen = 'l'; pstack = []; $('progress').hidden = false; pushView({ kind: 'grid' }); }

  /* ---------------- chord screen ---------------- */

  let cur = null;  // the chord on screen
  let run = null;  // the exercise in progress

  const chordOf = (root, type, sharp) => ({ root, type, key: root + '-' + type.id, name: (sharp ? SHARPS[root] : rootName(root, type)) + type.label, sharp: !!sharp, pcs: type.iv.map((iv) => (root + iv) % 12), names: spell(root, type, sharp), scale: scaleOf(root, type, spell(root, type, sharp)).name, inside: scaleOf(root, type, spell(root, type, sharp)).inside, degs: type.deg });
  // What a page shows over the bars. When an exercise led to it: the exercise, and what was seen on the tune. On a
  // tune's own page: the skills open on it, to keep in mind while playing it.
  function whyHere() {
    const p = $('why-here'), w = cur && cur.work, ws = !w && cur && cur.tune ? openWork(cur.key) : [];
    p.hidden = !w && !ws.length && !(cur && cur.tune);
    p.textContent = '';
    if (cur && cur.fp) { p.hidden = false; const l = freeList(cur.fp.key), x = l[l.length - 1]; p.append('No pass or fail.' + (x ? ' Last run: ' + x.score + '.' : '')); return; } // (The box says only where things stand since the evening of 1 Jan 2027, the player's ask: what to play is on the (i) page.)
    if (cur && cur.tex) { // the exercise list: what this is, and where it stands
      const T = cur.tex, E = exDef(T.id), done = cur.quiz ? [] : EXSTAGES.filter((x) => passedAt(T.key, T.id, x));
      p.hidden = false;
      if (fixOn()) { p.append(el('b', '', 'Fix mistakes. '), 'Practice at any tempo, with no score.'); return; }
      if (written()) { p.append(el('b', '', 'Written. '), 'Practice at any tempo: it does not pass one.'); return; }
      if (E.aim && aimWheels()) { // (the training wheels are on)
        const a = apP(), ks = a.ks.map((k) => AP_K[k]).join(', ');
        p.append(el('b', '', 'Practice. '), 'Beat 1 from ' + ks + '. Any tempo. To pass one, turn on 1, 3, 5 and 7.');
        return;
      }
      if (seenLine()) { p.append(el('b', '', 'Practice. '), 'You have seen this line written, so this run does not count. Tap New line for one that does.'); return; }
      if (cur.quiz && cur.quiz.part) { const P = cur.quiz.part; p.append(el('b', '', E.name + '. '), cur.name + (P.ever ? ', round and round until you tap Stop' : P.reps > 1 ? ', ' + P.reps + ' times round' : '') + ': ' + partChords(P).join(' ') + '. ' + (P.ever ? 'Each set of ' + BARS + (BARS > 1 ? ' bars' : ' bar') + ' is scored by itself, and Stop shows the last full one. Practice: nothing is passed.' : F_PCT + ' of the notes passes and moves you up a tempo.')); return; }
      if (cur.quiz) { p.append(el('b', '', E.name + '. '), (cur.quiz.moves ? movesName(cur.quiz.moves) + ', ' + movesLen(cur.quiz.moves) + ': ' + moveChords(cur.quiz.moves) : cur.quiz.set.map((key) => chordByKey(key).name).join(', ')) + (cur.quiz.vary ? ', in a new order each run. ' : '. ') + F_PCT + ' of the notes passes and moves you up a tempo.'); return; }
      p.append(E.who ? el('b', '', E.who + '. ') : '', (E.degs ? E.degs + '. ' : E.aim ? '' : E.updown ? 'Start on the note written, then each new climb (↑) on any chord tone between ' + CL_RANGE + '. ' : '') + (done.length ? 'Passed: ' + done.map((x) => (x === 's' ? 'Stepped' : x)).join(', ') + '.' : 'Not passed yet.') + ' ' + F_PCT + ' of the notes passes.');
      return;
    }
    if (cur && cur.names && cur.names.set) { p.hidden = false; p.append(cur.names.set.map((key) => chordByKey(key).name).join(', ') + '. Play the nearest one up, through your range, then down: an arrow shows each turn. ' + F_PCT + ' passes.'); return; }
    if (cur && cur.names) { p.hidden = false; p.append('Say the note, then play it on beat 1, on your bass or the keys below. ' + (cur.names.key === ALLWEAK ? 'The chords you miss most, mixed.' : cur.name + ' every other bar, other chords between.') + ' One miss at most passes.'); return; }
    if (cur && (cur.exId === 'sweep' || cur.focus)) { // (the top note is in Settings; what to play, and why: in the info)
      p.hidden = false;
      if (cur.focus) { // Top to bottom first: what this run is
        const done = !!testToday(cur.focus.key), F = fOf(cur.focus.key);
        if (cur.focus.kind === 'test') p.append(el('b', '', done ? 'Practice. ' : 'Today\u2019s test, ' + stName(F.stage) + '. '), done ? 'The test is done for today: this is practice, at any tempo, and nothing is kept. ' : 'Cold, and only this first full run counts: ' + F_PCT + ' of the notes passes. ', 'Start on ' + noteAs(chordOn(0), cur.start.midi) + ', going ' + (cur.start.dir > 0 ? 'up' : 'down') + '.');
        else p.append(el('b', '', 'Drill: ' + cur.focus.sp.name + '. '), 'The called chord tone on beat 1, rests on 2 and 3, an approach note on 4. ' + CLEAN + ' clean runs in a row (one miss at most) do it for today.');
      } else p.append(el('b', '', 'Top to bottom'));
      return;
    }
    const cc = cur && opt().cell && CELLS.find((x) => x.id === opt().cell);
    if (cc) { p.hidden = false; p.append(el('b', '', cc.name + ' (' + cc.who + ')')); return; } // (where it is from and the source: in the info)
    if (cur && cur.tune && !w) { // the tune's level: what it asks for, where it is on the tempos, and its goal tempo, which can be changed
      const L = levelOf(cur.key), box = el('span', 'lv-box'), n = streakAt(cur.key, L.lv, L.tempo), sel = el('select', 'lv-goal');
      STAGES.forEach((st) => { const op = el('option', '', st); op.value = st; if (st === L.target) op.selected = true; sel.append(op); });
      sel.setAttribute('aria-label', 'Goal tempo for this tune');
      sel.onchange = () => { L.target = sel.value; if (+L.tempo > +L.target) L.tempo = L.target; if (L.done && +L.target > +L.tempo) L.done = false; save('tracker-levels', levels); whyHere(); };
      if (L.done) box.append(el('b', '', 'Level ' + TOP + ' done at ' + L.target + '. '), 'Every skill on this tune can give exercises again. More levels are to come. ');
      else box.append(el('b', '', 'Level ' + L.lv + ': ' + LEVELS[L.lv].name + '. '), LEVELS[L.lv].aim + ' Play it at ' + L.tempo + (n ? ': passed on ' + n + ' of ' + RUN + ' days running there. ' : ': pass it on ' + RUN + ' days running to move up (each day\'s first session there counts). ') + tallyLine(passTally(cur.key, L.lv, L.tempo), L.tempo) + ' ');
      { const row = el('span', 'lv-goal-row'); row.append(el('span', '', 'Goal tempo for this tune: the speed you want to play it at in the end. When the level passes there, the next level opens.'), sel); box.append(row); }
      if (L.lv === 2 && !L.done) { const o = { t: cur.tune, k: cur.tonic, key: cur.key }, wu = el('button', 'lv-warm', 'Warm up: Top to bottom on this tune'); wu.onclick = () => { const back = { t: cur.tune, k: cur.tonic }; stop(); history.pushState({ chord: 1 }, ''); openSweep(o, back); }; box.append(wu); } // level 2's warm-up: the chord tones all over the neck
      p.append(box);
    }
    if (ws.length) p.append(el('b', '', 'Working on: '), ws.map((x) => wText(x)[0]).join(' · '));
    if (!w) return;
    p.append(el('b', '', wText(w)[0] + '. '), el('span', 'work-where', drillName(w) + '.')); // (what was seen on the tune, and why: in the info)
  }
  function page(title, small) {
    $('title').textContent = title; $('title').classList.toggle('prog', !!small);
    $('home').hidden = true; $('chord').hidden = false; $('back').hidden = false; $('show-notes').hidden = false; $('info-btn').hidden = false; $('backup-btn').hidden = true;
    whyHere();
    buildBars();
    say('');
    $('score').hidden = true;
    renderPrefs();
  }
  // A chord's page, for the exercise that led to it (extra: see openDrill).
  function openChord(root, type, sharp, extra) {
    BARS = 16;
    cur = Object.assign(chordOf(root, type, sharp), extra);
    page(cur.name);
  }

  // A progression's page: the chord of each bar in a line of four.
  const progChords = (k, minor, kind) => PBARS[kind].map((i) => { const [r, t] = trio(k, minor)[i]; return chordOf(r, TYPES[t]); });
  // The chord beat i is on: the bar's chord, or from beat 3 the bar's second chord when it has one.
  // Triads (prefs.tri, 1 Jan 2027, the player's design: another kind of training wheels): on 1 and 3, Walking and
  // Approach notes the chord tones are the 1, 3 and 5 only, so there is less to find. Every chord the page asks for is
  // then its triad (triOf: the same chord with its first three notes), and the exercises follow without knowing. Practice
  // only: nothing is passed and every tempo is open. (Magnusson teaches triads first, with "no other tones allowed".)
  const canTri = () => false, /* (the Triads button was taken out the day it was made, at the player's ask: the exercises always use the whole chord. Its code stays; to bring it back: !!(cur && cur.tex && exercise().sweep && (opt().half || opt().fill || opt().aim))) */ triOn = () => canTri() && !!prefs.tri;
  const TRI = new WeakMap(), triOf = (ch) => { if (!ch || !ch.pcs || ch.pcs.length < 4) return ch; if (!TRI.has(ch)) TRI.set(ch, { ...ch, pcs: ch.pcs.slice(0, 3), degs: ch.degs.slice(0, 3), names: ch.names.slice(0, 3) }); return TRI.get(ch); };
  const halfAt = (b) => { const h = cur.half ? cur.half[b % cur.half.length] : null; return h && triOn() ? triOf(h) : h; }, chordOn = (i) => ((i & 3) >= 2 && halfAt(i >> 2)) || chordAt(i >> 2);
  const chordAt = (b) => (cur.prog ? (triOn() ? triOf(cur.prog[b % cur.prog.length]) : cur.prog[b % cur.prog.length]) : cur); // the chord bar b is on (a progression is four bars, round and round; a tune is its chorus)
  // The lightbulb's page: one fingerboard tuned in fifths, F C G D with a switch for the high A string, drawn to fill
  // the height of the screen. The lowest string on the left, the open strings at the top and a row for each half step up to the octave. Every
  // note is named. A chord's notes carry a shape for the degree (see fbShape). On a
  // progression each chord has its colour (ii green, V yellow, I red), and a note two chords share carries both shapes.
  const FB_POS = [null, ['½', 0], ['1st', 1], ['up. 1st', 0], ['2nd', 1], ['3rd', 1], ['up. 3rd', 0], ['4th', 1], ['up. 4th', 0], ['5th', 1], ['up. 5th', 0], ['6th', 1], ['7th', 1]]; // by half steps above the open string: [name, is it a numbered position]
  const FB_COL = ['#4cc274', '#f0c93a', '#ef5350'], FB_ONE = '#6ea0ff';
  // A square with one corner rounded, and the corner says the degree: top left 1, bottom left 3, top right 5, bottom
  // right 7. inset: a second chord's shape on the same note is drawn smaller, inside the first, so both colours show.
  function fbShape(k, x, y, col, inset, sc) {
    const h = (10.5 - (inset || 0) * 3.2) * (sc || 1), q = h * 1.15, n = (v) => Math.round(v * 100) / 100, P = (dx, dy) => n(x + dx) + ' ' + n(y + dy);
    const arc = (dx, dy) => 'A ' + n(q) + ' ' + n(q) + ' 0 0 1 ' + P(dx, dy), rc = [0, 3, 1, 2][k]; // the rounded corner, clockwise from the top left
    const d = (rc === 0 ? 'M ' + P(-h, -h + q) + ' ' + arc(-h + q, -h) : 'M ' + P(-h, -h))
      + (rc === 1 ? ' L ' + P(h - q, -h) + ' ' + arc(h, -h + q) : ' L ' + P(h, -h))
      + (rc === 2 ? ' L ' + P(h, h - q) + ' ' + arc(h - q, h) : ' L ' + P(h, h))
      + (rc === 3 ? ' L ' + P(-h + q, h) + ' ' + arc(-h, h - q) : ' L ' + P(-h, h)) + ' Z';
    return '<path d="' + d + '" fill="' + col + '" fill-opacity="0.2" stroke="' + col + '" stroke-width="2" stroke-linejoin="round"/>';
  }
  // Under them, each chord's notes in words, and the switch for the note names above the bar being played.
  // A tune has too many chords for three colours: its page is the list and the switch.
  function fingerboards() {
    const box = $('fb-body');
    box.textContent = '';
    $('fb-title').textContent = cur.name;
    let chords;
    const uniq = () => { const every = cur.prog.flatMap((ch, b) => (cur.half && cur.half[b] ? [ch, cur.half[b]] : [ch])); return every.filter((ch, i) => every.findIndex((o) => o.key === ch.key) === i); };
    if (cur.prog && !cur.kind && !cur.tune && uniq().length <= 3) chords = uniq().map((ch, i) => ({ ch, col: uniq().length === 1 ? FB_ONE : FB_COL[i] })); // (a drill: its one to three chords, drawn)
    else if (cur.tune || (cur.prog && !cur.kind)) { // (a tune, a test or Top to bottom on a chorus: too many chords to draw, so each one's notes)
      const every = cur.prog.flatMap((ch, b) => (cur.half[b] ? [ch, cur.half[b]] : [ch]));
      every.filter((ch, i) => every.findIndex((o) => o.key === ch.key) === i).forEach((ch) => { const p = el('p', 'fb-line'); p.append(el('b', '', ch.name), ' ' + ch.names.join(' ')); box.append(p); });
      return box.append(namesSwitch());
    }
    else if (chords) ;
    else if (cur.prog) { const tr = trio(cur.tonic, cur.minor); chords = [...new Set(PBARS[cur.kind])].sort().map((i) => ({ ch: chordOf(tr[i][0], TYPES[tr[i][1]]), col: FB_COL[i] })); }
    else chords = [{ ch: cur, col: FB_ONE }];
    // On a progression each chord has a mute and a solo button, as on a mixer: with any chord soloed only the soloed
    // ones are drawn, otherwise every chord that is not muted.
    const shown = (c) => (chords.some((o) => o.solo) ? !!c.solo : !c.mute);
    const both = el('div', 'fb-one'), key = el('p', 'fb-key'), degs = cur.prog ? ['1', '3', '5', '7'] : cur.degs;
    // The board is drawn to the room it is given: twelve rows down, the strings spread across, the positions named
    // down the left (the row the first finger is on; the numbered ones are a major scale up the string, and a row
    // between two of them is the upper form of the one below), and a line for the heel of the neck above 4th.
    const drawBoards = () => {
      const open = prefs.fbA === 'off' ? [5, 0, 7, 2] : [5, 0, 7, 2, 9];
      const W = Math.max(240, both.clientWidth), H = Math.max(340, both.clientHeight), POS = 46, PAD = 24;
      const GAP = Math.min(76, (W - POS - 2 * PAD) / (open.length - 1)), X0 = POS + PAD + (W - POS - 2 * PAD - (open.length - 1) * GAP) / 2;
      const Y0 = 20, ROW = (H - Y0 - 20) / 12, top = Y0 + ROW / 2, sc = Math.max(1, Math.min(1.5, ROW / 27, GAP / 30));
      const L = X0 - PAD + 4, R = X0 + (open.length - 1) * GAP + PAD - 4, f = (v) => Math.round(v * 10) / 10;
      let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="img" aria-label="Fingerboard, ' + open.map((o) => ROOTS[o]).join(' ') + '">';
      s += '<rect x="' + f(L) + '" y="' + f(top) + '" width="' + f(R - L) + '" height="' + f(H - top - 4) + '" rx="4" fill="#0b0f14"/>';
      s += '<line x1="' + f(L) + '" x2="' + f(R) + '" y1="' + f(top) + '" y2="' + f(top) + '" stroke="#8b98a8" stroke-width="3"/>'; // the nut
      for (let r = 1; r <= 12; r++) {
        const y = f(Y0 + r * ROW), num = FB_POS[r][1];
        s += '<line x1="' + f(L) + '" x2="' + f(R) + '" y1="' + y + '" y2="' + y + '" stroke="' + (num ? '#3b4b62' : '#263243') + '" stroke-width="1"' + (num ? '' : ' stroke-dasharray="3 3"') + '/>'; // where the first finger sits in each position
        s += '<text x="' + f(L - 8) + '" y="' + f(Y0 + r * ROW + 4) + '" text-anchor="end" font-size="' + (num ? 12 : 10.5) + '" fill="' + (num ? '#aab6c5' : '#6f7d8f') + '">' + FB_POS[r][0] + '</text>';
      }
      const heel = f(Y0 + 6.5 * ROW);
      s += '<line x1="' + f(L - 10) + '" x2="' + f(R) + '" y1="' + heel + '" y2="' + heel + '" stroke="#b08a5a" stroke-width="2"/><text x="' + f(L - 13) + '" y="' + f(Y0 + 6.5 * ROW + 3) + '" text-anchor="end" font-size="9" fill="#b08a5a">heel</text>';
      open.forEach((_, i) => { s += '<line x1="' + f(X0 + i * GAP) + '" x2="' + f(X0 + i * GAP) + '" y1="' + f(top) + '" y2="' + f(H - 4) + '" stroke="#3a485c" stroke-width="' + (2.8 - i * 0.35) + '"/>'; });
      open.forEach((o, i) => {
        for (let r = 0; r <= 12; r++) {
          const pc = (o + r) % 12, x = f(X0 + i * GAP), y = f(Y0 + r * ROW), bg = r ? '#0b0f14' : '#1a222c'; // (behind a note's name: the board, or for an open string the card)
          const hits = chords.filter(shown).map((ch) => ({ k: ch.ch.pcs.indexOf(pc), c: ch })).filter((hh) => hh.k >= 0);
          if (!hits.length) { s += '<circle cx="' + x + '" cy="' + y + '" r="' + f(8 * sc) + '" fill="' + bg + '"/><text x="' + x + '" y="' + f(y + 3.6 * sc) + '" text-anchor="middle" font-size="' + f(9.5 * sc) + '" fill="#6f7d8f">' + ROOTS[pc] + '</text>'; continue; }
          s += '<circle cx="' + x + '" cy="' + y + '" r="' + f(9 * sc) + '" fill="' + bg + '"/>';
          hits.forEach((hh, n) => { s += fbShape(hh.k, x, y, hh.c.col, n, sc); });
          s += '<text x="' + x + '" y="' + f(y + 4 * sc) + '" text-anchor="middle" font-size="' + f(11 * sc) + '" font-weight="700" fill="#fff">' + hits[0].c.ch.names[hits[0].k] + '</text>';
        }
      });
      both.innerHTML = s + '</svg>';
    };
    fbRedraw = drawBoards;
    key.innerHTML = degs.map((d, k) => '<span><svg viewBox="-15 -15 30 30">' + fbShape(k, 0, 0, '#c8d2de') + '</svg>' + d + '</span>').join('') + (cur.prog ? chords.map((c) => '<b style="color:' + c.col + '">' + c.ch.name + '</b>').join('') : '');
    const lines = [];
    const redraw = () => { lines.forEach((f) => f()); drawBoards(); };
    chords.forEach((c) => {
      const p = el('p', 'fb-line'), b = el('b', '', c.ch.name);
      p.append(b, el('span', 'fb-notes', c.ch.names.join(' ')));
      if (cur.prog) {
        b.style.color = c.col;
        const m = el('button', 'fb-ms', 'M'), s = el('button', 'fb-ms', 'S');
        m.onclick = () => { c.mute = !c.mute; redraw(); };
        s.onclick = () => { c.solo = !c.solo; redraw(); };
        lines.push(() => {
          m.classList.toggle('mute', !!c.mute); s.classList.toggle('solo', !!c.solo); p.classList.toggle('off', !shown(c));
          m.setAttribute('aria-label', 'Mute ' + c.ch.name); m.setAttribute('aria-pressed', !!c.mute);
          s.setAttribute('aria-label', 'Solo ' + c.ch.name); s.setAttribute('aria-pressed', !!c.solo);
        });
        p.append(m, s);
      }
      box.append(p);
    });
    lines.forEach((f) => f());
    const aStr = el('button', 'fb-names');
    const drawA = () => { const on = prefs.fbA !== 'off'; aStr.textContent = 'A string: ' + (on ? 'on' : 'off'); aStr.classList.toggle('on', on); aStr.setAttribute('aria-pressed', on); };
    aStr.onclick = () => { prefs.fbA = prefs.fbA === 'off' ? 'on' : 'off'; save('tracker-prefs', prefs); drawA(); drawBoards(); };
    drawA();
    const row = el('div', 'fb-switches');
    row.append(aStr, namesSwitch());
    box.prepend(both); box.append(key, row);
    drawBoards();
  }
  let fbRedraw = null; // draws the board again, to the room it has now
  window.addEventListener('resize', () => { if (fbRedraw && !$('fb').hidden) fbRedraw(); });
  function namesSwitch() {
    const b = el('button', 'fb-names');
    const draw = () => { b.textContent = 'Names above the bar: ' + (showNotes ? 'on' : 'off'); b.classList.toggle('on', showNotes); b.setAttribute('aria-pressed', showNotes); };
    b.onclick = () => { showNotes = !showNotes; labelBars(); draw(); };
    draw();
    return b;
  }

  function openProg(k, minor, kind, extra) {
    BARS = 16;
    cur = Object.assign({ prog: progChords(k, minor, kind), tonic: k, minor, kind, key: pkeyOf(kind, k, minor), name: keyLabel(k, minor) + ' ' + pname(kind, minor) }, extra);
    page(kroot(k, minor) + (minor ? 'm ' : ' ') + pname(kind, minor).replace(/–/g, '–\u2060'), true); // (no break inside the numerals) short, to fit a phone: 'C V–I', 'Cm iiø–V–i'
  }

  // Top to bottom on a tune's chorus: its chords, but not a session of the tune (no level, no report).
  function openSweep(o, ret) { // (ret: opened from the tune's page, so Back goes back to it)
    const tc = tuneChords(o.key);
    BARS = tc.prog.length;
    cur = { prog: tc.prog, half: tc.half, key: 'sw-' + o.key, name: tname(o.t, o.k), exId: 'sweep', ret: ret || null };
    page(tname(o.t, o.k) + ' · range', true);
  }
  // The exercise list: one exercise on a tune's chorus, at a tempo.
  const exKind = (E) => ({ exId: E.pat ? 'pattern' : E.updown ? 'updown' : 'sweep', opt: E.any ? { any: true } : E.half ? { half: true } : E.fill ? { fill: true } : E.aim ? { aim: true, m: E.m } : E.zig ? { zig: true } : {} }); // how an exercise of the list is run
  function openTex(key, id, st) {
    const tc = tuneChords(key), E = exDef(id), tu = tuneOf(key);
    BARS = tc.prog.length;
    setStage(st);
    cur = { prog: tc.prog, half: tc.half, tune: null, key: 'tx-' + key + '-' + id, name: tname(tu.t, tu.k), ...exKind(E), tex: { key, id }, start: E.pat || E.aim || E.any ? null : E.updown ? clPick(chordOnT(tc, 0)) : pickStart(chordOnT(tc, 0), Math.random()) };
    if (E.aim) cur.aim = dealAim();
    page((E.updown ? 'Up and down' : E.name) + ' · ' + tu.t.name, true);
  }
  // Double Stops (28 Dec 2026, the player's design, from LaFaro's playing): one pair on every chord, a low note on
  // the chord's first beat and a high one on the next, played over the low one still ringing (the listener hears
  // one note at a time, so the pair cannot be judged struck together). A chord with a whole bar has rests on beats 3
  // and 4, to let the pair ring (the player's point: LaFaro lets them ring). A note heard on a rest is grey and
  // costs nothing: it may be the pair ringing on. The page draws a pair as one stack, the high note over the low
  // one, in a taller bar (.bar.dsb, see buildBars). DS has the pairs by the Pairs menu (prefs.ds): [low, high,
  // tenth] as indexes into the chord's tones; the two take turns from chord to chord, and which comes first changes
  // with every run (cur.dsFlip), so each chord gets both. The high note has to be that far above the low one as
  // played (the chord's own 5th and 3rd, so a ø7 has a ♭5 and a minor chord a ♭10).
  const DS = { 510: [[0, 2], [0, 1, 1]], 5: [[0, 2], [0, 2]], 10: [[0, 1, 1], [0, 1, 1]], 84: [[0, 0], [2, 0]] };
  const DS_NAMES = [['510', '5ths and 10ths'], ['5', '5ths'], ['10', '10ths'], ['84', 'Octaves and 4ths']];
  const dsSet = () => (DS[prefs.ds] ? String(prefs.ds) : '510');
  const dsOn = () => { const E = cur && cur.tex && exDef(cur.tex.id); return !!(E && E.ds); };
  function dsWant(i) {
    const bar = i >> 2, s = i & 3;
    if (s >= 2 && !halfAt(bar)) return null; // a rest: the pair rings on
    let n = s >> 1; for (let x = 0; x < bar; x++) n += halfAt(x) ? 2 : 1; // how many chords came before this one
    const ch = chordOn(i), gapOf = ([a, z, t]) => ((ch.pcs[z] - ch.pcs[a] + 12) % 12 || 12) + (t ? 12 : 0);
    let pair = DS[dsSet()][(n + (cur.dsFlip || 0)) & 1];
    if (pair[2] && LOW + ((ch.pcs[pair[0]] - LOW % 12 + 12) % 12) + gapOf(pair) > sweepTop()) pair = DS[5][0]; // (a 10th over the top note even from its lowest root, as on E7 with the top at G3: the 5th)
    const [lo, hi, tenth] = pair, gap = gapOf(pair);
    if (!(s & 1)) return { pc: ch.pcs[lo], l: ch.type.deg[lo] };
    return { pc: ch.pcs[hi], gap, l: '+' + (tenth ? ch.type.deg[hi].replace('3', '10').replace('4', '11') : gap === 12 ? '8' : ch.type.deg[hi]) };
  }
  const dsRest = (i) => dsOn() && !dsWant(i);
  // Struck together (28 Dec 2026, the player's ask; prefs.dsHow, 'roll' for one after the other): the pair is played
  // on the chord's first beat, both strings at once, and the beat after it is part of the ring. The listener's
  // first report of an attack (one note) is passed over; its second, about half a second later, comes with has(lo,
  // hi), which says whether each of two expected notes is in the sound (see pairSound in listen.js), and that
  // judges the pair (dsPlace). The low note may be in any octave: every octave it could be in is asked, and the
  // best answer taken. An octave cannot be told from its low note alone, so there the low note decides (`loose`).
  // The screen keys play one note: the low note tapped counts for the pair. ?sim: sim.heard({ t, midi, also: [..] }).
  const dsTog = () => dsOn() && prefs.dsHow !== 'roll';
  const dsSkip = (i) => dsRest(i) || (dsTog() && !!(i & 1)); // a beat nothing is played on
  let dsNote = null; // the report being placed (heard sets it)
  function dsHas(note) {
    if (note.has) return note.has;
    if (note.kb) return (lo) => ({ lo: lo % 12 === Math.round(note.midi) % 12, hi: lo % 12 === Math.round(note.midi) % 12, sure: true });
    const all = [Math.round(note.midi)].concat(note.also || []);
    return (lo, hi) => ({ lo: all.includes(lo), hi: all.includes(hi), sure: true });
  }
  function dsPlace(i) {
    const slot = i & 3, bar = run.bars[i >> 2], ch = chordOn(i), w = dsWant(i), wh = dsWant(i + 1), has = dsHas(dsNote), near = Math.round(dsNote.midi);
    let best = null;
    for (let lo = LOW; lo + wh.gap <= HIGH; lo++) {
      if (lo % 12 !== w.pc) continue;
      const r = has(lo, lo + wh.gap); if (!r) continue;
      const v = (r.lo ? 2 : 0) + (r.hi ? 2 : 0) + (lo === near || lo + wh.gap === near ? 1 : 0);
      if (!best || v > best.v) best = { v, lo, r };
    }
    if (!best) return false; // (too little sound to tell)
    const was = [bar.notes[slot], bar.notes[slot + 1]], ok = [best.r.lo || !!(was[0] && was[0].state === 'ok'), best.r.hi || !!(was[1] && was[1].state === 'ok')]; // (the two strings read as two attacks: what one heard stays heard)
    const why = ok[0] && ok[1] ? '' : ok[0] ? 'only the low note was heard' : ok[1] ? 'only the high note was heard' : 'neither note of the pair was heard';
    [best.lo, best.lo + wh.gap].forEach((m, x) => {
      const pc = m % 12, nm = ch.scale[pc], keep = was[x] && was[x].state === 'ok' && !([best.r.lo, best.r.hi][x]) ? was[x] : null;
      bar.notes[slot + x] = keep || { pc, midi: m, k: ch.pcs.indexOf(pc), state: ok[x] ? 'ok' : 'no', want: x ? wh : w, why, loose: !!x && !best.r.sure };
      if (keep) return;
      if (ok[x]) { show(i + x, 'ok', nm, Math.floor(m / 12) - 1 + (nm[0] === 'C' && pc === 11 ? 1 : 0)); slots[i + x].append(el('span', 'deg', (x ? wh : w).l.replace('+', ''))); }
      else show(i + x, 'no', '–');
    });
    return true;
  }
  // The Pairs menu, in the row under the tempos.
  function dsRow() {
    const box = $('ap-row'), lab = el('label', 'fp-reps', 'Pairs'), sel = el('select', 'cq-ex');
    box.hidden = false; box.textContent = '';
    DS_NAMES.forEach(([v, t]) => { const o = el('option', '', t); o.value = v; sel.append(o); });
    sel.value = dsSet(); sel.disabled = !!run;
    sel.onchange = () => { prefs.ds = sel.value; save('tracker-prefs', prefs); buildBars(); say(''); $('score').hidden = true; };
    const how = el('select', 'cq-ex');
    [['tog', 'Both at once'], ['roll', 'One after the other']].forEach(([v, t]) => { const o = el('option', '', t); o.value = v; how.append(o); });
    how.setAttribute('aria-label', 'How the two notes are played');
    how.value = prefs.dsHow === 'roll' ? 'roll' : 'tog'; how.disabled = !!run;
    how.onchange = () => { prefs.dsHow = how.value; save('tracker-prefs', prefs); buildBars(); whyHere(); say(''); $('score').hidden = true; };
    lab.append(sel, how); box.append(lab);
  }
  // A pattern's note on beat i: { pc, l }. A bar with two chords takes the first half of the pattern on each.
  function patWant(i) {
    const E = cur && cur.tex && exDef(cur.tex.id);
    if (!E || !E.pat) return null;
    if (E.ds) return dsWant(i);
    const b = i >> 2, s = i & 3, form = E.pat[b % E.pat.length];
    return cellNote(form[halfAt(b) ? s & 1 : s], chordOn(i));
  }
  // Top to bottom first: a tune's test, and a drill on one of its spots.
  const setStage = (st) => { if (st === 's') prefs.mode = 'step'; else { prefs.mode = 'rt'; prefs.tempo = st; } save('tracker-prefs', prefs); };
  function openTest(o) {
    const tc = tuneChords(o.key), done = !!testToday(o.key);
    BARS = tc.prog.length;
    setStage(fOf(o.key).stage);
    cur = { prog: tc.prog, half: tc.half, key: 'ft-' + o.key, name: tname(o.t, o.k), exId: 'sweep', focus: { kind: 'test', key: o.key }, start: pickStart(chordOnT(tc, 0), done ? Math.random() : o.key + '|' + today()) }; // (the day's start is the same all day; after the test, practice starts anywhere)
    page(tname(o.t, o.k) + (done ? ' · practice' : ' · test'), true);
  }
  function openFDrill(key, d) {
    const sp = spotById(key, d.id), prog = [], half = [];
    if (!sp) return;
    let open = false;
    sp.segs.forEach((x) => { if (x.len === 2 && open) { half[half.length - 1] = x.ch; open = false; } else { prog.push(x.ch); half.push(null); open = x.len === 2; } });
    BARS = prog.length === 3 ? 12 : 8; // (a ii–V–I four times; one chord or two, eight bars)
    const tu = tuneOf(key);
    setStage(fOf(key).stage);
    // A drill is Called tones with rests: the called chord tone on beat 1, nothing on 2 and 3, an approach note on 4.
    cur = { prog, half, key: 'fd-' + key + '-' + d.id, name: sp.name, exId: 'called', opt: { rest: true }, focus: { kind: 'drill', key, d, sp } };
    page(sp.name.replace(/ \(.*$/, '').replace(/, two beats each$/, '') + ' · ' + tu.t.name, true);
  }
  // A tune's page: one chorus, the chord of each bar above it. Walking is what is played on it.
  function openTune(t, k) {
    const key = tkeyOf(t, k), tc = tuneChords(key);
    BARS = tc.prog.length;
    cur = { prog: tc.prog, half: tc.half, tune: t, tonic: k, key, name: tname(t, k), exId: 'walk', opt: levelOf(key).lv === 2 && !levelOf(key).done ? { allCt: true } : {} }; // (level 2: every beat is judged as a chord tone)
    page(cur.name, true);
  }

  function closeChord() {
    stop();
    if (cur && cur.fp && cur.fp.mode !== prefs.mode) { prefs.mode = cur.fp.mode; save('tracker-prefs', prefs); } // (Free play: back to the mode the player had)
    cur = null; BARS = 16;
    $('title').classList.remove('prog');
    $('title').innerHTML = LOGO; // the home page shows the app's icon in place of its name
    $('home').hidden = false; $('chord').hidden = true; $('back').hidden = true; $('show-notes').hidden = true; $('info-btn').hidden = $('backup-btn').hidden = false;
    renderHome();
  }

  // Approach notes: the switches for its training wheels (see apP).
  function apRow() {
    $('fp-nav').hidden = true; // (Free play's row under the bars: freeRow shows it)
    if (cur && cur.fp) return freeRow();
    if (cur && cur.tex && exDef(cur.tex.id).ds) return dsRow();
    const box = $('ap-row'), P = apP(); box.hidden = !(cur && aimNums()); box.textContent = '';
    if (box.hidden) return;
    const redo = (deal) => { save('tracker-prefs', prefs); if (deal && cur.quiz) cur.next = quizDeal(); else if (deal) { cur.aim = dealAim(); cur.aimRep = false; cur.aimMiss = null; } whyHere(); buildBars(); say(''); $('score').hidden = true; renderPrefs(); };
    const group = (label, l) => { const g = el('div', 'apg' + (label === 'Chord tones for beat 1' ? ' nums' : '')); g.setAttribute('role', 'group'); g.setAttribute('aria-label', label); l.forEach(([txt, on, name, fn]) => { const b = el('button', on ? 'on' : '', txt); b.setAttribute('aria-pressed', !!on); b.setAttribute('aria-label', name); b.title = name; b.disabled = !!run || (txt === '7' && triOn()); b.onclick = fn; g.append(b); }); box.append(g); };
    group('Chord tones for beat 1', AP_K.map((t, k) => [t, P.ks.includes(k), 'Beat 1 may be the ' + t, () => { const l = P.ks.includes(k) ? P.ks.filter((x) => x !== k) : P.ks.concat(k).sort(); if (l.length) { P.ks = l; redo(true); } }])); // (one always stays on)
    group('Repeat', [['Same again', P.same, 'After a run under ' + F_PCT + ', the same numbers again', () => { P.same = !P.same; if (P.same && cur.aimMiss) { cur.aim = cur.aimMiss; cur.aimRep = true; cur.next = null; redo(); } else if (!P.same && cur.aimRep) redo(true); else { save('tracker-prefs', prefs); apRow(); } }]]);
  }
  function renderPrefs() {
    apRow();
    const shut = cur && cur.tex && !cur.quiz && !cur.wOn && !fixOn() && !triOn() && !(opt().aim && aimWheels()) ? (v) => !stageOpen(cur.tex.key, cur.tex.id, v) : null; // the exercise list: a tempo opens when the one below is passed
    if (shut && prefs.mode === 'rt' && shut(prefs.tempo)) { const o = EXSTAGES.filter((v) => v !== 's' && !shut(v)); if (o.length) prefs.tempo = o[o.length - 1]; else prefs.mode = 'step'; }
    document.querySelectorAll('.seg').forEach((seg) => {
      const pref = seg.dataset.pref;
      seg.querySelectorAll('button').forEach((b) => { b.classList.toggle('on', prefs[pref] === b.dataset.v); b.disabled = (!!run && !(run.paused && pref === 'tempo')) || (pref === 'tempo' && prefs.backing === 'drums' && !LOOPS[b.dataset.v]) || !!(shut && ((pref === 'tempo' && shut(b.dataset.v)) || (pref === 'mode' && b.dataset.v === 'rt' && shut('60')))); }); // (a tempo Music has no drum loop for is greyed out)
    });
    $('mode-row').hidden = !!(cur && cur.fp); // (Free play is with the track: Real-Time only)
    $('rt-opts').hidden = prefs.mode !== 'rt';
    $('kbd').hidden = prefs.mode === 'rt' && !(cur && cur.names); // Stepped: the note keyboard (the chord quiz: always)
    if (cur && prefs.mode === 'rt' && prefs.backing === 'drums') pianoLoad().catch(() => {}); // Music: fetch the piano before Start is tapped
    $('go').textContent = run ? 'Stop' : 'Start';
    $('go').classList.toggle('stop', !!run);
    $('pause').hidden = !run || !run.rt || oneTempo(run); $('pause').textContent = run && run.paused ? 'Resume' : 'Pause'; $('pause').classList.toggle('on', !!(run && run.paused));
    $('restart').hidden = !run || !!run.fix; $('carry').hidden = !(run && run.fix); // (Carry on takes its place while a mistake is being put right)
    $('fix').hidden = !canFix(); $('fix').disabled = !!run; $('fix').classList.toggle('on', fixOn()); $('fix').setAttribute('aria-pressed', fixOn());
    $('report-btn').hidden = !!run || !cur || !cur.tune || !sessionsOf(cur.key).length; // the tune's last report
    $('undo').hidden = !run || run.rt;
    $('tri').hidden = !canTri(); $('tri').disabled = !!run; $('tri').textContent = triOn() ? 'Triads' : 'Chord tones'; $('tri').classList.toggle('on', triOn()); $('tri').setAttribute('aria-pressed', triOn());
    $('written').hidden = !canWrite(); $('written').disabled = !!run; $('written').classList.toggle('on', !!(cur && cur.wOn)); $('written').setAttribute('aria-pressed', !!(cur && cur.wOn));
    $('new-line').hidden = !!run || !canWrite() || !(cur.wOn || seenLine());
    $('hear').hidden = !!run || !written(); $('hear').textContent = hear ? 'Stop' : 'Play'; // (Written: the line as sound, see hearLine)
  }

  // The running score at the bottom: points so far out of 16, and a bar that fills toward the pass mark.
  function score(points) {
    if (run.ex.fp) { $('score').hidden = true; return; } // (Free play is graded when the run is over)
    $('score').hidden = !!run.fixing; // (Fix mistakes: practice, with no score)
    if (run.fixing) return;
    const ex = run.ex, fo = cur && (cur.focus || cur.tex || cur.names), max = fo ? fN() : maxOf(ex), pm = fo ? fMark(max) : passOf(ex);
    if (fo) points = fRight(run).ok; // Top to bottom first: notes right so far
    const st = $('score-text'); // the score over the total, with a line between: narrower than '88 / 100'
    st.textContent = ''; st.append(el('b', '', String(points)), el('span', '', String(max)));
    st.setAttribute('aria-label', points + ' out of ' + max);
    $('score-fill').style.width = (points / max) * 100 + '%';
    $('scorebar').querySelector('b').style.left = (pm / max) * 100 + '%'; // the pass mark
    $('score').classList.toggle('pass', points >= pm);
    const grid = marks(ex);
    // Chord tones has two pictures of the same run, and a switch between them: the marks, or the sixteen bars.
    const asBars = !!ex.moves && prefs.view === 'bars';
    $('scorebar').hidden = grid; $('tone-grid').hidden = !grid || asBars; $('bar-grid').hidden = !grid || !asBars;
    $('grid-view').hidden = !ex.moves; viewButtons(asBars);
    $('grids').classList.toggle('both', !!ex.moves); // the bars take exactly the room the marks take, so the switch moves nothing
  }
  // Grid scoring. How many times each chord tone (row) has been played on each beat (column) in this run.
  function counts(bars) {
    const g = [0, 1, 2, 3].map(() => [0, 0, 0, 0]);
    (bars || run.bars).forEach((bar) => { bar.notes.forEach((n, j) => { if (n && n.k >= 0 && n.state !== 'no' && n.state !== 'free') g[n.k][j] += half(n); }); });
    return g;
  }
  // Chord tones: the moves. How many times each chord tone (row) has been followed, on the very next beat, by each
  // other chord tone (column), inside a bar. The move over the barline does not count: with it, one shape started on
  // each note in turn would score four more moves for nothing. A wrong or missing note breaks the chain.
  function moveCounts(bars) {
    const g = [0, 1, 2, 3].map(() => [0, 0, 0, 0]), ok = (n) => !!n && n.k >= 0 && n.state !== 'no' && n.state !== 'free';
    (bars || run.bars).forEach((bar) => { for (let j = 1; j < 4; j++) { const p = bar.notes[j - 1], n = bar.notes[j]; if (ok(p) && ok(n) && p.k !== n.k) g[p.k][n.k] += half(p, n); } });
    return g;
  }
  // Approach notes and Climb. Landings so far: rows are the note landed on (1, 3, 5, 7), columns the side it was
  // approached from (0 from below, 1 from above). Over 16 bars each note is landed on four times (the last bar leads
  // back to the 1), so a square holds 2 marks: 16 in all, and only when both sides are used.
  // In Climb a landing counts only if the bar it leaves climbed properly on beats 2 and 3.
  // In Arpeggio, then exit there are 8 landings, two on each note (1 mark a square), and a landing counts only after a right arpeggio.
  const JOINCAP = 2, B3CAP = 4;
  const joinCap = (ex) => (ex.two ? 1 : JOINCAP) * SCALE(), b3Cap = () => B3CAP * SCALE(); // (a 32-bar chorus: twice the marks a square)
  const good = (n) => !!n && n.state !== 'no';
  // An approach exercise asked for in one kind only (More fifths on beat 4, and so on): scored like Called tones, a
  // mark for every landing, four on each chord tone.
  const oneKind = (ex) => !!(opt().ap && ex.join && !ex.enc && !ex.beat3 && !ex.called);
  function joins() {
    const g = [[0, 0], [0, 0], [0, 0], [0, 0]];
    run.bars.forEach((bar, b) => bar.notes.forEach((n, slot) => {
      if (!n || !n.join) return;
      const from = run.bars[slot ? b : b - 1]; // the bar the approach note is in
      if (run.ex.enc && !good(from.notes[2])) return; // an enclosure needs both of its notes
      if (run.ex.climb && !(good(from.notes[1]) && good(from.notes[2]))) return;
      if (run.ex.two && !run.bars[(slot ? b : b - 1) - 1].notes.every(good)) return;
      const used = [n, from.notes[3]]; // the notes this landing rests on: any of them 'near' halves it
      if (run.ex.enc) used.push(from.notes[2]);
      if (run.ex.climb) used.push(from.notes[1], from.notes[2]);
      if (run.ex.two) used.push(...run.bars[(slot ? b : b - 1) - 1].notes);
      g[n.join.row][n.join.col] += half(...used);
    }));
    return g;
  }
  // Targets on 1 and 3. How often each chord tone has been on beat 3, counting only bars with a right start, a right
  // beat 3 and a right approach note. Each tone holds 4 marks.
  function beat3s() {
    const g = [0, 0, 0, 0];
    run.bars.forEach((bar) => { const n = bar.notes; if (good(n[0]) && good(n[2]) && good(n[3]) && n[3].state !== 'wait') g[n[2].k] += half(n[0], n[2], n[3]); });
    return g;
  }
  // Called tones. How often each called note has been landed on from its approach note. Each note holds 4 marks.
  function landings() {
    const g = [0, 0, 0, 0];
    run.bars.forEach((bar, b) => bar.notes.forEach((n, slot) => {
      const from = n && n.join && run.bars[slot ? b : b - 1];
      if (from && good(from.notes[3])) g[n.join.row] += half(n, from.notes[3]);
    }));
    return g;
  }
  function tallyJoin() {
    const kind = oneKind(run.ex), one = !!(run.ex.beat3 || run.ex.called || kind), box = $('tone-grid');
    const g = one ? (run.ex.called || kind ? landings() : beat3s()).map((v) => [v]) : joins(), capAll = one ? b3Cap() : joinCap(run.ex);
    let points = 0;
    box.classList.toggle('one', one);
    box.textContent = '';
    box.append(el('span'));
    (one ? [run.ex.called || kind ? 'landed on' : 'on beat 3'] : (run.ex.enc ? ['above, below', 'below, above'] : ['from below', 'from above'])).forEach((h) => box.append(el('span', 'tg-head', h)));
    // Called tones: a note holds as many marks as the times it is called (four each, unless one is being called more).
    const called = (k) => calls.slice(1).filter((c) => c === k).length + (k ? 0 : 1);
    g.forEach((row, k) => {
      const cap = run.ex.called ? called(k) : capAll;
      box.append(el('span', 'tg-name', cur.prog ? '1357'[k] : cur.degs[k]));
      row.forEach((v) => {
        const n = Math.min(v, cap), cell = el('span', 'tg-cell' + (cap && n === cap ? ' full' : ''));
        for (let i = 0; i < cap; i++) cell.append(el('i', i + 1 <= n ? 'on' : i < n ? 'half' : ''));
        points += n;
        box.append(cell);
      });
    });
    run.good = points;
    score(points);
  }

  // The score is the marks in the grid, each square holding CELL of them. Draws the grid too.
  function tally() {
    $('tone-grid').classList.toggle('join', !!(run.ex.join || run.ex.beats)); // (two columns, like the landings grid)
    if (run.ex.join) return tallyJoin();
    $('tone-grid').classList.remove('one');
    const g = counts(), box = $('tone-grid'), beats = beatsOf(run.ex);
    let points = 0;
    box.textContent = '';
    box.append(el('span'));
    beats.forEach((j) => box.append(el('span', 'tg-head', (run.ex.beats ? 'on beat ' : '') + (j + 1))));
    const CELL = cellOf(run.ex);
    g.slice(0, run.ex.tones).forEach((row, k) => {
      box.append(el('span', 'tg-name', cur.prog ? '1357'[k] : cur.degs[k])); // the degree, not the note: the grid must not give the chord away
      beats.map((j) => row[j]).forEach((v) => {
        const n = Math.min(v, CELL), cell = el('span', 'tg-cell' + (n === CELL ? ' full' : ''));
        for (let i = 0; i < CELL; i++) cell.append(el('i', i + 1 <= n ? 'on' : i < n ? 'half' : ''));
        points += n;
        box.append(cell);
      });
    });
    if (run.ex.moves) { // the second grid: from each chord tone (row) to each other one (column)
      const m = moveCounts(), cap = run.ex.moves * SCALE(), name = (k) => (cur.prog ? '1357'[k] : cur.degs[k]);
      box.append(el('span', 'tg-sub', 'then'));
      for (let k = 0; k < 4; k++) box.append(el('span', 'tg-head', 'to ' + name(k)));
      m.forEach((row, k) => {
        box.append(el('span', 'tg-name', name(k)));
        row.forEach((v, t) => {
          if (t === k) return box.append(el('span', 'tg-cell none'));
          const n = Math.min(v, cap), cell = el('span', 'tg-cell' + (n === cap ? ' full' : ''));
          for (let i = 0; i < cap; i++) cell.append(el('i', i + 1 <= n ? 'on' : i < n ? 'half' : ''));
          points += n;
          box.append(cell);
        });
      });
    }
    if (run.ex.moves) barGrid();
    run.good = points;
    score(points);
  }
  // Chord tones, the other picture: the sixteen bars that fill both grids (four shapes, each started on each of its
  // notes in turn), and a box lit for each one played in this run. It shows what has not been played yet; the score
  // is still the marks. A bar outside the sixteen, or one with a wrong or missing note, lights nothing.
  // The last two rows are the other eight orders, so all 24 are here. A 16-bar run cannot light them all; the first
  // four rows are the ones that fill both grids.
  const SHAPES = [['Up', [0, 1, 2, 3]], ['Down', [3, 2, 1, 0]], ['Skip up', [0, 2, 1, 3]], ['Skip down', [3, 1, 2, 0]], ['Turn up', [0, 1, 3, 2]], ['Turn down', [2, 3, 1, 0]]];
  function viewButtons(asBars) {
    document.querySelectorAll('#grid-view button').forEach((b) => { const on = (b.dataset.v === 'bars') === asBars; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  }
  // A box is lit once its bar has been played, on any chord: the marks count the chord tones (1 3 5 7), not the
  // chord, so the same shape on a second chord adds nothing. (Boxes used to have a dot for each chord, which read as
  // if every shape had to be played on every chord; a 16-bar run has no room for that.)
  function barGrid() {
    const box = $('bar-grid'), played = new Set();
    run.bars.forEach((bar) => {
      if (bar.notes.every((n) => n && n.k >= 0 && n.state !== 'no' && n.state !== 'free')) played.add(bar.notes.map((n) => n.k).join(''));
    });
    box.textContent = '';
    SHAPES.forEach(([name, sh]) => {
      box.append(el('span', 'bg-name', name));
      for (let r = 0; r < 4; r++) {
        const ks = sh.map((_, j) => sh[(j + r) % 4]);
        box.append(el('span', 'bg-bar' + (played.has(ks.join('')) ? ' on' : ''), ks.map((k) => '1357'[k]).join(' ')));
      }
    });
  }

  // The line under the score takes no room while it has nothing to say (1 Jan 2027, the player's ask: it was blank space that the score could use). During a run it keeps its room, so that the score does not jump as messages come and go.
  // Fix mistakes: 'Right 1 of 3' is drawn as three circles that fill with green, as in the i-trainer (1 Jan 2027, the player's ask). The words stay as the label for a screen reader.
  function pipText(node, text) {
    const m = /Right (\d) of (\d)\.?/.exec(text || '');
    if (!m) { node.textContent = text; return; }
    const p = el('span', 'pips'); p.setAttribute('role', 'img'); p.setAttribute('aria-label', m[0]);
    for (let k = 0; k < +m[2]; k++) p.append(el('i', k < +m[1] ? 'on' : ''));
    node.textContent = ''; node.append(text.slice(0, m.index).trim(), p, text.slice(m.index + m[0].length).trim());
  }
  function say(text, cls) { const s = $('status'); pipText(s, text); s.className = cls || ''; s.hidden = !text && !run; }
  // What was wrong with a bar is not said while playing: the bar turns red or orange, and once the run is over a tap
  // on it shows the reason.
  let whys = [];
  function note(b, text, cls) {
    whys[b] = text ? { text, cls } : null;
    barEls[b].classList.toggle('why', !!text);
  }

  let slots = [], barEls = [], labels = [], showNotes = false;
  // Called tones: the chord tone each bar starts on. Bar 1 is the root; the other fifteen are each tone four times
  // (the root three times, since the last bar leads back to it), shuffled so that no note is called twice running.
  // seen = the last bar whose called note is showing: a bar's note is revealed when the bar before it begins.
  let calls = [], seen = 0;
  // Called tones where the exact pitch is called (opt.oct, the exercise for a chord played in a tight box): callM is
  // the pitch of each bar's first note. They are spread over the player's own range (see myRange; an octave and a
  // half at the least), each a fourth to an octave and a third from the one before where the chord tone allows it,
  // so the line has to travel.
  let callM = [];
  function callPitches() {
    const r = myRange(), mid = r.hi >= r.lo ? (r.lo + r.hi) >> 1 : 43, out = [];
    const lo = Math.max(LOW, Math.min(r.hi >= r.lo ? r.lo : 999, mid - 9)), hi = Math.min(sweepTop(), Math.max(r.hi, mid + 9));
    const pick = (l) => l[Math.floor(Math.random() * l.length)];
    for (let b = 0; b < BARS; b++) {
      const pc = chordAt(b).pcs[calls[b]], all = [], prev = out[b - 1];
      for (let m = lo; m <= hi; m++) if (m % 12 === pc) all.push(m);
      if (!all.length) for (let m = LOW; m <= sweepTop(); m++) if (m % 12 === pc) all.push(m);
      const far = (a, z) => all.filter((m) => Math.abs(m - prev) >= a && Math.abs(m - prev) <= z);
      out.push(prev === undefined ? pick(all) : pick(far(5, 16).length ? far(5, 16) : far(3, 99).length ? far(3, 99) : all));
    }
    return out;
  }
  const callName = (b) => { const m = callM[b], n = chordAt(b).names[calls[b]]; return n + (Math.floor(m / 12) - 1 + (n[0] === 'C' && m % 12 === 11 ? 1 : 0)); }; // (C♭ belongs to the octave above its B)
  // An exercise given for a chord tone that is never used (opt().tone, on the chord opt().on) calls that one
  // whenever it can: every bar of that chord, bar the first, unless the bar before called it too.
  function newCalls() {
    const o = opt();
    if (exercise().names && cur.names.set) { // the custom quiz: the deal on the page is the one played, then a new one each run
      if (!cur.deal || cur.deal.used) cur.deal = cur.next || dealCustom();
      cur.next = null; cur.prog = cur.deal.prog; cur.q = cur.deal.q; calls = [];
      return;
    }
    if (exercise().names) { const l = nameCards(); cur.prog = l.map((x) => x.ch); calls = l.map((x) => x.k); return; }
    if (o.rest && exercise().called) { // a drill: on each chord, each of its four chord tones called equally often, the first bar on the root, and never the same note twice running (the last bar leads back to the first)
      const bars = {}; for (let b = 0; b < BARS; b++) (bars[chordAt(b).key] = bars[chordAt(b).key] || []).push(b);
      const pcOf = (b) => chordAt(b).pcs[calls[b]];
      for (let tries = 0; tries < 2000; tries++) {
        calls = [];
        Object.values(bars).forEach((l) => {
          const ks = l.map((_, j) => j % 4);
          for (let i = ks.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [ks[i], ks[j]] = [ks[j], ks[i]]; }
          l.forEach((b, j) => { calls[b] = ks[j]; });
        });
        if (calls[0] === 0 && calls.every((_, b) => pcOf(b) !== pcOf((b + 1) % BARS))) return;
      }
      return;
    }
    if (o.tone !== undefined && exercise().called) {
      const any = () => Math.floor(Math.random() * 4);
      do {
        calls = [0];
        for (let b = 1; b < BARS; b++) {
          const on = chordAt(b).key === o.on, prev = calls[b - 1];
          let k = on && prev !== o.tone ? o.tone : any();
          while (k === prev || (!on && k === o.tone) || (b === BARS - 1 && k === 0)) k = any();
          calls.push(k);
        }
      } while (calls[BARS - 1] === 0);
      return;
    }
    // Each chord tone equally often, the first bar on the root, never the same twice running (the last bar leads back to the
    // first). Dealt a bar at a time, the ones with most left likelier: shuffling until it came right never ended on a tune of 64 bars.
    do {
      const left = [0, 1, 2, 3].map((k) => Math.ceil(BARS / 4) - (k ? 0 : 1));
      calls = [0];
      while (calls.length < BARS) {
        const can = [0, 1, 2, 3].filter((k) => left[k] && k !== calls[calls.length - 1]), n = can.reduce((a, k) => a + left[k] ** 2, 0);
        if (!can.length) break;
        let x = Math.random() * n; const k = can.find((c) => (x -= left[c] ** 2) < 0);
        calls.push(k === undefined ? can[0] : k); left[calls[calls.length - 1]]--;
      }
    } while (calls.length < BARS || (BARS > 1 && calls[BARS - 1] === 0));
  }
  function buildBars() {
    const box = $('bars');
    hearStop(); // (a written line being played belongs to the bars drawn before)
    slotEyes.disconnect(); box.textContent = ''; slots = []; barEls = []; labels = []; staves = []; whys = [];
    if (cur.quiz && cur.next) { Object.assign(cur, cur.next); cur.next = null; } // the custom quiz: the next deal goes on the page
    cur.wNew = false; if (written()) cur.wSeen = dealKey();
    newCalls(); callM = exercise().called && opt().oct ? callPitches() : []; seen = exercise().called || exercise().names ? 1 : 0; // Called tones starts with two notes showing: the first, and the one its approach note leads to
    for (let b = 0; b < BARS; b++) {
      const bar = el('div', 'bar' + (dsOn() ? ' dsb' + (halfAt(b) ? ' two' : '') : '')); // (Double Stops: a taller bar, each pair a stack)
      const stave = el('div', 'stave'); staves.push(stave); bar.append(stave);
      for (let i = 0; i < 4; i++) { const s = el('div', 'slot'); slots.push(s); bar.append(s); slotEyes.observe(s, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] }); }
      const wrap = el('div', 'barwrap' + (b & 3 ? '' : ' first') + (cur.tune && b >= 8 && !((b >> 2) & 1) ? ' sect' : '')), label = el('div', 'barname'); // a tune: a gap before each eight bars
      wrap.append(label, bar);
      bar.onclick = () => { if (!run && whys[b]) { say(whys[b].text, whys[b].cls); barEls.forEach((x) => x.classList.toggle('asked', x === bar)); } };
      barEls.push(bar); labels.push(label); box.append(wrap);
    }
    slots.forEach((_, i) => show(i));
    slotEyes.takeRecords(); staveTop = sweepTop(); drawStaves();
    labelBars();
  }

  /* ---------------- the score ---------------- */

  // What is on the page is written into the slots, four a bar, as text (see show): they are kept, out of sight, and each
  // bar is drawn from its own as a stave (score.js) whenever one of them changes. Nothing else needs to know of the score.
  let staves = [], staveW = 0, staveTop = HIGH; // the bars' drawings; the width they were drawn for; the top note there is room for
  const slotEyes = new MutationObserver((l) => new Set(l.map((x) => slots.indexOf(x.target.closest('.slot')) >> 2)).forEach((b) => { if (b >= 0) drawBar(b); }));
  function slotView(i) { // one slot, for the score: its note and what is under it
    const s = slots[i], v = { cls: s.className.replace(/\b(slot|now)\b/g, '').trim(), now: s.classList.contains('now'), notes: [], low: [] }, mark = (t, c) => (v.low.length ? (v.low[0].text += ' ' + t) : v.low.push({ text: t, cls: c })); // (a mark beside the number, or in its place)
    const nm = [...s.children].find((e) => e.localName === 'span' && (!e.className || e.className === 'wr')), sm = s.querySelector('small:not(.ghost)'), oct = sm && (sm.dataset.o || sm.textContent);
    if (nm && sm) v.notes.push({ name: nm.textContent, oct, cls: nm.className });
    else if (nm) v.miss = true; // (–: nothing was heard)
    s.querySelectorAll('.deg, .fix').forEach((e) => v.low.push({ text: e.textContent, cls: e.className }));
    s.querySelectorAll('.apk, .again, .turn').forEach((e) => mark(e.textContent, e.className));
    if (sm && sm.textContent !== oct) mark(sm.textContent, 'deg'); // (In tune: the cents)
    s.querySelectorAll('.ghost').forEach((e) => {
      const m = /^([A-G]\D*)(\d)$/.exec(e.textContent);
      if (e.matches('.restg')) v.rest = true;
      else if (e.matches('.blank')) v.low.push({ blank: true });
      else if (e.firstElementChild) v.low.push({ svg: e.firstElementChild.innerHTML, cls: 'gh' });
      else if (m) v.notes.push({ name: m[1], oct: m[2], ghost: true }); // a note to start from, or the exact note asked for
      else v.low.push({ text: e.textContent, cls: 'gh' + (e.matches('.cellg') ? ' cellg' : '') + (e.matches('.dir') ? ' dir' : '') });
    });
    return v;
  }
  // Landmarks: until its note is played, a bar's triangle is a big arrow on the stave itself, where the note will go (2 Jan 2027,
  // the player's ask: under the stave it went unnoticed). Once the note is there, it is gone.
  function lmBig(box) {
    const t = box.querySelector('text.gh.dir'), ys = [...box.querySelectorAll('path.st')].slice(0, 5).map((e) => +e.getAttribute('d').split(/[ L]/)[1]); // (the five lines come first: see score.js)
    if (!t || ys.length < 5 || ys.some(isNaN)) return;
    const x = +t.getAttribute('x'), y = ys[2], d = t.textContent === UP ? 1 : -1, p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', `M${x} ${y - 11 * d}L${x + 9} ${y - d}H${x + 3}V${y + 11 * d}H${x - 3}V${y - d}H${x - 9}Z`); p.setAttribute('class', 'dir big'); t.replaceWith(p);
  }
  function drawBar(b) {
    if (!staveW) return;
    const ex = run ? run.ex : exercise(), V = [0, 1, 2, 3].map((x) => slotView(b * 4 + x)), clef = !(b & 3), ds = dsOn();
    const pair = (lo, hi) => ({ now: lo.now || hi.now, rest: lo.rest, miss: lo.miss || hi.miss, half: true, notes: [lo, hi].flatMap((v) => v.notes.map((n) => ({ ...n, cls: v.cls + ' ' + (n.cls || '') }))), low: [hi, lo].flatMap((v) => (v.miss && (lo.notes.length || hi.notes.length) ? [{ text: '–', cls: 'no' }] : v.low)) }); // Double Stops: two slots are one stack, the low note first
    const beats = (ds ? [pair(V[0], V[1]), pair(V[2], halfAt(b) ? V[3] : { ...V[3], notes: [], low: [] })] : V).map((v, j, l) => ({ ...v, at: (j + 0.5) / l.length }));
    staves[b].innerHTML = window.RP.score.bar({ w: (staveW - window.RP.score.CLEF) / 4 + (clef ? window.RP.score.CLEF : 0), clef, end: b === BARS - 1, top: staveTop, rows: ds ? 2.25 : aimM() === 'lm' ? 1 : opt().aim || ex.names || ex.updown ? 1.65 : 1, beats }); // (the room under the stave, in rows of text)
    if (aimM() === 'lm') lmBig(staves[b]);
  }
  function drawStaves() { staveW = $('bars').clientWidth; staves.forEach((_, b) => drawBar(b)); }
  // On a short screen the bars scroll in their own box (see markNow): it is as high as whole lines of the score, so none shows cut off.
  function fitLines() {
    const box = $('bars'), rows = barEls.filter((_, b) => !(b & 3)).map((x) => x.parentElement);
    box.style.maxHeight = '';
    if (!rows.length || box.scrollHeight <= box.clientHeight) return;
    const room = box.clientHeight, tall = (n) => Math.max(...rows.slice(n - 1).map((r, j) => r.offsetTop + r.offsetHeight - rows[j].offsetTop));
    let n = 1;
    while (n < rows.length && tall(n + 1) <= room) n++;
    box.style.maxHeight = tall(n) + 'px';
  }
  const barsEyes = new ResizeObserver(() => requestAnimationFrame(() => { if ($('bars').clientWidth !== staveW) drawStaves(); const at = $('bars').scrollTop; fitLines(); $('bars').scrollTop = at; }));
  [$('chord'), ...$('chord').children].forEach((x) => barsEyes.observe(x));

  function flash(bar) {
    bar.classList.remove('flash'); void bar.offsetWidth; bar.classList.add('flash');
    setTimeout(() => bar.classList.remove('flash'), 2000);
  }
  let nowSlot = -1;
  function markNow(i) {
    const ex = run ? run.ex : exercise();
    if (i === nowSlot) return;
    if (slots[nowSlot]) slots[nowSlot].classList.remove('now');
    if (slots[i]) slots[i].classList.add('now');
    nowSlot = i;
    if (run && slots[i]) for (let j = (i >> 2) * 4; j < (i >> 2) * 4 + 4; j++) { const t = slots[j]; if (t && t.dataset.turn && !t.querySelector('.tn') && ![...t.children].some((e) => !e.matches('.ghost'))) t.append(el('small', 'ghost tn dir', t.dataset.turn)); } // (the turn-round arrow of this bar, now that it has begun.)
    if (cur && aimM() === 'lm' && i >= 0) { lmArrow(i >> 2); lmArrow((i >> 2) + 1); }
    // On a short screen the bars scroll inside their own box: keep the bar being played, and the one after it, in view.
    const box = $('bars');
    if (i >= 0 && box.scrollHeight > box.clientHeight) [Math.min((i >> 2) + 1, BARS - 1), i >> 2].forEach((b) => barEls[b] && barEls[b].parentElement.scrollIntoView({ block: 'nearest' }));
    if (i >= 0 && (ex.called || ex.names)) {
      while (seen < Math.min((i >> 2) + 1, BARS - 1)) { seen++; for (let s = 0; s < 4; s++) if (!run || !run.bars[seen].notes[s]) show(seen * 4 + s); }
    }
    labelBars();
  }
  // Above each bar: its chord. With Show notes on, the bar being played shows the chord's notes there.
  function labelBars() {
    if (!cur) return;
    const active = nowSlot >= 0 ? nowSlot >> 2 : 0;
    labels.forEach((l, b) => {
      const notes = showNotes && b === active, two = halfAt(b), text = (ch) => (notes ? ch.names.slice(0, exercise().tones).join(' ') : ch.name);
      l.textContent = '';
      if (two) l.append(el('span', '', text(chordAt(b))), el('span', '', text(two))); else l.textContent = text(chordAt(b)); // two chords: the second sits over beat 3
      if (exercise().updown && !(two && notes)) { const up = b % 3 === 0; l.append(el('i', 'way' + (up ? ' up' : ''), up ? '(up)' : '(down)')); } // Up the chord, down the scale: which way this bar goes (see clPart); no room for it beside the notes of two chords
      if (((cur.q && cur.names.n === 3) || (opt().aim && aimOn(3))) && b === BARS - 1 && !notes) l.append(el('i', 'way', '\u2192 ' + chordAt(0).name)); // the custom quiz, walking, and Approach notes: the last half step leads back to the first chord
      l.classList.toggle('two', !!two);
      l.classList.toggle('notes', notes);
    });
    $('show-notes').classList.toggle('on', showNotes);
    $('show-notes').setAttribute('aria-pressed', showNotes);
  }

  /* ---------------- the exercise ---------------- */

  // What a slot shows: the note's letter over its octave number.
  const HALF = '\u00bd'; // beat 4, where it has to be a half step from the next beat 1
  const MID_SVG = '<svg viewBox="0 0 14 24" aria-label="a note between"><path d="M2 3 H12 M2 21 H12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="7" cy="12" r="3.4" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>'; // beat 2: a note between the one before it and the one after it
  const REST_SVG = '<svg viewBox="0 0 10 24" aria-label="rest"><path d="M3.2 1 L7.4 6.6 Q5 9 5.2 11 L8 16.2 Q5.4 14.6 4 16.4 Q3.6 19 6.2 22.6 Q1.2 19.6 2.2 15.8 Q3.4 13.4 5.8 14.2 L2.4 9.8 Q4.4 8 4.6 5.6 Z" fill="currentColor"/></svg>'; // a quarter rest, drawn (the music font character is missing on many phones)
  // Approach notes: what is under a note means one thing whatever the state (1 Jan 2027, the player's ask). A plain number is
  // that note's own number in its chord: the one asked for before beat 1 is played, the one played after. Where the line is
  // heading, the next bar's number, is only under beat 4 and always has an arrow (→3); it stays when the beat is played,
  // written or shown by Fix mistakes. (Before, it stood as a plain number under beats 3 and 4 and went when they were played.)
  const aimTo = (i) => (cur && opt().aim && aimOn(3) && (i & 3) === 3 ? [el('span', 'deg to', '\u2192' + chordAt((i >> 2) + 1).degs[aimK((i >> 2) + 1)])] : []);
  // The number under a written note or one shown by Fix mistakes (L: its line by beat, else the written one). A note that is there only to lead in has how
  // far it is from the note it leads to: ½, W (a whole step) or V (the fifth).
  function wayMark(i, L) {
    const W = L || written(), to = (i & ~3) + 4, q = W && (Array.isArray(W) ? W[to % W.length] : W[to]), d = W && q !== undefined && q !== null ? W[i] - q : null;
    if (d === null) return (i & 3) === 2 ? 'W' : aimM() === 'wi' ? { w: 'W', v: 'V' }[aimWay(i >> 2)] || HALF : HALF;
    return Math.abs(d) === 1 ? HALF : Math.abs(d) === 2 ? 'W' : d === 7 || d === -5 ? 'V' : HALF;
  }
  const wrDeg = (i, k, pc, ch, L) => (opt().aim && ((i & 3) === 3 || ((i & 3) === 2 && k < 0)) ? wayMark(i, L) : opt().fill && (i & 3) === 3 ? HALF : k >= 0 ? ch.degs[k] : CL_DEG[(pc - ch.root + 12) % 12]);
  function show(i, cls, name, octave) {
    const s = slots[i];
    s.textContent = ''; s.className = 'slot' + (cls ? ' ' + cls : '') + (i === nowSlot ? ' now' : '');
    if (name) s.append(el('span', '', name));
    if (octave !== undefined) { const o = el('small', '', String(octave)); o.dataset.o = octave; s.append(o); } // (In tune writes the cents over it: the score still needs the octave)
    if ((cls || name) && cur && cur.q && cur.q[i] && cur.q[i].turn) s.append(el('i', 'turn', cur.q[i].dir > 0 ? '\u2191' : '\u2193')); // the custom quiz: where the line turned, kept beside the octave once the note is played
    if (cur && aimM() === 'lm' && !(i & 3)) { lmArrow(i >> 2); lmArrow((i >> 2) + 1); }
    // Approach notes and its relatives: an empty slot says what goes there (the degree, or the half step on beat 4).
    const ex = run ? run.ex : exercise(), W = !cls && !name ? written() : null;
    if (W) { // Written: the note, its octave and its number, laid out like a played one
      if (W[i] === null) { const g = el('span', 'ghost restg'); g.innerHTML = REST_SVG; s.append(g); return; }
      const ch = chordOn(i), pc = W[i] % 12, k = ch.pcs.indexOf(pc), nm = ch.scale[pc];
      s.append(el('span', 'wr', nm), el('small', 'wr', String(Math.floor(W[i] / 12) - 1 + (nm[0] === 'C' && pc === 11 ? 1 : 0))), el('span', 'deg', wrDeg(i, k, pc, ch)), ...aimTo(i));
      return;
    }
    if (!cls && !name && cur && ex.line && lineAt(i).label) s.append(el('span', 'ghost', lineAt(i).label)); // every note of the line is written in
    // (Top to bottom shows nothing but its start note: finding the rest is the exercise. What a note had to be is said after, on the bar.)
    if (!cls && !name && (ex.sweep || ex.updown) && cur && cur.start && i === 0) s.append(el('span', 'ghost', noteAs(chordOn(0), cur.start.midi)), el('small', 'ghost', cur.start.dir > 0 ? '↑' : '↓'));
    // The turn-round (1 Jan 2027, the player's ask): in 1 and 3 and in Walking, an arrow on the note where the line turns, the last one before it goes the other way, as the start note has. It is the line played right from the start note: after a slip the line goes on from the note played, and may turn somewhere else.
    if (!cls && !name && ex.sweep && cur && (opt().half || opt().fill) && !written() && i && !(i & 1)) { const P = sweepPath(), nx = P[i + 2]; delete s.dataset.turn; if (nx && nx.dir !== P[i].dir) { s.dataset.turn = nx.dir > 0 ? '↑' : '↓'; if (run && nowSlot >= 0 && (nowSlot >> 2) === (i >> 2)) s.append(el('small', 'ghost tn', s.dataset.turn)); } } // (kept on the slot and drawn only once its bar is the one being played, the player's ask: see markNow)
    if (!cls && !name && ex.sweep && cur && opt().half && (i & 1)) { const g = el('span', 'ghost restg'); g.innerHTML = REST_SVG; s.append(g); } // two a bar: beats 2 and 4 are rests
    // (Walking had ct, a ring between two lines and ½ on its empty beats, and Approach notes the ring and ct, until 1 Jan 2027: the player and the app agreed that marks that are the same in every bar say nothing. What stays is what changes: the start note and its arrow, the number dealt, the number led to, and a rest.)
    if (!cls && !name && ex.sweep && cur && aimM()) { // one exercise for each beat: what is asked of it, and nothing that is the same in every bar. A triangle is always the way the line moves from there (Landmarks has an arrow on the stave instead: lmArrow)
      const t = i & 3, b = i >> 2, M = aimM(), low = (x) => s.append(el('span', 'ghost' + (x === 'V' || x.includes(UP) || x.includes(DOWN) ? ' dir' : ''), x)), way = (w) => (w === 'u' ? UP : DOWN);
      delete s.dataset.turn;
      if (!aimOn(t)) { const g = el('span', 'ghost restg'); g.innerHTML = REST_SVG; s.append(g); }
      else if (M === 'lm') { const m = cur.aim[0].first, ch = chordOn(0); if (!b && m) { const nm = ch.scale[m % 12]; s.append(el('span', 'wr', nm), el('small', 'wr', String(Math.floor(m / 12) - 1 + (nm[0] === 'C' && m % 12 === 11 ? 1 : 0))), el('span', 'deg', ch.degs[ch.pcs.indexOf(m % 12)])); } } // (the first note, written in. Its arrows: lmArrow, above)
      else if (M === 'br') { if (t !== 1) { const m = t ? cur.aim[b].three : cur.aim[b].one, ch = chordOn(i), nm = ch.scale[m % 12]; s.append(el('span', 'wr', nm), el('small', 'wr', String(Math.floor(m / 12) - 1 + (nm[0] === 'C' && m % 12 === 11 ? 1 : 0))), el('span', 'deg', ch.degs[ch.pcs.indexOf(m % 12)])); } }
      else if (!t) low(chordAt(b).degs[aimK(b)]);
      else if (t === 2) low(way(aimWay(b)));
      else { low(M === 'wi' ? { u: HALF + UP, d: HALF + DOWN, w: 'W' + DOWN, v: 'V' }[aimWay(b)] : aimLead(b)[0] < 0 ? UP : DOWN); s.append(el('small', 'ghost', '\u2192' + chordAt(b + 1).degs[aimK(b + 1)])); }
    } else if (!cls && !name && ex.sweep && cur && opt().aim) { // approach notes: the number asked, a note between, chord tone, half step (the last with the number it leads to under it, after an arrow, so the target is in sight)
      const t = i & 3, g = el('span', 'ghost' + (!aimOn(t) ? ' restg' : t === 1 ? ' midg' : '')); if (!aimOn(t)) g.innerHTML = REST_SVG; else if (t === 1) g.innerHTML = MID_SVG; else g.textContent = t === 0 ? chordAt(i >> 2).degs[aimK(i >> 2)] : t === 2 ? 'ct' : '';
      if (!aimOn(t) || t === 0) s.append(g); if (t === 3) // (beat 4 has only the arrow and the number it leads to until it is played: a half step, a whole step above and the fifth above are all taken, and the note then says which, with its ½, W or V)
        s.append(el('small', 'ghost', '\u2192' + chordAt((i >> 2) + 1).degs[aimK((i >> 2) + 1)])); // (see aimTo)
    }
    if (!cls && !name && ex.updown && cur && !(i === 0 && cur.start)) { const a = { start: '↑', top: '↑', pass: '→', lead: '→' }[clPart(i)]; if (a) s.append(el('span', 'ghost', a)); if (clPart(i) === 'top') s.append(el('small', 'ghost', '↓')); } // where a climb starts, where it turns, and the half step into the next
    if (!cls && !name && ex.pat && cur && dsRest(i)) { const g = el('span', 'ghost restg'); g.innerHTML = REST_SVG; s.append(g); } // Double Stops: the beats left to ring
    if (!cls && !name && ex.pat && cur && patWant(i)) s.append(el('span', 'ghost cellg', patWant(i).l)); // a pattern: its degree on each beat
    if (!cls && !name && ex.walk && opt().cell && cellWant(i)) s.append(el('span', 'ghost cellg', cellWant(i).l)); // a note of the cell
    else if (!cls && !name && ex.walk && opt().allCt) s.append(el('span', 'ghost', 'ct')); // level 2: a chord tone on every beat
    else if (!cls && !name && ex.walk && (i & 3) !== 1) s.append(el('span', 'ghost', (i & 3) === 3 ? '→' + (opt().ap ? AP_MARK[opt().ap] : '') : 'ct')); // (the arrow: an approach note, with its kind when the exercise asks for one) // Walking: chord tone, anything, chord tone, approach note
    if (!cls && !name && ex.names && cur && cur.q) { // the custom quiz: the first note is written in, then the number of each, a bar ahead, with an arrow where the line turns
      const q = cur.q[i], on = (i >> 2) <= seen, g = el('span', 'ghost' + (!q ? ' restg' : on ? '' : ' blank'));
      if (!q && cur.names.n === 3) { if ((i & 3) === 3) { s.append(el('span', 'ghost', HALF)); if (i + 1 === BARS * 4 && on) s.append(el('small', 'ghost', chordAt(0).degs[cur.q[i + 1].k])); } return; } // walking: any note on 2, the half step on 4 (the last one says what it leads to)
      if (!q) g.innerHTML = REST_SVG; else if (on) g.textContent = i ? chordAt(i >> 2).degs[q.k] : noteAs(chordAt(0), q.midi);
      s.append(g); if (q && on && q.turn) s.append(el('small', 'ghost', q.dir > 0 ? '↑' : '↓'));
    } else if (!cls && !name && ex.names && cur) { const g = el('span', 'ghost' + (i & 3 ? ' restg' : (i >> 2) > seen ? ' blank' : '')); if (i & 3) g.innerHTML = REST_SVG; else if ((i >> 2) <= seen) g.textContent = chordAt(i >> 2).degs[calls[i >> 2]]; s.append(g); } // Chord quiz: the number asked, then rests
    if (!cls && !name && ex.pitch && (i & 1) && opt().pitch) s.append(el('span', 'ghost', noteName(opt().pitch))); // In tune: the pitch, on beats 2 and 4
    if (!cls && !name && ex.beats && ex.beats.includes(i & 3)) s.append(el('span', 'ghost', 'ct')); // Chord tones, 1 & 3: any chord tone here
    if (!cls && !name && cur && ex.join) {
      const slot = i & 3, st = startOf(i >> 2);
      const arp = ex.two && !((i >> 2) & 1), exit = ex.two && !arp; // Arpeggio, then exit: which of the two bars this is
      if (opt().rest && (slot === 1 || slot === 2)) { const g = el('span', 'ghost restg'); g.innerHTML = REST_SVG; s.append(g); } // a quarter rest
      else if (ex.called && slot === 0 && (i >> 2) > seen) s.append(el('span', 'ghost blank')); // not called yet: an empty square, which no number can be taken for
      else if (opt().free && slot === 0) s.append(el('span', 'ghost', 'ct')); // played as Walking: any chord tone
      else if (arp || (!exit && (slot === 0 || (ex.climb && slot < 3)))) s.append(el('span', 'ghost', slot === 0 && callM[i >> 2] !== undefined ? callName(i >> 2) : chordAt(i >> 2).degs[(st + slot) % 4]));
      if (ex.beat3 && slot === 2) s.append(el('span', 'ghost', 'ct')); // any chord tone but the one on beat 1
      if (ex.enc && slot >= 2) s.append(el('span', 'ghost', '↕')); // one of the two notes around the next bar's start
      else if (slot === 3 && !arp) s.append(el('span', 'ghost', '→' + (oneKind(ex) ? AP_MARK[opt().ap] : ''))); // an approach note: a half step, a scale step or the fifth
    }
  }

  // Approach notes and its relatives: which chord tone (0 root, 1 third, 2 fifth, 3 seventh) bar b starts on.
  // Bar 17 would start on the root.
  // (In Arpeggio, then exit it is the tone the two-bar unit's arpeggio starts on; unit 9 would start on the root.)
  const startOf = (b) => { const ex = run ? run.ex : exercise(); return ex.called ? (b < BARS ? calls[b] : 0) : ex.units ? ex.units[(b >> 1) % 8] : (ex.starts || [0, 1, 2, 3])[(b + (cur && cur.prog ? b >> 2 : 0)) % 4]; }; // on a progression the starts move round one step each line, so every chord gets every starting note
  // Approach notes, Climb and Targets on 1 and 3: a note heard for slot i.
  //  - Beat 1 has to be the bar's starting tone. After an approach note it also has to be the note right next to it
  //    (a half step away, not the same note name in another octave): that landing is what scores.
  //  - Beats 2 and 3 are free, except: in Climb each has to be the next chord tone up from the note before it, and
  //    in Targets beat 3 has to be a chord tone other than the one the bar started on.
  //  - Beat 4 has to lead into the note the next bar starts on: a half step, a scale step or the fifth (see apKind).
  function placeJoin(i, midi) {
    const b = i >> 2, slot = i & 3, bar = run.bars[b], pc = midi % 12, ch = chordAt(b), k = ch.pcs.indexOf(pc);
    const only = oneKind(run.ex) ? opt().ap : null; // an exercise in one kind of approach: beat 4 has to be that kind, and a landing is a landing from either side
    const ex = run.ex, full = (j) => !ex.beat3 && !ex.called && !only && joins()[j.row][j.col] >= joinCap(ex);
    const arp = ex.two && !(b & 1), exit = ex.two && !arp; // Arpeggio, then exit: 1 3 5 7 up, then a free bar ending on an approach note
    let state = 'free', join = null, aim = null, order = 0, apk = null; // apk: the kind of approach note (see apKind); aim: the pitch an enclosure leads to; order: 0 above then below, 1 below then above
    const free = !!opt().free; // Targets played as Walking: beat 1 any chord tone, beat 4 judged by the note it lands on (see landWalk)
    if (exit && slot < 3) state = 'free';
    else if (opt().rest && (slot === 1 || slot === 2)) state = 'over'; // a drill: beats 2 and 3 are rests (a note there, often a string ringing on, is shown grey and costs nothing)
    else if (free && slot === 0) state = k >= 0 ? 'ok' : 'no';
    else if (free && slot === 3) state = 'wait';
    else if (slot === 0) {
      const prev = b > 0 ? run.bars[b - 1].notes[3] : null;
      if (k !== startOf(b) || (callM[b] !== undefined && midi !== callM[b])) state = 'no'; // (the exact pitch, when that is what is called)
      else if (b === 0) state = 'ok';
      else if (!prev || prev.state === 'no') state = 'over'; // real time: nothing to land from, so nothing to score
      else if (ex.enc ? midi !== prev.aim : apKind(prev.midi, midi, chordAt(b - 1), ch) === null || (only && apKind(prev.midi, midi, chordAt(b - 1), ch) !== only)) state = 'no'; // (a half step or a scale step: the note right next to it; the fifth: that note in any octave)
      else { join = { row: k, col: ex.called || only ? 0 : ex.enc ? prev.order : midi > prev.midi ? 0 : 1 }; state = full(join) ? 'over' : 'ok'; }
      if (ex.called && bar.missed && state === 'ok') { state = 'over'; join = null; } // stepped: found, but not on the first try
      // A drill: the called notes spread over the range, F1 to the top note. Above the top note is wrong, and a note
      // called again has to come in another octave until it has been played in two.
      if (opt().rest) bar.high = bar.same = 0;
      if (opt().rest && state !== 'no' && midi > sweepTop()) { state = 'no'; join = null; bar.high = true; }
      else if (opt().rest && state !== 'no') {
        const before = run.bars.slice(0, b).map((o, j) => [o.notes[0], j]).filter(([n]) => n && n.state !== 'no' && n.pc === pc);
        if (before.length && before.every(([n]) => n.midi === midi)) { state = 'over'; join = null; bar.same = before[before.length - 1][1] + 1; } // (taken, but it does not count: the approach note before it already chose the octave)
      }
    } else if ((slot < 3 && ex.climb) || arp) {
      const prev = bar.notes[slot - 1]; // (in real time it can be missing or wrong: then only the note's name is checked)
      state = k === (startOf(b) + slot) % 4 && (!prev || prev.k !== (k + 3) % 4 || (midi > prev.midi && midi - prev.midi < 12)) ? 'ok' : 'no';
    } else if (slot === 2 && ex.beat3) {
      const used = run.bars.filter((o, j) => j !== b && good(o.notes[2]) && o.notes[2].k === k).length;
      state = k < 0 || (!free && k === startOf(b)) ? 'no' : used >= b3Cap() ? 'over' : 'ok';
    } else if (ex.enc && slot >= 2) {
      // Enclosures: beats 3 and 4 sit either side of the note the next bar starts on, one a half or whole step above
      // it and one a half step below, in either order, and both around the same pitch.
      const d = (pc - chordAt(b + 1).pcs[startOf(b + 1)] + 12) % 12, up = d === 1 || d === 2, down = d === 11;
      const first = slot === 3 ? bar.notes[2] : null; // (in real time it can be missing or wrong: then this note stands alone)
      aim = down ? midi + 1 : midi - d;
      if ((!up && !down) || aim < LOW || aim > HIGH) state = 'no';
      else if (first && first.state !== 'no' && (first.aim !== aim || (first.midi > aim) === up)) state = 'no'; // same side twice, or around another octave
      else {
        state = 'ok'; order = up ? 1 : 0;
        if (slot === 3 && b === BARS - 1) { join = { row: 0, col: order }; state = full(join) ? 'over' : 'ok'; } // the last bar leads back to the root
      }
    } else if (slot === 3) {
      // d: how far above the target it is. A half step (11 below, 1 above), a scale step (10, 2, on a note of either chord's scale) or the fifth (7).
      const nx = chordAt(b + 1), d = (pc - nx.pcs[startOf(b + 1)] + 12) % 12, scale = inScale(ch, pc) || inScale(nx, pc);
      apk = d === 11 || d === 1 ? 'h' : (d === 10 || d === 2) && scale ? 's' : isFifth(pc, d, ch, nx) ? 'd' : null;
      if (only && apk !== only) apk = null;
      const land = apk === 'd' ? midi : d > 6 ? midi + 12 - d : midi - d;
      if (!apk || land < LOW || land > HIGH || (apk !== 'd' && callM[b + 1] !== undefined && land !== callM[b + 1])) state = 'no'; // (the note it leads to has to be one the app takes, and the called pitch when one is called; the fifth is right in any octave)
      else if (b === BARS - 1) { join = { row: 0, col: only ? 0 : d >= 10 ? 0 : 1 }; state = full(join) ? 'over' : 'ok'; } // the last bar leads back to the root
      else state = 'ok';
    }
    // An approach note is spelled by where it is going: a sharp when it leads up (F♯ to G), a flat when it leads down (A♭ to G).
    const lead = !free && (slot === 3 || (ex.enc && slot === 2)) && ROOTS[pc].length > 1 ? (pc - chordAt(b + 1).pcs[startOf(b + 1)] + 12) % 12 : 0;
    const name = lead === 11 ? SHARPS[pc] : lead === 1 ? ROOTS[pc] : ch.scale[pc];
    bar.notes[slot] = { pc, midi, k, state, join, aim, order };
    show(i, state, name, Math.floor(midi / 12) - 1 + (name[0] === 'C' && pc === 11 ? 1 : 0));
    if (apk && state !== 'no') slots[i].append(el('span', 'apk', AP_MARK[apk]));
  }

  // A note heard for slot i (0..63). It is 'ok' (a chord tone not yet played this bar), 'rep' (a chord tone already
  // played this bar, in another octave: allowed, but not ideal) or 'no' (not in the chord, or the very same note again).

  // Bebop scale: the note has to be the one written in the slot (in any octave), and it has to come from the right
  // side of the note before it: above it in the arpeggio, below it in the scale. Bar 4 starts on the very note the
  // round began on. Its beat 2 is a whole step from the next round's starting note, its beats 3 and 4 enclose that
  // note, and the next round then starts on the note right next to the last of them.
  function placeLine(i, midi) {
    const b = i >> 2, slot = i & 3, u = b & 3, bar = run.bars[b], pc = midi % 12, k = cur.pcs.indexOf(pc), want = lineAt(i);
    const prev = slot ? bar.notes[slot - 1] : b ? run.bars[b - 1].notes[3] : null, rel = (off) => (pc - cur.pcs[0] - off + 24) % 12;
    let state = 'no', turned = false, side = null;
    if (want.step) { if (rel(want.target) === 2 || rel(want.target) === 10) state = 'ok'; }
    else if (want.enc) {
      const d = rel(want.target);
      side = d === 1 || d === 2 ? 'a' : d === 11 ? 'b' : null;
      if (side && !(slot === 3 && good(prev) && prev.side === side)) state = 'ok';
    } else if (rel(want.off) === 0) {
      const first = !slot && u === 3 ? run.bars[b - 3].notes[0] : null; // the note the round began on
      if (good(first)) turned = midi !== first.midi;
      else if (!slot && u === 0 && good(prev) && prev.side) turned = prev.side === 'a' ? !(prev.midi - midi === 1 || prev.midi - midi === 2) : midi - prev.midi !== 1; // the landing: the note the enclosure was around
      else turned = !!want.dir && good(prev) && (want.dir < 0 ? midi >= prev.midi : midi <= prev.midi);
      if (!turned) state = 'ok';
    }
    // A note of the chord's scale keeps its name there; one from outside is a sharp when it leads up into the target, a flat when it leads down.
    const name = cur.inside[pc] ? cur.scale[pc] : want.enc && side ? (side === 'b' ? SHARPS : ROOTS)[pc] : cur.scale[pc];
    bar.notes[slot] = { pc, midi, k, state, turned, side };
    show(i, state, name, Math.floor(midi / 12) - 1 + (name[0] === 'C' && pc === 11 ? 1 : 0));
  }
  // A chord missed often in Top to bottom becomes an exercise, as a weak chord in a tune does: over the last ten runs,
  // ten notes or more on it and 15% or more of them missed. It goes on an open tune at level 2 that has that chord (the
  // tune the run was on, if it was), as 'Only chord tones on' it, with Top to bottom on that chord as its exercise, and
  // it closes the usual way: the tune at its goal on three days. Nothing is added past OPEN_MAX or twice.
  const SWEEP_BAD = 0.15;
  function sweepWork() {
    const t = {}; sweepLog.slice(-10).forEach((x) => Object.keys(x.m).forEach((c) => { const y = t[c] = t[c] || [0, 0]; y[0] += x.m[c][0]; y[1] += x.m[c][1]; }));
    const own = cur.key.startsWith('sw-') ? cur.key.slice(3) : null, added = [];
    Object.keys(t).filter((c) => t[c][1] >= 10 && t[c][0] / t[c][1] >= SWEEP_BAD).sort((x, y) => t[y][0] / t[y][1] - t[x][0] / t[x][1]).forEach((c) => {
      const keys = openTunes().map((o) => o.key).sort((x, y) => (y === own) - (x === own));
      const key = keys.find((k) => { const L = levelOf(k); return L.lv === 2 && !L.done && chordsOf(tuneChords(k)).some((ch) => ch.name === c); });
      if (!key) return;
      const list = work[key] = work[key] || [], open = list.filter((w) => !w.won && !w.parked && w.kind !== 'in' && w.kind !== 'rng');
      if (list.some((w) => w.id === 'ct:' + c && !w.won) || open.length >= OPEN_MAX) return;
      const tc = tuneChords(key), a = t[c][1] - t[c][0];
      list.push({ id: 'ct:' + c, kind: 'ct', c, k: null, m: null, key, stage: levelOf(key).tempo, t: Date.now(), base: a / t[c][1], a, n: t[c][1], drill: drillFor(tc, { kind: 'ct', c }), days: [], note: 'Found in Top to bottom: ' + t[c][0] + ' of ' + t[c][1] + ' notes missed in your last runs.' });
      const tu = tuneOf(key); added.push(c + ' (' + tname(tu.t, tu.k) + ')');
    });
    if (added.length) save('tracker-work', work);
    return added.length ? ' New exercise: Top to bottom on ' + added.join(', ') + '.' : '';
  }
  // Top to bottom: the next chord tone from the last note played, right or wrong, so a slip can be recovered from.
  // After a bar with a slip (a wrong or missing note) the line starts again on beat 1: any chord tone of that chord
  // is right there, going on the way it moved from the note before, and the bar's other notes follow on from it.
  // The bar with the slip still loses its point; the bars after it do not.
  // Written: the note on the page, in its octave, and nothing else.
  function placeWritten(i, midi) {
    const want = written()[i], pc = midi % 12, ch = chordOn(i), k = ch.pcs.indexOf(pc), name = ch.scale[pc], rest = want === null, state = midi === want ? 'ok' : rest && opt().aim ? 'over' : 'no';
    const n = run.bars[i >> 2].notes[i & 3] = { pc, midi, k, state, want: rest ? undefined : want, far: !rest && midi !== want && want % 12 === pc };
    if (rest) n.rest = true;
    show(i, state, name, Math.floor(midi / 12) - 1 + (name[0] === 'C' && pc === 11 ? 1 : 0));
    if (!rest) slots[i].append(el('span', 'deg', wrDeg(i, k, pc, ch)), ...aimTo(i));
  }
  function placeSweep(i, midi) {
    if (written()) return placeWritten(i, midi);
    if (opt().fill) return placeFill(i, midi);
    if (opt().aim) return placeAim(i, midi);
    if (opt().zig) return placeZig(i, midi);
    if (opt().any) return placeAny(i, midi);
    const b = i >> 2, slot = i & 3, bar = run.bars[b], pc = midi % 12, ch = chordOn(i), k = ch.pcs.indexOf(pc);
    if (opt().half && (i & 1)) { const nm = ch.scale[pc]; bar.notes[slot] = { pc, midi, k, state: 'no', rest: true }; show(i, 'no', nm, Math.floor(midi / 12) - 1 + (nm[0] === 'C' && pc === 11 ? 1 : 0)); return; } // two a bar: a note on a rest is a miss
    let prev = null; for (let j = i - 1; j >= 0 && !prev; j--) { const n = run.bars[j >> 2].notes[j & 3]; if (n && !n.rest) prev = n; } // the last note played, right or wrong (not one on a rest)
    const P = sweepPath();
    let [want, dir] = prev ? sweepNext(prev.midi, prev.dir, ch) : [P[i].midi, P[i].dir]; // the next chord tone from it, or, for the first note, the lowest one from F1
    const fresh = slot === 0 && b > 0 && k >= 0 && run.bars[b - 1].notes.some((n, x) => (!n && !(opt().half && (x & 1))) || (n && n.state === 'no')); // a new start after a slip
    if (fresh) { want = midi; dir = prev && midi !== prev.midi ? (midi > prev.midi ? 1 : -1) : dir; if (midi >= sweepTop()) dir = -1; else if (midi <= LOW + 4) dir = 1; }
    const state = midi === want ? 'ok' : 'no', name = ch.scale[pc];
    bar.notes[slot] = { pc, midi, k, state, dir, want };
    show(i, state, name, Math.floor(midi / 12) - 1 + (name[0] === 'C' && pc === 11 ? 1 : 0));
    if (k >= 0) slots[i].append(el('span', 'deg', ch.degs[k])); // which chord tone it is (1, 3, 5, 7), to learn the number with the sound
  }
  // Any chord tones (31 Dec 2026, the player's design): any chord tone of the chord on the beat is right, in any
  // octave, and the points are for variety. A chord tone earns ANY_PTS by how many times it has already been played
  // on this chord in this bar (1, then a half, then a quarter), so four different ones are 4 points, 1 5 1 5 is 3 and
  // one note four times is 2; with two chords in the bar each has its own count. A wrong note earns nothing.
  const ANY_PTS = [1, 0.5, 0.25, 0.25];
  function placeAny(i, midi) {
    const b = i >> 2, s = i & 3, bar = run.bars[b], pc = midi % 12, ch = chordOn(i), k = ch.pcs.indexOf(pc), name = ch.scale[pc];
    let times = 0;
    for (let j = i - 1; j >= b * 4 && chordOn(j).key === ch.key; j--) { const n = bar.notes[j & 3]; if (n && n.state === 'ok' && n.pc === pc) times++; }
    bar.notes[s] = { pc, midi, k, state: k >= 0 ? 'ok' : 'no', pts: k >= 0 ? ANY_PTS[times] : 0, same: k >= 0 && times > 0, why: k >= 0 ? '' : 'is not a chord tone of ' + ch.name };
    show(i, k >= 0 ? (times ? 'ok same' : 'ok') : 'no', name, Math.floor(midi / 12) - 1 + (name[0] === 'C' && pc === 11 ? 1 : 0));
    if (k >= 0) slots[i].append(el('span', 'deg', ch.degs[k]));
  }
  // Top to bottom, zigzag: see zigStep. As in Top to bottom, beat 1 of a bar after a slip may be any chord tone, and
  // the line goes on from it the way it moved.
  function placeZig(i, midi) {
    const b = i >> 2, slot = i & 3, bar = run.bars[b], pc = midi % 12, ch = chordOn(i), k = ch.pcs.indexOf(pc), name = ch.scale[pc], z = zigFor(i, run.bars), prev = z.prev;
    let ok = z.oks.includes(midi), dir = z.dir;
    const fresh = !ok && slot === 0 && b > 0 && k >= 0 && midi <= sweepTop() && run.bars[b - 1].notes.some((n) => !n || n.state === 'no');
    if (fresh) { ok = true; dir = prev && midi !== prev.midi ? (midi > prev.midi ? 1 : -1) : dir; if (midi >= sweepTop()) dir = -1; else if (midi <= LOW + 4) dir = 1; }
    bar.notes[slot] = { pc, midi, k, state: ok ? 'ok' : 'no', dir, want: ok ? midi : z.want, why: ok ? '' : z.why };
    show(i, ok ? 'ok' : 'no', name, Math.floor(midi / 12) - 1 + (name[0] === 'C' && pc === 11 ? 1 : 0));
    if (k >= 0) slots[i].append(el('span', 'deg', ch.degs[k]));
  }
  // Top to bottom, walking: see fillWant.
  function placeFill(i, midi) {
    const s = i & 3, bar = run.bars[i >> 2], pc = midi % 12, ch = chordOn(i), k = ch.pcs.indexOf(pc), w = fillWant(i), ok = w.ok(midi), name = ch.scale[pc];
    let dir = 1;
    if (!(s & 1)) {
      const hit = w.next.find((x) => x[0] === midi), last = i >= 2 ? fillAt(i - 2)[0][0] : midi;
      dir = hit ? hit[1] : !ok ? w.next[0][1] : midi >= sweepTop() ? -1 : midi <= LOW + 4 ? 1 : midi === last ? w.next[0][1] : midi > last ? 1 : -1; // (a new start goes on the way it moved)
    }
    const state = s === 1 ? 'free' : ok ? 'ok' : 'no';
    bar.notes[s] = { pc, midi, k, state, dir, want: s & 1 ? undefined : ok ? midi : w.next[0][0], why: ok ? '' : w.why() };
    show(i, state, name, Math.floor(midi / 12) - 1 + (name[0] === 'C' && pc === 11 ? 1 : 0));
    if (s === 2) aimMid(i >> 2); // (beat 2 is judged now: between beats 1 and 3, or a chord tone)
    const lead = s === 3 && ok ? w.next.map((x) => fillLead(midi, x[0])).find(Boolean) : null; if (lead === 'w') bar.notes[s].ws = true; if (lead === 'v') bar.notes[s].fv = true;
    slots[i].append(el('span', 'deg', s === 3 ? (lead === 'w' ? 'W' : lead === 'v' ? 'V' : HALF) : k >= 0 ? ch.degs[k] : CL_DEG[(pc - ch.root + 12) % 12])); // every beat has its number under it (beat 4 the ½: it belongs to the next bar), so the octave is above the letter on all of them
  }
  // Approach notes: see aimWant.
  function placeAim(i, midi) {
    const s = i & 3, bar = run.bars[i >> 2], pc = midi % 12, ch = chordOn(i), k = ch.pcs.indexOf(pc), w = aimWant(i), ok = w.ok(midi), name = ch.scale[pc], rest = !aimOn(s), state = s === 1 && !rest ? 'free' : ok ? 'ok' : rest ? 'over' : 'no'; // (a note on a rest costs nothing: it may be the last one still ringing)
    bar.notes[s] = { pc, midi, raw: midi, k, state, want: s || aimM() === 'br' ? undefined : ok ? midi : aimM() === 'lm' ? undefined : w.next[0], why: ok ? '' : w.why(midi), far: (!s || (s === 2 && aimM() === 'br')) && !ok && w.next.some((p) => p % 12 === pc), same: s === 2 && ok && !aimM() && w.next.includes(midi), thru: s === 2 && ok && k < 0, near1: s === 2 && ok && aimM() === 'en' && w.next.some((p) => Math.abs(midi - p) === 1), ws: s === 3 && ok && w.next.some((p) => midi - p === 2), fv: s === 3 && ok && !w.next.some((p) => Math.abs(midi - p) < 3) && w.next.some((p) => midi - p === 7 || p - midi === 5) }; // (thru: a passing note on beat 3; ws: a whole step above on beat 4. Both are shown as W) // (same: beat 3 is already the note it leads to: half a point)
    if (rest) bar.notes[s].rest = true;
    aimShow(i, state + (bar.notes[s].same ? ' same' : ''));
    if (s === 2) aimMid(i >> 2);
  }
  function aimShow(i, cls) {
    const n = run.bars[i >> 2].notes[i & 3], ch = chordOn(i), name = ch.scale[n.pc];
    show(i, cls, name, Math.floor(n.midi / 12) - 1 + (name[0] === 'C' && n.pc === 11 ? 1 : 0));
    if (!n.rest) slots[i].append(el('span', 'deg', (i & 3) === 3 ? (n.ws ? 'W' : n.fv ? 'V' : HALF) : n.thru ? (n.near1 ? HALF : 'W') : n.k >= 0 ? ch.degs[n.k] : CL_DEG[(n.pc - ch.root + 12) % 12]), ...aimTo(i));
  }
  // Up the chord, down the scale: see clWant.
  function placeUpDown(i, midi) {
    const bar = run.bars[i >> 2], pc = midi % 12, ch = chordOn(i), k = ch.pcs.indexOf(pc), w = clWant(i), ok = w.ok(midi), name = ch.scale[pc], part = clPart(i);
    bar.notes[i & 3] = { pc, midi, k, state: ok ? 'ok' : 'no', why: ok ? '' : w.why(midi), pick: ['start', 'top', 'lead'].includes(part) };
    show(i, ok ? 'ok' : 'no', name, Math.floor(midi / 12) - 1 + (name[0] === 'C' && pc === 11 ? 1 : 0));
    if (ok && part !== 'lead' && part !== 'pass') slots[i].append(el('span', 'deg', k >= 0 ? ch.degs[k] : CL_DEG[(pc - ch.root + 12) % 12]));
  }
  // A pattern: the note written in the beat, in any octave.
  function placePat(i, midi) {
    if (dsTog() && !dsRest(i)) { if (!(i & 1) && dsNote) dsPlace(i); return; }
    if (dsRest(i)) { const nm = chordOn(i).scale[midi % 12]; run.bars[i >> 2].notes[i & 3] = { pc: midi % 12, midi, k: -1, state: 'over', rest: true }; show(i, 'over', nm, Math.floor(midi / 12) - 1 + (nm[0] === 'C' && midi % 12 === 11 ? 1 : 0)); return; } // Double Stops: a note on a rest (the pair ringing on, say) is grey and costs nothing
    const slot = i & 3, bar = run.bars[i >> 2], pc = midi % 12, ch = chordOn(i), w = patWant(i), low = w && w.gap && bar.notes[slot - 1], far = !!low && low.state === 'ok' && midi - low.midi !== w.gap, state = w && w.pc === pc && !far ? 'ok' : 'no', name = ch.scale[pc]; // (far: Double Stops, the right note but not that distance above the low one)
    bar.notes[slot] = { pc, midi, k: ch.pcs.indexOf(pc), state, want: w, far: far && w.pc === pc };
    show(i, state, name, Math.floor(midi / 12) - 1 + (name[0] === 'C' && pc === 11 ? 1 : 0));
    if (state === 'ok') slots[i].append(el('span', 'deg', w.l.replace('+', ''))); // (Double Stops: the + is only for the note still to play)
  }
  // Walking. Beats 1 and 3 are notes of the chord sounding there, beat 2 is free, and beat 4 waits ('wait') for the
  // note that follows it: see landWalk.
  function placeWalk(i, midi) {
    const slot = i & 3, bar = run.bars[i >> 2], pc = midi % 12, ch = chordOn(i), k = ch.pcs.indexOf(pc);
    const want = opt().cell ? cellWant(i) : null; // a master's cell: this beat is one of its notes
    const state = want ? (want.pcs.includes(pc) ? 'ok' : 'no') : opt().allCt ? (k >= 0 ? 'ok' : 'no') : slot === 1 ? 'free' : slot === 3 ? 'wait' : k >= 0 && !(slot === 0 && k === 0 && opt().noRoot) ? 'ok' : 'no', name = ch.scale[pc]; // (noRoot: an exercise in starting a bar off the root; allCt: level 2, every beat a chord tone)
    bar.notes[slot] = { pc, midi, k, state };
    show(i, state, name, Math.floor(midi / 12) - 1 + (name[0] === 'C' && pc === 11 ? 1 : 0));
    if (opt().allCt) { const b = i >> 2, before = slot ? bar.notes[slot - 1] : b ? run.bars[b - 1].notes[3] : null; if (before && before.midi === midi) slots[i].append(el('span', 'again', '=')); } // level 2: the note before, again (not wrong, but counted: see nw)
  }
  // Bar b's first note has come, or will not: settle the approach note before it. It is right when the landing is a
  // chord tone exactly a half step from it. A pitch 50 to 75 cents out that would have been right as the half step on
  // its other side is taken as that one, 'near'. With no right landing to go by (none played, a wrong one, or the end
  // of the run, which leads back to the first chord) it is right when it is a half step from any note of that chord.
  function landWalk(b) {
    const from = b > 0 ? run.bars[b - 1] : null, prev = from && from.notes[3];
    if (!prev || prev.state !== 'wait') return;
    const n = b < BARS ? run.bars[b].notes[0] : run.carry || null, ch = chordOn((b % BARS) * 4), i = (b - 1) * 4 + 3;
    let ok, up, kind = null;
    const leaving = chordOn(i);
    if (n && n.state !== 'no') {
      ok = Math.abs(n.midi - prev.midi) === 1;
      if (!ok && prev.exact !== undefined && Math.abs(prev.exact - prev.midi) >= 1 - NEAR) {
        const alt = prev.midi + (prev.exact > prev.midi ? 1 : -1);
        if (Math.abs(n.midi - alt) === 1) { ok = true; prev.midi = alt; prev.pc = alt % 12; prev.near = true; prev.cents = Math.round((prev.exact - alt) * 100); }
      }
      kind = apKind(prev.midi, n.midi, leaving, ch); ok = kind !== null;
      up = n.midi > prev.midi;
    } else { // nothing to land on: right when it would lead into some note of the chord (the fifth: into its root)
      up = ch.pcs.includes((prev.pc + 1) % 12);
      kind = up || ch.pcs.includes((prev.pc + 11) % 12) ? 'h' : (inScale(leaving, prev.pc) || inScale(ch, prev.pc)) && (ch.pcs.includes((prev.pc + 2) % 12) || ch.pcs.includes((prev.pc + 10) % 12)) ? 's' : isFifth(prev.pc, (prev.pc - ch.root + 12) % 12, leaving, ch) ? 'd' : null;
      ok = kind !== null;
    }
    if (ok && opt().ap && kind !== opt().ap) ok = false; // an exercise in one kind of approach
    prev.kind = kind;
    prev.state = ok ? 'ok' : 'no';
    // spelled by where it goes: a sharp when it leads up, a flat when it leads down
    const name = kind === 'h' && ROOTS[prev.pc].length > 1 ? (up ? SHARPS : ROOTS)[prev.pc] : chordOn(i).scale[prev.pc]; // (a scale step or a fifth: as the chord names it)
    show(i, prev.state, name, Math.floor(prev.midi / 12) - 1);
    if (kind) slots[i].append(el('span', 'apk', AP_MARK[kind])); // which kind it was
    if (prev.near) slots[i].classList.add('near');
  }
  // In tune: beats 2 and 4 are the one pitch (opt().pitch), beats 1 and 3 anything. How near it was is settled in
  // take, once the cents are known: see tunePitch.
  function placePitch(i, midi) {
    const slot = i & 3, bar = run.bars[i >> 2], pc = midi % 12, ch = chordOn(i), name = ch.scale[pc];
    const state = !(slot & 1) ? 'free' : midi === opt().pitch ? 'ok' : 'no';
    bar.notes[slot] = { pc, midi, k: ch.pcs.indexOf(pc), state };
    show(i, state, name, Math.floor(midi / 12) - 1 + (name[0] === 'C' && pc === 11 ? 1 : 0));
  }
  const IN_TUNE = 20; // cents either way
  function tunePitch(i, n) {
    n.intune = !n.near && (n.cents === undefined || Math.abs(n.cents) <= IN_TUNE);
    if (!n.intune) slots[i].classList.add('near');
    const sm = slots[i].querySelector('small');
    if (sm && n.cents !== undefined) sm.textContent = (n.cents > 0 ? '+' : n.cents < 0 ? '−' : '') + Math.abs(n.cents);
  }
  function judgePitch(b) {
    const bar = run.bars[b], hit = [bar.notes[1], bar.notes[3]], pts = hit.filter((n) => n && n.state !== 'no' && n.intune).length;
    const txt = hit.map((n, j) => 'beat ' + (j * 2 + 2) + ' ' + (!n ? 'had no note' : n.state === 'no' ? 'was not ' + noteName(opt().pitch) : n.cents === undefined ? 'was in tune' : 'was ' + offBy(n.cents))).join(', ');
    barEls[b].classList.add(pts === 2 ? 'good' : pts ? 'part' : 'bad');
    bar.points = pts; run.good += pts;
    score(run.good);
    note(b, pts < 2 ? 'Bar ' + (b + 1) + ': ' + txt + '.' : '', pts ? 'warn' : 'bad');
    run.judged = b + 1;
    if (run.judged === BARS) finish();
  }
  function place(i, midi) {
    if (run.ex.pitch) return placePitch(i, midi);
    if (run.ex.names) return placeName(i, midi);
    if (run.ex.fp) return placeFree(i, midi);
    if (run.ex.walk) return placeWalk(i, midi);
    if (run.ex.sweep) return placeSweep(i, midi);
    if (run.ex.pat) return placePat(i, midi);
    if (run.ex.updown) return placeUpDown(i, midi);
    if (run.ex.join) return placeJoin(i, midi);
    if (run.ex.line) return placeLine(i, midi);
    const bar = run.bars[i >> 2], pc = midi % 12, ch = chordOn(i), k = ch.pcs.indexOf(pc);
    const ex = run.ex, offStart = (i & 3) === 0 && ex.first !== null && k !== ex.first; // the bar has to start on the exercise's tone
    const count = (p) => bar.notes.filter((n) => n && n.pc === p).length;
    let state;
    if (ex.beats && !ex.beats.includes(i & 3)) state = 'free'; // beats 2 and 4 of Chord tones: any note
    else if (k < 0 || k >= ex.tones || offStart) state = 'no';
    else if (ex.grid) state = counts()[k][i & 3] >= cellOf(ex) ? 'over' : 'ok'; // 'over': its square is already full
    else if (!count(pc)) state = 'ok';
    // Triads: one note is played twice, in any octave. A third time, or a second pair, is wrong.
    else if (ex.tones === 3) state = count(pc) === 1 && !bar.notes.some((n) => n && count(n.pc) > 1) ? 'ok' : 'no';
    else state = bar.notes.some((n) => n && n.midi === midi) ? 'no' : 'rep';
    const name = ch.scale[pc];
    bar.notes[i & 3] = { pc, midi, k, state, offStart };
    show(i, state, name, Math.floor(midi / 12) - 1 + (name[0] === 'C' && pc === 11 ? 1 : 0)); // C♭2 is the note below C2
  }

  let late = false; // judge() is giving a Walking bar its verdict, a bar after it was played
  const orderOf = (bar) => bar.notes.map((n) => '1357'[n.k]).join('');
  const pitchesOf = (bar) => bar.notes.map((n) => n.midi).join(' ');
  // Is the order of chord tones in bar b one that is not allowed? Returns { kind, from } or null. A recent bar's
  // order played again with a note in another octave is { kind: 'octaves' }: allowed, but not ideal.
  function banned(b) {
    if (marks(run.ex)) return null; // the grid does the judging: any order is allowed
    const bar = run.bars[b], order = orderOf(bar), pitches = pitchesOf(bar);
    let soft = null;
    for (let j = b - 1; j >= Math.max(0, b - run.ex.noRepeat); j--) {
      if (run.bars[j].order !== order) continue;
      if (run.bars[j].pitches === pitches) return { kind: 'repeat', from: j };
      soft = soft || { kind: 'octaves', from: j };
    }
    return soft;
  }

  // The bar is over: was it four chord tones, in an order that is allowed? A full point for all four tones, half a
  // point when one of them was played twice (in two octaves) or the order is a recent one moved by an octave, nothing otherwise.
  function judge(b) {
    const bar = run.bars[b];
    let why = '', soft = '';
    if (!run.ex.fp) bar.notes.forEach((n, i) => { if (!n && !(opt().rest && (i === 1 || i === 2)) && !(opt().half && (i & 1)) && !(opt().aim && !aimOn(i)) && !(opt().one && i) && !dsRest(b * 4 + i)) show(b * 4 + i, 'no', '–'); });
    if (run.ex.pitch) return judgePitch(b);
    if ((run.ex.walk || run.ex.fp) && !late) { // Walking and Free play: this bar's last note is judged by the next bar's first, so the verdict is on the bar before
      late = true;
      if (b > 0) judge(b - 1);
      if (b === BARS - 1) judge(b);
      late = false;
      run.judged = b + 1;
      if (run.judged === BARS) { if (run.ex.fp) freeAgain(); else again(); }
      return;
    }
    if (run.ex.fp) return freeBar(run, b);
    if (run.ex.join && opt().free && !late) { // Targets played as Walking: the verdict is on the bar before, as in Walking
      late = true;
      if (b > 0) judge(b - 1);
      if (b === BARS - 1) judge(b);
      late = false;
      run.judged = b + 1;
      if (run.judged === BARS) finish();
      return;
    }
    if (run.ex.join && opt().free) landWalk(b + 1); // (if the landing never came)
    if (run.ex.walk) {
      landWalk(b + 1); // (if the landing never came)
      countBar(run, b);
      const bad = (n) => !n || n.state === 'no', there = cur.prog ? ' of ' : '', cw = opt().cell ? [0, 1, 2, 3].map((s) => cellWant(b * 4 + s)) : [];
      why = bar.notes.some((n) => !n) ? 'missed a beat'
        : cw.some((w, s) => w && bad(bar.notes[s])) ? (cw.filter(Boolean).length === 1 ? 'beat 1 has to land on the ' + cw[0].l : 'the cell here is ' + cw.map((w) => (w ? w.l : '·')).join(' '))
        : bad(bar.notes[0]) ? 'beat 1 has to be a chord tone' + (there && there + chordOn(b * 4).name) + (opt().noRoot ? ', and not the root' : '')
        : bad(bar.notes[2]) ? 'beat 3 has to be a chord tone' + (there && there + chordOn(b * 4 + 2).name)
        : bad(bar.notes[3]) ? (opt().ap ? 'beat 4 has to be ' + (opt().ap === 'd' ? 'the fifth above' : 'a ' + AP[opt().ap] + ' from') + ' the note you land on' + (bar.notes[3].kind ? ' (that was a ' + AP[bar.notes[3].kind] + ')' : '') : 'beat 4 has to lead into the note you land on: a half step or a scale step from it, or the fifth above it') : '';
    } else if (run.ex.join) {
      const bad = (n) => !n || n.state === 'no';
      const tgt = (x) => { const c = chordAt(x), d = c.degs[startOf(x)]; return callM[x] !== undefined ? 'called ' + callName(x) : cur.prog ? d + ' of ' + c.name : d; }; // the note bar x starts on
      why = opt().free ? (bad(bar.notes[0]) ? 'beat 1 has to be a chord tone' : bad(bar.notes[2]) ? 'beat 3 has to be a chord tone' : bad(bar.notes[3]) ? 'beat 4 has to lead into the note you land on: a half step or a scale step from it, or the fifth above it' : '')
        : run.ex.two ? (b & 1 ? (bad(bar.notes[3]) ? 'beat 4 has to lead into the next ' + tgt(b + 1) + ': a half step or a scale step from it, or the fifth above it' : '') : bar.notes.some(bad) ? 'has to be ' + [0, 1, 2, 3].map((n) => cur.degs[(startOf(b) + n) % 4]).join(' ') + ' going up' : '')
        : opt().rest && bar.high ? 'beat 1 has to be in your range, F1 to ' + noteName(sweepTop()) + ' (the top note, in Settings)'
        : bad(bar.notes[0]) ? 'has to start on the ' + tgt(b)
        : opt().rest && bar.same ? 'the same ' + noteName(bar.notes[0].midi) + ' as in bar ' + bar.same + ': play this note in another octave'
        : run.ex.climb && (bad(bar.notes[1]) || bad(bar.notes[2])) ? 'beats 2 and 3 have to climb to the next chord tones'
        : run.ex.enc && (bad(bar.notes[2]) || bad(bar.notes[3])) ? 'beats 3 and 4 have to enclose the next ' + tgt(b + 1) + ': one just above it, one a half step below'
        : run.ex.beat3 && bad(bar.notes[2]) ? 'beat 3 has to be a chord tone other than the ' + tgt(b)
        : bad(bar.notes[3]) ? (oneKind(run.ex) ? 'beat 4 has to be ' + (opt().ap === 'd' ? 'the fifth, kept in the scale, above' : 'a ' + AP[opt().ap] + ' from') + ' the next ' + tgt(b + 1) : 'beat 4 has to lead into the next ' + tgt(b + 1) + ': a half step or a scale step from it, or the fifth above it') : '';
    } else if (run.ex.names && cur.q) {
      if (run.rt && cur.names.n < 3) for (let s = 0; s < 3; s++) { const q = cur.q[b * 4 + s], n = bar.notes[s]; if (q && !cur.q[b * 4 + s + 1] && !bar.notes[s + 1] && (!n || n.state === 'no')) { const x = slots[b * 4 + s + 1]; x.textContent = ''; x.append(el('span', 'fix', chordAt(b).names[q.k])); } } // (in the rest after it, when there is one)
      why = askWhy(b);
    } else if (run.ex.names) {
      const n = bar.notes[0];
      if (run.rt && (!n || n.state === 'no')) { const s = slots[b * 4 + 1]; s.textContent = ''; s.append(el('span', 'fix', chordAt(b).names[calls[b]])); } // the right note, beside the wrong one
      why = !n || n.state === 'no' ? toneName(b) : bar.slips ? toneName(b) + ' (found, but not the first time)' : '';
    } else if (bar.notes.every((n) => n && n.state !== 'no')) {
      const ban = banned(b);
      bar.order = orderOf(bar); bar.pitches = pitchesOf(bar);
      if (ban && ban.kind === 'octaves') soft = 'same order as bar ' + (ban.from + 1) + ', in another octave';
      else if (ban) why = 'same order as bar ' + (ban.from + 1);
    } else if (run.ex.line) {
      const u = b & 3, bad = (n) => !n || n.state === 'no', next = lineAt(((b + 1) * 4) % 64).label; // the note the next round starts on
      why = bar.notes.some((n) => !n) ? 'missed a beat'
        : u === 3 ? (bad(bar.notes[0]) ? 'has to start on the same ' + lineAt(b * 4).label + ' the round began on' : bad(bar.notes[1]) ? 'beat 2 has to be a whole step above or below the next ' + next : 'beats 3 and 4 have to enclose the next ' + next + ': one just above it, one a half step below')
        : bar.notes.some((n) => n.turned) ? (u === 0 ? (bar.notes[0].turned ? 'has to start on the ' + lineAt(b * 4).label + ' you just enclosed' : 'the arpeggio goes up') : 'the scale comes down from the ' + lineAt((b - u + 1) * 4).label + ' above')
        : 'has to be ' + [0, 1, 2, 3].map((s) => lineAt(b * 4 + s).label).join(' ');
    }
    else if (run.ex.updown) { const s = bar.notes.findIndex((n) => n && n.state === 'no'); why = bar.notes.some((n) => !n) ? 'missed a beat' : s >= 0 ? 'beat ' + (s + 1) + ' ' + bar.notes[s].why : ''; }
    else if (run.ex.pat) { const s = bar.notes.findIndex((n) => n && n.state === 'no'); why = bar.notes.some((n, x) => !n && !dsRest(b * 4 + x)) ? (dsTog() ? 'a pair was not heard' : 'missed a beat') : s >= 0 && bar.notes[s].why ? 'on ' + chordOn(b * 4 + s).name + ' ' + bar.notes[s].why : s >= 0 ? 'beat ' + (s + 1) + ' had to be the ' + bar.notes[s].want.l + ' (' + chordOn(b * 4 + s).scale[bar.notes[s].want.pc] + ')' + (bar.notes[s].far ? ': the right note, but it has to be that distance above the low note, not in another octave' : '') : ''; }
    else if (written()) { const s = bar.notes.findIndex((n) => n && n.state === 'no'), W = written(); why = s < 0 ? (bar.notes.some((n, x) => !n && W[b * 4 + x] !== null) ? 'missed a beat' : '') : 'beat ' + (s + 1) + (bar.notes[s].rest ? ' is a rest: no note there' : ' was written ' + sweepName(b * 4 + s, bar.notes[s].want)); }
    else if (run.ex.sweep && opt().aim) { const s = bar.notes.findIndex((n) => n && n.state === 'no'); why = s >= 0 ? 'beat ' + (s + 1) + ' ' + bar.notes[s].why : bar.notes.some((n, x) => !n && aimOn(x)) ? 'missed a beat' : ''; }
    else if (run.ex.sweep && opt().any) { const s = bar.notes.findIndex((n) => n && n.state === 'no'); why = bar.notes.some((n) => !n) ? 'missed a beat' : s >= 0 ? 'beat ' + (s + 1) + ': ' + chordOn(b * 4 + s).scale[bar.notes[s].pc] + ' is not a chord tone of ' + chordOn(b * 4 + s).name : ''; }
    else if (run.ex.sweep && (opt().fill || opt().zig)) { const s = bar.notes.findIndex((n) => n && n.state === 'no'); why = bar.notes.some((n) => !n) ? 'missed a beat' : s >= 0 ? 'beat ' + (s + 1) + ' ' + bar.notes[s].why : ''; }
    else if (run.ex.sweep && opt().half && (bar.notes.some((n, x) => !n && !(x & 1)) || bar.notes.some((n) => n && n.rest))) { const r = bar.notes.findIndex((n) => n && n.rest); why = r >= 0 ? 'beat ' + (r + 1) + ' is a rest: no note there' : 'missed a beat'; }
    else if (run.ex.sweep) { const s = bar.notes.findIndex((n) => n && n.state === 'no'); why = bar.notes.some((n, x) => !n && !(opt().half && (x & 1))) ? 'missed a beat' : s >= 0 ? 'beat ' + (s + 1) + ' had to be ' + sweepName(b * 4 + s, bar.notes[s].want) + ', the next chord tone ' + (bar.notes[s].dir > 0 ? 'up' : 'down') : ''; }
    else why = bar.notes.some((n) => !n) ? 'missed a beat' : run.ex.beats ? 'beats ' + run.ex.beats.map((j) => j + 1).join(' and ') + ' have to be chord tones' : bar.notes.some((n) => n && (n.k < 0 || n.k >= run.ex.tones)) ? 'wrong note' : bar.notes[0].offStart ? 'has to start on the ' + ['root', '3rd', '5th'][run.ex.first] : run.ex.tones === 3 ? 'needs all three notes, one of them twice' : 'same note twice';
    // Stepped: a bar that needed a second try is not a clean bar.
    if (marks(run.ex)) { // the notes score, not the bar: the border only says whether the bar was four chord tones
      barEls[b].classList.add(why ? 'bad' : 'good');
      tally();
    } else {
      const points = bar.points = why || bar.flawed || bar.slips ? 0 : soft || bar.notes.some((n) => n && (n.state === 'rep' || n.near || n.same)) ? 0.5 : 1; // (n: a rest has no note)
      barEls[b].classList.add(points === 1 ? 'good' : !points ? 'bad' : bar.notes.some((n) => n && n.same) && !bar.notes.some((n) => n && n.near) ? 'rept' : 'part'); // (rept: Approach notes, the only thing half is the repeated note)
      run.good += points;
      if (run.ex.walk) { // for the session's summary: bars judged, what they earned, and what cost a bar its point
        run.sBars++; run.sGood += points;
        const w = !why ? (bar.slips || bar.flawed ? 'slip' : points < 1 ? 'half' : '') : why.startsWith('missed') ? 'miss' : why.startsWith('beat 1') ? 'b1' : why.startsWith('beat 3') ? 'b3' : 'b4';
        if (w) run.sWhy[w] = (run.sWhy[w] || 0) + 1;
      }
      score(run.good);
    }
    // A beat with no note: what was heard there, or next to it, and why it did not count.
    let lost = '';
    if (run.rt) bar.notes.forEach((n, s) => {
      if (n || (opt().half && (s & 1)) || (opt().aim && !aimOn(s)) || (opt().one && s) || dsRest(b * 4 + s)) return;
      const i = b * 4 + s, said = run.drops[i] || run.crowd[i - 1] || run.crowd[i + 1] || run.crowd[i];
      lost += ' Beat ' + (s + 1) + ': ' + (said || 'nothing was heard') + '.';
    });
    // A wrong note, or one taken as the wanted note from more than half a semitone away: how far off it was.
    bar.notes.forEach((n, s) => {
      if (!n || n.cents === undefined) return;
      if (n.state !== 'no' && !n.near) return;
      lost += ' Beat ' + (s + 1) + ': ' + noteName(n.midi) + (n.near ? (cur.names ? ' taken as right, ' : cur.focus ? ' did not count, ' : ' counted for half, ') : ', ') + offBy(n.cents) + '.';
    });
    if (opt().any) bar.notes.forEach((n, s) => { if (n && n.same) lost += ' Beat ' + (s + 1) + ': the ' + chordOn(b * 4 + s).degs[n.k] + ' again, ' + (n.pts === 0.5 ? 'half' : 'a quarter of') + ' a point.'; });
    { const n = opt().aim && bar.notes[2]; if (n && n.same && !n.near && !(run.slip && run.slip[b * 4 + 2])) lost += ' Beat 3: ' + sweepName(b * 4 + 2, n.midi) + ' is already the note beat 1 lands on, so it earns half a point.'; if (n && n.thru) lost += ' Beat 3: ' + sweepName(b * 4 + 2, n.midi) + ' is not in the chord: taken, as it is a ' + (n.near1 ? 'half' : 'whole') + ' step from ' + aimTone(b + 1) + ' (' + (n.near1 ? HALF : 'W') + ').'; const f = opt().aim && aimM() !== 'wi' && bar.notes[3]; if (f && f.ws) lost += ' Beat 4: ' + sweepName(b * 4 + 3, f.midi) + ' is a whole step above ' + aimTone(b + 1) + ' (W): taken, as a half step is.'; if (f && f.fv) lost += ' Beat 4: ' + sweepName(b * 4 + 3, f.midi) + ' is the fifth above ' + aimTone(b + 1) + ' (V): taken, as a half step is.'; }
    const head = why || soft;
    note(b, head ? 'Bar ' + (b + 1) + ': ' + head + (lost ? '.' + lost : '') : lost ? 'Bar ' + (b + 1) + ':' + lost : '', why ? 'bad' : 'warn');
    if (late) return;
    run.judged = b + 1;
    if (run.fixing && fixAfter(b)) return; // (gone back to put something right)
    if (run.judged === BARS) finish();
  }

  /* ---------------- Free play ---------------- */

  // Free play (27 Dec 2026, the player's design): the tune's chorus with the track, any notes, as many times round as
  // the player chooses (prefs.freeReps). Nothing is passed. Each note earns from 0 to 1:
  //   beats 1 and 3: a chord tone 1, the 6th or 9th 0.75, another scale note 0.5; on beat 3 a note outside the scale
  //     earns 1 when it passes by half steps from beat 2 to beat 4 (flagged on the slot and said as it happens);
  //   beat 2: a note between beats 1 and 3 or a chord tone 1, another scale note 0.5 (1 Jan 2027, to match the exercises);
  //   beat 4: a half step from the next beat 1 (the note really played) a whole step above it or the fifth above it 1,
  //     another scale note 0.5. With no landing to go by: a half step from any chord tone of the next chord 1;
  //   anything else 0, no note 0, and the same note as the beat before earns half.
  // The run's score is out of 100: 90 for the notes and 10 for range (the span holding the middle four fifths of the
  // notes: FREE_LO semitones or less earns none, FREE_HI or more all ten). A chord's score is its own four beats
  // (see freeRank). Kept in 'tracker-free', the last 30 runs on each tune; a run stopped inside
  // its first time round is shown but not kept. Sources for the table: see the (i) page (FREE_TABLE and Why).
  const FREE_SAME = 0.75, FREE_FEW = 4, FREE_DULL = 20, FREE_NEVER = 15; // (sameness: one shape in FREE_SAME of a chord's bars, from FREE_FEW bars, costs FREE_DULL; each number never played that the chord had beats enough for costs FREE_NEVER, see freeNeed)
  const FREE_REPS = [1, 2, 3, 4, 6, 8], FREE_LO = 12, FREE_HI = 24, FREE_MIN = 8, FREE_POOL = 5; // (FREE_MIN: the notes a run needs to be scored, and the beats a chord needs to be ranked; FREE_POOL: the runs a chord is judged over)
  const FREE_TABLE = [
    ['The rules', ['Free play is scored on how close each note comes to the rules for its beat: the main page\u2019s (i) has an example of each. A note that meets its beat\u2019s rule earns 1 point; what comes close earns part of one']],
    ['Beats 1 and 3', ['A chord tone (1 3 5 7): 1 point', 'The 6th or the 9th: 0.75', 'Another note of the scale: 0.5', 'Beat 3 only: a note outside the chord a whole step from the note you land on, with the half step between them on beat 4 (a run in): 1 point, marked W', 'Beat 3 only: a note outside the chord a half or whole step from the note you land on, with beat 4 on its other side (a tight enclosure): 1 point, marked ½ or W']],
    ['Beat 2', ['A note between beats 1 and 3, or any chord tone: 1 point', 'Another note of the scale: 0.5', 'With no beat 1 or beat 3 to go by, any note of the scale: 1 point']],
    ['Beat 4', ['A half step above or below the note you land on, a whole step above it, or the fifth above it: 1 point', 'Another note of the scale, a whole step below among them: 0.5']],
    ['Everything else', ['A note outside the scale that leads nowhere, or no note: 0', 'The same note as the beat before: half of what it would earn', 'Timing is not scored, and neither is tuning: how well in tune you were is shown beside the score']],
    ['Each chord', ['A chord\u2019s score is the points earned on its own four beats in that run, as a percentage: each report is one run and nothing before it', 'Less ' + FREE_NEVER + ' for each of its numbers (1 3 5 7) you never play, but only as many as it had beats for: one number is asked of a chord with 2 beats in the run, two from 4 beats, three from 8 and all four from 16. Less ' + FREE_DULL + ' when three quarters of its bars or more have the same shape (the same numbers in the same order)', 'Solid from 90, getting there from 75, work on this below that. A chord needs ' + FREE_MIN + ' beats to be ranked']],
    ['The whole song', ['Out of 100: 90 for the notes and 10 for range. Range is the span that holds most of your notes (the middle four fifths of them): an octave or less earns nothing, two octaves or more all 10', 'Range is not part of a chord\u2019s score']]];
  const freeData = load('tracker-free', {}); // { tune key: [{ d, t, stage, reps, score, notes, span, ch: { chord key: [points, notes] } }] }
  const freeList = (key) => freeData[key] || [];
  const freeReps = () => (FREE_REPS.includes(+prefs.freeReps) ? +prefs.freeReps : 2);
  const fpNum = (p) => String(Math.round(p * 100) / 100);
  function openFree(key) {
    const tc = tuneChords(key), tu = tuneOf(key);
    BARS = tc.prog.length;
    history.pushState({ chord: 1 }, '');
    cur = { prog: tc.prog, half: tc.half, tune: null, key: 'fp-' + key, name: tname(tu.t, tu.k), exId: 'free', opt: {}, fp: { key, mode: prefs.mode } };
    prefs.mode = 'rt';
    page('Free play \u00b7 ' + cur.name, true);
  }
  // How many times round, above the bars.
  function freeRow() {
    const box = $('ap-row'), lab = el('label', 'fp-reps', 'Times round'), sel = el('select', 'cq-ex');
    box.hidden = false; box.textContent = '';
    FREE_REPS.forEach((n) => { const o = el('option', '', n === 1 ? 'Once' : n + ' times'); o.value = n; sel.append(o); });
    sel.value = freeReps(); sel.disabled = !!run;
    sel.onchange = () => { prefs.freeReps = +sel.value; save('tracker-prefs', prefs); };
    lab.append(sel); box.append(lab);
    if (!run && freeKept(cur.fp.key).length) box.append(freeLastBtn(cur.fp.key, false));
    freeNav();
  }
  function placeFree(i, midi) {
    const ch = chordOn(i), pc = midi % 12, k = ch.pcs.indexOf(pc), name = ch.scale[pc];
    run.bars[i >> 2].notes[i & 3] = { pc, midi, k, state: 'free' };
    show(i, 'free', name, Math.floor(midi / 12) - 1 + (name[0] === 'C' && pc === 11 ? 1 : 0)); // (the note and its octave, nothing else: see freePaint)
  }
  // A visit: each time a chord comes round, from its first beat to its last (two bars of B♭7 are one visit), named
  // by the beat of the chorus it starts on. Its first beat is the landing.
  const freeVisit = (i) => { let j = i; while (j > 0 && chordOn(j - 1).key === chordOn(i).key) j--; return j; };
  // A bar's four beats are scored, once the next bar's first note has come or will not (see the table above). Each
  // slot turns green (full points), amber (some) or red (none), and the bar keeps what each beat earned and why.
  function freeBar(r, b) {
    const F = r.fp, bar = r.bars[b], N = bar.notes, lines = [];
    if (bar.fpd) return;
    bar.fpd = true;
    const before = b ? r.bars[b - 1].notes[3] : F.last, land = b < BARS - 1 ? r.bars[b + 1].notes[0] : r.carry || null, to = chordOn(((b + 1) % BARS) * 4);
    let sum = 0, of = 0;
    const ps = [-1, -1, -1, -1]; // what each beat earned (-1: not reached)
    N.forEach((n, s) => {
      const i = b * 4 + s, ch = chordOn(i), prev = s ? N[s - 1] : before, next = s < 3 ? N[s + 1] : land, home = ch; // (a chord is scored on its own four beats: beat 4 is how it is left)
      if (!n && r.cut) return; // (stopped here: a beat not reached is not a missed one)
      let p = 0, why = 'no note', tag = '', lost = 'none';
      if (n) {
        const iv = (n.pc - ch.root + 12) % 12, ct = n.k >= 0, sc = ct || inScale(ch, n.pc), nm = ch.scale[n.pc], on = ' of ' + ch.name;
        const step = (x) => !!x && Math.abs(x.midi - n.midi) === 1;
        const runIn = (a, m, t) => { const d = (a - t + 12) % 12; return (d === 2 && m === (t + 1) % 12) || (d === 10 && m === (t + 11) % 12); }; // a whole step from the landing, then the half step between
        // A tight enclosure (2 Jan 2027: Enclosing teaches it, and at least 6% of the masters' bars have one): a half or whole step from the landing, then beat 4 on its other side (a half step below, or a half or whole step above).
        const tight = (a, m, t) => { const d = (a - t + 12) % 12, e = (m - t + 12) % 12; return ((d === 1 || d === 2) && e === 11) || ((d === 10 || d === 11) && (e === 1 || e === 2)); };
        const leads = s === 2 && !!next && !!land && (runIn(n.pc, next.pc, land.pc) ? 'run' : tight(n.pc, next.pc, land.pc) ? 'both' : '');
        if (s === 0 || s === 2) {
          lost = s ? 'b3' : 'b1';
          if (ct) { p = 1; why = nm + ' is the ' + ch.degs[n.k] + on; }
          else if (sc && (iv === 2 || iv === 9) && !leads) { p = 0.75; why = nm + ' is the ' + (iv === 2 ? '9' : '6') + on + ', not a chord tone'; }
          else if (sc && !leads) { p = 0.5; why = nm + ' is in the scale' + on + ' but is not a chord tone'; }
          else if (leads === 'both') { const far = [1, 11].includes((n.pc - land.pc + 12) % 12); p = 1; tag = far ? HALF : 'W'; why = nm + ' is not in the chord, but with beat 4 it encloses the ' + to.scale[land.pc] + ' you landed on'; }
          else if (leads) { // (the run in, as in Approach notes: it took the place of the chromatic run from beat 2 to beat 4 on the evening of 1 Jan 2027)
            p = 1; tag = 'W';
            const txt = nm + ' ' + ch.scale[next.pc] + ' ' + to.scale[land.pc];
            why = nm + ' is not in the chord, but it runs in: a whole step from the ' + to.scale[land.pc] + ' you landed on, with the half step between them on beat 4';
            F.runs.push('bar ' + (b + 1) + (r.reps > 1 ? ' of round ' + r.round : '') + ' (' + txt + ')');
          } else { lost = 'out'; why = nm + ' is outside the scale' + on; }
        } else if (s === 1) {
          // (As in Walking and Approach notes since 1 Jan 2027, the player's ask: a note between beats 1 and 3, or any chord tone. With no beat 1 or beat 3 to go by, a scale note.)
          const known = !!prev && !!next, btw = known && aimFits(prev.midi, n.midi, next.midi);
          if (ct) { p = 1; why = nm + ' is the ' + ch.degs[n.k] + on; }
          else if (btw || (!known && sc)) { p = 1; why = nm + (known ? ' is between beats 1 and 3' : ' is in the scale' + on); }
          else if (sc) { p = 0.5; why = nm + ' is in the scale' + on + ' but is neither between beats 1 and 3 nor a chord tone'; }
          else { lost = 'out'; why = nm + ' is outside the scale' + on + ' and is not between beats 1 and 3'; }
        } else {
          lost = 'ap';
          // (Judged as Approach notes judges it, by the note's name in any octave, since the evening of 1 Jan 2027: it went by apKind before, which wanted a whole step or a fifth to be in the scale.)
          const d = land ? (n.pc - land.pc + 12) % 12 : -1, k = land ? (d === 1 || d === 11 ? 'h' : d === 2 ? 'w' : d === 7 ? 'v' : null) : to.pcs.includes((n.pc + 1) % 12) || to.pcs.includes((n.pc + 11) % 12) ? 'h' : null, tn = land ? to.scale[land.pc] : to.name;
          if (k === 'h') { p = 1; why = nm + ' is a half step from ' + (land ? 'the ' + tn + ' you landed on' : 'a chord tone of ' + tn); }
          else if (k === 'w') { p = 1; why = nm + ' is a whole step above the ' + tn + ' you landed on'; }
          else if (k === 'v') { p = 1; why = nm + ' is the fifth above the ' + tn + ' you landed on'; }
          else if (sc) { p = 0.5; why = nm + ' is in the scale' + on + ' but does not lead into ' + (land ? 'the ' + tn + ' you landed on' : tn) + (d === 10 ? ': a whole step leads in from above, not from below' : ''); }
          else { why = nm + ' is outside the scale' + on + ' and does not lead into ' + (land ? 'the ' + tn + ' you landed on' : tn); }
          if (k) tag = { h: HALF, w: 'W', v: 'V' }[k];
        }
        if (p && prev && prev.midi === n.midi) { p /= 2; why += ', but the same note as the beat before: half'; lost = 'rep'; tag = '='; }
        n.pts = p; if (!p) n.state = 'no'; // (a note that earned nothing stays off the Progress page: see keepNotes)
        (bar.fpm = bar.fpm || [])[s] = { cls: p >= 1 ? 'ok' : p ? 'some' : 'no', tag, deg: n.k >= 0 ? ch.degs[n.k] : CL_DEG[iv] }; // (every note has its number under it: a chord tone's, or the note's place above the root, 2, 4, ♭6)
        { const D = F.d[ch.key] = F.d[ch.key] || [0, 0, 0, 0, 0]; D[n.k >= 0 ? n.k : 4]++; } // how often each number of the chord was played (the fifth count: any other note)
        if (i === freeVisit(i)) { const Ld = F.l[ch.key] = F.l[ch.key] || [0, 0, 0, 0, 0]; Ld[n.k >= 0 ? n.k : 4]++; } // and which one the chord was landed on
        F.mids.push(n.midi);
        if (n.cents !== undefined) { r.cN++; if (Math.abs(n.cents) <= IN_TUNE) r.cIn++; }
      }
      if (!n) (bar.fpm = bar.fpm || [])[s] = { cls: 'no', none: true };
      { const Bt = F.b[ch.key] = F.b[ch.key] || [0, 0, 0, 0, 0, 0, 0, 0]; Bt[s * 2] += p; Bt[s * 2 + 1]++; } // points and times for each beat of the bar, by the chord it was on
      const c = F.ch[home.key] = F.ch[home.key] || { name: home.name, p: 0, n: 0, lost: {}, lo: 999, hi: 0 };
      c.p += p; c.n++; if (p < 1) c.lost[lost] = (c.lost[lost] || 0) + 1;
      if (n && s < 3) { c.lo = Math.min(c.lo, n.midi); c.hi = Math.max(c.hi, n.midi); }
      ps[s] = p;
      F.beat[s][0] += p; F.beat[s][1]++; F.pts += p; F.n++; F.rp += p; F.rn++; sum += p; of++;
      if (p < 1) lines.push('Beat ' + (s + 1) + ': ' + why + ' (' + fpNum(p) + ')'); // (only what lost points, since 1 Jan 2027, the player's ask: with the right beats too it was too much to read)
    });
    // The bar's shape on each of its chords: the numbers played, in order (1 5 1 5), when no beat was missed.
    (chordOn(b * 4 + 2).key !== chordOn(b * 4).key ? [[0, 2], [2, 4]] : [[0, 4]]).forEach(([x, z]) => {
      const ch = chordOn(b * 4 + x), ns = N.slice(x, z);
      if (!ns.every(Boolean)) return;
      const sh = ns.map((n) => (n.k >= 0 ? ch.degs[n.k] : CL_DEG[(n.pc - ch.root + 12) % 12])).join(' '), S = F.sh[ch.key] = F.sh[ch.key] || {};
      S[sh] = (S[sh] || 0) + 1;
    });
    if (!of) return;
    F.bars.push([b].concat(N.map((n) => (n ? Math.round(n.midi) : 0)), land ? Math.round(land.midi) : 0, ps, r.round || 1)); // the bar as played: its place, four notes, the note landed on, four scores and the time round it was (see freeBars)
    bar.fpc = sum >= of - 0.5 ? 'good' : sum >= of / 2 ? 'part' : 'bad';
    note(b, 'Bar ' + (b + 1) + ': ' + fpNum(sum) + ' of ' + of + '.' + (lines.length ? ' ' + lines.join('. ') + '.' : ''), sum >= of - 0.5 ? '' : 'warn');
  }
  // The run is over: the bars still on the page (the last time round) get their colours, the number of each chord
  // tone, the kind of each approach and the arrows of the chromatic runs. Nothing of this is shown while playing
  // (27 Dec 2026, the player's wish: just the notes and their octaves, graded afterwards).
  function freePaint(r) {
    r.bars.forEach((bar, b) => {
      (bar.fpm || []).forEach((m, s) => {
        const i = b * 4 + s;
        if (!m || !slots[i]) return;
        if (m.none) { show(i, 'no', '\u2013'); return; }
        slots[i].classList.remove('free'); slots[i].classList.add(m.cls);
        if (m.deg) slots[i].append(el('span', 'deg', m.deg));
        if (m.tag) slots[i].append(el('span', 'apk', m.tag));
      });
      if (bar.fpc && barEls[b]) barEls[b].classList.add(bar.fpc);
    });
  }
  // The running score: the share of the points on offer so far, with no pass mark.
  function freeScore(r) {
    const F = r.fp, v = F.n ? Math.round(F.pts / F.n * 100) : 0, st = $('score-text');
    $('score').hidden = false; $('score').classList.remove('pass');
    st.textContent = ''; st.append(el('b', '', String(v)), el('span', '', '100'));
    st.setAttribute('aria-label', v + ' out of 100');
    $('score-fill').style.width = v + '%';
    $('scorebar').querySelector('b').style.left = '100%';
    $('scorebar').hidden = false; $('tone-grid').hidden = $('bar-grid').hidden = $('grid-view').hidden = true;
  }
  // One time round is done: on to the next, or the results.
  function freeAgain() {
    const r = run, F = r.fp, was = F.rn ? Math.round(F.rp / F.rn * 100) : 0;
    F.rounds.push(was); F.rp = F.rn = 0; F.last = r.bars[BARS - 1].notes[3] || null;
    (F.pages = F.pages || []).push({ bars: r.bars, whys: whys.slice(), score: was }); // this time round as it was played, to look at when the run is over (see freePage)
    if (r.round >= r.reps) { r.done = true; endRun(); renderPrefs(); freeEnd(r, true); return; }
    keepNotes(r); // (before the bars are cleared for the next round)
    r.round++; r.judged = 0; r.pos = 0; r.drops = []; r.crowd = []; r.carry = null;
    r.bars = Array.from({ length: BARS }, () => ({ notes: [null, null, null, null], order: null }));
    r.start += BARS * 4 * r.spb;
    markNow(-1); buildBars();
    say('Round ' + r.round + ' of ' + r.reps + '.');
    renderPrefs();
  }
  // The run is over, by its last round or by Stop: what it scored, and which chords cost most.
  function freeEnd(r, show) {
    const F = r.fp, key = cur.fp.key;
    if (!r.done) { r.cut = true; for (let b = 0; b < BARS; b++) if (r.bars[b].notes.some(Boolean)) freeBar(r, b); if (F.rn) { F.rounds.push(Math.round(F.rp / F.rn * 100)); (F.pages = F.pages || []).push({ bars: r.bars, whys: whys.slice(), score: F.rounds[F.rounds.length - 1], cut: true }); } keepNotes(r); }
    const low = inputNote(r);
    if (F.mids.length < FREE_MIN) { say('Stopped. Under ' + FREE_MIN + ' notes: too few to score.' + low, low ? 'bad' : ''); return; }
    const m = F.mids.slice().sort((a, b) => a - b), lo = m[Math.floor((m.length - 1) * 0.1)], hi = m[Math.ceil((m.length - 1) * 0.9)], span = hi - lo;
    const rng = Math.round(Math.max(0, Math.min(1, (span - FREE_LO) / (FREE_HI - FREE_LO))) * 10), notes = Math.round(F.pts / F.n * 90), kept = r.done || r.round > 1;
    const res = { d: today(), t: Date.now(), stage: r.stage, reps: r.done ? r.reps : r.round - 1, score: notes + rng, notes, rng, span, lo, hi, n: F.n, ch: {}, lost: {} };
    Object.keys(F.ch).forEach((k) => { res.ch[k] = [Math.round(F.ch[k].p * 100) / 100, F.ch[k].n]; if (Object.keys(F.ch[k].lost).length) res.lost[k] = F.ch[k].lost; });
    res.bt = F.b; res.dg = F.d; res.ld = F.l; res.sh = F.sh; res.br = F.bars; // by chord: each beat's points and times, how often each number was played and landed on, the shapes of its bars
    const before = [], pool = [res]; // (pool: the runs each chord is judged over. Only this one, since 28 Dec 2026, the player's ask: ten bad takes before a good one were most of what the report showed)
    if (kept) {
      const l = freeData[key] = freeList(key); l.push(res); while (l.length > 30) l.shift(); l.slice(0, -FREE_POOL).forEach((x) => { delete x.br; }); // (the bars are only kept for the runs a chord is judged over)
      save('tracker-free', freeData);
      const d = log[today()] = log[today()] || {}, lk = pkey(cur.key), ll = d[lk] = d[lk] || []; if (!ll.includes(r.stage)) { ll.push(r.stage); save('tracker-log', log); }
    }
    cur.fp.last = { res, F, kept, before, pool, pages: F.pages || [], at: (F.pages || []).length - 1, tn: r.cN >= 5 ? Math.round(r.cIn / r.cN * 100) : null, low, all: r.reps };
    say((r.done ? '' : 'Stopped. ') + 'Score ' + res.score + ' of 100. Tap a bar to see what each beat earned.' + low, low ? 'bad' : '');
    freePaint(r); freeScore(r);
    { const st = $('score-text'); st.textContent = ''; st.append(el('b', '', String(res.score)), el('span', '', '100')); $('score-fill').style.width = res.score + '%'; } // (the run's score, range and all, in place of the running one)
    whyHere(); renderPrefs(); // (the page stays: the report is a button now, see freeNav)
  }
  // After a run the page stays where it was (28 Dec 2026, the player's design), graded, with a row under the bars: the
  // times round to page through, each as it was played, and a button for the full report.
  function freeNav() {
    const box = $('fp-nav'), L = cur && cur.fp && cur.fp.last;
    box.hidden = !L || !!run; box.textContent = '';
    if (box.hidden) return;
    const n = L.pages.length, P = L.pages[L.at], go = (d, label, name) => { const b = el('button', 'fp-pg', label); b.setAttribute('aria-label', name); b.disabled = L.at + d < 0 || L.at + d >= n; b.onclick = () => freePage(L.at + d); return b; };
    const rep = el('button', 'lv-warm fp-full', 'Full report'); rep.onclick = () => freeShow();
    if (n > 1) box.append(go(-1, '\u2039', 'The time round before'), el('span', 'fp-pn', 'Time ' + (L.at + 1) + ' of ' + n + (P.cut ? ', stopped' : '') + ' \u00b7 ' + P.score), go(1, '\u203a', 'The next time round'));
    box.append(rep);
  }
  function freePage(p) {
    const L = cur.fp.last, P = L.pages[p];
    if (!P || run) return;
    L.at = p; buildBars();
    P.bars.forEach((bar, b) => bar.notes.forEach((n, x) => { if (!n) return; const nm = chordOn(b * 4 + x).scale[n.pc]; show(b * 4 + x, 'free', nm, Math.floor(n.midi / 12) - 1 + (nm[0] === 'C' && n.pc === 11 ? 1 : 0)); }));
    freePaint({ bars: P.bars });
    P.whys.forEach((w, b) => { if (w) note(b, w.text, w.cls); });
    say('Time ' + (p + 1) + ' of ' + L.pages.length + ': ' + P.score + ' of 100 for its notes. Tap a bar to see what each beat earned.');
    freeNav();
  }
  // Each chord of the tune over some runs (27 Dec 2026, the player's aim: which chords earn the least, and why, so
  // as to build an exercise on them). Its score is the points earned on its own four beats, as a percentage, less
  // FREE_NEVER for each number never played that it had beats enough for (freeNeed) and less FREE_DULL when one shape fills FREE_SAME of its bars:
  // a chord always played 1 5 1 5 is not wrong, but it is the hand shape the player wants out of. why is what cost
  // most, in points: beats 1 and 3 (b13), beat 2 (b2), beat 4 (b4), a number never played (never), one shape (shape).
  // How many of its four numbers a chord is asked for, by the beats it had in the run (28 Dec 2026, the player's
  // ruling: a chord that came once, for two beats of a bar with two chords, cannot be marked down for not having all
  // four): one from 2 beats, two from a bar, three from two bars, all four from four bars.
  const freeNeed = (beats) => (beats >= 16 ? 4 : beats >= 8 ? 3 : beats >= 4 ? 2 : 1);
  function freeRank(pool, tc) {
    const sum = (l) => l.reduce((x, y) => x + y, 0), add = (to, l) => { (l || []).forEach((x, i) => { to[i] = (to[i] || 0) + x; }); }, len = tc.prog.length * 4;
    return chordsOf(tc).map((ch) => {
      const B = [0, 0, 0, 0, 0, 0, 0, 0], D = [0, 0, 0, 0, 0], Ld = [0, 0, 0, 0, 0], S = {};
      pool.forEach((x) => { add(B, (x.bt || {})[ch.key]); add(D, (x.dg || {})[ch.key]); add(Ld, (x.ld || {})[ch.key]); const sh = (x.sh || {})[ch.key] || {}; Object.keys(sh).forEach((k) => { S[k] = (S[k] || 0) + sh[k]; }); });
      const nB = B[1] + B[3] + B[5] + B[7], nD = sum(D), shapes = Object.keys(S).sort((x, y) => S[y] - S[x]), nS = sum(shapes.map((k) => S[k]));
      // Why a beat of the chord fell short, from the bars kept: how often it had no note, and how often it was the note before it again.
      const gone = [0, 0, 0, 0], rep = [0, 0, 0, 0];
      pool.forEach((x) => (x.br || []).forEach((q) => { for (let s = 0; s < 4; s++) if (chordOnT(tc, q[0] * 4 + s).key === ch.key && q[6 + s] >= 0 && q[6 + s] < 1) { if (!q[1 + s]) gone[s]++; else if (s && q[1 + s] === q[s]) rep[s]++; } }));
      if (!nB) return null;
      const base = (B[0] + B[2] + B[4] + B[6]) / nB * 100, need = freeNeed(nB), out = [0, 1, 2, 3].filter((k) => !D[k]), short = Math.max(0, need - (4 - out.length)), never = short ? out : [], same = nS >= FREE_FEW && S[shapes[0]] / nS >= FREE_SAME;
      const loss = (k) => (B[k * 2 + 1] - B[k * 2]) / nB * 100, dull = short * FREE_NEVER + (same ? FREE_DULL : 0);
      const costs = [['b13', loss(0) + loss(2)], ['b2', loss(1)], ['b4', loss(3)], ['never', short * FREE_NEVER], ['shape', same ? FREE_DULL : 0]].sort((x, y) => y[1] - x[1]);
      let nx = null; for (let i = 0; i < len && !nx; i++) if (chordOnT(tc, i).key === ch.key && chordOnT(tc, (i + 1) % len).key !== ch.key) nx = chordOnT(tc, (i + 1) % len); // the chord it leads to
      return { ch, nx, B, D, Ld, S, gone, rep, shapes, nD, nS, nL: sum(Ld), base, dull, never, short, need, nB, same, loss, score: Math.max(0, Math.round(base - dull)), why: costs[0][1] >= 1 ? costs[0][0] : null, cost: Math.round(costs[0][1]), sure: nB >= 2 }; // (ranked from half a bar: the report is one run, and a chord may come only once in it)
    }).filter(Boolean);
  }
  // Every recent time a chord was played (27 Dec 2026, the player's ask: to compare how it is got through each time):
  // the last FREE_SHOW bars with it from the runs judged, put in the order of the tune's bars, the newest first within
  // a bar. Each has what was played before and after it, faded at the outer edge, for the context (28 Dec 2026, the
  // player's ask): the bar before and the bar after, one to a line, or for a chord that has half a bar the half
  // before and the half after, two to a line.
  const FREE_SHOW = 12;
  // The time round each kept bar was played in: written with the bar since 28 Dec 2026, and for the runs before that
  // worked out from the order (the bars are kept as played, so a bar number that does not go up starts a new time).
  const brRounds = (br) => { let rd = 1, prev = -1; return br.map((q) => { if (q[10]) rd = q[10]; else if (q[0] <= prev) rd++; prev = q[0]; return rd; }); };
  // (go, when given: a tap on one of the bars calls it with the time round and the bar, see freeGoto)
  function freeBars(r, pool, tc, go) {
    const on = (b, s) => chordOnT(tc, b * 4 + s), degOf = (c, m) => { const k = c.pcs.indexOf(m % 12); return k >= 0 ? c.degs[k] : CL_DEG[(m % 12 - c.root + 12) % 12]; }, len = tc.prog.length;
    const all = [];
    let nR = 1;
    pool.slice().reverse().forEach((x) => { const br = x.br || [], rds = brRounds(br); nR = Math.max(nR, ...rds); for (let j = br.length - 1; j >= 0; j--) { const B = br[j], mine = [0, 1, 2, 3].filter((k) => on(B[0], k).key === r.ch.key); if (mine.length && mine.some((k) => B[1 + k]) && mine.every((k) => B[6 + k] >= 0)) all.push({ B, mine, at: all.length, pv: br[j - 1], nx: br[j + 1], rd: rds[j] }); } }); // (a bar the run stopped in is left out)
    const pick = all.slice(0, FREE_SHOW).sort((x, y) => x.B[0] - y.B[0] || x.mine[0] - y.mine[0] || x.at - y.at), box = el('div', 'fp-bars');
    if (!pick.length) return null;
    const halves = pick.every((x) => x.mine.length < 4);
    if (halves) box.classList.add('halves');
    // One stretch of a bar: the chord's name over its notes, each with its number, coloured by what it earned.
    const part = (B, ks, cls) => {
      const p = el('div', 'fp-part ' + cls), row = el('div', 'fp-bn');
      p.style.flex = String(ks.length);
      if (!B) { p.append(el('span', 'fp-bh', '\u00a0'), row); return p; }
      p.append(el('span', 'fp-bh', [...new Set(ks.map((k) => on(B[0], k).name))].join(' ')));
      ks.forEach((k) => {
        const m = B[1 + k], pt = B[6 + k], c = el('span', 'fp-n ' + (pt < 0 ? 'off' : pt >= 1 ? 'ok' : pt ? 'some' : 'no'));
        c.append(el('b', '', m ? noteName(m) : '\u2013'), el('i', '', m ? degOf(on(B[0], k), m) : ''));
        row.append(c);
      });
      row.style.gridTemplateColumns = 'repeat(' + ks.length + ', minmax(0, 1fr))';
      p.append(row);
      return p;
    };
    pick.forEach((x) => {
      const B = x.B, bar = el('div', 'fp-b'), line = el('div', 'fp-line'), first = x.mine[0], last = x.mine[x.mine.length - 1];
      const pv = x.pv && x.pv[0] === (B[0] + len - 1) % len ? x.pv : null, nx = x.nx && x.nx[0] === (B[0] + 1) % len ? x.nx : null; // (the bars played just before and after, when they are the tune's)
      bar.append(el('span', 'fp-bh', 'Bar ' + (B[0] + 1) + (x.mine.length < 4 ? ', beats ' + (first + 1) + '\u2013' + (last + 1) : '') + (nR > 1 ? ' \u00b7 time ' + x.rd : ''))); // (which time round, when the run had more than one: 28 Dec 2026, the player's ask)
      if (go) { bar.classList.add('tap'); bar.setAttribute('role', 'button'); bar.tabIndex = 0; bar.onclick = () => go(x.rd, B[0]); }
      const n = x.mine.length < 4 ? 2 : 4, before = first >= n ? [B, [first - n, first - 1]] : [pv, [4 - n, 3]], after = last + n <= 3 ? [B, [last + 1, last + n]] : [nx, [0, n - 1]], span = ([x0, x1]) => { const l = []; for (let k = x0; k <= x1; k++) l.push(k); return l; };
      line.append(part(before[0], span(before[1]), 'pre'), part(B, x.mine, 'me'), part(after[0], span(after[1]), 'post'));
      bar.append(line); box.append(bar);
    });
    return { box, n: pick.length };
  }
  // What cost a chord most, as a sentence, and the exercise for it: [text, exercise id, chords].
  function freeWhy(r) {
    const c = r.ch, both = r.nx ? [c, r.nx] : [c];
    // (a beat that came once in the run "was not", one that came more often "is often not"; a beat with no note, or with
    // the note before it again, is said as that and not as a wrong note; beat 4 says how much it earned, as a note that
    // leads in by the fifth, or is only in the scale, has not failed to lead)
    const k13 = r.loss(0) >= r.loss(2) ? 0 : 2, n = (k) => r.B[k * 2 + 1], pc = (k) => Math.round(r.B[k * 2] / n(k) * 100), to = r.nx ? r.nx.name : 'the next chord';
    const say = (k, other) => {
      const g = r.gone[k], rp = r.rep[k], rest = n(k) - r.B[k * 2] - g - rp * 0.5 > 0.01, many = n(k) > 1, parts = [];
      if (g && !rp && !rest) return 'Beat ' + (k + 1) + ' had no note' + (many ? ' ' + g + ' of the ' + n(k) + ' times' : '');
      if (rest || (!g && !rp)) parts.push((many ? 'is often ' : 'was ') + other);
      if (rp) parts.push((many ? 'often repeats' : 'repeated') + ' the note before it');
      if (g) parts.push((many ? 'sometimes has' : 'had') + ' no note');
      return 'Beat ' + (k + 1) + ' ' + parts.join(' or ');
    };
    return { b13: [say(k13, 'not a chord tone'), k13 ? 'ru' : 'lm', k13 ? both : [c]], b2: [say(1, 'neither between beats 1 and 3 nor a chord tone'), 'br', [c]], // (one exercise for each beat since 2 Jan 2027. Ways in deals the number on beat 1, so it is also the one for a number never played and for sameness)
      b4: ['Beat 4 earned ' + pc(3) + '% going into ' + to + ' (a half step from the note you land on, a whole step above it or the fifth above it earns it all)', 'wi', both],
      never: ['You never play the ' + r.never.map((k) => c.degs[k] + ' (' + c.names[k] + ')').join(' or the '), 'wi', [c]], shape: ['Nearly always the same shape: ' + r.shapes[0], 'wi', [c]] }[r.why];
  }
  // From the report to an exercise on those chords: the custom quiz, started for the player. The report and the Free
  // play page are closed first, each by a Back of its own (afterBack), so that Back from the quiz leads to the
  // Progress page and from there home, as from a quiz built by hand.
  // A tune's last report, at any time (28 Dec 2026, the player's ask): made again from the runs kept, so it is the
  // same as after the run, but for the note count. Opened from the tune's list (home) or from the Free play page.
  let fpShown = null; // (the report on the page: see freeDrill)
  // From a bar in the report to that bar in the tune (28 Dec 2026, the player's ask): the report closes, the Free play
  // page shows the time round the bar was played in, and the bar is selected, with what each of its beats earned.
  // The pages of the run just played are still there; for an older run (Last report) they are made again from its bars.
  function freeGoto(L, rd, b) {
    const res = L.res, key = L.key || (cur && cur.fp && cur.fp.key);
    const there = () => {
      if (!cur || !cur.fp || cur.fp.key !== key || run) return;
      let last = cur.fp.last;
      if (!last || last.res !== res || !last.pages.length) { const pages = freeRebuild(res); if (!pages.length) return; last = cur.fp.last = { res, kept: true, before: [], pool: [res], pages, at: 0, tn: null, low: '', all: res.reps }; }
      freePage(Math.min(rd, last.pages.length) - 1);
      if (barEls[b]) { barEls[b].click(); barEls[b].scrollIntoView({ block: 'center' }); }
    };
    afterBack = L.home ? () => { openFree(key); there(); } : there; // (from the tune's list the Free play page is not open yet)
    history.back();
  }
  // A kept run's times round as pages, from its bars: each bar is scored again by freeBar, so the colours and the
  // reasons are today's rules (a run from before a rule changed may differ a little from its score).
  function freeRebuild(res) {
    const br = res.br || [], rds = brRounds(br), n = Math.max(0, ...rds), pages = [];
    const mk = (m, i) => { if (!m) return null; const pc = m % 12; return { pc, midi: m, k: chordOn(i).pcs.indexOf(pc), state: 'free' }; };
    let last = null;
    for (let rd = 1; rd <= n; rd++) {
      const mine = br.filter((q, j) => rds[j] === rd && q[0] < BARS), bars = Array.from({ length: BARS }, () => ({ notes: [null, null, null, null], order: null }));
      mine.forEach((q) => { bars[q[0]].notes = [0, 1, 2, 3].map((s) => mk(q[1 + s], q[0] * 4 + s)); });
      const end = mine.find((q) => q[0] === BARS - 1), cut = mine.length < BARS;
      const F = { pts: 0, n: 0, rp: 0, rn: 0, rounds: [], ch: {}, beat: [[0, 0], [0, 0], [0, 0], [0, 0]], mids: [], runs: [], b: {}, d: {}, l: {}, sh: {}, bars: [], last };
      const r = { fp: F, bars, cut, reps: n, round: rd, carry: end && end[5] ? mk(end[5], 0) : null };
      buildBars(); // (freeBar writes each bar's reason on the page: a clean one for each time round)
      mine.forEach((q) => freeBar(r, q[0]));
      const P = { bars, whys: whys.slice(), score: F.rn ? Math.round(F.rp / F.rn * 100) : 0 };
      if (cut) P.cut = true;
      pages.push(P);
      last = bars[BARS - 1].notes[3] || null;
    }
    return pages;
  }
  const freeKept = (key) => freeList(key).filter((r) => typeof r.d === 'string');
  function freeLast(key, home) {
    const l = freeKept(key);
    if (!l.length) return;
    freeShow({ res: l[l.length - 1], pool: l.slice(-1), kept: true, key, name: tname(tuneOf(key).t, tuneOf(key).k), home });
  }
  const freeLastBtn = (key, home) => { const b = el('button', 'lv-warm fp-last', 'Last report'); b.onclick = () => freeLast(key, home); return b; };
  function freeDrill(id, keys) {
    const go = () => { prefs.cqEx = id; save('tracker-prefs', prefs); openProgress(); cqOn = true; cqKeys = keys.slice(); cqOrder = 'r'; cqLen = 'l'; renderProgress(); openCustom(); };
    if (fpShown && fpShown.home) { afterBack = go; history.back(); return; } // (from the tune's list there is only the report to close)
    afterBack = () => { afterBack = () => { prefs.cqEx = id; save('tracker-prefs', prefs); openProgress(); cqOn = true; cqKeys = keys.slice(); cqOrder = 'r'; cqLen = 'l'; renderProgress(); openCustom(); }; history.back(); };
    history.back();
  }
  const FREE_LOST = { b1: 'beat 1 not a chord tone', b3: 'beat 3 not a chord tone', out: 'a note outside its scale', ap: 'beat 4 did not lead into the next chord by a half step', none: 'no note', rep: 'the same note twice running' };
  // The results, on the report page: one picture and nothing else (the player's wish, to have one thing to look at).
  // A card for every chord, the lowest score first (freeRank). Tapping one says what is behind its score, what cost
  // most with a button that starts the exercise for it, and the times it was played (freeBars).
  function freeShow(old) {
    const L = old || (cur && cur.fp && cur.fp.last);
    if (!L) return;
    fpShown = L;
    const { res, F, kept } = L, list = $('report-list'), fkey = L.key || cur.fp.key, fname = L.name || cur.name;
    list.textContent = '';
    list.append(el('h3', 'day-head first', 'Free play \u00b7 ' + fname + ' \u00b7 ' + res.score), el('p', 'pick-note', F ? 'At ' + res.stage + ', ' + (res.reps >= L.all ? (L.all === 1 ? 'once round' : L.all + ' times round') : 'stopped in round ' + (res.reps + 1) + ' of ' + L.all) + ', ' + F.mids.length + ' notes.' + (kept ? '' : ' Stopped inside the first time round: shown, but not kept.') : 'Your last run, ' + agoLine(res.d) + ', at ' + res.stage + ', ' + (res.reps === 1 ? 'once round' : res.reps + ' times round') + '.'));
    const tc = tuneChords(fkey), np = L.pool.length, rows = freeRank(L.pool, tc), doIt = el('div', 'fp-do');
    const shown = el('div', 'fp-shown');
    const tone = (r) => (!r.sure ? 'few' : r.score >= 90 ? 'good' : r.score >= 75 ? 'warn' : 'bad'), say2 = el('div', 'fp-mapsay', 'Tap a chord to see what is behind its score.');
    const tell = (r, at, quiet) => {
      list.querySelectorAll('.asked').forEach((x) => x.classList.remove('asked')); at.classList.add('asked');
      const deg = (k) => (k < 4 ? r.ch.degs[k] : 'other');
      say2.textContent = ''; shown.textContent = ''; doIt.textContent = '';
      { const w = r.sure && r.why && freeWhy(r); if (w) { const go = el('button', 'lv-warm', 'Practise ' + exDef(w[1]).name + ' on ' + w[2].map((c) => c.name).join(' and ')); go.onclick = () => freeDrill(w[1], w[2].map((c) => c.key)); doIt.append(go); } } // what cost most, and the exercise for it
      { const bs = freeBars(r, L.pool, tc, np === 1 ? (rd, b) => freeGoto(L, rd, b) : null); if (bs) shown.append(el('p', 'fp-cap', (bs.n >= FREE_SHOW ? 'The last ' + bs.n + ' times' : bs.n > 1 ? 'The ' + bs.n + ' times' : 'The time') + ' you played ' + r.ch.name + ' in this run, in the tune\u2019s order, with what you played before and after. Green earned full points, amber part, red none.' + (np === 1 ? ' Tap one to see it in the tune.' : '')), bs.box); if (!quiet) setTimeout(() => { list.scrollTop = Math.max(list.scrollTop, Math.min(list.scrollHeight - list.clientHeight, list.scrollTop + say2.getBoundingClientRect().top - list.getBoundingClientRect().top - 8)); }, 0); } // (as much of the bars in sight as fits, the summary still above them)
      // The summary as a short list, a bold heading to each line (28 Dec 2026, the player's ask: it was one paragraph).
      const line = (head, body, cls) => { const d = el('div', 'fp-sl'), v = el('span', 'fp-sv' + (cls ? ' ' + cls : '')); if (typeof body === 'string') v.textContent = body; else body.forEach((x) => v.append(x)); d.append(el('b', '', head), v); say2.append(d); };
      const bit = (text, cls) => el('span', 'fp-bit' + (cls ? ' ' + cls : ''), text), col = (v) => (v >= 90 ? 'good' : v >= 75 ? 'warn' : 'bad');
      say2.append(el('div', 'fp-st fp-ms ' + tone(r), r.ch.name + ' \u00b7 ' + (r.sure ? r.score + ' \u00b7 ' : '') + { few: 'too few notes to rank yet', good: 'solid', warn: 'getting there', bad: 'work on this' }[tone(r)]));
      line('Score', 'Notes ' + Math.round(r.base) + '%' + (r.short ? ', less ' + r.short * FREE_NEVER + ' for ' + (r.short > 1 ? r.short + ' numbers' : 'a number') + ' never played (' + r.nB + ' beats ask for ' + r.need + ' of the four)' : '') + (r.same ? ', less ' + FREE_DULL + ' for one shape' : '') + (r.dull ? ' = ' + r.score : ''));
      line('Beats', [0, 1, 2, 3].map((k) => { const v = r.B[k * 2 + 1] ? Math.round(r.B[k * 2] / r.B[k * 2 + 1] * 100) : null; return bit((k + 1) + ': ' + (v === null ? '\u2013' : v + '%'), v === null ? 'dim' : col(v)); }));
      if (r.nD) line('Numbers', [0, 1, 2, 3].map((k) => bit(r.ch.degs[k] + ': ' + Math.round(r.D[k] / r.nD * 100) + '%', r.D[k] ? '' : 'warn')));
      if (r.nL) line('Lands on', [0, 1, 2, 3, 4].filter((k) => r.Ld[k]).sort((x, y) => r.Ld[y] - r.Ld[x]).map((k) => bit(deg(k) + ' \u00d7' + r.Ld[k])));
      if (r.nS) line('Shapes', r.shapes.slice(0, 3).map((k, j) => bit(k + ' \u00d7' + r.S[k], r.same && !j ? 'warn' : '')).concat(r.shapes.length > 3 ? [bit('+' + (r.shapes.length - 3) + ' more', 'dim')] : []));
      { const w = r.sure && r.why && freeWhy(r); if (w) line('Cost most', w[0] + '. It cost ' + r.cost + (r.cost === 1 ? ' point.' : ' points.'), 'bad'); }
    };
    // A card for every chord, the lowest score first, left to right and top to bottom (28 Dec 2026, the player's
    // design, in place of the three weakest): its name, its score and in two or three words what cost most. A
    // chord with too few notes to rank comes last.
    const order = rows.slice().sort((x, y) => (x.sure ? 0 : 1) - (y.sure ? 0 : 1) || x.score - y.score), chips = el('div', 'fp-chips');
    const brief = (r) => (!r.sure ? 'too few notes' : !r.why ? '' : { b13: r.loss(0) >= r.loss(2) ? 'beat 1' : 'beat 3', b2: 'beat 2', b4: 'beat 4', never: 'no ' + r.never.map((k) => r.ch.degs[k]).join(' '), shape: 'one shape' }[r.why]);
    order.forEach((r) => {
      const c = el('button', 'fp-chip'), top = el('span', 'fp-ch');
      top.append(el('b', '', r.ch.name), el('span', 'fp-ms ' + tone(r), r.sure ? String(r.score) : '\u2013'));
      { const cw = el('span', 'fp-cw'), t = brief(r); if (t && r.sure) cw.append(el('i', 'fp-dn', '\u25bc')); cw.append(t || '\u00a0'); c.append(top, cw); } // (the red triangle: this is where the points went)
      c.onclick = () => tell(r, c); chips.append(c);
    });
    list.append(el('h3', 'day-head', 'Each chord, lowest first \u00b7 this run only'), chips, say2, doIt, shown);
    if (order.length && order[0].sure) tell(order[0], chips.firstChild, true); // the lowest is open to begin with (the player's ask), without scrolling to it
    if ($('report').hidden) history.pushState({ report: 1 }, '');
    $('report').hidden = false; list.scrollTop = 0;
  }
  /* ---------------- Fix mistakes ---------------- */

  // Fix mistakes (27 Dec 2026, the player's design; prefs.fix): a miss is put right where it happened. The run stops (in
  // Real-Time at the end of the bar, in Stepped once the wrong note's grace is over), goes back a bar, counts in when
  // there is a beat, and the spot is played into again. Right this time: the run goes on without a break. Wrong again:
  // the note is shown, and the passage (those two bars) has to be played right FIX_N times in a row, the last time with
  // the note hidden. It is for learning the line: a run with it on passes nothing (see texRecord).
  // On run: fixing (the switch, as it was at Start), stops (how many times), and first: the first try at each beat, by
  // beat (null: silent), which is what the Progress page is told about the chord tones, so that the repeats cannot flatter it (see firstTry).
  // run.fix, while a passage is being put right: { from, to (its bars), at (the beat Carry on goes on from), drill (the
  // note is shown), n (times right in a row), spots (the beats missed), had (the notes played right on the
  // way to them, by beat, { midi, dir }: shown from the first time back), was (what was wrong the first time), say (the
  // line under the bars), snap (the bars as they were, for Carry on) }.
  const FIX_N = 3, FIX_MANY = 4;
  const canFix = () => !!(cur && cur.tex && (exercise().sweep || dsOn())), fixOn = () => canFix() && !!prefs.fix;
  const isRest = (i) => (written() ? written()[i] === null : !!((opt().half && (i & 1)) || (opt().aim && !aimOn(i & 3)) || dsRest(i)));
  const fixBars = (F) => (F.from === F.to ? 'bar ' + (F.to + 1) : 'bars ' + (F.from + 1) + ' and ' + (F.to + 1));
  const heardAs = (i, n) => 'Bar ' + ((i >> 2) + 1) + ', beat ' + (((dsTog() ? i & ~1 : i) & 3) + 1) + ': ' + (!n ? 'nothing heard' : n.rest ? 'a note on a rest' : n.why && dsOn() ? n.why : n.far ? (dsOn() ? 'the right note, but not that distance above the low one' : 'right note, wrong octave') : sweepName(i, n.midi) + ' heard') + '.'; // (Double Stops, both at once: what was missing of the pair)
  const whyBeat = (i, n) => 'beat ' + ((i & 3) + 1) + ' ' + (n.why || (n.want && n.want.l ? 'had to be the ' + n.want.l.replace('+', '') + ' (' + chordOn(i).scale[n.want.pc] + ')' : (written() ? 'was written ' : 'had to be ') + sweepName(i, n.want))); // (want.l: Double Stops)
  function firstTry(r) { // the run as it was the first time each beat was played
    if (!r.fixing) return r;
    const seen = Object.keys(r.first).map(Number);
    return { ...r, slip: null, judged: Math.max(r.judged, ...seen.filter((i) => (i & 3) === 3).map((i) => (i >> 2) + 1)), bars: r.bars.map((bar, b) => ({ notes: bar.notes.map((n, s) => (b * 4 + s in r.first ? r.first[b * 4 + s] : n)) })) };
  }
  function fixAfter(b) { // bar b is over: true when the run has gone back
    const r = run, F = r.fix, notes = r.bars[b].notes, bad = [0, 1, 2, 3].filter((s) => (isRest(b * 4 + s) ? notes[s] && notes[s].state === 'no' : !notes[s] || notes[s].state === 'no')).map((s) => b * 4 + s);
    notes.forEach((n, s) => { if (!(b * 4 + s in r.first)) r.first[b * 4 + s] = n; });
    // (Only the first beat missed is a spot: the ones after it may be wrong because of it. One that is not is caught on the way round.)
    if (bad.length) { fixBack(b, [bad[0]], notes[bad[0] & 3], (b + 1) * 4, whys[b] ? whys[b].text.replace(/^Bar \d+: ?/, '') : ''); return true; }
    if (!F) { if (r.said) { say(''); r.said = false; } return false; }
    if (b < F.to) return false;
    if (F.drill && ++F.n < FIX_N) { fixGo('Right ' + F.n + ' of ' + FIX_N + '.' + (F.n === FIX_N - 1 && !written() && F.spots.some((i) => !isRest(i)) ? ' This time the note is hidden.' : ''), 0.5); return true; }
    r.fix = null; r.said = true;
    fixMark(); barEls[F.to].classList.remove('good'); barEls[F.to].classList.add('part'); // (amber: it needed putting right)
    note(F.to, 'Bar ' + (F.to + 1) + ': put right. The first time, ' + F.was + (/\.$/.test(F.was) ? '' : '.'), 'warn');
    say(F.drill ? 'Right ' + FIX_N + ' of ' + FIX_N + '. Carry on.' : 'Right this time. Carry on.');
    renderPrefs();
    return false;
  }
  function fixFlag(i, n) { // Stepped: the wrong note n on beat i has had its grace
    const r = run, b = i >> 2;
    if (!(i in r.first)) r.first[i] = n;
    r.bars[b].notes[i & 3] = null; show(i);
    r.bars[b].notes.forEach((x, s) => { if (x && !(b * 4 + s in r.first)) r.first[b * 4 + s] = x; });
    fixBack(b, [i], n, i, whyBeat(i, n));
  }
  function fixBack(b, bad, n, at, was) { // the beats missed in bar b, the note played on the first of them, where Carry on goes on from, and what was wrong
    const r = run, what = heardAs(bad[0], n);
    let F = r.fix, text;
    if (!F) {
      const from = Math.max(0, b - 1);
      F = r.fix = { from, to: b, at, drill: false, n: 0, spots: [], was, say: '', snap: [] };
      for (let x = from; x <= b; x++) F.snap.push({ bar: r.bars[x], cls: barEls[x].className, why: whys[x], slots: [0, 1, 2, 3].map((s) => [slots[x * 4 + s].className.replace(/ (now|grace)\b/g, ''), slots[x * 4 + s].innerHTML]) });
      r.stops++;
      text = what + (r.stops >= FIX_MANY ? ' That is ' + r.stops + ' stops: ' + (r.rt ? 'a slower tempo may help.' : written() ? 'take your time.' : 'Written may help.') : ' Again from bar ' + (from + 1) + '.');
    } else {
      const first = !F.drill, shows = !written() && bad.concat(F.spots).some((i) => !isRest(i));
      F.drill = true; F.n = 0;
      text = first ? what + (shows ? ' The note is shown now.' : '') + ' Play ' + fixBars(F) + ' right ' + FIX_N + ' times in a row.' : what + ' Right 0 of ' + FIX_N + '.';
    }
    F.had = F.had || {};
    for (let i = F.from * 4; i < bad[0]; i++) { const x = r.bars[i >> 2].notes[i & 3]; if (x && x.state !== 'no' && !isRest(i)) F.had[i] = { midi: x.midi, dir: x.dir }; }
    bad.forEach((i) => { if (!F.spots.includes(i)) F.spots.push(i); });
    F.spots.forEach((i) => { delete F.had[i]; });
    fixGo(text, 1.2);
  }
  function fixWipe(from, to) { // empty these bars, to be played again
    const r = run, was = [];
    for (let b = from; b <= Math.min(to, BARS - 1); b++) {
      was[b] = r.bars[b]; r.good -= r.bars[b].points || 0;
      r.bars[b] = { notes: [null, null, null, null], order: null };
      barEls[b].classList.remove('good', 'part', 'bad', 'rept'); note(b, '');
      for (let i = b * 4; i < b * 4 + 4; i++) { r.drops[i] = r.crowd[i] = undefined; show(i); }
    }
    return was;
  }
  function fixGo(text, wait) { // back to the start of the passage
    const r = run, F = r.fix, was = fixWipe(F.from, F.to + 1);
    was.length = F.to + 1; keepNotes({ bars: was }); // (the right notes in it were played, so they count on the Progress page)
    F.say = text; say(text, F.drill && F.n ? '' : 'warn');
    fixTo(F.from * 4, wait);
    fixMark(); fixHints(); renderPrefs();
  }
  function fixTo(i, wait) { // go on from beat i
    const r = run;
    r.judged = i >> 2; r.last = null; r.lastExact = undefined; r.said = false;
    if (r.rt) playFrom(i >> 2, wait);
    else { r.pos = i; r.hold = getCtx().currentTime + (wait > 1 ? 0.8 : 0.3); markNow(i); } // (hold: a note already on its way, the right one a moment late, say, is not for this beat)
    score(r.good);
  }
  function fixMark() { const F = run && run.fix; barEls.forEach((x, b) => x.classList.toggle('fixing', !!F && b >= F.from && b <= F.to)); }
  function fixSkip() { // Carry on: leave the passage as it was the first time, and go on from there
    const r = run, F = r && r.fix;
    if (!F) return;
    if (r.grace) r.grace.drop();
    keepNotes({ bars: fixWipe(F.from, F.to) });
    F.snap.forEach((x, j) => {
      const b = F.from + j;
      r.bars[b] = x.bar; r.good += x.bar.points || 0; x.bar.kept = false; whys[b] = x.why;
      x.slots.forEach(([cls, html], s) => { slots[b * 4 + s].className = cls; slots[b * 4 + s].innerHTML = html; });
      barEls[b].className = x.cls;
    });
    r.fix = null; fixMark();
    if (F.at === BARS * 4) { r.judged = BARS; finish(); return; }
    say('');
    fixTo(F.at, 0.3);
    renderPrefs();
  }
  // The notes shown in the passage: the ones already played right on the way to the miss, always (the player's design), and the
  // beats missed, once they have been missed twice and until the last time round. It is one way through that fits, worked out
  // again after every note, as in some exercises what is right depends on the notes chosen before it: a note played right
  // before that no longer fits is not shown.
  function fixHints() {
    const r = run, F = r && r.fix;
    if (!F) return;
    const L = fixLine(), had = F.had || {}, tell = F.drill && F.n < FIX_N - 1;
    for (let i = F.from * 4; i < F.to * 4 + 4; i++) {
      if (r.bars[i >> 2].notes[i & 3]) continue;
      const spot = F.spots.includes(i) || (dsTog() && F.spots.includes(i ^ 1) && !had[i]); // (Double Stops, both at once: the pair is one thing to play, so both its notes are shown)
      const cls = spot ? (tell ? 'hint' : '') : had[i] && had[i].midi === L[i] && !written() && !(i === 0 && cur.start) ? 'had' : ''; // (the first note of the page is written there already, with its arrow)
      if (!cls || L[i] === undefined || L[i] === null) { if (/\b(had|hint)\b/.test(slots[i].className)) show(i); continue; }
      const ch = chordOn(i), pc = L[i] % 12, nm = ch.scale[pc];
      show(i, cls, nm, Math.floor(L[i] / 12) - 1 + (nm[0] === 'C' && pc === 11 ? 1 : 0));
      slots[i].append(el('span', 'deg', dsOn() ? dsWant(i).l.replace('+', '') : wrDeg(i, ch.pcs.indexOf(pc), pc, ch, L)), ...aimTo(i));
    }
  }
  function fixLine() { // { beat: pitch } for the beats of the passage still to be played
    const r = run, F = r.fix, out = {}, W = written(), top = sweepTop(), order = opt().aim || opt().fill ? [0, 2, 1, 3] : [0, 1, 2, 3]; // (beat 2 lies between beats 1 and 3, so it comes after them)
    if (W) { for (let i = F.from * 4; i < F.to * 4 + 4; i++) out[i] = W[i]; return out; }
    const all = Array.from({ length: top - LOW + 1 }, (_, n) => LOW + n), real = [], had = F.had || {}; // (had: a note played right before is taken again wherever it still fits)
    const nearest = (l, m) => l.reduce((a, x) => (Math.abs(x - m) < Math.abs(a - m) ? x : a), l[0]), some = (...ls) => ls.find((l) => l.length) || [];
    for (let b = F.from; b <= F.to; b++) { real[b] = r.bars[b].notes; r.bars[b].notes = real[b].slice(); } // (tried out on a copy of the bars, and put back below)
    try {
      for (let b = F.from; b <= F.to; b++) for (const s of order) {
        const i = b * 4 + s, N = r.bars[b].notes, ch = chordOn(i);
        if (N[s] || isRest(i)) continue;
        let prev = null; for (let j = i - 1; j >= 0 && !prev; j--) { const n = r.bars[j >> 2].notes[j & 3]; if (n && !n.rest) prev = n; }
        const ref = prev ? prev.midi : 43, H = had[i];
        let m, dir = 1;
        if (dsOn()) { // Double Stops: the low note where it was played before, or the lowest that leaves room for the high one; the high one that distance above it
          const w = dsWant(i);
          if (s & 1) { const lo = N[s - 1] ? N[s - 1].midi : null, l = all.filter((x) => x % 12 === w.pc); m = lo !== null && lo + w.gap <= HIGH ? lo + w.gap : l[l.length - 1]; }
          else { const gap = dsWant(i + 1).gap, l = all.filter((x) => x % 12 === w.pc); m = H && H.midi % 12 === w.pc ? H.midi : some(l.filter((x) => x + gap <= top), l)[0]; }
        }
        else if (H && (i === F.from * 4 || (s === 1 && opt().aim ? aimFits(N[0].midi, H.midi, N[2].midi) || ch.pcs.includes(H.midi % 12) : opt().aim ? aimWant(i).ok(H.midi) && !(s === 2 && N[1] && !aimFits(N[0].midi, N[1].midi, H.midi) && !chordOn(i - 1).pcs.includes(N[1].midi % 12)) : opt().any ? true : opt().fill ? fillWant(i).ok(H.midi) : opt().zig ? prev && zigFor(i, r.bars).oks.includes(H.midi) : prev && sweepNext(prev.midi, prev.dir, ch)[0] === H.midi))) { m = H.midi; dir = H.dir; } // (the first beat of the passage: nothing before it has changed)
        else if (s === 1 && (opt().aim || opt().fill)) {
          const a = N[0].midi, c = N[2].midi, btw = all.filter((x) => x > Math.min(a, c) && x < Math.max(a, c)), by = all.filter((x) => x !== a && x !== c && Math.abs(x - c) < 4), inn = (l) => l.filter((x) => ch.inside[x % 12]);
          m = nearest(some(inn(btw), btw, inn(by), by), (a + c) / 2);
        } else if (opt().aim) {
          const w = aimWant(i), l0 = all.filter(w.ok), l = s === 2 ? some(l0.filter((p) => chordOn(i).pcs.includes(p % 12)), l0) : s === 3 ? some(l0.filter((p) => w.next.some((q) => Math.abs(p - q) === 1)), l0) : l0;
          if (s === 2) { const x = l.filter((p) => !w.next.includes(p)), one = N[0].midi, two = N[1] || had[i - 1]; m = nearest(some(two ? x.filter((p) => aimFits(one, two.midi, p)) : x.filter((p) => Math.abs(p - one) > 2), x, l), ref); }
          else m = nearest(s === 3 ? some(l.filter((p) => p !== ref), l) : l, ref);
        } else if (opt().fill) {
          const w = fillWant(i);
          if (s === 3) { const l = all.filter(w.ok); m = nearest(some(l.filter((p) => p !== ref), l), ref); } else [m, dir] = w.next[0];
        } else if (opt().zig) { const z = zigFor(i, r.bars); m = z.want; dir = z.dir; }
        else if (opt().any) { // Any chord tones: a chord tone this chord has not had yet in the bar, the nearest to the note before
          const used = []; for (let j = i - 1; j >= b * 4 && chordOn(j).key === ch.key; j--) if (N[j & 3]) used.push(N[j & 3].midi % 12);
          const l = all.filter((x) => ch.pcs.includes(x % 12)); m = nearest(some(l.filter((x) => !used.includes(x % 12)), l), ref);
        }
        else if (prev) [m, dir] = sweepNext(prev.midi, prev.dir, ch); else ({ midi: m, dir } = sweepPath()[i]);
        out[i] = m; N[s] = { midi: m, pc: m % 12, dir, state: 'ok' };
      }
    } finally { for (let b = F.from; b <= F.to; b++) r.bars[b].notes = real[b]; }
    return out;
  }

  // Real time: an attack the listener heard and threw away, or a note that arrived for a beat that already had
  // one. Kept by beat, so that a tap on a bar with a missing beat can say what happened there.
  const noteName = (midi) => { const m = Math.round(midi); return ROOTS[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1); };
  function beatOf(t) { return Math.round((t - latency - run.start) / run.spb); }
  function dropped(d) {
    if (!run || !run.rt || run.start === undefined) return;
    const i = beatOf(d.t), x = (v) => (Math.round(v * 100) / 100);
    if (i < 0 || i >= BARS * 4 || run.drops[i]) return;
    const what = d.midi === null ? 'something' : noteName(d.midi);
    run.drops[i] = d.why === 'soft' ? what + ' was heard but not counted: no louder than the note before it (new ' + x(d.rise) + ', sure ' + x(d.conf) + ', level ×' + x(d.ratio) + ')'
      : d.why === 'ring' ? what + ' was heard but taken for the note before it still ringing (level ×' + x(d.ratio) + ')'
      : what + ' was heard but its pitch was not clear (sure ' + x(d.conf) + ')';
  }
  // How loud the input was. The listener throws away anything quieter than a fixed level (FLOOR in listen.js), so with the
  // gain too low notes go missing with nothing to say why. What is measured is the loudest moment of each half second
  // of a run that had sound in it (over 0.004), and the middle one of those is the run's level. Under IN_LOW the run
  // ends with a warning. Measured on a bass through a USB input: 0.012 with the gain too low (a third of the notes
  // lost), 0.096 with it turned up (none lost). A peak at 0.99 or over is the input clipping; three or more of those
  // also get a warning.
  const IN_LOW = 0.03;
  function inputLevel(r) {
    const v = Object.values(r.lvl || {}).filter((p) => p > 0.004).sort((a, b) => a - b);
    return v.length >= 8 ? { mid: v[v.length >> 1], clip: v.filter((p) => p >= 0.99).length } : null;
  }
  function inputNote(r) {
    const L = inputLevel(r);
    if (!L) return '';
    if (L.clip >= 3) return ' Your input clipped ' + L.clip + ' times (too loud): turn the gain down a little.';
    return L.mid < IN_LOW ? ' Your input was low, so notes may have been missed: turn up the gain on your bass or USB input until the level bar on the USB button goes past halfway when you play.' : '';
  }
  // Out of tune, but nearly there. A pitch is first taken as the semitone nearest to it. When that is wrong for its
  // beat and the semitone on its other side is right, and the pitch is within NEAR of a semitone of that one (75 cents),
  // the right one is taken instead and marked 'near': the slot is orange and whatever the note scores is halved.
  // "Right" is whatever the exercise's own placing says, so the note a beat wants is the only one that pulls.
  const NEAR = 0.75, half = (...ns) => (ns.some((n) => n && n.near) ? 0.5 : 1);
  const offBy = (c) => (Math.abs(c) < 5 ? 'in tune' : Math.abs(c) + ' cents ' + (c > 0 ? 'sharp' : 'flat'));
  // only: the nearest semitone is the note before, so it is not a candidate (see 'moved' in heard): the other one or nothing.
  function take(i, note, only) {
    if (dsTog()) { const m = Math.max(LOW, Math.min(HIGH, Math.round(note.midi))); place(i, m); return run.bars[i >> 2].notes[i & 3] ? m : null; } // Double Stops, both at once: no neighbouring semitone to try
    const m = Math.round(note.midi), off = note.midi - m, slot = i & 3, bar = run.bars[i >> 2];
    let midi = m;
    if (only) {
      midi = m + (off > 0 ? 1 : -1);
      if (midi < LOW || midi > HIGH) return null;
      place(i, midi);
      if (bar.notes[slot].state === 'no') { bar.notes[slot] = null; show(i); return null; }
      bar.notes[slot].near = true; slots[i].classList.add('near');
    } else place(i, m);
    if (!only && bar.notes[slot] && bar.notes[slot].state === 'no' && Math.abs(off) >= 1 - NEAR) {
      const alt = m + (off > 0 ? 1 : -1);
      if (alt >= LOW && alt <= HIGH) {
        bar.notes[slot] = null; place(i, alt);
        if (bar.notes[slot].state !== 'no') { midi = alt; bar.notes[slot].near = true; slots[i].classList.add('near'); }
        else { bar.notes[slot] = null; place(i, m); }
      }
    }
    // How far the pitch was from the note it was taken as, in cents, for the bar's text. (A pitch that comes exactly
    // on a semitone was not measured that finely: nothing is kept.)
    const n = bar.notes[slot];
    if (n && !Number.isInteger(note.midi)) { n.cents = Math.round((note.midi - midi) * 100); n.exact = note.midi; }
    if (n && note.kb) n.kb = 1; // tapped on the note keyboard, not played: left out of the Progress page (see keepNotes)
    if (n && run.ex.pitch && (slot & 1) && n.state !== 'no') tunePitch(i, n);
    if (n && (run.ex.walk || opt().free) && !(i & 3) && n.state !== 'no') landWalk(i >> 2); // a landing: the approach note before it can be judged now
    return midi;
  }
  // Stepped's grace. A wrong note is not held against its beat at once: it may be the note before still ringing, or a
  // slip put right straight away. The slot shows it greyed, and for GRACE seconds from the first wrong note the right
  // one wipes it out with nothing counted. When that time is up with no right note, the beat is flagged as before:
  // red, a slip for the bar (bar.slips, bar.missed on beat 1) and for the run (run.slip). Every wrong note in that
  // time is the one mistake; a wrong note after it starts a grace of its own.
  const GRACE = 0.75;
  function graceStart(t, n) { // (n: the wrong note)
    const r = run, pos = r.pos, bar = r.bars[pos >> 2], g = { pos, until: t + GRACE };
    g.drop = () => { clearTimeout(g.timer); if (r.grace === g) r.grace = null; if (run === r && slots[pos]) slots[pos].classList.remove('grace'); };
    g.flag = () => {
      if (r.grace !== g) return;
      g.drop();
      if (r.fixing) { if (run === r) fixFlag(pos, n); return; } // (Fix mistakes: back a bar)
      bar.slips = (bar.slips || 0) + 1; if (!(pos & 3)) bar.missed = true; (r.slip = r.slip || {})[pos] = 1; // (slip: this beat was not right the first time; it stays red until a right note comes)
      if (run === r && marks(r.ex)) tally();
    };
    g.timer = setTimeout(() => { if (run === r && r.pos === pos) g.flag(); else g.drop(); }, GRACE * 1000);
    r.grace = g; slots[pos].classList.add('grace');
  }
  function heard(note) {
    if (!run) return;
    if (run.away || (!note.kb && note.t < (run.from || 0))) return; // (Stepped, with the app in the background: see leave)
    if (run.paused) return; // (see pause)
    if (note.t < (run.hold || 0)) return; // (Fix mistakes has just gone back: see fixTo)
    const tog = dsTog(); // Double Stops, both at once: only an attack's second read is judged (the screen keys and ?sim have no second read)
    if (note.final && !tog) return;
    if (tog && !note.final && !note.kb && !SIM) return;
    if (tog && run.pairAt !== undefined && Math.abs(note.t - run.pairAt) < 0.12 && !note.kb) { if (run.rt) dsNote = note; else return; } // (the two strings read as two attacks: in Stepped the pair is already taken)
    dsNote = tog ? note : null;
    run.act = Date.now();
    let midi = Math.round(note.midi);
    if (tog) midi = Math.max(LOW, Math.min(HIGH, midi)); // (two notes together can read as some other note: has() is what counts)
    if (midi < LOW || midi > HIGH) return;
    if (run.dead && midi === run.dead.midi && note.t - run.dead.at < 0.25) return;
    // The same note again. The note just played, still ringing, can come back as a new one, so a repeat is only
    // taken when it is a pluck of its own: the listener reports a note again only when its level more than doubles
    // or its high overtones come back (see listen.js), and here it has to start well after the last one did. In
    // Real-Time that is over a quarter of a second and over 0.6 of a beat, so it belongs to a beat of its own: any
    // beat may repeat the one before (repeated notes are part of walking: about 7% of the notes that arrive on a new
    // chord, and Chambers's doubled root). In Stepped, with no beats to go by, only the first note of a bar may repeat
    // the last of the bar before (and in the approach exercises beat 4 may repeat beat 3: 5 7 1, then that 1 again
    // to land on the 7). After a bar is cleared, the first note also has to wait until the ring from the last one
    // has had time to be heard and thrown away.
    // (Approach notes, in Stepped: beats 2 and 3 never repeat the note before them, as beat 2 lies between.)
    // (Top to bottom, walking, in Stepped: a repeat is taken when it is the note the beat wants: beat 2 may already be beat 3's note.)
    // moved: the pitch rounds to the note before, but sits well off where that note was and within reach of the next
    // semitone: a new note played out of tune (the landing after a half-step approach, say), not the old one ringing.
    const moved = midi === run.last && run.lastExact !== undefined && Math.abs(note.midi - midi) >= 1 - NEAR && Math.abs(note.midi - run.lastExact) >= 0.3;
    const sameAgain = (slot) => !tog && !moved && midi === run.last && !((run.rt || (written() ? written()[run.pos] === midi : opt().fill ? slot !== 1 && fillWant(run.pos).ok(midi) : opt().aim ? aimOn(1) && aimM() !== 'br' ? !(slot === 1 || slot === 2) && aimWant(run.pos).ok(midi) : slot !== 1 && aimWant(run.pos).ok(midi) : slot === 0) || (slot === 3 && (run.ex.join || (run.ex.updown && ['lead', 'pass'].includes(clPart(run.pos)))))) && note.t > (run.sameOkAfter || 0) && note.t - run.lastAt > (run.rt ? Math.max(0.25, 0.6 * run.spb) : 0.25));
    if (!run.rt) {
      const b = run.pos >> 2, bar = run.bars[b], slot = run.pos & 3;
      if (sameAgain(slot)) return;
      if (tog && !bar.notes[slot]) { bar.notes[slot] = bar.notes[slot + 1] = null; }
      const got = take(run.pos, note, moved && !tog);
      if (got === null || (tog && !bar.notes[slot])) return;
      if (tog) { const hi = bar.notes[slot + 1]; if (hi.state === 'no' && bar.notes[slot].state === 'ok') bar.notes[slot].state = 'no'; if (bar.notes[slot].state === 'no') { bar.notes[slot + 1] = null; show(run.pos + 1); } else run.pairAt = note.t; } // (Stepped: the pair is right or it is played again)
      midi = run.last = got; run.lastExact = note.midi; run.lastAt = note.t; run.sameOkAfter = 0;
      let g = run.grace;
      if (g && g.pos !== run.pos) { g.drop(); g = null; } // (the beat it was for is no longer the one waiting)
      if (bar.notes[slot].state === 'no') { // a wrong note: shown, but only held against the beat once its grace is over (see graceStart)
        if (written()) say(bar.notes[slot].far ? 'Right note, wrong octave.' : '', 'bad');
        else if (aimM() === 'lm') say('Beat 1 ' + bar.notes[slot].why + '.', 'bad');
        else if (opt().aim) say(bar.notes[slot].far ? (aimM() === 'br' ? 'Right note, wrong octave.' : 'Right note, wrong octave: go to the one the note before it leads to.') : '', 'bad');
        if (cur.q) say(bar.notes[slot].oct ? 'Right note, wrong octave.' : '', 'bad');
        if (tog) say(bar.notes[slot].why ? bar.notes[slot].why[0].toUpperCase() + bar.notes[slot].why.slice(1) + '.' : '', 'bad');
        if (run.ex.updown && bar.notes[slot].pick) say('Beat ' + (slot + 1) + ' ' + bar.notes[slot].why + '.', 'bad'); // (a note of the player's own choosing: say what was wrong with it. The others are for finding.)
        const bad = bar.notes[slot];
        bar.notes[slot] = null;
        if (g && note.t <= g.until) { slots[run.pos].classList.add('grace'); return; }
        if (g) { g.flag(); if (run.fixing) return; }
        graceStart(note.t, bad);
        return;
      }
      if (g) { if (note.t <= g.until) g.drop(); else { g.flag(); if (run.fixing) return; } } // the right note came in time: the wrong one before it is forgotten
      if (run.ex.updown || cur.q || opt().aim || written()) say(run.fix ? run.fix.say : '');
      if (opt().aim && !written() && slot === 2 && bar.notes[1] && bar.notes[1].state === 'no') say('Beat 2 ' + bar.notes[1].why + '.', 'bad');
      run.pos++;
      if (opt().rest && (run.pos & 3) === 1) run.pos += 2; // (rests on beats 2 and 3)
      if (opt().one) run.pos = (b + 1) * 4; // (one note a bar)
      if (opt().aim) while (!aimOn(run.pos & 3)) run.pos++; // (approach notes: over its rests)
      if (opt().half && (run.pos & 1)) run.pos++; // (two a bar: rests on beats 2 and 4)
      while (run.pos < BARS * 4 && dsSkip(run.pos)) run.pos++; // (Double Stops: over the beats left to ring)
      if (slot === 3 || opt().one || (opt().aim && slot === aimLast()) || (opt().half && slot === 2) || (dsOn() && (run.pos >> 2) > b)) {
        const ban = opt().half || opt().one || opt().aim || dsOn() ? null : banned(b); // (two a bar: no order to repeat)
        if (ban && ban.kind !== 'octaves') { // not an order that counts: clear the bar and play it again
          bar.flawed = true; bar.notes = [null, null, null, null];
          for (let i = b * 4; i < b * 4 + 4; i++) show(i);
          run.pos = b * 4; run.sameOkAfter = note.t + 1.2;
          const ago = b - ban.from;
          say('Same order as ' + (ago === 1 ? 'the last bar' : ago + ' bars ago') + '. Play another order.', 'bad');
          if (ban.kind === 'repeat') flash(barEls[ban.from]);
        } else judge(b);
      }
      if (run && marks(run.ex)) tally();
      if (run) markNow(run.pos);
      fixHints();
      return;
    }
    // Real time: the note belongs to the beat nearest to when it was played. How late notes arrive (the sound
    // getting out, then back in through USB) is learned from the notes themselves and remembered.
    const at = note.t - latency, x = (at - run.start) / run.spb;
    const gap = cur.q ? askGap() : 4; let i = note.kb ? gap * Math.round(x / gap) : tog ? 2 * Math.round(x / 2) : Math.round(x); // (a tap, only in the chord quiz: the nearest note asked for)
    if (goesRound(run) && i >= BARS * 4 && i < BARS * 8 && run.round < roundsOf(run)) { // Walking goes round: this note belongs to the next time, so close this one first
      if (i === BARS * 4) run.carry = { midi, pc: midi % 12, state: chordOn(0).pcs.includes(midi % 12) ? 'ok' : 'no' }; // the landing the last bar's approach note was waiting for
      const round = run.round;
      while (run.round === round) judge(run.judged);
      i -= BARS * 4;
    }
    if (i >= 0 && i < BARS * 4 && !run.crowd[i]) { // not taken: remember why, for the bar's own note
      if (run.bars[i >> 2].notes[i & 3]) run.crowd[i] = noteName(midi) + ' was heard too, but nearest to beat ' + ((i & 3) + 1) + ', which already had a note';
      else if (sameAgain(i & 3)) run.crowd[i] = noteName(midi) + ' was heard on beat ' + ((i & 3) + 1) + ' but is the same note as the one before it';
    }
    const again = tog && i >= 0 && i < BARS * 4 && !dsRest(i) && !!run.bars[i >> 2].notes[i & 3] && !(run.bars[i >> 2].notes[i & 3].state === 'ok' && run.bars[i >> 2].notes[(i & 3) + 1].state === 'ok'); // a pair not yet whole: this attack may be its other string
    if (i < 0 || i >= BARS * 4 || i < run.judged * 4 || (run.bars[i >> 2].notes[i & 3] && !again) || sameAgain(i & 3)) return;
    const got = take(i, note, moved && !tog);
    if (got === null || !run.bars[i >> 2].notes[i & 3]) return;
    if (tog) run.pairAt = note.t;
    midi = run.last = got; run.lastExact = note.midi; run.lastAt = note.t;
    if (!note.kb) latency = Math.max(0, Math.min(0.4, latency + 0.15 * (at - (run.start + i * run.spb))));
    if (marks(run.ex)) tally();
    fixHints();
  }

  // Stepped: take back the last note heard (a ringing string read as a note, say). A red note that is waiting goes
  // first; after that the last note taken, even when it closed a bar.
  function backspace() {
    if (!run || run.rt) return;
    run.dead = { midi: run.last, at: run.lastAt }; // the note being taken back: don't take that same attack again
    run.last = null;
    const bar = run.bars[run.pos >> 2];
    if (run.grace) { run.grace.drop(); show(run.pos); fixHints(); return; } // (taken back in time: it never happened)
    if (slots[run.pos].classList.contains('no')) { show(run.pos); bar.slips--; return; }
    if (run.pos === 0 || (run.fix && run.pos <= run.fix.from * 4)) return;
    run.pos--;
    if (opt().rest && (run.pos & 3) === 2) run.pos -= 2; // (back over the rests to beat 1)
    if (opt().one) run.pos &= ~3;
    if (opt().aim) while (!aimOn(run.pos & 3)) run.pos--;
    if (opt().half && (run.pos & 1)) run.pos--; // (back over a rest)
    while (run.pos > 0 && dsSkip(run.pos)) run.pos--;
    const b = run.pos >> 2, prev = run.bars[b];
    if ((run.pos & 3) === 3 || opt().one || (opt().aim && (run.pos & 3) === aimLast()) || (opt().half && (run.pos & 3) === 2) || (dsOn() && !halfAt(run.pos >> 2) && (run.pos & 3) === (dsTog() ? 0 : 1)) || (dsTog() && (run.pos & 3) === 2)) { // the bar had been closed: open it again
      if (!marks(run.ex)) run.good -= prev.points;
      run.judged = b; prev.order = prev.pitches = null;
      barEls[b].classList.remove('good', 'part', 'bad', 'rept'); note(b, '');
    }
    prev.notes[run.pos & 3] = null; if (!run.fix) delete run.first[run.pos];
    if (dsTog()) { prev.notes[(run.pos & 3) + 1] = null; show(run.pos + 1); run.pairAt = undefined; }
    show(run.pos); say(run.fix ? run.fix.say : ''); fixHints();
    if ((opt().aim || opt().fill) && (run.pos & 3) === 2) aimMid(b); // (beat 2 waits for a beat 3 again)
    if (marks(run.ex)) tally(); else score(run.good);
    markNow(run.pos);
  }

  async function start() {
    if (run || !cur) return;
    $('go').disabled = true;
    try {
      const stepped = prefs.mode !== 'rt' || !!cur.names; // Stepped, and the chord quiz, can be played on the keys, with nothing plugged in
      if (!usb.now() && !SIM && !stepped) await connect();
      if (!usb.now() && !SIM && !stepped) { say('Plug in your USB input, then tap Start.', 'bad'); return; }
      kbdLast = null;
      const c = getCtx();
      await c.resume();
      const rt = prefs.mode === 'rt', tempo = +prefs.tempo;
      let loop = null;
      let keys = null; // Music: the drum loop, and a piano playing the chords
      if (rt && prefs.backing === 'drums') {
        try { loop = await drumLoop(tempo); } catch (e) { /* falls back to the metronome */ }
        if (loop) keys = await Promise.race([pianoLoad().catch(() => null), new Promise((r) => setTimeout(() => r(null), 5000))]); // (a slow first download: drums alone this time)
      }
      // Landmarks: every Start and Restart has a new first note (2 Jan 2027, the player's ask), also after a run that was stopped. A line written in is played as it stands, and once more with the notes hidden.
      if (aimM() === 'lm' && !cur.next && !written() && cur.aim[0].id === lmUsed) { cur.aim = dealAim(); cur.aimRep = false; cur.aimMiss = null; }
      buildBars();
      if (aimM() === 'lm') { lmUsed = written() ? null : cur.aim[0].id; lmLast = cur.aim[0].first; }
      if (cur.deal) cur.deal.used = true;
      $('status').hidden = false;
      run = { rt, ever: !!(cur.quiz && cur.quiz.part && cur.quiz.part.ever), fixing: fixOn(), first: {}, stops: 0, act: Date.now(), ex: exercise(), stage: rt ? prefs.tempo : 's', pos: 0, good: 0, judged: 0, round: 1, stats: {}, ev: [], total: 0, sBars: 0, sGood: 0, sWhy: {}, cN: 0, cSum: 0, cIn: 0, cLean: 0, drops: [], crowd: [], lvl: {}, bars: Array.from({ length: BARS }, () => ({ notes: [null, null, null, null], order: null })) };
      if (run.ex.fp) { run.reps = freeReps(); run.fp = { pts: 0, n: 0, rp: 0, rn: 0, rounds: [], ch: {}, beat: [[0, 0], [0, 0], [0, 0], [0, 0]], mids: [], runs: [], b: {}, d: {}, l: {}, sh: {}, bars: [], last: null }; }
      if (marks(run.ex)) tally(); else score(0);
      if (rt) {
        if (latency === null) latency = (c.outputLatency || 0.04) + 0.02;
        run.spb = 60 / tempo; run.loop = loop; run.keys = keys;
        playFrom(0, 0.3);
        requestAnimationFrame(tick);
      } else markNow(0);
      say(rt && prefs.backing === 'drums' && !loop ? 'The music could not load, so this is the metronome.' : rt && prefs.backing === 'drums' && !run.comp ? 'The piano is still loading: drums alone this time.' : '', 'bad');
      stayOn();
    } finally { $('go').disabled = false; renderPrefs(); }
  }

  // Real time: four clicks, then the metronome or the music from a bar on (the first one, or the bar Fix mistakes goes
  // back to), starting wait seconds from now. run.start is where the first beat of the page would have been.
  function playFrom(from, wait) {
    const r = run, c = getCtx(), F = r.fix, t0 = c.currentTime + wait, first = t0 + 4 * r.spb;
    const bars = goesRound(r) ? roundsOf(r) * BARS : F && F.drill && F.n < FIX_N - 1 ? F.to + 1 : BARS; // (Walking is four times round; a passage that will be played again whatever happens stops at its end)
    if (r.bus) r.bus.disconnect();
    r.bus = c.createGain(); r.bus.connect(c.destination);
    r.base = from * 4; r.start = first - r.base * r.spb; r.comp = r.metro = null;
    for (let i = 0; i < 4; i++) click(r.bus, t0 + i * r.spb, i === 0);
    if (r.loop) drums(r.bus, r.loop, +r.stage, first, r.ever ? null : r.start + bars * 4 * r.spb, from * 4);
    if (r.loop && r.keys) r.comp = { from: r.start, bar: from, bars, keys: r.keys }; // the piano's chords are laid down as it goes: see tick
    else if (goesRound(r) || r.fixing || from) r.metro = { from: r.start, n: r.base, end: bars * 4 }; // so are these clicks
    else for (let i = 0; i < BARS * 4; i++) click(r.bus, first + i * r.spb, i % 4 === 0);
  }

  // Real time only: move the cursor with the beat and close each bar once its last note has had time to arrive.
  function tick() {
    if (!run || !run.rt || run.paused) return;
    const c = getCtx(), beat = Math.floor((c.currentTime - (c.outputLatency || 0) - run.start) / run.spb);
    const base = run.base || 0, F = run.fix;
    if (beat < base) { const n = beat - base + 5; if (!F) say(String(Math.max(1, n)), 'big'); else if (n > 0) { say(String(n), 'big'); const sm = el('small'); pipText(sm, F.say); $('status').append(sm); } } // (Fix mistakes: why it stopped is read first, and stays beside the count)
    else if ($('status').className === 'big') say(F ? F.say : '');
    markNow(run.fixing && beat < base ? base : goesRound(run) && beat >= 0 && run.round < roundsOf(run) ? beat % (BARS * 4) : beat < BARS * 4 ? beat : -1);
    if (run.metro) while (run.metro.n < run.metro.end && run.metro.from + run.metro.n * run.spb < c.currentTime + 1.5) { click(run.bus, run.metro.from + run.metro.n * run.spb, run.metro.n % 4 === 0); run.metro.n++; }
    if (run.comp) while (run.comp.bar < run.comp.bars && run.comp.from + run.comp.bar * 4 * run.spb < c.currentTime + 1.2) { compBar(run.comp.bar); run.comp.bar++; }
    while (run && run.judged < BARS && c.currentTime - latency > run.start + (run.judged + 1) * 4 * run.spb + 0.4) judge(run.judged);
    if (run) requestAnimationFrame(tick);
  }

  // Pause (31 Dec 2026, the player's ask: to change the tempo in the middle of an exercise without losing what was
  // played). Real-Time only, and not where a run goes round (Walking on a tune, Free play: those are kept at one tempo).
  // The sound stops, the bar under way is emptied (its right notes still count on the Progress page) and the bars before
  // it stay as they were judged. While it is paused the tempo buttons work. Resume gives four clicks at the tempo chosen
  // and goes on from the start of that bar. A run whose tempo changed is counted at its slowest tempo (see finish).
  // In Fix mistakes it goes back to the start of the passage being put right.
  function pause() {
    const r = run;
    if (!r || !r.rt || r.paused || oneTempo(r)) return;
    const c = getCtx(), beat = Math.floor((c.currentTime - latency - r.start) / r.spb), at = beat < (r.base || 0) ? (r.base || 0) >> 2 : beat >> 2;
    while (run === r && r.judged < Math.min(at, BARS)) judge(r.judged); // (a bar that had ended is judged first; the last one ends the run)
    if (run !== r) return;
    const F = r.fix, bar = F ? F.from : Math.min(at, BARS - 1), was = fixWipe(bar, F ? F.to + 1 : bar);
    if (F) was.length = F.to + 1;
    keepNotes({ bars: was });
    if (r.bus) r.bus.disconnect();
    r.comp = r.metro = null; r.paused = { bar };
    markNow(bar * 4); score(r.good);
    say('Paused at bar ' + (bar + 1) + '. Change the tempo if you like, then tap Resume: four clicks, and on from this bar.');
    renderPrefs();
  }
  async function resume() {
    const r = run, P = r && r.paused;
    if (!P || P.busy) return;
    P.busy = true;
    const st = prefs.tempo;
    if (st !== r.stage) {
      let loop = null;
      if (r.loop) { try { loop = await drumLoop(+st); } catch (e) { /* falls back to the metronome */ } }
      if (run !== r || r.paused !== P) return; // (stopped meanwhile)
      r.slow = String(Math.min(+(r.slow || r.stage), +st)); r.mixed = true;
      r.loop = loop; r.stage = st; r.spb = 60 / +st;
    }
    r.paused = null; r.judged = P.bar; r.last = null; r.lastExact = undefined; r.said = false;
    playFrom(P.bar, 0.3);
    fixMark(); fixHints(); renderPrefs();
    requestAnimationFrame(tick);
  }

  const stayOn = () => { if (navigator.wakeLock) navigator.wakeLock.request('screen').then((w) => { if (run) run.wake = w; else w.release(); }).catch(() => {}); }; // (the browser lets go of it whenever the app is hidden)

  // Leaving the app during a run (25 Dec 2026). Real-Time stops: the beat cannot wait. Stepped waits: nothing heard
  // meanwhile counts, and it goes on from the same beat. An exercise of the list is also written down, because Android
  // may close an app in the background: opened again within PAUSE_H hours, it comes back as it was (see comeBack).
  const PAUSED = 'tracker-paused', PAUSE_H = 12;
  function leave() {
    if (!run) return;
    if (run.rt) { stop(); return; }
    if (run.grace) run.grace.flag(); // (a wrong note still in its grace: the time is up)
    run.away = true;
    if (!cur.tex || cur.quiz) return;
    const { wake, bus, grace, ex, ...r } = run, plain = (s) => s.className.replace(/ (now|grace)\b/g, '');
    save(PAUSED, { at: Date.now(), v: BUILD, tex: cur.tex, cur: { start: cur.start, aim: cur.aim, aimRep: cur.aimRep, aimMiss: cur.aimMiss, w: cur.w, wOn: cur.wOn, wSeen: cur.wSeen }, run: r, slots: slots.map((s) => [plain(s), s.innerHTML]), bars: barEls.map((b) => b.className), whys });
  }
  function back() {
    if (!run || !run.away) return;
    const r = run;
    getCtx().resume().catch(() => {});
    stayOn();
    if ((!usb.now() && $('input-label').textContent !== 'Connect USB') || usb.ended()) { usb.close(); connect(); } // (another app took the input, or the cable was pulled)
    setTimeout(() => { r.from = getCtx().currentTime; r.away = false; }, 300); // (sound from while it was away can still be on its way in)
  }
  function comeBack() { // on opening: a Stepped run the phone closed
    const p = load(PAUSED, null);
    localStorage.removeItem(PAUSED);
    if (!p || Date.now() - p.at > PAUSE_H * 3600000) return;
    try {
      tuneOf(p.tex.key).t.name; // (a tune no longer in the list: throws)
      history.pushState({ tune: 1 }, ''); homeTune = p.tex.key;
      history.pushState({ chord: 1 }, ''); openTex(p.tex.key, p.tex.id, 's');
      if (slots.length !== p.slots.length) return; // (the tune's chart has changed: the exercise opens, from the start)
      if (opt().aim && p.v !== BUILD) return; // (written down by another version, when beat 2 may still have been a rest: from the start too)
      Object.assign(cur, p.cur); buildBars();
      run = Object.assign(p.run, { ex: exercise(), away: false, from: 0, hold: 0, act: Date.now(), lastAt: -10, sameOkAfter: 0, dead: null });
      slots.forEach((s, i) => { s.className = p.slots[i][0]; s.innerHTML = p.slots[i][1]; });
      barEls.forEach((b, i) => { b.className = p.bars[i]; });
      whys = p.whys;
      score(run.good); markNow(run.pos); renderPrefs(); stayOn();
      toast('Back where you left off.' + (getCtx().state === 'running' ? '' : ' Tap the screen once so it can hear you.'));
    } catch (e) { run = null; if (cur) closeChord(); homeTune = null; renderHome(); }
  }
  function endRun() {
    const r = run;
    run = null;
    if (!r) return null;
    localStorage.removeItem(PAUSED);
    if (r.bus) r.bus.disconnect();
    if (r.wake) r.wake.release().catch(() => {});
    markNow(-1); fixMark();
    if (r.rt) save('tracker-latency', latency);
    keepNotes(r);
    return r;
  }
  // The Progress page's notes: every note of a run that was taken as right, under the chord it was played on, with
  // its tuning when that was measured. Any exercise, Real-Time or Stepped, passed or not, since the page is about
  // what is played, not what is passed. Left out: wrong notes (a wrong one may be the listener's misreading), notes
  // on a rest, and notes tapped on the keyboard. Kept by week, so the page can show the last four and all of them.
  function keepNotes(r) {
    if (!r || !cur || !r.bars) return;
    let wk = null;
    r.bars.forEach((bar, b) => {
      if (bar.kept) return;
      bar.kept = true;
      bar.notes.forEach((n, s) => {
        if (!n || n.state === 'no' || n.kb || n.rest || n.kept || !(n.midi >= LOW && n.midi <= HIGH)) return;
        wk = wk || (notesData[weekOf(Date.now())] = notesData[weekOf(Date.now())] || {});
        const key = chordOn(b * 4 + s).key, c = wk[key] = wk[key] || {}, a = c[n.midi] = c[n.midi] || [0, 0, 0, 0, 0];
        a[0]++; n.kept = 1; // (Fix mistakes can bring a bar back: a note is counted once)
        if (n.cents !== undefined) { a[1]++; if (Math.abs(n.cents) <= IN_TUNE) a[2]++; a[3] += n.cents; a[4] += Math.abs(n.cents); }
      });
    });
    if (wk) save('tracker-notes', notesData);
  }

  // Walking: one time round is done. It is scored and recorded like any finished run, then the bars are cleared and
  // it goes round again, until Stop.
  const ROUNDS = 4; // Walking is four times round: long enough to say something, and the same length every session
  const goesRound = (r) => !!(r.ex.walk || r.ex.fp || r.ever), roundsOf = (r) => (r.ever ? Infinity : r.ex.fp ? r.reps : ROUNDS), oneTempo = (r) => !!(r.ex.walk || r.ex.fp); // (oneTempo: no Pause, as the run is kept at its tempo) // (Free play: as many times as the player chose)
  function again() {
    const r = run, m = record(r);
    if (m[2]) { endRun(); say('Stopped. ' + m[0], 'bad'); renderPrefs(); return; }
    if (r.round >= ROUNDS) { r.done = true; endRun(); const low = inputNote(r); say('All ' + ROUNDS + ' rounds done. Last round: ' + m[0] + low, low ? 'bad' : m[1]); renderPrefs(); sessionEnd(r, true); return; }
    keepNotes(r); // (before the bars are cleared for the next round)
    r.round++; r.good = 0; r.judged = 0; r.pos = 0; r.drops = []; r.crowd = []; r.carry = null;
    r.bars = Array.from({ length: BARS }, () => ({ notes: [null, null, null, null], order: null }));
    if (r.rt) r.start += BARS * 4 * r.spb;
    markNow(-1);
    buildBars();
    score(0);
    const low = inputNote(r); say('Round ' + r.round + ' of ' + ROUNDS + '. Last round: ' + m[0] + low, low ? 'bad' : m[1]);
    renderPrefs();
    if (!r.rt) markNow(0);
  }
  // Walking: a bar is settled. Its notes go into the session (r.ev: see EV), into the count of each chord's notes by
  // pitch (r.stats[chord name] = { n: { midi: count } }) and into the intonation totals.
  // last: the run has stopped and this bar was never judged, so a beat with no note is not a missed one.
  function countBar(r, b, last) {
    const bar = r.bars[b];
    if (bar.counted) return;
    bar.counted = true;
    const any = bar.notes.some(Boolean);
    bar.notes.forEach((n, s) => {
      const pos = ((r.round - 1) * BARS + b) * 4 + s;
      if (!n) { if (any && !last) r.ev.push(pos, 0, null, 4); return; }
      r.ev.push(pos, n.midi, n.cents === undefined ? null : n.cents, n.state === 'no' ? 0 : n.state === 'wait' ? 3 : n.near ? 2 : 1);
      const ch = chordOn(b * 4 + s);
      if (n.cents !== undefined) { r.cN++; r.cSum += Math.abs(n.cents); r.cLean += n.cents; if (Math.abs(n.cents) <= 20) r.cIn++; } // intonation: every note whose pitch was measured
      if (!ch.pcs.includes(n.pc)) return;
      const st = r.stats[ch.name] = r.stats[ch.name] || { n: {} };
      st.n[n.midi] = (st.n[n.midi] || 0) + 1; r.total++;
    });
  }
  // A Walking run on a tune has ended, by its fourth round or by Stop. Eight bars or more make a session: it is
  // kept ('tracker-sessions') with the card and tempo, the share of bars that were right, the share of notes within
  // 20 cents, how many of the tune's chord tones (each octave from F1 to E4) were played at all, how often each was
  // (n: { chord name: { pitch: count } }), what cost bars (why), and every note (ev). Then the tune's exercises are
  // looked at again (see review). The notes are kept for the last 150 sessions; older ones keep their totals.
  function closeSession(r) {
    for (let b = 0; b < BARS; b++) countBar(r, b, true); // (the bars of the round that was stopped)
    if (r.sBars < 8 || !r.total) return null;
    const n = {};
    let used = 0, of = 0;
    chordsOf(cur).forEach((ch) => { const st = (r.stats[ch.name] || { n: {} }).n; rowsOf(ch).forEach((m) => { of++; if (st[m]) { used++; (n[ch.name] = n[ch.name] || {})[m] = st[m]; } }); });
    const s = { d: today(), t: Date.now(), key: cur.key, stage: r.stage, rounds: r.done ? ROUNDS : r.round - 1, bars: r.sBars, acc: Math.round(r.sGood / r.sBars * 100), tune: r.cN ? Math.round(r.cIn / r.cN * 100) : null, cents: r.cN ? Math.round(r.cSum / r.cN) : null, lean: r.cN ? Math.round(r.cLean / r.cN) : null, used, of, n, why: r.sWhy, ev: r.ev };
    { const L = inputLevel(r); if (L) { s.lvl = Math.round(L.mid * 1000) / 1000; if (L.clip) s.clip = L.clip; } } // the input's level (see IN_LOW)
    { const lc = levelCheck(s, s.lv = levelOf(s.key).lv); s.pass = lc.ok; s.few = !lc.ok && lc.rows.some((x) => x.few); s.first = !s.few && !sessionsOf(s.key).some((x) => x.d === s.d && x.lv === s.lv && x.stage === s.stage && !x.few); } // (first: today's counted session at this level and tempo, see streakAt) // the level it was played at, whether it met that level's checks, and whether it had too little to say (few: not a miss)
    sessions.push(s);
    chordStats(s); pitchStats(s); // its totals for each chord and each pitch, kept for the Progress page
    while (sessions.length > 600) sessions.shift();
    sessions.slice(0, -150).forEach((x) => { chordStats(x); pitchStats(x); delete x.ev; });
    const rv = review(s);
    s.won = rv.won.map((w) => w.id); s.fresh = rv.fresh.map((w) => w.id);
    s.climb = climb(s);
    save('tracker-sessions', sessions);
    return s;
  }
  function sessionEnd(r, show) {
    if (!cur || !cur.tune) return;
    if (!r.rt) { if (show) toast('Stepped is for study: no session is kept and there is no report. Play the tune in Real-Time for that.'); return; }
    const s = closeSession(r);
    if (s && show) showReport(s);
    else if (!s && show) toast('Under eight bars: too short to keep or to report on.');
  }
  // A session's report, top to bottom:
  //   What went well: see strengths.
  //   This session: bars right, in tune and notes used, each against the average of the last seven sessions on the
  //     same tune at the same tempo, and a small chart of each over those sessions.
  //   Your exercises: the ones this tune has open, each with its number when it was given and in every session
  //     since, and the ones this session closed or gave. Tap one to play it.
  //   What cost bars.
  //   Each chord: a grid, a row for each of its notes from low to high and a column a session, brighter the more
  //     that note was played on that chord in that session.
  function renderReport(s) {
    const list = $('report-list'), tu = tuneOf(s.key), tc = tuneChords(s.key), chords = chordsOf(tc);
    list.textContent = '';
    document.querySelector('#report h2').textContent = tname(tu.t, tu.k);
    const same = (x) => x.key === s.key && x.stage === s.stage, prev = sessions.filter((x) => same(x) && x.t < s.t).slice(-7), what = s.stage === 's' ? 'stepped' : 'at ' + s.stage;
    const avg = (l, f) => { const v = l.map(f).filter((x) => x !== null && x !== undefined); return v.length ? v.reduce((x, y) => x + y, 0) / v.length : null; };
    const delta = (now, was, fmt, step) => { const d = now - was, cls = d >= step ? 'up' : d <= -step ? 'down' : 'same'; return el('span', 'rep-d ' + cls, (cls === 'up' ? '▲ up from ' : cls === 'down' ? '▼ down from ' : '= level with ') + fmt(was)); };
    const line = (label, text, now, was, fmt, step) => {
      const p = el('p', 'rep-line');
      p.append(el('span', 'rep-k', label), el('b', '', text));
      if (now !== null && was !== null) p.append(delta(now, was, fmt, step));
      list.append(p);
    };
    // A small line chart: a point a session, the last one in white with its value. goal: a dashed line at that value.
    const chart = (label, v, fmt, hot, goal) => {
      const got = v.filter((x) => x !== null && x !== undefined);
      if (got.length < 2) return;
      const W = 360, H = 60, L = 6, R = 52, all = goal === undefined ? got : got.concat([goal]), lo = Math.min(...all), hi = Math.max(...all), pad = Math.max(1, (hi - lo) * 0.15), y0 = lo - pad, y1 = hi + pad, col = hot ? '#f0c93a' : '#6ea0ff';
      const X = (i) => Math.round((L + (W - L - R) * (v.length > 1 ? i / (v.length - 1) : 0)) * 10) / 10, Y = (x) => Math.round((H - 8 - (H - 16) * (x - y0) / (y1 - y0)) * 10) / 10;
      const pts = v.map((x, i) => (x === null || x === undefined ? null : [X(i), Y(x)])).filter(Boolean), last = pts[pts.length - 1];
      let g = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + label + ' over your sessions"><line x1="' + L + '" x2="' + (W - R) + '" y1="' + (H - 4) + '" y2="' + (H - 4) + '" stroke="#263243"/>';
      if (goal !== undefined) g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(goal) + '" y2="' + Y(goal) + '" stroke="#4cc274" stroke-width="1.5" stroke-dasharray="4 4"/>';
      g += '<polyline points="' + pts.map((p) => p.join(',')).join(' ') + '" fill="none" stroke="' + col + '" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>';
      pts.forEach((p, i) => { g += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + (i === pts.length - 1 ? 4 : 2.5) + '" fill="' + (i === pts.length - 1 ? '#fff' : col) + '"/>'; });
      g += '<text x="' + (last[0] + 9) + '" y="' + (last[1] + 4) + '" font-size="13" font-weight="700" fill="#fff">' + fmt(got[got.length - 1]) + '</text></svg>';
      const box = el('div', 'rep-chart');
      box.append(el('span', 'rep-k', label));
      box.insertAdjacentHTML('beforeend', g);
      list.append(box);
    };
    const p100 = (v) => Math.round(v) + '%';
    // The level it was played at: each of its checks in this session, against its goal.
    if (s.lv) {
      const lc = levelCheck(s, s.lv), n = streakAt(s.key, s.lv, s.stage);
      list.append(el('h3', 'day-head first', 'Level ' + s.lv + ': ' + LEVELS[s.lv].name));
      const LF = facets(tuneChords(s.key), [s]);
      lc.rows.forEach((r) => { const p = el('p', 'rep-line lv-row ' + (r.ok ? 'rep-good' : r.few ? '' : 'lv-miss')); const sh = r.id === 'shp'; p.append(el('span', 'rep-k', r.label), el('b', '', !r.n ? '–' : sh ? (r.x || 0) + (r.x === 1 ? ' shape' : ' shapes') : pct(r.v)), el('span', 'rep-d same', (r.few ? 'not enough to judge (' + r.n + ' of ' + CHECKS[r.id].min + (sh ? ' bars' : '') + ') · ' : '') + (sh ? (r.n ? 'most-used in ' + pct(1 - r.v) + ' of bars · ' : '') + 'goal ' + CHECKS.shp.shapes + '+, none over a third' : 'goal ' + pct(r.goal)) + (r.ok ? ' ✓' : ''))); list.append(p); const w = lostWhere(r, LF); if (w) list.append(el('p', 'rep-line lv-why', w)); });
      list.append(el('p', 'pick-note', (s.few ? 'Too short to judge: some of these came up too few times. Play the whole session (four times round).' : (s.first ? 'Today\'s first session at ' + s.stage + ', so it counts: ' : 'Practice: today\'s first session at ' + s.stage + ' is the one that counts. ') + (lc.ok ? (s.first ? 'passed, ' + n + ' of ' + RUN + ' days running.' : 'Passed.') : (s.first ? 'not passed. ' : 'Not passed. ') + 'It takes all of these, on ' + RUN + ' days running at the same tempo.')) + ' ' + tallyLine(passTally(s.key, s.lv, s.stage), s.stage)));
      if (s.climb) list.append(el('p', 'rep-line lv-up ' + (s.drop ? 'rep-warn' : 'rep-good'), (s.drop ? '↓ ' : '★ ') + s.climb));
    }
    // What went well.
    list.append(el('h3', 'day-head' + (s.lv ? '' : ' first'), 'What went well'));
    strengths(s).forEach((t) => list.append(el('p', 'rep-line rep-good', '✓ ' + t)));
    // This session.
    list.append(el('h3', 'day-head', 'This session'), el('p', 'pick-note', (s.rounds >= ROUNDS ? 'All ' + ROUNDS + ' rounds, ' : s.rounds ? s.rounds + ' full round' + (s.rounds > 1 ? 's' : '') + ' and part of another, ' : 'Part of one round, ') + what + '. ' + (prev.length ? 'Against the average of your last ' + (prev.length > 1 ? prev.length + ' sessions' : 'session') + ' on this tune ' + what + '.' : 'Your first session on this tune ' + what + ': the baseline the next one is compared with.')));
    if (s.lvl !== undefined && (s.lvl < IN_LOW || s.clip >= 3)) list.append(el('p', 'rep-line rep-warn', s.clip >= 3 ? '⚠ Your input clipped ' + s.clip + ' times in this session (too loud). Turn the gain down a little.' : '⚠ Your input was low in this session, so some notes may have been missed and counted against you. Turn up the gain on your bass or USB input.'));
    line('Bars right', s.acc + '%', s.acc, avg(prev, (x) => x.acc), p100, 2);
    line('In tune', s.tune === null ? 'not measured' : s.tune + '% within 20 cents', s.tune, avg(prev, (x) => x.tune), p100, 2);
    { const F = s.ev ? facets(tc, [s]) : {}, m = F['mix:h'], was = (k) => avg(prev.filter((x) => x.ev), (x) => { const f = facets(tc, [x])['mix:' + k]; return f ? f.v * 100 : null; });
      if (m && m.n >= 4) { const wh = was('h'), p = el('p', 'rep-line'); p.append(el('span', 'rep-k', 'Beat 4'), el('b', '', pct(m.v) + ' half steps · ' + pct(F['mix:s'].v) + ' scale steps · ' + pct(F['mix:d'].v) + ' fifths')); if (wh !== null) p.append(el('span', 'rep-d same', 'before: ' + Math.round(wh) + '% · ' + Math.round(was('s')) + '% · ' + Math.round(was('d')) + '%')); list.append(p);
        // which kinds are hardly used, whether or not there was room to open an exercise for it
        const few = m.n >= RULES.mix.min ? ['h', 's', 'd'].filter((k) => F['mix:' + k].v < (k === 'd' ? MIX_D.bad : RULES.mix.bad)) : [], top = ['h', 's', 'd'].sort((x, y) => F['mix:' + y].v - F['mix:' + x].v)[0];
        if (few.length) list.append(el('p', 'rep-line rep-tip', (F['mix:' + top].v >= 0.9 ? 'Nearly all ' : 'Mostly ') + AP[top] + 's. For more variety, add ' + few.map((k) => (k === 'd' ? 'the fifth above the note you land on' : AP[k] + 's')).join(' and ') + '.'));
      } }
    line('Notes used', s.used + ' of ' + s.of, s.used, avg(prev, (x) => x.used), (v) => String(Math.round(v)), 1);
    const all = sessions.filter((x) => same(x) && x.t <= s.t).slice(-30);
    if (all.length > 1) {
      chart('Bars right', all.map((x) => x.acc), p100);
      chart('In tune', all.map((x) => x.tune), p100);
      chart('Notes used', all.map((x) => x.used), (x) => String(x));
    }
    // The tune's exercises.
    const mine = work[s.key] || [], won = mine.filter((w) => s.won && s.won.includes(w.id) && w.won === s.t), open = mine.filter((w) => !w.won && !w.parked), isNew = (w) => w.t === s.t;
    list.append(el('h3', 'day-head', 'Your exercises'));
    if (!won.length && !open.length) list.append(el('p', 'pick-note', s.bars < tc.prog.length * 2 ? 'Exercises are chosen from a session of two rounds or more.' : 'Nothing in this session called for one. Keep playing the tune, or take it faster.'));
    else list.append(el('p', 'pick-note', 'Each one comes from how you played this tune, and stays until its number has reached its goal on three days running (each day\'s first session on the tune). Tap one to play it.'));
    won.forEach((w) => list.append(el('p', 'rep-line rep-won', '✓ ' + wText(w)[0] + ': at its goal on three days running. It is part of your playing now.')));
    open.forEach((w) => {
      const h = histOf(w), g = goalOf(w), txt = wText(w), p = el('p', 'rep-line');
      list.append(workRow(w, tu));
      p.append(isNew(w) ? 'New. ' + txt[1] : w.stage !== s.stage ? 'Followed ' + (w.stage === 's' ? 'stepped' : 'at ' + w.stage) + ', where it was found.' : !h.length ? txt[1] : pct(h[h.length - 1]) + ' ' + txt[2] + ' this time, from ' + pct(w.base) + ' when it was found.' + (h[h.length - 1] >= g ? ' At its goal.' : ''));
      list.append(p);
      chart(txt[2], [w.base].concat(h).slice(-30).map((v) => Math.round(v * 100)), p100, true, Math.round(g * 100));
    });
    // What cost bars.
    const WHY = { slip: 'a wrong note came before the right one', miss: 'a beat had no note', b1: 'beat 1 was not a chord tone', b3: 'beat 3 was not a chord tone', b4: 'beat 4 did not lead into the note you landed on' };
    const why = s.why || {}, lost = Object.keys(WHY).reduce((x, k) => x + (why[k] || 0), 0), worst = Object.keys(WHY).sort((x, y) => (why[y] || 0) - (why[x] || 0))[0], tips = [];
    if (lost) tips.push('Most lost bars: ' + WHY[worst] + ' (' + why[worst] + ' of ' + lost + ').');
    if (why.half) tips.push(why.half + ' bar' + (why.half > 1 ? 's' : '') + ' earned half for a note 50 to 75 cents out.');
    if (s.tune !== null && s.tune < 70) tips.push('Intonation: on average ' + s.cents + ' cents off' + (Math.abs(s.lean || 0) >= 5 ? ', leaning ' + (s.lean > 0 ? 'sharp' : 'flat') : '') + '.');
    if (tips.length) list.append(el('h3', 'day-head', 'What cost you bars'));
    tips.forEach((t) => list.append(el('p', 'rep-line', t)));
    // Each chord's notes, session by session.
    const hist = sessions.filter((x) => same(x) && x.n && x.t <= s.t), cols = hist.slice(-10), CW = 15, CH = 13, LW = 36, W = LW + 10 * CW + 2, grid = el('div', 'rep-grid');
    const cnt = (x, c, m) => (x.n[c] || {})[m] || 0;
    list.append(el('h3', 'day-head', 'Each chord, session by session'), el('p', 'pick-note', 'A row for each of the chord’s notes, low to high. A column for each session on this tune ' + what + ', oldest on the left, this one on the right. Brighter is played more; a dot is not played.'));
    list.append(grid);
    chords.forEach((ch) => {
      const rs = rowsOf(ch), H = rs.length * CH + 4, f = (v) => Math.round(v * 10) / 10;
      let g = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + ch.name + ', its notes over your sessions">';
      rs.forEach((m, i) => {
        const y = 2 + i * CH;
        g += '<text x="0" y="' + (y + 10) + '" font-size="10.5" font-weight="500" fill="#aab6c5">' + noteAs(ch, m) + '</text>';
        cols.forEach((x, j) => {
          const k = cnt(x, ch.name, m), most = Math.max(1, ...Object.values(x.n[ch.name] || {})), cx = LW + j * CW;
          g += k ? '<rect x="' + (cx + 1) + '" y="' + (y + 1) + '" width="' + (CW - 2) + '" height="' + (CH - 2) + '" rx="2.5" fill="#4d8dff" fill-opacity="' + f(0.25 + 0.75 * k / most) + '"/>' : '<circle cx="' + (cx + CW / 2) + '" cy="' + (y + CH / 2) + '" r="1.3" fill="#2f3b4d"/>';
        });
      });
      const card = el('div', 'rep-card'), now = Object.keys(s.n[ch.name] || {}).length, before = avg(hist.slice(0, -1).slice(-7), (x) => Object.keys(x.n[ch.name] || {}).length), sub = el('p', 'rep-sub', now + ' of ' + rs.length + ' notes');
      if (before !== null) sub.append(delta(now, before, (v) => String(Math.round(v)), 1));
      card.append(el('h3', '', ch.name), sub);
      card.insertAdjacentHTML('beforeend', g + '</svg>');
      grid.append(card);
    });
  }
  function showReport(s) {
    renderReport(s);
    history.pushState({ report: 1 }, '');
    $('report').hidden = false;
    $('report-list').scrollTop = 0;
  }
  // A passage played until Stop (31 Dec 2026, the player's design): a set, which is the page, is over. It is scored by
  // itself and the page is cleared for the next one, with the same start note or numbers, as Walking goes round (see
  // again). Stop shows the last full set (see stop). Practice: nothing is recorded.
  function everAgain() {
    const r = run, N = fN(), R = fRight(r), ok = fOK(R.ok, N);
    r.lastSet = 'set ' + r.round + ': ' + R.ok + ' of ' + N + (opt().any ? ' points (' : ' notes (') + Math.round(R.ok / N * 100) + '%)' + (ok ? ' \u2713' : '');
    keepNotes(r);
    r.round++; r.good = 0; r.judged = 0; r.pos = 0; r.base = 0; r.drops = []; r.crowd = []; r.carry = null; r.first = {}; if (r.slip) r.slip = {};
    r.bars = Array.from({ length: BARS }, () => ({ notes: [null, null, null, null], order: null }));
    if (r.rt) r.start += BARS * 4 * r.spb;
    markNow(-1);
    buildBars();
    score(0);
    say('Set ' + r.round + '. Last ' + r.lastSet + '.', ok ? '' : 'bad');
    renderPrefs();
    if (!r.rt) markNow(0);
  }
  function finish() {
    if (run && run.ever) { everAgain(); return; }
    const r = endRun(), mixed = r.mixed && !r.fixing ? ' The tempo changed on the way: this run is taken as ' + r.slow + ', its slowest.' : '';
    if (r.mixed) r.stage = r.slow; // (the tempo was changed on the way, see pause: every note was played at this tempo or faster)
    const m = record(r);
    const low = inputNote(r);
    say(m[0] + mixed + (whys.some(Boolean) ? (opt().aim || opt().any ? ' Tap a red, orange or purple bar to see why.' : ' Tap a red or orange bar to see why.') : '') + low, low ? 'bad' : m[1]);
    renderPrefs();
  }
  // A run (or one round of Walking) is over. On a tune nothing is passed or failed: its sessions are compared in the
  // report. On a chord or a progression the best score is kept, and CLEAN passes in a row do the exercise that led
  // there for today: right once after many misses is not knowing it, so a miss starts the count again. Two misses in a
  // row at a tempo take the exercise one tempo down (w.tempo, used when it is opened, and w.up, where it came from);
  // done there, it goes back up a tempo at a time. Every run is counted, right or not (w.runs: { day: [right, all] }).
  const CLEAN = 2;
  const runsLine = (w) => { const r = w.runs || {}, t = r[today()] || [0, 0], all = Object.keys(r).reduce((x, d) => [x[0] + r[d][0], x[1] + r[d][1]], [0, 0]); return all[1] ? 'Runs right: ' + (t[1] ? t[0] + ' of ' + t[1] + ' today, ' : '') + all[0] + ' of ' + all[1] + ' in all' : ''; };
  // A beat is right when its note is the one wanted, in tune enough to be read as it (a 'near' one earns half in a
  // tune's exercises, a whole one in the quizzes and nothing in the daily test), and in Stepped right the first time. Also the intonation of every note measured, and the pitches most often out.
  function fRight(r) {
    r = firstTry(r);
    let ok = 0, cN = 0, cIn = 0, onRest = 0; const miss = [], out = {}, W = written(), rest = !!opt().rest, half = !!opt().half, fill = !!opt().fill;
    for (let i = 0; i < BARS * 4; i++) {
      const n = r.bars[i >> 2].notes[i & 3];
      if (opt().one && (i & 3)) continue; // Chord quiz: one note a bar
      if (rest && ((i & 3) === 1 || (i & 3) === 2)) continue; // a drill's rests: nothing to score
      if (dsRest(i)) continue; // Double Stops: the beats left to ring
      if ((half && (i & 1)) || (opt().aim && !aimOn(i & 3))) { if (n && n.state === 'no') { onRest++; miss.push(i); } continue; } // two a bar: a note on a rest costs a note
      if (aimM() === 'br' && !W) { // Bridge: beat 2 is the note scored; missing one of the two written beside it costs a note
        const bad = n ? n.state === 'no' || !!(r.slip && r.slip[i]) : (i >> 2) < r.judged || r.judged === undefined;
        if ((i & 3) === 1) { if (n && !bad) ok += n.near ? 0.5 : 1; else miss.push(i); } else if (bad) { onRest++; miss.push(i); } else if (n && n.near) onRest += 0.5;
      }
      else if ((fill || opt().aim) && (i & 3) === 1 && !W) { if (n ? n.state === 'no' : (i >> 2) < r.judged) { onRest++; miss.push(i); } else if (n && n.near) onRest += 0.5; } // walking and approach notes: beat 2 earns nothing, but one that is neither between beats 1 and 3 nor a chord tone, or a silence, costs a note
      else if (n && n.state === 'ok' && (!n.near || cur.names || cur.tex) && !(r.slip && r.slip[i])) ok += n.pts !== undefined ? n.pts * (n.near ? 0.5 : 1) : n.same || (n.near && cur.tex) ? 0.5 : 1; else miss.push(i); // (pts: Any chord tones, by how often the chord tone has come)
      if (n && n.cents !== undefined) { cN++; if (Math.abs(n.cents) <= 20) cIn++; else { const o = out[n.midi] = out[n.midi] || [0, 0]; o[0]++; o[1] += n.cents; } }
    }
    const worst = Object.keys(out).filter((m) => out[m][0] >= 2).sort((a, b) => out[b][0] - out[a][0]).slice(0, 2).map((m) => noteName(+m) + ' ' + (out[m][1] > 0 ? 'sharp' : 'flat'));
    return { ok: Math.max(0, ok - onRest), miss, tn: cN ? Math.round(cIn / cN * 100) : null, worst };
  }
  const fN = () => (written() ? written().filter((m) => m !== null).length : dsOn() ? [...Array(BARS * 4).keys()].filter((i) => !dsRest(i)).length : BARS * (opt().one ? 1 : opt().rest || opt().half ? 2 : aimM() ? { lm: 1, br: 1, wi: 2, ru: 3, en: 3 }[aimM()] : opt().aim ? (apP().no3 ? 2 : 3) : opt().fill ? 3 : 4)); // (Written: every note on the page, beat 2 too) the notes a Top to bottom first run is out of: a drill has rests on beats 2 and 3
  function focusRecord(r) {
    const F = cur.focus, N = fN(), R = fRight(r), pc = Math.round(R.ok / N * 100), pass = fOK(R.ok, N), st = fOf(F.key);
    const head = R.ok + ' of ' + N + (opt().any ? ' points (' : ' notes (') + pc + '%)', tn = R.tn === null ? '' : ' In tune: ' + R.tn + '%' + (R.worst.length ? ', most often out ' + R.worst.join(', ') : '') + '.';
    const lg = () => { const d = log[today()] = log[today()] || {}, l = d[pkey(cur.key)] = d[pkey(cur.key)] || []; if (!l.includes(r.stage)) { l.push(r.stage); save('tracker-log', log); } };
    const fresh = () => { if (F.kind !== 'test') return ' Next run: new calls.'; cur.start = pickStart(chordOn(0), Math.random()); return ' Next run: ' + startLine(cur.start) + '.'; };
    if (F.kind === 'test') {
      if (testToday(F.key)) return [head + (pass ? ' ✓' : '') + '. Practice: today\u2019s test is done, so this run is not kept.' + tn + fresh(), pass ? '' : 'bad'];
      if (r.stage !== st.stage) return [head + '. Not kept: the test is ' + stName(st.stage) + '. Set it to that and play it again: that run will be today\u2019s test.', 'bad'];
      const x = { d: today(), t: Date.now(), key: F.key, stage: r.stage, n: N, ok: R.ok, miss: R.miss, tn: R.tn, out: R.worst, start: cur.start };
      ftests.push(x); while (ftests.length > 500) ftests.shift(); save('tracker-tests', ftests); lg();
      const sp = spotsOf(x), ids = Object.keys(sp).sort((a, b) => sp[b].n - sp[a].n), where = ids.length ? ' Missed: ' + ids.slice(0, 4).map((id) => sp[id].sp.name + ' (' + barsLine(sp[id].bars) + ')').join('; ') + (ids.length > 4 ? '; and more' : '') + '.' : '';
      return ['Today\u2019s test: ' + head + '. ' + (pass ? 'Passed ✓' : 'Under ' + F_PCT + ': not passed.') + fClimb(F.key) + where + fSpots(F.key) + tn + (openDrills(F.key).length ? ' Your drills are open now.' : ''), pass ? '' : 'bad'];
    }
    const d = F.d, t = (d.runs = d.runs || {})[today()] = (d.runs[today()] || [0, 0]);
    t[1]++; if (pass) t[0]++;
    let more;
    if (FSTAGES.indexOf(r.stage) < FSTAGES.indexOf(st.stage)) more = ' It counts ' + stName(st.stage) + ' or faster, like the test.';
    else if (!pass) { d.row = 0; d.rowDay = today(); more = ' More than one miss: the count of clean runs starts again.'; }
    else { d.row = (d.rowDay === today() ? d.row || 0 : 0) + 1; d.rowDay = today(); if (d.row < CLEAN) more = ' ' + d.row + ' of ' + CLEAN + ' clean in a row.'; else { const first = !d.days.includes(today()); if (first) { d.days.push(today()); lg(); } more = first ? ' ' + CLEAN + ' clean in a row: done for today.' : ' Clean again.'; } }
    // Losing again and again at one tempo: suggest the next one down (from 60, Stepped). Three misses in a row there.
    const L = d.lose && d.lose.day === today() && d.lose.st === r.stage ? d.lose : { day: today(), st: r.stage, n: 0 };
    L.n = pass ? 0 : L.n + 1; d.lose = L;
    const i = FSTAGES.indexOf(r.stage), slow = !pass && L.n >= 3 && i > 0 ? FSTAGES[i - 1] : null;
    if (slow) more += ' ' + L.n + ' runs in a row missed ' + stName(r.stage) + ': try it ' + (slow === 's' ? 'in Stepped' : 'at ' + slow) + ' until it is clean, then come back up' + (FSTAGES.indexOf(slow) < FSTAGES.indexOf(st.stage) ? ' (only runs ' + stName(st.stage) + ' or faster count for today)' : '') + '.';
    save('tracker-focus', fstate);
    return [head + (pass ? ' ✓' : '') + '.' + more + ' Runs clean today: ' + t[0] + ' of ' + t[1] + '.' + tn + fresh(), pass ? '' : 'bad'];
  }
  // Fix mistakes: what is said at the end. No score, only how often it stopped; a run with no stop is ready to be played for one.
  const fixSum = (r) => (r.stops ? 'Done, with ' + r.stops + (r.stops === 1 ? ' stop' : ' stops') + '. Practice, not scored.' + (r.stops >= FIX_MANY && r.rt ? ' Try a slower tempo.' : r.stops >= FIX_MANY && !written() ? ' Try it with Written on first.' : '') : 'Done, with no stops. Practice, not scored: turn Fix mistakes off to play it for a score.');
  function texRecord(r) {
    if (dsOn()) cur.dsFlip = cur.dsFlip ? 0 : 1; // Double Stops: next run the pairs change places (the notes of this run are already judged)
    if (cur.quiz) return quizRecord(r);
    const T = cur.tex, E = exDef(T.id), N = fN(), R = fRight(r), pc = Math.round(R.ok / N * 100), pass = r.fixing ? !r.stops : fOK(R.ok, N), st = r.stage, i = EXSTAGES.indexOf(st);
    const head = R.ok + ' of ' + N + (opt().any ? ' points (' : ' notes (') + pc + '%)', tn = R.tn === null ? '' : ' In tune: ' + R.tn + '%' + (R.worst.length ? ', most often out ' + R.worst.join(', ') : '') + '.';
    const again = () => { if (E.aim) { cur.aimMiss = pass ? null : cur.aim; cur.aimRep = !pass && aimSame(); if (cur.aimRep) return ' Next run: the same numbers again.'; cur.aim = dealAim(); return E.deal || apP().ks.length > 1 ? ' Next run: ' + (E.deal || 'new numbers') + '.' : ''; } if (!cur.start) return ''; cur.start = E.updown ? clPick(chordOn(0), cur.start.midi) : zigStart(); return ' Next run: ' + startLine(cur.start) + '.'; };
    if (r.fixing) { // Fix mistakes: practice, with no score (a run with no stop is a good one: it gets a new line)
      let next; if (!written()) next = again(); else { if (pass) { newLine(); cur.wNew = true; } next = pass ? ' Next run: a new line.' : ' The same line again.'; }
      whyHere();
      return [fixSum(r) + tn + next, ''];
    }
    if (written()) { // read from the page: practice. Passed, the next line is a new one; missed, the same one stays to be put right
      const wheels = E.aim && aimWheels(); let best = '';
      if (!wheels) { const rec = stRec(T.key, T.id, st); rec.wbest = Math.max(rec.wbest || 0, pc); save('tracker-ex', exData); best = ' Best written ' + stName(st) + ': ' + rec.wbest + '%.'; }
      if (pass) { newLine(); cur.wNew = true; whyHere(); }
      return [head + (pass ? ' \u2713' : '') + '. Written: practice, not counted.' + best + tn + (pass ? ' Next run: a new line. Tap New line to see it first.' : ' The same line again.'), pass ? '' : 'bad'];
    }
    if (triOn() && !E.aim) return [head + (pass ? ' \u2713' : '') + '. Triads: practice, not counted. Chord tones is what passes.' + tn + again(), pass ? '' : 'bad'];
    if (seenLine() && !(E.aim && !aimFull())) { // the notes are hidden, but this line has been read: practice too
      let next; if (E.aim) next = again(); else { newLine(); next = ' Next run: ' + startLine(cur.start) + '.'; }
      whyHere();
      return [head + (pass ? ' \u2713' : '') + '. Practice, not counted: you had seen this line written.' + tn + next + (seenLine() ? '' : ' That run counts.'), pass ? '' : 'bad'];
    }
    if (E.aim && !aimFull()) { // the training wheels: practice, nothing is kept but the notes
      const a = apP(), next = !pass ? '' : a.no3 ? ' Next: turn beat 3 on.' : a.ks.length < 4 ? ' Next: add another number for beat 1.' : triOn() ? ' Next: Chord tones in place of Triads.' : ' New numbers now: that run counts.';
      return [head + (pass ? ' \u2713' : '') + '. Practice, not counted.' + next + tn + again(), pass ? '' : 'bad'];
    }
    if (!stageOpen(T.key, T.id, st)) return [head + '. Not counted: ' + stName(st) + ' opens when ' + (exOpen(T.key, exIx(T.id)) ? stName(EXSTAGES[i - 1]) : EXL[exIx(T.id) - 1].name) + ' is passed' + (exOpen(T.key, exIx(T.id)) ? '' : ' at any tempo') + '.' + again(), 'bad'];
    const rec = stRec(T.key, T.id, st), firstEver = !topPassed(T.key, T.id);
    rec.runs = (rec.runs || 0) + 1; rec.best = Math.max(rec.best || 0, pc); rec.last = today();
    let more = '';
    if (pass) {
      const was = rec.passed; rec.passed = today(); rec.fails = 0;
      { const d = log[today()] = log[today()] || {}, l = d[pkey(cur.key)] = d[pkey(cur.key)] || []; if (!l.includes(st)) { l.push(st); save('tracker-log', log); } }
      const nx = EXSTAGES[i + 1];
      if (!nx) more = ' The top tempo: this exercise is done on this tune.' + (was ? '' : '');
      else if (!passedAt(T.key, T.id, nx)) { setStage(nx); more = ' ' + stName(nx).replace(/^at /, '') + ' is open' + (was ? '' : ' now') + ': the next run is there.'; }
      const ne = EXL[exIx(T.id) + 1]; if (firstEver && ne) more += ' Next exercise open: ' + ne.name + '.';
    } else {
      rec.fails = (rec.fails || 0) + 1;
      if (rec.fails >= 2 && i > 0) more = ' ' + rec.fails + ' runs in a row under ' + F_PCT + ' ' + stName(st) + ': play it ' + stName(EXSTAGES[i - 1]) + ' until it is solid, then come back up.';
    }
    save('tracker-ex', exData);
    whyHere();
    return [head + '. ' + (pass ? 'Passed ' + stName(st) + ' ✓' : 'Under ' + F_PCT + ': ' + fMark(N) + ' to pass.') + more + tn + again(), pass ? '' : 'bad'];
  }
  function record(r) {
    if (cur.names) return namesRecord(r);
    if (cur.tex) { if (r.ex.sweep && !seenLine()) tallyTones(firstTry(r)); return texRecord(r); }
    if (cur.focus) return focusRecord(r);
    const key = pkey(cur.key), noteIt = () => { const d = log[today()] = log[today()] || {}, l = d[key] = d[key] || []; if (!l.includes(r.stage)) { l.push(r.stage); save('tracker-log', log); } };
    if (!r.rt) return [r.good + ' of ' + maxOf(r.ex) + (marks(r.ex) ? ' marks' : r.ex.pitch ? ' in tune' : ' bars') + '. Stepped is for study: nothing is kept. Play it in Real-Time for it to count.', '']; // Stepped: no score, no session, no exercise done
    if (cur.tune) { noteIt(); return [r.good + ' of ' + maxOf(r.ex) + ' bars.', '']; }
    let sweepNote = '';
    if (r.ex.sweep) { // which chords' tones were missed: kept run by run ('tracker-sweep'), shown here and on the home page
      const t = {}; r.bars.forEach((bar, b) => bar.notes.forEach((n, s) => { if (!n) return; const c = chordOn(b * 4 + s).name, x = t[c] = t[c] || [0, 0]; x[1]++; if (n.state === 'no') x[0]++; }));
      sweepLog.push({ d: today(), key: cur.key, m: t }); while (sweepLog.length > 60) sweepLog.shift(); save('tracker-sweep', sweepLog);
      const l = Object.keys(t).filter((c) => t[c][0]).sort((x, y) => t[y][0] / t[y][1] - t[x][0] / t[x][1]).slice(0, 3);
      sweepNote = (l.length ? ' Missed most on ' + l.map((c) => c + ' (' + t[c][0] + ' of ' + t[c][1] + ')').join(', ') + '.' : ' No chord tone missed.') + sweepWork();
    }
    const p = progress[key] = progress[key] || {}, pass = passOf(r.ex), w = cur.work;
    p[r.stage] = Math.max(p[r.stage] || 0, r.good);
    save('tracker-progress', progress);
    let more = '', slow = false;
    const ok = r.good >= pass;
    if (!w) { if (ok) noteIt(); }
    else {
      const t = (w.runs = w.runs || {})[today()] = (w.runs[today()] || [0, 0]); t[1]++; if (ok) t[0]++;
      if (ok) {
        w.miss = null;
        if (w.at && r.stage !== w.at) more = ' It counts at ' + w.at + ': set the tempo to ' + w.at + ' and play it there.';
        else {
          const n = w.row = (w.rowDay === today() ? w.row || 0 : 0) + 1; w.rowDay = today();
          if (n < CLEAN) more = ' ' + n + ' of ' + CLEAN + ' in a row: once more right and it is done for today.';
          else {
            const tu = tuneOf(w.key), first = !w.days.includes(today());
            noteIt(); if (first) w.days.push(today()); w.last = Date.now(); w.fails = [];
            more = first ? ' ' + CLEAN + ' in a row: done for today. Play ' + tname(tu.t, tu.k) + ' again to see whether it shows.' : ' Right again.';
            if (w.up && +r.stage < +w.up) { const nx = stageAdd(r.stage, 1); w.tempo = +nx >= +w.up ? null : nx; if (!w.tempo) w.up = null; prefs.tempo = nx; save('tracker-prefs', prefs); more += ' Next run: back up to ' + nx + '.'; }
          }
        }
      } else {
        w.row = 0; w.rowDay = today();
        w.fails = w.fails || []; if (!w.fails.includes(today())) w.fails.push(today()); tooHard(w);
        w.miss = w.miss && w.miss.st === r.stage ? { st: r.stage, n: w.miss.n + 1 } : { st: r.stage, n: 1 };
        if (w.miss.n >= 2 && r.stage !== STAGES[0]) { // two misses in a row here: one tempo down, to play it right
          w.up = w.up || r.stage; w.tempo = prefs.tempo = stageAdd(r.stage, -1); w.miss = null; save('tracker-prefs', prefs);
          more = ' Two misses in a row at ' + r.stage + ', so this exercise comes down to ' + w.tempo + '. Get it right there, then it goes back up.'; slow = true;
        } else if (w.miss.n === 1) more = ' Another miss at ' + r.stage + ' and the tempo comes down.';
      }
      save('tracker-work', work);
      const rl = runsLine(w); if (rl) more += ' ' + rl + '.';
    }
    return [r.good + ' of ' + maxOf(r.ex) + (marks(r.ex) ? ' marks' : r.ex.pitch ? ' in tune' : ' bars') + (ok ? '. Passed ✓' : '. ' + Math.ceil(pass) + ' to pass.') + sweepNote + more, ok ? '' : 'bad', slow]; // (slow: the tempo came down, so a Walking run stops rather than go round again at the old one)
  }

  function stop(report) { const r = endRun(); if (r && r.ex.fp) { renderPrefs(); freeEnd(r, !!report); return; } if (r) { if (r.ex.walk) sessionEnd(r, !!report); const low = r.rt ? inputNote(r) : ''; say('Stopped.' + (r.ever ? (r.lastSet ? ' Last full ' + r.lastSet + '.' : ' The first set was not finished, so there is no score.') : '') + (whys.some(Boolean) ? (opt().aim || opt().any ? ' Tap a red, orange or purple bar to see why.' : ' Tap a red or orange bar to see why.') : '') + low, low ? 'bad' : ''); renderPrefs(); } }

  /* ---------------- sound out: metronome, drums and piano ---------------- */

  let ctx = null;
  function getCtx() { if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); return ctx; }

  function click(out, when, accent) {
    const c = getCtx(), osc = c.createOscillator(), g = c.createGain();
    osc.type = 'square';
    osc.frequency.value = accent ? 1760 : 990;
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(accent ? 0.3 : 0.15, when + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 0.045);
    osc.connect(g); g.connect(out);
    osc.start(when); osc.stop(when + 0.06);
  }

  const drumLoop = (tempo) => window.RP.samples.drumLoop(getCtx, tempo);
  function drums(out, buf, tempo, when, until, beat) { // (see samples.js)
    const g = window.RP.samples.drums(getCtx, out, buf, tempo, prefs.drumVol / 100, when, until, beat);
    if (run) run.drumG = g; // (so that the slider in Settings can be heard as it moves)
  }

  // The piano: the instrument and the comping of the Song Practice app. The same Salamander grand piano samples
  // (every third semitone, the notes between by playing one faster or slower), the same voicing (the chord's four
  // notes close together from the octave below middle C, in a random inversion), and the same rhythm: every chord is
  // struck where it starts, for a beat, and in four bars out of ten with one chord in them an extra short stab falls
  // on the "and" of beat 1, 2 or 3, one time in five swung late.
  const piano = window.RP.samples.piano(getCtx, { base: 'https://tonejs.github.io/audio/salamander/', from: 48, to: 81 }), pianoLoad = () => piano.ready(), pianoNote = piano.strike;
  function voicing(ch) {
    let notes = ch.type.iv.map((iv) => 48 + ch.root + iv);
    for (let k = Math.floor(Math.random() * 3); k > 0; k--) notes.push(notes.shift() + 12);
    return notes;
  }
  // Bar n of the run (counted through the rounds): its chords, struck.
  function compBar(n) {
    const r = run, b = n % BARS, at = r.comp.from + n * 4 * r.spb, a = chordOn(b * 4), z = chordOn(b * 4 + 2), two = z.key !== a.key;
    const stab = (ch, beat, dur) => { const vel = (0.45 + Math.random() * 0.35) * prefs.pianoVol / 100; voicing(ch).forEach((m) => pianoNote(r.bus, r.comp.keys, m, at + beat * r.spb, dur, vel)); };
    stab(a, 0, r.spb);
    if (two) stab(z, 2, r.spb);
    else if (Math.random() < 0.4) stab(a, Math.floor(Math.random() * 3) + (Math.random() < 0.2 ? 2.67 : 2) / 4, r.spb / 2);
  }

  /* ---------------- sound in: the USB input ---------------- */

  // (How it is found and opened, and the level bar: usb.js)
  const usb = window.RP.usb.input({
    ctx: getCtx, any: ANY_INPUT,
    show(label, on) {
      const bad = !on && label !== 'Connect USB';
      $('input-label').textContent = label;
      $('input').title = label;
      $('input').classList.toggle('on', on);
      $('input').classList.toggle('bad', bad);
      if (bad) toast(label === 'Allow the mic' ? 'Changes needs permission to use the microphone input.' : label + '.'); // the icon alone does not say why
    },
    listen(rate) {
      const listener = window.RP.analysis.liveListener(rate, 0.5, dropped, { get pairs() { return !!run && dsTog(); } });
      return (d, t, peak) => {
        if (run && run.rt) { const k = Math.floor(t * 2); run.lvl[k] = Math.max(run.lvl[k] || 0, peak); } // the input's loudest moment in each half second (see inputNote)
        listener.push(d, t).forEach(heard);
      };
    },
    unplugged() { if (run && run.rt) stop(); }, // (Stepped waits for it to be plugged in again)
  }), connect = usb.connect;

  /* ---------------- wiring ---------------- */

  $('input').onclick = connect;
  $('back').onclick = () => history.back();
  // The Stepped keyboard: the seven letters, and four keys that act on the next letter only: ♭ and ♯, and ↓ and ↑.
  // The keyboard is one octave of a piano, C to B (a black key carries both its names). A key is
  // played in the octave that is right, with no octave to choose. Where the exercise wants one pitch and
  // no other (Top to bottom's next chord tone, a called pitch) and the letter is that note, it is that pitch; an
  // approach to a called pitch is the one next to it; anything else is the octave nearest the note before it (the
  // first note: near G2), so a half step, a scale step and a climb all come out as written.
  let kbdLast = null;
  const KBD_LEAP = 12; // a tap takes a right octave over the nearest one only this near the note before (an octave: nearer than that there may be no right one, at the ends of the range)
  const kbdPos = () => (run.rt && cur.q ? Math.max(0, Math.min(BARS * 4 - 1, askGap() * Math.round((getCtx().currentTime - run.start) / run.spb / askGap()))) : run.pos); // the beat a tap is for
  // The one pitch the beat now waiting wants, or null when any octave will do.
  function kbdWant() {
    const i = run.pos, b = i >> 2;
    if (written()) return written()[i];
    if (cur.q) { const q = cur.q[kbdPos()]; return q ? q.midi : null; }
    if (opt().fill || opt().aim || opt().any) return null; // (see fillWant and aimWant, below; Any chord tones wants no one note)
    if (opt().zig) return zigFor(i, run.bars).want;
    if (run.ex.sweep) { let prev = null; for (let j = i - 1; j >= 0 && !prev; j--) { const n = run.bars[j >> 2].notes[j & 3]; if (n && !n.rest) prev = n; } return prev ? sweepNext(prev.midi, prev.dir, chordOn(i))[0] : sweepPath()[i].midi; }
    if (run.ex.updown) return clWant(i).want;
    return (i & 3) === 0 && callM[b] !== undefined ? callM[b] : null;
  }
  // Written: Play, beside Start, sounds the line as it stands (28 Dec 2026, the player's ask: to hear what it should
  // sound like), one note a beat at the page's tempo, a rest silent, with the cursor on the beat. The line is played
  // on the piano two octaves up (HEAR_UP: a high key, which a phone's speaker gives clearly and which sits over the
  // chords), with the drum loop and the piano's chords under it as in Music, at the volumes set in Settings. With no
  // piano within 5 seconds (no connection the first time) the line is a saw wave at its own pitch, over the drums.
  // A second tap stops it, as does anything that draws the bars again (Start, New line, another page) or Back.
  const HEAR_UP = 24;
  let hear = null;
  function hearStop() {
    if (!hear) return;
    hear.nodes.forEach((o) => { try { o.stop(); } catch (e) { /* not started yet, or over */ } }); hear.timers.forEach(clearTimeout);
    try { hear.bus.disconnect(); } catch (e) { /* never connected */ } // (the piano's notes and the drums go silent with it)
    hear = null; if (!run) markNow(-1); $('hear').textContent = 'Play';
  }
  async function hearLine() {
    if (hear) { hearStop(); return; }
    const l = written();
    if (run || !l) return;
    const c = getCtx(), tempo = +prefs.tempo || 80, spb = 60 / tempo, me = hear = { nodes: [], timers: [], bus: c.createGain() };
    if (c.state === 'suspended') c.resume();
    me.bus.connect(c.destination); $('hear').textContent = 'Stop';
    let loop = null;
    if (LOOPS[tempo]) { try { loop = await drumLoop(tempo); } catch (e) { /* the line and the chords alone */ } }
    const keys = await Promise.race([pianoLoad().catch(() => null), new Promise((r) => setTimeout(() => r(null), 5000))]);
    if (hear !== me || run) { if (hear === me) hearStop(); return; } // (stopped, or a run started, while it was loading)
    const t0 = c.currentTime + 0.15, end = t0 + l.length * spb;
    if (loop) drums(me.bus, loop, tempo, t0, end, 0);
    if (keys) for (let b = 0; b * 4 < l.length; b++) { // the chords: each struck where it starts, for a beat
      const a = chordOn(b * 4), z = chordOn(b * 4 + 2), vel = 0.45 * prefs.pianoVol / 100;
      voicing(a).forEach((m) => pianoNote(me.bus, keys, m, t0 + b * 4 * spb, spb, vel));
      if (z.key !== a.key) voicing(z).forEach((m) => pianoNote(me.bus, keys, m, t0 + (b * 4 + 2) * spb, spb, vel));
    }
    l.forEach((m, i) => {
      const t = t0 + i * spb;
      me.timers.push(setTimeout(() => markNow(i), (t - c.currentTime) * 1000));
      if (m === null) return;
      if (keys) { pianoNote(me.bus, keys, m + HEAR_UP, t, spb * 0.8, 1); return; }
      const o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(), hz = 440 * Math.pow(2, (m - 69) / 12), len = Math.min(spb * 0.95, 1.2);
      o.type = 'sawtooth'; o.frequency.value = hz; f.type = 'lowpass'; f.frequency.value = Math.max(700, hz * 6); f.Q.value = 0.7;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.012); g.gain.exponentialRampToValueAtTime(0.18, t + len * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      o.connect(f); f.connect(g); g.connect(me.bus); o.start(t); o.stop(t + len + 0.02);
      me.nodes.push(o);
    });
    me.timers.push(setTimeout(hearStop, (end - c.currentTime) * 1000 + 100));
  }
  function beep(midi) { // the note, an octave up so that a phone's speaker can sound it
    const c = getCtx(), o = c.createOscillator(), g = c.createGain(), t = c.currentTime;
    o.type = 'triangle'; o.frequency.value = 440 * Math.pow(2, (midi + 12 - 69) / 12);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 0.4);
  }
  document.querySelectorAll('#kbd .key').forEach((b) => {
    b.onclick = () => {
      if (!run || (run.rt && !cur.names)) { toast('Tap Start, then the notes.'); return; }
      const pc = +b.dataset.pc, all = []; let ok = null, best = []; // (ok: the octaves that would be right, when the beat has a say in it; best: those of them to take first)
      for (let m = LOW; m <= HIGH; m++) if (m % 12 === pc) all.push(m);
      if (!written() && (run.ex.updown || opt().fill || opt().aim)) { const w = opt().fill ? fillWant(kbdPos()) : opt().aim ? aimWant(run.pos) : clWant(run.pos), fit = all.filter((m) => (w.key || w.ok)(m)); if (opt().aim && (run.pos & 3) === 2) { const [a, m] = run.bars[run.pos >> 2].notes, can = (f) => (a && m ? fit.filter(f) : []), near = can((c) => aimFits(a.midi, m.midi, c)), far = near.length || !m || !m.kb ? near : can((c) => aimOcts(m.midi).some((x) => aimFits(a.midi, x, c))); best = [near, far]; } /* (beat 3: an octave with beat 2 inside it, or one that beat 2, if tapped, can be moved into) */ if (fit.length) ok = fit; } // (a start or its half step: the octave that is in range)
      if (!written() && opt().zig) { const fit = all.filter((m) => zigFor(run.pos, run.bars).oks.includes(m)); if (fit.length) ok = fit; } // (zigzag: the octave that fits, when a beat has more than one right note)
      let want = null, land; try { want = kbdWant(); land = (run.pos & 3) === 3 ? callM[(run.pos >> 2) + 1] : undefined; } catch (e) { /* no pitch to go by: the nearest octave */ }
      // The note the tap is heard as: of the octaves right for this beat, the one nearest the note before it on the page;
      // with none right, the nearest octave. Approach notes' beat 3 first takes an octave that keeps beat 2 between, but only
      // within an octave of the note before (KBD_LEAP): before 1 Jan 2027 it went as far as it took to save beat 2, so an F
      // after an E♭ could land an octave and more away and move the tapped E♭ with it. Now the near F is taken and beat 2 is
      // marked as not between.
      let before = null; if (!run.rt) for (let j = run.pos - 1; j >= 0 && before === null; j--) { const n = run.bars[j >> 2].notes[j & 3]; if (n && !n.rest && typeof n.midi === 'number') before = n.midi; }
      const ref = land !== undefined ? land : before !== null ? before : kbdLast === null ? 43 : kbdLast; // (an approach to a called pitch sits next to that pitch)
      const nearest = (l) => l.reduce((best, m) => (Math.abs(m - ref) < Math.abs(best - ref) || (Math.abs(m - ref) === Math.abs(best - ref) && m > best) ? m : best), l[0]);
      const close = (l) => (l || []).filter((m) => Math.abs(m - ref) <= KBD_LEAP || (before === null && land === undefined)); // (the first note of a run: any right octave)
      const right = best.map(close).find((l) => l.length) || ok || []; // (an octave right for this beat by itself, however far: else a tap could have no right note. What no longer happens is giving up the near right one to save the beat before)
      const midi = want !== null && want % 12 === pc ? want : right.length ? nearest(right) : nearest(all);
      kbdLast = midi;
      beep(midi);
      heard({ t: getCtx().currentTime + (run.rt ? latency : 0), midi, kb: 1 }); // (a tap has no input delay)
    };
  });
  // Settings: the two Music volumes.
  [['vol-drums', 'drumVol'], ['vol-piano', 'pianoVol']].forEach(([id, pref]) => {
    const inp = $(id), show = () => { $(id + '-n').textContent = prefs[pref] + '%'; };
    inp.value = prefs[pref]; show();
    inp.oninput = () => { prefs[pref] = +inp.value; save('tracker-prefs', prefs); show(); if (pref === 'drumVol' && run && run.drumG) run.drumG.gain.value = prefs.drumVol / 100; };
  });
  $('song-filter').oninput = () => { renderSongs(); $('tunes').scrollTop = 0; };
  $('song-filter').onkeydown = (e) => { if (e.key === 'Enter') e.target.blur(); }; // (puts the phone's keyboard away)
  $('progress-btn').onclick = openProgress;
  $('progress-back').onclick = () => history.back();
  $('progress-close').onclick = () => history.go(-pstack.length);
  let afterBack = null; // (a step to take once the Back just asked for has happened: see freeDrill)
  window.addEventListener('popstate', (e) => { hearStop(); setTimeout(() => { const g = afterBack; afterBack = null; if (g) g(); }, 0); if (!$('progress').hidden) { pstack.length = (e.state && e.state.progress) || 0; if (pstack.length) renderProgress(); else $('progress').hidden = true; } else if (!$('report').hidden) $('report').hidden = true; else if (!$('fb').hidden) $('fb').hidden = true; else if (!$('backup').hidden) $('backup').hidden = true; else if (!$('info').hidden) $('info').hidden = true; else if (cur && (cur.names || cur.quiz)) { pstack = (cur.names || cur.quiz).back; closeChord(); $('progress').hidden = false; renderProgress(); } else if (cur && cur.ret) { const r = cur.ret; stop(); openTune(r.t, r.k); } else if (cur) closeChord(); else if (homeTune) { homeTune = null; renderHome(); $('tunes').scrollTop = homeAt; } }); // (ret: an exercise opened from a tune's report goes back to the tune)
  $('go').onclick = () => (run ? stop(true) : start());
  $('report-btn').onclick = () => { const s = cur && sessionsOf(cur.key).slice(-1)[0]; if (s) showReport(s); };
  $('restart').onclick = () => { if (endRun()) { say(''); start(); } };
  $('undo').onclick = backspace;
  const reDeal = () => { whyHere(); buildBars(); whyHere(); say(''); $('score').hidden = true; renderPrefs(); }; // (whyHere again: drawing a written line marks it as seen)
  $('written').onclick = () => { if (run || !canWrite()) return; cur.wOn = !cur.wOn; reDeal(); };
  $('fix').onclick = () => { if (run || !canFix()) return; prefs.fix = !prefs.fix; save('tracker-prefs', prefs); whyHere(); say(''); renderPrefs(); };
  $('tri').onclick = () => { if (run || !canTri()) return; prefs.tri = !prefs.tri; save('tracker-prefs', prefs); cur.aimRep = false; cur.aimMiss = null; cur.w = null; newLine(); reDeal(); }; // (a new line: the start note or the numbers have to be of the chords as they now are)
  $('carry').onclick = fixSkip;
  $('pause').onclick = () => (run && run.paused ? resume() : pause());
  $('hear').onclick = hearLine;
  $('new-line').onclick = () => { if (run || !canWrite()) return; if (!cur.wNew) newLine(); reDeal(); }; // (one already dealt, after a pass, is shown first)
  document.querySelectorAll('#grid-view button').forEach((b) => {
    b.onclick = () => {
      prefs.view = b.dataset.v; save('tracker-prefs', prefs);
      const asBars = prefs.view === 'bars'; // (works after the run too: both pictures are already drawn)
      $('tone-grid').hidden = asBars; $('bar-grid').hidden = !asBars; viewButtons(asBars);
    };
  });
  $('show-notes').onclick = () => { if (!cur) return; history.pushState({ fb: 1 }, ''); $('fb').hidden = false; fingerboards(); $('fb-body').scrollTop = 0; };
  // An example line for the picker, drawn like the bars. 'C2:1 D2:any ...': note, then what it is (a degree, the
  // half-step approach, or "any" for a free beat, which is drawn white). Bars are split by ' | '.
  function demo(text) {
    const box = el('div', 'demo');
    text.split(' | ').forEach((bar) => {
      const notes = bar.split(' '), d = el('div', 'demo-bar');
      d.style.flex = notes.length;
      notes.forEach((n) => {
        const [note, what] = n.split(':'), c = el('div', 'demo-note' + (what === 'any' ? ' any' : ''));
        c.append(el('i', '', what), el('b', '', note.slice(0, -1)), el('small', '', note.slice(-1)));
        d.append(c);
      });
      box.append(d);
    });
    return box;
  }
  $('report-close').onclick = $('info-close').onclick = $('backup-close').onclick = $('fb-close').onclick = () => history.back();

  // Backup. Everything the app keeps (sessions, exercises, settings, the learned delay) goes into one small text file,
  // shared through the phone's share sheet or saved as a download. Importing a file replaces what is on this device.
  const KEPT = ['tracker-free', 'tracker-progress', 'tracker-prefs', 'tracker-latency', 'tracker-time', 'tracker-log', 'tracker-sessions', 'tracker-work', 'tracker-levels', 'tracker-sweep', 'tracker-tests', 'tracker-focus', 'tracker-ex', 'tracker-notes', 'tracker-tones'];
  const backupSay = (text, bad) => { $('backup-msg').textContent = text; $('backup-msg').className = bad ? 'bad' : ''; };
  function backupFile() {
    const data = {};
    KEPT.forEach((k) => { const v = localStorage.getItem(k); if (v !== null) data[k] = v; });
    const now = new Date(), day = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
    return new File([JSON.stringify({ app: 'practice-tracker', version: 1, saved: now.toISOString(), data })], 'changes-backup-' + day + '.txt', { type: 'text/plain' });
  }
  function backupDone(how) {
    save('tracker-backup', new Date().toISOString());
    backupSay(how);
    renderBackup();
  }
  function renderBackup() {
    const tt = $('test-tempos'); tt.textContent = ''; // Settings: each tune's test tempo, to move by hand
    tt.hidden = tt.previousElementSibling.hidden = tt.previousElementSibling.previousElementSibling.hidden = EXLIST; // (the daily test is on hold)
    (EXLIST ? [] : focusTunes()).forEach((o) => {
      const F = fOf(o.key), sel = el('select', 'lv-goal'), row = el('label', 'lv-goal-row');
      FSTAGES.forEach((x) => { const op = el('option', '', x === 's' ? 'Stepped' : x); op.value = x; if (x === F.stage) op.selected = true; sel.append(op); });
      sel.onchange = () => { F.stage = sel.value; F.since = Date.now(); save('tracker-focus', fstate); renderHome(); };
      row.append(el('span', '', tname(o.t, o.k)), sel); row.firstChild.style.flex = '1'; tt.append(row);
    });
    const last = load('tracker-backup', null);
    $('backup-last').textContent = last ? 'Last export from this device: ' + new Date(last).toLocaleString() + '.' : 'No export from this device yet.';
  }
  function download(file) {
    const a = el('a'), url = URL.createObjectURL(file);
    a.href = url; a.download = file.name;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    backupDone('Saved ' + file.name + ' to your downloads.');
  }
  $('backup-btn').onclick = () => { history.pushState({ backup: 1 }, ''); backupSay(''); renderBackup(); renderPrefs(); $('backup').hidden = false; };
  $('backup-share').onclick = async () => {
    const file = backupFile();
    if (!navigator.canShare || !navigator.canShare({ files: [file] })) return download(file);
    try { await navigator.share({ files: [file], title: 'Changes backup' }); backupDone('Shared ' + file.name + '.'); }
    catch (e) { if (!e || e.name !== 'AbortError') download(file); }
  };
  $('backup-save').onclick = () => download(backupFile());
  $('backup-import').onclick = () => { $('backup-pick').value = ''; $('backup-pick').click(); };
  $('backup-pick').onchange = async () => {
    const file = $('backup-pick').files[0];
    if (!file) return;
    let got = null;
    try { got = JSON.parse(await file.text()); } catch (e) { /* not a backup */ }
    if (!got || got.app !== 'practice-tracker' || !got.data || typeof got.data !== 'object') return backupSay('That file is not a Changes backup.', true);
    const when = got.saved ? new Date(got.saved).toLocaleString() : 'an unknown date';
    if (!window.confirm('Replace everything on this device with the backup from ' + when + '? This cannot be undone.')) return;
    KEPT.forEach((k) => { if (typeof got.data[k] === 'string') localStorage.setItem(k, got.data[k]); else localStorage.removeItem(k); });
    location.reload();
  };
  // Start fresh: sessions, exercises and the history go; settings and the learned latency stay.
  $('listen-check').onclick = () => { location.href = 'tools/listen-test.html'; }; // (a page of its own: leaving this one lets go of the input, so the check can open it)
  $('reset').onclick = () => {
    if (!window.confirm('Clear all your progress? Every session, exercise and practice day on this device will be erased. This cannot be undone.')) return;
    ['tracker-progress', 'tracker-sessions', 'tracker-work', 'tracker-log', 'tracker-time', 'tracker-levels', 'tracker-sweep', 'tracker-tests', 'tracker-focus', 'tracker-ex', 'tracker-notes', 'tracker-tones', 'tracker-free'].forEach((k) => localStorage.removeItem(k));
    location.reload();
  };
  // The (i) button: on the home page how the app works, and on a page what is played there.
  $('info-btn').onclick = () => {
    const ex = !!cur;
    history.pushState({ info: 1 }, '');
    $('info-title').textContent = !ex ? 'How it works' : cur.fp ? 'Free play' : cur.tex && exDef(cur.tex.id) ? exDef(cur.tex.id).name : exercise().label; // (an exercise of the list has its own name: 1 and 3, Walking and Approach notes are all the Top to bottom exercise underneath)
    $('info-list').hidden = ex || FOCUS; $('info-ex').hidden = !ex && !FOCUS;
    if (!ex && EXLIST) { // the exercise list
      const box = $('info-ex'); box.textContent = ''; box.hidden = false; beatInfo(box); // (shown first, so that its width is known to the examples)
      box.append(el('h3', '', 'The song list'), el('p', '', 'Every song by name, with its key. The box at the top filters them by name. The pin on the right keeps a song at the top of the list; tap it again to let go.'),
        el('p', '', 'The first few are the app\u2019s own. The rest come from your songbook in Google Drive: the button at the end of the list opens it, and Update brings in what you changed there, such as chords edited in MuseScore. They are kept on this device, so they also open without a connection. The exercises are in 4/4 so far, with two chords a bar at most, on beats 1 and 3.'));
      box.append(el('h3', '', 'Tunes and exercises'), el('p', '', 'Each tune has a list of exercises played through its whole chorus, one for each part of the bar, easiest first. Landmarks: choose beat 1. Bridge: choose beat 2, with beats 1 and 3 written. Ways in: beat 4 into the next beat 1, by the way the app names. Run-up: beats 3 and 4 into it from one side. Enclosing: beats 3 and 4 into it from both sides. In Landmarks the arrow on the staff says whether the note that goes there is above or below the one before it. In Ways in, Run-up and Enclosing a small triangle under a beat, ▲ or ▼, is the way the line moves from that note to the next. Free play puts it all together. The goal is every exercise on a tune passed at ' + EXSTAGES[EXSTAGES.length - 1] + '.'),
        el('h3', '', 'Tempos'), el('p', '', 'Each exercise has seven tempos: Stepped, then 60, 80, 100, 120, 140 and 160. One run at ' + F_PCT + ' of the notes passes a tempo, and opens the next one. In Stepped a note counts only if it was right the first time. Stepped and 60 are always open on every exercise, so you can try something else when one is stuck; 80 and up on an exercise open when the one before it is passed at any tempo. Two runs in a row under ' + F_PCT + ' at a tempo: the app suggests the one below.'),
        el('h3', '', 'Fresh'), el('p', '', 'Each tempo shows its best score and when you last passed it. Green: passed in the last ' + FRESH + ' days. Amber: in the last ' + FADING + '. Grey: longer ago, so play it again to see whether it has stayed.'),
        el('h3', '', 'Chords you miss'), el('p', '', 'The Progress page lists the chords whose 3, 5 or 7 you have missed, and has a short quiz on any chord: one note a bar, asked by number, in random order, with other chords mixed in. Answer on your bass, or on the keys on the screen with nothing plugged in.'),
        el('h3', '', 'On hold'), el('p', '', 'Up the chord, down the scale, the masters\u2019 patterns, the daily test and its drills, the levels, and the masters\u2019 cells are put away for now. What you did on them is kept.'));
    } else if (!ex && FOCUS) { // Top to bottom first: the method
      const box = $('info-ex'); box.textContent = '';
      box.append(el('h3', '', 'Top to bottom'), el('p', '', 'One note a beat through the whole range, F1 to your top note and back, each note the next chord tone up or down of the chord on that beat. Each note shows which chord tone it is (1, 3, 5, 7) once you play it.'),
        el('h3', '', 'The daily test'), el('p', '', 'Each tune has one test a day: Top to bottom through its chorus, cold, from a start note picked for the day (so the line is never the same tune twice). Only the first full run of the day at the test\u2019s tempo counts. It is scored by notes: ' + F_PCT + ' passes. In Stepped a note counts only if it was right the first time. In Real-Time a note more than half a semitone out reads as another note, so it is missed; your in-tune share is shown but does not decide a pass.'),
        el('p', '', 'The test starts in Stepped and moves up a tempo (60, 80, up to 160) after ' + F_RUN + ' passes in a row. Two misses in a row bring it down one, to play it right there first.'),
        el('h3', '', 'Drills'), el('p', '', 'Every miss is put down to a spot: a miss on the first note of a chord is the change into it (with a ii–V–I taken whole), and one inside a chord is that chord. A spot missed in your first test, and after that in ' + F_TWICE + ' of your last ' + F_LOOK + ' tests, becomes a drill: Called tones on just those chords, with rests on beats 2 and 3. The app calls a chord tone for beat 1 of each bar, you wait two beats, and beat 4 is an approach note into the next called tone, so you learn where each chord tone is. ' + CLEAN + ' clean runs in a row do a drill for the day: a run is clean with one miss at most, and a note played in a rest is a miss. It closes when the test is clean there ' + F_RUN + ' times running. Up to ' + F_SPOTS + ' are open on a tune, and they open only after that day\u2019s test.'),
        el('h3', '', 'On hold'), el('p', '', 'Levels, the masters\u2019 cells and the other exercises are put away for now. What you did on them is kept.'));
    }
    if (ex) {
      const e = exercise(), box = $('info-ex'), w = cur.work;
      box.textContent = '';
      if (w) { const tu = tuneOf(w.key); box.append(el('h3', '', 'Why this one'), el('p', '', tname(tu.t, tu.k) + ': ' + wText(w)[1] + ' So the exercise is ' + drillName(w) + '. It stays on the tune until ' + wText(w)[2] + ' reaches ' + pct(goalOf(w)) + ' on three days running (each day\'s first session on the tune).')); }
      box.append(el('h3', '', 'What to play'));
      { const E = cur.tex && exDef(cur.tex.id); if (E && E.line) { box.append(el('p', '', E.line)); if (E.demo) box.append(demoOf(E, Math.min(346, (box.clientWidth || 346) - 8))); } } // (what the exercise's card said, and its example with the caption)
      if (cur.tune) box.append(el('p', '', 'This is one chorus of ' + cur.name + ': ' + BARS + ' bars, the chords written above them.' + (cur.half.some(Boolean) ? ' A bar with two chords changes on beat 3: beats 1 and 2 are notes of the first chord, beats 3 and 4 notes of the second.' : '') + ' Every beat uses the chord it is on. Nothing is passed or failed on a tune: every note is kept, and the report after each session is how you tell whether you are getting better at it.'));
      else if (cur.prog && !cur.tex && !cur.names && !cur.fp) box.append(el('p', '', 'On a progression every bar is on its own chord, written above the bar: ' + cur.prog.map((c) => c.name).join(', ') + ', four times over. What follows is the exercise as it is on one chord; here each bar uses the notes of its own chord.' + (e.join && !e.called ? ' The starting notes move round one step each line (1 3 5 7, then 3 5 7 1, and so on), so every chord gets every starting note.' : '')));
      if (cur.quiz && cur.quiz.part) box.append(el('p', '', 'A passage: ' + exDef(cur.tex.id).name + ' on ' + cur.name + ', the bars you chose, played round' + '.'));
      else if (cur.quiz) box.append(el('p', '', 'A custom quiz: ' + exDef(cur.tex.id).name + (cur.quiz.moves ? ' on ' + movesName(cur.quiz.moves) + ', ' + movesLen(cur.quiz.moves) + ', made from the chords you ticked' : ' on the chords you ticked, one a bar') + (cur.quiz.vary ? ', in a new order each run' : '') + '.'));
      const X = cur.tex && exDef(cur.tex.id);
      box.append(el('p', '', (X && X.play) || (cur.q && customPlay()) || e.play));
      if (oneKind(e)) box.append(el('p', '', 'Here beat 4 has to be ' + (opt().ap === 'd' ? 'the fifth above the note that starts the next bar (marked V). The fifth is kept in the scale: where a perfect fifth would be a note outside it, the flat fifth is the one to play (into the D of B♭7 from Fm7 it is A♭, not A)' : 'a ' + AP[opt().ap] + ' above or below the note that starts the next bar (marked ' + AP_MARK[opt().ap] + ')') + ': the other approaches are not taken. The grid has one square for each of the four notes, and every landing adds a mark: four on each.'));
      if (opt().free) box.append(el('p', '', 'Here it is played as Walking: beat 1 is any chord tone, beat 2 anything, beat 3 any chord tone, and beat 4 leads into whatever note you play next. Only beat 3 scores, as before: put each of the four chord tones on beat 3 four times.'));
      if (opt().rest) box.append(el('p', '', 'Spread the called notes over your whole range, F1 to your top note (in Settings). When a note is called again, play it in another octave: the same pitch again does not count, until that note has been played in two octaves. Above the top note is wrong.'));
      if (opt().rest) box.append(el('p', '', 'Here, in a drill, beats 2 and 3 are rests: play the called note on beat 1, wait two beats, then the approach note on beat 4 into the next called note. The rests are time to find it. A note heard on a rest (a string ringing on, say) is shown grey and costs nothing.'));
      if (opt().noRoot) box.append(el('p', '', 'Here beat 1 may not be the root: start every bar on the 3, the 5 or the 7.'));
      if (opt().oct) box.append(el('p', '', 'Here the app calls the exact pitch, not only the chord tone: G3 means that G and no other. The calls move between the low, the middle and the high part of the range you play in, so the line has to travel to get there. A half step or a scale step has to lead to that very pitch; the fifth can be in any octave.'));
      if (opt().tone !== undefined) box.append(el('p', '', 'Here the app calls the note you have not been using nearly every time its chord comes round.'));
      if (opt().pitch) box.append(el('p', '', 'Here the pitch is ' + noteName(opt().pitch) + '.'));
      if (canWrite()) box.append(el('h3', '', 'Written'), el('p', '', 'The Written button writes in every note you have to play, so you can play without working the notes out. Play each one in the octave written: every note counts, and any other is wrong. After a slip, carry on with the page. After a run under ' + F_PCT + ' the same line stays; after one at ' + F_PCT + ' you get a new one, and New line changes it any time. Every tempo is open, and it is practice: it does not pass one. Turn Written off to hide the notes and find the same line yourself. That is practice too; the next new line counts.'));
      if (canFix()) box.append(el('h3', '', 'Fix mistakes'), el('p', '', 'With this on, a miss is put right where it happened. The run stops, goes back a bar and, in Real-Time, counts you in again. The notes you played right on the way to the miss are written in, in grey. Get it right and it carries on without stopping. Miss it again and the note is shown, and you play those two bars right ' + FIX_N + ' times in a row, the last time with the note hidden. A right note that is out of tune does not stop you. If the app misheard you, tap Carry on. It is practice, so there is no score, and every tempo is open, passed or not. To pass a tempo, turn it off and play straight through.'));
      if (X && X.wheels) box.append(el('h3', '', 'Training wheels'), el('p', '', X.wheels));
      if (X && X.why) box.append(el('h3', '', 'Why'), el('p', '', X.why));
      else if (e.sweep) box.append(el('h3', '', 'Why'), el('p', '', 'The masters walk in every register and move between them on purpose (Blanton\u2019s low octave for support, Brown climbing over the IV in bars 5 to 8, Carter peaking and dropping): this makes the chord tones known everywhere on the neck. The sweep itself is a technical drill, not a documented habit of theirs.'));
      { const cc = opt().cell && CELLS.find((x) => x.id === opt().cell); if (cc) box.append(el('h3', '', cc.name + ' (' + cc.who + ')'), el('p', '', cc.where + ' Here: ' + cc.ex + '.'), el('p', 'cap', 'Source: ' + cc.src)); }
      if (e.demo) box.append(el('p', 'cap', e.cap || 'Example in C△7:'), demo(e.demo));
      { const E = cur.tex && exDef(cur.tex.id); if (E && E.src) box.append(el('h3', '', E.name + ' (' + E.who + ')'), el('p', '', E.degs + ' on every chord.'), el('p', 'cap', 'Source: ' + E.src)); }
      if (cur.fp) {
        box.append(el('h3', '', 'Points'));
        FREE_TABLE.forEach(([h, l]) => { box.append(el('p', '', h)); const u = el('ul'); l.forEach((t) => u.append(el('li', '', t))); box.append(u); });
        box.append(el('h3', '', 'Why'), el('p', '', 'The masters put chord tones on beats 1 and 3 most of the time but not always: on beat 3 of Red Mitchell\u2019s \u201cUp Blues\u201d about half are strict chord tones, and over four in five once 6ths and 9ths are counted. Paul Chambers comes into a new chord by a half step or a whole step about equally often, and the leap of a fifth is a standard approach (Friedland). The weights themselves (0.75, 0.5, the points for range) are this app\u2019s own guess, not from a source.'));
      }
      else if (cur.tex) { if (exDef(cur.tex.id).aim && !exDef(cur.tex.id).m) box.append(el('h3', '', 'What each beat takes'), ...[['Beat 1', 'the number asked, in any octave.'], ['Beat 2', 'any note between beats 1 and 3, or any chord tone. It earns nothing, but any other note, or none, costs a note.'], ['Beat 3', 'any chord tone of its chord. The next beat 1 itself, when the chord has it, counts half (purple). A note outside the chord is taken only a whole step from the next beat 1, when beat 4 is then the half step between them (marked W).'], ['Beat 4', 'a half step above or below the next beat 1, a whole step above it (marked W), or the fifth above it (marked V).'], ['Not taken', 'a whole step below on beat 4, any other leap into the next bar, or a note outside the chord on beat 3 that does not run in. The masters play these too, but less often.'], ['Where the rules come from', 'a count of 7,214 bars of walking lines by 25 players (Chambers, Brown, Red Mitchell, McBride, Sam Jones and others). Beat 3 is a chord tone in 66% of their bars; whole step then half step from one side is their commonest way in (18%); beat 4 is a half step in 54%, a whole step above in 17% and a fourth or fifth away in 15%. These rules take 75% of their beat 3s and most of their beat 4s. On beat 1 they play the 1 in 64% of bars, the 5 in 15%, the 3 in 9% and the 7 in 2%: beat 1 is dealt that way.']].map(([b, t]) => { const p = el('p', ''); p.append(el('b', '', b + ': '), t); return p; }));
        box.append(el('h3', '', 'Passing'), el('p', '', 'One run at ' + F_PCT + ' of the notes passes this tempo and ' + (cur.quiz ? 'moves the next run up a tempo. Every tempo is open, and it does not count for the exercise on a tune. What you miss goes into Chords to learn on the Progress page.' : 'opens the next one up.') + ' The right note 50 to 75 cents out of tune (orange) counts half.' + (exDef(cur.tex.id).half ? ' A note on a rest costs a note.' : exDef(cur.tex.id).count ? ' ' + exDef(cur.tex.id).count : exDef(cur.tex.id).aim ? ' Beats 1, 3 and 4 are the notes counted.' : exDef(cur.tex.id).fill ? ' Beats 1, 3 and 4 are the notes counted.' : ''))); }
      else if (cur.q) box.append(el('h3', '', 'Passing'), el('p', '', F_PCT + ' of the notes' + (opt().fill ? ', counted on beats 1, 3 and 4 (beat 2 cannot be wrong, but leaving it out costs a note)' : '') + '. A pass moves the next run up a tempo. Every tempo is open. In Stepped take as long as you need, but only the first try counts. What you miss goes into Chords to learn on the Progress page.'));
      else if (cur.names) box.append(el('h3', '', 'Passing'), el('p', '', 'One miss at most in a run. A pass moves the next run up a tempo, which leaves less time to find each note. Every tempo is open. In Stepped take as long as you need, but only the first try counts.'));
      else if (cur.focus) box.append(el('h3', '', 'Passing'), el('p', '', (cur.focus.kind === 'test' ? '' + F_PCT + ' of the notes. The test counts once a day, its first full run at the test\u2019s tempo.' : 'One miss at most in a run. ' + CLEAN + ' clean runs in a row do the drill for today, at the test\u2019s tempo or faster.')));
      else if (!cur.tune) box.append(el('h3', '', 'Passing'), el('p', '', 'A pass is ' + passOf(e) + ' of ' + maxOf(e) + (marks(e) ? ' marks' : e.pitch ? '' : ' bars') + ', in Real-Time (Stepped is for study, on your instrument or on the keyboard under the bars, and never counts)' + (e.walk ? ', in any one of the four rounds' : '') + '. One pass does the exercise for today. Whether it worked is decided on the tune, not here.'));
    }
    $('info').hidden = false;
    $('info-list').scrollTop = $('info-ex').scrollTop = 0;
  };
  document.querySelectorAll('.seg button').forEach((b) => {
    b.onclick = () => {
      const pref = b.parentElement.dataset.pref;
      prefs[pref] = b.dataset.v; save('tracker-prefs', prefs);
      musicTempo();
      renderPrefs();
      if (pref === 'top') renderHome();
    };
  });
  document.addEventListener('visibilitychange', () => (document.hidden ? leave() : back()));
  $('build').textContent = 'Version ' + BUILD;
  // A new version: when the app comes back on screen with its files changed on the server, load them. An installed
  // app can sit open for days, and would otherwise keep running the version it was opened with.
  const FILES = ['index.html', 'styles.css', 'app.js', 'listen.js', 'score.js', 'songbook.js', 'chart.js', 'usb.js', 'samples.js'];
  const latest = () => Promise.all(FILES.map((f) => fetch(f, { cache: 'no-cache' }).then((r) => (r.ok ? r.text() : Promise.reject())))).then((t) => t.join('')).catch(() => null);
  let loaded = null;
  latest().then((t) => { loaded = t; });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden || run || !loaded) return;
    latest().then((t) => { if (t && t !== loaded && !run) location.reload(); });
  });
  // The browser only lets sound run after a touch.
  document.addEventListener('pointerdown', () => { if (ctx && ctx.state === 'suspended') ctx.resume(); });

  if (navigator.mediaDevices) {
    navigator.mediaDevices.addEventListener('devicechange', () => { if (usb.now() || $('input-label').textContent !== 'Connect USB') connect(); });
    // Already allowed on an earlier visit: connect straight away.
    if (navigator.permissions) navigator.permissions.query({ name: 'microphone' }).then((p) => { if (p.state === 'granted') connect(); }).catch(() => {});
  }
  if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));

  if (SIM) window.sim = { openProg, heard, now: () => getCtx().currentTime, run: () => run, cur: () => cur, calls: () => calls };
  if (history.state) history.replaceState(null, '');
  sbMake();
  renderHome();
  comeBack();
  usb.meter($('level'));
})();
