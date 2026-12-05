# Db test contracts: mnemonic, notes and journal, notification center, physio canvas, power tools

Grounded in `packages/db/tests/{mnemonic-repo,notes-journal-repo,notification-center-repo,physio-canvas-repo,power-tools-repo}.test.ts` (read this session).

### DISC-515 Mnemonic repository contract

- **What it does:** tests/mnemonic-repo.test.ts (157 lines) pins the memory-palace repository: palaces, loci, and mnemonic entries.
- **Repo placement:** `packages/db/tests/mnemonic-repo.test.ts` over `src/repos/mnemonic.ts`.
- **Rules:**
  - Palaces: `createPalace`, `getPalaceWithItems`, `deletePalace`; a palace read returns its loci and entries together.
  - Loci: `addPalaceLocus` appends ordered stations to a palace; order is preserved on read.
  - Mnemonic entries attach content to loci; `getMnemonicEntry` and `deleteMnemonicEntry` round-trip them.
  - `listMnemonicTables` enumerates the mnemonic tables for tooling and doctor surfaces.
  - Deleting a palace removes its loci and entries; no orphans survive.
- **Acceptance:**
  - [ ] A palace with loci and entries reads back whole.
  - [ ] Deleting a palace leaves no loci or entries.
  - [ ] Locus order survives the round trip.
- **Baseline:** [x] Implemented: `packages/db/tests/mnemonic-repo.test.ts` shipped.
- **Dependencies:** DISC-460, DISC-454.
- **Notes:** Palace structure is hierarchical; the repo owns the hierarchy invariants so the studio UI never sees orphans.

### DISC-516 Notes and journal repository contract

- **What it does:** tests/notes-journal-repo.test.ts (200 lines) pins notes and journal entries: CRUD, detail reads, and note-bullet to card linking.
- **Repo placement:** `packages/db/tests/notes-journal-repo.test.ts` over `src/repos/notes-journal.ts`.
- **Rules:**
  - Notes: `createNote`, `getNoteDetail`, `deleteNote`; detail reads return the note with its bullets.
  - Journal: `listJournalEntries`, `getJournalEntry`; `journalEntries` is the underlying table.
  - `linkNoteBulletCard` mints the link from a note bullet to a card; this link-back path is one of the four the retrieval-coverage panel recognizes (DISC-527).
  - Deletes are tombstoned for sync (DISC-461 doctrine).
- **Acceptance:**
  - [ ] A note with bullets reads back whole.
  - [ ] A bullet-card link is visible from both sides.
  - [ ] A deleted note leaves a tombstone.
- **Baseline:** [x] Implemented: `packages/db/tests/notes-journal-repo.test.ts` shipped.
- **Dependencies:** DISC-460, DISC-461, DISC-527.
- **Notes:** The bullet-card link is what makes notes a card source rather than a dead end.

### DISC-517 Notification center repository contract

- **What it does:** tests/notification-center-repo.test.ts (211 lines) pins the notification center: policy persistence, the append-only ledger, and the timezone-aware daily counter.
- **Repo placement:** `packages/db/tests/notification-center-repo.test.ts` over the notification-center repo and `@learning-hub/core/notification-center`.
- **Rules:**
  - Preferences: `defaultNotificationPrefs` and `parseNotificationPrefs` define and validate the policy; stored junk normalizes to defaults.
  - The notification ledger is append-only: sends are recorded, never rewritten or deleted by the repo.
  - The daily counter is timezone-aware: "how many today" is computed in the user's timezone via the offset threading (PLAT-984 doctrine), not UTC.
  - Policy changes persist and are re-read on the next decision; there is no in-memory shadow copy to drift.
- **Acceptance:**
  - [ ] A corrupt stored policy parses to defaults.
  - [ ] The ledger only grows.
  - [ ] The daily count respects the user's day boundary.
- **Baseline:** [x] Implemented: `packages/db/tests/notification-center-repo.test.ts` shipped.
- **Dependencies:** DISC-460; PLAT-984 (tz threading).
- **Cross-references:** Test-side pair of DISC-814 (canonical repository entry); PLAT-1688 is a duplicate repository entry.
- **Notes:** The append-only ledger is the audit trail behind notification pacing; caps mean nothing without a trustworthy count.

### DISC-518 Physio canvas repository contract

- **What it does:** tests/physio-canvas-repo.test.ts (224 lines) pins canvases and chat sessions: CRUD for both, with their linkage.
- **Repo placement:** `packages/db/tests/physio-canvas-repo.test.ts` over the physio/canvas repo.
- **Rules:**
  - Canvases: `createCanvas`, `getCanvas`, `deleteCanvas`; `canvases` is the table.
  - Chat sessions: `createChatSession`, `getChatSession`, `deleteChatSession`; `chatSessions` is the table.
  - Both entity kinds use device-unique sync-safe ids (DISC-460 doctrine) and tombstoned deletes (DISC-461 doctrine).
  - Reads return the full stored payload; the repo does not partial-serialize.
- **Acceptance:**
  - [ ] Canvas and chat session round trips are exact.
  - [ ] Deletes leave tombstones.
  - [ ] Listing reflects creates and deletes immediately.
- **Baseline:** [x] Implemented: `packages/db/tests/physio-canvas-repo.test.ts` shipped.
- **Dependencies:** DISC-460, DISC-461.
- **Notes:** Canvas and chat state is user work product; the repo treats it with the same sync discipline as cards.

### DISC-519 Power tools repository contract

- **What it does:** tests/power-tools-repo.test.ts (207 lines) pins the power-tools surface: embeddings, card previews, and quick capture.
- **Repo placement:** `packages/db/tests/power-tools-repo.test.ts` over `src/repos/power-tools.ts`.
- **Rules:**
  - Embeddings: `embeddings` and `cardEmbeddings` tables store vectors linked to cards; the repo reads and writes them without touching card content.
  - `cardPreview` returns the cheap preview projection used by list surfaces; it never loads full card bodies.
  - Quick capture: `createQuickCapture`, `deleteQuickCapture`; captures are inbox-style rows the user triages later.
  - Embedding rows cascade correctly with card deletion; no orphan vectors accumulate.
- **Acceptance:**
  - [ ] A quick capture round-trips and deletes cleanly.
  - [ ] Card deletion removes its embedding rows.
  - [ ] Preview reads stay off the heavy columns.
- **Baseline:** [x] Implemented: `packages/db/tests/power-tools-repo.test.ts` shipped.
- **Dependencies:** DISC-460, DISC-461.
- **Cross-references:** Test-side pair of DISC-818 (canonical repository entry); DISC-1173 is a duplicate repository entry.
- **Notes:** Embedding storage is local-only compute product; it syncs as derived data that any device can recompute.
