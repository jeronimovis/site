# Audit Report: `qr/grammar/esv2`

**Scope:** `qr/grammar/esv2/index.html` (55 pages, 410 interactive exercises, 46 audio players), `qr/grammar/esv2/images/` (47 assets), `qr/grammar/esv2/recommended-talking-points.md`, and referenced audio files in `qr/grammar/es/`.

Overall, `esv2` is remarkably solid: all 55 `<template>` pages match `#paginas`, all 410 exercises match `#datos` with exact DOM-to-JSON field alignment, all 49 open-ended model answers pass their own checker, all 45 SVG assets are valid XML with zero missing or unused images, all 46 audio files exist and match their `data-d` durations, and mobile layout at `375px` has zero horizontal overflow.

Below are the real problems found through static analysis, automated verification of all 410 exercises against the grading engine, and live browser QA.

---

## 1. High-Priority Functional & Grading Bugs

### 1.1 Editing after "Mostrar respuestas" breaks in `pool`, `cruci`, and `chips` exercises
- **Where:** `index.html`, lines 1897, 1917, 1940–1952 (`Ejercicio` constructor, `cruci()`, `chips()`).
- **Affected exercises:** `10.C`, `21.E`, `31.F` (`pool`); `10.F`, `21.H` (`cruci`); `14.E`, `30.F` (`chips`).
- **Root cause:**
  - The `input` listener only calls `this.toca(f)` when `e.target.closest('[data-i]')` matches (line 1897). `pool` inputs use `[data-p]` and `cruci` inputs have no `data-i` attribute, so `this.visto` is never cleared when the user edits them.
  - Because `this.guarda()` starts with `if (this.visto) return;` (line 1906), edits made after revealing answers are not saved. Worse, clicking **Chequear** runs `if (this.visto) this.mostrar();` (line 1917), which **reverts the exercise to the pre-reveal state and wipes out what the user just typed**.
  - In `pool`, re-editing a checked field also leaves stale `.ok`/`.mal` classes and `✓`/`✗` `.sg` badges attached.
  - In `chips` (`14.E`, `30.F`), clicking a chip inside a column when no chip is selected returns it to `.banca` without calling `if (this.visto) this.toca(S)` (line 1951), triggering the exact same wipe-on-check bug.
- **Verified in browser:** Confirmed on `10.C`, `10.F`, and `14.E`.
- **Fix:** Call `this.toca(...)` (or clear `this.visto` and reset the button label) on `[data-p]` inputs, `.cruci input` edits, and the chip-return branch in `chips()`.

### 1.2 `largo()` accepts ungrammatical English in 14 short-answer items and 108 `'s`/`'d` items
- **Where:** `index.html`, lines 1856–1861 (`largo()` and `igual()`).
- **Problem A — Contracted affirmative short answers marked correct:**
  `igual()` expands contractions on both user input and accepted answers whenever `D.corta` is unset. As a result, **14 affirmative short-answer items** (`2.E` [0, 2, 3], `13.E` [0, 1, 3], `15.D` [0, 3], `16.D` [3, 5], `18.D` [0, 2, 4]) accept ungrammatical forms like `"Yes, I'm."`, `"Yes, she's."`, `"Yes, I've."`, `"Yes, I'd."`, and `"Yes, they'll."` — directly contradicting the rule taught in Unit 2 and `recommended-talking-points.md` (`✗ "Yes, I'm." → ✓ "Yes, I am."`).
- **Problem B — Ambiguous `'s` / `'d` expansion in answer keys accepts wrong grammar:**
  Because `largo()` expands `'s` to all three of `' is'`, `' has'`, and `"'s"`, and `'d` to both `' had'` and `' would'` on the **answer key** (`a`) as well as user input:
  - In **`24.A`** (possessive `'s`), typing **`"is"`** or **`"has"`** into items 1, 3, and 4 (`My brother ___ computer.`) is graded **correct (`✓`)**.
  - In **`24.C`** and **`24.D`**, `"Pedro is car"` / `"Pedro has car"` and `"the children is toys"` are graded **correct (`✓`)**.
  - In **`19.D` / `19.F` / `19.G`**, `"He has going to fall."` is graded **correct (`✓`)** because the answer key uses `"He’s going to fall."`.
  - Any conditional answer key containing `'d` accepts swapping `had` and `would`.
- **Fix:**
  - Reject contracted affirmative short answers (`/^yes,\s+(i'm|you're|he's|she's|it's|we're|they're|\w+'(ve|ll|d))\b/i`).
  - Don't run ambiguous `'s`/`'d` expansion on possessive exercises (e.g., flag `24.A`/`24.C`/`24.D` or store uncontracted canonical forms in `a` so only user contractions are expanded, not possessive `'s` or ambiguous answer keys).

### 1.3 Open-ended grammar checker (`ERR`) produces false positives on valid English
- **Where:** `index.html`, line 1878 (`ERR` array used by `revisar()` across all 49 `abierto` exercises).
- **Concrete bugs:**
  1. **Questions & past tense flagged as missing 3rd-person `-s`:**
     `/\b(he|she|it) (don't|do not|have|go|work|live|like|want|play|study|say|make|get|eat|drink|watch|read|write|sleep|need)\b(?! to be)/i`
     Matches valid questions (`"Does she work?"`, `"Did he go?"`, `"Can he play?"`, `"Will it work?"`) and valid past-tense `"He read a book"`.
  2. **Duplicate error for `"He don't"`:**
     `don't` is matched by both rule 3 and rule 4, producing two warnings for the same mistake.
  3. **`"don't need"` / `"doesn't feed"` flagged as past tense after auxiliary:**
     `/\b(doesn't|does not|didn't|did not|don't) (\w+(ed|ought)|...)\b/i`
     `\w+ed` matches base verbs ending in `-ed` (`need`, `feed`, `bleed`, `speed`, `succeed`, `proceed`, `exceed`). Writing `"I don't need help"` falsely warns: *Después de "don't" va la forma base: "don't need".*
  4. **`"There is 1 ..."` flagged as plural:**
     `/\bthere (is|was|isn't|wasn't) (...|\d+)\b/i` matches `1` (so `"There is 1 cat"` triggers *"Con un plural va 'there are' o 'there were'"*). Similarly, `some \w+s` / `a lot of \w+s` false-positives on uncountables ending in `s` (`news`, `stress`, `grass`).
  5. **`"much"` rule false-positives on uncountable words ending in `s`:**
     `/\b(much) (\w{3,}s)\b(?<!news|glass|happiness|less)/i` falsely flags `"much stress"`, `"much progress"`, `"much business"`, `"much chess"`, `"much tennis"`, `"much darkness"`, `"much success"`, etc.
  6. **Possessive subjects in questions flagged as missing subject:**
     `/(^|[.!?]\s+)(is|was|are|were|has) (?!(...|\w+ \w+[^.!]*\?))/i` fails when the first word after `Is`/`Are` contains an apostrophe (e.g., `"Is Juan's car red?"`), falsely reporting *"le falta el sujeto"*.
  7. **`have + N years` false-positives on non-age durations:**
     `/\bhave \w+ years( old)?\b/i` flags valid sentences like `"I have three years of experience"` or `"We have two years left"`.
  8. **Case-sensitivity gap in `a` vs `an`:**
     `/(^|[.!?] )A (?=[aeio]\w+)(?!one|eu)|\ba (?=[aeio]\w+)(?!one|eu)/` has no `i` flag, so `"a English book"` isn't caught.

### 1.4 Broken `was stolen (by someone` in Exercise `38.C` item 5
- **Where:** `index.html`, line 1581 (HTML) and line 1844 (`EX['38.C'].f[4]`).
- **Symptom:** Both `d` and the first entry of `a` are `"was stolen (by someone"` — missing the closing `)`. Clicking **Mostrar respuestas** fills the input with the truncated string `was stolen (by someone`.
- **Verified in browser:** Confirmed on `#38`.
- **Fix:** Change `d` to `"was stolen (by someone)"` (or `"was stolen"`).

### 1.5 Stray print-book underscores in Exercise `40.H`
- **Where:** `index.html`, line 1657 (`data-k="40.H"`).
- **Symptom:** All 6 items contain literal `→ __________________` (18 underscores) immediately before `<input class="b xl">`, rendering a static underscore line above each text input.
- **Verified in browser:** Confirmed on `#40`.
- **Fix:** Remove `<span class="fle">→</span> __________________` from items 1–6 in `40.H`.

### 1.6 `40.H` regex rejects `"wouldn't"` (and `"could"`/`"might"`)
- **Where:** `index.html`, line 1844 (`EX['40.H'].f[0..5]`).
- **Symptom:** Each item validates with `regex = "\\b(would|\\w+'d)\\b"` (`l: 1`, requiring >4 words). Because of the trailing `\b`, negative answers using **`wouldn't`** (e.g., `"If I found a wallet, I wouldn't keep it."`) are **rejected**. Valid Type 2 modals (`could`, `might`) are also rejected.
- **Fix:** Change the regex to `\\b(would(n't)?|could(n't)?|might|\\w+'d)\\b`.

---

## 2. Medium-Priority Grading, Interactive & Visual Issues

### 2.1 `11.B` and `26.I` break empty/dash synonyms (`nada`, `no`, `x`) and hint triggering
- **Where:** `index.html`, lines 606 (`11.B`), 1211 (`26.I`), 1844 (`#datos`), 1861 (`igual()`), 1922 (`chequear()`).
- **Root cause:** `igual()` checks `acc.includes('-')` and `chequear()` checks `d.a.includes('-')` on the **raw** `acc` array before `lim()` normalizes `—` and `ø` into `-`.
  - In `11.B`, the answer key stores `["—"]` (em-dash).
  - In `26.I`, the answer key stores `["ø"]` (slashed o — not directly typeable on standard Spanish keyboards, and the prompt only says `‘a’, ‘an’, ‘the’ o ‘ø’` without mentioning `-` until after an error).
  - As a result, typing `"nada"`, `"no"`, `"none"`, or `"x"` works in `26.C`/`26.F`/`28.F`/`33.B`/`33.C` (which store `["-"]`), but **fails** in `11.B` and `26.I`, and leaving those blanks empty fails to surface the rule hint.
- **Fix:** Check `acc.some(a => lim(a) === '-')` in `igual()` and `chequear()`, and mention in `11.B` and `26.I` prompts that `-` is accepted.

### 2.2 `7.H` item 3 requires an exact space + degree symbol (`100 °C`)
- **Where:** `index.html`, line 484 (`7.H`) and line 1844 (`EX['7.H'].f[2]`).
- **Symptom:** The only accepted answer is `"Water boils at 100 °C."`. Typing `"Water boils at 100°C."` (no space), `"Water boils at 100 C."` (no `°` symbol), or `"Water boils at 100° C."` is marked **wrong**.
- **Fix:** Add `"Water boils at 100°C."` and `"Water boils at 100 C."` to `a`, or normalize `°` spacing in `lim()`.

### 2.3 `2.C` rejects valid contractions `'s not` and `'re not` with a misleading hint
- **Where:** `index.html`, line 299 (`2.C`) and line 1844 (`EX['2.C']`, `corta: 1`).
- **Symptom:** Items 4 (`She is not here. She ___ here.`) and 5 (`They are not students. They ___ students.`) only accept `isn't` and `aren't`. Typing `'s not` or `'re not` is rejected — and `pista()` responds *"La idea está bien, pero usá la forma corta."* even though the student did use a short form.
- **Fix:** Add `"’s not"` to item 4 and `"’re not"` to item 5 (or clarify the prompt).

### 2.4 `34.F` (room / `cuarto`) UX & keyboard bugs
- **Where:** `index.html`, lines 1954–1959 (`cuarto()`, `cCuarto()`).
- **Issues (verified in browser):**
  1. Moving an object after clicking **Chequear** clears `.nota` on click, but **leaves stale `✓`/`✗` `.sg` badges** on `.items .it` because `this.toca(s)` only looks for `.ok`/`.mal` on the `<svg>` itself.
  2. Moving an object with **keyboard arrow keys** (`s.onkeydown`) does not call `this.toca(s)`, does not clear `.nota` or stale `.sg` badges, and does not clamp coordinates to the SVG `viewBox` (`10..1190`, `90..610`), allowing objects to be moved off-canvas.
  3. The heading says *"dibujá los objetos"* (a print-book holdover), while the control instruction below says *"Elegí un objeto y tocá el lugar donde va."*

### 2.5 `cruci` Backspace doesn't persist to `localStorage` or clear `.mal`
- **Where:** `index.html`, lines 1944–1946 (`cruci()`, `paso()`).
- **Symptom:** Pressing `Backspace` on an empty cell calls `this.paso(i, -1, 1)`, which sets the previous cell's `.value = ''` programmatically. Because programmatic `.value` updates don't emit an `input` event, the deletion is neither saved to `localStorage` nor does it remove `.mal` from the cleared cell.
- **Fix:** Inside `paso()` when `b` is truthy, also remove `.mal`, call `this.toca(this.S)`, and call `this.guarda()`.

### 2.6 `images/english-file.png` inverts badly in Dark Mode (and has generic `alt="Dibujo"`)
- **Where:** `index.html`, lines 79 and 233 (`#secreto`).
- **Symptom (verified in browser):** The `<img class="dib foto" src="images/english-file.png" alt="Dibujo">` has a `.foto` class that has **no CSS rule**, so `[data-tema=oscuro] .dib { filter: invert(1) hue-rotate(180deg) }` inverts the textbook screenshot into a black background with a glaring white vertical bar on the left of the table. It is also the only image in the entire 60-image book with the placeholder `alt="Dibujo"`.
- **Fix:** Remove `dib` from this `<img>` (or add `[data-tema=oscuro] .dib.foto { filter: none; }`) and give it a descriptive `alt` text.

### 2.7 Overly narrow validators in `LIBRE` and several `abierto` exercises
- **`37.G`** (`index.html`, line 1876): `LIBRE['37.G']` checks `neg = /n't\b|\bnot\b|\bnever\b/` on raw `lim(u)`. Because `cannot` has no word boundary before `not`, `"He cannot cook, can he?"` is **rejected** (even though `SIN` maps `cannot` to `can not` in `igual()`).
- **`33.G`** (`index.html`, lines 1874–1875): `LIBRE['33.G']` omits common determiners (`your`, `his`, `her`, `our`, `their`) and prepositions taught in Unit 34 (`in front of`, `over`, `above`, `below`, `beside`, `outside`, `around`, `across`, `into`, `onto`), rejecting valid noun phrases like `"a small house in front of the park"`.
- **`18.I`** (`abierto`): `won't` rule (`\\bwon't\\b`) rejects `"will not"` and simultaneously miscounts `"will not"` as a positive `will`.
- **`16.J` & `41.G`** (`abierto`): Past-perfect rules require literal `had`/`hadn't` and reject contracted `'d` (`"If they'd checked..."`, `"I'd forgotten..."`), even though contractions are taught in those units.
- **`4.G`** (`abierto`): `to be` rule (`\\b(am|is|are)\\b|\\w'(m|re)\\b`) misses `'s` (`he's`, `she's`, `it's`) and `isn't`/`aren't`.
- **`11.H`** (`abierto`): `be used to` rule (`\\b(am|'m|get|got) (now )?used to\\b`) rejects `"I am not used to..."` or any adverb other than `now`.
- **`37.I`** (`abierto`): Tag-question regex only allows `(I|you|he|she|it|we|they)`, rejecting valid tags with `there` (`"There's a café here, isn't there?"`).
- **`22.G`** (`t === 'r'`): Regexes enforce left-to-right Spanish word order and exact keywords (e.g., `"una plancha y hierro"` or `"el pelo / uno solo"` fail).

### 2.8 Uncaught crash risk in `pon()` and `ver()` on unexpected state/URLs
- **`pon()` (`index.html`, line 1889):** If `localStorage` ever contains a stale/mismatched value for an `.ab` multiple-choice exercise, `$$('button', f).find(b => b.dataset.v === v).innerHTML` throws an uncaught `TypeError` and aborts initialization of all remaining exercises and audio players on the unit. Add optional chaining (`?.innerHTML`).
- **`ver()` (`index.html`, line 1975):** `decodeURIComponent(location.hash.slice(1))` is not wrapped in `try/catch`; a malformed percent-sequence in the URL hash throws a `URIError` and breaks page rendering.

---

## 3. Low-Priority Content, Media, Architecture & Polish Issues

### 3.1 Audio player details
- **Hardcoded production URLs:** All 46 `.son` players point to `https://jeronimov.org/qr/grammar/es/.../audio.mp3` rather than relative `../es/.../audio.mp3`. They work when `jeronimov.org` is online, but won't reflect local audio edits during development/staging and fail completely offline.
- **Unlinked prologue audio:** `qr/grammar/es/001prologo/audio.mp3` exists (24 s), while `p-prologo` has no audio player (probably inherited from the print edition, where the prologue had no QR code — worth verifying whether intentional).
- **Hardcoded duration (`data-d`):** `sonido()` (line 1963) never updates `D` from `a.duration` on `loadedmetadata`; if any MP3 is ever re-recorded (e.g. using `recommended-talking-points.md`), the player's total time and slider max will silently drift out of sync unless `data-d` and `input[max]` are updated manually in HTML.
- **Duplicate `aria-label` on `#secreto`:** Both audio players on `#secreto` have the identical `aria-label="Audio de la explicación"`. Giving them distinct labels (e.g., *"Audio: Cómo aprobar todo"* and *"Audio: Cómo aprobar inglés"*) improves screen-reader navigation.

### 3.2 Content & linguistic nitpicks in `index.html`
- **Print-book holdover in `26.K` (line 1213):** *"Al terminar, subrayá todos los artículos y revisá que cada uno tenga su razón."* — users cannot underline text inside a `<textarea>`.
- **`apóstrofe` vs `apóstrofo` in Unit 24 (lines 1095–1123):** Unit 24 uses *apóstrofe* (a rhetorical figure of speech) 8 times for the punctuation mark `'`, whereas `pista()` (line 1865) and `recommended-talking-points.md` (lines 404–417) correctly use *apóstrofo*.
- **Verb count mismatch between Unit 10 and Apéndice 2:** Apéndice 2 lists **68** irregular verbs (including `rise / rose / risen`), while Unit 10's tables list **67** (omitting `rise`).
- **Minor typography / leftover markup:**
  - `“Love > Loved”` has stray quotation marks around just the first example in 5 places (lines 524, 663, 796, 1558, 1837).
  - Unit 21 (line 1013) mixes an en-dash and ASCII hyphen: `–también llamados “nombres”-`.
  - `#secreto` (line 226) keeps an unnecessary `<div class="hq"><h2>Cómo aprobar inglés</h2></div>` wrapper (and CSS `.hq`, line 62) left over from before the QR codes were replaced by `.son` players.
  - Line 1913 has a dead no-op `.replace(/^[a-z]/, x => x)`, and line 1923 has a harmless dead check `f.t === 'o'` (`f` is a DOM element; `d.t === 'o'` handles it).
  - Line 163's `.items.dos { grid-template-columns: 1fr }` inside `@media(max-width:560px)` is overridden by line 166 and then re-declared on line 167 (dead duplicate CSS).

### 3.3 Accessibility, Performance & Analytics
- **1.74 MB single-file HTML payload:** Five base64-encoded Garamond `.woff2` fonts (~290 KB inline in `<style>`) plus all 55 templates and `#datos` JSON live in a single HTML file. Extracting the `.woff2` fonts (and optionally `#datos`) into cacheable external files would speed up repeat loads and avoid re-downloading fonts on every content edit. Note also that `font-display: swap` has no effect on inline `data:` font URIs.
- **Missing `width`/`height` on 59 of 60 `<img>` elements:** Only `tapa.png` declares HTML `width` and `height`; the remaining 59 images rely on CSS heights or load without aspect-ratio reservation, which can cause layout shifts while lazy-loading.
- **Drawer accessibility (`#menu`):** Opening the mobile/cover menu moves focus into `#menu`, but closing it (`#cm`, `#velo`, or `Escape`) does not return focus to `#bm`, and there is no focus trap or background scroll lock while open.
- **Umami analytics (`data-exclude-hash="true"`, line 184):** Because all navigation is hash-based (`#1`..`#44`), `data-exclude-hash="true"` prevents Umami from recording which units are visited (fine if intentional for privacy, but worth noting if per-unit traffic metrics are expected).

### 3.4 `recommended-talking-points.md`
- Checked all 44 unit headings, subtitles, grammar examples, and `(extra)` markers against `index.html`.
- All 44 unit numbers, titles, and subtitle examples match `PG` in `index.html` verbatim, and all `(extra)` flags are accurate (the only borderline one is Unit 21 item 5 on capitalizing days/months/languages: Unit 21 mentions capitalizing proper nouns in general, while days/months/languages specifically are extra — so marking it `(extra)` is reasonable).
- No grammatical or factual errors found in `recommended-talking-points.md`.

---

## Summary Checklist (Suggested Fix Order)

1. **Fix `this.visto` / `toca()` handling** in `pool`, `cruci`, `chips`, and `cuarto` (plus `cuarto` stale `.sg` removal & arrow-key clamping, and `cruci` Backspace save).
2. **Fix `igual()` / `largo()`** so affirmative short answers reject contractions and `'s`/`'d` answer keys don't accept `is`/`has`/`had`/`would` swaps (especially in `24.A`, `24.C`, `24.D`, `19.x`, and short-answer exercises).
3. **Fix `ERR` false positives** (`don't need`, `Does she work?` / `Did he go?`, `There is 1`, uncountables ending in `-s`, `Is Juan's...?`, duplicate `he don't`).
4. **Fix broken exercise data/markup:** `38.C[4]` missing `)`, `40.H` stray `__________________` and `wouldn't` regex, `11.B`/`26.I` normalized dash check, `7.H[2]` `100°C`/`100 C`, `2.C` `'s not`/`'re not`, `37.G` `cannot`.
5. **Fix dark-mode `english-file.png`** (`.dib.foto` + real `alt` text) and consider switching audio URLs to relative `../es/.../audio.mp3` + reading `a.duration` on `loadedmetadata`.
6. **Polish copy & minor cleanup:** `26.K` ("subrayá"), Unit 24 (*apóstrofo*), Unit 10 vs Apéndice 2 (`rise`), `“Love > Loved”`, Unit 21 dash, and optional font extraction.
