# 08.39 Ambient focus: storage and pack size

**Status:** reachable - `apps/web/src/components/marketplace/MarketplaceDetail.tsx` exists and the import graph reaches it; `packages/core/tests/audio-pack-import.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/audio-engine.ts`, `packages/core/src/focus-soundscape.ts`, `apps/web/src/lib/plugins.ts`, `packages/core/src/platform-storage/quota.ts` and `apps/web/src/platform/storage-health.ts`. Corrected 2026-12-02: the six baselines below named no code; each now names the rule that exists, or says that nothing does. Everything below is our design unless a Sources line says otherwise.

### AMB-3700 What a scene or sound pack costs on disk

- **Parent / sub-features:** child of AMB-950, children AMB-3700.1 (size), AMB-3700.2 (display), AMB-3700.3 (limits)
- **What it does:** Tells a user the size of a pack before they add it and what it will cost them in storage, in plain numbers.
- **Rules and edge cases:**
  - 1. The pack details show the download size and the size after install, since they differ when assets are decompressed.
  - 2. The details also show the total storage the app currently uses, split into packs, records and cache.
  - 3. A sound pack is capped at 8 MB, the cap `PACK_MAX_BYTES` enforces on import (AMB-1904 rule 1), and a scene pack's assets at 8 MB (AMB-3302 rule 6); AMB-3301 rule 5's 25 MB sits above the import cap, so a pack between 8 and 25 MB can never install.
  - 4. Sizes are shown in megabytes with one decimal place, using the locale's digits and separator.
  - 5. A size is always the measured size of the shipped files, never a publisher's estimate.
  - 6. The details state whether a pack replaces an existing pack of the same kind or adds to storage.
  - 7. A test asserts the displayed size equals the sum of the installed files within a small tolerance.
- **Data:** pack sizes, storage breakdown.
- **API and events:** none.
- **UI:** a size line in pack details and a storage breakdown screen.
- **Repo placement:** pack loader, storage view.
- **Dependencies:** AMB-950.
- **Acceptance:**
  - [ ] Download and installed sizes both shown.
  - [ ] Storage split into three parts.
  - [ ] Caps match the authoring rules.
  - [ ] Measured sizes only.
- **Test plan:** unit (size sum test), UI (storage breakdown), visual check of locale formatting.
- **Sources:** our design.
- **Baseline:** `[~]` A marketplace listing carries `sizeBytes`, the serialized size of the document (`packages/core/src/marketplace/types.ts`, set in `listing.ts`), and the marketplace detail shows it through `formatBytes` (`apps/web/src/components/marketplace/MarketplaceDetail.tsx:218`). The 8 MB cap exists as `PACK_MAX_BYTES` (`packages/core/src/audio/packs.ts`), enforced on import in `packages/core/src/audio/pack-import.ts`. Still missing: a download-versus-installed pair, a breakdown into packs, records and cache, and locale digits, since `formatBytes` prints fixed KB, MB and GB with a dot. The 25 MB in AMB-3301 rule 5 is not work owed here: the cap on the same kind of pack, the sound pack, is 8 MB at both points that enforce it (`packages/core/src/audio/packs.ts:133` on the manifest total, `packages/core/src/audio/pack-import.ts:242` on the archive), so a sound pack between 8 and 25 MB passes authoring review and can never install, and the number to correct is that entry's, not the code's.
- **Arabic and RTL:** Sizes use locale digits and separators; the breakdown mirrors.

### AMB-3701 Installing when storage is low

- **Parent / sub-features:** child of AMB-3700, children AMB-3701.1 (check), AMB-3701.2 (refusal), AMB-3701.3 (limits)
- **What it does:** Checks free space before an install and refuses cleanly when there is not enough, rather than failing halfway.
- **Rules and edge cases:**
  - 1. Before an install the app checks free space against the installed size plus a 10 percent margin.
  - 2. If space is short, the install is refused with one line naming how much is needed and how much is free.
  - 3. The refusal offers one action: open the storage screen, where packs and cache can be cleared.
  - 4. A refused install leaves nothing partially written, and the item stays available to install later.
  - 5. The check uses the platform's reported free space, and where the platform reports none, the install proceeds without a check rather than guessing.
  - 6. Cache is the first thing offered for clearing, because it is the safest to lose.
  - 7. A test asserts a refused install writes no files.
- **Data:** free space reading, install size.
- **API and events:** none.
- **UI:** a refusal line with one action.
- **Repo placement:** pack loader, storage view.
- **Dependencies:** AMB-3700.
- **Acceptance:**
  - [ ] Free space check with a 10 percent margin.
  - [ ] Refusal names needed and free amounts.
  - [ ] Nothing partially written.
  - [ ] Cache offered first for clearing.
- **Test plan:** unit (refusal path), manual script (fill storage and install).
- **Sources:** our design.
- **Baseline:** `[ ]` No install checks free space. The rule exists as `preflightWrite` in `packages/core/src/platform-storage/quota.ts`: it reserves a fixed 64 MiB (`DISK_RESERVE_BYTES`) rather than a 10 percent margin, lets the write proceed when free space is unknown (rule 5), and has no caller outside its test. `readStorageHealth` (`apps/web/src/platform/storage-health.ts`) reads `navigator.storage.estimate()` through `assessQuota` for the platform intake panel, not for an install.
- **Arabic and RTL:** The refusal line is translated; amounts use locale digits.

### AMB-3702 Clearing packs and cache

- **Parent / sub-features:** child of AMB-3700, children AMB-3702.1 (clear), AMB-3702.2 (effect), AMB-3702.3 (limits)
- **What it does:** Lets a user reclaim space by clearing cache or removing packs, with a clear statement of what is lost.
- **Rules and edge cases:**
  - 1. Clearing cache is one action with no confirmation, because nothing the user made is in it.
  - 2. Removing a pack states what it is used by: no scene in use, a scene used by a saved preset, or the current session's scene.
  - 3. Removing a pack in use is refused during a session and allowed between sessions, with the fallback scene named.
  - 4. Removing a pack never deletes the user's own session records or notes.
  - 5. A removed pack can be reinstalled from the marketplace or from local storage if it was bundled with the app.
  - 6. The storage screen updates the three sizes immediately after a clear or removal.
  - 7. A test asserts cache clearing never touches pack files or session records.
- **Data:** cache size, pack usage references.
- **API and events:** none.
- **UI:** a storage screen with clear and remove actions.
- **Repo placement:** storage view, pack loader.
- **Dependencies:** AMB-3700, AMB-1200.
- **Acceptance:**
  - [ ] Cache clears without confirmation.
  - [ ] Pack usage stated before removal.
  - [ ] In use pack refused during a session.
  - [ ] Records and notes never touched.
- **Test plan:** integration (clear cache, remove a pack in a preset), unit (cache path test).
- **Sources:** our design.
- **Baseline:** `[~]` Two storage surfaces exist and neither clears anything. `StoragePressureView` (`apps/web/src/components/pages/StoragePressurePanel.tsx`, mounted in `PageWorkspace.tsx`) shows used against quota, a pressure word, a category breakdown (pages, attachments, previews, queue) and the size a cleanup would free, with no button: `cleanupPlan` (`packages/core/src/pages/storage-pressure.ts`) says what may be cleared, never the queue, and nothing executes it. `clearCatalogCache` (`apps/web/src/lib/marketplace-client.ts`) empties the catalog cache and has no caller. Nothing states what a pack is used by, and nothing refuses a removal during a session.
- **Arabic and RTL:** The screen is translated and mirrored; sizes use locale digits.

### AMB-3703 Bundled packs and what ships with the app

- **Parent / sub-features:** child of AMB-3700, children AMB-3703.1 (bundled), AMB-3703.2 (removal), AMB-3703.3 (limits)
- **What it does:** Distinguishes the packs that come with the app from the ones the user added, so removing something bundled is a deliberate choice.
- **Rules and edge cases:**
  - 1. Bundled packs are marked in the pack list and in the storage screen, with their size counted separately.
  - 2. A bundled pack can be removed to reclaim space and reinstalled later without a network connection.
  - 3. Removing every bundled pack never breaks a session: the app falls back to a built in minimal scene with no assets.
  - 4. The storage screen shows bundled size and added size as two lines, so a user can see what they chose to add.
  - 5. A bundled pack is never updated by the marketplace, only by an app update.
  - 6. Reinstalling a bundled pack restores it at the version that shipped with the current app.
  - 7. A test asserts the minimal fallback scene requires no external assets.
- **Data:** bundled pack list, added pack list.
- **API and events:** none.
- **UI:** bundled and added lines in the storage screen.
- **Repo placement:** pack loader, storage view.
- **Dependencies:** AMB-3700.
- **Acceptance:**
  - [ ] Bundled packs marked and counted separately.
  - [ ] Reinstall without a network.
  - [ ] Minimal fallback needs no assets.
  - [ ] Bundled packs updated only by app updates.
- **Test plan:** integration (remove all bundled packs and start a session), unit (fallback asset check).
- **Sources:** our design.
- **Baseline:** `[~]` The builtin-versus-added distinction exists for listings and for scenes, not for packs: `ListingSource = 'builtin' | 'own' | 'imported'` with `builtinListings()` (`packages/core/src/marketplace/listing.ts`), served through `packages/db/src/repos/marketplace.ts`, and `BUILTIN_SCENES` (`packages/core/src/ambient/builtin-scenes.ts`), used by the habit scene link panel. There is no bundled pack, no bundled-versus-added size lines, and no `packages/core/src/packs` directory.
- **Arabic and RTL:** Labels translated; pack names keep their own language.

### AMB-3704 Storage on a full device mid session

- **Parent / sub-features:** child of AMB-3700, children AMB-3704.1 (session), AMB-3704.2 (records), AMB-3704.3 (limits)
- **What it does:** Keeps a running session working when the device fills up, and protects the session record from being lost.
- **Rules and edge cases:**
  - 1. A running session needs no new disk writes beyond small state updates, and those are kept to a fixed small size.
  - 2. If a state write fails for lack of space, the session continues in memory and shows one quiet line that progress may not be saved.
  - 3. At session end the record is written first and the cache is cleared to make room if needed.
  - 4. If the record cannot be written, the app keeps it in memory and retries when space frees, and says so once.
  - 5. A session that cannot be recorded is never presented as recorded.
  - 6. Cache is the first thing deleted to make room, and pack files are never deleted automatically.
  - 7. A test asserts the record write path is attempted before any cache clearing.
- **Data:** write failure state, pending record.
- **API and events:** none.
- **UI:** one quiet line and a retry state.
- **Repo placement:** session state, storage view.
- **Dependencies:** AMB-3700, AMB-900.
- **Acceptance:**
  - [ ] Session continues when a write fails.
  - [ ] Record write before cache clearing.
  - [ ] Never presented as recorded when it is not.
  - [ ] Pack files never auto deleted.
- **Test plan:** failure test (fill storage mid session), unit (write order).
- **Sources:** our design.
- **Baseline:** `[ ]` No full-device handling in a session. The detection helper exists: `isStorageFullError` in `packages/core/src/platform-storage/quota.ts` recognises `QuotaExceededError`, `ENOSPC`, `SQLITE_FULL` and a "database or disk is full" message, and has no caller outside its test.
- **Arabic and RTL:** The line is translated; no numbers are shown that could not be trusted.

### AMB-3705 What storage numbers do not promise

- **Parent / sub-features:** child of AMB-3700, children AMB-3705.1 (estimates), AMB-3705.2 (wording), AMB-3705.3 (limits)
- **What it does:** States that the numbers shown are the app's own measurement of its files, not a reading of the whole device or a promise about free space.
- **Rules and edge cases:**
  - 1. The storage screen says the numbers cover the app's files only.
  - 2. The free space figure comes from the platform and is described as the platform's reading, not a measurement by the app.
  - 3. Copy states the verifiable size of the thing being deleted - "this item is 4.2 MB" - and never a predicted outcome such as "this frees 4.2 MB", because dedupe, shared blobs and quota accounting can make the outcome wrong while the size of the item is a fact about the item.
  - 4. No copy says the app is lightweight, small or optimised.
  - 5. The help text says sizes may differ slightly from the file system's own report, in one sentence.
  - 6. Wording is checked by the prohibited terms test used for the other statements in this folder.
  - 7. A test asserts the screen has no claim about the device's total storage.
- **Data:** help text.
- **API and events:** none.
- **UI:** one line at the top of the storage screen.
- **Repo placement:** storage view, strings.
- **Dependencies:** AMB-3700.
- **Acceptance:**
  - [ ] App files only, stated.
  - [ ] Free space described as the platform's reading.
  - [ ] No amount promised for clearing.
  - [ ] No lightweight claim.
- **Test plan:** copy review, unit (wording test).
- **Sources:** our design.
- **Baseline:** `[~]` The panel named under AMB-3702 shows the platform's own estimate as used against quota and says "The browser does not report its storage" when it is missing; `readStorageHealth` and `assessQuota` (`apps/web/src/platform/storage-health.ts`) do the same for the platform intake panel and report `unknown` rather than a guess. It does not say the numbers cover the app's files only, and it does state a specific freed amount ("This frees {size}"), which rule 3 forbids.
- **Arabic and RTL:** The line is translated with the same limits.

## Owed

- `preflightWrite` and `isStorageFullError` (`packages/core/src/platform-storage/quota.ts`) and `clearCatalogCache` (`apps/web/src/lib/marketplace-client.ts`) have no caller outside their tests. A symbol referenced only by its test is not wired, it is documented, and this line is that documentation.
- An audit's negative is only as strong as its search. Three negatives in the first pass of this file were wrong the same way: they looked for the expected name (a "storage screen", an "8 MB cap", a "bundled flag") and missed the thing under another name (`StoragePressurePanel`, `PACK_MAX_BYTES`, `ListingSource` with `'builtin'`). Every negative left in this file names the file that would contradict it.
