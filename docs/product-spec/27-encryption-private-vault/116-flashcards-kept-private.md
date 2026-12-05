# 27.116 Flashcards kept private

**Status:** reachable - `apps/web/src/server/handlers/vault/files/[id]/route.ts` exists and the import graph reaches it; `packages/core/tests/anki-io.test.ts` imports it; not driven in a browser.

A learner may keep a deck private. These entries say how a private deck is stored and shared.

### ENC-1124 A private deck is encrypted per deck

- **Parent / sub-features:** children ENC-1125, ENC-1126, ENC-1127, ENC-1131
- **What it does:** A deck marked private is encrypted under its own key and holds cards and review history.
- **Rules and edge cases:**
  - 1. Each deck has one key and each card has its own nonce.
  - 2. The review history is part of the deck's ciphertext.
  - 3. A test asserts that no card text reaches the server in plain form.
  - 4. The scheduler runs on the device with the deck open.
  - 5. A deck title is encrypted too.
  - 6. A server sync holds only ciphertext and a size.
  - 7. The limits say that a deck size can be seen by the server.
- **Data:** an encrypted deck blob.
- **API and events:** deck opened event with no content.
- **UI:** The deck list.
- **Repo placement:** `packages/core/src/vault/cards.ts` (new).
- **Dependencies:** ENC-560, ENC-1125, ENC-1126, ENC-1127, ENC-1131
- **Acceptance:**
  - [ ] Decks have keys.
  - [ ] History is encrypted.
  - [ ] The plain text test exists.
  - [ ] The scheduler is local.
  - [ ] Titles are encrypted.
  - [ ] The server holds ciphertext.
  - [ ] The size limit is stated.
- **Test plan:** a plain test, a sync test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` decks and cards already exist, unencrypted: `decks` (`packages/db/src/schema.ts:112`) and `cards` (196), with `packages/core/src/cards.ts` and `packages/core/src/decks/` behind them. That covers a deck with its cards and review history; the entry adds per-deck key material so the deck's content is unreadable without it. `packages/core/src/vault/cards.ts` is absent.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1125 Review scheduling without the server

- **Parent / sub-features:** parent ENC-1124
- **What it does:** The device computes due cards from encrypted history and sends nothing about performance.
- **Rules and edge cases:**
  - 1. The next due date is computed after unlock.
  - 2. A locked vault shows no due count.
  - 3. A test asserts that no due count appears while locked.
  - 4. A reminder uses a fixed text such as cards due.
  - 5. A reminder time is a setting and carries no deck name.
  - 6. The limits say that a reminder shows that the person studies.
- **Data:** none new.
- **API and events:** review done event with no card.
- **UI:** The due count.
- **Repo placement:** `packages/core/src/vault/cards.ts` (new).
- **Dependencies:** ENC-1124
- **Acceptance:**
  - [ ] Dates are computed after unlock.
  - [ ] Locked shows no count.
  - [ ] The test exists.
  - [ ] Reminders use fixed text.
  - [ ] Times carry no name.
  - [ ] The study limit is stated.
- **Test plan:** a lock test, a reminder test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` review scheduling already runs on the device: `reviewCard` (`packages/core/src/fsrs.ts:208`), `calculateRetrievability` (78) and the FSRS-6 defaults at 61 and 67, plus `packages/core/src/review.ts` and `packages/core/src/fsrs-optimizer.ts`. That covers due-card computation from local history, and nothing about performance is sent today because the scheduler is local; the entry adds encrypted history as its input and states that nothing leaves the device. `packages/core/src/vault/cards.ts` is absent.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1126 Sharing a deck

- **Parent / sub-features:** parent ENC-1124
- **What it does:** A deck can be shared as a copy or as a live deck, and the learner picks.
- **Rules and edge cases:**
  - 1. A copy sends cards and not the history.
  - 2. A live deck wraps the key to the recipient and syncs edits.
  - 3. A test asserts that a copy carries no review history.
  - 4. The recipient's own history is stored in their own key.
  - 5. Ending a live share stops sync and keeps the recipient's copy of the cards.
  - 6. The limits say that a recipient keeps what they saw.
- **Data:** a wrap per recipient.
- **API and events:** deck shared event.
- **UI:** The share dialog.
- **Repo placement:** `packages/core/src/vault/cards.ts` (new).
- **Dependencies:** ENC-1124, PRM-1030
- **Acceptance:**
  - [ ] Copies hold cards only.
  - [ ] Live decks wrap the key.
  - [ ] The test exists.
  - [ ] Histories are separate.
  - [ ] Ending keeps a copy.
  - [ ] The keep limit is stated.
- **Test plan:** a copy test, a history test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` deck sharing exists as a plaintext copy: `packages/core/src/shared-decks.ts` and `packages/core/src/shared-decks/`. That covers copy-sharing a deck; the entry adds a live shared deck under wrapped keys and the choice between the two. No vault deck module exists.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1127 Images and audio on cards

- **Parent / sub-features:** parent ENC-1124
- **What it does:** Media on a card is encrypted with the deck key and stored as separate blobs.
- **Rules and edge cases:**
  - 1. Each media blob has its own nonce.
  - 2. A card with media shows a fixed placeholder while locked.
  - 3. A test asserts that media is not cached in plain form.
  - 4. A card media limit is 10 MB, our number.
  - 5. A removed card removes its media blobs.
  - 6. The limits say that media in memory is plain while shown.
- **Data:** media blobs.
- **API and events:** media added event.
- **UI:** The card editor.
- **Repo placement:** `packages/core/src/vault/cards.ts` (new).
- **Dependencies:** ENC-1124
- **Acceptance:**
  - [ ] Media is encrypted.
  - [ ] Locked cards show a placeholder.
  - [ ] The cache test exists.
  - [ ] The limit is 10 MB.
  - [ ] Removal deletes blobs.
  - [ ] The memory limit is stated.
- **Test plan:** a cache test, a size test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no media on a card. The only attachment store in the tree is the workspace file store served by `apps/web/src/server/handlers/vault/files/[id]/route.ts:15`, which returns the stored bytes as they are. Size caps do exist elsewhere and are the precedent for the 10 MB figure: `DIAGNOSTICS_BUNDLE_MAX_BYTES` at `packages/core/src/platform-recovery/index.ts:100` (25 MB) and `BUNDLE_MAX_BYTES` at `packages/core/src/curriculum/lhcf/bundle.ts:34` (20 MB). No card-media cap exists, so 10 MB is a new number.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1128 Importing a deck

- **Parent / sub-features:** parent ENC-1124
- **What it does:** Importing a plain file creates a private deck and clears the plain file from the app's temporary space.
- **Rules and edge cases:**
  - 1. The import reads the file into memory and writes ciphertext.
  - 2. The temporary copy is removed at once.
  - 3. A test asserts that no plain copy remains after the import.
  - 4. A file over 50 MB, our number, is refused with a reason.
  - 5. Imported media follows the media rule.
  - 6. The limits say that the source file stays where the person kept it.
- **Data:** none.
- **API and events:** deck imported event.
- **UI:** The import screen.
- **Repo placement:** `packages/core/src/vault/cards.ts` (new).
- **Dependencies:** ENC-1124
- **Acceptance:**
  - [ ] Ciphertext is written.
  - [ ] Temporary copies are removed.
  - [ ] The test exists.
  - [ ] The cap is 50 MB.
  - [ ] Media follows the rule.
  - [ ] The source limit is stated.
- **Test plan:** an import test, a size test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` an import pipeline exists for other content: `packages/core/src/import.ts`, with its dry run at `packages/core/src/import/dryrun` (imported at `packages/core/src/import.ts:14`). That covers importing into notes and pages, not decks; the entry adds a deck import and the clearing of the plain temporary file. The import caps that exist are per format, not per deck: `DEFAULT_PACKET_MAX_BYTES` at `packages/core/src/curriculum/authoring/packet.ts:44` (3 MB) and `APKG_META_MAX_BYTES` at `packages/core/src/anki.ts:704` (4 KB), so the 50 MB refusal is a new number.
- **Arabic and RTL:** The import supports Arabic text and tags.

### ENC-1129 A public deck made from a private one

- **Parent / sub-features:** parent ENC-1124
- **What it does:** Publishing a private deck is a copy to a new public deck and never changes the private one.
- **Rules and edge cases:**
  - 1. The publish step shows the cards that will be copied.
  - 2. A card with media shows a warning.
  - 3. A test asserts that the private deck is unchanged after publish.
  - 4. The public deck has its own id and no link to the private key.
  - 5. A public deck can be removed, and removal does not reach copies.
  - 6. The limits say that a public deck is open to anyone with the link.
- **Data:** none.
- **API and events:** deck published event.
- **UI:** The publish preview.
- **Repo placement:** `packages/core/src/vault/cards.ts` (new).
- **Dependencies:** ENC-1124, PRM-1030
- **Acceptance:**
  - [ ] A preview lists cards.
  - [ ] Media warns.
  - [ ] The test exists.
  - [ ] Ids are separate.
  - [ ] Removal is possible.
  - [ ] The link limit is stated.
- **Test plan:** a publish test, a key test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` publishing a deck exists only as the plaintext copy path (`packages/core/src/shared-decks.ts`); nothing copies a private deck to a public one, because no private deck exists.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1130 Statistics

- **Parent / sub-features:** parent ENC-1124
- **What it does:** Study statistics are computed on the device and shown only to the learner unless the learner shares a summary.
- **Rules and edge cases:**
  - 1. A summary holds counts and not card text.
  - 2. A summary shared with a tutor follows the progress rules (PRM-1226).
  - 3. A test asserts that a summary has no card text.
  - 4. The learner can preview the summary.
  - 5. A summary is a copy and cannot be recalled.
  - 6. The limits say that counts can tell a tutor how much the learner studies.
- **Data:** a summary row.
- **API and events:** summary shared event.
- **UI:** The share summary.
- **Repo placement:** `packages/core/src/vault/cards.ts` (new).
- **Dependencies:** ENC-1124, PRM-1226
- **Acceptance:**
  - [ ] Summaries hold counts.
  - [ ] Tutor shares follow progress rules.
  - [ ] The test exists.
  - [ ] Preview exists.
  - [ ] Summaries are copies.
  - [ ] The study limit is stated.
- **Test plan:** a summary test, a preview test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` study statistics already exist: `studyDays` (`packages/db/src/schema.ts:7089`), `studyCoinLedger` (2101) and `studyPlans` (1607). They cover per-day study counts, coins and plans and are computed locally; the entry adds statistics over an encrypted deck and a learner-chosen summary share.
- **Arabic and RTL:** The screen text is Arabic.

### ENC-1131 What this cannot promise

- **Parent / sub-features:** parent ENC-1124
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. A private deck cannot hide its size from the server.
  - 2. A private deck cannot recall a shared copy.
  - 3. A private deck cannot hide that a person studies.
  - 4. A private deck cannot protect media in memory.
  - 5. A private deck cannot stop a screenshot.
  - 6. A private deck cannot hold if the device is open.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/vault/cards.ts` (new).
- **Dependencies:** ENC-1124
- **Acceptance:**
  - [ ] The limits are stated.
  - [ ] The screen shows them.
  - [ ] The wording is plain.
  - [ ] No promise exceeds the design.
  - [ ] The list is reviewed with each change.
  - [ ] The copy is tested.
  - [ ] Arabic is reviewed.
- **Test plan:** a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no limits text for this area.
- **Arabic and RTL:** The limits text is Arabic.
