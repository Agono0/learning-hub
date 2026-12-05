# 07.25 Design marketplace: licensing and attribution

**Status:** reachable - `apps/web/src/lib/plugins.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `packages/core/src/plugin.ts`, `apps/web/src/lib/plugins.ts` and `packages/core/src/design-tokens/index.ts`. Everything below is our design unless a Sources line says otherwise. Nothing here is a paid tier: no item in this marketplace is sold, and licensing here means the terms and credit an item carries, not a price.

### MKT-2400 A licence field that means something

- **Parent / sub-features:** child of MKT-200, children MKT-2400.1 (choices), MKT-2400.2 (required), MKT-2400.3 (display)
- **What it does:** Requires every item to declare its licence from a short fixed list and shows it on the listing, so a user knows what they may do with an item before installing.
- **Rules and edge cases:**
  - 1. The list is fixed: permissive, copyleft, attribution required, internal use only, and all rights reserved for reference.
  - 2. The licence is a required field at submission; publication is blocked without it.
  - 3. The listing shows the licence name in plain words, not an acronym, with a one line summary of what it allows.
  - 4. The full licence text, when the publisher supplies one, is attached as a text file and shown in a viewer, never fetched from a link at read time.
  - 5. A licence change requires a new review and is shown in the item's update history.
  - 6. The marketplace does not interpret a licence for the user and says so in one line.
  - 7. An item with all rights reserved is installable for use inside the workspace and cannot be included in an exported theme bundle, which the listing states.
- **Data:** licence kind, optional licence text file, change history.
- **API and events:** none.
- **UI:** a licence row on the listing with a viewer for the text.
- **Repo placement:** marketplace item model, listing page.
- **Dependencies:** MKT-200, MKT-1200.
- **Acceptance:**
  - [ ] Five licence kinds, required.
  - [ ] Plain words plus a summary line.
  - [ ] Text stored with the item, never fetched.
  - [ ] Licence change re-reviewed.
- **Test plan:** unit (submission validation), integration (licence change and history), UI (viewer).
- **Sources:** our design.
- **Baseline:** `[ ]` `plugin.ts` has no licence field.
- **Arabic and RTL:** Licence names and summaries translated; supplied licence text keeps its own language and direction.

### MKT-2401 Attribution shown where the item is used

- **Parent / sub-features:** child of MKT-2400, children MKT-2401.1 (credit), MKT-2401.2 (placement), MKT-2401.3 (limits)
- **What it does:** When an item requires attribution, the credit appears in the workspace where the item is used, in a place a reader can actually find.
- **Rules and edge cases:**
  - 1. An attribution requiring item gets a credit line in the page footer area and in the item's own details panel.
  - 2. The credit text is exactly what the publisher supplied, with no rewriting or truncation beyond 200 characters, and truncation is shown with the full text available.
  - 3. The credit names the item and the publisher, and links to the listing.
  - 4. A user cannot remove an attribution credit while the item is in use; removing the item removes the credit.
  - 5. Credits are included in HTML and PDF export of a page that uses the item, in a credits section at the end.
  - 6. An item that does not require attribution shows no credit line at all, rather than an empty one.
  - 7. A credit line is not counted as page content for word counts or block counts.
- **Data:** attribution text per item, credit placement record.
- **API and events:** none.
- **UI:** credit line in the page footer and the item panel.
- **Repo placement:** item model, page footer, export renderers.
- **Dependencies:** MKT-2400, DSG-1100.
- **Acceptance:**
  - [ ] Credit appears in the page and the item panel.
  - [ ] Text unmodified, truncation reversible.
  - [ ] Not removable while in use.
  - [ ] Included in exports.
- **Test plan:** integration (install an attribution item and export), UI (remove attempt blocked), unit (export credits section).
- **Sources:** our design.
- **Baseline:** `[ ]` no attribution handling.
- **Arabic and RTL:** Credit text keeps its own direction; the footer credits section is translated.

### MKT-2402 Bundling items into one theme

- **Parent / sub-features:** child of MKT-2400, children MKT-2402.1 (bundle), MKT-2402.2 (checks), MKT-2402.3 (limits)
- **What it does:** Lets a user combine installed items into one theme bundle for their own use, checking every licence first and refusing combinations that are not allowed.
- **Rules and edge cases:**
  - 1. A bundle can include items whose licence permits redistribution inside a bundle: permissive, copyleft and attribution required.
  - 2. An internal use only item can be bundled for the workspace but the bundle cannot be exported outside it.
  - 3. An all rights reserved item cannot be bundled at all, and the picker excludes it with the reason shown.
  - 4. A bundle carries a credits section listing every included item and its licence.
  - 5. Bundling checks the licences at the moment of bundling and again at export, because an item's licence can change.
  - 6. A bundle that fails a check at export is refused with the item named, rather than exported with a warning.
  - 7. Bundles are for the user's own workspace use; publishing a bundle to the marketplace requires a fresh submission and review.
- **Data:** bundle definition, licence check results.
- **API and events:** none.
- **UI:** a bundle builder with a credits section.
- **Repo placement:** theme bundling, export.
- **Dependencies:** MKT-2400, MKT-2401, MKT-1100.
- **Acceptance:**
  - [ ] Licence checked at bundle and at export.
  - [ ] Internal only bundles cannot leave the workspace.
  - [ ] All rights reserved excluded with a reason.
  - [ ] Credits list every item.
- **Test plan:** unit (licence matrix), integration (export a bundle after a licence change), UI (excluded item reason).
- **Sources:** our design.
- **Baseline:** `[ ]` no bundling.
- **Arabic and RTL:** Builder labels translated; credits keep their own direction per line.

### MKT-2403 Licence compatibility warnings

- **Parent / sub-features:** child of MKT-2400, children MKT-2403.1 (matrix), MKT-2403.2 (wording), MKT-2403.3 (no advice)
- **What it does:** Warns when two items in one workspace or one bundle have licences that cannot both be honoured, without pretending to give legal advice.
- **Rules and edge cases:**
  - 1. The check uses a small compatibility matrix over the five licence kinds, kept in one configuration file.
  - 2. A conflict is shown as a plain statement of the two licences and what cannot be done, not as a legal opinion.
  - 3. The app never tells a user that a combination is legal; it says the combination cannot be honoured under both licences as recorded.
  - 4. A conflict never blocks installing both items for use in the same workspace; it blocks only bundling and export.
  - 5. The warning names both items and links to each licence row.
  - 6. A conflict is re-evaluated when either licence changes.
  - 7. The matrix is documented in the repo so a reviewer can see every pair without reading code.
- **Data:** licence compatibility matrix.
- **API and events:** none.
- **UI:** a warning panel in the bundle builder.
- **Repo placement:** licence checks, bundle builder.
- **Dependencies:** MKT-2402.
- **Acceptance:**
  - [ ] Matrix in one file, documented.
  - [ ] Wording states limits, not legality.
  - [ ] Never blocks use, only bundling and export.
  - [ ] Re-evaluated on licence change.
- **Test plan:** unit (every matrix pair), copy review, integration (licence change re-evaluation).
- **Sources:** our design.
- **Baseline:** `[ ]` no compatibility checks.
- **Arabic and RTL:** Warning text translated with the same limits; item names keep their direction.

### MKT-2404 Credits for people, not only items

- **Parent / sub-features:** child of MKT-2400, children MKT-2404.1 (contributors), MKT-2404.2 (consent), MKT-2404.3 (removal)
- **What it does:** Lets a publisher credit contributors by name and lets a named person ask to be removed from a credit.
- **Rules and edge cases:**
  - 1. A publisher can list up to 20 contributors with a name and an optional role.
  - 2. A contributor entry is a name and a role only; no email address, handle or link is stored.
  - 3. A named person can ask the marketplace team to remove their name, and the removal happens without needing the publisher's agreement.
  - 4. A removal replaces the name with "contributor" and keeps the role, so the structure of the credit stays honest.
  - 5. The publisher is told a name was removed, not who asked or why.
  - 6. Contributor names appear in the listing's credits section and in bundle credits.
  - 7. A test asserts no contact field exists on a contributor record.
- **Data:** contributor names and roles.
- **API and events:** none.
- **UI:** a credits section on the listing, a removal request route.
- **Repo placement:** item model, listing page.
- **Dependencies:** MKT-2401.
- **Acceptance:**
  - [ ] Name and role only.
  - [ ] Removal without publisher agreement.
  - [ ] Publisher not told who asked.
  - [ ] No contact field in the schema.
- **Test plan:** unit (schema test), integration (removal flow), permission test (publisher view).
- **Sources:** our design.
- **Baseline:** `[ ]` no contributor credits.
- **Arabic and RTL:** Names keep their own direction; roles and labels are translated.

### MKT-2405 When a licence claim is disputed

- **Parent / sub-features:** child of MKT-2400, children MKT-2405.1 (report), MKT-2405.2 (hold), MKT-2405.3 (outcome)
- **What it does:** Handles a report that an item's declared licence is wrong, using the existing claim path rather than a second process.
- **Rules and edge cases:**
  - 1. A wrong licence report is filed through the ownership claim path (MKT-2102) with a licence reason, so there is one process.
  - 2. The listing shows the licence as disputed while the claim is open, and new bundles including it are paused.
  - 3. Installs continue during a dispute, because a licence question does not make an item unsafe to use.
  - 4. The outcome is recorded on the licence row and on the item's support history.
  - 5. A licence found wrong is corrected with a new review, and existing bundles that included it are re-checked.
  - 6. A claimant's identity is not shown to the publisher unless the claimant agrees, consistent with MKT-2102 rule 3.
  - 7. The app never decides who owns a work; it records a claim and an outcome.
- **Data:** licence dispute record.
- **API and events:** dispute lifecycle events.
- **UI:** a disputed marker on the licence row.
- **Repo placement:** marketplace claims, licence checks.
- **Dependencies:** MKT-2400, MKT-2102.
- **Acceptance:**
  - [ ] One claim process for licence and ownership.
  - [ ] Installs continue, bundling paused.
  - [ ] Correction triggers bundle re-check.
  - [ ] App never adjudicates ownership.
- **Test plan:** integration (file a licence dispute), unit (bundle re-check).
- **Sources:** our design.
- **Baseline:** `[ ]` no licence dispute path.
- **Arabic and RTL:** Disputed marker translated; licence names keep their translated form.

### MKT-2406 What the marketplace does not promise about licences

- **Parent / sub-features:** child of MKT-2400, children MKT-2406.1 (no warranty), MKT-2406.2 (wording), MKT-2406.3 (review)
- **What it does:** States plainly that the marketplace records licences but does not guarantee them, so no user reads the licence row as a legal assurance.
- **Rules and edge cases:**
  - 1. A one line statement appears in the licence viewer: the licence is declared by the publisher and the marketplace does not verify it.
  - 2. No copy calls an item licensed, cleared, safe to redistribute or free to use in a legal sense.
  - 3. The statement names the publisher as the source of the declaration.
  - 4. The compatibility check is described as a record check, not a legal review.
  - 5. The wording is checked against the prohibited claims list used elsewhere in this folder.
  - 6. The statement appears once in the viewer and once in the bundle builder, not as a modal.
  - 7. The wording never shifts responsibility in a way that blames the user for a wrong declaration.
- **Data:** statement text.
- **API and events:** none.
- **UI:** two statements, one in the viewer and one in the builder.
- **Repo placement:** strings file, licence viewer.
- **Dependencies:** MKT-2400, MKT-2403.
- **Acceptance:**
  - [ ] Statement names the publisher as declarant.
  - [ ] No verification or clearance claim.
  - [ ] Appears in viewer and builder only.
  - [ ] Wording tested.
- **Test plan:** copy review, unit (wording test).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** Statement translated with the same limits; no assurance is added in translation.
