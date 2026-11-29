# 08.45 Ambient focus: finding scenes

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/app/focus`, `packages/core/src/focus-soundscape.ts` and `apps/web/src/lib/plugins.ts`. Everything below is our design unless a Sources line says otherwise.

### AMB-4300 The scene list a user browses

- **Parent / sub-features:** child of AMB-950, children AMB-4300.1 (list), AMB-4300.2 (order), AMB-4300.3 (limits)
- **What it does:** Shows the scenes a user has plus the ones they can add, in one list with a clear split.
- **Rules and edge cases:**
  - 1. The list has two parts: scenes on this device, then scenes available to add.
  - 2. Installed scenes are ordered by the user's own order, which they can change by moving a scene.
  - 3. Available scenes are ordered by name, not by popularity, since no popularity signal is kept.
  - 4. Each row shows the scene name, its still frame, whether it flashes (AMB-3902 rule 2) and its size when it is not installed.
  - 5. The list shows at most 30 rows at a time with an explicit next page.
  - 6. A scene that is installed shows a small marker and no size.
  - 7. A test asserts the installed order matches the user's stored order.
- **Data:** scene order per user.
- **API and events:** none.
- **UI:** a two part scene list.
- **Repo placement:** focus settings, scene catalog.
- **Dependencies:** AMB-950, AMB-3901.
- **Acceptance:**
  - [ ] Installed then available.
  - [ ] User order for installed, name order for available.
  - [ ] Four facts per row.
  - [ ] 30 rows per page.
- **Test plan:** unit (order test), visual check of the list.
- **Sources:** our design.
- **Baseline:** `[ ]` no combined scene list.
- **Arabic and RTL:** The list mirrors; scene names keep their language.

### AMB-4301 Grouping scenes

- **Parent / sub-features:** child of AMB-4300, children AMB-4301.1 (groups), AMB-4301.2 (assignment), AMB-4301.3 (limits)
- **What it does:** Groups scenes into a small fixed set of kinds, so a user can narrow the list without a taxonomy project.
- **Rules and edge cases:**
  - 1. The groups are five: rain and water, fire and warmth, wind and weather, room and hum, and night and quiet.
  - 2. A scene belongs to exactly one group, declared at submission (AMB-3301).
  - 3. The group is a filter on the list, not a separate page, and one group at a time can be selected.
  - 4. A group with no scenes on the device still shows the available scenes in it.
  - 5. Group names are translated per language, and no group is named after a place or a practice.
  - 6. There are no sub groups, tags or free text categories.
  - 7. A test asserts every scene in the catalog has exactly one group.
- **Data:** group per scene.
- **API and events:** none.
- **UI:** a group filter on the scene list.
- **Repo placement:** scene catalog, strings.
- **Dependencies:** AMB-4300.
- **Acceptance:**
  - [ ] Five fixed groups.
  - [ ] One group per scene.
  - [ ] Filter, not a page.
  - [ ] No tags or sub groups.
- **Test plan:** unit (catalog completeness), visual check of the filter.
- **Sources:** our design.
- **Baseline:** `[ ]` no grouping.
- **Arabic and RTL:** Group names translated; the filter mirrors.

### AMB-4302 Searching scenes by name

- **Parent / sub-features:** child of AMB-4300, children AMB-4302.1 (search), AMB-4302.2 (results), AMB-4302.3 (limits)
- **What it does:** Searches scene names with the same plain matching used elsewhere, including Arabic letter normalisation.
- **Rules and edge cases:**
  - 1. Search matches the scene name and the author's one line description, case and diacritic insensitive.
  - 2. Arabic search normalises alef forms, yeh forms and teh marbuta, matching the marketplace search (MKT-3602 rule 2).
  - 3. Results show installed scenes first, then available ones, each in their own order.
  - 4. A search with no results shows the group filter and the exact words searched.
  - 5. Search never ranks by anything other than the two orders above.
  - 6. The search text is not saved beyond the session.
  - 7. A test asserts Arabic normalisation finds a scene written with a different alef form.
- **Data:** scene names and descriptions.
- **API and events:** none.
- **UI:** a search field on the scene list.
- **Repo placement:** scene catalog, search.
- **Dependencies:** AMB-4300.
- **Acceptance:**
  - [ ] Name and description matched.
  - [ ] Arabic normalisation applied.
  - [ ] Installed first, then available.
  - [ ] No saved search text.
- **Test plan:** unit (normalisation table), integration (no results state).
- **Sources:** our design.
- **Baseline:** `[ ]` no scene search.
- **Arabic and RTL:** Search accepts Arabic and Latin; results mirror.

### AMB-4303 A scene that suits nothing in particular

- **Parent / sub-features:** child of AMB-4300, children AMB-4303.1 (no mood), AMB-4303.2 (no claim), AMB-4303.3 (limits)
- **What it does:** Keeps scene discovery descriptive, so a user picks by what they hear rather than by a claim about what it will do for them.
- **Rules and edge cases:**
  - 1. No scene is described as helping with sleep, anxiety, stress, concentration or any health outcome.
  - 2. No scene is tagged with a mood, a productivity benefit or a goal.
  - 3. Descriptions say what the sound is made of and what the scene shows, and nothing about effects.
  - 4. The list has no section for scenes for a condition or a difficulty.
  - 5. A submission using an effect claim is refused, and the refusal names the rule (AMB-3301).
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no catalog string contains a health outcome word.
- **Data:** statement text.
- **API and events:** none.
- **UI:** one line at the top of the scene list.
- **Repo placement:** scene catalog, strings.
- **Dependencies:** AMB-4300.
- **Acceptance:**
  - [ ] No health or mood claims.
  - [ ] Descriptions are about the sound and picture.
  - [ ] No condition based sections.
  - [ ] Effect claims refused at submission.
- **Test plan:** copy review, unit (string test).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The line is translated with the same limits.

### AMB-4304 Scenes suggested by the app

- **Parent / sub-features:** child of AMB-4300, children AMB-4304.1 (none), AMB-4304.2 (no personalisation), AMB-4304.3 (limits)
- **What it does:** States that the app does not recommend scenes, so a user knows the list is not shaped around them.
- **Rules and edge cases:**
  - 1. No scene is recommended, featured or marked as a staff pick.
  - 2. No list is ordered by what the user played before.
  - 3. No scene is suggested from the time of day, the device's location or the user's language.
  - 4. The list has no section called for you, popular or trending.
  - 5. No copy says the app learns which scenes a user likes.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no personalisation field is read when rendering the scene list.
- **Data:** statement text.
- **API and events:** none.
- **UI:** one line at the top of the scene list.
- **Repo placement:** strings, scene catalog.
- **Dependencies:** AMB-4300.
- **Acceptance:**
  - [ ] No recommendations or featuring.
  - [ ] No order by history.
  - [ ] No inference from time, place or language.
  - [ ] No for you or trending sections.
- **Test plan:** unit (no personalisation read), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** Translated with the same limits.
