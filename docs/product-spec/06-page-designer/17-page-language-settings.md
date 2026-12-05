# 06.17 Page designer: direction, language and numbers

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/app/globals.css` (logical properties in the layout system), `packages/core/src/design-tokens/index.ts` and the Arabic and RTL area described in DSG-300. Everything below is our design unless a Sources line says otherwise.

### DSG-1700 Page direction

- **Parent / sub-features:** child of DSG-300, children DSG-1700.1 (setting), DSG-1700.2 (inheritance), DSG-1700.3 (mixing)
- **What it does:** Each page declares a direction (right to left, left to right or auto), and blocks inherit it unless a block declares its own for quoted text.
- **Rules and edge cases:**
  - 1. Page direction options: auto (from the content language), right to left, left to right; auto is the default.
  - 2. Auto resolves from the page language when set, else from the user's app language.
  - 3. Blocks inherit the page direction; a block may declare its own only for quoted or embedded content, and the override is marked in the block panel.
  - 4. A block override never changes the page's own direction or the layout's column order.
  - 5. Changing the page direction mirrors the layout and re-resolves logical spacing (DSG-1500) without changing the numbers.
  - 6. Direction is stored as a value on the page, never inferred at render time from the first characters of text.
  - 7. A page with mixed direction blocks shows a lint warning when more than 30 percent of its text is in the other direction, suggesting a split into two pages.
- **Data:** page `direction`, block `directionOverride`.
- **API and events:** none.
- **UI:** a direction control in the page settings with a live mirror preview.
- **Repo placement:** page settings panel, layout renderer.
- **Dependencies:** DSG-300, DSG-1500.
- **Acceptance:**
  - [ ] Direction is stored, never guessed.
  - [ ] Block overrides never affect column order.
  - [ ] Logical spacing unchanged when mirrored.
  - [ ] Mixed direction lint warning.
- **Test plan:** unit (direction resolution), visual (mirror a page), manual script (mixed direction page).
- **Sources:** our design.
- **Baseline:** `[~]` `apps/web/app/globals.css` uses logical properties; a page level direction setting is not confirmed.
- **Arabic and RTL:** This is the core RTL control; the setting is stated in the page settings in both languages and the preview mirrors instantly.

### DSG-1701 Page language and metadata

- **Parent / sub-features:** child of DSG-1700, children DSG-1701.1 (language), DSG-1701.2 (title and description), DSG-1701.3 (use)
- **What it does:** A page declares its content language, which drives direction, hyphenation, spellcheck, text to speech and the document language for assistive technology.
- **Rules and edge cases:**
  - 1. Language is a language tag (for example `ar`, `en`, `ar-EG`) chosen from a list, with the app language as default.
  - 2. The declared language sets the `lang` attribute on the rendered page, so screen readers use the right voice.
  - 3. Spellcheck follows the declared language and can be turned off per page.
  - 4. Hyphenation is enabled only for languages that support it and never for Arabic.
  - 5. The language drives the direction when direction is auto.
  - 6. A block with a different language declares it on the block, and the block's text gets its own `lang` attribute.
  - 7. Changing the language never translates content; it only changes how it is read and laid out, and the panel says so.
- **Data:** page `lang`, block `lang`.
- **API and events:** none.
- **UI:** a language picker with a note about what it affects.
- **Repo placement:** page settings panel, page renderer.
- **Dependencies:** DSG-1700.
- **Acceptance:**
  - [ ] `lang` attribute set on the page.
  - [ ] No hyphenation for Arabic.
  - [ ] Block level language supported.
  - [ ] No automatic translation.
- **Test plan:** unit (attribute rendering), a11y (screen reader voice changes), manual script (mixed language block).
- **Sources:** our design.
- **Baseline:** `[ ]` no page language setting.
- **Arabic and RTL:** Arabic pages set `ar` or a regional tag; the picker shows Arabic names for Arabic variants.

### DSG-1702 Number and date formatting on pages

- **Parent / sub-features:** child of DSG-1701, children DSG-1702.1 (numerals), DSG-1702.2 (dates), DSG-1702.3 (per block)
- **What it does:** Pages format numbers and dates with the user's chosen numerals and calendar, and a block can opt into a different set for quoted data.
- **Rules and edge cases:**
  - 1. Numerals: locale default, Western digits, or Arabic-Indic digits; the page setting follows the app setting unless overridden.
  - 2. Dates use the user's calendar (Gregorian or Hijri) and the page's language for month names.
  - 3. A block can override numerals and calendar, marked in the panel, for quoted or reproduced content.
  - 4. Numbers inside code blocks always use Western digits, regardless of setting.
  - 5. Percentages, currency and units use the locale format, and the currency comes from the page's declared currency setting if any.
  - 6. A page mixing two numeral systems in the same paragraph triggers a lint warning.
  - 7. Formatting is applied at render, so changing the app numeral setting updates pages without editing them.
- **Data:** page `numerals`, `calendar`, `currency`; block overrides.
- **API and events:** none.
- **UI:** three pickers in the page settings with a sample line.
- **Repo placement:** page settings panel, formatting module.
- **Dependencies:** DSG-1701.
- **Acceptance:**
  - [ ] Code blocks always Western digits.
  - [ ] Calendar choice respected.
  - [ ] Mixed numerals warning.
  - [ ] Render time formatting.
- **Test plan:** unit (formatting matrix), visual (Arabic-Indic digits with Hijri dates), manual script (change app numerals).
- **Sources:** our design.
- **Baseline:** `[ ]` no page level number formatting.
- **Arabic and RTL:** The sample line shows Arabic-Indic digits with the Arabic month names; the pickers are translated.

### DSG-1703 Mixed direction inside a block

- **Parent / sub-features:** child of DSG-1700, children DSG-1703.1 (isolation), DSG-1703.2 (punctuation), DSG-1703.3 (editing)
- **What it does:** Text that mixes scripts inside one block is isolated correctly, so punctuation, numbers and Latin words do not jump to the wrong side.
- **Rules and edge cases:**
  - 1. Any run of a different script inside a block is wrapped in an isolation span with its own direction, added automatically at render.
  - 2. Punctuation adjacent to a run stays with that run and never floats to the opposite edge.
  - 3. Numbers inside Arabic text keep their own direction and do not reorder the surrounding words.
  - 4. The editor shows a small direction marker at ambiguous boundaries and lets the user force a boundary where the automatic result is wrong.
  - 5. Forced boundaries are stored as an invisible mark with a visible chip in the editor, so they can be removed.
  - 6. Copying text out of the editor preserves the characters without the invisible marks, so pasting elsewhere is clean.
  - 7. The automatic isolation never changes the stored text; it is applied at render only.
- **Data:** block text with optional boundary marks.
- **API and events:** none.
- **UI:** a boundary chip in the editor and a preview toggle.
- **Repo placement:** page renderer, block editor.
- **Dependencies:** DSG-1700.
- **Acceptance:**
  - [ ] Isolation applied at render only.
  - [ ] Punctuation stays with its run.
  - [ ] Forced boundaries are removable.
  - [ ] Copying yields clean characters.
- **Test plan:** visual (mixed Arabic, Latin and numbers), unit (copy output), manual script (force and remove a boundary).
- **Sources:** our design.
- **Baseline:** `[ ]` no bidi isolation handling in pages.
- **Arabic and RTL:** This entry is the bidi core; the tests use real mixed sentences with parentheses, quotes and dates.

### DSG-1704 Text to speech language on pages

- **Parent / sub-features:** child of DSG-1701, children DSG-1704.1 (voice), DSG-1704.2 (mixed), DSG-1704.3 (fallback)
- **What it does:** Reading a page aloud uses the page language and switches voice for blocks in another language, with a clear fallback when a voice is missing.
- **Rules and edge cases:**
  - 1. The reader uses the page language's voice and the block language's voice for blocks that declare another language.
  - 2. A missing voice falls back to the closest available voice in the same language family and says which voice is being used.
  - 3. If no voice exists for a language at all, the read aloud action is disabled for those blocks with a reason, rather than reading them in the wrong language.
  - 4. Speech rate and pitch follow the user's accessibility settings and are never set by the page.
  - 5. Code blocks are read with the punctuation named, not character by character, and can be skipped entirely by setting.
  - 6. Reading starts from the focused block when one is focused, else from the top.
  - 7. Speech never starts automatically; it needs an explicit action.
- **Data:** page and block language; user speech settings.
- **API and events:** none.
- **UI:** a read aloud control on the page with a skip code blocks option.
- **Repo placement:** `apps/web/src/lib/speech.ts` (extended), page renderer.
- **Dependencies:** DSG-1701.
- **Acceptance:**
  - [ ] Voice switches per block language.
  - [ ] Missing voice is stated, not hidden.
  - [ ] Rate and pitch come from settings only.
  - [ ] Never autostarts.
- **Test plan:** a11y (mixed language page with a screen reader and with read aloud), manual script (missing voice case).
- **Sources:** our design.
- **Baseline:** `[~]` `apps/web/src/lib/speech.ts` exists with speech helpers; page level language aware reading is not confirmed.
- **Arabic and RTL:** Arabic blocks read with an Arabic voice; Latin words inside Arabic are read by the same voice unless isolated as their own run.

### DSG-1705 Publishing a page in two languages

- **Parent / sub-features:** child of DSG-1701, children DSG-1705.1 (pairing), DSG-1705.2 (switching), DSG-1705.3 (divergence)
- **What it does:** Two pages can be linked as translations of each other, with a language switcher and an honest indication when one version is out of date.
- **Rules and edge cases:**
  - 1. Pairing links two pages with their language tags; a page can be paired with at most one page per language.
  - 2. The switcher appears on both pages and keeps the reader at the equivalent block when block ids are paired.
  - 3. A paired page shows "updated <date>" per language when the two were last edited at different times.
  - 4. The app never translates content automatically; pairing is a link, not a translation.
  - 5. Unpairing removes the switcher from both pages and keeps both pages intact.
  - 6. A paired page that is deleted leaves the other with no switcher and a note in the editor.
  - 7. Divergence is reported as a count of blocks added or removed since the last matching edit, not as a percentage.
- **Data:** `page_translation` links with block pairs.
- **API and events:** events `page.translation.linked`, `page.translation.unlinked`.
- **UI:** a language switcher and an editor panel listing the pairing and divergence.
- **Repo placement:** page settings, renderer.
- **Dependencies:** DSG-1701, DSG-1103.
- **Acceptance:**
  - [ ] One pair per language.
  - [ ] Block level position kept.
  - [ ] No automatic translation.
  - [ ] Divergence shown as counts.
- **Test plan:** UI (switch languages at a block), handler (pair, unpair, delete), manual script (edit one side).
- **Sources:** our design.
- **Baseline:** `[ ]` no page pairing.
- **Arabic and RTL:** Switching between an Arabic and an English page flips the direction correctly and the switcher labels are in each page's own language.

### DSG-1706 Language settings for shared pages

- **Parent / sub-features:** child of DSG-1705, children DSG-1706.1 (visitor language), DSG-1706.2 (fallback), DSG-1706.3 (no silent switch)
- **What it does:** A shared page respects the visitor's language when a paired version exists, and otherwise shows the page's own language with a visible note instead of a silent machine translation.
- **Rules and edge cases:**
  - 1. A shared page with a paired version in the visitor's language opens that version and shows a small note that it switched.
  - 2. With no paired version, the page opens in its own language and the note offers the other available language if any.
  - 3. The app never machine translates a shared page; the note says the page is in another language and offers the browser's own translation as the visitor's choice.
  - 4. The visitor's choice is remembered per page for the session, not permanently.
  - 5. The note is dismissible and does not cover content.
  - 6. Direction and numerals follow the page actually shown, never the visitor's app setting, so the layout matches the language.
  - 7. The owner sees which languages a shared page is available in, in the share dialog.
- **Data:** page language set; visitor choice in session.
- **API and events:** none.
- **UI:** a small language note on shared pages.
- **Repo placement:** public page renderer (DSG-806).
- **Dependencies:** DSG-1705, DSG-806.
- **Acceptance:**
  - [ ] Paired version opens with a note.
  - [ ] No machine translation by the app.
  - [ ] Choice remembered for the session only.
  - [ ] Direction follows the shown page.
- **Test plan:** UI (visitor with a paired page and without), manual script (browser translation offered).
- **Sources:** our design.
- **Baseline:** `[ ]` no visitor language handling.
- **Arabic and RTL:** A visitor arriving at an Arabic page from an English browser sees Arabic direction and a note in English, which is the point of the entry.
