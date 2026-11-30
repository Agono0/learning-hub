# 08.44 Ambient focus: pairing a scene with a task

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/app/planner`, `packages/core/src/focus-soundscape.ts` and `packages/core/src/focus-lock/battery.ts`. Everything below is our design unless a Sources line says otherwise. Handing a focus session to the planner is AMB-3100; this covers the scene side of that pairing.

### AMB-4200 Choosing a scene for a task type

- **Parent / sub-features:** child of AMB-1000, children AMB-4200.1 (pairing), AMB-4200.2 (manual), AMB-4200.3 (limits)
- **What it does:** Lets a user say which scene they want for reading, writing or review, so starting from a task does not mean choosing again every time.
- **Rules and edge cases:**
  - 1. A user can pair one scene with each of the three task types: reading, writing and review.
  - 2. A pairing is set by the user in focus settings and never inferred from past choices, the time of day or the task's title.
  - 3. Starting a session from a task of a paired type uses the paired scene, and the session screen names the scene so the choice is visible.
  - 4. A user can change the scene for that session without changing the pairing, and the session screen says the pairing is unchanged.
  - 5. A task type with no pairing starts with the last scene the user chose, and the screen says so.
  - 6. Pairings are per device and are not synced as a preference.
  - 7. A test asserts no pairing is created without a user action.
- **Data:** pairings per task type.
- **API and events:** none.
- **UI:** three pairing rows in focus settings.
- **Repo placement:** focus settings, session start.
- **Dependencies:** AMB-1000, AMB-3100.
- **Acceptance:**
  - [ ] Three task types, one scene each.
  - [ ] Never inferred.
  - [ ] Session screen names the scene used.
  - [ ] One session change does not alter the pairing.
- **Test plan:** integration (start from each task type), unit (no inference path).
- **Sources:** our design.
- **Baseline:** `[ ]` no task pairing.
- **Arabic and RTL:** Task type labels translated; scene names keep their language.

### AMB-4201 A paired scene that is no longer installed

- **Parent / sub-features:** child of AMB-4200, children AMB-4201.1 (fallback), AMB-4201.2 (state), AMB-4201.3 (limits)
- **What it does:** Keeps a session start working when the paired scene was removed or withdrawn, without a silent substitution.
- **Rules and edge cases:**
  - 1. A pairing whose scene is missing shows as unpaired in settings, with one line naming what was removed.
  - 2. Starting a session then uses the fallback rule (rule 5 of AMB-4200) and states the substitution in one line before the session begins.
  - 3. A withdrawn scene that is still installed stays paired, since the files are local (AMB-3803).
  - 4. A disabled scene from a safety withdrawal (AMB-3803 rule 4) is treated as missing and unpaired.
  - 5. The user can re-pair with one action from the notice.
  - 6. No pairing is ever silently replaced with a different scene.
  - 7. A test asserts a missing paired scene produces the stated substitution, not a quiet change.
- **Data:** pairing validity state.
- **API and events:** none.
- **UI:** an unpaired line with a re-pair action.
- **Repo placement:** focus settings, session start.
- **Dependencies:** AMB-4200, AMB-3803.
- **Acceptance:**
  - [ ] Missing scene unpaired with a stated reason.
  - [ ] Substitution stated before the session.
  - [ ] Safety disabled scene treated as missing.
  - [ ] One action to re-pair.
- **Test plan:** integration (remove a paired scene), unit (safety disable path).
- **Sources:** our design.
- **Baseline:** `[ ]` no pairing validity handling.
- **Arabic and RTL:** Notices translated; the substitution line mirrors.

### AMB-4202 Pairings and the session record

- **Parent / sub-features:** child of AMB-4200, children AMB-4202.1 (record), AMB-4202.2 (task link), AMB-4202.3 (limits)
- **What it does:** Keeps the record of a paired session honest about which scene ran and which task it came from.
- **Rules and edge cases:**
  - 1. The record holds the scene name and version that actually ran, not the paired one (AMB-4000 rule 5).
  - 2. When a session started from a task, the record holds the task's identifier so history can show the link.
  - 3. The record never holds the task's title, since titles are user text and history is not a copy of the planner.
  - 4. A session where the user changed the scene keeps the scene that ran and no note about the change.
  - 5. A task later deleted from the planner leaves the record with an identifier that no longer resolves, and history shows the session without a task link rather than an error.
  - 6. The record holds no pairing information, since the pairing is a setting not an event.
  - 7. A test asserts a changed scene is recorded as the one that ran.
- **Data:** scene name and version, task identifier.
- **API and events:** none.
- **UI:** a task link in history rows where it resolves.
- **Repo placement:** focus records, planner link.
- **Dependencies:** AMB-4200, AMB-4000.
- **Acceptance:**
  - [ ] Scene recorded as run, with version.
  - [ ] Task identifier, never the title.
  - [ ] Deleted task leaves a record without error.
  - [ ] No pairing data in records.
- **Test plan:** unit (record fields), integration (delete a linked task).
- **Sources:** our design.
- **Baseline:** `[ ]` no task link in records.
- **Arabic and RTL:** Rows mirror; scene names keep their language.

### AMB-4203 Suggestions the app does not make

- **Parent / sub-features:** child of AMB-4200, children AMB-4203.1 (no inference), AMB-4203.2 (no scoring), AMB-4203.3 (limits)
- **What it does:** States that the app does not decide which scene suits a task, a mood or a time of day.
- **Rules and edge cases:**
  - 1. No scene is suggested based on the task's title, the user's history, the time of day or the device's location.
  - 2. No scene is scored, ranked or marked as a good match for anything.
  - 3. The pairing list is shown in the user's own order, and no default pairing is pre-filled.
  - 4. No copy says the app learns which scene you like.
  - 5. No copy describes a scene as suited to concentration, sleep or anxiety, since those are health adjacent claims.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no suggestion field exists in the pairing payload.
- **Data:** statement text.
- **API and events:** none.
- **UI:** one line in focus settings.
- **Repo placement:** strings, focus settings.
- **Dependencies:** AMB-4200.
- **Acceptance:**
  - [ ] No inference from title, history, time or place.
  - [ ] No scoring or ranking.
  - [ ] No pre-filled pairing.
  - [ ] No health adjacent claims.
- **Test plan:** unit (payload check), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The line is translated with the same limits.

### AMB-4204 Pairing and practice features

- **Parent / sub-features:** child of AMB-4200, children AMB-4204.1 (opt in), AMB-4204.2 (never inferred), AMB-4204.3 (limits)
- **What it does:** Keeps any pairing with a prayer, reading or other practice related task strictly opt in, and never derived from language or location.
- **Rules and edge cases:**
  - 1. A pairing for a practice related task type exists only if the user creates it, and no such pairing ships by default.
  - 2. No pairing is created or suggested from the user's language, region, device locale or location.
  - 3. The app never adds a practice related scene, sound or label to the catalog by default.
  - 4. A user can remove such a pairing in one action, and removing it leaves no trace in settings.
  - 5. No copy assumes the user follows any practice, and no scene is named for one unless the user chose it.
  - 6. Any such feature stays off until the user turns it on, and off is the shipped state.
  - 7. A test asserts no default pairing exists for any practice related task type.
- **Data:** user created pairings only.
- **API and events:** none.
- **UI:** the same pairing rows, nothing added by default.
- **Repo placement:** focus settings.
- **Dependencies:** AMB-4200.
- **Acceptance:**
  - [ ] No default practice pairing.
  - [ ] Nothing inferred from locale, language or location.
  - [ ] Removable in one action, no trace.
  - [ ] Off is the shipped state.
- **Test plan:** unit (default config check), copy review.
- **Sources:** our design, plus the repo rule that practice features are opt in only (`../LANES.md` rule 9).
- **Baseline:** `[ ]` no practice pairing exists.
- **Arabic and RTL:** Nothing is added by language or direction; the rule holds in every locale.
