# 20.36 Course import repair, slugs and Markdown

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/curriculum/lhcf/slug.ts` (38 lines, read), `normalize.ts` (341 lines; header, `parseMinutes`, `rename`, `ensureSlug` and type aliases read) and `markdown.ts` (212 lines; header, `parseYamlSafe` and the front matter step read): stable kebab-case ids are the upsert keys of a course, so the same title must give the same slug (`slugify` keeps letters of non-Latin text in the first pass, then falls back to `s-` plus a base-36 FNV hash when the result is not ASCII kebab case, max 60 characters); `uniqueSlugger` gives basics, basics-2, basics-3 within one scope; `normalizeLhcfInput` repairs unambiguous variants of AI written courses (lessons directly under the course, type spellings such as multiple_choice, minutes as text like 15 min, theory as one string, missing slugs) and reports each repair as a `Fix` with a path and a message so nothing changes silently, and leaves ambiguity to the validator; `parseMinutes` reads numbers, and text with h, hr, hours, m, min or minutes, with hours times 60; the Markdown form uses `##` for a module, `###` for a lesson, an Objective line, `####` theory sections, fenced exercise blocks and a lesson block; YAML is parsed with an alias cap of 100.

### LMS-301 The same title gives the same slug

- **Parent / sub-features:** LMS-265 area 20.
- **What it does:** A slug is a stable key so importing twice updates and does not duplicate.
- **Rules and edge cases:**
  - 1. A slug is lowercase, accents removed and non-letters turned into single dashes.
  - 2. It is cut at 60 characters and never ends with a dash.
  - 3. The same input always gives the same slug.
  - 4. A slug is stable across devices.
  - 5. Within one scope duplicates get a number suffix: basics, basics-2, basics-3.
  - 6. A numbered slug is stable for the same order of titles.
  - 7. A rename after import does not change the slug, per LMS-289.
  - 8. A test slugifies Intro to SQL: Joins! and asserts intro-to-sql-joins, and three equal titles give three slugs.
- **Data:** the slug key.
- **API and events:** none.
- **UI:** a slug field in the editor.
- **Repo placement:** `packages/core/src/curriculum/lhcf/slug.ts:9` and `:30`.
- **Dependencies:** LMS-265.
- **Acceptance:**
  - [ ] The same title gives the same slug.
  - [ ] Duplicates are numbered.
- **Test plan:** a stable test; a duplicate test; a cut test.
- **Sources:** `packages/core/src/curriculum/lhcf/slug.ts:1` to `:38`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** See the next entry for Arabic titles.

### LMS-302 Arabic titles and the hash fallback

- **Parent / sub-features:** LMS-301.
- **What it does:** A title with no Latin letters gets a stable hashed slug so it is never empty.
- **Rules and edge cases:**
  - 1. LHCF slugs are ASCII kebab case.
  - 2. When a title leaves non-ASCII letters, the slug becomes s- plus a base-36 hash of the title.
  - 3. The hash is the same for the same text on every device.
  - 4. An Arabic title therefore has a slug that is not readable, a finding.
  - 5. The readable title stays in the title field.
  - 6. The editor shows the slug as an id and lets the author set a readable Latin slug by hand.
  - 7. Two different Arabic titles give different slugs, though a hash collision is possible and is caught by the unique step.
  - 8. A test slugifies an Arabic title and asserts the s- form and that the same title gives the same slug.
- **Data:** none.
- **API and events:** none.
- **UI:** a slug field with a hint.
- **Repo placement:** `packages/core/src/curriculum/lhcf/slug.ts:9` and `:23`.
- **Dependencies:** LMS-301.
- **Acceptance:**
  - [ ] An Arabic title gets a valid slug.
  - [ ] The slug is stable.
- **Test plan:** an Arabic test; a stable test; a collision test.
- **Sources:** `packages/core/src/curriculum/lhcf/slug.ts:8` to `:25`.
- **Baseline:** `[x]` exists. `[x]` the hand slug check: `packages/core/src/curriculum/authoring/hand-slug.ts` (`checkHandSlug`), shown on `/course-authoring/hand-marks`. `[ ]` writing the chosen slug back into the course file is not done there.
- **Arabic and RTL:** This is the main Arabic gap in ids.

### LMS-303 Repairs are reported, never silent

- **Parent / sub-features:** LMS-301.
- **What it does:** Each automatic repair of a pasted course is listed with its path and message.
- **Rules and edge cases:**
  - 1. The normaliser repairs only clear cases.
  - 2. Every repair is a fix with a path and a message, such as renamed a field.
  - 3. The author sees the list before the course is saved.
  - 4. An ambiguous case is not repaired and is left for the validator with a hint.
  - 5. A repair never deletes content.
  - 6. The original text can be viewed beside the repaired one.
  - 7. The author can cancel after seeing the fixes.
  - 8. A test repairs a course with three variants and asserts three fixes and no loss of content.
- **Data:** none stored.
- **API and events:** none.
- **UI:** a fix list with a cancel button.
- **Repo placement:** `packages/core/src/curriculum/lhcf/normalize.ts:237`.
- **Dependencies:** LMS-301.
- **Acceptance:**
  - [ ] Every repair is listed.
  - [ ] Nothing is deleted.
- **Test plan:** a three-fix test; a no-loss test; an ambiguous test.
- **Sources:** `packages/core/src/curriculum/lhcf/normalize.ts:1` to `:14` and `:237`.
- **Baseline:** `[x]` exists, the cancel flow is `[unverified]`.
- **Arabic and RTL:** The list mirrors.

### LMS-304 Type spellings from other tools

- **Parent / sub-features:** LMS-301.
- **What it does:** Common spellings of exercise types are mapped to the course types.
- **Rules and edge cases:**
  - 1. multiple_choice, multiple-choice, multiplechoice, single_choice, choice and quiz map to mcq.
  - 2. multiple_select, select-all, checkbox and multiple_answer map to multi.
  - 3. true_false, true-false and boolean map to truefalse.
  - 4. Matching is case-insensitive, `[unverified]`.
  - 5. An unknown type is not guessed and is reported.
  - 6. Each mapping adds a fix.
  - 7. The table is data and can be extended by a spec change.
  - 8. A test asserts each alias in the table maps to a valid type.
- **Data:** the alias table.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/curriculum/lhcf/normalize.ts:31`.
- **Dependencies:** LMS-301.
- **Acceptance:**
  - [ ] Aliases map.
  - [ ] Unknown types are reported.
- **Test plan:** an alias test; an unknown test; a fix-count test.
- **Sources:** `packages/core/src/curriculum/lhcf/normalize.ts:30` to `:60`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Not applicable.

### LMS-305 Minutes written as text

- **Parent / sub-features:** LMS-301.
- **What it does:** A time written as text is read into whole minutes when it is clear.
- **Rules and edge cases:**
  - 1. A number is rounded to whole minutes.
  - 2. Text with a number and h, hr, hrs or hours is multiplied by 60.
  - 3. Text with m, min, mins or minutes keeps the number.
  - 4. A bare number in text is minutes.
  - 5. Anything else gives no value and the validator reports it.
  - 6. Decimals round, so 1.5 h is 90.
  - 7. Negative values are not matched and give no value.
  - 8. A test reads 15 min, 1.5 h, 20 and soon and asserts 15, 90, 20 and none.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/curriculum/lhcf/normalize.ts:78`.
- **Dependencies:** LMS-301.
- **Acceptance:**
  - [ ] The four cases are exact.
  - [ ] An odd text gives none.
- **Test plan:** a four-case test; a decimal test; a negative test.
- **Sources:** `packages/core/src/curriculum/lhcf/normalize.ts:78` to `:85`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Arabic words for minutes are not read, a gap.

### LMS-306 Course Markdown and safe YAML

- **Parent / sub-features:** LMS-301.
- **What it does:** A course can be written as Markdown with fenced YAML blocks and is parsed safely.
- **Rules and edge cases:**
  - 1. A front matter block holds course fields.
  - 2. A hash heading sets the course title, two hashes start a module and three hashes start a lesson.
  - 3. An Objective line sets the lesson objective, and four hashes split theory sections.
  - 4. A fenced exercise block holds one exercise as YAML and a lesson block merges lesson fields.
  - 5. Headings inside code fences are ignored.
  - 6. YAML parsing allows at most 100 aliases and gives plain data only.
  - 7. Windows line endings are read as newlines.
  - 8. A test parses a Markdown course with two modules and a heading inside a fence and asserts the counts.
- **Data:** none.
- **API and events:** none.
- **UI:** a Markdown import box.
- **Repo placement:** `packages/core/src/curriculum/lhcf/markdown.ts:38` and `:86`.
- **Dependencies:** LMS-301.
- **Acceptance:**
  - [ ] Fenced headings are ignored.
  - [ ] YAML is bounded.
- **Test plan:** a structure test; a fence test; an alias test.
- **Sources:** `packages/core/src/curriculum/lhcf/markdown.ts:1` to `:42` and `:86` to `:100`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Headings and text in Arabic parse as text and keep direction.
