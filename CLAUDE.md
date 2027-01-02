# Changes

The app is called Changes since 31 Dec 2026 (the player's choice: it is one tool of several, and it grades playing over a tune's changes). It was Practice Tracker: the repo, its address, the localStorage keys (`tracker-...`) and the `app` field of a backup keep that name, so nothing saved is lost.

A static, installable web app (PWA, no build step) for its owner, a bassist, to learn to walk bass lines on tunes. The player
plays a tune four times round with a USB input; the app hears every note, measures the session, and gives a few
exercises picked from how it went. The exercises are played on a chord or a ii–V / V–I / ii–V–I, and the app
checks on the tune whether they changed anything. The player plays a 4-string bass tuned in fifths (F1 C2 G2 D3) and a
5-string cello (F C G D A, F1 to A3 open). Fingering advice must assume fifths tuning.

Where it came from: built on 18-19 December 2026 (19 commits) from Walker (`../walker`, 8-17 December 2026, a
chord-tone drill app), as the header of `app.js` says: "the listener, the bars and the exercises are Walker's".
`listen.js` came from Walker's, which was cut down from walking-trainer's `js/analysis.js`; since 29 December 2026 it is
a shared file (see Files). `git log --format="%ad %s" --date=short` gives the history.

**Read `PLAN.md` first** (21 December 2026, untracked, not built yet): levels, rule refinements, the masters' cells,
more tunes, feedback timing. Its Phase 0 is to check the listener on both instruments and write this file. Do not
edit PLAN.md unless the player asks. The research behind it is `../cellobass-tools-utils/research/reports/Walking bass expert
reference.md` (git-ignored there); read it before answering walking-bass questions.

## Files

- `index.html` - page shell: header buttons, the views as hidden `<main>`/`<div>`s (`#home`, `#chord`, `#report`,
  `#progress`, `#fb`, `#info`, `#backup`), the "How it works" text and the Settings panel. Loads
  `listen.js` then `app.js` with plain `<script>` tags (no `?v=` stamps).
- `app.js` (~2400 lines) - everything else, one IIFE. Sections are marked `/* ------ name ------ */`.
- `listen.js` - the pitch listener, exported as `window.RP.analysis = { liveListener, pitchOver, pairSound }`. Shared with
  other apps, as are `tools/listen-test.js`, `tools/listen-replay.js` and `tools/pair-test.js`: change them in
  `../cellobass-tools-utils`, never here, then run `node sync.js` there (it also raises `BUILD` and `CACHE`).
- `songbook.js` (Google Drive: sign in, list, read) and `chart.js` (a MusicXML chord chart into plain chords) - shared too
  (`songbook/drive.js` and `songbook/chart.js` there); see "The home page and the songbook".
- `score.js` - draws one bar of the score as an SVG string (`window.RP.score.bar`), nothing else; see "The score" below. Shared too (`score/score.js`).
- `usb.js` (finds and opens the USB input, hands on its sound, the level bar) and `samples.js` (the drum loops and the piano's
  notes) - shared too (`sound/` there), as are the files in `drums/`. app.js says only what to do with them.
- `styles.css` - dark theme, CSS variables in `:root` (`--bg`, `--good`, `--bad`, `--warn`, ...).
- `sw.js`, `manifest.webmanifest`, `icon-192.png`, `icon-512.png`, `apple-touch-icon.png` - install and offline.
- `tools/make-icons.py` - draws the three icons (`python tools/make-icons.py` from the repo root, needs Pillow).
- `drums/` - six drum loops (ballad 60, 80; medium 100, 120, 140; up 180), from the song practice app.
- `.claude/launch.json` (git-ignored) - preview server: `python -m http.server 4175`.

## Run, deploy, test

    python -m http.server 4175      # any static server, any port; then open http://localhost:4175/

The microphone needs localhost or https. URL flags (all read once at load):

- `?any` (`ANY_INPUT`) - accept the default audio input. Without it `connect()` only opens a device whose label
  matches `/usb|mustang/i` ("Nothing else is ever opened"), so a laptop mic or another interface needs `?any`.
- `?sim` (`SIM`) - Real-Time Start needs no input, and `window.sim = { openProg, heard, now, run, cur, calls }` is
  exposed; `sim.heard({ t, midi })` feeds a note (`t` in AudioContext seconds, `midi` may be fractional).
- `?all` (`OPEN_ALL`) - opens every tune on `PATH`.

Leaving the app (`leave`, `back`, `comeBack`, 25 Dec 2026): Real-Time stops; Stepped waits (`run.away`: nothing heard
counts) and goes on. An exercise of the list (`cur.tex`) is also written to `tracker-paused`, with its slots as they are
drawn, and opens again as it was if the phone closed the app less than 12 hours ago. New state on `run` must survive JSON.

Pause (31 Dec 2026, the player's ask: to change the tempo in the middle of an exercise without losing what was played). `#pause`, between Stop and Restart, in Real-Time runs that do not go round (not Walking on a tune, not Free play). `pause()` judges any bar that had ended, empties the bar under way (its right notes still go to the Progress page), cuts the sound and sets `run.paused` = `{ bar }`; `tick` and `heard` do nothing meanwhile, and the tempo buttons work (`renderPrefs`). The button then reads Resume: `resume()` takes the tempo chosen (a new drum loop in Music), then `playFrom(bar, 0.3)`: four clicks and on from the start of that bar. In Fix mistakes it goes back to the start of the passage being put right. A run whose tempo changed (`run.mixed`) is recorded at its slowest tempo (`run.slow`, set as `r.stage` in `finish`), and the result says so. Leaving the app still stops a Real-Time run, paused or not. Checked in headless Chrome with `?sim` at 412x860: 160 to 120 on the metronome (32 of 32), and 160 to 100 with Music and Fix mistakes.

The score (29 Dec 2026, the player's ask: a score in place of the boxes). The model is still the slots, four a bar: `show()` and
the rest write each beat's note, octave, number, hint and state into them as before, but they are out of sight. `slotEyes` (a
MutationObserver) sees any change and `drawBar(b)` draws that bar again from its slots (`slotView`), so an exercise never
touches the score itself. A new kind of mark in a slot has to be read in `slotView` and coloured under `.sc` in styles.css.
Written an octave above the sound (the 8 under the clef), four bars a line, with room over the stave for the top note in
Settings (`staveTop`); a note above it is drawn an octave lower with an 8. `fitLines` keeps `#bars` at whole lines. The
symbols are Bravura's outlines (SIL Open Font License), kept in the file so that it works offline.

Stepped mode also works with no instrument: the note keyboard under the bars (`#kbd`, one octave of a piano, C to B) feeds `heard()`.

Deploy: public repo `ikarisfallen/practice-tracker`, GitHub Pages from the root of `main`:
https://ikarisfallen.github.io/practice-tracker/. Pushing to `main` deploys. Anything committed is public (keep personal details out of
the files). On every commit so far `CACHE` in `sw.js` was raised by one (now
`'tracker-v120'`) and `BUILD` in `app.js` (shown in Settings as "Version 19 Dec") set to the day; keep doing both.
The `sw.js` comment says CACHE only must change when `ASSETS` changes, but its own files are fetched network-first,
so bumping every time is just the safe habit. A new file must be added to `ASSETS` in `sw.js`, and if the app
should reload for it, to `FILES` in `app.js` (an open app re-fetches `index.html`, `styles.css`, `app.js`,
`listen.js` when it comes back on screen and reloads if any changed). Piano samples come from
`https://tonejs.github.io/audio/salamander/` and are cached in `piano-samples-v1`; drum loops and PNGs are
cache-first.

Testing: there are no tests, no `package.json`, no linter. Check changes in a browser (the preview server above,
`?sim`, Stepped with the keyboard). The app itself never records a take to a file; in the app, after a Real-Time
run, tapping a red or orange bar shows why, including what the listener heard and threw away on a missing beat
(`dropped()` / `run.drops`, `run.crowd`). The listener check (PLAN Phase 0) is in `tools/`: `listen-test.html` (served
at `/tools/listen-test.html`, and opened by Check the listener in Settings since 29 Dec 2026) opens the input the way `usb.js` does (same AudioWorklet capture, processing
off, `liveListener(sr, 0.5, onDrop)`), plays a count-in, asks for a set of notes (`TESTS` in `listen-test.js`:
open strings, the F string chromatic from F1, a low line, a ringing line, the upper register, cello A4-E5, free),
lines up heard against asked by edit distance and marks each right / octave / wrong / missed / extra with cents.
Copy results gives text to paste into a chat; Save take writes a 16-bit WAV named
`listen-test-<inst>-<test>-<bpm>bpm-<time>.wav`. `node tools/listen-replay.js <take.wav>` feeds a take through
`liveListener` in 2048-sample blocks exactly as the app does and prints the same score plus every dropped attack;
`node tools/listen-replay.js --synth` runs every test on synthetic notes (all 100% on 21 Dec 2026, about 30 s).
Use real takes to tune `listen.js`, and re-run `--synth` after any change to it.

Input level and repeated notes (21 Dec 2026, from the first takes on the player's electric bass through USB on a
Pixel): with the gain too low a third of the notes were lost under the listener's fixed floor (0.004 in
`liveListener`), with nothing to say why. `inputLevel()` / `inputNote()` / `IN_LOW` in app.js now measure each
Real-Time run (`run.lvl`, filled in `usb`'s `listen`) and warn at the end of a run or round, keep `s.lvl` / `s.clip` with
the session, and put a warning line (`.rep-warn`) in its report. Repeated notes: the listener also takes the same
note again when its high overtones jump (`hfJump`, `HF_NEW` in listen.js), and in Real-Time `sameAgain` in
`heard()` lets any beat repeat the one before (it used to refuse it on beats 2 to 4, which showed as a missing note).
The floor is now `FLOOR` = 0.002 (it was 0.004): five real takes, including a line left ringing and repeated
notes, came out with every note and nothing extra. `TWICE` drops the same attack found twice (0.09 s apart on a
low A). The takes are in the player's Downloads (`listen-test-bass-*.wav`, not in the repo).

Levels (PLAN Phase 1, 21 Dec 2026). `LEVELS` 2-5 (Chord tones, Step into the change, Both sides every kind, Off the
root): each has `kinds` (the exercise kinds it may open, besides `in`) and `checks` (ids in `CHECKS`, each with a goal
and the count a session needs). `tracker-levels` holds `{ lv, tempo, target, done }` per tune (`levelOf` makes it:
level 2 at 80 for the first tunes, later ones at the highest level passed, a tempo under their goal; `TARGET` gives
the first goal tempo, which the player can change on the tune page). `closeSession` stores `s.lv` and `s.pass`
(`levelCheck`), then `climb(s)`: `RUN` = 3 passes running at the tune's tempo or over moves it up a stage
(`STAGES`), and at its goal up a level, two stages under the goal (exercises of kinds the new level lacks are
closed). After level 5 at the goal (`done`) every kind opens exercises again. `review()` opens only `kindsNow(key)`.
`playTune` sets the tempo to the level's. At level 2 the tune page passes `opt.allCt` (every beat judged as a chord
tone in `placeWalk`, `ct` ghosts) and the new facet `ct` drills with Chord tones (`tones`). The report starts with
the level's checks (`.lv-row`) and any climb (`s.climb`); the home tune card and the tune page (`whyHere`, with the
goal-tempo `select`) show the level. Test levels with `?sim`: `sim.heard({ t, midi })` with t on `sim.run().start +
i * sim.run().spb` and `tracker-latency` set to 0.

Not reinforcing mistakes (21 Dec 2026, the player's rule: wrong ten times and right once is not knowing it).
Exercises: `record()` needs `CLEAN` = 2 passes in a row (`w.row`, `w.rowDay`) before an exercise is done for the day
(`w.days`); a miss resets the count. Two misses in a row at a tempo (`w.miss`) bring that exercise down one stage
(`w.tempo`, used by `openDrill`; `w.up` is where it came from) and stop a Walking run (`record` returns a third value,
`again()` stops); each clean pair there takes it back up one stage. Every run is counted (`w.runs`: `{ day: [right,
all] }`, `runsLine`, shown on the exercise's button and after each run). Tunes: `climb()` also brings a tune down a
stage after two judged misses in a row at its level's tempo (counted since `L.since`; `s.few`, a session too short to
judge, is neither); `passTally`/`tallyLine` give sessions passed out of judged ones, today and in all, on the tune
page and in the report (`s.drop` marks a ↓ line there).

Judged by days (21 Dec 2026, from the research on learning versus performance and sleep consolidation): a tune's
level moves up after passing on `RUN` = 3 days running, not 3 sessions. Each day's first judged session at a level and
tempo is the one that counts (`s.first`, set in `closeSession`; `firstOf`, `daysAt`, `streakAt`); later ones that day
are practice, shown but not counted, and a failed counted day starts the count again. An exercise is closed when its
number has held on 3 days (`histOf` takes one value a day, from that day's first session measuring it). The note goals
(`RULES` and `CHECKS` for ct, b1, b3, ap) are 90%: not 95%, as the listener still misreads the odd note. The tempo
still comes down after two failed judged sessions in a row, same day or not.

Level 2 also checks movement (21 Dec 2026), so that roots alone do not pass: `nw` (a new note each beat, 85%: the
note differs from the beat before; another octave counts as new) and `g37` (3rds and 7ths, 30% of all beats with a
note), and `shp` (mixed shapes: each one-chord bar of four right chord tones has a shape, its degrees in order, e.g.
'0123' for 1-3-5-7 up; 4 shapes or more (`CHECKS.shp.shapes`) and none in over a third of the bars). All three are
facets with no `RULES` entry, judged in the level only, except that `shp` also has a facet by chord (`shp:<chord>`,
`RULES.shp`), which gives the Chord tones exercise on a chord played in one shape in over half its bars. The report says where each check lost points
(`lostWhere`: the chords with most misses or repeats, the fewest 3rds and 7ths, the shapes used, named from `SHAPES` by
`shapeName`), and at level 2 a beat that repeats the note before gets an amber `=` (`.again`, set in `placeWalk`).

In tune on every level (22 Dec 2026: the player's bass and cello are both fretless): the check `in` (70% of notes
within 20 cents, summed over the `in:<midi>` facets) is in every level's checks; the report names the pitches most
often out and whether they ran flat or sharp (their median, `x`).

Masters' cells (PLAN Phase 3, first part, 22 Dec 2026). `CELLS` holds four, each from the walking-bass reference
(cellobass-tools-utils/research/reports/Walking bass expert reference.md, with its sources in `src`): Chambers's slide to the 5th
(four forms), Brown's 1-♭7-5-1, Brown's walk-ups chosen by root motion, Crosby's ii–V. A cell has `fits(a, nx)` (the
chord and the next), `vs` (the forms a bar may take: any one is right, see `cellWant`), `land` (beat 1 of the bar
after) and the progression it is practised on (`kind`). The exercise `cells` is Walking with `opt.cell`: `cellPlan()`
lays the cell wherever it fits on the page, `placeWalk` judges those beats against it, the other bars are Walking.
Each cell keeps its own best score (`pkey` adds the cell's id). The home page lists them with a key picker
(`prefs.cellKey`, B♭ to begin with) and where each fits on the open tunes (`cellSpots`). Not yet: spotting cells in
tune sessions, and cells relaxing the level checks.

Top to bottom (22 Dec 2026, the player's own design). Exercise `sweep`: one note a beat, each the next chord tone up
(or down) from the note played before, of the chord on that beat, from F1 (`LOW`) to the top note (`prefs.top`,
in Settings: G3, C4, D4 or E4. G3 since 29 Dec 2026, the player's rule: never above it; `prefs.topG3` marks that it was
set once over the old E4) and back. Every pitch the app asks for stays under it (`sweepTop()`), called pitches and Double
Stops' 10ths too; `HIGH` is only what the app takes when heard. Exact pitch, octave and all (`placeSweep`, `sweepNext`); a
slip is followed by judging the next note from the last note played, right or wrong (the player's rule). Nothing is
written in the slots: finding the note is the exercise (`sweepPath()`, the line played right, only gives the first
note and the notes after a missed beat at the start). Misses by chord are kept run by run in `tracker-sweep`
(`sweepLog`, last 60), said after each run and summed over the last ten on the home page. A chord missed 15% or more
(`SWEEP_BAD`, ten notes or more, last ten runs) becomes an exercise (`sweepWork`): `ct:<chord>` on an open level-2 tune
with that chord (the run's own tune first), drilled with Top to bottom on the chord, closed by the tune as usual. Each note played shows its
chord-tone number above it (`.deg`, `ch.degs[k]`). In Stepped a wrong note is cleared and the beat waits (as in every
exercise), so the next note is judged from the last right one. It runs on each open tune's chorus (`openSweep`: its chords, but no session, level or report) and on the
ii–V–I in the cells' key. Pitches are sounding (E4 is written E5 in bass clef). It is level 2's: the drill for a `ct` weakness
(`drillFor`), a warm-up button on the tune page at level 2 (`.lv-warm`, Back returns to the tune through `cur.ret`),
and its home section comes first while a tune is at level 2. Pages opened from the home lists push a history entry,
as Back is `history.back()`.

The exercise list (22 Dec 2026, the player's design; `EXLIST` = true, which takes over from the daily test below).
Home (`renderExHome`) lists the tunes (`focusTunes`); tapping one shows its exercises (`homeTune`, a history entry of
its own, so Back returns to the list). Exercises (`EXL`), in order: Top to bottom two a bar (`opt.half`: a chord tone
on beats 1 and 3, rests on 2 and 4; a note on a rest costs a note; Stepped skips the rests), Top to bottom on every
beat, then the masters' patterns, each a fixed run of degrees on every chord (`pat`, read by `patWant` through
`cellNote`; any octave counts; a bar with two chords takes the first half on each; Crosby's has two forms, odd and
even bars): Chambers 1-7-♭7-6, Brown 1-7-5-1 and 1-2-♭3-3, Mitchell 1-♯1-2-3 and 5-6-1-2, Crosby 1-3-5-7 | 3-5-9-1,
each with its source in `src`. Each has seven tempos (`EXSTAGES`: Stepped, 60 to 160). One run passing `fOK` (90%, `F_PASS`; 95% until 25 Dec 2026,
one miss always allowed) passes a tempo (`texRecord`, kept in `tracker-ex`: best, day last passed, runs, misses in a
row). A tempo opens when the one below is passed and an exercise when the one before is passed at any tempo
(`stageOpen`, `exOpen`; locked tempo buttons are greyed in `renderPrefs`). After a pass the page moves to the next
tempo; two misses in a row suggest the one below. A `near` note (50 to 75 cents out) earns half (25 Dec 2026, the player's
wish; nothing before), so the pass mark, `fMark`, goes in halves. Freshness: passed within `FRESH` (7) days green, `FADING` (30)
amber, older grey. The daily test, drills, levels and cells are on hold; their code and data stay.

Shown now (24 Dec 2026, the player's wish to keep to a few things): `EXL` is `EXALL` without the entries marked `hide`.
Shown since 1 Jan 2027 (the player's choice, to keep to what helps walking most; Free play stays above them): two a bar, Top to bottom, walking, and Approach notes. The same day two were renamed, at the player's ask: Top to bottom, two a bar is "1 and 3" and Top to bottom, walking is "Walking" (their ids `tb2` and `tbw` and their results are unchanged; not the older Walking on a tune, `EXERCISES.walk`, which is on hold). Each shown exercise's card on a tune's page has two example bars (`E.demo`, `demoOf`, `.ex-demo`; the player's ask), always on Cm7 | F7, drawn with `score.js`: a bar is four beats of [note, sounding octave, the number under it (0: the any-note sign)] or null for a rest. Where the line leads on, a third short bar has the first note of B♭△7; `E.links` are runs of beats (bar * 4 + beat) drawn in blue (`.sc .hl`) and joined by a line on a layer over the bars (`.ex-demo-ln`, places worked out as score.js does), and `E.cap` says it in words: Walking shows the half step from below and from above, Approach notes the two notes in from below and from above. A new or unhidden exercise needs its own `demo`. Hidden that day: Any chord tones, Top to bottom on every beat, Top to bottom, zigzag, and Double Stops; the quiz and passage menus list only the shown ones, and the Free play report's buttons open two a bar (beats 1 and 3) and walking (beat 2) where they opened Top to bottom. Up the chord, down the scale and the masters'
patterns were hidden before; their code and results stay, `exDef` still finds them (history, old records), and taking `hide` off
brings one back.

One exercise for each part of the bar (2 Jan 2027, the player's ask: "replace everything except for Free Play with your exercises", in order of difficulty). 1 and 3 (`tb2`), Walking (`tbw`) and Approach notes (`ap`) are hidden, their code and results kept; where the paragraphs below say they are shown, this one holds. Shown after Free play, easiest first: Landmarks (`lm`, beat 1 alone: any chord tone, a fifth or less from the last beat 1, `LM_FAR`, the way the line is going), Bridge (`br`, beats 1 and 3 written, beat 2 chosen: between them or any chord tone, not either of the two; only beat 2 earns, a written note missed costs one), Ways in (`wi`, beats 4 and 1, the way in named: ½▲ ½▼ W▼ V, dealt equally), Run-up (`ru`, beats 1, 3 and 4, both from one side) and Enclosing (`en`, the same from both sides). All are `aim: true` entries in `EXALL` with `m` naming them (`opt.m`, `aimM()`), on Approach notes' machinery: `AIM_ON` has the beats each asks for (the rest are rests, where a note is grey and costs nothing), `fiveDeal` deals `cur.aim` (an object a bar, see the comment at `AIM_ON`), `fiveWant` judges, `fiveLine` writes a line, `aimLead` is how far over the landing beat 4 may be and `aimThird` whether beat 3 fits a landing (a fifth away at most, never a landing that leaves no room for beat 4). `aimNums()` is true where beat 1 is a number dealt, so the 1 3 5 7 and Same again switches show. `E.deal` is what a new deal is called, `E.count` which notes count, for the (i) page. Under the notes a triangle, ▲ or ▼ (`UP`, `DOWN`, class `dir`; arrows were too faint for the player), is always the way the line moves from there. Landmarks is the one exception (the player's ask, later on 2 Jan 2027, after the mark had been under the note and then in the middle of the bar for the move to the next note): there it is about its own note, above (▲) or below (▼) the one before, for the bar being played and the next one (`lmArrow`): a big arrow on the stave where the note will go (`lmBig`, drawn over score.js's bar; under the stave it went unnoticed), gone once the note is played, which then has only its number under it. The first note is written in, a random chord tone (`cur.aim[0].first`), and every Start or Restart has another one than the last run, in any octave (`lmLast`, `lmUsed`, in `start()`; a line Written is kept as it stands). The line goes one way for 2 to 5 bars (`cur.aim[b].n`, `LM_MOST`) and stays between F1 and G3 (`LM_TOP`, whatever the top note in Settings): `lmAt(b, note)` works it out from the notes played, and `lmNext` settles the way into the bar after next from every note that could be right next, so a triangle on the page never changes and always has a note to go to; it turns only where it can go back two bars. (For a few hours before, in version 2 Jan c, it went on until the range ran out, and the triangle could point where there was no note left: the player's report.) After a missed beat any chord tone is right. Checked with `?sim` in Stepped on the four tunes, 25 choruses played with the smallest, the largest and random moves: every climb 2 to 5 bars, no dead end, no triangle changed. A wrong note says why in Stepped (not in the chord, the wrong way, the same note again, too far). ½, W and V under a played note say how far it is from the next beat 1.
Direction (the player asked that lines flow up and down): McBride's "up and down hill" is in the reference. This project's count of the 7,214 bars, 2 Jan 2027: from one beat 1 to the next is a fourth or less in 63%, a fifth or less in 81%; the line of beat 1s keeps its direction in only 39% of cases (31% if the same notes were shuffled; Brown 47%, McBride 40%), so the masters turn much sooner than Landmarks does (its long climbs are for the range, not a habit of theirs); beat 3 is already on the side of the next beat 1 in 81% of bars. The limit of a fifth, the arrows and working on one beat at a time are the app's own.
Free play takes tight enclosures on beat 3 since the same day (`tight` in `freeBar`: a note outside the chord a half or whole step from the landing, beat 4 on its other side: a half step below, or a half or whole step above), 1 point, marked ½ or W. Its report sends beat 1 to Landmarks, beat 2 to Bridge, beat 3 to Run-up, and beat 4, a number never played and sameness to Ways in. The main (i) page has the example.
Checked with `?sim` at 412x860 on Freight Trane: in Stepped, against a second copy of the rules written for the test, a wrong note refused and a right one taken on every beat in 3 to 11 runs of each; each written line hidden and on the screen keys, full marks; Real-Time at 60 and at 160 with Fix mistakes; Free play's enclosures by hand on the B♭ blues; a custom quiz. Not tried on the real bass or the phone.

Any chord tones (31 Dec 2026, the player's design; `EXALL` id `act`, `opt.any`, on the `sweep` exercise, first in the list and marked `side`, so it locked nothing): any chord tone of the chord on the beat, in any order and octave, scored for variety. `placeAny` gives a chord tone `pts` from `ANY_PTS` by how many times it has already come on this chord in this bar: 1, then a half, then a quarter (four different ones 4 points, 1 5 1 5 is 3, one note four times 2; a bar with two chords counts each chord by itself, so two different tones of each is full marks); a wrong note earns nothing. `fRight` adds up `pts`, out of four a bar, and 90% passes as elsewhere. A repeat is purple (`same`, the bar `rept`), and a tap on the bar says what each repeat earned. No start note, no Written, Fix mistakes or Play (`canWrite` is false), nothing goes to `tallyTones`; it is in the quiz and passage menus. In Stepped the same pitch straight again is not taken (it could be ringing): another octave is. The weights are the app's own guess. Checked in headless Chrome with `?sim` at 412x860 on Freight Trane: a planned run in Real-Time gave the 43 of 48 worked out by hand, and Stepped took an octave as a repeat and refused a wrong note.

Top to bottom, zigzag (`tbz`, `opt.zig`, on the `sweep` exercise; 28 Dec 2026, the player's design: up and down "in that stepped way", the next note
between the last two or the note before last again): two chord tones on and one back. Beats 2 and 4 leap past a chord tone the way the line is
going; beats 1 and 3 are the chord tone between the last two notes, of the chord on that beat (C G E B♭ | G C B♭ E on C7). The line turns where a
whole leap no longer fits under the top note or over F1. `zigStep(i, prev, prev2, ch, was)` gives a beat from the two notes before it: on a
fill-in beat every chord tone between them is right (a new chord may have two; the line itself, `want`, takes the one nearest the note before
last), and the note before last again too when the chord has changed and has it; with none between, which only a slip brings about, that note or
the chord tone nearest it. `zigFor(i, bars)` judges from the last two notes played, right or wrong; `placeZig` places, and beat 1 after a slip may
be any chord tone, as in Top to bottom. `sweepPath` makes the line, so Written, Play, the start note and the custom quiz work as they do there;
`kbdWant`, the screen keys and `fixLine` ask `zigFor`. Scored on all four beats. It is marked `side` in `EXALL`: it opens after Top to bottom is
passed but is not asked of the exercises after it (`exGate`), so adding it locked nothing that was open. Checked in headless Chrome on Freight
Trane with `?sim`: its own line gives 48 of 48 in Stepped, in Real-Time and on the screen keys, a wrong leap costs that one note, and Fix mistakes
goes back and shows the note.
The six notes of two chords (28 Dec 2026, the player's design): in a bar with two chords that have six notes between them (`hexOf(i)`: a ii–V or
a V–I in one bar, as in the custom quiz's short form) the leap is two notes on in those six, not two of the chord's own: on Bm7 E7 (B D E F♯ G♯ A)
F♯ A G♯ B | A D B E | D F♯ E G♯, and the same shape coming down (D A B G♯ | A F♯ G♯ E | F♯ D E B). Every beat is still a tone of its own chord so
long as the bar starts on the first chord's 3, 5 or 7 (`zigFits`; `zigStart` deals such a start, and `sweepPath` begins on the lowest one); where
that leap would not be a chord tone (a slip, or coming in from another bar) `zigStep` falls back to the chord's own leap. The fill-in beats are unchanged.

Top to bottom, walking (`tbw`, `opt.fill`, on the `sweep` exercise): beats 1 and 3 are the line of two a bar, beat 2 is
any note (its hint, `MID_SVG`, a ring between two lines, says between, but any is taken), beat 4 a half step above or below the next beat 1. `fillWant(i)` judges; `fillNext`/`fillAt` follow the line
after a slip (back to the line, on from the note played, or any chord tone on the next beat 1). Scored on beats 1, 3
and 4 (`fN` is three a bar); a silent beat 2 costs a note. In Stepped the same pitch twice is taken only when it is
what the beat wants, and never on beat 2 (it could be beat 1 ringing).

Approach notes (`ap`, `opt.aim`, on the `sweep` exercise; 25 Dec 2026, the player's design; not the older join exercise
of that name): beat 1 is a chord tone picked at random (`dealAim`, `cur.aim[bar]`, 1 3 5 7 equally often, never the same
note two bars running, new after each full run), beat 2 any note between beats 1 and 3 (27 Dec 2026, the player's ask; it was a rest), beat 3 the nearest tone of its own chord above or below
the next beat 1, or that same note when both chords have it, which is purple (`.slot.same`; its bar `.bar.rept`; orange means out of tune) and earns half a point (`n.same`) (never a non-chord tone: the player's rule), beat 4 a half step above or below it. Since 1 Jan 2027 (the player's ask: the numbers meant different things before and after a note was played) a plain number under a note is always that note's own number in its chord, and the next bar's number is only under beat 4, after an arrow (→3, `aimTo`, `.deg.to`), in every state: not played, played, Written, Fix mistakes. Before that the next number was
under beat 3's ct and under beat 4's ½ (`HALF`, also in walking and the custom quiz: always a half step there), and beat 2 has the ring between two lines (`MID_SVG`). Any octave, but the three belong together: `aimWant(i)` narrows beat 4 to the octave of beat 3 and
beat 1 to a half step from beat 4; after a slip beat 1 is right in any octave. Scored on beats 1, 3 and 4. Beat 2 earns nothing, but one
that is not between, or a silent one, costs a note (`aimMid`: drawn plain, judged when beat 3 lands; any note will do when beats 1 and 3
are the same or a half step apart, or either is wrong). Only beat 1 goes into `tallyTones`. Beat 3 is any chord tone (1 Jan 2027, the player's ask: the nearest one was too hard to find in time): any note of its own chord in any octave, above or below the next beat 1 (`aimSides` now lists them all); that note itself still earns half. Before it, beat 3 had to be the nearest chord tone above or below the next beat 1. Beat 4 is a half step from the next beat 1 in any octave, and beat 1 then a half step from beat 4 as played. Written lines keep beat 3 within a fifth of the note it leads to. Behind it, this project's own count of 5,859 walking bars in two books of transcriptions (in the reference, "Beats 3 and 4 in 5,859 bars of the masters"): beat 3 is a chord tone in 66% of bars, the nearest one to the next beat 1 in 35%. The Over/under switch (`prefs.ap.ou`, built the same day, first as the nearest chord tone above going up and below going down, then as Crosby's whole step above and half step below) was taken out the same day at the player's ask; an old `ou` in the prefs does nothing. Checked in headless Chrome with `?sim` at 412x860 on Freight Trane in Stepped: the written line gives 36 of 36 hidden, a line with the farthest chord tone on every beat 3 is taken whole, and a note outside the chord on beat 3 is refused. On the screen keys a tapped line still loses a beat 2 now and then: at the ends of the range the octave the app picks for beat 3 leaves the tapped beat 2 outside beats 1 and 3. Beat 2 may also be any chord tone of its chord, wherever it lies (the same day, the player's choice, from the same count: beat 2 lies between beats 1 and 3 in 65% of the masters' bars, and most of the rest are chord tones from beyond beat 3, like 1 5 3); `aimMid` takes it, the hint stays the ring between two lines, as in Walking, where any note is taken, and the card's example has one of each (`E.demo`: a D between in bar 1, the 1 of F7 from below in bar 2; bar 1 leads in over and under, B♭ above A then G♯ below, the player's ask, and bar 2 from one side). Checked the same way: a line with a chord tone outside beats 1 and 3 on beat 2 gives 36 of 36, one with a note outside the chord there loses those notes. Walking has the same beat 2 since that day (the player's ask; before, any note was taken there): `aimMid` judges it when beat 3 lands, a note that is neither between nor a chord tone costs a note (`fRight`), and its card's second bar has a chord tone from outside (F C A B on F7). Checked the same way on Walking: written line 36 of 36, chord tones outside on beat 2 36 of 36, three notes outside the chord there 33 of 36. Four more changes the same day, the player's choice, to bring Approach notes nearer the records (the count grew to 7,214 bars with Red Mitchell's Four!): (1) Records (`prefs.ap.rec`, a switch in `apRow`; `AP_REC`): beat 1 dealt as the masters play it, the 1 71%, the 5 17%, the 3 10%, the 7 2%; practice only (`aimWheels`). (2) Beat 3 may be a note outside the chord a whole step from the next beat 1, if beat 4 is then the half step between them (`thru` in `aimWant`, `n.thru`). (3) Beat 4 may be a whole step above the next beat 1 (`n.ws`); beat 1 then follows it. Both are marked W under the note (`aimShow`, `wrW` for written lines), said on a tapped bar, and never shown by Fix mistakes, which keeps to a chord tone and a half step. (4) Written lines use the three ways in about 70 / 12 / 17 and bring the half step from below going up and from above going down most of the time. What each beat takes, what it does not, and the counts behind it are on the (i) page (What each beat takes). The (i) page's title is now the exercise's own name (it read Top to bottom on 1 and 3, Walking and Approach notes). Checked with `?sim` at 412x860 in Stepped: 25 written lines had only the three kinds of way in, two with W shapes gave 36 of 36 hidden, a run-in followed by the half step on the other side was refused, Records dealt 73 / 8 / 17 / 2 over 240 bars and its run said practice, and the four (i) titles are right. A beat 4 not yet played shows only the arrow and the number it leads to (→3), no ½ (the player's point: a whole step is right there too); once played it has ½ or W in front. The marks on beats not yet played that were the same in every bar are gone (the player's choice): the ring between two lines and ct in both exercises, and Walking's ½. What stays is what changes from bar to bar: Walking's start note and its arrow, the number dealt on beat 1, the arrow and number on beat 4, and a rest sign. The card examples show beat 2's own number in place of the ring. Later the same day the player took two switches out: Records (beat 1 is now always dealt by `AP_REC`, and a run with all four numbers on counts) and Beat 3 ct (`apP` sets `no3` false, so beat 3 is always asked for; the code for its rests is still there). The row is 1 3 5 7 and Same again. Dealt over 360 bars: 67 / 10 / 20 / 3, as the same note two bars running is still avoided. Turn-round arrows (the player's ask): in 1 and 3 and in Walking, an arrow on the note where the line played right turns, the last before it goes the other way, drawn with the other marks on beats not yet played; after a slip the real line may turn somewhere else. The arrow is not shown until its bar is the one being played (the player's ask): `show()` keeps it on the slot as `data-turn` and `markNow` draws it (`.ghost.tn`) when the cursor enters the bar. Checked with `?sim` in Stepped on Walking and in Real-Time on 1 and 3. The Triads button (`#tri`) was taken out too, the day it was made (`canTri` returns false, so `triOn` is never true and the exercises always use the whole chord; its code stays). The home page's (i) page starts with What each beat takes (the player's ask; `BEAT_INFO`, `beatInfo`): for beats 1 to 4 each way of being right, in words and as a line on Cm7 | F7 into B♭△7 drawn by `demoOf` with the note in question in blue (nine examples), who takes it (Walking, Approach notes, Free play), what is not taken and the counts behind it. A rule changed in the exercises has to be changed there too. The examples on the exercise cards of a tune's page were taken off at the same time (the player's ask); `E.demo`, `E.links` and `E.cap` are still with each exercise but nothing draws them. The fifth on beat 4 (the evening of 1 Jan 2027, the player's choice: a fourth or fifth is 15% of the masters' beat 4s): Approach notes takes the fifth above the next beat 1, in any octave (`m - p === 7` in `aimWant`, `n.fv`, marked V, said on a tapped bar); beat 1 then follows it; written lines and Fix mistakes never use it. Free play gives it full points too (it was 0.75). The home (i) page has its example (ten in all). Checked with `?sim` in Stepped: a written line with ten of its beat 4s changed to the fifth gave 36 of 36 with V under each. The Walker-era text in index.html (`#info-list`: Tunes first, The report, Exercises) was cut; it was never shown while `FOCUS` is true. One set of rules (the evening of 1 Jan 2027, the player's rule: the beats mean the same in every exercise, but that 1 and 3 and Walking follow a line up and down and Approach notes is dealt its beat 1 and leads into it): Walking's beat 4 takes what Approach notes' does (`fillLead`: half step, whole step above W, the fifth above or fourth below V), against the line's next beat 1. Free play is scored on how close a note comes to the same rules: its beat 4 goes by the note's name in any octave (no longer `apKind`), beat 3 takes the run in (`runIn`, marked W) in place of the chromatic run from beat 2 to beat 4, and the part marks stay (6th or 9th 0.75 on beats 1 and 3, another scale note 0.5, the note before again half). Checked with `?sim`: Walking's written line with beat 4s changed to W and V gave 36 of 36 in Stepped and a whole step below was refused; five planned bars of Free play on the B♭ blues earned what was worked out by hand. The cards again (later that evening, the player's design): a card on a tune's page is the exercise's name and its example with no words (`demoOf` without `cap`); the words it had (`E.line`) and the example with its caption are at the top of What to play on the exercise's own (i) page. Free play, which has no example, keeps its words. Checked after the push of 1 Jan g, with `?sim` at 412x860 on Freight Trane, each on a written line with beat 4s changed to W and V: Real-Time at 60 on Approach notes and on Walking, 36 of 36 each; Fix mistakes in Stepped on both (back a bar, then the note shown as a half step, three right with a W played, on to the end) and in Real-Time on Approach notes (one stop, on to the end); the screen keys in Stepped, Walking 36 of 36 and Approach notes 35 of 36 (a tapped beat 2 that was neither between nor a chord tone once the keys had picked the octaves of beats 1 and 3: the limit noted above). Version 1 Jan h: the box over the mode buttons (`whyHere`) says only where things stand (passed or not, or why a run is practice); what to play is on the (i) page. Triads (`prefs.tri`, `#tri` beside Written, `canTri`, `triOn`, `triOf`; 1 Jan 2027, the player's design, another kind of training wheels): on 1 and 3, Walking and Approach notes the button reads Chord tones or Triads; with Triads `chordAt` and `chordOn` give each chord as its first three notes, so the exercises follow without knowing, and Approach notes deals no 7. Practice only: nothing passed, every tempo open. Checked the same way: each exercise's written line has only 1 3 5 on its chord-tone beats and gives 100% hidden. Not tried: Triads in a custom quiz or passage. The screen keys (1 Jan 2027, the player's report: an F after an E♭ landed an octave and more away): a tap is, of the octaves right for its beat, the one nearest the note before it on the page (`before`, not the last key tapped), or the nearest octave when none is right. Approach notes' beat 3 prefers an octave that keeps beat 2 between only within an octave (`KBD_LEAP` = 12); before, it went as far as it took and moved a tapped beat 2 with it. Checked with `?sim`: Approach notes' written line tapped key by key still gives 36 of 36. Fix mistakes says Right 1 of 3 as three circles that fill with green (`pipText`, `.pips`, the i-trainer's `#pips`; the player's ask). The status line (`#status`, `say`) is hidden while it is empty and no run is on (1 Jan 2027, the player's ask: the blank room under the score); during a run it keeps its room. Training wheels (`prefs.ap`, `apRow`, 25 Dec 2026, the player's
design): beat 3 on or off (`no3`, which makes beats 2 and 3 both rests; steps A to C with beat 1 alone were too easy), the chord tones beat 1 is picked from (`ks`, only the 1 to
begin with), and Same again (a run not passed gives the same numbers, `cur.aimRep`). Only beat 3 on with all four on new
numbers counts (`aimFull`); the rest is practice, open at every tempo.

Double Stops (28 Dec 2026, the player's ask and layout, from LaFaro's playing; `EXALL` id `ds`, flag `ds`, on the `pattern`
exercise): one pair on every chord, the low note on the chord's first beat and the high one on the next, over the low one still
ringing (the listener hears one note at a time, so a pair struck together cannot be judged; whether it reads the high note over a
ringing low one on the real bass is not yet checked). A chord with a whole bar rests on beats 3 and 4 (the player: LaFaro lets them
ring and does not over-use them); a note heard on a rest is grey (`over`) and costs nothing. `DS` has the pairs by the Pairs menu
(`prefs.ds`, `dsRow`): 5ths and 10ths (the default), 5ths, 10ths, octaves and 4ths; the two take turns from chord to chord and
`cur.dsFlip` swaps them each run. `dsWant(i)` gives the note or null for a rest (`dsRest`, `dsOn`); the low note is any octave,
the high one must be `gap` semitones above the low note as played (`placePat`, `far`). The page draws a pair as a stack, high over
low, in a two-row bar (`.bar.dsb`, `.two` for a bar with two chords), the number on the left and the note on the right. Scored on
the notes only (`fN` counts the beats that are not rests). The counts behind it (5ths 36%, octaves 23%, 4ths 22%, 10ths 10% of 1,969
double stops in 23 transcriptions) are this project's own, in the reference; playing them rolled and the fifths-tuning shapes are the
app's own.
Both at once (28 Dec 2026, the player's ask; `prefs.dsHow`, 'roll' brings back one after the other; `dsTog`, `dsSkip`): the pair is
struck on the chord's first beat and the next beat is part of the ring. `pairSound(x, sr, t, end)` in listen.js (the method of the
cellordie app's `chordNotes`, `../cellordie/js/listen.js`: the spectrum of what the attack added, over up to half a second) returns
`has(lo, hi)` = `{ lo, hi, sure }`: is each of two expected notes in the sound. `liveListener` takes a fourth argument, `{ pairs }`
(read live: true only during such a run); each attack is then reported a second time about half a second later, or at the next attack,
as `{ t, midi, final: true, has }`. `heard()` passes over the first report and judges the second (`dsPlace`: every octave the low
note could be in is asked; two attacks 0.12 s apart are one pair). An octave or a twelfth cannot be heard this way, so there the low
note decides (`sure` false). Stepped needs the whole pair; Real-Time marks each note. The screen keys: the low note counts for the pair.
`?sim`: `sim.heard({ t, midi, also: [midi] })`. Check: `node tools/pair-test.js` (simulated strings, about 17 minutes, or `node tools/pair-test.js 7` for one interval; on 28 Dec 2026 every case right but one of 24 fifths played over a ringing pair) and `node
tools/pair-test.js <takes.wav>` (real single notes: none of the five takes of 21 Dec was heard as a pair, 392 askings). Not yet
checked on real double stops: it needs takes of them.

Written (27 Dec 2026, the player's design): a button beside Stepped / Real-Time on the four shown exercises (`canWrite`), off each
time a page opens. It fills every beat with a note that fits the exercise (`writeLine`), to be played as it stands. `cur.wOn` is the
switch, `cur.w` = `{ key, l }` the line (a pitch or null for a rest, by beat), made once for each deal (`dealKey`: the start note or
the numbers); `written()` returns it, or null when off, and is what judging, drawing, `fN`, `fRight`, the screen keys and Stepped's
repeats ask first. `placeWritten` judges: that pitch in that octave, every written note counts (beat 2 of walking too), and a slip
does not move the line. Top to bottom's lines are random only in their start; walking adds beat 2 (a scale note between 1 and 3) and the
side of beat 4; Approach notes the octaves and sides, never the half-point repeat, leaps of about an octave at most. Practice only: every
tempo is open, nothing is passed or tallied, and the best goes in `tracker-ex` as `wbest`. A pass deals a new line (`cur.wNew` until it
is shown); a miss keeps the same one; New line (`#new-line`, beside Start) changes it. A deal seen written (`cur.wSeen`, `seenLine()`)
is practice with the notes hidden too; the next deal counts. Play (`#hear`, between New line and Start, 28 Dec 2026, the player's ask: to hear what the line should sound like; `hearLine`, `hearStop`) sounds the written line, one note a beat at the page's tempo with the cursor on the beat, each note on the piano two octaves up (`HEAR_UP`, the player's ask: a high piano key) over the drum loop and the piano's chords, as in Music (with no piano within 5 s, a filtered saw wave at its own pitch over the drums; all of it through one gain, `hear.bus`, so that it can be cut); a second tap, Start, New line, another page or Back stops it. Check of it: play `sim.cur().w.l` with Written off, and the exercise's
own rules have to give 100%.

Fix mistakes (27 Dec 2026, the player's design: wrong 99 times and right once is practising it wrong): a button beside Written on the same
exercises and the custom quiz (`canFix`, `prefs.fix`, kept between pages). A miss is put right where it happened: Real-Time finishes the bar
(`fixAfter`, from `judge`), Stepped waits for the grace (`fixFlag`), then `fixGo` empties the passage (the bar missed and the one before) and
goes back to it, with the notes played right before the miss written in, in grey, all the way through (`run.fix.had`, `.slot.had`), and with a count-in in Real-Time (`playFrom(bar, wait)`, which `start()` uses too). Right this time: on without a break. Wrong
again: `run.fix.drill`, the note is shown (`fixHints`, `.slot.hint`, worked out by `fixLine` after every note) and the passage has to be right
`FIX_N` = 3 times in a row, the third with the note hidden; a miss starts the count again. Only the first beat missed is shown. Carry on
(`#carry`, in Restart's place, `fixSkip`) puts the bars back as they were (`run.fix.snap`) and goes on: for a misheard note. A `near` or purple
note does not stop it. Practice only: no score is shown and nothing is passed, and every tempo is open (`shut` in `renderPrefs`). A run with
no stops takes the place of a pass where the next deal depends on one. `tallyTones` is given the first tries (`run.first`, `firstTry(r)`);
`run.stops` counts the stops, and from `FIX_MANY` = 4 a slower tempo, or Written in Stepped, is suggested. In these runs the
clicks are laid down as it goes (`run.metro`), so they can stop. The method (back a bar or two, then the note shown, then repeats) is one the
player had seen somewhere; it is not in the video they sent (Brad Harrison Music, "Get Better At Music By Practicing Less").

Up the chord, down the scale (24 Dec 2026, the player's design; `EXL` id `cs`, exercise `updown`; not the older
exercise called Climb, whose flag is `climb`), third in the list: three bars, round and round through the chorus.
`clPart(i)` says what a beat is: `start` (bar 1 beat 1, any chord tone from `CL_LO` to `CL_HI`, B♭1 to F2, the player's
choice, but the run's first is picked at random by `clPick` and written in beat 1: `cur.start`), `up`, `top` (bar 2 beat 1: any chord tone, near or a jump away, the player's choice, on a △7 the 6 too: `clTops` lists those up to G3 (`CL_TOP`) that leave room for the way down to stay on F1 or above), then down the chord's eight-note scale (`CL_DOWN`): `tone` on beats 1 and 3,
`step` on 2 (the next scale note, or any note between beat 1 and the next chord tone down: the player's rule), and a half step on 4: `pass` (bar 2) into bar 3 beat 1, which is the nearest chord tone below bar 2
beat 3 (on a △7 its 6 or the chord's own next tone, both right; the half step played before it narrows it to the one it leads to), and `lead` (bar 3) into the next start. The lead is taken if it is a half step
from any start the next chord has; the start then has to be a half step from it. `clWant(i)` judges, `clNext`/`clAt`
follow the line after a slip (back to the line, or on from the note played). On a △7 the 6 is the chord tone on the
way down and the 7 passes (Harris); 7 and m7 add a natural 7 (m7: Downes); ø7 does the same by extension, with no
source. The range is F1 to G3 whatever the top note in Settings: from these starts every way through the three bars stays
inside it on these five tunes (every path checked, Freight Trane's on 26 Dec 2026; from A1 some do not), so check again when a tune is added. Only arrows are written in: ↑ start, ↑↓ bar 2 beat 1, → half step; and `labelBars` puts (up) or (down) beside each bar's chord (`.way`).

The chord quiz (24 Dec 2026, the player's ask: to be able to name the 3, 5 and 7 of a chord, off the home page, not as
the focus; exercise `names`, `opt.one`). Reached only from the button on each chord's page on the Progress page ("Chords to learn" at its top, `namesSection`, gave way to the chord quizzes on 28 Dec 2026). 12 bars, one note a bar (`nameCards` deals `cur.prog` and `calls` anew each run): the
number of a chord tone, 3, 5 or 7, answered on beat 1 in any octave, on the bass or on the screen keys, which stay up in
Real-Time here (`note.kb`: a tap goes to the nearest bar and does not teach `latency`). The chord chosen is on every other
bar, each tone twice, other chords between (missed ones first, then the same tune's), so no hand shape can be repeated;
`ALLWEAK` shares the bars among four. A `near` note counts: it is about knowing the note. One miss passes and the next
run is a tempo up (`toneRec(key).at`); every tempo is open. `tracker-tones` (`toneData`) keeps the last 8 askings of each
tone of each chord, from the quiz and from full Top to bottom runs (`tallyTones`, by the note's `want`; a right name in
the wrong octave, a `near` note and a silent beat are left out there). A chord is listed while one of the last four
askings of its 3, 5 or 7 was a miss. `chordByKey` spells a chord as the tunes do. Back returns to the Progress page
(`cur.names.back`).

The custom quiz (25 Dec 2026, the player's design; since 27 Dec 2026 it runs any exercise of the list): "Build a custom quiz" at the top of
the range list on the Progress page (`customBar`, `cqOn`) puts a checkbox on each chord, none ticked each time it is opened (`cqKeys`; kept
coming back from a quiz), and a drop-down with the exercises (`cqList()`: all of `EXL`, so a new one is in it by itself, but never `cs`,
whose lines were only checked on the tunes; `prefs.cqEx` keeps the choice). `openCustom` opens that exercise as `openTex` does (`exKind`,
`cur.tex` with a null `key`) with `cur.quiz` = `{ set, back }`: the ticked chords one a bar in random order (`quizChords`), 12 bars, or more so that every chord
comes once. The Order menu (27 Dec 2026, the player's design; `cqOrder`, Random each time the builder opens) also offers the progressions the ticked
chords can make (`cqMoves`): ii V ii V, V I V I or ii V I I, four bars and so one line of the page each (`cur.quiz.moves`), in random order when there are several;
a I may be a △7, a m7 or a 7 (a blues), and chords that fit none are left out. The Length menu under it (28 Dec 2026, the player's ask; `cqLen`, `cqShort`, `movesLen`) gives the short form, two beats a chord: ii V or V I in one bar, four times a line, or ii V in one bar and I in the next, twice (`quizDeal` then fills `cur.half`). `cur.quiz.vary`: the order changes each run. Written, the training wheels and `tallyTones` work as on a tune. `quizDeal` makes a deal (chords, and the start note or
numbers); after a run the next one waits in `cur.next` until `buildBars`. `quizRecord` scores it: 90% passes and moves the next run up a tempo
(`toneRec('cq-<id>').at`), and goes in the practice history, never in `tracker-ex`. Every tempo is open. A quiz the phone closed is not brought back.
Chord quizzes (28 Dec 2026, the player's ask: to keep the chords of a quiz and go back to them with other exercises and orders, managed where Chords to learn was): the Progress page starts with `quizSection`, a row for each saved set of chords (`prefs.cqSets`, newest first, `CQ_SETS` = 20 at most, so they are in the backup with the prefs) and a cross to remove it. A row opens the builder with its chords ticked; the toggle, now New chord quiz, opens it empty; Save beside Play it keeps the ticked chords and reads Remove when they are a saved set. A saved chord that is not on the list for the span shown is not ticked. `namesSection` (Chords to learn) is no longer drawn; the chord quiz still opens from a chord's page.
Passages from a song (31 Dec 2026, the player's design: the tricky bars of a song as an exercise of their own). Under the chord quizzes on the Progress page, `partSection`: New passage opens a menu of the songs (4/4 only, pinned first), the song's bars as a grid of buttons (`.ps-bar`, four to a line, bar number and chords), the exercise menu (`cqList()`, `prefs.cqEx`) and Play / Save. The bars chosen have to be next to each other (`psFrom`, `psN`): a tap beside them adds a bar, a tap on the first or last takes it off, a tap anywhere else starts again there. `openPart(p)` opens the exercise as a custom quiz with `cur.quiz.part` = `{ key, from, n, reps }`: `quizDeal` then takes the song's bars as they stand, halves and all, round and round until there are eight bars or more, and never changes their order (`vary` false). Saved ones are in `prefs.cqParts` (`{ key, from, n }`, newest first, `CQ_SETS` at most, in the backup with the prefs), a row each with a cross; a row opens the builder on its bars. Scored and kept as a custom quiz (`cq-<exercise id>`). Checked in headless Chrome with `?sim` at 412x860: Freight Trane bars 7–8 (two chords a bar) in Top to bottom and bar 1 in Approach notes, each exercise's own written line in Stepped gives 100%; Autumn Leaves bars 29–32 opens in Double Stops; Back returns to the Progress page with the bars still chosen.
Times round and Until I stop (31 Dec 2026, the player's ask): the Times menu beside the passage's exercise (`PS_REPS`, `prefs.psReps`, four to begin with; before it a passage was played until it filled eight bars) says how many times round the page holds. Its last choice, Until I stop (0), makes `cur.quiz.part.ever`: the page is one set (the passage once, or as often as fills four bars) and the run (`run.ever`) goes round as Walking does (`goesRound`, `roundsOf` = Infinity): at the end of a set `finish` calls `everAgain`, which scores that set by itself (`run.lastSet`), clears the page and goes on with the same start note or numbers; `stop` then says the last full set. Practice: nothing is recorded or passed. Pause works there (`oneTempo` is what has no Pause: Walking on a tune and Free play). Fix mistakes is now on Any chord tones too (`canFix` no longer follows `canWrite`): a note that is not a chord tone, or a silent beat, stops the run; the note shown (`fixLine`) is a chord tone the chord has not had yet in the bar, the nearest to the note before. Since 1 Jan 2027 (the player's ask) Fix mistakes is on Double Stops too (`canFix` takes `dsOn()`): a pair not heard whole, or a wrong note, goes back a bar; `fixLine` gives the low note where it was played before, or the lowest that leaves room for the high one, and the high one that distance above; both at once, both notes of the pair are shown (`fixHints`), and `heardAs` says what was missing of the pair, on the pair's own beat. Checked with `?sim` on Autumn Leaves bars 29–32, both at once, in Real-Time and in Stepped: back a bar, notes shown, three right, on to the end. One after the other (`roll`) was not tried. Checked in headless Chrome with `?sim` at 412x860 on Freight Trane bars 1–4 with Any chord tones: four times round with Fix mistakes (back a bar, note shown, three right, on to the end), and Until I stop with the metronome and with Music (sets of 16, 16 and 11 points as worked out by hand, Stop gave the last full set, Pause and Resume worked).
Before that it asked a 3, 5 or 7 at random (`cur.q`, `cur.names.set`, `dealCustom`, `askWant`, `placeAsk`): that code is still there but nothing opens it.

Free play (27 Dec 2026, the player's design; exercise `free`, flag `fp`, section "Free play" in app.js): the first row of each tune's exercises
(`renderExHome`) opens the chorus with the track (`openFree`, `cur.fp` = `{ key, mode, last }`, key `fp-<tune key>`), Real-Time only (the mode row is
hidden and `prefs.mode` put back on leaving), any notes, as many times round as chosen (`prefs.freeReps`, `FREE_REPS`, the menu in `#ap-row`;
`goesRound`/`roundsOf` share Walking's way of going round, `freeAgain`). Nothing is passed. `freeBar(r, b)` scores a bar a bar late, as Walking
does, since beat 4 is judged by the note landed on: beats 1 and 3 a chord tone 1, the 6th or 9th 0.75, another scale note 0.5; beat 2 a chord or
scale note 1, a note outside the scale 1 when a half step from beat 3; beat 3 outside the scale 1 when it passes by half steps from beat 2 to
beat 4 (a chromatic run: an arrow on the slot, said as it happens, listed in the results); beat 4 a half step or a scale step from the next beat 1 as played 1 (the scale step was 0.75 until 28 Dec 2026: the player's ruling, G into F leads in),
the fifth 0.75 (`apKind`), another scale note 0.5; anything else and no note 0 (never less); the same note as the beat before
half. While it is played a slot shows only the note and its octave (27 Dec 2026, the player's wish); `freePaint` grades the page when the run is over:
slots turn green, amber (`.slot.some`) or red, with the octave over every note and its number under it (a chord tone's, or for any other note its place above the root from `CL_DEG`, since 28 Dec 2026, the player's ask: before it a note outside the chord had no number and its octave dropped underneath) and the kind of each approach, and tapping a bar says what
each beat earned and why. Since 1 Jan 2027 (the player's ask) it says only the beats that lost points; a bar with nothing lost just gives its score. The score is out of 100: 90 for the
notes, 10 for range (the span holding the middle four fifths of the notes, none at `FREE_LO` = 12 semitones, all at `FREE_HI` = 24). `freeEnd` keeps a run in `tracker-free` (last 30 a tune; one stopped inside its first
time round is shown but not kept). After the run the page stays (28 Dec 2026, the player's design): `freeAgain` and `freeEnd` keep each time round as a page (`F.pages`: its bars, whys and score), `freeNav` fills `#fp-nav` under the bars with ‹ › to page through them (`freePage` draws one again, graded) and a Full report button, which calls `freeShow`.
The report (27 Dec 2026, the player's aim: which chords earn the least, and why, so as to build an exercise on them; before it came a table of
every pitch, one of each chord's scale and a grid of stat cards, none of which spoke to them). `freeRank(pool, tc)` scores each chord over the
runs in `pool`, which is one run only since 28 Dec 2026 (the player's ask: ten bad takes before a good one were most of what the report showed; `FREE_POOL` = 5 now only says how long the bars are kept; a chord is ranked from two beats): the points earned on its own four beats as a percentage (beat 4 is how the chord is left; until this version a chord
was given the beat 4 before it), less `FREE_NEVER` = 15 for each of its numbers never played, counted only up to what its beats in the run ask for (`freeNeed`, 28 Dec 2026, the player's ruling that a chord that came once for two beats cannot owe all four: one number from 2 beats, two from 4, three from 8, four from 16; `r.short` is the count charged; before it every missing number cost, from 8 notes) and less `FREE_DULL` = 20 when
one shape (the numbers of a bar in order, a half-bar chord has two) fills `FREE_SAME` = 0.75 of its bars (from `FREE_FEW` = 4): a chord always
played 1 5 1 5 is not wrong but is the hand shape the player wants out of. The penalties and the cut-offs (solid from 90, getting there from
75) are the app's own guess. `why` is what cost most: beats 1 and 3, beat 2, beat 4, a number never played, one shape. The page is a card for every chord (`.fp-chip`, four to a line), the lowest score first, left to right and top to bottom
(28 Dec 2026, the player's design; before it the three weakest came first as big cards and the rest in the tune's order): its name, score
and in two or three words what cost most (`brief`). The lowest is selected when the report opens. Tapping one gives that reason in a sentence (`freeWhy`: "is often" only for a beat that came more than once, and beat 4 says the share it earned, not that it did not lead; a beat that had no note, or the note before it again, is said as that, counted by `freeRank` from `br` as `gone` and `rep`, as "outside the scale" was said of a beat with no note) with a button that starts the
exercise for it (`.fp-do`): Top to bottom on the chord for wrong notes, Approach notes on the chord for sameness, Approach notes on the chord
and the next for beat 4. `freeDrill` opens it as a custom quiz (two Backs first, through `afterBack`, run by the popstate handler, so Back
from the quiz goes to the Progress page, then home). Tapping also says
what is behind its score, as a list with a bold heading to each line (`.fp-sl`: Score, Beats, Numbers, Lands on, Shapes, Cost most): beats, numbers, landings, shapes, and under that every recent time the chord was played (`freeBars`, the player's ask,
to compare how it is got through each time: the last `FREE_SHOW` = 12 bars with it, in the tune's bar order, newest first within a bar, each note with its number and coloured by what it earned; since 28 Dec 2026, the player's ask, with the bar before and the bar after,
faded at the outer edge, one to a line, or for a chord with half a bar the half before and the half after, two to a line; since 28 Dec 2026, the player's ask, each says which time round it was, "time 2", when the run had more than one (`brRounds`), and a tap on one closes the report and shows that time round on the Free play page with the bar selected: `freeGoto`, which uses the run's pages, or for an older run, from Last report, pages made again from `br` by `freeRebuild`, scored by today's rules; from the tune's list it opens the Free play page first. Checked in headless Chrome with `?sim` on all three ways in). The bars are kept with a
run as `br` (bar, four notes, the note landed on, four scores, and since 28 Dec 2026 the time round), only for the last `FREE_POOL` runs. Without a chord tapped it is one phone screen. Kept with each run for it, by chord: `bt` (points and
times by beat), `dg` (times each number, fifth count other notes), `ld` (landings, by `freeVisit`), `sh` (shapes). The whole-song score is in
the heading, the status line and the home row. A tune's last report can be opened at any time (28 Dec 2026, the player's ask): a Last report
button (`freeLastBtn`) under Free play in the tune's list and on the Free play page calls `freeLast(key, home)`, which makes the report again
from the runs kept (`freeShow(old)`; `fpShown` is the report on the page, and from the tune's list `freeDrill` has one Back to do, not two).
Beats 2 and 4 match the exercises since 1 Jan 2027 (the player's ask): beat 2 earns 1 for a note between beats 1 and 3 (`aimFits`) or any chord tone, 0.5 for another scale note (with no beat 1 or 3 to go by, a scale note earns 1); the half step from beat 3 no longer earns by itself. Beat 4 earns 1 for a half step either side of the landing or a whole step above it; a whole step below is 0.5, as another scale note; the fifth stays 0.75. Checked with `?sim` on the B♭ blues in Real-Time: five planned bars earned what was worked out by hand. Tuning and timing
are not scored; a note that earned nothing is left off the Progress page. The table is on the (i) page (`FREE_TABLE`); its weights are the
app's own guess, the habits behind them are from the reference (Mitchell's beat 3, Chambers's approaches, Friedland's fifth).

Top to bottom first (22 Dec 2026, the player's plan; `FOCUS` = true; on hold under `EXLIST`). The home page is `renderFocus`, not the levels:
the tunes in `FOCUS_TUNES` (B♭ blues, Autumn Leaves in G minor, All of Me in C, fewest tonal centres first, then Groovin' High in E♭, added 23 Dec 2026 as a tune the player is learning new; its changes are the Weimar Jazz Database's for Gillespie's 1945 solo, and Freight Trane in A♭, added 26 Dec 2026: Tommy
Flanagan's 12-bar blues, its changes from the chart the player gave, ♯9s left off), each with
a daily test (`openTest`, key `ft-<tune key>`): Top to bottom through the chorus from a start note picked for the day
(`pickStart`, seeded by tune and date, written in beat 1 with its direction; `cur.start`, used by `sweepPath`). Only
the first full run of the day at the tune's test tempo is kept (`tracker-tests`: `ftests`); later runs are practice
from a random start. Scored by notes (`fRight`): right means the wanted note, not `near`, and in Stepped right the
first time (`run.slip`); 90% passes (`F_PASS`). Tempos `FSTAGES` (Stepped, then 60 to 160): three passes in a row up,
two misses in a row down (`fClimb`); the tune page has a select to set it by hand. Intonation (share within 20 cents,
pitches most often out) is shown, not judged. Each miss is a spot (`spotOfMiss`): the first beat of a chord is the
change into it (taken as the whole ii–V–I when it is part of one), any other beat is the chord. A spot missed in 2 of
the last 5 tests (misses before a closed drill of it do not count) becomes a drill (`fSpots`, up to 3 open per tune,
`tracker-focus`: `fstate[key].drills`), played on its own page (`openFDrill`, key `fd-<tune key>-<spot id>`, about
eight bars of just those chords, a new random start each run). `CLEAN` runs in a row with one miss at most (`fOK`: 90%, but always one miss allowed, as a drill is 16 notes), at the test tempo or
faster, do it for the day; it closes when the test is clean there on three tests since it opened. Drills are locked
until that day's test. The home page has a map of misses by bar over the last five tests (`.fmap`). Levels, cells and
the other exercises are on hold: their code and data stay (set `FOCUS` false to bring them back). All of Me has no 6
chords: C6 and F6 are △7, Fm6 is Fm7.

What was played (23 Dec 2026, the player's ask: the Progress page was always blank, as it was made from tune
sessions only and the exercise list makes none). `keepNotes(r)` runs in `endRun` and before each Walking round is
cleared: every note of any run, Real-Time or Stepped, that was not wrong, on a rest or tapped on the keyboard (`n.kb`)
goes into `tracker-notes` under the chord it was played on. The Progress page starts with it (`notesPage`): a strip
from F1 to E4 for each chord (`rangeStrip`; the chords by root from C to B, and on a root in the order of `TYPES`, major to diminished, since 28 Dec 2026, the player's ask, to find one by name; before it the most played came first), then the notes map from the same totals (`notesMap(P, from)` now takes
its totals), and a chord's page (`notesChord`, view `nchord`) has a row a note: times played, share within 20 cents,
average lean. `prefs.nspan` is `w4` (last four weeks played) or `all`. The tune-session grid follows under "Tune
sessions" when there are sessions.

The home page and the songbook (29 Dec 2026, the player's design). Home (`renderExHome` -> `renderSongs`) is every tune by name and
key and nothing about its exercises; a box filters by name (`plain`: no accents or punctuation), a pin keeps a tune at the top
(`prefs.pins`, tune keys; the first tunes start out pinned, as they were the whole list before), and Progress sits beside the box. The
Next button and the practice history (Today) are gone, at the player's wish, and with them `nextStep`, `openToday` and the setting Minutes
a day; the minutes (`tracker-time`) and `tracker-log` are still kept. What was passed on a tune is on its own page (`homeTune`).
Under the list, `#sb-line` opens the songbook: `sbUpdate` signs in to Google Drive (scope `drive.file`, with Slowdowner's client ID, which is
in localStorage `gdrive_client_id` as both apps are on the same site; else it is asked for. Never put the ID or a tune file in this public
repo), reads every `<title> - Chords.musicxml` that is new or changed (the player edits them in MuseScore) and keeps them all in
`tracker-songbook` (about 170 KB for 148 tunes; not in the backup), so tunes open offline. It only reads. It never updates by itself: signing in needs a tap.
A songbook tune is a tune like the others: `{ id: 'sb<name>', name, minor, sb: its row }` in `sbTunes`, key `pt-sb<name>-<k>`, found by `tuneOf`,
its chords from `sbSpec`. Autumn Leaves, All of Me and Freight Trane are in the songbook too, but the app's own ones stay, with the results on
them (`SB_HAVE`); so a change to those three in Drive does not reach the app. What the app cannot play as written: a chord with a 6 or a
triad is its seventh chord (the first tunes' rule), 9ths, 11ths and 13ths are left off, a bar uses the chords on beats 1 and 3 only
(`sbHeld`), and N.C. keeps the chord before; the tune's page says so (`sbChanged`). Tunes in 3/4 are listed, greyed, and do not open. Three
chord types came with it: `sus7`, `aug7`, `mmaj7` (`FIVE` = the first five, the columns of the tune-session grid).
The title of a song's or an exercise's page (`h1.prog`) has a line of its own under the header's buttons (the player: there was not enough room
for it), so the box under it no longer repeats the exercise's name.
Checked in headless browsers: on every 4/4 tune the chords shown are those of the original iReal chart, and each exercise's own written
line, played in Stepped, gives 100%.

## app.js, top to bottom

**Constants.** (Levels: see above.) `TYPES` (maj7, 7, m7, m7b5, dim7, and for songbook tunes sus7, aug7, mmaj7, each with `iv` intervals and `deg` labels),
`EXERCISES` (below), `BEBOP` (eight-note scales per type), `LOW = 29, HIGH = 64` (F1 to E4: notes outside are
ignored by `heard()`), `LOOPS` (tempo to drum file; 160 plays the 180 loop slowed), `BUILD`, `SCALES` (seven-note
scale per type, used by `inScale`), `KINDS`/`PBARS` (progressions 25, 51, 251 as bar patterns over `trio()`),
`TUNES`, `PATH`, `EV = 4`, `RULES`, `MIX_D`, `OPEN_MAX = 3`, `STUCK_DAYS = 4`, `CS = 18`, `ROUNDS = 4`,
`NEAR = 0.75`, `IN_TUNE = 20`, `JOINCAP = 2`, `B3CAP = 4`, `CELL = 4`.

**Tunes.** `TUNES` has six; the home page shows those in `FOCUS_TUNES` that are not marked hidden (its third value; `focusTunes()` leaves them out, `listTunes()` has them all). Groovin' High is hidden since 27 Dec 2026, the player's wish for now: its code and results stay. The first three: Blues (`bl`, the plain Tenor Madness changes since 21 Dec 2026: I7 IV7 I7 I7 | IV7 IV7 I7
I7 | ii7 V7 I7 V7, the player's choice for a first tune), Autumn Leaves (`al`, minor: `k` is the relative major, so G minor is
`k = 10`), Giant Steps (`gs`). A chord is `[semitones above k, index into TYPES, spell as sharp]`; `bars` is one word
per bar of one or two chord letters, the second chord starting on beat 3. 4/4 only. `PATH` is the order they open
in; `openTunes()` keeps two unsettled tunes open, and `settled(key)` = three sessions or more and no open exercise.
Keys: a tune is `pt-<id>-<k>` (`tkeyOf`), a progression `p<kind>-<maj|min>-<k>` (`pkeyOf`), a chord
`<root>-<typeId>` (`chordOf`). `tuneChords(key)` gives `{ prog, half }` per bar; `chordOnT(tc, beat)`.

**Storage** (`load`/`save` on localStorage, all per browser and origin):

- `tracker-sessions` - array of tune sessions (format below). Max 600; `ev` is dropped from all but the last 150.
- `tracker-work` - exercises by tune key: `{ 'pt-al-10': [w, ...] }` (format below).
- `tracker-progress` - best score per tempo for an exercise page: `{ 'called:p25-maj-10': { 80: 12 } }` (`pkey`;
  ids `tones`/`triad` are stored as `g`/`g3` by `pre()`).
- `tracker-log` - what was played or passed per day: `{ '2026-12-19': { 'walk:pt-al-10': ['80'] } }`.
- `tracker-time` - seconds practised per day, counted by a 1 s `setInterval` only while a run is on.
- `tracker-prefs` - `mode` (`rt`/`step`), `backing` (`click`/`drums`), `tempo`, `pins` (tunes kept at the top of the list),
  `drumVol`, `pianoVol`, `shut` (folded tunes), `view` (`marks`/`bars`), `pstage` (Progress tempo), `fbA` (cello
  A string on the fingerboard).
- `tracker-notes` - every right note played with the instrument, by week and chord: `{ week (its Monday, ms): { chord key:
  { midi: [played, measured, within 20 cents, cents added up, cents off added up] } } }` (`keepNotes`).
- `tracker-songbook` - the songbook's charts, copied from Drive (not in backups).
- `tracker-latency` - seconds (see the listener). `tracker-backup` - time of the last export (not in backups).
- Day keys come from `today()`: `YYYY-M-D`, not zero-padded.
- Backup (`KEPT`, Settings) writes all of these except `tracker-backup` to one JSON `.txt`; import replaces them.
  "Clear my progress" removes sessions, work, progress, log, time; prefs and latency stay.

**Session record** (`closeSession(r)`, only for a Real-Time Walking run on a tune with 8+ bars judged):
`{ d, t, key, stage (tempo as a string), rounds, bars, acc (% bars right), tune (% notes within 20 cents or null),
cents, lean, used, of (chord-tone pitches F1-E4 played / available), n ({ chord: { midi: count } }), why
({ slip, miss, b1, b3, b4, half }), ev, won, fresh, ch, pt }`. `ev` is flat, `EV = 4` numbers a note:
`pos` (`((round-1)*BARS + bar)*4 + beat`), `midi`, `cents` (or null), status (0 wrong, 1 right, 2 right but 50-75
cents out, 3 approach never judged, 4 no note). `ch` (`chordStats`, 18 numbers per chord key, see the comment
above `CS`) and `pt` (`pitchStats`) are cached totals that outlive `ev`. Stepped runs never make a session; old data
may still have `stage: 's'`.

**Measuring and exercises.**
- `facets(tc, sessions)` returns `{ id: { a, n, v } }` from `ev`: `b1`, `b3` (chord tone on beat 1/3, also per
  chord `b1:Cm7`), `ap` and `ap>Cm7` (beat 4 a right approach by `apKind`: half step `h`, scale step `s`, or the fifth
  `d` via `isFifth`), `mix:h/s/d`, `bal:` (half steps from the less-used side), `deg:Cm7:k`, `nr1:` (beat 1 not the
  root), `ord:` (not the commonest beat 1/3 pair), `rng:` (span against `reach()`, the player's own range from
  `myRange()`), `in:<midi>` (within 20 cents).
- `RULES` gives each kind `min` (count before judging), `bad` (open an exercise below this), `goal` (held three
  sessions running closes it), `sev` (priority); `MIX_D` overrides for `mix:d`; `goalOf(w)`.
- `weaknesses(F)` filters and sorts. `review(s)` runs after each session: closes exercises whose `streakOf` is 3,
  opens new ones (at most `OPEN_MAX` besides one `rng` and one `in`, one per chord, needs two rounds or more), runs
  `stuck()` and brings back one parked exercise after 14 days.
- `drillFor(tc, p)` picks the drill: `b1`, `deg`, `rng` → `called` (`opt.tone`/`on`, or `opt.oct` for exact
  pitches); `b3` → `targets` with `opt.free` ("played as Walking"); `ord` → `targets`; `ap`, `bal` → `approach`;
  `mix` → `approach` with `opt.ap` on the tune's ii–V–I; `nr1` → `walk` with `opt.noRoot`; `in` → `intone` with
  `opt.pitch`. `progFor(tc, ch, pref)` finds the ii–V, V–I or ii–V–I of the tune the chord sits in.
- `stuck(w, s)`: every `STUCK_DAYS` passed days, if the tune number has not moved a quarter of the way, move the
  drill to the ii–V–I, then require the tune's tempo (`w.at`), then park it. `tooHard(w)`: three failed days → the
  chord alone, then advice to use Stepped.
- An exercise (`w`) is `{ id, kind, c, k, m, key, stage, t, base, a, n, x, drill: { ex, prog | chord, opt }, days,
  last, fails, won, parked, back, mark, ref, at, note }`. `wText(w)` and `drillName(w)` put it in words;
  `histOf(w)` is its number in each later session at the same tempo. `record(r)` marks a pass (`w.days`).

**Exercises** (`EXERCISES`, each with `label`, `play` text, `demo` line, `max`/`pass`). Scored either by marks in a
grid (`marks(ex)`: `grid` or `join`) or bar by bar in `judge()` (1, 0.5 for a `rep`/`near`, 0).
- `walk` (Walking, what a tune plays): `placeWalk` + `landWalk`. Beat 1 and 3 chord tones, beat 2 free, beat 4
  `wait`s until the next note lands and is judged by `apKind`. Bar-scored; four `ROUNDS`, each round `record`ed.
- `called`, `targets`, `approach`, `approachdown`, `climb`, `enclose`, `arpexit`: `placeJoin`, scored by `joins()`
  (landing by side), `beat3s()` (targets) or `landings()` (called, or one approach kind via `oneKind`), drawn by
  `tallyJoin()`. Bar starts come from `startOf(b)` (`calls` for Called tones, built by `newCalls`/`callPitches`).
- `tones`, `triad`: `place()` with `counts()` (tone × beat) and for `tones` also `moveCounts()` and the `SHAPES`
  bar view (`barGrid`). `bebop`: `placeLine`/`lineAt`. `intone`: `placePitch`/`tunePitch`/`judgePitch`.
- Only `walk`, `called`, `targets`, `approach`, `intone` can be reached: `drillFor` never picks the others, and
  pages open only from a tune or an exercise. Their code is Walker's and still works if `cur.exId` is set.
- `SCALE() = BARS / 16`: a tune page has its chorus as `BARS`, and max, pass and grid caps scale with it.
- Pitch slack: a note 50-75 cents off that would be right as the neighbouring semitone is taken as it, `near`,
  half credit (`take()`, `half()`). The report counts a note in tune within `IN_TUNE` = 20 cents.

**Modes.** `prefs.mode`. Real-Time (`rt`): four count-in clicks, then metronome or Music (drum loop + piano
comping, `compBar`/`voicing`/`pianoNote`, scheduled ahead in `tick()`); each note goes to the nearest beat
(`(t - latency - run.start) / run.spb`), and a bar is judged 0.4 s after it ends. Stepped (`step`): no tempo,
`run.pos` waits for a right note, wrong ones count as slips, `backspace()` undoes; no session, score or pass is
kept (practice time still counts).
`start()`, `endRun()`, `again()` (next Walking round), `finish()`, `stop()`, `sessionEnd()`.

**The listener in app.js.** `connect()` (`usb.js`): `getUserMedia` with echo cancellation, noise suppression
and auto gain off, an AudioWorklet (`CAPTURE`) posting 2048-sample blocks stamped with AudioContext time to
`liveListener(sampleRate, 0.5, dropped)`, whose notes go to `heard()`. Latency: `latency` starts at
`outputLatency + 0.02` and every Real-Time note nudges it 15% toward its offset from the beat (clamped 0-0.4 s),
saved at the end of each run. So timing is never judged: an early or late habit is absorbed into `latency`. The
cursor (`tick`) uses `outputLatency` only. `heard()` also drops a repeat of the same note inside a bar (ringing).

**Views.** Home (`renderHome`, `renderSongs`). Tune/progression/chord page (`openTune`, `openProg`, `openChord`, `page`,
`whyHere`, `buildBars`, `labelBars`). Report (`renderReport`, `strengths`). Progress (`renderProgress`: chord grid,
family and chord pages via `pstack`, `measure`, `weeksAt`, `notesMap`, `chordChart`).
Fingerboard (`fingerboards`, the lightbulb: F C G D with an A-string switch, in fifths). Info (`#info-btn`).
Settings (`#backup`: Music volumes, backup, clear). Back navigation is `history.pushState` plus one
`popstate` handler.

## listen.js

`liveListener(sr, sensitivity, onDrop)` returns `{ push(data, t) }`: give it each block with the AudioContext time
of its first sample; it returns notes `{ t, midi }` (fractional MIDI, sounding pitch) about 0.22 s after each
attack, from a 1.5 s buffer, using `detectOnsets` (spectral flux, backtracked) then `pitchOver`. Soft attacks
under a ringing note count only if a new pitch came in (`rise >= 0.55`); `onDrop` gets `{ t, midi, why: 'unsure' |
'ring' | 'soft', conf, rise, ratio }`. It throttles itself to about a third of the CPU and skips silence (< 0.004).

`pitchOver(x, sr, t, end)` reads 0.155 s from 25 ms after the attack (as the live listener calls it), decimated to
about 12 kHz. Candidates: every semitone MIDI 28-76 (E1 to E5), plus YIN dips between 1000 Hz and 38 Hz, plus
their octaves under 700 Hz; each scored by harmonics that rose with the attack. A candidate whose fundamental is
under 0.08 of its 2nd-4th harmonics is cut to 5%. It was 0.25 until 29 Dec 2026: on the player's cello (SoundClip, a clip-on
piezo) the fundamental of the F and C strings is 0.12 to 0.25 of the strongest overtone (the bass: 0.4 and up), so they were read
a twelfth too high. The same day: when the level dips just before the attack (a finger stopping the ringing string), only what was
left of the ring is taken away from the new note (`left`). Found from the take `listen-test-cello-open-60bpm-2026-12-291328.wav` (7 of
10 right before, 10 after; the five bass takes the same as before). Checked too on real notes of both instruments mixed over a ringing
one: cello 72% right before, 94% after, bass 98.5% and 99%; what is left is mostly a new note under a ring that shares its overtones.

Range: F1 (43.7 Hz, MIDI 29) is the lowest note on both instruments; the reader goes to about 38 Hz, but a 0.155 s
window holds under 7 cycles of F1, so check low F, F♯ and G on a real take. The top is set by `HIGH = 64` (E4) in
`app.js`, which is low for the cello (open A3 is MIDI 57). Raising it past 76 also needs the grid in `pitchOver`
changed, and changes `rowsOf`, `of` ("notes used" denominators, so old sessions compare differently), the notes
map, `callPitches` and the keyboard range. Plan question 6 (cello as its own profile) bears on this.

`../practice-calendar/tools/pitch-test.html` is a pitch test page, but it tests practice-calendar's own listener
(rhythm-practice's `detectOnsets`/`pitchAt`), not `pitchOver`/`liveListener`.

## Conventions

- No build, no dependencies, no framework: edit the files and reload. Keep it that way unless the player agrees.
- Code: dense one-line arrow helpers, `$` and `el(tag, cls, text)`, short names (`tc`, `ch`, `w`, `s`, `r`), state
  in module-level `let`s (`cur`, `run`, `slots`, `barEls`). Comments are full plain sentences saying what and why,
  placed above the thing; asides go in brackets at the end of a line.
- UI text: plain sentences, British spelling ("practise", "practised"), no jargon, real music symbols (♭ ♯ △ ø °
  – ’). Chord tones are said as degrees (1 3 5 7). A new exercise needs its `play` text and a `demo` line.
- Commit messages: one plain sentence about what the player will see ("Beat 4: the fifth above follows the scale").
- Pitches in code are sounding MIDI numbers; `noteName` uses flats with scientific octaves (G2 = 43).

## Known limits / to check

- The listener has not yet been checked on the player's real bass or cello: run tools/listen-test.html (PLAN Phase 0).
  (The check page lists every input; the app itself needs `?any` to open a non-USB one.)
- Timing is never judged (see latency above). One input channel. USB only by default.
- Eight chord types, two chords a bar at most (second on beat 3), 4/4 only.
- The piano needs a connection the first time; with no piano within 5 s, Music plays drums alone.
- Stale or dead code: the comment above `LOW`/`HIGH` about "a row of the home page" and "Required/Additional"
  exercises is from Walker; `whyHere()` reads `EXERCISES[...].why`, which no exercise has; `ex.beats`, `ex.first` and
  `noRepeat` are never set; the comment above `placeLine` describing `'ok'/'rep'/'no'` belongs to `place()`;
  `musicTempo()` and the greyed tempo buttons no longer matter since every tempo has a loop; the last comment in
  `listen.js` (`expected:` / `played:`) describes code that is not there.
- Wording that does not match the code: the `facets` comment and the Progress row "Half step into it" say half
  step, but `ap` counts any right approach (half step, scale step or fifth). The (i) page for an exercise shows
  `RULES[w.kind].goal`, which for "More fifths on beat 4" (`mix:d`) says 25% though the goal is `MIX_D.goal` (10%).
- PLAN.md speaks of `prefs.target`, which is gone (it was minutes a day). It also lists
  Stepped as a tempo stage of a session, but Stepped runs are never kept.
