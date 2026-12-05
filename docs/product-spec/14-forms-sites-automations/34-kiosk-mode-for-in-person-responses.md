# 14.34 Kiosk mode for in-person responses

Header: repo read at branch head `5f815567` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns one device collecting many responses in a row: a tablet at a desk, a phone passed around. Publishing is `03-form-publishing-and-responses.md` (FRS-001's family); spam control is FRS-005; save-and-resume is `21-save-and-resume-a-response.md`; per-respondent limits are `27-limiting-responses-per-respondent.md`.

Read in the tree before writing:

- A submission is one row under FRS's rules; kiosk mode changes how the device behaves between submissions, never what a submission is.
- Per-respondent limits (27's file) key on browser, account or identity field; kiosk mode exists precisely because the browser key is wrong on a shared device, and the interaction is stated in KSM-003.
- The settings ride `forms.settings` JSON (`new` field), migration number placeholder.

### KSM-001 Kiosk mode is a form setting that restarts the form after each submit

- **Parent / sub-features:** root of 14.34. Children KSM-002 (the device), KSM-003 (limits and privacy on a shared device).
- **What it does:** The owner turns on kiosk mode for a form; on that link, every submission returns to a fresh blank form after a short thank-you, ready for the next person.
- **Rules and edge cases:**
  - 1. Kiosk mode is per form and per link, stated in the publish settings, so the same form can be kiosked at the front desk and ordinary everywhere else.
  - 2. After a submit, the confirmation shows for a stated number of seconds, then the form resets to blank; a "done" action ends the session immediately for the last respondent.
  - 3. The reset clears every field, any draft state (21's file) and any validation messages, so respondent two never sees a trace of respondent one.
  - 4. Kiosk mode never signs anyone in and never touches the device owner's account session: submissions from the kiosk link are anonymous under the form's own anonymity rules (FRS-001's family).
  - 5. The setting page warns that the device itself must be physically managed, in one line, because software cannot stop a walked-off tablet.
  - 6. A test submits twice on a kiosk link and asserts two rows, a blank form between them, and no residue.
  - 7. A test asserts the done action ends the cycle early.
  - 8. A test asserts the account session is untouched by kiosk submits.
- **Data:** `forms.settings.kiosk` (`new` field), migration number placeholder.
- **API and events:** part of the form routes; the kiosk link is a stated variant of the public link. Events `form.kiosk.submitted`.
- **UI:** the kiosk setting and the timed confirmation with the done action.
- **Repo placement:** core `packages/core/src/forms/kiosk.ts` (`new`), public form page (`new`), tests (`new`).
- **Dependencies:** FRS-001, FRS-002.
- **Acceptance:**
  - [ ] Kiosk is per form and per link.
  - [ ] Timed reset to a truly blank form, with a done action.
  - [ ] No cross-respondent residue.
  - [ ] No account involvement.
  - [ ] The physical-device warning is stated.
- **Test plan:** a two-submit test; a residue test; a session test.
- **Sources:** our design.
- **Baseline:** `[ ]` no kiosk mode exists.
- **Arabic and RTL:** The confirmation and done label are translated; the timer uses the locale's digits.

### KSM-002 The kiosk link can be pinned to the device and recovers from interruption

- **Parent / sub-features:** KSM-001. Children KSM-002.1 (the pinned link), KSM-002.2 (interruption).
- **What it does:** The kiosk link is stable and printable as a QR code (QRC-001's family); if the device reloads or loses power mid-form, it comes back to a fresh form, not to a stranger's half-finished answers.
- **Rules and edge cases:**
  - 1. The kiosk link is an ordinary published link with the kiosk flag, so it prints as a QR code and survives being bookmarked, under QRC's own rules.
  - 2. A reload mid-response discards the in-progress answers, stated on the setting page: on a shared device, an abandoned half-form belongs to nobody, and resuming it would hand it to the next person.
  - 3. Offline submission is not promised: a kiosk that loses its connection shows the ordinary connection state, and nothing is queued on a shared device, because a queue is residue with ambition.
  - 4. The link carries no device identity and sets no cookie beyond the form's own needs, so wiping the device wipes everything the kiosk ever knew.
  - 5. Turning kiosk mode off kills the kiosk behavior on existing links at once; the link itself keeps working as an ordinary form link, stated where the switch lives.
  - 6. A test reloads mid-response and asserts the fresh blank form.
  - 7. A test toggles kiosk off and asserts the link reverts to ordinary behavior.
- **Data:** the kiosk setting (KSM-001).
- **API and events:** part of KSM-001's routes. No new events.
- **UI:** the setting page's behavior notes.
- **Repo placement:** core `packages/core/src/forms/kiosk.ts` (`new`), tests (`new`).
- **Dependencies:** KSM-001, QRC-001.
- **Acceptance:**
  - [ ] The link prints as a QR code under QRC's rules.
  - [ ] Reload discards in-progress answers, stated.
  - [ ] No offline queue on a shared device.
  - [ ] No device identity or extra cookies.
  - [ ] The switch kills kiosk behavior at once.
- **Test plan:** a reload test; a toggle test.
- **Sources:** our design.
- **Baseline:** `[ ]` no kiosk link behavior exists.
- **Arabic and RTL:** The notes are translated.

### KSM-003 Per-respondent limits and privacy rules bend for a shared device, and say so

- **Parent / sub-features:** KSM-001. Children KSM-003.1 (the limit interaction), KSM-003.2 (the record).
- **What it does:** On a kiosk link, a browser-keyed one-response limit is ignored and the setting says why; identity-field keys still apply, and every kiosk submission is marked as kiosk-submitted in the owner's inbox.
- **Rules and edge cases:**
  - 1. A one-response-per-browser limit (27's file) is ignored on kiosk links, because the browser is the kiosk, not the respondent; the limit setting says this in one line when kiosk is on.
  - 2. A one-response-per-account or per-identity-field limit still applies, because those keys name a person, not a device, and a named repeat gets the ordinary stated page (27's file).
  - 3. Each kiosk submission row is marked with its kiosk origin, so the owner can tell desk-collected rows from link-collected ones in the inbox and the export.
  - 4. Spam rules (FRS-005) apply unchanged; a kiosk is a softer target, not a softer filter, and nothing about the mode relaxes abuse checks.
  - 5. The respondent data-request line (RDR-001's family) still rides the kiosk form, because shared-device respondents keep every right walk-up respondents have.
  - 6. A test asserts the browser key is ignored and the identity key enforced on a kiosk link.
  - 7. A test asserts the inbox and export carry the kiosk mark.
  - 8. A test asserts spam rules still refuse a flagged kiosk submission.
- **Data:** `submissions.kiosk` (`new` column), migration number placeholder.
- **API and events:** part of KSM-001's routes. No new events.
- **UI:** the limit-setting note and the inbox mark.
- **Repo placement:** core `packages/core/src/forms/kiosk.ts` (`new`), tests (`new`).
- **Dependencies:** KSM-001, FRS-005, RDR-001.
- **Acceptance:**
  - [ ] Browser keys are ignored on kiosk, stated in the limit setting.
  - [ ] Person keys still apply.
  - [ ] Kiosk origin is marked in inbox and export.
  - [ ] Spam rules are unchanged.
  - [ ] The data-request line still rides the form.
- **Test plan:** a key-interaction test; a mark test; a spam test.
- **Sources:** our design.
- **Baseline:** `[ ]` no kiosk semantics exist.
- **Arabic and RTL:** The notes and the mark are translated.
