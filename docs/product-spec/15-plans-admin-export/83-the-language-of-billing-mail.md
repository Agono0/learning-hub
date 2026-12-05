# 15.83 The language of billing mail

Header: repo read at branch head `c49e4ecc` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns which language billing mail arrives in and who decides. The invoice document's language is 70's file (INL-001's family); the billing contact is BCT-003's family; the mail discipline is MLG-001's family.

Read in the tree before writing:

- INL-001 chooses the invoice document's language per workspace; the mail carrying it is a separate artifact with its own choice, and the two must agree by default without being chained together.

### MLL-001 Billing mail goes out in the workspace's stated mail language, defaulting to the invoice language, overridable once

- **Parent / sub-features:** root of 15.83. Children MLL-002 (mixed audiences), MLL-003 (the templates' discipline).
- **What it does:** The workspace's billing settings carry a mail language from the shipped set, defaulted from the invoice language; every billing mail (invoices, reminders, notices) renders in it.
- **Rules and edge cases:**
  - 1. The default follows INL-001's invoice language, because a French invoice inside an English mail is a small absurdity the settings should not require two trips to fix.
  - 2. The override is one per-workspace setting, not per mail kind, because per-kind language settings are a matrix nobody maintains and everybody misconfigures.
  - 3. The setting applies to future mail only, per the mail-is-history rule, because a sent mail's language is a fact about a sent mail.
  - 4. Figures, dates and currency inside the mail follow BIL-003's rules for the workspace regardless of the mail language, because language and number format are separate axes (INL-001 rule 2's discipline).
  - 5. A test sets each path (default, override) and asserts the rendered language of an invoice mail and a reminder.
  - 6. A test changes the setting and asserts future-only effect.
- **Data:** `workspaces.billing_mail_language` (`new` column, migration placeholder).
- **API and events:** the settings write path. Event `workspace.billing_mail_language_changed`.
- **UI:** the language control on the billing settings screen with its default stated.
- **Repo placement:** the billing settings screen (`new`), the mail templates (MLG-001's family), tests (`new`).
- **Dependencies:** INL-001, BIL-003, BCT-003.
- **Acceptance:**
  - [ ] Defaults to the invoice language.
  - [ ] One override, future-only.
  - [ ] Figures follow BIL-003 regardless.
- **Test plan:** a default-override test; a boundary test.
- **Sources:** our design.
- **Baseline:** `[ ]` no billing mail language setting exists.
- **Arabic and RTL:** An Arabic mail lays out right to left with the same direction rules as the document (INL-003's family).

### MLL-002 Extra recipients get the same mail language, and a recipient who needs another language is a stated limit, not a feature

- **Parent / sub-features:** MLL-001. Children MLL-002.1 (the rule), MLL-002.2 (the stated limit).
- **What it does:** Every recipient of a billing mail (the billing contact and CPY-001's extra recipients) receives the same language; per-recipient languages are stated as unsupported.
- **Rules and edge cases:**
  - 1. One language per send, because per-recipient rendering forks every template's correctness proof by the recipient count, and a translated money mail that was never reviewed is worse than an honest single language.
  - 2. The recipients settings line states the single-language limit plainly beside the extra-recipient list, because the owner adding a foreign-language accountant deserves to know before, not after, the mail lands.
  - 3. The document attached keeps its own language (INL-001's rules), stated in the limit line, because the mail's language and the document's are already separately chosen facts and the pairing is shown, not assumed.
  - 4. A test sends to three recipients and asserts one language and the document's own.
  - 5. A test asserts the limit line renders beside the recipient list.
- **Data:** no new storage.
- **API and events:** the mail send path.
- **UI:** the limit line on the recipients settings.
- **Repo placement:** the billing settings screen (`new`), tests (`new`).
- **Dependencies:** MLL-001, CPY-001, INL-001.
- **Acceptance:**
  - [ ] One language per send.
  - [ ] The limit is stated.
  - [ ] Document language unaffected.
- **Test plan:** a send test; a limit-line test.
- **Sources:** our design.
- **Baseline:** `[ ]` no per-recipient language rules exist.
- **Arabic and RTL:** The limit line is translated.

### MLL-003 Every billing template exists in every shipped language or it does not ship, with the missing ones failing the build

- **Parent / sub-features:** MLL-001. Children MLL-003.1 (the completeness rule), MLL-003.2 (the fallback ban).
- **What it does:** A billing mail template ships only with all stated languages present; a missing translation fails CI, and there is no runtime English fallback on a money mail.
- **Rules and edge cases:**
  - 1. The completeness check runs at build time over the shipped language list, because finding out the Arabic reminder is missing from a customer's inbox is finding out too late.
  - 2. No silent fallback: a template that somehow reaches runtime incomplete fails loudly in the logs and sends nothing, per the mail discipline's honesty rule, because a half-localized money mail - Arabic greeting, English figures caption - reads as a phishing attempt to a careful reader.
  - 3. The customer's own words (workspace name, reasons, references) render as given in any language, per INL-001 rule 4's discipline, because translating their registered name is how the mail stops matching the register.
  - 4. A test removes a translation and asserts the build refuses.
  - 5. A test asserts the customer's own words pass through unchanged in every language.
- **Data:** the template files under version control.
- **API and events:** none; build-time behavior.
- **UI:** none beyond the mails themselves.
- **Repo placement:** the mail templates (MLG-001's family), a build test (`new`).
- **Dependencies:** MLL-001, INL-001.
- **Acceptance:**
  - [ ] Complete or unshipped.
  - [ ] No runtime fallback.
  - [ ] Customer words pass through.
- **Test plan:** a build test; a pass-through test.
- **Sources:** our design.
- **Baseline:** `[ ]` no template completeness rule exists.
- **Arabic and RTL:** This entry is the RTL rule for billing mail.
