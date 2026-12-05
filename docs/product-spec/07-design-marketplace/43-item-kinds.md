# 07.43 Design marketplace: item kinds and how they differ

**Status:** reachable - `apps/web/src/lib/plugins.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `packages/core/src/plugin.ts`, `plugin-loader.ts` and `apps/web/src/lib/plugins.ts`. Everything below is our design unless a Sources line says otherwise. What an installed item contains is MKT-3000; this covers the kinds and what changes between them.

### MKT-4200 The four kinds of item

- **Parent / sub-features:** child of MKT-200, children MKT-4200.1 (kinds), MKT-4200.2 (fixed), MKT-4200.3 (limits)
- **What it does:** Names the four kinds an item can be, so a reader knows what they are getting before they install it.
- **Rules and edge cases:**
  - 1. The kinds are: block, page template, scene, and sound pack.
  - 2. A block adds one block type to the designer, a page template adds a starting layout, a scene adds a visual and sound scene, and a sound pack adds sounds to the mixer.
  - 3. An item has exactly one kind, fixed at submission and never changed by an update (AMB-3802 rule 2 is the pack side of the same rule).
  - 4. The kind is shown on the item page as the first fact, before the description.
  - 5. There is no fifth kind and no combined item, so a scene with sounds is a scene and not a scene plus a pack.
  - 6. A kind's install target is stated on the item page: designer, board, focus or mixer.
  - 7. A test asserts every listed item has exactly one of the four kinds.
- **Data:** kind per item.
- **API and events:** none.
- **UI:** the kind as the first fact on the item page.
- **Repo placement:** marketplace pages, submission.
- **Dependencies:** MKT-200.
- **Acceptance:**
  - [ ] Four kinds only.
  - [ ] One kind, fixed at submission.
  - [ ] Kind shown first.
  - [ ] Install target stated.
- **Test plan:** unit (kind completeness), integration (submit each kind).
- **Sources:** our design.
- **Baseline:** `[ ]` no declared kinds.
- **Arabic and RTL:** Kind names translated consistently with the rest of the app.

### MKT-4201 What each kind can ask for

- **Parent / sub-features:** child of MKT-4200, children MKT-4201.1 (permissions), MKT-4201.2 (refusals), MKT-4201.3 (limits)
- **What it does:** Limits what each kind may declare it reads, so a page template cannot ask for what a sound pack needs.
- **Rules and edge cases:**
  - 1. A block may read the sources its block type needs, declared at submission.
  - 2. A page template may read nothing, since a template is a layout and its blocks declare their own reads when placed (DSG-3800).
  - 3. A scene may read nothing and may not read the user's location or the time of day (AMB-4304 rule 3).
  - 4. A sound pack may read nothing at all, since it is audio files.
  - 5. A submission declaring a read outside its kind's allowance is refused with the kind and the rule named.
  - 6. The install sheet shows the reads a kind allows, not only the ones it declares, so the difference is visible.
  - 7. A test asserts a sound pack declaring any read is refused.
- **Data:** kind allowances.
- **API and events:** none.
- **UI:** an allowances line on the install sheet.
- **Repo placement:** submission, moderation.
- **Dependencies:** MKT-4200, MKT-3000.
- **Acceptance:**
  - [ ] Per kind allowance.
  - [ ] Templates, scenes and sound packs read nothing.
  - [ ] Refusal names the kind and rule.
  - [ ] Install sheet shows the allowance.
- **Test plan:** unit (allowance matrix), integration (refused submission per kind).
- **Sources:** our design.
- **Baseline:** `[ ]` no per kind allowances.
- **Arabic and RTL:** The line is translated; read names match the install sheet.

### MKT-4202 How each kind is installed

- **Parent / sub-features:** child of MKT-4200, children MKT-4202.1 (install), MKT-4202.2 (placement), MKT-4202.3 (limits)
- **What it does:** Tells a reader what happens after install for each kind, since installing a block does not put anything on a page.
- **Rules and edge cases:**
  - 1. A block appears in the designer's block picker after install, and nothing is added to any page automatically.
  - 2. A page template appears in the template gallery and creates a page only when chosen.
  - 3. A scene appears in the scene list and starts only when chosen.
  - 4. A sound pack appears in the mixer and plays only when added to a mix.
  - 5. No kind changes the current page, session or mix at install time.
  - 6. The install confirmation states where the item will appear, in one line per kind.
  - 7. A test asserts installing any kind leaves existing pages, sessions and mixes unchanged.
- **Data:** install targets.
- **API and events:** none.
- **UI:** an install confirmation line per kind.
- **Repo placement:** pack loader, marketplace pages.
- **Dependencies:** MKT-4200.
- **Acceptance:**
  - [ ] Where it appears, stated.
  - [ ] Nothing applied automatically.
  - [ ] Existing work unchanged.
  - [ ] One line per kind.
- **Test plan:** integration (install each kind), unit (no side effects).
- **Sources:** our design.
- **Baseline:** `[ ]` no install target statement.
- **Arabic and RTL:** The confirmation is translated.

### MKT-4203 How each kind is removed

- **Parent / sub-features:** child of MKT-4200, children MKT-4203.1 (removal), MKT-4203.2 (dependents), MKT-4203.3 (limits)
- **What it does:** States what breaks when a kind is removed, so removal is a decision rather than a surprise.
- **Rules and edge cases:**
  - 1. Removing a block leaves pages that used it with a plain failed block naming the removed kind, and the pages still open.
  - 2. Removing a page template leaves pages made from it untouched, since a copy is independent (DSG-3900 rule 3).
  - 3. Removing a scene leaves sessions that used it in history unchanged, and the scene falls back where a pairing existed (AMB-4201).
  - 4. Removing a sound pack removes its layers from mixes, and a mix that loses a layer states which one.
  - 5. The removal screen lists the dependents it found, with counts, before the confirmation.
  - 6. Removal never deletes a user's page, session or mix.
  - 7. A test asserts removal of each kind leaves user content in place.
- **Data:** dependents per item.
- **API and events:** none.
- **UI:** a dependents list before removal.
- **Repo placement:** pack loader, marketplace pages.
- **Dependencies:** MKT-4202, MKT-3003.
- **Acceptance:**
  - [ ] Per kind effect stated.
  - [ ] Dependents listed with counts.
  - [ ] User content never deleted.
  - [ ] Pages still open after a block removal.
- **Test plan:** integration (remove each kind with dependents), unit (dependent query).
- **Sources:** our design.
- **Baseline:** `[ ]` no dependents report.
- **Arabic and RTL:** The list mirrors; counts use locale digits.

### MKT-4204 Kinds that do not exist yet

- **Parent / sub-features:** child of MKT-4200, children MKT-4204.1 (no promises), MKT-4204.2 (wording), MKT-4204.3 (limits)
- **What it does:** Keeps the marketplace from implying kinds it does not have, such as a plugin that runs code or an integration.
- **Rules and edge cases:**
  - 1. No copy mentions a plugin kind, an integration kind or a theme kind, since none exists.
  - 2. No copy says more kinds are coming, planned or in review.
  - 3. The rules page lists the four kinds and states that this is the complete set (MKT-3800).
  - 4. A submission cannot declare a kind outside the four, and the form offers only the four.
  - 5. No copy uses the word plugin for any kind, even where the code calls them that internally.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no user facing string names a fifth kind.
- **Data:** statement text.
- **API and events:** none.
- **UI:** the four kinds on the rules page.
- **Repo placement:** strings.
- **Dependencies:** MKT-4200.
- **Acceptance:**
  - [ ] No plugin or integration kind.
  - [ ] No roadmap claim.
  - [ ] Four kinds stated as complete.
  - [ ] Word plugin absent from user copy.
- **Test plan:** copy review, unit (string test).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** Translated with the same limits.

### MKT-4205 What kinds do not change

- **Parent / sub-features:** child of MKT-4200, children MKT-4205.1 (same rules), MKT-4205.2 (same review), MKT-4205.3 (limits)
- **What it does:** States that review, rules and reporting are the same for every kind, so a sound pack is not held to a lighter standard than a block.
- **Rules and edge cases:**
  - 1. Every kind goes through the same review queue with the same checklist (MKT-3100, MKT-3101).
  - 2. Every kind is subject to the same rules and the same enforcement ladder (MKT-3302).
  - 3. Every kind can be reported through the same routes (MKT-3500).
  - 4. No kind gets an expedited review, a lighter checklist or a different appeal route.
  - 5. The rules page states this in one line.
  - 6. A submission cannot request a kind specific review path.
  - 7. A test asserts the review checklist is identical across kinds.
- **Data:** statement text.
- **API and events:** none.
- **UI:** one line on the rules page.
- **Repo placement:** strings, moderation.
- **Dependencies:** MKT-4200, MKT-3101.
- **Acceptance:**
  - [ ] Same queue and checklist.
  - [ ] Same rules and enforcement.
  - [ ] Same report routes.
  - [ ] No expedited path.
- **Test plan:** unit (checklist parity), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** Translated with the same limits.
