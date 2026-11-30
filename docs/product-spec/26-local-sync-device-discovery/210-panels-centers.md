# Device sync: panels and centers (semantic index, notification center, channel updates banner, update changelog, card miner)

Grounded in `apps/web/src/components/{SemanticIndexPanel,NotificationCenter,ChannelUpdatesBanner,UpdateChangelog,CardMinerSheet}.tsx` (read this session).

### DISC-921 Semantic index panel contract

- **What it does:** SemanticIndexPanel.tsx (146 lines) builds and refreshes the on-device embedding index over every knowledge surface.
- **Repo placement:** `apps/web/src/components/SemanticIndexPanel.tsx`.
- **Rules:**
  - The MiniLM model downloads once (WASM, cached) and all inference is local; vectors are stored in the local SQLite database, per the header.
  - Status comes from the index API (model name, dimensions, and per-kind indexed vs total counts); embedding runs through `getEmbeddingEngine` in `@/lib/embeddings-client`.
  - Control actions go through the apiGet/apiSend transport seam (PLAT-1375).
- **Acceptance:**
  - [ ] Status shows per-kind indexed vs total counts.
  - [ ] A refresh rebuilds without network inference beyond the one-time model download.
- **Baseline:** [x] Implemented: `apps/web/src/components/SemanticIndexPanel.tsx` shipped.
- **Dependencies:** semantic index API route; `@/lib/embeddings-client`; transport seam (PLAT-1375).
- **Notes:** On-device inference is the privacy guarantee.

### DISC-922 Notification center contract

- **What it does:** NotificationCenter.tsx (389 lines) is the user-managed notification delivery policy on one screen.
- **Repo placement:** `apps/web/src/components/NotificationCenter.tsx`.
- **Rules:**
  - The catalog (channel names, descriptions, defaults) comes from `@learning-hub/core/notification-center`, including `DND_PRESETS`, `NOTIFICATION_CATEGORIES`, and `NOTIFICATION_CHANNEL_IDS`; the server persists the policy.
  - Delivery decisions (delivered vs suppressed with reason, such as quiet hours) are recorded in an append-only ledger shown as the history feed; every suppression reason is inspectable, per the header's transparency note.
  - Layout follows the repo's UI signature note (grouped channel sections, one master switch, one primary action per area, 44px targets, honest states), recorded descriptively.
- **Acceptance:**
  - [ ] Policy edits persist through the server route.
  - [ ] The history feed shows suppressions with their reasons.
- **Baseline:** [x] Implemented: `apps/web/src/components/NotificationCenter.tsx` shipped.
- **Dependencies:** `@learning-hub/core/notification-center`; notification API routes; transport seam (PLAT-1375).
- **Notes:** The ledger is append-only by design.

### DISC-923 Channel updates banner contract

- **What it does:** ChannelUpdatesBanner.tsx (224 lines) surfaces pending shared-channel updates on the shared page.
- **Repo placement:** `apps/web/src/components/ChannelUpdatesBanner.tsx`.
- **Rules:**
  - For every subscription that recorded a host, the banner offers a manual check and checks once on mount; when the publisher is ahead, the learner sees exactly which versions wait, with their changelogs.
  - Applying uses the same learner-state-preserving merge the CLI, MCP, and server hosts use; applying never touches notes, scheduling state, or local edits, and conflicts are reported, not hidden.
  - Subscriptions persist through `@/lib/channel-subscriptions-storage`; update actions go through the apiSend transport seam (PLAT-1375).
- **Acceptance:**
  - [ ] A publisher-ahead subscription shows the waiting versions with changelogs.
  - [ ] Applying an update preserves learner state and reports conflicts.
- **Baseline:** [x] Implemented: `apps/web/src/components/ChannelUpdatesBanner.tsx` shipped.
- **Dependencies:** channel update API; channel subscription storage; transport seam (PLAT-1375).
- **Notes:** Pairs with the share channels panel (DISC-930).

### DISC-924 Update changelog contract

- **What it does:** UpdateChangelog.tsx (77 lines) is the channel's release-notes panel under Settings, Updates.
- **Repo placement:** `apps/web/src/components/UpdateChangelog.tsx`.
- **Rules:**
  - Fetches through the hub transport (`fetchChannelNotes` to `/api/update/notes`) so it works on every host (web, Windows WebView2, Android webview worker) without raw fetch.
  - Honest states: a skeleton shaped like the content while loading (never a null mid-load), a no-changelog sentence when none are published, and the same calm sentence plus a retry hint on failure, since this is information, not a failed user action.
  - Notes are CI-authored but untrusted content: rendered through the kit's Markdown, never raw HTML.
  - The header references the repo's O1-26 ticket label, recorded descriptively.
- **Acceptance:**
  - [ ] Loading shows the shaped skeleton, not a blank.
  - [ ] Changelog content renders only through Markdown.
- **Baseline:** [x] Implemented: `apps/web/src/components/UpdateChangelog.tsx` shipped.
- **Dependencies:** `@/lib/updates`; `@learning-hub/core/update`; Markdown and Skeleton from the ui kit.
- **Notes:** The untrusted-content rule is stated in the header.

### DISC-925 Card miner sheet contract

- **What it does:** CardMinerSheet.tsx (167 lines) turns free text (note content, a highlight, pasted material) into cloze card drafts previewed and saved to a chosen deck.
- **Repo placement:** `apps/web/src/components/CardMinerSheet.tsx`.
- **Rules:**
  - AI when configured, the manual sentence-mining heuristic otherwise; the fallback is automatic and labeled honestly, per the header.
  - Drafts carry sentence, answer, and composed text; decks list through the apiGet seam and saves through apiSend (PLAT-1375), with `queryKeys` invalidation.
  - Renders inside the kit's Sheet.
  - The header references the repo's M5 milestone label, recorded descriptively.
- **Acceptance:**
  - [ ] With no AI configured, drafts come from the heuristic and say so.
  - [ ] Saving writes drafts into the chosen deck.
- **Baseline:** [x] Implemented: `apps/web/src/components/CardMinerSheet.tsx` shipped.
- **Dependencies:** miner API routes; `@/lib/query-keys`; Sheet from the ui kit; transport seam (PLAT-1375).
- **Notes:** Card persistence flows through the cards repo (DISC-797).
