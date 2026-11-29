# 14.83 A consent checkbox

Header: repo read at branch head `ddb9e9af` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the "I agree" field: what it records and why it is not a legal guarantee. Choice fields are FFM-002.2's family; required rules are FFM-003's family; the response record is FRS-001's family.

Read in the tree before writing:

- A checkbox is technically a choice field, but a consent field carries a record-keeping duty (what text was agreed to, when) that a plain choice field does not. This file owns that duty and its limits.

### CSN-001 A consent field is a single checkbox with stated text, and the response records the text as shown, not just the tick

- **Parent / sub-features:** root of 14.83, in FFM-002's field-picker family. Children CSN-002 (the honesty rules), CSN-003 (export and display).
- **What it does:** The owner writes the consent text (with links allowed); the respondent must tick it if required; the stored response keeps the exact text version that was shown.
- **Rules and edge cases:**
  - 1. The response stores the consent text's version (a hash and the text snapshot) alongside the tick, per the response-record discipline, because a tick without the words it agreed to is evidence of nothing.
  - 2. Editing the consent text after responses exist bumps the version: old responses keep their snapshot, new ones get the new text, per the versioning rule, because silently rewriting the words under old ticks is the one thing a consent record must never do.
  - 3. When required, the field validates as its own error naming the field, per FFM-003, because "required field missing" without which one is a scavenger hunt on a legal line.
  - 4. The checkbox starts unticked always: no pre-ticked consent, because a pre-ticked box is not consent in any jurisdiction we ship to, and it is the single most-cited dark pattern in the genre.
  - 5. The consent text is plain text with links, no rich formatting, because a consent line with typographic theater is a consent line designed to be skimmed.
  - 6. A test ticks with text version A, edits the text, ticks again, and asserts both snapshots survive with their versions.
- **Data:** the response payload stores the tick, the text snapshot and its version hash; no new table.
- **API and events:** the response submit path.
- **UI:** the checkbox with its text on the form; the versioned text in the editor.
- **Repo placement:** core `packages/core/src/forms/fields.ts` (`new`), tests (`new`).
- **Dependencies:** FFM-002, FFM-003, FRS-001.
- **Acceptance:**
  - [ ] Text snapshot stored with the tick.
  - [ ] Edits version, never rewrite.
  - [ ] Never pre-ticked.
- **Test plan:** a versioning test.
- **Sources:** our design.
- **Baseline:** `[ ]` no consent field exists; a plain checkbox stores no text version.
- **Arabic and RTL:** The consent text renders in the form's language and mirrors.

### CSN-002 The product calls this a record, not compliance: what the owner is told and what we never claim

- **Parent / sub-features:** CSN-001. Children CSN-002.1 (the stated limit), CSN-002.2 (the honest defaults).
- **What it does:** The editor states plainly that a consent checkbox records agreement but the owner is responsible for its legal sufficiency; nothing in the product claims compliance certification.
- **Rules and edge cases:**
  - 1. The limit line lives in the field editor, not a distant doc, because a disclaimer nobody sees is a disclaimer for the lawyers, not the user.
  - 2. The product never offers templates labeled as legally sufficient ("GDPR-compliant consent"), because shipping legal conclusions as defaults is practicing law without the license or the knowledge.
  - 3. The record itself is kept honest: timestamp, text version, and the response's ordinary provenance (FRS-001's family), because the honest mechanics are ours to provide even when the legal judgment is not.
  - 4. Consent fields are excluded from prefill, per the prefill family's exclusions, because a consent that arrives pre-agreed is the pre-ticked box with extra steps.
  - 5. A test asserts the limit line renders in the editor and the field is absent from prefill.
- **Data:** no new storage.
- **API and events:** none.
- **UI:** the limit line in the editor.
- **Repo placement:** the field editor beside FFM-002's family, tests (`new`).
- **Dependencies:** CSN-001, FFM-004, FRS-001.
- **Acceptance:**
  - [ ] Limit stated in the editor.
  - [ ] No compliance-labeled templates.
  - [ ] No prefill.
- **Test plan:** a limit-line test.
- **Sources:** our design.
- **Baseline:** `[ ]` no consent-specific guidance exists.
- **Arabic and RTL:** The limit line is translated.

### CSN-003 Consent answers display and export with their text version, so the record travels intact

- **Parent / sub-features:** CSN-001. Children CSN-003.1 (the inbox display), CSN-003.2 (the export shape).
- **What it does:** The inbox shows the tick with the version of the text agreed to; export writes the tick and the version hash as stated columns.
- **Rules and edge cases:**
  - 1. The inbox expands the exact text as shown at submit time, because an owner checking "what did they agree to" must see those words, not the current ones.
  - 2. Export writes two columns (the tick, the version hash) with stable headers, per the export family's rules (FRS-007), because the full text in every row is a spreadsheet of wall-to-wall legal copy, and the version hash joins to the form's version history for anyone who needs the words.
  - 3. The form's version history (the form family's) lists consent text versions with their hashes, because the export's hash is only useful if the words it names are retrievable.
  - 4. A test exports two responses across a text edit and asserts both version hashes with retrievable text.
- **Data:** no new storage beyond CSN-001's snapshots.
- **API and events:** the read and export paths.
- **UI:** the inbox expansion and the export columns.
- **Repo placement:** the response views and export shaping beside FRS-007, tests (`new`).
- **Dependencies:** CSN-001, FRS-007.
- **Acceptance:**
  - [ ] Inbox shows the text as agreed.
  - [ ] Export: tick plus version hash.
  - [ ] Versions retrievable.
- **Test plan:** an export-across-edit test.
- **Sources:** our design.
- **Baseline:** `[ ]` no consent display or export shape exists.
- **Arabic and RTL:** The inbox expansion mirrors; export headers stay stable.
