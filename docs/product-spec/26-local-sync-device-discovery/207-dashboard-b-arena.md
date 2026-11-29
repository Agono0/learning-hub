# Device sync: dashboard B and arena components (profile tuned banner, arena coach marks, run estimate, arena export, copy run summary)

Grounded in `apps/web/src/components/{dashboard/ProfileTunedBanner,arena/ArenaCoachMarks,arena/RunEstimateLine,arena/ArenaExportButtons,arena/CopyRunSummary}.tsx` (read this session).

### DISC-906 Profile tuned banner contract

- **What it does:** ProfileTunedBanner.tsx (126 lines) is the dashboard's one-click undo for the learner profile.
- **Repo placement:** `apps/web/src/components/dashboard/ProfileTunedBanner.tsx`.
- **Rules:**
  - Reads `localStorage['lh-profile-applied']`, written by the OnboardingWizard finish step and by Settings Switch preset; the writers own the shape and the two must stay in sync, per the header.
  - Shows the named archetype plus one line per knob change, and Undo PUTs the captured pre-apply values back (sessionMinutes and desiredRetention, the two settings-writable knobs), then clears the record and hides itself.
  - Honest empty state: when the key is absent (never applied, already undone, or dismissed) it renders nothing; the localStorage read happens after mount so the first render matches the server.
  - Change lines come from `describeChanges` in `@learning-hub/core/learner-profile`.
- **Acceptance:**
  - [ ] With no stored record, nothing renders, including on first server-matching render.
  - [ ] Undo restores the two writable knobs and clears the record.
- **Baseline:** [x] Implemented: `apps/web/src/components/dashboard/ProfileTunedBanner.tsx` shipped.
- **Dependencies:** `@learning-hub/core/learner-profile`; `/api/settings` via apiSend (PLAT-1375); `@/lib/query-keys`.
- **Notes:** Only the two settings-writable knobs are restorable.

### DISC-907 Arena coach marks contract

- **What it does:** ArenaCoachMarks.tsx (167 lines) is the first-visit orientation for the 3D Review Arena.
- **Repo placement:** `apps/web/src/components/arena/ArenaCoachMarks.tsx`.
- **Rules:**
  - Five short steps explain what the arena is (the real review queue dressed as a duel) and how its combat feedback reads (strikes, crits, shields, bosses, the daily modifier).
  - Dismissal persists in `localStorage['lh-arena-coach-dismissed']`; a How the arena works button on the setup gate reopens the card anytime.
  - Honesty rule from the header: every step describes the arena as a presentation layer over real reviews, never as a separate game with its own economy.
  - Steps are typed with an icon union of duel, guardian, crit, shield, or boss.
- **Acceptance:**
  - [ ] First visit shows the five steps; dismissal persists across sessions.
  - [ ] The setup-gate button reopens the card after dismissal.
- **Baseline:** [x] Implemented: `apps/web/src/components/arena/ArenaCoachMarks.tsx` shipped.
- **Dependencies:** Badge, Button, Panel from the ui kit.
- **Notes:** Pairs with the arena canvas (DISC-892).

### DISC-908 Run estimate line contract

- **What it does:** RunEstimateLine.tsx (31 lines) shows an about-N-minutes estimate under the challenge-count picker.
- **Repo placement:** `apps/web/src/components/arena/RunEstimateLine.tsx`.
- **Rules:**
  - Uses the player's own median pace from past runs when any exists, otherwise a stated default; boss-length runs are flagged.
  - `runEstimateText` builds the sentence from `estimateRunMinutes` with `BOSS_CHALLENGE_THRESHOLD`, both from `@learning-hub/core`, naming the basis (personal pace over N runs vs a typical pace).
  - It is a planning aid: the real queue can be shorter when fewer cards are due.
- **Acceptance:**
  - [ ] With pace history, the line names the sample size; without, it says a typical pace.
  - [ ] Runs at or over the boss threshold mention the boss guardian.
- **Baseline:** [x] Implemented: `apps/web/src/components/arena/RunEstimateLine.tsx` shipped.
- **Dependencies:** `@learning-hub/core` pace estimation.
- **Notes:** Pure text builder, unit-testable without rendering.

### DISC-909 Arena export buttons contract

- **What it does:** ArenaExportButtons.tsx (65 lines) downloads the arena record book as CSV or JSON.
- **Repo placement:** `apps/web/src/components/arena/ArenaExportButtons.tsx`.
- **Rules:**
  - Goes through `apiDownload` so native shells get the save dialog.
  - `arenaExportPath` builds `/api/arena/export?format=csv|json` and `arenaExportFileName` builds `arena-record-YYYY-MM-DD.<format>`.
  - The note under the buttons says what the file is: a personal practice log of self-reported grades, not a verified record.
- **Acceptance:**
  - [ ] Both formats download through `apiDownload`.
  - [ ] The self-reported-log caveat is visible next to the buttons.
- **Baseline:** [x] Implemented: `apps/web/src/components/arena/ArenaExportButtons.tsx` shipped.
- **Dependencies:** `/api/arena/export` route; `apiDownload` transport seam (PLAT-1375).
- **Notes:** The honesty note is part of the component, not optional chrome.

### DISC-910 Copy run summary contract

- **What it does:** CopyRunSummary.tsx (33 lines) copies a plain-text recap of the finished arena run.
- **Repo placement:** `apps/web/src/components/arena/CopyRunSummary.tsx`.
- **Rules:**
  - Local only: the text is built in the browser from the run's own numbers via `formatRunShareText` from `@learning-hub/core` and handed to the clipboard; nothing is uploaded or shared by this button.
  - Button state cycles idle, copied, failed, returning to idle after 2500 ms.
- **Acceptance:**
  - [ ] Copying writes the formatted recap to the clipboard.
  - [ ] A clipboard failure shows the failed state, then resets.
- **Baseline:** [x] Implemented: `apps/web/src/components/arena/CopyRunSummary.tsx` shipped.
- **Dependencies:** `@learning-hub/core` share formatting.
- **Notes:** The no-upload guarantee is stated in the header.
