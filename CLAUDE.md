# Sapere — project rules

## ⚠️ `main` changes only after the teacher approves (2026-12-29)

`main` deploys straight to students, so no AI pushes or merges to `main` on its own. This overrides every
"merge and push to main" line elsewhere in this file, in skills, or in a reused import prompt.

1. Commit and push to a working branch only.
2. Show the teacher before/after images of what changed (figures and steps: rendered old next to new), and say
   what was not checked.
3. Wait for the teacher to approve **that** change. Only then merge it into `main`. One approval covers only
   the work it was shown for.
4. One paper per approval, so the images can really be read.
5. Figures: look at the question's own figure first, draw on that geometry, and look at every new figure.
   Never bulk-generate figures from step text, and never overwrite a figure that is already correct.
   (Incident 2026-12-29: bulk-redrawn Ext1 step figures went live wrong.)

## ⚠️ Question content lives in git now, not Firestore or seed files (2026-09 migration)

**If you are an AI (any assistant, any tool) about to edit a math question, read this first — it
overrides anything below or in `.agents/skills/sapere-math-question/` or
`.agents/skills/sapere-question-audit/` that talks about seed files or writing to Firestore.**

As of 2026-09-16, the question bank's single source of truth is **`content/chapters/*.json`** (git).
Firestore `questions`, `question_index`, `question_topic_index`, `sync_meta` and
`src/constants/seed*.js` are **retired for question content** — no longer read by students or the
Question Bank UI, and editing them does **nothing** for anyone. **The Firestore `questions`
collection itself was deleted on 2026-10-26 (P5)** after a full backup — see `BACKUP_LOG.md`; never
recreate docs in it. See `content/README.md` for the full picture; the short version:

```
edit content/chapters/<chapterId>.json     — canonical schema: content/schema.js (NOT the old
                                              opts/a/graphData/subQuestions seed shape — see below)
npm run content:validate                   — schema + KaTeX + MC-key checks; fails the build on
                                              any NEW defect (existing ones are grandfathered)
git commit && git push                     — Vercel then runs content:validate → content:publish
                                              → vite build automatically; live in ~2 minutes
```

**Never**: write to Firestore `questions`/`question_index`/`question_topic_index`/`sync_meta` for
content changes (one exception: `api/_lib/poolMembershipSync.js`, run by the off-peak cron, bumps
`sync_meta/questions.membershipVersion` when the published `all-ids` file changes, so students'
practice pools pick up added/removed questions — pools reconcile only on that counter), edit `src/constants/seed*.js`, run `db.collection('questions').get()` or any
`.where(...)` query over it (a full/partial scan of that collection is banned regardless — see
`feedback_never-scan-questions-collection` — and is also simply pointless now, since nothing reads
that collection for content). `api/content.js` is the one exception — it's what the live Question
Bank UI itself calls to commit an edit as a human teacher; an AI editing files directly doesn't need
it.

**Canonical schema quick reference** (full schema: `content/schema.js`; legacy/display-only shape
used at the UI boundary: `content/legacy.js`'s `toLegacy`/`fromLegacy`):

| canonical (content/chapters/*.json) | old seed/Firestore shape | notes |
|---|---|---|
| `type: 'mc' \| 'short' \| 'review' \| 'multipart'` | `type: 'multiple_choice' \| 'short_answer' \| 'teacher_review'` | |
| `stem` | `question` | |
| `options: string[]` (or `{text, image?, figure?}[]`) | `opts` | |
| `answer: number` (the option index, always) | `a` (index) / `answer` (often a stringified index) | MC answer is ALWAYS a plain number now, never a string |
| `figure: { svg: "fig:<sha>" \| "<svg>...</svg>" }` | `graphData` | inline `<svg>...</svg>` is fine to author by hand — the build externalises it to `content/figures/` automatically |
| `steps: [{ explain, work, figure? }]` | `solutionSteps: [{ explanation, workingOut, graphData? }]` | |
| `parts: [...]` (a `multipart` question's sub-questions, same schema recursively) | `subQuestions: [...]` | |
| `hint`, `difficulty`, `timeLimit`, `meta: {source, school, ...}` | same names, or `h`, `c`/`t` (topic code/title — now just file placement, not a field) | |

Everything else in this file and in `.agents/skills/sapere-math-question/SKILL.md` /
`sapere-question-audit/SKILL.md` about **distractor design, LaTeX conventions, SVG diagram rules,
multi-part question structure, and solution-writing pedagogy is still fully in force** — only the
storage format and update mechanism changed. `question_dna` (Firestore, DNA warmup pools) is a
**separate, still-live** collection, untouched by this migration — see `sapere-question-dna` skill.

---

## Multiple-choice option shuffle (Daily Challenge / quiz)

Seed/bank MC answers are often a **0-based index** (`"0"`…`"3"`). When options
are shuffled for the student, grading and feedback must **never** treat that
index as a position in the shuffled list — that marks **two** options green
(the real correct choice by text + a wrong choice at the old index).

**Required:** use `src/utils/mcOptionShuffle.js` only:

- `prepareShuffledMcOptions(q)` — sets `_shuffledAnswer` + `_shuffledAnswerIndex`
- `isDisplayedOptionCorrect(q, displayOptions, i)` — feedback highlight
- `gradeMcSelection(q, optionText, optIdx, displayOptions)` — submit grading
- `resolveCorrectOptionText(q)` — display the answer (never print raw `q.answer`;
  for MC it is usually an index, which showed students "Answer: 2")

Regression: `npm run test:mc` — unit tests **and** the repo guard. Must stay green.

**Never hand-roll a shuffle.** Every screen that re-implemented it got the same
thing wrong (2026-07, four copies):

```js
const correctIdx = Number(q.answer);            // ← "any integer is an index"
const newAnswer  = order.indexOf(correctIdx);   // ← WRONG for answer "2" = the value two
```

That marks an unrelated option green *and* fails the student who picked
correctly. `npm run test:mc-guard` fails the build on this idiom; do not
allowlist your file, use the helper. `isOptionIndexAnswer()` is what decides
index-vs-value, and it needs `isManual` to disambiguate a numeric answer that is
also an option value ("2" among `["1","2","3","4"]`) — 335 seeds rely on it.

**Never seed-time shuffle.** Every quiz surface shuffles at display time.
Shuffling at write time adds nothing and only makes the stored index fragile.

**Never guess an answer at write time.** `chapterSeeder.js` used to fall back to
`answer = "0"` when the seed's answer matched no option — silently declaring the
FIRST option correct. Broken LaTeX is visible; a wrong answer key is not. Bad MC
answers are now skipped + reported like bad LaTeX. Audit the seed files (local,
**zero Firestore reads**) with:

```
npm run audit:mc-seeds
```

## Corpus-generated questions: multiple_choice only, no exceptions (2026-07-30)

When generating new questions from the local corpus (`tools/corpus/`, see
`QUESTION_BANK_EXPANSION.md`), **every question must be `type:
'multiple_choice'`.** Never generate `short_answer`, `teacher_review`, or
`fill_blank` questions this way — standing rule, applies automatically,
never needs to be repeated.

In practice this means skipping any skill that only makes sense as an
open-ended prompt — "show that", "prove", "draw", "construct", "justify",
"explain why". Don't force those into a multiple-choice shape; drop that
skill from the batch (or ask if the requested topic is mostly such skills).

Pre-2026-07-30 generated questions with other types are grandfathered in —
only touch them if the user explicitly asks.

## Show that / Prove / Sketch-graph questions stay `review`, not MC (2026-12-03)

Standing rule for every question you add or edit from exam papers, never needs to be repeated. The
teacher grades these by hand, so do NOT force them into multiple choice:

- "Show that…", "Prove…", "Explain why…", "Verify…" and "Sketch / Draw the graph…" questions → `type: 'review'`.
  Keep the stem word-for-word (no trailing "Which working is correct?"), put the model answer
  in `answer` (string), no `options`.
- Still fill the detailed step-by-step `steps` (with highlighted step figures), `hint` and `keyPoints`.
  Don't add "Why not the others" steps (there are no options).
- Everything else stays multiple choice as before.
- 2026-12-03: all 475 earlier "Show that/Prove" working-choice MCs were converted to `review`
  (one unresolved one, `y11e1-4c-q16a`, stays `mc`).

## Corpus-generated geometry/mensuration questions need an SVG diagram (2026-07-30)

Any corpus-generated question involving a shape or solid (composite area,
prism/cylinder/cone/sphere surface area or volume, coordinate geometry,
angle/trig diagrams — anything a diagram would clarify) must include a
hand-authored SVG, not just a text description. Standing rule, applies
automatically, never needs to be repeated. Pure algebra/equations/stats
questions don't need one.

Put it in `graphData.svg` (or `.diagramSvg`) as a raw `<svg>...</svg>`
string — `MathView.jsx` renders anything starting with `<svg` as-is via
`encodeSvgDataUrl()` (pure encode, no parsing/validation), so no other
tooling is required. Do NOT use `graphData.geometry` (`GeometryFigure` —
no solid/3D primitives) or `graphData.jsxGraph` (`GeometryRenderer` — has a
known non-square-boundingbox clipping bug, 2026-07-28). There is no
SVG-generator tool; hand-write the `<path>`/`<line>`/`<circle>`/`<text>`
coordinates per question, matching existing style: non-square `viewBox`
sized to the real shape (never force a fixed square canvas — that's what
clips), `width="100%" height="auto"`, visible faces filled `#dbeafe`/
`#fef3c7`/`#e0e7ff` at 0.4–0.75 opacity with `#475569` 2px solid edges,
hidden edges `#94a3b8`/`#64748b` 1.2–1.5px dashed (`4 3`), labels in
`system-ui` 11–13px weight 600 `#1e293b`. See `QUESTION_BANK_EXPANSION.md`
§2.6 for the full convention and a worked example
(`src/constants/seedYear9Ch16BQuestions.js`).

Pre-2026-07-30 generated questions without a diagram are grandfathered in —
only add one if the user explicitly asks.

## Question cache invalidation is per-chapter, not global (2026-07-28 incident)

`chapterQuestionsCache.js` used to gate every student's cached chapter against
one global `sync_meta/questions.version` — any content edit anywhere in the
bank invalidated every chapter's cache for every student. `LearningPath.jsx`
additionally force-refreshed that version on every mount and eagerly wiped a
student's entire local cache the moment it moved. An edit landing at the
after-school login peak made every freshly-opened session redownload every
cached chapter at once — the traffic spike that started this investigation.

Fixed: cache freshness is now keyed off `question_index/{chapterId}.updatedAt`
(that one chapter's own last-write time), and the eager whole-cache wipe in
`LearningPath.jsx` is gone. **Do not reintroduce a single global
version/timestamp as the freshness key for chapter/topic question caches** —
scope any future cache-invalidation signal to the chapter (or narrower) it
actually belongs to.

## Never leak the answer in a question's figure (2026-11-04)

A question's own `figure` (stem-level, or a multipart part's `figure`) must show **only what the
question gives** — never the answer: no intersection points/“Solution: x = …” badges, no completed
sketch for a “Sketch…” part, no highlighted result. Answer-bearing diagrams belong in
`steps[].figure`. Red flag: a part's `figure.svg` byte-identical to one of its own `steps[].figure.svg`.
(Incident: `y11a-4-excel-further-q12i/ii` showed the solved graph above the options.)

## Fractions in questions must be full-size stacked fractions (2026-11-16)

Applies to every question you add or edit — stem, options, hint, model answer, every step. Standing
rule, never needs to be repeated. (Incident: the whole `ch13ext2` exam set shipped with tiny or slash
fractions that teachers read as "broken LaTeX".)

- Always `\dfrac{a}{b}`. Never `\tfrac`, never a bare `\frac` outside an exponent/subscript/limit.
- Never a slash fraction in math: `\pi/4`, `p/q`, `m/(m+n)`, `1/2` → `\dfrac{\pi}{4}` etc.
- Exponents and integral limits use a stacked `\frac`, never a slash: `e^{\frac{\pi}{3}i}` (not
  `e^{i\pi/3}`), `2^{\frac{k}{2}}`, `\int_0^{\frac{\pi}{4}}`.
- Brackets around a fraction are `\left( \right)`, not plain `( )`.
- No maths as plain text or unicode (`cos4θ`, `3²`, `√5/2`, `22/7`) — wrap in `\( \)`.
- Before finishing, run `node tools/content/lintQuestion.mjs content/chapters/<file>.json '<id regex>'`
  — it flags all of the above — and fix every fraction warning on the questions you touched.

## Figures in added questions: vector SVG, clean and faithful (2026-11-17)

Standing rule for EVERY question you add or edit, never needs to be repeated. If the source (PDF, screenshot,
book page) has a figure, graph, table or diagram, store it as a **vector SVG** (`figure.svg`, `steps[].figure`),
never a raster image, and make it **clean and good-looking**:

- Reproduce the original exactly (shapes, labels, proportions) by HAND-DRAWING the geometry as SVG (`<line>/<path>/<polyline>/<text>`,
  graphs plotted from a function). NEVER ship auto-traced/OpenCV-contour output (`fill-rule="evenodd"` ink blobs) or `<image>` — see the 11-18 rule below.
- Tidy rendering: non-square `viewBox` sized to the content, `width="100%" height="auto"`, `max-width` >= 312px,
  crisp strokes, no white label boxes sitting on lines, labels never overlapping lines or other labels, no scan noise.
- Question figure shows only what the question GIVES (never the answer — see the answer-leak rule above).
- Solution steps get their own highlighted figure (sides/angles/regions in colour, labelled) — never identical to the
  question figure.
- Text-only options cannot render figures: put option graphics into ONE labelled A-D figure on the question and keep text options "A"…"D".
- Check the result by rendering it (Playwright screenshot) before committing.

## Figures from exam papers: faithful clean SVG, angle labels between the segments (2026-11-18)

Applies whenever you add or edit a figure. Standing rule, never needs to be repeated.
(Incident: `abbotsleigh2024-y11a-q31` bearing figure had 036°/156° labels sitting on the lines and arcs
that were not between the two segments; `wghs2015-y10`/`abbotsleigh2024` figures were auto-traced blobs.)

- Re-draw the original paper's figure by hand as clean SVG (view the source PDF page). Never ship an
  auto-traced/vectorised image. Keep the original's layout, labels, tick marks, "NOT TO SCALE".
- A question's own figure shows only what the paper gives. Answer marks (filled values, angles you
  derived, highlights) go in `steps[].figure` only. Never reuse the stem figure unchanged as a step figure.
- Angles: draw an arc between the two segments; put the label **inside that wedge** (on the bisector,
  radius beyond the arc). Check by code that the label box clears both segments by >1px (assert), then
  render and look. Bearings: arc clockwise from the north line. Side-length labels sit outside the side
  (inside the triangle when a north line or arcs occupy the outside).
- **Trace-ban (2026-11-18, Barker 2023 incident):** the user asked for clean SVG and traced blobs (pixel-noisy axes, dotted curves, ragged text) were shipped anyway.
  Before committing ANY figure: render it (Playwright), look at it, and run `grep -c 'fill-rule=\\"evenodd' content/chapters/<file>.json` on the file you touched — must be 0
  for your new ids. Graphs = plot from a function with grid, ticks, axis arrows; geometry = coordinates computed from the real lengths/angles.
  Applies to question figures, option-graph figures AND step figures. If you cannot hand-draw one, say so — do not trace it.
- **No label may touch a curve, line, axis, dot or another label (2026-11-18, Q15c graph incident: `A`, `P(x)`, axis ticks sat on curves).**
  Every label (point names, curve names, tick numbers, side lengths, angles) is placed by a collision check, not by eye: candidate positions around the
  anchor, pick the first whose bbox is >3px clear of ALL drawn geometry and earlier labels; if none fits, move/shrink the label or enlarge the figure — never
  accept an overlap. `tools/content/svgplot.py` `plot()` does this for function graphs (`pts`, `tags`); mimic it for geometry. Always include the
  extra lines you draw (tangents, AB, highlights) as obstacles. Then render and look at every figure before committing.
- **Vector/arrow labels sit on their own arrow (2026-11-25, `fortst2020-e1-q13dii` incident: `a` floated far from its arrow).**
  Place each arrow's label at the arrow's midpoint, offset ~10-14px perpendicular to the shaft (on the side away from other
  lines), never near the head/vertex or another arrow. Check by code: label centre within ~16px of its own shaft and farther
  from every other shaft; then render and look. Same for side-length/angle/point labels: each label must be visibly attached to the one thing it names.
- `width="100%"` + `style="max-width:Npx"`, text with a white halo, no label overlapping a line or another label.

## New past paper → record its printed marks too (2026-12-16)

When you add a past paper to the bank, its printed marks go in with it, in the same commit. Standing rule, never needs
to be repeated; no one has to ask. (The class marking screen scores a paper from these marks.)

1. `npm run content:papers` — the paper must be listed. A new id shape needs one line in `PAPERS` in `tools/content/papers.mjs`.
2. `npm run content:paper-marks -- <paperId>` — prints the question labels that need a mark.
   Labels shown as `pa:12` name the section; write them the same way in `--marks`.
3. Read the marks off the paper itself (right-hand column, "(2 marks)", "[2]"). Open the page and look; do not trust text
   extraction alone. Include every part on the paper, also parts not added to the bank.
4. `npm run content:paper-marks -- <paperId> --total <cover total> --marks '{"1":1,"11ai":2,"11b":3}'` — saves only if every
   bank question has a mark and the sum equals the cover total.
5. Never guess or split a mark. If it cannot be read, or the bank splits a question the paper marks as one:
   `npm run content:paper-marks -- <paperId> --skip "reason"`.
6. Commit `tools/content/paper-marks.json` and `paper-marks-status.json` with the questions. `npm run content:validate` lists any
   paper still without marks: that list must be empty before you push.
7. Add the paper to the Given paper list in the same commit: `npm run papers:add -- "<name>"` (`src/data/paperLibrary.js`, the
   "Give papers" picker). Name = short school name, year, exam, then the course: `Barker 2021 Trial Advanced`, `Shore 2022 Trial Ext1`,
   `Trinity 2025 Trial Ext2`. Years 7-11 end with `Year N` (`Scots 2020 Yearly Year 10`; not `Y10`, the year filter misses that).
   If the teacher gave the NAS file name, use that exactly. Never rename a name already in the list: "Given" ticks are stored by name.

Adding more questions to a paper that already has marks: run `npm run content:paper-marks` again; it reports labels with no mark.

## New group papers → add the file name to the paper library (2026-12-19)

Standing rule, never needs to be repeated. Whenever you create a paper / worksheet / question set the teacher will give a
group (test papers, "Hard35", "Common Mistakes" sets, ...), add its NAS file name (no extension) in the same task:
`npm run papers:add -- "<file name>" ...`. That list (`src/data/paperLibrary.js`) feeds the "Give papers" picker on the
Students-tab group cards, which marks a paper "Given" once it is in any lesson's `papersCovered`. The teacher uploads the file
to the NAS under exactly that name. Never include solution files.

## Test papers (시험지) — standard Secret Study format (2026-11-22)

When the user asks for a test paper for any year ("Y8 시험지 만들어줘"), follow
`.agents/skills/sapere-test-paper/SKILL.md` and build with `tools/test-paper/build.py`. Standing
format, never needs to be repeated: two papers (A = real bank questions, B = a little harder) + answer
keys, 60 min, 10 MC + 40 written parts, cover page with the Secret Study logo, questions from page 2,
ruled working space; each paper = questions → detailed worked solutions → one-page quick summary last; no separate student copy (teacher prints the question pages). Only content students have learned, natural wording, every answer re-computed.

## Question DNA reasoning-blueprint authoring

See the `sapere-question-dna` skill (`.agents/skills/sapere-question-dna/SKILL.md`)
for the full standing rules on authoring/extending/reviewing the
reasoning-blueprint layer (DNA-generic warmup pools + question-specific
pre-steps) — kept as a skill rather than inline here since it only
applies to that specific workflow.

## Writing and editing steps: one checklist (2026-12-28)

Applies to **creating and editing** any `steps`, every time, without being asked. It adds to the section below.

**Content of each solution**
1. Every calculation is on screen: formula in general form → substitution → each intermediate line → result. A line like "Multiply moduli" must show the multiplication itself.
2. Every `explain` says what and why (rule, theorem, where each number comes from). Accuracy and completeness matter; step count alone does not. No filler steps.
3. A "Hence" / later sub-part names the earlier part it uses and writes the borrowed result.
4. When a question needs a diagram, **every step that uses a side, angle, area, region, point or line has its own figure**
   showing exactly what that step uses: highlight it in colour, label it, and keep what earlier steps found. One figure
   for the whole solution is not enough; never repeat the question figure or the previous step's figure unchanged.
   This also applies when the question has no figure but a diagram is needed to follow it (geometry, trigonometry,
   vectors, graphs, areas, motion with forces).
5. Plain, grammatical sentences a student understands. Note printed-paper errors in the steps; keep the question word for word.

**Editing an existing solution**
6. Start from the fullest earlier version (check `git log -p`), never from a shortened one. Keep its calculations, explanations, figures and checks; only add or correct.
7. Never write `explain`/`work` with an automatic padding script.

**Before commit (all four)**
8. `npm run content:validate` — includes `stepsRegression.mjs`, which fails an edit that loses a calculation or figure. Commit nothing while it fails. A deliberate removal goes in `tools/content/steps-exceptions.json` with a reason.
9. `lintQuestion.mjs` on the ids touched.
10. Render a sample **old next to new** (Playwright), read it, and fix anything the new one dropped. The automatic check only catches gross loss.
11. Show the teacher that before/after image, and say what was not checked.

## Step-by-step solutions are always written in full detail (2026-12-25)

Standing rule for EVERY question you add or edit, never needs to be repeated. `steps` must let a student follow alone:

- Never skip a step. One idea / one line of algebra per step. **Minimum 5 steps** (not counting "Why not the others"); a truly one-line question goes in `tools/content/steps-exceptions.json` with a reason.
- Each `explain` says WHAT is done and WHY (which rule or formula, why it applies, where each number comes from), in plain English. Not a bare heading like "Differentiate." or "Solve.".
- `work` shows that line of calculation, including the substitution before the result. Name a formula in general form before substituting.
- End with a check or the final statement; keep the "Why not the others" step on MC.
- Diagrams/graphs: put a highlighted step figure wherever a side, angle, region or point is used.
- `npm run content:validate` runs `tools/content/stepsCheck.mjs`: new questions with under 5 steps, a bare `explain` (under 6 words) or, when the question has a figure, no step figure **fail**. Never pad steps to pass, never add ids to `content/steps-baseline.json`.
- Big batches do not lower the bar: one paper at a time, check passes, then push. If all of it cannot be done at this level, do fewer papers and say so; never ship short versions and call it a limitation.
- "Response style" below is for chat replies only. It never applies to `steps`, `hint` or any question content.

Too short (never): `explain` "Factorise and solve." / `work` `x=2,\ 3`

Right (one step each): general formula or method with why → factorise, saying which two numbers and why → set each factor to zero → solve each → check by substitution / state the answer.

## Response style

**Chat replies only** — never for question content (stems, hints, steps).

Reply in the most concise form possible. Skip pleasantries, preambles, and recaps of the user's question. No phrases like "I'd be happy to", "Great question", or "Let me explain".

Drop articles and filler words wherever the meaning stays clear. Prefer short declarative sentences. If a tool call is needed, run it first and show only the result. Do not narrate steps.
