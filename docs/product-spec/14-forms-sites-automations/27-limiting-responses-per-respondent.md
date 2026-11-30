# 14.27 Limiting responses per respondent

Header: repo read at branch head `d3508459` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the "one answer per person" knob: what it can honestly enforce, what it cannot, and what a repeat respondent is told. Submitting and its idempotency are `03-form-publishing-and-responses.md` (FRS-004); spam control is FRS-005; the response identity is FRS-006.

Read in the tree before writing:

- No response table exists in `packages/db/src/schema.ts`, so every row here is `[ ]` new with a migration placeholder.
- FRS-004 owns making one submission one row on a flaky connection; this file owns stopping a second, deliberate submission, a different question, and it states the difference at the top.
- FRS-005 owns abuse control; a per-respondent limit is a policy, not a spam wall, and this file keeps the honest boundary between the two.

### PRL-001 The limit is a stated choice with its enforcement strength written next to it

- **Parent / sub-features:** root of 14.27. Children PRL-002 (the repeat visitor), PRL-003 (the honesty statement).
- **What it does:** The owner can limit a form to one response per stated key: per browser, per account, or per answered identity field, and the setting shows how strong each key really is.
- **Rules and edge cases:**
  - 1. The choices are stated: per browser, which a cleared browser defeats; per signed-in account, which holds as long as accounts are real; per a stated identity field such as an email the form collects, which holds as well as the field is honest. Each shows its strength in one line at the setting.
  - 2. The default is no limit; FRS-004's idempotency always applies regardless, and the setting says so, so the owner never mistakes the limit for duplicate protection.
  - 3. The check runs at submit time against the stored key, and a refused submission is held, not deleted: the respondent is told (PRL-002) and the response is not recorded.
  - 4. The key's stored form is hashed where it is personal, with the same care as any stored identity (FRS-006), and the entry states the storage form.
  - 5. The limit never applies to the owner's own test submissions in sandbox mode (SBX-001), and the sandbox banner stays honest about that.
  - 6. A test submits twice under each key and asserts the refusal and the held-not-recorded state.
  - 7. A test asserts each key's strength line renders at the setting.
  - 8. A test submits in sandbox and asserts the limit does not fire.
- **Data:** `forms.response_limit JSON` and the response's limit key (`new`), migration number placeholder.
- **API and events:** part of the submit route. Events `form.response.limit_refused`.
- **UI:** the limit setting with its strength lines.
- **Repo placement:** core `packages/core/src/forms/limits.ts` (`new`), tests (`new`).
- **Dependencies:** FRS-004, FRS-005, FRS-006, SBX-001.
- **Acceptance:**
  - [ ] Three stated keys, each with an honest strength line.
  - [ ] No limit by default; idempotency always on, stated.
  - [ ] Refusals are held, not recorded.
  - [ ] Personal keys are stored hashed.
  - [ ] Sandbox is exempt and says so.
- **Test plan:** a per-key test; a strength-line test; a storage test; a sandbox test.
- **Sources:** our design.
- **Baseline:** `[ ]` no limit setting exists.
- **Arabic and RTL:** The setting and its lines are translated.

### PRL-002 A repeat respondent gets a stated page, not a silent dead end

- **Parent / sub-features:** PRL-001. Children PRL-002.1 (the page), PRL-002.2 (the correction path).
- **What it does:** A respondent who already answered and tries again sees a stated page saying so, with the date of the earlier response where the key allows, and the way to correct it where corrections are on.
- **Rules and edge cases:**
  - 1. The page states that the form allows one response and that one was already recorded, in the respondent's language (MLT-002); it never pretends the form is broken.
  - 2. Where the key is an identity field, the page states when the earlier response was recorded, because "you already answered" without a when reads as an accusation.
  - 3. Where the form allows corrections (16-withdrawing-and-correcting-responses), the page links that flow; where it does not, the page says the owner chose one final answer and names the owner as the contact route, without revealing the owner.
  - 4. The page never reveals the earlier response's contents, even to the same key, because the key proves repetition, not identity, and the page says exactly that where the respondent might expect to see their answers.
  - 5. A test resubmits and asserts the page, the date where allowed, and the correction link where on.
  - 6. A test resubmits on a no-correction form and asserts the owner-route line.
  - 7. A test asserts no earlier content renders.
- **Data:** none new.
- **API and events:** part of the submit route. No new events.
- **UI:** the repeat page.
- **Repo placement:** core `packages/core/src/forms/limits.ts` (`new`), tests (`new`).
- **Dependencies:** PRL-001, MLT-002.
- **Acceptance:**
  - [ ] The page states the one-response rule and the recorded fact.
  - [ ] The earlier date shows where the key allows.
  - [ ] Corrections are linked where on; the owner route is named where off.
  - [ ] No earlier content is ever revealed.
- **Test plan:** a page test; a date test; a correction-link test; a no-content test.
- **Sources:** our design.
- **Baseline:** `[ ]` no repeat page exists.
- **Arabic and RTL:** The page is translated per the respondent's language.

### PRL-003 The owner sees what the limit caught, and the limit never claims more than it does

- **Parent / sub-features:** PRL-001. Children PRL-003.1 (the count), PRL-003.2 (the caveat).
- **What it does:** The form's settings show how many submissions the limit refused, and the setting's caveat line says plainly what a determined repeat respondent can do.
- **Rules and edge cases:**
  - 1. The settings row shows the refused count per period, so the owner sees whether the limit is working or just annoying.
  - 2. The caveat line is stated per key: a browser-key limit says a cleared browser passes; an account-key limit says a second account passes; a field-key limit says a second email passes. The line sits on the setting, not in a manual.
  - 3. A refused submission is not counted as a response in any analytic (FAN-001) and not exported (FRS-007); it exists only in the refused count.
  - 4. Where the owner needs a hard gate, the setting points at the per-link grant path (LNK-001) and says the limit is the soft one, so the choice is informed.
  - 5. Changing the key mid-form keeps the old key's history for the refused count and starts the new key cleanly, and the settings row says the count spans both.
  - 6. A test refuses submissions and asserts the count and the no-analytics rule.
  - 7. A test reads each key's caveat and asserts its content.
  - 8. A test changes the key and asserts the spanning note.
- **Data:** the refused-count state (PRL-001).
- **API and events:** part of the settings route. No new events.
- **UI:** the count row and the caveat lines.
- **Repo placement:** core `packages/core/src/forms/limits.ts` (`new`), tests (`new`).
- **Dependencies:** PRL-001, FAN-001, FRS-007, LNK-001.
- **Acceptance:**
  - [ ] The refused count is visible per period.
  - [ ] Each key's caveat is on the setting.
  - [ ] Refusals touch no analytic or export.
  - [ ] The hard-gate pointer names the grant path.
  - [ ] A key change is stated on the count.
- **Test plan:** a count test; a caveat test; a key-change test.
- **Sources:** our design.
- **Baseline:** `[ ]` no count exists.
- **Arabic and RTL:** The lines are translated; counts use the locale's numerals.
