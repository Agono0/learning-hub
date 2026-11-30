# 14.77 Limiting one response per respondent

Header: repo read at branch head `45bf663f` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the ballot-box rule: one person, one response. Submission identity is FRS-006's family; exactly-once submission (FRS-004) is about networks, not people; closing by count is FRS-008.

Read in the tree before writing:

- FRS-004 stops double-writes from a flaky connection; nothing stops the same person answering twice on purpose. The difference matters: one is a transport guarantee, the other is a stated policy with stated enforcement strength.

### OPP-001 The owner can limit a public form to one response per stated key, with the enforcement strength named honestly

- **Parent / sub-features:** root of 14.77. Children OPP-002 (the refusal), OPP-003 (corrections and withdrawals).
- **What it does:** The owner picks the limit's key - a per-link token, a named email field, or both; a second submission with the same key is refused with a stated message.
- **Rules and edge cases:**
  - 1. The key choices and their strength are stated in the builder in plain words: a per-link token is as strong as the link's distribution, an email key is as strong as the inbox, because a ballot rule that hides its strength invites both cheating and false confidence.
  - 2. With an email key, the limit binds only after EMF-002's confirmation where that is on, stated in the setting, because an unconfirmed email key lets anyone squat on someone else's address.
  - 3. The check runs in the submit transaction (FRS-004's path), not before render, because a pre-check that races two simultaneous submits is a limit that works in demos only.
  - 4. The limit never reads or stores device fingerprints, stated in the builder, because "one per person" enforced by tracking people is a worse product than no limit at all (`proposal`).
  - 5. A test submits twice with one key and asserts the second is refused; with two keys and asserts both pass.
  - 6. A test races two submits with one key and asserts exactly one lands.
- **Data:** a uniqueness index over (form, key) (`new`, migration placeholder); the key value on the response row.
- **API and events:** the submit path's refusal code. Event `form.response.limit_refused`.
- **UI:** the builder setting with its strength words.
- **Repo placement:** core `packages/core/src/forms/submit.ts` (`new`), the builder settings, tests (`new`).
- **Dependencies:** FRS-004, FRS-006, EMF-002, FFM-003.
- **Acceptance:**
  - [ ] Stated keys with stated strength.
  - [ ] Transaction-time enforcement.
  - [ ] No fingerprinting, ever.
- **Test plan:** a duplicate test; a race test.
- **Sources:** our design.
- **Baseline:** `[ ]` no per-respondent limit exists.
- **Arabic and RTL:** The setting and its strength words are translated.

### OPP-002 The refusal tells the respondent they already answered, and offers the stated way to fix a mistake

- **Parent / sub-features:** OPP-001. Children OPP-002.1 (the message), OPP-002.2 (the fix path).
- **What it does:** A refused second submission lands on a stated page that says the form was already answered with that key, and names the correction path where the form allows one.
- **Rules and edge cases:**
  - 1. The message says the form was already answered, never "error", per the own-words discipline, because the respondent who forgot they answered deserves recognition, not an alarm.
  - 2. The message reveals nothing about the existing response: no answers, no timestamp beyond "already", because the refusal page is visible to whoever holds the key and the response is the owner's data.
  - 3. Where the form allows respondent corrections (16's file), the page links that path; where it does not, it says the collector allows no changes, because sending people hunting for a door that does not exist is the rude version of the same fact.
  - 4. The refused submission writes nothing: no response row, no notification, per FRS-004's discard discipline, because a refused ballot that still pings the owner is a doorbell for people who were told to go away.
  - 5. A test is refused and asserts the message, its restraint and the absent side effects.
- **Data:** no new storage.
- **API and events:** the refusal page render.
- **UI:** the refusal page.
- **Repo placement:** the submit path and the public pages (`new`), tests (`new`).
- **Dependencies:** OPP-001, FRS-004, FRS-009.
- **Acceptance:**
  - [ ] Recognition, not an error.
  - [ ] Nothing leaked about the response.
  - [ ] No side effects.
- **Test plan:** a message test.
- **Sources:** our design.
- **Baseline:** `[ ]` no refusal page exists.
- **Arabic and RTL:** The page is translated and mirrors.

### OPP-003 The owner can free a key - after a withdrawal or a mistake - and the act is recorded

- **Parent / sub-features:** OPP-001. Children OPP-003.1 (the release), OPP-003.2 (the record).
- **What it does:** Withdrawing a response (16's file) frees its key automatically; the owner can also free a key by hand, with the act and its reason on the record.
- **Rules and edge cases:**
  - 1. A withdrawn response frees its key as part of the withdrawal, because telling someone their answer is deleted while their key stays blocked is a half-done job.
  - 2. A manual release names the key, requires a reason and is owner-only, because freeing a key lets someone answer again and the who-and-why belongs on the record.
  - 3. A freed key's next submission is an ordinary new response with no link to the old one, because the withdrawal already owns the old one's fate and the new one starts clean.
  - 4. The releases list on the form's settings shows each release with actor, time and reason, because "who reopened the ballot" is a fairness question with a right answer.
  - 5. A test withdraws and asserts the key is freed; releases by hand and asserts the record.
  - 6. A test resubmits with a freed key and asserts a clean new response.
- **Data:** the release rows (`new` table, migration placeholder).
- **API and events:** the responses write path. Event `form.response.key_released`.
- **UI:** the releases list in settings.
- **Repo placement:** core `packages/core/src/forms/submit.ts` (`new`), tests (`new`).
- **Dependencies:** OPP-001, FRS-004.
- **Acceptance:**
  - [ ] Withdrawal frees the key.
  - [ ] Manual release with reason, listed.
  - [ ] Clean new response after.
- **Test plan:** a withdrawal test; a release test.
- **Sources:** our design.
- **Baseline:** `[ ]` no key release exists.
- **Arabic and RTL:** The settings list and its reasons are translated.
