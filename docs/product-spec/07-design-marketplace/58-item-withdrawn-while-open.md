# 07.58 Design marketplace: an item withdrawn while its page is open

Repo checked at commit a668606b. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts` and the item page code. Everything below is our design unless a Sources line says otherwise. Withdrawal itself is MKT-3502 and updates are MKT-4200s; this covers a reader looking at a page when the item goes.

### MKT-5800 The page when the item is withdrawn

- **Parent / sub-features:** child of MKT-3502, children MKT-5800.1 (state), MKT-5800.2 (content), MKT-5800.3 (limits)
- **What it does:** Tells a reader plainly that an item they are reading is no longer available, without erasing what they were reading.
- **Rules and edge cases:**
  - 1. On the next load or refresh, the page shows the withdrawn state with one line saying the item is no longer available.
  - 2. The item's name, kind, publisher and description stay visible, since the reader was already reading them.
  - 3. The install control is absent, and no action replaces it.
  - 4. The page never says why it was withdrawn, since the reason is not published.
  - 5. The page states whether the reader already has it installed, in one line.
  - 6. A test asserts the name and description remain and that no install control appears.
  - 7. A test asserts no reason is shown.
- **Data:** item state.
- **API and events:** none.
- **UI:** the withdrawn page.
- **Repo placement:** item page.
- **Dependencies:** MKT-3502.
- **Acceptance:**
  - [ ] Withdrawn line.
  - [ ] Name and description kept.
  - [ ] No install control.
  - [ ] No reason given.
- **Test plan:** unit (page state), integration (withdraw then reload).
- **Sources:** our design.
- **Baseline:** `[ ]` no live withdrawal rule.
- **Arabic and RTL:** The line is translated.

### MKT-5801 The page that is already open and not reloaded

- **Parent / sub-features:** child of MKT-5800, children MKT-5801.1 (install attempt), MKT-5801.2 (notice), MKT-5801.3 (limits)
- **What it does:** Handles a reader pressing install on a stale page, since the page in front of them still looks available.
- **Rules and edge cases:**
  - 1. An install from a stale page is refused, and the page then shows the withdrawn state.
  - 2. The refusal states that the item is no longer available, in one line, and never that the reader did something wrong.
  - 3. Nothing is downloaded and no installed entry is created.
  - 4. A reader who already has the item installed keeps it, and the page says so.
  - 5. The page never installs a withdrawn item because it was cached.
  - 6. A test asserts a stale install is refused and the page updates.
  - 7. A test asserts an installed copy is unaffected.
- **Data:** item state at install time.
- **API and events:** none.
- **UI:** a refusal and the withdrawn state.
- **Repo placement:** item page, install path.
- **Dependencies:** MKT-5800.
- **Acceptance:**
  - [ ] Stale install refused.
  - [ ] Page updates to withdrawn.
  - [ ] Nothing downloaded.
  - [ ] Installed copies kept.
- **Test plan:** unit (install check), integration (open then withdraw then install).
- **Sources:** our design.
- **Baseline:** `[ ]` no stale page rule.
- **Arabic and RTL:** The refusal is translated.

### MKT-5802 An installed item withdrawn while the reader uses it

- **Parent / sub-features:** child of MKT-5800, children MKT-5802.1 (kept), MKT-5802.2 (safety), MKT-5802.3 (limits)
- **What it does:** Decides whether a withdrawn item keeps working on the reader's device, since removing it without a word would be worse.
- **Rules and edge cases:**
  - 1. An installed copy keeps working when the listing is withdrawn, and the installed list marks it as no longer available (MKT-5600 rule 5).
  - 2. Where the withdrawal is for a safety reason, the installed copy is disabled and the item states that it was disabled and that the publisher withdrew it, without detail (MKT-4400).
  - 3. A disabled item keeps its settings so they return if it is reinstated, unless the safety case says otherwise.
  - 4. The app never deletes a withdrawn item's data from the reader's device without the reader removing it.
  - 5. No copy says a withdrawn item will keep working forever.
  - 6. A test asserts a withdrawn item keeps working and a safety withdrawal disables it.
  - 7. A test asserts settings are kept on disable.
- **Data:** item state, installed copy.
- **API and events:** none.
- **UI:** the installed list and the item's own screen.
- **Repo placement:** installed items.
- **Dependencies:** MKT-5800, MKT-4400.
- **Acceptance:**
  - [ ] Keeps working unless safety.
  - [ ] Safety disables with a stated line.
  - [ ] Settings kept.
  - [ ] Never deleted without the reader.
- **Test plan:** unit (disable path), integration (withdraw an installed item).
- **Sources:** our design.
- **Baseline:** `[ ]` no installed copy rule for withdrawal.
- **Arabic and RTL:** The lines are translated.

### MKT-5803 A link to a withdrawn item

- **Parent / sub-features:** child of MKT-5800, children MKT-5803.1 (link), MKT-5803.2 (preview), MKT-5803.3 (limits)
- **What it does:** Keeps a shared link honest after the item goes, since a preview that still shows it would mislead.
- **Rules and edge cases:**
  - 1. A link to a withdrawn item opens the withdrawn page and never a category or a search page.
  - 2. The link preview states that the item is no longer available instead of showing the old description as if it were live.
  - 3. The preview never shows a price or an install action.
  - 4. A link that never resolved and one that resolved before withdrawal are treated the same way.
  - 5. The app never redirects a withdrawn item's link to a similar item.
  - 6. A test asserts the withdrawn page opens and that the preview states unavailability.
  - 7. A test asserts no redirect to another item.
- **Data:** item state, link preview.
- **API and events:** none.
- **UI:** the withdrawn page and preview.
- **Repo placement:** item page, routing.
- **Dependencies:** MKT-5800.
- **Acceptance:**
  - [ ] Opens the withdrawn page.
  - [ ] Preview states unavailability.
  - [ ] No price or action in the preview.
  - [ ] No redirect.
- **Test plan:** unit (routing), integration (open a shared link).
- **Sources:** our design.
- **Baseline:** `[ ]` no link rule.
- **Arabic and RTL:** Previews render in the reader's direction.

### MKT-5804 What withdrawal does not do

- **Parent / sub-features:** child of MKT-5800, children MKT-5804.1 (no notice), MKT-5804.2 (wording), MKT-5804.3 (limits)
- **What it does:** Keeps the app from announcing a withdrawal to everyone who once looked at an item.
- **Rules and edge cases:**
  - 1. No notification is sent to a reader who merely viewed an item, since viewing is not a relationship.
  - 2. A reader who installed the item is not notified unless the withdrawal is a safety case.
  - 3. The app never says who withdrew an item, and no copy blames the publisher or the app.
  - 4. No copy calls a withdrawal a removal, a takedown or a ban.
  - 5. The help states that a withdrawn item cannot be installed again, in one sentence.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no notification is sent for a view or a plain withdrawal.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-5800.
- **Acceptance:**
  - [ ] No notice for a view.
  - [ ] No notice for a plain withdrawal.
  - [ ] Nobody blamed.
  - [ ] Not called a takedown.
- **Test plan:** copy review, unit (no notification path).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
