# 51.1 New course page

FINAL: Spec batch 1 closed. Documentation only, not implementation complete; grounding and unverified notes remain as stated.

Header: repo checked at commit 6324989 of `main`. Template: `../00-entry-template.md`. Grounded in `apps/web/app/courses/new/page.tsx` (473 lines, read in full), `apps/web/src/lib/curriculum-api.ts` (130 lines, read), `apps/web/src/server/handlers/curriculum/prompt/route.ts` (read) and `apps/web/src/server/handlers/curriculum/import/route.ts` (read). Folder 20 owns the LHCF engine and course model (LMS-265, LMS-301 and siblings); this file covers only the client page surface, which no existing entry describes, and cites folder 20 instead of restating it.

### CCI-101 Page shell: mode tabs, the import deep link and staged entrance

- **Parent / sub-features:** area 51 course creation and import page. Children CCI-102..105.
- **What it does:** `/courses/new` is the only course-creation surface. A tab bar switches between "Create with AI" (the prompt wizard followed by the import panel) and "Import a file" (the import panel alone), and the page can be deep-linked straight into import mode.
- **Rules and edge cases:**
  1. The initial mode comes from the query string: `?mode=import` opens the import tab, anything else opens create. Switching tabs does not update the URL, so a refresh returns to the query default.
  2. The whole page sits behind a Suspense boundary because it reads `useSearchParams`; the fallback is two Skeleton blocks (a header bar and a tall panel), `aria-hidden`.
  3. Header and panels rise in sequence through `ClayIn` with `staggerDelay(1)` and `staggerDelay(2)`; `ClayIn` renders the final state on the server and animates only when `motionOK()` allows, so reduced-motion and e-ink users see no animation.
  4. The header copy states the product promise in one line: any AI can write the course, Learning HUB turns it into a real one, and JSON, YAML and Markdown all work.
  5. The tab bar is the kit `Tabs` with an accessible label "How do you want to add a course?"; tab state is a simple union `'create' | 'import'`.
- **Data:** none beyond the `mode` state.
- **API and events:** none directly.
- **UI:** `PageHeader`, `Tabs`, the two `ClayIn`-wrapped sections, and the Suspense skeleton.
- **Repo placement:** `apps/web/app/courses/new/page.tsx` (`NewCourse`, `NewCoursePage`).
- **Dependencies:** CCI-102..105.
- **Acceptance:**
  - [ ] `/courses/new?mode=import` renders the import tab first.
  - [ ] The Suspense fallback shows the two skeletons while search params resolve.
  - [ ] With reduced motion the page renders without the entrance animation.
- **Test plan:** component test of `NewCourse` with mocked search params for both modes; snapshot of the skeleton fallback.
- **Sources:** repo verified at 6324989: `apps/web/app/courses/new/page.tsx` (`NewCourse` at lines 427 to 461, shell and skeleton at 463 to 473).
- **Baseline:** [x] implemented: the shell ships in `apps/web/app/courses/new/page.tsx`.
- **Arabic and RTL:** header and tab labels are English literals; `ClayIn` animation is direction-neutral.

### CCI-102 Prompt builder: the describe-yourself form and its server contract

- **Parent / sub-features:** CCI-101. Children: none.
- **What it does:** Step 1 collects what the learner wants (only the topic is required) and asks the server to build a copy-paste prompt that turns any AI chat into a course author.
- **Rules and edge cases:**
  1. The form state is a `PromptRequest`: topic (required), currentLevel, goal, hoursPerWeek (default 4), weeks (default 4), language, style, projects (default true) and format (default json; the select hints that JSON is the most reliable).
  2. The submit button is disabled while the trimmed topic is shorter than 2 characters, and shows a spinner while the request runs; a failed request renders the error message in a danger Callout.
  3. Every field edit clears the generated prompt (`set` resets `prompt` to null), so a stale prompt can never be copied after the form changed.
  4. The request is `GET /api/curriculum/prompt` with the form as query params; `projects` is sent as the string `0` or `1`. The route validates topic 2 to 300 chars, currentLevel up to 300, goal up to 500, language up to 60, style up to 300, hoursPerWeek 0.5 to 80, weeks an integer 1 to 104, and format one of json, yaml, markdown; empty query values are dropped before parsing.
  5. A validation failure answers 400 `{ error: 'Invalid request', detail: string[] }`; the page shows only `error.message`, so the detail list is lost to the UI.
  6. The number inputs pass `undefined` when cleared, dropping the param, so the route's own defaults apply instead of a zero.
- **Data:** none stored; the prompt is held in component state.
- **API and events:** `GET /api/curriculum/prompt`.
- **UI:** the numbered Panel "What do you want to learn?" with the form grid and the danger Callout.
- **Repo placement:** `apps/web/app/courses/new/page.tsx` (`PromptBuilder`), `apps/web/src/lib/curriculum-api.ts` (`PromptRequest`, `curriculumApi.prompt`), `apps/web/src/server/handlers/curriculum/prompt/route.ts`.
- **Dependencies:** CCI-103; core `buildCurriculumPrompt` (prompt text itself, folder 20 area).
- **Acceptance:**
  - [x] A one-character topic keeps the button disabled.
  - [x] Editing any field after a successful build clears the prompt box.
  - [x] The request serializes `projects` as `0` or `1` and drops cleared numeric fields.
- **Test plan:** component test with a mocked `curriculumApi.prompt`: assert the query serialization, the disabled state and the prompt clearing.
- **Sources:** repo verified at 6324989: `apps/web/app/courses/new/page.tsx` (`PromptBuilder` lines 44 to 158), `apps/web/src/server/handlers/curriculum/prompt/route.ts` (schema lines 17 to 28, GET lines 30 to 43).
- **Baseline:** [x] implemented: the form and route ship.
- **Arabic and RTL:** field labels and placeholders are English literals; the topic field accepts any script, and the route has no language restriction beyond length.

### CCI-103 Copy step: the generated prompt box and clipboard flow

- **Parent / sub-features:** CCI-102. Children: none.
- **What it does:** Step 2 shows the server-built prompt in a read-only box with a copy button, and states plainly that it works with ChatGPT, Claude, Gemini, Copilot or a local model. The app itself never calls an AI provider from this page.
- **Rules and edge cases:**
  1. The prompt arrives as `{ prompt }` from the GET and is rendered in a read-only textarea (`aria-label` "Generated prompt") with monospace styling, 40 rows tall.
  2. The copy button writes to `navigator.clipboard`, flips to a ghost "Copied" state with a check icon, and returns to "Copy prompt" after exactly 2000 ms via `setTimeout`; there is no fallback when the clipboard API is unavailable or denied (the await rejection is uncaught).
  3. The button does nothing when no prompt exists.
  4. The hint line warns that long courses may need a "continue" in the AI chat and tells the learner to paste the whole reply either way, setting up CCI-104.
  5. The prompt text itself is built server-side by `buildCurriculumPrompt`; the page never edits or reviews it, so prompt wording changes ship without a page change.
- **Data:** `prompt: string | null`, `copied: boolean`.
- **API and events:** none beyond CCI-102's GET.
- **UI:** the numbered step-2 block with the copy button and the read-only textarea, shown only when a prompt exists.
- **Repo placement:** `apps/web/app/courses/new/page.tsx` (`PromptBuilder` copy block, lines 133 to 157).
- **Dependencies:** CCI-102.
- **Acceptance:**
  - [x] The box appears only after a successful build.
  - [x] Copying flips the button for about 2 seconds, then restores it.
  - [x] The textarea is read-only and exposes its aria-label.
- **Test plan:** component test with a mocked clipboard: assert the copied state window and the read-only attribute.
- **Sources:** repo verified at 6324989: `apps/web/app/courses/new/page.tsx` (copy handler lines 58 to 63, step-2 block lines 133 to 157).
- **Baseline:** [x] implemented: the copy step ships.
- **Baseline note:** the uncaught clipboard rejection was an AS-BUILT gap. Fixed in the 51 build: a refused or missing clipboard selects the prompt and shows a manual-copy line (`apps/web/app/courses/new/new-course-parts.tsx`, test `apps/web/tests/dom/new-course-page.test.tsx`).
- **Arabic and RTL:** the step copy is English literals; the prompt text direction follows the AI chat it is pasted into, not this page.

### CCI-104 Import panel: paste, drop and file pick with a dry-run check

- **Parent / sub-features:** CCI-101. Children CCI-105.
- **What it does:** Step 3 accepts the AI's reply (or any LHCF course) as pasted text or a dropped or chosen file, and runs a dry-run check that validates without importing.
- **Rules and edge cases:**
  1. The file input accepts exactly `.json,.yaml,.yml,.md,.markdown,.txt`; a chosen or dropped file replaces the textarea content with `file.text()` and records the filename, which the textarea hint then shows as "Loaded <name>".
  2. Only the first dropped file is read; the drop handler lives on the wrapper div with `preventDefault` on dragover.
  3. Typing in the textarea clears the filename and any previous check result, and loading a file also clears the result, so a stale preview can never be imported after the source changed.
  4. "Check course" is disabled while the text is blank and posts `{ text, filename, dryRun: true }` to `/api/curriculum/import`; the route caps the body at `LHCF_MAX_SOURCE_CHARS` chars (plus a byte allowance computed as 4 bytes per char) and answers 400 beyond it.
  5. Validation problems are not HTTP errors: the route answers 200 with `{ ok: false, format, errors, warnings, fixes }`, and the page renders them (CCI-105). A transport or server failure still lands in the danger Callout through the mutation's `error`.
  6. The file input's value is reset after each pick (`e.target.value = ''`), so choosing the same file twice in a row still fires `onChange`.
- **Data:** `text`, `filename`, `checked: ImportResponse | null`.
- **API and events:** `POST /api/curriculum/import` with `dryRun: true`.
- **UI:** the numbered Panel "Paste the reply or choose a file" with the drop zone textarea, the two buttons and the hidden file input.
- **Repo placement:** `apps/web/app/courses/new/page.tsx` (`ImportPanel`), `apps/web/src/server/handlers/curriculum/import/route.ts`.
- **Dependencies:** CCI-105; folder 20 for `parseCurriculum` and LHCF formats.
- **Acceptance:**
  - [x] Dropping a file loads its text and shows the filename hint.
  - [x] Typing after a successful check clears the result.
  - [ ] Picking the same file twice reloads it.
- **Test plan:** component test with a mocked import endpoint: drive paste, drop and pick, and assert the dry-run body and the clearing rules.
- **Sources:** repo verified at 6324989: `apps/web/app/courses/new/page.tsx` (`ImportPanel` lines 288 to 410), `apps/web/src/server/handlers/curriculum/import/route.ts` (schema lines 24 to 32, byte cap line 22).
- **Baseline:** [x] implemented: the panel ships.
- **Arabic and RTL:** the panel labels are English literals; pasted course text keeps its own script and encoding untouched.

### CCI-105 Review and import: error list, checked preview and the upsert

- **Parent / sub-features:** CCI-104. Children: none.
- **What it does:** The dry run ends in one of two surfaces: a plain-language error list when validation fails, or a checked preview with stats, outline, warnings and auto-repairs when it passes. Only then does the real import run, as an idempotent upsert keyed by the course slug.
- **Rules and edge cases:**
  1. The failure Callout is titled "This <FORMAT> needs N fix(es)", shows at most the first 12 errors each with its path code, message and hint, and ends with the tip to paste the messages back to the AI.
  2. The preview shows the emoji (default book), title, optional subtitle, level and track Badges, and a warning Badge "Updates your existing course, progress is kept" when the slug already exists (`updatesExisting` from the route's slug lookup).
  3. Four StatCards: lessons, exercises (with a types-count hint), projects, and estimated time rounded to whole hours or a dash when absent.
  4. The outline is a collapsed details list of modules with per-module lesson counts; warnings ("N suggestion(s) to make it a better course") and fixes ("N small thing(s) were repaired automatically", list capped at 40) are each collapsed details blocks.
  5. The import button reads "Import course" or "Update course" for an existing slug, posts the same body without `dryRun`, then invalidates `curriculumKeys.all` and routes to `/courses/course?id=<courseId>` from the report; the page does not handle a missing report.
  6. Preview rows and stat cards rise with a capped GSAP stagger via `useGsapReveal` when the block appears, one animation owner per element.
- **Data:** `ImportResponse` (both branches), `ImportPreview` with `updatesExisting`.
- **API and events:** `POST /api/curriculum/import` without `dryRun`; the route upserts through `importCurriculum` and returns the `CurriculumImportReport`.
- **UI:** the failure Callout and the `CheckedPreview` block with its stat grid, outline and two details sections.
- **Repo placement:** `apps/web/app/courses/new/page.tsx` (`CheckedPreview` lines 207 to 286, failure Callout lines 381 to 400), `apps/web/src/server/handlers/curriculum/import/route.ts` (preview build lines 50 to 66, dry-run branch line 73, import line 74).
- **Dependencies:** folder 20 (LMS): `parseCurriculum`, `lhcfStats`, `importCurriculum`, slug stability (LMS-301).
- **Acceptance:**
  - [x] A failing check lists at most 12 errors with the fix-it tip.
  - [x] An existing slug shows the warning Badge and switches the button to "Update course".
  - [x] A successful import invalidates the curriculum queries and navigates to the course page.
- **Test plan:** component test with canned ok and not-ok responses; handler-level test that a dry run writes nothing (route contract already pinned by folder 20's engine tests).
- **Sources:** repo verified at 6324989: `apps/web/app/courses/new/page.tsx` (`CheckedPreview`, import mutation lines 299 to 307), `apps/web/src/server/handlers/curriculum/import/route.ts` (read in full).
- **Baseline:** [x] implemented: the review and import flow ships.
- **Arabic and RTL:** preview titles and outline entries render in the course's own script; stat labels and button copy are English literals.

### Build 51 (this change)

Rules moved to `packages/core/src/course-new-page/index.ts` (tests `packages/core/tests/course-new-page.test.ts`); panels split into `apps/web/app/courses/new/new-course-parts.tsx`; strings in lane `l51-course-new` (English and Arabic, plural blocks). Fixed against the as-built entries above: CCI-102 rule 5 (server `detail` list now shown, and the same limits are checked before the request); CCI-103 rule 2 (clipboard failure); CCI-104 rule 1 (a dropped file that is not a course extension is refused, a size over the engine cap is refused before upload); CCI-105 rule 1 (the list says how many errors were left out), rule 3 (an estimate under an hour reads in minutes, not "0 h"), rule 5 (an `ok` answer with no report now says so). Arabic and RTL notes above are superseded for the page's own copy: it now follows the reader's language. Not built: CCI-101 tab state in the URL, and a test of picking the same file twice (acceptance left unchecked).
