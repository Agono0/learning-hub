# 24.40 Exam sharing discovery depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-340+). Anchors: share modules (verified `share.ts`, `share-channels/`, `share-channel-sync.ts`), public link rules ARE-191, privacy scope ARE-289.

### ARE-340 Share channel catalog

- **Parent / sub-features:** ARE-191.
- **What it does:** public exam sharing uses named channels (verified share-channels modules): a channel is a joinable, revocable distribution list for exams.
- **Rules and edge cases:**
  1. Each channel lists its exams, member count and join state, from synced data only.
  2. Creating a channel requires naming its audience and region honestly; the name shows to joiners.
  3. Channel owners revoke the channel, which stops distribution and notifies members (ARE-192 pattern).
  4. Joining a channel never shares the joiner's exam results back (ARE-289 scope stated at join).
  5. Channels work over sync (verified share-channel-sync) with offline join queued (OFF-005 rules).
- **Data:** Channel rows via share modules.
- **API and events:** Share routes.
- **UI:** Channel catalog.
- **Repo placement:** Exams area; share area.
- **Dependencies:** ARE-191, ARE-192, ARE-289, OFF-005.
- **Acceptance:**
  - [ ] Join scope statement shown before joining (UI test).
  - [ ] Revocation stops distribution (handler test).
- **Test plan:** UI; handler.
- **Sources:** Repo code (share modules verified).
- **Baseline:** [~] share channels exist; [ ] exam catalog use.
- **Arabic and RTL:** Channel names render bidi-safe.

### ARE-341 Exam listing quality bar

- **Parent / sub-features:** ARE-340.
- **What it does:** an exam lists on a channel only after passing checks: all questions have answers, media resolves, alt text present (ARE-326).
- **Rules and edge cases:**
  1. The listing flow shows the check results with per-item fixes.
  2. Checks re-run on every exam update; a failing update unlists the exam with the owner notified.
  3. The bar is identical for every channel; no channel sets a lower bar.
  4. Manual-graded questions list with their rubric visible to joiners before they start.
  5. The checks run locally before publish; no server gate exists.
- **Data:** Listing state rows.
- **API and events:** Share routes; exam routes.
- **UI:** Listing checklist.
- **Repo placement:** Exams area; share area.
- **Dependencies:** ARE-190, ARE-326, ARE-340.
- **Acceptance:**
  - [ ] Failing exam cannot list (handler test).
  - [ ] Update re-check unlists on failure (handler test).
- **Test plan:** Handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-342 Joiner attempt defaults

- **Parent / sub-features:** ARE-340.
- **What it does:** channel exams carry default attempt rules set by the owner: attempts allowed, timing mode, whether results are visible to the owner.
- **Rules and edge cases:**
  1. Defaults display before the joiner starts their first attempt, with the privacy scope (ARE-289) repeated.
  2. The owner changes defaults prospectively only; in-flight attempts keep their original rules.
  3. Joiners export their own attempts regardless of owner visibility (ARE-291 rules).
  4. Owner-visible results aggregate only where the channel owner enabled it; per-answer visibility stays off unless manual grading applies.
  5. The defaults copy exists in both locales.
- **Data:** Channel exam setting rows.
- **API and events:** Share routes; attempt routes.
- **UI:** Defaults screen.
- **Repo placement:** Exams area; share area.
- **Dependencies:** ARE-289, ARE-291, ARE-340.
- **Acceptance:**
  - [ ] In-flight attempts keep old rules (handler test).
  - [ ] Joiner export always works (handler test).
- **Test plan:** Handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-343 Reporting a shared exam

- **Parent / sub-features:** ARE-340.
- **What it does:** joiners report a channel exam for errors or inappropriate content; reports go to the channel owner and, for safety issues, to a review queue.
- **Rules and edge cases:**
  1. The report flow asks for the question id and a category (error, content, other) with free text.
  2. The reporter gets a state view: sent, seen by owner, resolved with outcome.
  3. Safety-category reports also enter a review queue whose handling is documented in help.
  4. Report counts show to channel members as an aggregate only.
  5. Reports carry no hidden device or identity data; the flow states what is sent.
- **Data:** Report rows.
- **API and events:** Share routes.
- **UI:** Report flow; state view.
- **Repo placement:** Exams area; share area.
- **Dependencies:** ARE-340, HLP-001.
- **Acceptance:**
  - [ ] Report payload contains only declared fields (unit test).
  - [ ] State transitions render (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-344 Channel exam offline availability

- **Parent / sub-features:** ARE-340.
- **What it does:** joined channel exams download for offline attempts as packets (ARE-301) when the owner allows it.
- **Rules and edge cases:**
  1. The owner's offline-allowed flag shows on the listing before joining.
  2. Offline channel attempts merge like classroom attempts (ARE-302) and respect owner visibility defaults (ARE-342).
  3. Unlisted exams (ARE-341) disable new downloads; existing packets finish per expiry rules (ARE-305).
  4. Packet storage follows STG-004 rules.
  5. The offline state of each joined exam lists in the offline exam settings (OFF-004).
- **Data:** Packet rows with channel scope.
- **API and events:** Share routes; local files.
- **UI:** Offline states.
- **Repo placement:** Exams area; settings.
- **Dependencies:** ARE-301, ARE-302, ARE-305, ARE-341, ARE-342, OFF-004, STG-004.
- **Acceptance:**
  - [ ] Unlisted exam blocks new downloads (handler test).
  - [ ] OFF-004 lists channel packets (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-345 Owner analytics for shared exams

- **Parent / sub-features:** ARE-340.
- **What it does:** channel owners see aggregate analytics for their shared exams: attempt counts, score distribution, per-question difficulty (ARE-307 block).
- **Rules and edge cases:**
  1. All analytics are aggregates with minimum cohort sizes (ARE-307 insufficient-data rules).
  2. Per-member drill-down exists only where the join flow disclosed it (ARE-342).
  3. Analytics respect the freshness statement rules (ARE-312).
  4. Exports of channel analytics are always anonymized (ARE-291).
  5. The owner dashboard states the data comes only from joiners who started attempts.
- **Data:** Aggregates from attempt rows.
- **API and events:** Stats routes.
- **UI:** Owner dashboard.
- **Repo placement:** Exams area; share area; stats.
- **Dependencies:** ARE-291, ARE-307, ARE-312, ARE-340, ARE-342.
- **Acceptance:**
  - [ ] Small cohorts show insufficient-data (unit test).
  - [ ] Exports anonymized (snapshot test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings and digits localize.

### ARE-346 Leaving a channel

- **Parent / sub-features:** ARE-340.
- **What it does:** leaving a channel stops new exam distribution, keeps the learner's own attempts and results local, and ends owner visibility per the ARE-292 retention rules.
- **Rules and edge cases:**
  1. The leave flow states what the owner keeps (already-shared aggregate or disclosed data) in plain terms.
  2. Local copies of channel exams convert to personal copies or delete, learner's choice, with counts.
  3. Leaving is immediate and logged in the audit trail (ARE-170).
  4. Rejoining starts fresh; previous membership state never restores silently.
  5. The leave action sits on the channel page, not buried in settings.
- **Data:** Membership rows.
- **API and events:** Share routes.
- **UI:** Leave flow.
- **Repo placement:** Exams area; share area.
- **Dependencies:** ARE-170, ARE-292, ARE-340.
- **Acceptance:**
  - [ ] Post-leave, no new distribution arrives (handler test).
  - [ ] Converted copies keep attempts (handler test).
- **Test plan:** Handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
