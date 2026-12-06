# 49.05 Visual template builder: updates, change log and merge

**Status:** reachable - `apps/web/app/shared/page.tsx` exists and the import graph reaches it; `packages/core/tests/share-channels-transport-limits.test.ts` imports it; not driven in a browser.

Repo checked at branch head `docs/product-spec-1`. Template: `../00-entry-template.md`. This is the part of the request that matters most: when a creator publishes an update, everyone who installed the template gets it, with a change log, and nobody loses their own work. The merge rules extend the existing channel rules in `docs/share-channels.md` (learner state is never touched, fast-forward for unedited items, learner wins on conflict, publisher removals stay local, applying a version twice changes nothing). Everything below is our design.

### VTB-500 Version numbers and release levels

- **Parent / sub-features:** root of area. Children VTB-500.1 (patch), VTB-500.2 (minor), VTB-500.3 (major), VTB-500.4 (computed check)
- **What it does:** Tells the learner how much an update will change what they see, and lets the system check the creator's claim.
- **Rules and edge cases:**
  - 1. Versions are `major.minor.patch`, integers, no build suffix.
  - 2. Patch: fixes text, values or an asset. No node added or removed, no layout change beyond a value inside an existing style.
  - 3. Minor: adds nodes, pages, tokens, strings or widgets inside existing pages, or changes a layout without removing anything the learner may have used. Existing nodes keep their ids.
  - 4. Major: removes or restructures pages or nodes that hold learner input, renames a variable, changes a widget kind of an existing node, raises `minAppVersion`, or changes needs (VTB-420).
  - 5. The creator picks the level, and the system computes the minimum level from the diff (VTB-501). A claim lower than the computed level is refused with the reasons (for example "removes node `q4` which holds learner input: major").
  - 6. The first release is 1.0.0. A pre-release (`1.1.0-beta.1`) can be published to a separate beta channel and never reaches subscribers of the stable channel (VTB-540 rule 5).
  - 7. Version ordering follows semantic versioning rules. A version lower than the latest published one is refused.
- **Data:** `version` in the manifest; `releaseLevel` computed and stored.
- **API and events:** event `template.version.refused` with the reasons.
- **UI:** the publish dialog shows the computed level and lets the creator raise it.
- **Repo placement:** core `packages/core/src/template-package/diff.ts`, `version.ts` (new). The theme version rules in `../07-design-marketplace/08-theme-packaging-and-updates.md` (MKT-701) are the model.
- **Dependencies:** VTB-501.
- **Acceptance:**
  - [ ] Removing a node that holds learner input requires major.
  - [ ] A lower claim than computed is refused with reasons.
  - [ ] Lower version than latest is refused.
- **Test plan:** unit (diff to level table), property test (random edit sequences never yield a level below the true one).
- **Sources:** our design, modeled on MKT-701 in this spec and on semantic versioning (public specification; not fetched for this entry, `unverified`).
- **Baseline:** [x] core built: `packages/core/src/template-package/version.ts` (`parseVersion`, `compareVersions`, `bumpVersion`, `computeLevel` with per-change reasons, `checkClaim` refusing a claim below the computed level and a version not above the latest) and `diff.ts` feeding it. The first release is 1.0.0. Tests in `packages/core/tests/template-merge.test.ts` and `template-change-log.test.ts`.
- **Arabic and RTL:** Version strings are shown left to right with isolation inside RTL text.

### VTB-501 Release diff

- **Parent / sub-features:** child of VTB-500. Children VTB-501.1 (structural diff), VTB-501.2 (visual diff), VTB-501.3 (data diff)
- **What it does:** Computes exactly what changed between two releases, as data, for the level check, the change log, the merge and the update preview.
- **Rules and edge cases:**
  - 1. The diff compares by node id. It lists added, removed, moved, changed (prop, style, binding, hidden, lock) nodes and changed tokens, strings, assets and needs.
  - 2. A node that was moved keeps its identity. A diff never reports a move as remove plus add.
  - 3. Each change has a `kind` and a `touchesLearnerState` flag computed from the registry (an input widget, a variable, an open node).
  - 4. The diff is deterministic and ordered, so the same pair always gives the same list.
  - 5. A visual diff renders both versions at the three breakpoints, so the creator and the learner can compare. It is rendered by the app from the documents.
  - 6. The diff of two releases that differ only in node order or in ids with equal content reports order changes and nothing else.
  - 7. Diff size is capped: over 2,000 changes the details show a count and the first 2,000, and the update is treated as major.
- **Data:** computed, optionally cached per release pair.
- **API and events:** none.
- **UI:** diff list with filters, visual diff side by side.
- **Repo placement:** core `template-package/diff.ts` (new).
- **Dependencies:** VTB-100, VTB-300.
- **Acceptance:**
  - [ ] A move is a move.
  - [ ] The flag is true for every change on an input widget.
  - [ ] Deterministic output.
- **Test plan:** unit, property test (apply diff to old gives new).
- **Sources:** our design. Webstudio keeps patches (operation lists) for sync and undo (architecture article, verified); we use the same family of idea for release diffs.
- **Baseline:** [x] core built: `packages/core/src/template-package/diff.ts` (by node id, moves reported as moves, `touchesLearnerState` per change, stable order, 2,000-change cap that forces major). The visual diff is not built: the diff is data and rendering both documents at three breakpoints needs the runtime page renderer in a browser.
- **Arabic and RTL:** Visual diff has an RTL option.

### VTB-510 Merge: what an update may and may not change

- **Parent / sub-features:** child of VTB-500. Children VTB-510.1 (ownership marks), VTB-510.2 (merge algorithm), VTB-510.3 (conflicts), VTB-510.4 (learner additions)
- **What it does:** Applies a release to an installed copy without losing the learner's work or breaking the template.
- **Rules and edge cases:**
  - 1. **Ownership marks.** Every node has a `lock` value set by the creator: `locked` (creator owns it, the learner cannot edit it, updates replace it), `open` (the learner may edit it, updates do not replace edited parts), `input` (learner-owned values only, the structure is creator-owned). Defaults: layout nodes are `locked`, input widgets are `input`, text and image blocks are `open` only when the creator marks them.
  - 2. **Locked nodes** are replaced by the new release's version. If the learner somehow changed one (a developer tool, an older bug), the learner's change is kept in a backup (VTB-530) and the new version applies.
  - 3. **Open nodes.** If the learner did not change the node since install, it adopts the update (fast-forward, same as the channel rule). If both changed the same field, the learner's value wins and the conflict is recorded for review (VTB-511). A field only the creator changed updates even on an open node the learner edited elsewhere (merge is per field).
  - 4. **Learner additions.** Nodes the learner added to a page stay where they are, anchored to the nearest surviving parent. If the parent was removed, they move to the page root and are marked "moved by update" (VTB-511).
  - 5. **Input nodes.** Learner values for an input widget survive when the node id survives. If the creator changes the widget's kind or type of value, the old value is kept but hidden, listed in VTB-511, and the update is major.
  - 6. **Removals.** A node the creator removed is removed from the page and its learner data is kept in the learner's data (a removed input widget keeps its answers in a "from removed parts" list). This matches the channel rule that publisher removals do not delete what may hold the learner's work.
  - 7. **Variables.** A renamed variable is a new variable. The old value is kept, and the creator can declare `renamedFrom` so the value carries over.
  - 8. **Idempotent.** Applying the same release twice is a no-op.
  - 9. **Atomic.** An update applies fully or not at all. A failure halfway restores the previous state (VTB-530).
  - 10. **Order.** The device applies pending releases in version order, and may skip to the latest when each has a snapshot or the changes compose. Skipping major versions needs the learner's confirmation (VTB-520).
  - 11. **Dependencies.** A mapped content reference stays mapped. A new need triggers the mapping sheet (VTB-420) at the first open after the update.
  - 12. **Study data.** The update never touches cards, scheduling, notes or history outside the template's own state.
- **Data:** merge result stored with `template_install_updates` (new): `install_id`, `from_version`, `to_version`, `applied_at`, `conflicts_json`, `status`.
- **API and events:** `template.update.applied`, `template.update.failed`.
- **UI:** update preview and result screens (VTB-520, VTB-511).
- **Repo placement:** core `template-package/merge.ts` (new), pure functions like `applyChannelUpdate`. Reuse channel merge for items where it fits (`packages/core/src/share-channels/engine.ts`).
- **Dependencies:** VTB-450, VTB-501.
- **Acceptance:**
  - [ ] A property test: for any learner edits and any release, learner-owned rows are byte-identical after merge.
  - [ ] Idempotence test.
  - [ ] A failure injected after the third write restores the pre-update state.
  - [ ] Removed input widget keeps its answers.
  - [ ] Per-field merge: creator and learner change different fields of one node, both survive.
- **Test plan:** unit and property tests on the pure merge, handler (full apply with injected failures), integration (two devices apply the same update).
- **Sources:** merge rules for channels (`docs/share-channels.md`, read). Webstudio's clone is a one-time copy and the share-links page treats it so (https://docs.webstudio.is/university/foundations/share-links, verified); it has no update stream, so this entry has no Webstudio counterpart and is our design.
- **Baseline:** [x] core built: `packages/core/src/template-package/merge.ts` (`installFromRelease`, `mergeUpdate`; per-field merge, learner wins with the conflict recorded, locked nodes replaced, learner additions anchored or moved, input values kept when the id survives, removed input values kept in `fromRemoved`, idempotent and atomic by returning a new copy). Storage and the apply path are in `packages/db/src/repos/template-builder.ts`.
- **Arabic and RTL:** No direction-specific behavior. Conflict and result screens are localized.

### VTB-511 Update result and conflict review

- **Parent / sub-features:** child of VTB-510
- **What it does:** Shows the learner what an update did and lets them resolve anything that was not obvious.
- **Rules and edge cases:**
  - 1. After an update the learner sees a result sheet: counts of changed pages, added items, and a list of conflicts, moved items and hidden old values.
  - 2. Each conflict shows both versions and offers "keep mine" (default) and "take the new one". Choices apply immediately and can be undone for 30 days (the backup in VTB-530).
  - 3. A learner who ignores the sheet loses nothing: defaults are the safe choices.
  - 4. The result stays in the update history of the installed copy.
- **Data:** `conflicts_json` in `template_install_updates`.
- **API and events:** `template.conflict.resolved`.
- **UI:** states: no conflicts (short summary), many conflicts (paged), resolved.
- **Repo placement:** `template-runtime/UpdateResultSheet.tsx` (new).
- **Dependencies:** VTB-510.
- **Acceptance:**
  - [ ] Default choice is keep mine.
  - [ ] A resolved conflict can be undone.
- **Test plan:** UI, handler.
- **Sources:** our design. The channel merge already records conflicts for review.
- **Baseline:** [~] the data a result sheet needs exists: conflicts come back from `mergeUpdate`, `template_install_updates` stores them with status, level, note and `rolled_back_at`, and the rollback route restores the pre-update snapshot. `template-runtime/UpdateResultSheet.tsx` renders the conflicts with keep-mine as the default and undo wired to the rollback route; where it opens after an apply, and the history tab control, are not built.
- **Arabic and RTL:** Side by side versions mirror.

### VTB-520 Change log and update flow

- **Parent / sub-features:** child of VTB-500. Children VTB-520.1 (change note), VTB-520.2 (what the learner sees), VTB-520.3 (when updates apply), VTB-520.4 (history)
- **What it does:** Requires a plain change log with every release and shows it to learners before an update applies.
- **Rules and edge cases:**
  - 1. A release cannot be published without a change note of 10 to 600 characters in the default language, and each change is tagged: `fix`, `added`, `changed`, `removed`. This follows the MKT-4000 rule in `../07-design-marketplace/41-release-notes.md`.
  - 2. The note describes what changed for the learner. The system adds a generated summary from the diff (counts of pages, widgets, strings) beside it, so the creator's words and the facts sit together and a note that contradicts the diff is flagged: for example a note that says "no layout changes" on a release whose diff has layout changes shows a warning to the creator.
  - 3. The note is never edited after publication. A correction is the next version's note.
  - 4. A learner sees, for a pending update: version, level (patch, minor, major), the change note, the generated summary, whether any change touches their data, and the size to download.
  - 5. Patch and minor updates apply after the learner taps Update, or automatically if the learner turned on "apply small updates automatically" for that template (default off). Major updates always need a tap.
  - 6. An update never applies while the template is open and in use. It waits for the next open or an explicit "update now" that closes and reopens the page.
  - 7. The history of an installed copy shows every applied update with its note, date, result and a link to its backup.
  - 8. Notes can be translated like other strings (VTB-132). A missing translation falls back to the default language.
  - 9. A change log entry is a field of the release manifest, so it is verified by the signature and cannot be changed in transit.
- **Data:** `changeLog` in the manifest: `{note, changes: [{tag, text}], generatedSummary}`. Learner-side: update history rows.
- **API and events:** `template.update.available`, `template.update.dismissed`.
- **UI:** update available banner on the template page and in the Shared page; update sheet; history tab; states: checking, none, available, downloading, applying, applied, failed, postponed.
- **Repo placement:** `apps/web/src/components/template-runtime/UpdateBanner.tsx`, `UpdateSheet.tsx`, `ChangeLogTab.tsx` (new). The existing `ChannelUpdatesBanner` in `apps/web/app/shared/page.tsx` (per `docs/share-channels.md`) is the starting point.
- **Dependencies:** VTB-500, VTB-501, VTB-510.
- **Acceptance:**
  - [x] Cannot publish without a change note.
  - [x] A note that contradicts the diff shows a warning.
  - [ ] Major update never applies without a tap.
  - [ ] Update waits while the template is open.
  - [ ] History lists every applied update.
- **Test plan:** unit (note rules, contradiction check), UI, handler.
- **Sources:** our design. Rule 1 follows MKT-4000 in this spec.
- **Baseline:** [~] rules and storage built: `template-package/change-log.ts` (note bounds, tagged entries, generated summary, contradiction warnings, manifest payload, translation fallback), the release columns and `repos/template-updates.ts`, `/api/templates/releases/[version]`, and 50 keys in both catalogues. `template-runtime/UpdateBanner.tsx` renders the banner state from core (version, level, note, learner-data warning, size, deferred while open); the update sheet, the change log tab and the creator's release list are not built, and the existing `ChannelUpdatesBanner` still shows channel updates only. Gap: the manifest's `needs.appVersion` is not compared with the running app, so a release built for a newer app installs; the follow-up is to read the package version at build time and refuse in the install plan with a reason.
- **Arabic and RTL:** Change log lines carry the language tag of the note.

### VTB-521 Update checking

- **Parent / sub-features:** child of VTB-520
- **What it does:** Decides when a device looks for updates so they arrive without wasting battery or data.
- **Rules and edge cases:**
  - 1. A check happens when the template page opens (at most once per 6 hours per template, proposal), on app start, and on a manual "check now".
  - 2. A check is one conditional request for the manifest (304 when unchanged). It never downloads files before the learner or a rule says to.
  - 3. Metered or offline: no automatic check on a metered connection when the learner turned on "save data". Offline: the last known state is shown with its check time.
  - 4. A background check by the platform scheduler is a later feature (the channel docs list background sync as future work). The first wave does not poll in the background.
  - 5. Backoff on failures follows the existing sync coordinator (`packages/core/src/share-channels/transport.ts`).
  - 6. A host that does not answer for 30 days marks the subscription "stale" and tells the learner once.
- **Data:** last check time and result per install.
- **API and events:** `template.update.checked`.
- **UI:** "last checked" line.
- **Repo placement:** reuse `SyncCoordinator` (verified present per `docs/share-channels.md`).
- **Dependencies:** VTB-410.
- **Acceptance:**
  - [x] At most one check per 6 hours per template automatically.
  - [ ] 304 downloads nothing.
  - [x] Stale host noted once.
- **Test plan:** unit with fake clock, handler.
- **Sources:** `docs/share-channels.md`. Our numbers are proposals.
- **Baseline:** [x] core built: `template-package/update-check.ts` (six-hour interval, manual always honoured, save-data on a metered link, no background polling, exponential backoff, thirty-day staleness told once) with the state stored on `template_installs` and read through `/api/templates/installs/[id]`. 19 tests in `template-update-check.test.ts`. `autoApplySmall` defaults off, so a learner who never opted in cannot get a silent update; a learner who turns it on has chosen minor and patch updates without a tap, and that choice is theirs to make.
- **Arabic and RTL:** No direction-specific behavior.

### VTB-530 Backup and rollback

- **Parent / sub-features:** child of VTB-500. Children VTB-530.1 (snapshot), VTB-530.2 (rollback), VTB-530.3 (retention)
- **What it does:** Takes a snapshot before every update so the learner can go back to the previous version of the template and their own state, and so a failed update restores itself.
- **Rules and edge cases:**
  - 1. Before applying, the device snapshots the installed copy: creator-owned rows and learner-owned rows of that template.
  - 2. Rollback restores that snapshot. Study data outside the template is not changed by an update or by a rollback.
  - 3. Rollback is offered for 30 days after an update, for the last 3 updates (proposal). Older snapshots are deleted.
  - 4. After rollback the template is pinned to the older version until the learner taps update again, and the update banner says it is skipped for now.
  - 5. A failed update restores the snapshot automatically and reports why.
  - 6. Snapshots are part of the encrypted local data and sized like the template: a 10 MB package keeps at most 30 MB of snapshots (proposal).
- **Data:** `template_install_snapshots` (new).
- **API and events:** `template.update.rolled_back`.
- **UI:** "Go back to version x" in the history tab.
- **Repo placement:** db repo (new).
- **Dependencies:** VTB-510.
- **Acceptance:**
  - [x] Rollback restores both creator and learner rows exactly.
  - [x] Failed update restores automatically.
  - [x] Retention deletes old snapshots.
- **Test plan:** handler (apply, rollback, compare rows), integration with failure injection.
- **Sources:** our design.
- **Baseline:** [~] core and storage built: `template-package/snapshot.ts` (`snapshotInstall`, `restoreSnapshot`, `planRollback` with the thirty-day window, `applyWithSnapshot` restoring on failure, `pruneSnapshots` for count and size), `template_install_snapshots`, and `/api/templates/installs/[id]/rollback`. The history tab control that offers it is not built.
- **Arabic and RTL:** No direction-specific behavior.

### VTB-540 Creator controls after publishing

- **Parent / sub-features:** child of VTB-500. Children VTB-540.1 (withdraw), VTB-540.2 (yank), VTB-540.3 (insights), VTB-540.4 (pause)
- **What it does:** Lets a creator correct mistakes after publishing and see how an update went, without reaching into learners' devices.
- **Rules and edge cases:**
  - 1. **Withdraw** a release: it is hidden from new installs and new updates. Devices that already applied it keep it. The next release can supersede it.
  - 2. **Yank** for a safety problem: the manifest marks the release `yanked` with a reason. Devices that have not applied it will not. Devices that did show a notice with the reason and offer rollback. The creator cannot remotely change a learner's data.
  - 3. **Insights** are counts the creator can see from the hosting side: manifest fetches and downloads per version. Per-learner data is never collected. This follows the existing `manifestAnalytics` and sync stats, which are aggregate (`docs/share-channels.md`). Anything that reports back from a learner's device (for example "update applied") is off by default and anonymous if enabled by the learner.
  - 4. **Pause** updates for a channel: the creator marks the channel paused while they work. Devices see "creator paused updates" and nothing else.
  - 5. Beta channel: a separate channel id for pre-releases and for a small group, joined by invite (VTB-500 rule 6).
- **Data:** release `status` and `reason`.
- **API and events:** `template.release.withdrawn`, `template.release.yanked`.
- **UI:** release list in the creator's channel settings.
- **Repo placement:** `template-studio/ReleaseList.tsx` (new).
- **Dependencies:** VTB-400.
- **Acceptance:**
  - [ ] Yank stops new applies and notifies applied devices.
  - [ ] The creator cannot see per-learner data.
  - [ ] Withdraw does not delete installed copies.
- **Test plan:** handler, UI.
- **Sources:** our design.
- **Baseline:** [~] withdraw and yank built: release `status` and `yank_reason` columns, `withdrawRelease`/`yankRelease` (a yank refuses without a reason), `rights_confirmed_at`, and the PATCH on `/api/templates/releases/[version]`. The creator's release list UI, the pause control, the beta channel and the aggregate insights are not built.
- **Arabic and RTL:** Reasons are shown in the creator's language tag.
