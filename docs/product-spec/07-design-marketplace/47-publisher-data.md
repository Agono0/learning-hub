# 07.47 Design marketplace: what is stored about a publisher

**Status:** reachable - `apps/web/src/lib/plugins.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 321ebd0a. Template: `../00-entry-template.md`. Baseline read from `packages/core/src/plugin.ts`, `apps/web/src/lib/plugins.ts` and the publisher console code. Everything below is our design unless a Sources line says otherwise. What is stored about a reader is MKT-3900s.

### MKT-4700 The record a publisher account holds

- **Parent / sub-features:** child of MKT-2900, children MKT-4700.1 (fields), MKT-4700.2 (display), MKT-4700.3 (limits)
- **What it does:** Lists exactly what a publisher account stores, since a publisher's identity is the one thing that could be exposed.
- **Rules and edge cases:**
  - 1. The account stores: a display name, an account email, the items and versions published, decisions and appeals, and the agreement acceptance (MKT-3300 rule 4).
  - 2. It stores no postal address, no phone number, no tax identifier and no payment detail, since nothing is paid or paid out.
  - 3. The display name is the only field shown to readers, and it is chosen by the publisher (MKT-3604).
  - 4. The account email is used for notices about decisions and is never shown to a reader.
  - 5. The list is shown in the console, as a plain table of what, why and who can see it.
  - 6. No field is collected speculatively for a future feature.
  - 7. A test asserts no address, phone or payment field exists on the account record.
- **Data:** publisher account record.
- **API and events:** none.
- **UI:** a data table in the console.
- **Repo placement:** publisher console, account.
- **Dependencies:** MKT-2900.
- **Acceptance:**
  - [ ] Five stored kinds.
  - [ ] No address, phone, tax or payment fields.
  - [ ] Display name is the only public field.
  - [ ] Plain table with visibility.
- **Test plan:** unit (record schema), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no stated record.
- **Arabic and RTL:** The table mirrors; the email stays Latin.

### MKT-4701 A publisher's display name

- **Parent / sub-features:** child of MKT-4700, children MKT-4701.1 (rules), MKT-4701.2 (changes), MKT-4701.3 (limits)
- **What it does:** Keeps the one public identifier simple and changeable without letting it become a contact route.
- **Rules and edge cases:**
  - 1. A display name is 2 to 40 characters, may be in any script, and is not unique.
  - 2. It may not contain a URL, an email address, a phone number or a handle pattern, and the form refuses those with the reason.
  - 3. A change takes effect on the next view of any item, and previous names are not kept on the item.
  - 4. A change does not require review and is not announced to readers.
  - 5. The name is shown on the profile and the item page only, and never in a URL.
  - 6. A name that impersonates another publisher is a rule break, checked on report rather than in advance (MKT-3302).
  - 7. A test asserts a name containing an email address is refused.
- **Data:** display name.
- **API and events:** none.
- **UI:** a name field in the console.
- **Repo placement:** publisher console, moderation.
- **Dependencies:** MKT-4700.
- **Acceptance:**
  - [ ] 2 to 40 characters, any script, not unique.
  - [ ] No URL, email, phone or handle pattern.
  - [ ] Changes apply immediately, no history.
  - [ ] Never in a URL.
- **Test plan:** unit (name validation), integration (rename and view an item).
- **Sources:** our design.
- **Baseline:** `[ ]` no name rules.
- **Arabic and RTL:** Names in Arabic render in their own direction wherever shown.

### MKT-4702 What a publisher can download about themselves

- **Parent / sub-features:** child of MKT-4700, children MKT-4702.1 (export), MKT-4702.2 (contents), MKT-4702.3 (limits)
- **What it does:** Gives a publisher their own record as a file, since a decision record should not be locked in a console.
- **Rules and edge cases:**
  - 1. The console offers one export containing: the account fields, the items with their states, the decision history and the agreement acceptances.
  - 2. The export is a text table, produced on demand, and no copy is kept by the marketplace.
  - 3. It never contains another publisher's data, a reader's data or a reviewer's identity beyond a role (MKT-3403).
  - 4. It never contains a guest link or a token.
  - 5. The export states the time zone used for its dates.
  - 6. A publisher can request it at most once per day, and the console states that.
  - 7. A test asserts the export contains exactly the four sections and nothing else.
- **Data:** export payload.
- **API and events:** none.
- **UI:** an export action in the console.
- **Repo placement:** publisher console.
- **Dependencies:** MKT-4700.
- **Acceptance:**
  - [ ] Four sections.
  - [ ] No copy kept.
  - [ ] No other people's data.
  - [ ] Once per day, stated.
- **Test plan:** unit (payload sections), integration (export).
- **Sources:** our design.
- **Baseline:** `[ ]` no publisher export.
- **Arabic and RTL:** The export follows the console's direction; dates keep a zone label.

### MKT-4703 Deleting a publisher account

- **Parent / sub-features:** child of MKT-4700, children MKT-4703.1 (deletion), MKT-4703.2 (effects), MKT-4703.3 (limits)
- **What it does:** States what account deletion does, since published items stay installed on other people's devices.
- **Rules and edge cases:**
  - 1. Deletion removes the account fields and the drafts, and withdraws published items with a stated reason (MKT-4304).
  - 2. Decision records are kept for two years without the account fields, since they are the marketplace's record of decisions.
  - 3. Installed copies of the publisher's items keep working, except a safety withdrawal.
  - 4. The confirmation lists these four effects before it accepts, and the publisher must type the word delete.
  - 5. Deletion is immediate and cannot be undone, and the confirmation says so.
  - 6. No copy offers a grace period, since there is none.
  - 7. A test asserts a deleted account leaves no draft and no account field.
- **Data:** deletion effects.
- **API and events:** none.
- **UI:** a confirmation listing four effects.
- **Repo placement:** publisher console, account.
- **Dependencies:** MKT-4700, MKT-4304.
- **Acceptance:**
  - [ ] Four effects listed before accepting.
  - [ ] Typed confirmation.
  - [ ] Decision records kept without fields.
  - [ ] No grace period claim.
- **Test plan:** integration (delete fixture), unit (no orphan rows).
- **Sources:** our design.
- **Baseline:** `[ ]` no deletion statement.
- **Arabic and RTL:** The confirmation is translated; the typed word is accepted in either script.

### MKT-4704 What the marketplace does not ask a publisher for

- **Parent / sub-features:** child of MKT-4700, children MKT-4704.1 (not asked), MKT-4704.2 (wording), MKT-4704.3 (limits)
- **What it does:** Names the things a publisher is never asked for, so a request that looks like one can be recognised as wrong.
- **Rules and edge cases:**
  - 1. A publisher is never asked for a payment method, a bank account, a tax identifier or an address, since no money moves.
  - 2. A publisher is never asked to prove their identity with a document or a photo.
  - 3. A publisher is never asked for access to another account or a password.
  - 4. The console states these four refusals in one paragraph, so a phishing message asking for them stands out.
  - 5. No support route asks for a password, ever, and the form says so.
  - 6. No copy implies a future payment feature.
  - 7. A test asserts no form field asks for a payment, identity document or password.
- **Data:** statement text.
- **API and events:** none.
- **UI:** one paragraph in the console help.
- **Repo placement:** strings.
- **Dependencies:** MKT-4700.
- **Acceptance:**
  - [ ] Four refusals stated.
  - [ ] No identity document asked.
  - [ ] No password asked anywhere.
  - [ ] No future payment hint.
- **Test plan:** copy review, unit (form field check).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The paragraph is translated.

### MKT-4705 What this record does not guarantee

- **Parent / sub-features:** child of MKT-4700, children MKT-4705.1 (no anonymity), MKT-4705.2 (wording), MKT-4705.3 (limits)
- **What it does:** Keeps a publisher from reading the record as a promise of anonymity, which the display name and decision records do not provide.
- **Rules and edge cases:**
  - 1. No copy says a publisher is anonymous, private or unidentifiable.
  - 2. The console states that the display name is public and that decision records are kept (MKT-4703 rule 2).
  - 3. No copy says the account email is hidden from the marketplace's own team.
  - 4. No copy promises that publishing cannot be linked to an account.
  - 5. No copy offers an anonymous publishing mode.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no console string claims anonymity.
- **Data:** statement text.
- **API and events:** none.
- **UI:** one line in the console.
- **Repo placement:** strings.
- **Dependencies:** MKT-4700.
- **Acceptance:**
  - [ ] No anonymity claim.
  - [ ] Public name and kept records stated.
  - [ ] No anonymous mode.
  - [ ] No hidden from team claim.
- **Test plan:** copy review, unit (string test).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** Translated with the same limits.
