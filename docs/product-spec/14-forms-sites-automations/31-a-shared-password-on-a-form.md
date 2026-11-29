# 14.31 A shared password on a form

Header: repo read at branch head `76314cea` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the low bar: one shared password between a form and its audience, with its strength stated honestly and its handling done right. Access modes are `04-public-sites-and-wikis.md` (SIT-002); per-link grants are `12-per-link-grants.md` (LNK-001); publishing is `03-form-publishing-and-responses.md` (FRS-001).

Read in the tree before writing:

- No form table exists in `packages/db/src/schema.ts`, so the gate rows here are `[ ]` new with a migration placeholder.
- SIT-002 owns the access-mode choice for published things; the shared password is one stated mode, and this file states where it fits and what it is not.
- LNK-001 owns per-link expiring grants; where the audience is named people, that is the stronger tool, and this file points there instead of pretending a shared secret is one.

### PWD-001 The password gate is one stated mode, stored hashed, with its strength written next to it

- **Parent / sub-features:** root of 14.31. Children PWD-002 (the gate page), PWD-003 (changing and removing).
- **What it does:** The owner can require a shared password before a published form opens; the password is stored hashed, and the setting states plainly what the mode does and does not stop.
- **Rules and edge cases:**
  - 1. The mode is chosen on the publish settings where the access modes live (SIT-002), and the setting states in one line that everyone shares one password, so a leak is everyone's, and points at per-link grants (LNK-001) for named audiences.
  - 2. The password is set by the owner, stored only as a hash, and never shown again; the setting shows that a password exists, not which one.
  - 3. The password has a stated minimum strength, and the setting refuses a weak one with the reason, because a gate of "1234" teaches visitors that gates are decoration.
  - 4. The gate checks the password with a constant-time comparison on the hash, and wrong attempts are rate-limited with a stated curve, because a password no one can brute-force is the whole point.
  - 5. Passing the gate sets a stated, expiring pass cookie for the form, so the respondent is not re-asked on every page of the form, and the cookie's life is stated.
  - 6. A test sets the mode and asserts the hash-only storage and the strength refusal.
  - 7. A test hammers the gate and asserts the stated rate-limit curve.
  - 8. A test passes and asserts the cookie's stated life and scope.
- **Data:** `forms.password_hash`, `forms.password_set_at` (`new` columns), migration number placeholder.
- **API and events:** part of the publish settings route. Events `form.password.set`, `form.password.gate_failed`.
- **UI:** the mode setting with its strength and honesty lines.
- **Repo placement:** core `packages/core/src/forms/password-gate.ts` (`new`), tests (`new`).
- **Dependencies:** SIT-002, LNK-001, FRS-001.
- **Acceptance:**
  - [ ] One stated mode with the honest strength line and the grant pointer.
  - [ ] Hash-only storage; the password is never shown again.
  - [ ] A stated strength floor with reasons.
  - [ ] Constant-time checks with a stated rate limit.
  - [ ] A stated expiring pass cookie.
- **Test plan:** a storage test; a strength test; a rate-limit test; a cookie test.
- **Sources:** our design.
- **Baseline:** `[ ]` no gate exists.
- **Arabic and RTL:** The setting and its lines are translated.

### PWD-002 The gate page names the form, asks once, and gives nothing away

- **Parent / sub-features:** PWD-001. Children PWD-002.1 (the page), PWD-002.2 (the silence).
- **What it does:** The gate page shows the form's name and one password field; it reveals nothing about the form's contents, and a wrong password gets a stated refusal with no hints.
- **Rules and edge cases:**
  - 1. The page shows the form's name and the password field in the form's default language (MLT-001), and nothing else: no fields, no description, no count of questions, because the gate that describes what it guards is half open.
  - 2. A wrong attempt gets one stated refusal message that says nothing about how close the guess was, and the stated rate limit (PWD-001) slows the next attempt.
  - 3. The page carries the same security headers as every public page, sets noindex (SIT-006), and keeps the form's URL out of any preview it generates.
  - 4. A respondent who should have the password and does not is told to ask whoever sent them the link; the page names no owner and shows no contact, because the gate must not become an attacker's directory.
  - 5. A test opens the gate and asserts the page's contents and its withholdings.
  - 6. A test fails attempts and asserts the one refusal and the slowing.
  - 7. A test asserts the headers and the noindex.
- **Data:** none new.
- **API and events:** part of the gate route. No new events.
- **UI:** the gate page.
- **Repo placement:** core `packages/core/src/forms/password-gate.ts` (`new`), tests (`new`).
- **Dependencies:** PWD-001, MLT-001, SIT-006.
- **Acceptance:**
  - [ ] Name and field only; contents withheld.
  - [ ] One refusal, no hints, stated slowing.
  - [ ] Security headers and noindex apply.
  - [ ] No owner or contact leaks.
- **Test plan:** a content test; a refusal test; a header test.
- **Sources:** our design.
- **Baseline:** `[ ]` no gate page exists.
- **Arabic and RTL:** The page is translated per the form's default language.

### PWD-003 Changing the password asks everyone again, and removing it is a stated opening

- **Parent / sub-features:** PWD-001. Children PWD-003.1 (the change), PWD-003.2 (the removal).
- **What it does:** Changing the password invalidates every existing pass cookie; removing the gate opens the form, and both actions state their blast radius at confirmation.
- **Rules and edge cases:**
  - 1. Changing the password stores the new hash, and every pass cookie issued under the old one stops working at once, stated on the confirm, because rotating a leaked password that lets the leaker keep their cookie is no rotation.
  - 2. The change is audited with the actor and time (AUD-001), and the owner sees when the password was last changed (PWD-001's `password_set_at`), never the password itself.
  - 3. Removing the gate is a stated opening: the confirm says the form becomes reachable by anyone with the link, and the removal is audited like the change.
  - 4. Respondents mid-form when the password changes finish their submission: the gate guards opening, and an in-flight submit is not failed for the change, stated plainly, because punishing the respondent for the owner's rotation is the wrong lesson.
  - 5. A test changes the password and asserts every old cookie fails and the audit row exists.
  - 6. A test removes the gate and asserts the confirm's statement and the audit row.
  - 7. A test submits mid-change and asserts the in-flight submission completes.
- **Data:** the hash columns (PWD-001).
- **API and events:** part of the settings route. Events `form.password.changed`, `form.password.removed`.
- **UI:** the change and remove actions with their confirms.
- **Repo placement:** core `packages/core/src/forms/password-gate.ts` (`new`), tests (`new`).
- **Dependencies:** PWD-001, PWD-002, AUD-001, FRS-004.
- **Acceptance:**
  - [ ] A change invalidates every old cookie at once, stated.
  - [ ] Changes and removals are audited; the date shows, never the password.
  - [ ] Removal states the opening plainly.
  - [ ] In-flight submissions survive a change.
- **Test plan:** an invalidation test; an audit test; a removal test; an in-flight test.
- **Sources:** our design.
- **Baseline:** `[ ]` no change flow exists.
- **Arabic and RTL:** The confirms are translated.
