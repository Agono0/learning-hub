# 17.49 Capture templates

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover templates for repeated capture types like lecture notes and meeting notes. Core capture is 17.1 to 17.16.

### DRF-001 Template model

- **Parent / sub-features:** DRF-000 templates. Children DRF-002 to DRF-008.
- **What it does:** A template is a title pattern, body skeleton, default tags and course.
- **Rules and edge cases:**
  1. Placeholders: date, course, time.
  2. Plain markdown body.
  3. Stored as data.
  4. Versioned.
  5. Max 50 templates (proposal).
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/templates/model.ts` (new), tests `packages/core/tests/model.test.ts` (new)
- **Dependencies:** CBH-003
- **Acceptance:**
  - [ ] Placeholders fill.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### DRF-002 Built in templates

- **Parent / sub-features:** DRF-001.
- **What it does:** A few built in templates: lecture, reading note, meeting, idea.
- **Rules and edge cases:**
  1. Own text.
  2. Both languages.
  3. Editable copies.
  4. Reset.
  5. Not locked.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/templates/builtin.ts` (new), tests `packages/core/tests/builtin.test.ts` (new)
- **Dependencies:** DRF-001
- **Acceptance:**
  - [ ] Four built ins exist.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### DRF-003 Use a template from quick capture

- **Parent / sub-features:** DRF-001.
- **What it does:** Quick capture offers templates by name.
- **Rules and edge cases:**
  1. Search list.
  2. Last used first.
  3. Keyboard.
  4. Preview.
  5. Offline.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/templates/use.ts` (new), tests `packages/core/tests/use.test.ts` (new)
- **Dependencies:** QKA-001
- **Acceptance:**
  - [ ] Template opens in composer.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### DRF-004 Template from calendar events

- **Parent / sub-features:** DRF-001.
- **What it does:** When a class starts, a lecture template can be offered.
- **Rules and edge cases:**
  1. Uses on device calendar if allowed.
  2. Offer only.
  3. Quiet hours.
  4. Title from event.
  5. Off option.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/templates/calendar.ts` (new), tests `packages/core/tests/calendar.test.ts` (new)
- **Dependencies:** TZN-001
- **Acceptance:**
  - [ ] Offer appears at start.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### DRF-005 Template sync and sharing

- **Parent / sub-features:** DRF-001.
- **What it does:** Templates sync and export as files.
- **Rules and edge cases:**
  1. Export file format.
  2. Import validates.
  3. Conflict by version.
  4. No private data.
  5. Merge.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/templates/sync.ts` (new), tests `packages/core/tests/sync.test.ts` (new)
- **Dependencies:** DRF-001
- **Acceptance:**
  - [ ] Import validates.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### DRF-006 Template variables and prompts

- **Parent / sub-features:** DRF-001.
- **What it does:** Prompts ask for a value when the template is used.
- **Rules and edge cases:**
  1. Prompt fields.
  2. Defaults.
  3. Skip.
  4. Validation.
  5. Order.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/templates/prompts.ts` (new), tests `packages/core/tests/prompts.test.ts` (new)
- **Dependencies:** DRF-001
- **Acceptance:**
  - [ ] Prompt asked.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### DRF-007 Recurring captures

- **Parent / sub-features:** DRF-001.
- **What it does:** A template can be set to create a capture on a schedule.
- **Rules and edge cases:**
  1. Daily, weekly.
  2. Zone aware.
  3. Skip holidays option.
  4. Created as inbox item.
  5. Cancel.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/templates/recurring.ts` (new), tests `packages/core/tests/recurring.test.ts` (new)
- **Dependencies:** RPI-001
- **Acceptance:**
  - [ ] Creates on schedule.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### DRF-008 Template tests

- **Parent / sub-features:** DRF-001.
- **What it does:** Named tests for capture templates: placeholder filling, locale dates, sync and Arabic text.
- **Rules and edge cases:**
  1. Placeholders `{date}`, `{course}`, `{time}`: the template 'Lecture {course} {date}' with course 'Physics' on 2026-11-29 gives 'Lecture Physics 2026-11-29' in ISO form; an unknown placeholder `{foo}` stays as the literal text and is listed in a warning.
  2. Locale dates: the same date shows '29/11/2026' for en-GB, '11/29/2026' for en-US and '٢٩‏/١١‏/٢٠٢٦' for ar-EG when the user picked the locale format; time uses the device 24 hour setting.
  3. A missing course leaves `{course}` replaced by an empty string and the double space is collapsed, giving 'Lecture 2026-11-29'.
  4. Limit: the 51st template is refused with 'Up to 50 templates' (proposal limit); editing an existing one at 50 is allowed.
  5. Versioning: saving a template creates version n+1 and a capture made from version 2 keeps `templateVersion: 2` even after version 3 is saved.
  6. Sync: two devices edit the same template at 10:00:00 and 10:00:05; the later edit wins and the earlier is kept in version history.
  7. Arabic: a body 'محاضرة {course}' with course 'فيزياء' gives 'محاضرة فيزياء' with the placeholder replaced and the text order unchanged.
  8. Markdown: a body with `**bold**` is stored as the plain text with the markers and not executed as HTML.
- **Data:** Fixtures: 4 templates, 3 locales, 51 template stubs, 2 sync edits.
- **API and events:** Functions under test: `fillTemplate(tpl, ctx)`, `formatDate(d, locale)`, `saveTemplate`, `mergeTemplates`.
- **UI:** Render test: the template picker lists names and announces 'N templates'.
- **Repo placement:** `packages/core/src/templates/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** DRF-001
- **Acceptance:**
  - [ ] The three locale dates are as listed.
  - [ ] An unknown placeholder stays and warns.
  - [ ] Missing course collapses the double space.
  - [ ] The 51st template is refused.
  - [ ] Captures keep their template version.
  - [ ] The later edit wins in sync.
- **Test plan:** Vitest `packages/core/tests/templates.test.ts`: `fill_iso_date`, `unknown_placeholder_kept_with_warning`, `date_en_GB_en_US_ar_EG`, `missing_course_collapses_space`, `template_51_refused`, `capture_keeps_template_version_2`, `later_edit_wins`, `arabic_body_filled`, `markdown_not_executed`.
- **Sources:** our design
- **Baseline:** `[ ]` template code does not exist; the date and locale formatting must use the platform `Intl` support (unverified in this repo).
- **Arabic and RTL:** no direction-specific behavior.
