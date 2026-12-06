# 13.58 Calendar feed settings depth (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: FED-001, FED-002, FED-003, FED-004, FED-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### FED-001 Outgoing feed scope

- **Parent / sub-features:** CAL-001.
- **What it does:** the learner's ICS feed includes per-category toggles: reviews forecast, exam dates, workspace events, focus blocks.
- **Rules and edge cases:**
  1. Each category lists the exact fields exported; titles are generic by default (WID-002 privacy pattern).
  2. The feed URL regenerates on demand, invalidating the old one, with the invalidation stated.
  3. Review forecast entries carry no card content, only counts per day.
  4. Exam date entries include location only when the learner typed one on the exam.
  5. Feed contents respect the digit and date format of the consuming calendar, which is standard ICS, stated in help.
- **Data:** Feed token and category flags.
- **API and events:** ICS module.
- **UI:** Feed scope screen.
- **Repo placement:** Settings; calendar.
- **Dependencies:** CAL-001, WID-002.
- **Acceptance:**
  - [ ] Regenerated URL invalidates the old one (handler test).
  - [ ] Feed contains no card content (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Repo code (ics verified).
- **Baseline:** [~] ics exists; [ ] feed scope UI.
- **Arabic and RTL:** Feed titles localize where ICS allows; format notes in help.

### FED-002 Incoming calendar import mapping

- **Parent / sub-features:** FED-001.
- **What it does:** imported ICS events map to exam dates or busy blocks, with a mapping preview before anything is written.
- **Rules and edge cases:**
  1. The preview lists every parsed event with its target type and a per-event include toggle.
  2. Parse errors list line numbers from the verified ics parse path, in plain language.
  3. Recurring events import as their rule, not exploded instances, with a note when the rule is unsupported.
  4. Busy blocks affect study planning (SET-039 block) but never create cards.
  5. Re-import of the same feed dedupes by event uid.
- **Data:** Imported event rows with source feed id.
- **API and events:** ICS module.
- **UI:** Mapping preview.
- **Repo placement:** Settings; calendar; import.
- **Dependencies:** FED-001, SET-039.
- **Acceptance:**
  - [ ] Re-import creates no duplicates (handler test).
  - [ ] Unsupported rule shows its note (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Repo code (ics verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Preview strings are catalog entries; event titles stay original.

### FED-003 Exam date calendar sync

- **Parent / sub-features:** FED-001.
- **What it does:** exam dates (verified examDates schema) flow to the outgoing feed within a minute of change and never one-way-stale.
- **Rules and edge cases:**
  1. Changing or deleting an exam date updates or removes the feed event with the same uid.
  2. The feed screen shows the last publish time per category (OFF-003 pattern).
  3. Teachers' workspace exam dates appear only when the member toggles workspace events on.
  4. Countdown notifications (ARE-158) and feed events always agree; a drift check runs on publish.
  5. Feed publish failures retry with backoff and surface in sync status.
- **Data:** Feed publish rows.
- **API and events:** ICS module; exam routes.
- **UI:** Feed status rows.
- **Repo placement:** Settings; calendar; exams.
- **Dependencies:** ARE-158, FED-001, OFF-003.
- **Acceptance:**
  - [ ] Deleted exam date removes its event (handler test).
  - [ ] Drift check catches fixture mismatch (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Repo code (ics, schema verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Times render per the consumer calendar; help states this.

### FED-004 Feed refresh expectations

- **Parent / sub-features:** FED-001.
- **What it does:** help and the feed screen state how often calendar apps refresh feeds and that the app cannot push updates to them.
- **Rules and edge cases:**
  1. The statement names typical refresh windows (hours) as approximate, marked `proposal` where platform-specific.
  2. A copy-link action and a how-to per major calendar app live behind the feed screen.
  3. The feed carries a REFRESH-INTERVAL hint where ICS supports it.
  4. No per-app refresh guarantee is made anywhere.
  5. The statement exists in both locales.
- **Data:** None.
- **API and events:** ICS module.
- **UI:** Help text; feed screen.
- **Repo placement:** Settings; calendar; help.
- **Dependencies:** FED-001, HLP-001.
- **Acceptance:**
  - [ ] Feed includes the refresh hint (unit test).
  - [ ] Help pages exist in both locales (manual check).
- **Test plan:** Unit; manual.
- **Sources:** Repo code (ics verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Help copy is part of TWF.

### FED-005 Feed access revocation

- **Parent / sub-features:** FED-001.
- **What it does:** revoking feed access invalidates all feed URLs and lists where the learner previously shared them, per category.
- **Rules and edge cases:**
  1. Revocation is one action with immediate effect, confirmed by the feed returning gone.
  2. The confirmation screen says old links stop working and new links need re-sharing.
  3. Revocation logs in the audit trail (ARE-170 pattern) where the account syncs.
  4. Re-enabling generates new tokens; old ones never revive.
  5. The privacy dashboard (PER-006) shows active feed tokens with created dates.
- **Data:** Token rows with revoked state.
- **API and events:** ICS module; settings routes.
- **UI:** Revoke flow.
- **Repo placement:** Settings; calendar; privacy.
- **Dependencies:** ARE-170, FED-001, PER-006.
- **Acceptance:**
  - [ ] Old URL returns gone after revocation (handler test).
  - [ ] Dashboard lists active tokens (handler test).
- **Test plan:** Handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
