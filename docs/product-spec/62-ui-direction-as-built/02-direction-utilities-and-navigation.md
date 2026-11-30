# 62.2 Direction utilities, the shell nav marker and the formatter layer (AS-BUILT)

Header: code read at origin/main `ada9df660bd5523b1b1ab20bf23e788acc38651b`. Template: `../00-entry-template.md`. These are the direction and numeral behaviors that every page inherits from the shared layer: three global CSS rules in `apps/web/app/globals.css`, the active item in the shell navigation, and the formatter module the settings preview uses. The page that consumes the search field is owned by folder 04 (`../04-pages-workspace/`), and the shell itself is PLAT-1857 and DISC-1267; neither is re-specified here. Nothing was run.

### DRU-101 Free-text fields follow the direction of what is typed

- **Parent / sub-features:** DRU (direction utilities as built). Children: none. Contract: LAN-002, LAN-003.
- **What it does:** one global rule makes every free-text field take its paragraph direction from its own content, so Arabic typed into an English page runs right to left and aligns to the right, with no per-field `dir` attribute and no JavaScript.
- **Rules and edge cases:**
  1. The selectors are `textarea`, `input[type='text']`, `input[type='search']` and `input:not([type])`, and the declarations are `unicode-bidi: plaintext` and `text-align: start`.
  2. `plaintext` sets the paragraph direction of the field's content from its first strong character, and `text-align: start` aligns to that paragraph direction rather than to the page direction.
  3. The rule covers the value and the placeholder. It applies per field, so one Arabic field and one English field on the same RTL page each align to their own text.
  4. Inputs with any other explicit type, such as `email`, `url`, `tel`, `number` or `password`, are outside the rule and inherit the document direction. A URL field on an RTL page therefore aligns to the right while its value renders left to right inside the field.
  5. A field that must stay LTR whatever is typed, such as a code or handle field, has to opt out locally with `dir="ltr"`; the global rule does not provide an exception.
  6. No test covers this rule. The browser suite checks card direction (`apps/web/tests/ui/visual-redesign.spec.ts`) and the review page (`review-bidi.test.ts`), not inputs.
- **Data:** none.
- **API and events:** none.
- **UI:** every textarea and text or search input in the app, including the task composer, the search field and settings text fields.
- **Repo placement:** `apps/web/app/globals.css` lines 1630 to 1636.
- **Dependencies:** none.
- **Acceptance:**
  - [ ] An Arabic value in a text input on an English page renders right to left and aligns right without any `dir` attribute.
  - [ ] An English value in the same field renders left to right.
  - [ ] A password or email field is not affected by the rule.
  - [ ] Target: one browser test types Arabic and English into the search field and asserts the computed direction of each.
- **Test plan:** none today. Add a Playwright case on the search field in both interface directions.
- **Sources:** the file above (read).
- **Baseline:** [x] ships; [ ] untested.
- **Arabic and RTL:** this is the only global direction rule that reaches free text outside the Markdown and review surfaces, which set `dir="auto"` themselves.

### DRU-102 The shell's active-item marker mirrors, its wash does not

- **Parent / sub-features:** DRU. Children: none. Contract: LAN-002, LAN-004.
- **What it does:** the current page in the desktop sidebar is a link with `aria-current="page"` and the `nav-active` class. The class draws a 3px bar on the reading start edge and a soft accent wash behind the row.
- **Rules and edge cases:**
  1. The bar is `::before` with `inset-inline-start: 0`, `inset-block: 22%` and `width: 3px`, so it sits on the leading edge and mirrors with the document direction.
  2. The wash is `linear-gradient(90deg, ...)`, a physical angle. It is always strongest at the physical left, so in RTL the bar is on the right and the wash fades from the left, the opposite end of the row. The comment above the rule says the marker flips in RTL; the gradient does not.
  3. The active row also changes its text color (`text-indigo-600`, `dark:text-indigo-300`) and weight, so the state is not carried by the bar alone.
  4. `aria-current="page"` is the only programmatic state on the link. There is no `aria-label` change and no announcement when the route changes.
  5. Group headings above the links are buttons with `aria-expanded`, and a collapsed group hides its items from the accessibility tree.
  6. The other two screen classes do not use this class. The tablet rail and the phone bottom bar mark the active item with a `bg-indigo-600/15` tint, and the phone drawer draws a `TabPill`, a symmetric `inset-x-2` pill that is `aria-hidden`, so the leading bar and its mirroring exist only in the desktop sidebar.
  7. The shell chrome itself does not mirror. The desktop sidebar and the tablet rail are `fixed inset-y-0 left-0` with `border-r` (lines 183 and 372), and the content column pads `md:pl-16 lg:pl-60` (line 701), all physical utilities. In an RTL document the navigation stays on the physical left, the content keeps its left padding and the reading side of the page is the right one.
- **Data:** none.
- **API and events:** none.
- **UI:** the desktop sidebar of `AppShell`. The tablet rail and the phone bar use a tint instead (rule 6).
- **Repo placement:** `apps/web/app/globals.css` lines 1600 to 1616; `apps/web/src/components/AppShell.tsx` line 226 (`aria-current`), line 229 (`nav-active`), the `renderItem` closure at lines 219 to 237. On `main` `1db8b51b1e086bbe087b8551c52a36b1514de84a` the AppShell refs are 227, 230 and 220 to 238, and the two `globals.css` blocks have not moved.
- **Dependencies:** the accent token `--ac-mid`.
- **Acceptance:**
  - [ ] In RTL the bar renders on the right edge of the active row.
  - [ ] The wash direction matches the bar side in both directions.
  - [ ] The active link exposes `aria-current="page"` and only the active link does.
- **Test plan:** none for this rule. Add a visual test that reads the computed `background-image` and the bar's inline position in both directions.
- **Sources:** the files above (read).
- **Baseline:** [x] ships; the gradient is a real RTL defect (rule 2), read from the CSS and not run.
- **Arabic and RTL:** the marker is correct and the wash is wrong in RTL, and the shell around them does not mirror at all (rule 7), so an Arabic page reads right to left beside a navigation column pinned to the left.

### DRU-103 The logical padding utility and the physical icon beside it

- **Parent / sub-features:** DRU. Children: none. Contract: LAN-002.
- **What it does:** `.input-icon-start` pads a text field on both inline sides so a leading icon never overlaps the text. Its only consumer is the global search field.
- **Rules and edge cases:**
  1. The class sets `padding-inline-start: 2.25rem` and `padding-inline-end: 2.25rem`, so the field is symmetric in both directions and no text can run under an icon on either side.
  2. The search field positions its icon with `absolute left-3`, a physical utility, so in RTL the icon stays on the left while the text starts on the right. The left padding is then wasted and the icon sits in the trailing gutter.
  3. The field carries `aria-label="Search query"` and `autoFocus`. The icon is a bare `svg` with no accessible name and no `aria-hidden`, so it is not announced as an image but it is also not explicitly hidden.
  4. The pull request template (line 42) asks every UI change to use `ms-`, `me-`, `ps-`, `pe-`, `text-start` and `text-end` and to pass `npm run check:direction`. That script exists: `package.json` line 45 runs `scripts/check-logical-direction.mjs` (72 lines), with `scripts/check-logical-direction.test.mjs` and `scripts/logical-direction-baseline.json` (190 lines). It is a per-file ratchet over `apps/web` (`.tsx`, `.ts` and `.css`, `tests` skipped): it counts `ml-`, `mr-`, `pl-`, `pr-`, `left-`, `right-`, `text-left`, `text-right`, `border-l`, `border-r`, `rounded-l` and `rounded-r`, fails when a file rises above its baseline entry, and `--update` rewrites the baseline. Its header cites I18N-003, so the requirement comes from folder 13's contract. `eslint.config.mjs` has no direction rule. Nothing runs the ratchet: `npm run check` (line 23) does not call it and no workflow file mentions it, so a developer who runs it by hand is the only enforcement.
- **Data:** none.
- **API and events:** none.
- **UI:** the search field on the search page.
- **Repo placement:** `apps/web/app/globals.css` lines 696 to 699; `apps/web/app/search/page.tsx` lines 177 to 182; `.github/pull_request_template.md` line 42; `package.json` line 45 (`check:direction`) and line 23 (`check`, which does not call it); `scripts/check-logical-direction.mjs` (72 lines); `scripts/logical-direction-baseline.json` (190 lines).
- **Dependencies:** none.
- **Acceptance:**
  - [ ] In RTL the search icon renders on the reading start side.
  - [ ] The icon is hidden from assistive technology or given a name.
  - [ ] Target: a direction check runs in CI so a physical `left` or `right` in a new component fails the build.
- **Test plan:** none. Add one visual case in each direction and one lint test over the class list.
- **Sources:** the files above (read).
- **Baseline:** [x] the utility ships; [ ] the ratchet exists and nothing runs it.
- **Arabic and RTL:** the padding mirrors and the icon does not. The two are only visibly wrong together in RTL, which is why the pair is recorded as one entry.

### DRU-104 One formatter layer, one consumer

- **Parent / sub-features:** DRU. Children: none. Contract: LAN-004 (calendar), LAN-006 (numerals).
- **What it does:** `apps/web/src/lib/format.ts` wraps the core Intl helpers and resolves the active locale, numeral preference and calendar from the settings store on each call, so a call site never threads a locale prop. `useAppFormatters` is the reactive variant for components.
- **Rules and edge cases:**
  1. `currentLocale`, `currentNumerals` and `currentCalendar` read the three stored settings through `readStoredSetting`, which validates through the registry and falls back to the declared default.
  2. `useAppFormatters` subscribes to the three settings and returns `number`, `minutes`, `date` and `time`, each closing over the current values, so a change to any of the three re-renders the component because all three apply live.
  3. Dates and times pass `islamic-umalqura` when the calendar is `hijri` and `gregory` otherwise, and pass the numeral preference through, so one stored value changes digits, minutes and dates together.
  4. The settings preview is the only component that calls this layer, and the test file is the only other caller (`LanguageSection.tsx` lines 124 to 129). 23 component and page files under `apps/web/src/components` and `apps/web/app` still call `toLocaleDateString`, `toLocaleTimeString` or `new Intl` directly, so most surfaces do not follow the calendar or numeral setting today.
  5. The preview string is wrapped in `dir="auto"`, so an Arabic date renders in its own direction inside the settings page.
  6. `language.numerals` and `language.calendar` are account scope in the registry, but `settings-store` persists both scopes device-locally until the settings sync API lands, so neither choice follows the learner across devices.
- **Data:** the three settings keys; no stored formatting state.
- **API and events:** reads through the settings store; emits nothing.
- **UI:** the format preview row in Settings, Language and region.
- **Repo placement:** `apps/web/src/lib/format.ts` (86 lines; the three setting readers lines 14 to 26, `useAppFormatters` lines 69 to 86); `apps/web/app/settings/sections/LanguageSection.tsx` lines 124 to 129; test `apps/web/tests/language-numerals.test.ts` (51 lines).
- **Dependencies:** `@learning-hub/core` `formatNumber`, `formatMinutes`, `formatDate`, `formatTime`; the settings store.
- **Acceptance:**
  - [ ] Selecting `arab` numerals changes numbers, minutes and dates on the settings preview.
  - [ ] Selecting `hijri` changes the preview date and keeps the stored date value unchanged.
  - [ ] Target: a surface outside settings formats through this layer rather than calling `Intl` directly.
- **Test plan:** the existing test covers `auto` in en and ar, `arab` digits for number, minutes and date, and the Hijri composition with Arabic digits. Add a component test that switches a setting and asserts a re-render, and move one real surface onto the hook with a test.
- **Sources:** the files above (read).
- **Baseline:** [x] the layer ships; [~] its coverage is one screen, and 23 files format on their own.
- **Arabic and RTL:** numerals and calendar are the Arabic-facing half of the direction contract. A surface that formats on its own shows Latin digits and Gregorian dates in an Arabic interface, which is what most of the app does today.
