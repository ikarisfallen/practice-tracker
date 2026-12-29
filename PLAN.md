# Plan: levels, tunes and the masters' cells in Practice Tracker

Written 21 December 2026. Not built yet. The research behind it is in
`../cellobass-tools-utils/research/reports/Walking bass expert reference.md` (git-ignored there): the sections "The grammar",
"How the masters compare", the recipes table and "A practice sequence". Slowdowner stays a separate app for
transcribing the masters; this plan does not depend on it.

## Now: the exercise list (22 Dec 2026, evening)

The player's design, like Guitar Hero: a list of tunes; each tune a list of exercises (Top to bottom two a bar, Top
to bottom on every beat, then the masters' patterns through the whole chorus); each exercise seven tempos, Stepped to
160, one run at 95% passing a tempo and opening the next, each exercise opening when the one before is passed. The
list shows each tempo's best score and how fresh its pass is. The goal is every exercise on a tune passed at 160.
The daily test and its drills (below) are on hold. More tunes later.

## Before that: Top to bottom first (22 Dec 2026), on hold

The player put the levels and the cells on hold to work on Top to bottom alone, as the daily test of knowing a tune:
B♭ blues, Autumn Leaves and All of Me, each tested cold once a day (95% of notes, three days in a row before the next
tempo, Stepped then 60 up to 160), its misses broken into drills on the chords and changes missed in 2 of the last 5
tests. Built 22 Dec 2026 (see CLAUDE.md). Later, the same test and drills with other lines: chord tones on 1 to 3 and a
passing tone on 4; enclosures; chord tones on 1 and 3 and scale tones on 2 and 4. The sections below are the plan
before this, on hold.

## The goal

The player learns to walk by a small set of rules the research supports, tested on tunes, with exercises pulled out of
the tunes only where they are needed. On top of the rules the player learns the masters' own patterns (cells) and uses them
in tunes. The player is motivated by a clear challenge (a level, a tempo, a pass mark) and wants to see over weeks that the
exercises are changing how the tunes are played.

## What Tracker already does (keep it)

- A session is a tune played in rounds at a tempo stage (60, 80, 100, 120, 140 or 160; Stepped runs are not kept). Every note is kept.
- `facets()` measures the session: chord tone on beats 1 and 3 (`b1`, `b3`), beat 4 landing by a half step, scale
  step or the fifth (`ap`, `mix`, `bal`), which chord tones are used (`deg`), beat 1 off the root (`nr1`), variety of
  beats 1 and 3 (`ord`), range per chord (`rng`) and tuning per pitch (`in`).
- `review()` turns the weakest of those into exercises, placed by `progFor()` on the ii–V, V–I or ii–V–I of the
  tune the chord sits in. An exercise closes when its number has held for three sessions running on the tune. One
  that is not showing on the tune is moved closer to it (`stuck()`), and one that will not pass is made easier
  (`tooHard()`).
- Tunes open along `PATH`. Progress has a chord grid, weekly lines and tuning per note.

That loop (play the tune, drill the spot, prove it on the tune) is the core of this plan. Nothing below replaces it.

## 1. Levels: a rule set for playing a tune

A level says which rules count on a tune. Every facet is still measured and kept, but only the current level's
facets (and the levels below) can raise exercises and decide a pass. That keeps the feedback on one thing at a time.

| Level | Name | Facets that count | Pass on the tune | Master model (for listening) |
|---|---|---|---|---|
| 1 | Roots and form | root on beat 1, in a two-feel (two notes a bar) | root on beat 1 in 90% of bars, no lost bars | Brown's two-feel blues chorus; Sam Jones, "Autumn Leaves" |
| 2 | Chord tones | every beat a chord tone, four to the bar | 85% of beats | Carter's first chorus (*Building Jazz Bass Lines*) |
| 3 | Step into the change | `b1`, `b3`, `ap` | `b1`, `b3` 85%, `ap` 80% | Chambers ending the V on its 5th; Mitchell from above |
| 4 | Both sides, all kinds | add `mix`, `bal`, and a new `b2` (beat 2 is a connector) | as now (`RULES`) | Mitchell, "Yardbird Suite" |
| 5 | Off the root | add `nr1`, `deg`, and a new root-share band | root on beat 1 between 50% and 75%; `b1` still 85% | DeBoo's landmark drill on a Chambers chorus |
| 6 | Line shape | add `ord`, `rng`, and new `rep` (no bar repeated in a chorus) and `dir` (direction changes) | as set | Gourlay's Chambers lines |
| 7 | Cells | the cell of the week used where it fits (section 3) | used in most of the places it fits | the cell's source |

- Pass = every facet of the level at its goal in three sessions running at the current tempo stage, the same rule
  exercises use now.
- **Tempo ladder.** Passing a level at a stage offers the next stage up, until the tune's target tempo (a new per-tune
  setting; `prefs.target` is the minutes-a-day goal, not a tempo). At the target tempo the next level opens on that tune.
- A newly opened tune starts at the highest level passed on any tune, one tempo stage lower than that tune's target.
- Level 1 needs a two-feel mode: walking-trainer has "Notes per bar" (4, 2 or 1), which can be ported.
- The numbers come from the research: about 2 roots in 3 on beat 1 in play-alongs (FiloBass), about half on
  Chambers's and Carter's records (Nurmi), 65% Mitchell, 77% Brown. The level 5 band keeps the player out of both
  extremes: back to the root every bar, or never on it.

## 2. Rule refinements from the research

1. **Beat 3: chord tone or colour.** Count the 6th and 9th as right on beat 3 (Mitchell's "Up Blues": 53% strict
   chord tones, 83% with 6ths and 9ths). A chromatic note on beat 3 inside a run of steps is allowed from level 6.
2. **Beat 2: a connector (new facet `b2`).** Right when it is a chord tone, or a scale or chromatic step from the
   beat 1 note or towards the beat 3 note. A leap to a non-chord tone on beat 2 is the thing to flag. No source asks
   for a dissonance on beat 2.
3. **Beat 4: two more kinds.** `apKind()` knows half step, scale step and the fifth above. Add the whole step from
   above even outside the scale (Chambers's usual ending), the repeated note (about 7% of arrivals in FiloBass), and
   the V's root leaping up a fourth or down a fifth into I (about 14%, routine in Brown). The last two count as right
   only from level 4, and only into a I or i.
4. **Root share as a band, not a minimum.** `nr1` now only flags too much root. Level 5 adds the other side.

## 3. Cells: the masters' vocabulary

A cell is a short pattern in scale degrees, tied to the chord situation the master used it in, with its source.

| Cell | Whose | Fits | Example | Source |
|---|---|---|---|---|
| 1-7-b7-6 → 5, or 1-7-6-b6 → 5 | Chambers | a chord moving to its own 5th; a ii going to V (lands on the V's 9th) | C7: C B Bb A → G | DeBoo, *Walk Like Paul Chambers* |
| 1-1(eighths)-b7-b6 → 5 | Chambers | V7 in minor | D7 → Gm: D-D C Bb A → G | Gourlay, "Autumn Leaves" |
| ii 1-b7-6-b6 → V 9-b9-1-5 | Chambers | ii–V, the V's root delayed to beat 3 | Dm7 G7: D C B Bb \| A Ab G D | DeBoo ("delayed resolution") |
| 1-b7-5-1, then up a fourth | Brown | a dominant resolving down a fifth | G7 → C: G F D G → C | DeBoo, *Walk Like Ray Brown* |
| 1-2-b3-3 or 1-#1-2-3 | Brown | root moving up a fourth (ii–V, V–I) | Dm7 → G7: D E F F# → G | DeBoo |
| 1-3(low)-4-#4 → 5 | Brown | I to V (bar 11 into 12 of a blues) | F → C7: F A Bb B → C | DeBoo |
| ii 1-b7, V 3-1 (two beats each) | Brown | ii–V at two beats a chord | Dm7 G7: D C \| B G | DeBoo |
| ii 1-3-5-7, V 3-5-9-1 | Crosby | ii–V in one cell | Dm7 G7: D F A C \| B D A G | Khan 2017 |
| 1-5 \| 1-5 | Mitchell | bar 12 of a blues, played the same every chorus | C7: C G \| C G (in F) | *Four!* tallies |

How the app uses them:

- **A new exercise kind, `cell`.** Every bar whose chord fits the cell asks for it, so it is scored note by note,
  octave-free, like Called tones. It goes on the tune's progressions through `progFor()`, then round the keys.
- **Spotting cells in a tune session.** For each bar, compare its notes (pitch class and direction) with the cells
  that fit that chord. New facet `cell:<id>`: times used out of the places it fits.
- **Cell of the week (level 7).** One cell at a time, chosen by the player or by the app from the ones already passed as an
  exercise. The tune report shows where it was used and where it could have been.
- **Cells change the judging.** A bar that matches a cell in a place it fits gets that cell's exceptions, labelled:
  Brown's leap into I is a right landing, and Chambers's delayed root is not a wrong beat 1. That is how the app
  teaches where the rules bend: only in the masters' documented ways.
- The catalogue is data (a `CELLS` list), so cells found later while transcribing in Slowdowner can be added by hand.
  A link from Slowdowner is out of scope.

## 4. Feedback timing

Add a setting, **Marks: as you play / after the chorus**. Tracker now shows an arrow on beat 4 until it is played.
Motor-learning research (the guidance hypothesis, general learning research, not one of the bass sources) finds that
constant live feedback helps in the moment but weakens what is kept. Time also comes first: reacting to marks makes
players stop or rush. Default to after the chorus for tune sessions, and keep live marks for Stepped and for drills.
After a tune session, ask three questions before showing the numbers: did it swing, did it lead into each change,
did I hear the form? Keep the answers with the session.

## 5. Tunes

**Order (decided 21 Dec 2026):** easy to hard by the number of tonal centres (keys the tune moves through: All the
Things You Are, with its many key changes, comes late). Count them from each chart rather than by ear: every ii–V
and V–I points at a key, so the number of different keys a tune resolves to can be computed (as `progFor` already
finds the ii–Vs). A first guess, to be checked by that count: one centre (blues heads, Bye Bye Blackbird, Take the
A Train, All of Me, Doxy); two (Autumn Leaves, Blue Bossa, Fly Me to the Moon, Lullaby of Birdland, There Will Never
Be Another You, Satin Doll); three or four (Just Friends, Solar, Misty, Afternoon in Paris, Oleo, Night and Day, How
Deep Is the Ocean); five or more (Stella by Starlight, All the Things You Are, Cherokee, Airegin, Moment's Notice),
and Giant Steps last.


- `TUNES` has three tunes (a blues, Autumn Leaves, Giant Steps). Levels need more, chosen to cover the situations
  in the research: minor ii–V (Autumn Leaves, Softly As In a Morning Sunrise, Yesterdays), long chords (So What,
  Summertime), rhythm changes (Oleo), a waltz (Someday My Prince Will Come), a minor blues (Mr. PC).
- `../practice-calendar/charts/charts.json` has the changes of 58 tunes, and song-practice has iReal MusicXML.
  An importer needs to map their chords onto Tracker's five types and two chords a bar, and report what it could not.
- **Sight-walking.** Every week or two, one tune not yet opened, played once at the current level. It is the test
  of whether the drills transfer, with its own line in Progress. It opens no exercises.

## 6. Progress

- Per tune: level and tempo over time (a ladder chart).
- Per level: the facets that count, as now.
- **Style profile:** root share on beat 1, approach mix, cells used, against the masters' ranges with their sources
  (Brown about 77% roots, Mitchell 65%, Chambers and Carter about 54%; half steps about half of all arrivals).
- **Vocabulary:** each cell, the tempo it passes at as an exercise, and how often it is used in tunes.
- **Transfer:** the sight-walking line, and for each exercise the tune bars it was meant to fix, before and after.

## Phases

| Phase | What | Done when |
|---|---|---|
| 0 | **Done 21 Dec 2026 for the electric bass** (the cello is set aside for now, so `HIGH` stays at E4). The listener check (`tools/listen-test.html`, `tools/listen-replay.js`), a warning when the input is low or clipping, repeated notes counted on any beat, the listener's floor lowered to 0.002, one attack never counted twice, and `CLAUDE.md`. | Done: five real takes, 52 of 53 notes, nothing extra |
| 1 | **Built 21 Dec 2026.** Levels 2 to 5 (`LEVELS`, `CHECKS`, `levelCheck`, `climb` in app.js), the level filter on `review()`, a goal tempo per tune (`tracker-levels`), the tempo ladder; level 2 judges every beat as a chord tone on the tune page, and its drill is Chord tones. | Tried with `?sim`: level 2 passed three times at the goal opened level 3 two tempos under it; three passes at 120 moved it to 140; a level-3 tune opened only a level-3 exercise |
| 1b | **Built 21 Dec 2026**, at the player's asking: not reinforcing mistakes. An exercise is done for the day only after 2 passes in a row; two misses in a row bring it (or a tune's level) down a tempo; runs and sessions right are shown against all of them. | Tried with `?sim`: two misses took an exercise from 160 to 140 and stopped the run; two passes there did it for the day and set 160 again; two failed tune sessions took B♭ blues from 160 to 140 |
| 1c | **Built 21 Dec 2026**, at the player's asking: judged by days. A level or tempo moves up after passing on 3 days running; each day's first session at that tempo counts (the cold test), later ones are practice; exercises close after holding on 3 days; note goals raised to 90%. | Tried with `?sim` over faked days: passes on days 1-3 moved B♭ blues from 140 to 160 (a failed practice session on day 2 did not break it); on day 4 a failed first session was not undone by a later pass |
| 3a | **Built 22 Dec 2026**, ahead of Phase 2 at the player's asking: a first four cells as exercises, open at any level (Chambers's slide in its four forms, Brown's 1-♭7-5-1, Brown's walk-ups by root motion, Crosby's ii–V), in any key, with where each fits on the open tunes. Still to come from Phase 3: spotting cells in tune sessions, cells relaxing the checks, cell of the week. | Tried with `?sim`: the Chambers cell on B♭ ii–V scored 15 of 16 with one wrong note; each cell's notes laid out as in the reference |
| 3b | **Built 22 Dec 2026**, the player's design: Top to bottom, the chord tones from F1 to the top note and back through the changes, one a beat, on the tunes' choruses and the ii–V–I. | Tried with `?sim`: on C ii–V–I the line ran F1 A1 C2 D2 \| F2 G2 B2 D3 \| E3 G3 B3 C4 \| E4, turned, and came back to G1; one wrong note cost one bar, and the next was judged from what was played |
| 2 | Rule refinements (beat 3 colours, `b2`, the new beat-4 kinds, the root band); level 1 with a two-feel | Old sessions re-scored without errors; the changes listed in Settings' notes |
| 3 | Cells: catalogue, `cell` exercise, spotting, exceptions, level 7 | Brown's 1-b7-5-1 passes as an exercise and is credited in a blues |
| 4 | More tunes, importer, sight-walking. **To come straight after Phase 1** (the player's choice, 21 Dec 2026): the tunes ordered by how many tonal centres they have, counted from the charts (see section 5). | Five more tunes on the path; a sight-walk logged |
| 5 | Feedback timing, the three questions, Progress additions | Both settings work; profile and vocabulary pages show real data |

Phases 1 and 2 can be built and tried on their own. Phase 3 is the largest.

## Decided (21 Dec 2026)

- Every rule keeps being measured and shown; the report lists the current level's rules first and marks them. Only
  those raise exercises and decide a pass.
- A target tempo per tune, changeable on the tune.
- Tunes start at level 2: level 1 (roots in a two-feel) is left out for now, so no two-feel mode is needed.

## Open questions for the player

1. Marks after the chorus by default: try it, or keep live marks?
2. Should the cello be a separate player profile (its own range and tuning stats), or share the bass's?
