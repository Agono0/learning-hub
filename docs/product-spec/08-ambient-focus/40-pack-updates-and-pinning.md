# 08.40 Ambient focus: pack updates and version pinning

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `packages/core/tests/pack-updates-withdrawal.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts`, `plugin-loader.ts` and `apps/web/src/lib/audio-engine.ts`. Everything below is our design unless a Sources line says otherwise.

### AMB-3800 When a pack updates

- **Parent / sub-features:** child of AMB-950, children AMB-3800.1 (check), AMB-3800.2 (apply), AMB-3800.3 (limits)
- **What it does:** Decides when an installed pack picks up a new version, so a scene does not change under a user mid session.
- **Rules and edge cases:**
  - 1. Updates are checked when the app starts and when the marketplace is opened, never on a timer.
  - 2. An update is applied between sessions only, and never while a session using that pack is running.
  - 3. A session that started before an update finishes on the version it started with.
  - 4. The pack details show the installed version, the available version and the date of the change.
  - 5. Applying an update requires no confirmation for a pack the user already has, unless the update changes the pack's declared data kinds (AMB-3300).
  - 6. If an update fails, the previous version stays installed and the failure is reported once in the pack details.
  - 7. A test asserts an update never swaps files while a session holds the pack open.
- **Data:** installed and available versions.
- **API and events:** none.
- **UI:** version lines in pack details.
- **Repo placement:** pack loader, marketplace client.
- **Dependencies:** AMB-950, AMB-3300.
- **Acceptance:**
  - [ ] Checked on start and on marketplace open only.
  - [ ] Applied between sessions only.
  - [ ] Running session keeps its version.
  - [ ] Failed update keeps the previous version.
- **Test plan:** integration (update during a session), unit (version swap guard).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/audio/pack-updates/session-boundary.ts` holds the two check triggers with no timer, an update refused while a session holds the pack, a running session keeping the version it started with, a failed update keeping the installed version and reporting once, and the two version lines; the pack loader and the details screen are not built.
- **Arabic and RTL:** Version numbers stay ASCII; dates use locale formats.

### AMB-3801 Pinning a pack to a version

- **Parent / sub-features:** child of AMB-3800, children AMB-3801.1 (pin), AMB-3801.2 (effect), AMB-3801.3 (limits)
- **What it does:** Lets a user keep a pack exactly as it is, for when a change to the sound or the scene would spoil a working setup.
- **Rules and edge cases:**
  - 1. Any installed pack can be pinned to its current version with one action in the pack details.
  - 2. A pinned pack is not updated, and the details state that a newer version exists without offering it as a default action.
  - 3. Unpinning applies the newest version at the next session boundary, not immediately.
  - 4. A pinned pack whose version is withdrawn (MKT-3102) shows a warning and stays installed until the user changes it, because the files are already local.
  - 5. Pinning is per pack, per device, and is not synced as a preference.
  - 6. The pinned state is visible in the pack list with a small marker.
  - 7. A test asserts a pinned pack's files are unchanged after an update check runs.
- **Data:** pinned version per pack.
- **API and events:** none.
- **UI:** a pin action and a marker in the list.
- **Repo placement:** pack loader, settings.
- **Dependencies:** AMB-3800.
- **Acceptance:**
  - [ ] Pin with one action.
  - [ ] Newer version shown but not pushed.
  - [ ] Unpin applies at the next session boundary.
  - [ ] Withdrawn pinned version warns and stays.
- **Test plan:** unit (files unchanged after check), integration (unpin path).
- **Sources:** our design.
- **Baseline:** `[ ]` no pinning.
- **Arabic and RTL:** The marker and action labels are translated.

### AMB-3802 What an update may change

- **Parent / sub-features:** child of AMB-3800, children AMB-3802.1 (allowed), AMB-3802.2 (refused), AMB-3802.3 (limits)
- **What it does:** Limits what a new version can change, so an update cannot quietly turn a calm scene into something else.
- **Rules and edge cases:**
  - 1. An update may change audio files, artwork, labels and timing within the declared ranges.
  - 2. An update may not change the pack's kind, its declared data kinds, its licence, or its author.
  - 3. An update may not raise the declared peak volume or add a sudden sound, and a check refuses a version that does (AMB-3303).
  - 4. An update that changes a scene's structure (blocks, movement, timing pattern) is treated as a new item and needs a new submission.
  - 5. A refused update leaves the previous version installed and tells the publisher which rule refused it.
  - 6. Every update carries a one line change note that the user can read in the pack details.
  - 7. A test asserts a version changing the pack kind is refused.
- **Data:** change note, allowed change checks.
- **API and events:** none.
- **UI:** a change note line in pack details.
- **Repo placement:** pack loader, moderation checks.
- **Dependencies:** AMB-3800, AMB-3303.
- **Acceptance:**
  - [ ] Four allowed change kinds.
  - [ ] Kind, data kinds, licence and author fixed.
  - [ ] Volume and sudden sound checks on update.
  - [ ] Structural change needs a new submission.
- **Test plan:** unit (refusal cases), integration (update with a change note).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/audio/pack-updates/change-rules.ts` holds the four allowed change kinds, the fixed kind, data kinds, licence and author, the raised peak volume and sudden sound refusals, a structural change needing a new submission, every refusal returned rather than only the first, the installed version kept after a refusal, and the change note; the publisher-facing message and the moderation wiring are not built.
- **Arabic and RTL:** Change notes are translated where supplied; labels follow the reader.

### AMB-3803 A pack that disappears from the marketplace

- **Parent / sub-features:** child of AMB-3800, children AMB-3803.1 (withdrawn), AMB-3803.2 (local), AMB-3803.3 (limits)
- **What it does:** Keeps an installed pack working when it is withdrawn, and tells the user the truth about its future.
- **Rules and edge cases:**
  - 1. A withdrawn pack stays installed and playable, and its details say it is no longer available in the marketplace.
  - 2. The details state that it will not receive updates and cannot be reinstalled after removal.
  - 3. Removing a withdrawn pack asks once for confirmation naming that it cannot be reinstalled.
  - 4. A pack withdrawn for a safety reason (MKT-3102 rule 5) is disabled at the next app start rather than kept playable, and the details say why in one line.
  - 5. A disabled pack's scenes fall back to the minimal scene (AMB-3703 rule 3).
  - 6. No pack is removed from a device without the user's action, except in the safety case.
  - 7. A test asserts a withdrawn pack that is not a safety case remains playable after a restart.
- **Data:** withdrawal state per pack.
- **API and events:** none.
- **UI:** a status line in pack details and a confirmation on removal.
- **Repo placement:** pack loader, marketplace client.
- **Dependencies:** AMB-3800, AMB-3703.
- **Acceptance:**
  - [ ] Withdrawn packs stay playable.
  - [ ] No updates and no reinstall, stated.
  - [ ] Removal confirmation names the loss.
  - [ ] Safety withdrawals disabled at next start.
- **Test plan:** integration (withdraw then restart), unit (safety disable path).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/audio/pack-updates/withdrawal.ts` holds a withdrawn pack staying playable, updates stopped and reinstall impossible stated, the removal confirmation, a safety withdrawal disabled at the next start with its one line, the minimal scene fallback, and the rule that nothing leaves the device without the user acting; the marketplace client and the strings are not built.
- **Arabic and RTL:** Status lines are translated; the confirmation mirrors.

### AMB-3804 Updates on a metered connection

- **Parent / sub-features:** child of AMB-3800, children AMB-3804.1 (setting), AMB-3804.2 (behaviour), AMB-3804.3 (limits)
- **What it does:** Keeps pack updates off a metered connection unless the user allows them, since a sound pack is not worth someone's data allowance.
- **Rules and edge cases:**
  - 1. Updates are not downloaded on a connection the platform reports as metered.
  - 2. The pack details show a waiting update with one line stating it waits for an unmetered connection.
  - 3. A setting allows updates on metered connections, off by default.
  - 4. Where the platform reports no connection type, the update waits rather than downloading.
  - 5. A waiting update never blocks a session; the installed version keeps working.
  - 6. The setting applies to packs only, and never to the app's own data sync.
  - 7. A test asserts no pack download starts when the connection is reported metered.
- **Data:** connection type, update waiting state.
- **API and events:** none.
- **UI:** a setting and a waiting line.
- **Repo placement:** pack loader, settings.
- **Dependencies:** AMB-3800.
- **Acceptance:**
  - [ ] No download on a metered connection by default.
  - [ ] Waiting line states the reason.
  - [ ] Setting to allow, off by default.
  - [ ] Sessions unaffected while waiting.
- **Test plan:** unit (metered guard), manual script (simulate metered).
- **Sources:** our design.
- **Baseline:** `[ ]` no metered rule.
- **Arabic and RTL:** Labels and the waiting line are translated.

### AMB-3805 What updates do not promise

- **Parent / sub-features:** child of AMB-3800, children AMB-3805.1 (no promise), AMB-3805.2 (wording), AMB-3805.3 (limits)
- **What it does:** States that an installed pack can change or disappear, without dressing that up as a guarantee.
- **Rules and edge cases:**
  - 1. No copy promises that a pack stays available, stays the same or keeps receiving updates.
  - 2. No copy promises a notification before an update, since updates apply at a session boundary.
  - 3. The help text says a pack's author can publish a new version and that pinning keeps the installed one.
  - 4. No copy says updates are automatic, silent or instant.
  - 5. The statement sits in the pack details help, one paragraph.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no user facing string promises pack availability.
- **Data:** help text.
- **API and events:** none.
- **UI:** one paragraph in pack details help.
- **Repo placement:** strings, pack loader.
- **Dependencies:** AMB-3800.
- **Acceptance:**
  - [ ] No availability promise.
  - [ ] No notification promise.
  - [ ] Pinning named as the way to keep a version.
  - [ ] No automatic or silent wording.
- **Test plan:** copy review, unit (string test).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The paragraph is translated with the same limits.
