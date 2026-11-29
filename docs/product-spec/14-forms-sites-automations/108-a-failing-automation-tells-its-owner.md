# 14.108 A failing automation tells its owner

Header: repo read at branch head `8c42286e` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the moment a broken rule stops being a private fact of the run history: a rule that keeps failing tells its owner, once per streak, with the reason. The engine and its run history are `05-automation-engine.md` (AUE-001 and after); notification discipline follows `../11-permissions-security/14-notifications-and-message-surfaces.md`, where safety mail cannot be switched off and everything else can.

Read in the tree before writing:

- `05-automation-engine.md` (run history, retries, continue-on-error) for what a failed run already records

### AFN-001 A rule whose runs fail consecutively sends one email at a stated threshold and never again until it recovers

- **Parent / sub-features:** AUE-001. Children AFN-001.1 (the threshold), AFN-001.2 (the letter).
- **What it does:** After a stated number of consecutive failed runs (`proposal`: 3), the rule's owner gets one email naming the rule, the failing action, the last error in plain words and a link to the run history; no further mail until the rule succeeds once.
- **Rules and edge cases:**
  - 1. The threshold counts consecutive failed runs of the rule, not individual action retries, because the engine's own retry seam (05's family) already absorbed the transient failures and what remains is a broken rule.
  - 2. The mail goes to the rule's owner, because the rule runs as them (05's rule 4) and the fix is theirs; a workspace admin sees the same fact in the history but is not mailed, because one broken rule is one email, not a broadcast.
  - 3. A skip is not a failure (05's rule 8): conditions that fail mail nobody, because a quiet rule that chose not to act is a working rule.
  - 4. One success resets the streak; a later new streak mails again, because a rule that healed and broke again is a new event.
  - 5. A rule disabled by the owner or by quota (05's family) stops the streak silently; disabling is already an informed act.
  - 6. The mail is a safety-adjacent kind but switchable, landing in the per-kind preferences (11's catalog) as its own kind defaulting to on, because a person running a hundred automations may want the history to be the only voice.
  - 7. The letter never quotes response contents or action payloads: it names the rule, the action type and the error class, because failure mail must be safe to read on any screen.
  - 8. A rule that keeps failing past a second stated threshold (`proposal`: 25 consecutive) is paused by the engine with the reason on its row and one final mail, because a rule failing forever is a cost center and a false promise to every future trigger.
  - 9. A test asserts three consecutive failures produce exactly one mail and a success followed by three more produces exactly one more.
- **Data:** the consecutive-failure counter on the rule row (`new` column, migration 096); the last-failure-mail stamp beside it.
- **API and events:** none new; the mail send rides the notification lane; a `automation.rule_paused` event for the audit log (PRM-040).
- **UI:** the rule row shows the streak count and the paused state with the reason.
- **Repo placement:** the counter update in the engine's run writer (`packages/core` automation lane, `new` field write); the mail in the notification lane (`new` template).
- **Dependencies:** AUE-001's family; the notification lane; PRM-040.
- **Acceptance:**
  - [ ] One mail per failure streak, to the owner, safe to read anywhere.
  - [ ] Skips never mail; a healed-and-rebroken rule mails once more; the pause threshold works and audits.
- **Test plan:** the streak-mail test; a skip-versus-fail test; a pause test.
- **Sources:** our design; the streak-then-pause shape follows ordinary automation-tool practice.
- **Baseline:** [ ] verify the rule row's shape before adding the counter.
- **Arabic and RTL:** the mail localizes fully; error classes are translated names, never raw exception strings.

### AFN-002 The paused rule says what happens to triggers it missed

- **Parent / sub-features:** AFN-001.
- **What it does:** A rule paused at the threshold shows, on its row, the count of triggers that arrived while broken and the engine's answer: missed triggers are missed, and re-enabling starts from the next one.
- **Rules and edge cases:**
  - 1. Missed runs are not backfilled, because a backfill would replay hours of stale actions into the present (the same discipline as scheduled forms never firing late in 50's family).
  - 2. The count of missed triggers shows because it sizes the damage honestly; the owner who needs the gap closed has the dry run (AUE-007) and their own judgment, never an automatic replay.
  - 3. Re-enabling is one click from the row, and the click re-arms the streak counter at zero.
- **Data:** the missed-trigger count derived from the trigger log, no new storage.
- **API and events:** none.
- **UI:** the row's missed count and re-enable action.
- **Repo placement:** the count query beside the history queries (`new`).
- **Dependencies:** AFN-001; AUE-007.
- **Acceptance:**
  - [ ] Missed triggers are counted, never replayed; re-enable is one click.
- **Test plan:** a no-backfill test; a re-enable reset test.
- **Sources:** our design.
- **Baseline:** [ ] verify the trigger log retains enough to count missed triggers.
- **Arabic and RTL:** the count renders in locale digits.
