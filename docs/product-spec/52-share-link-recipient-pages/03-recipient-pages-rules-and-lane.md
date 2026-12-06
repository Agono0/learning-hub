# 52.3 Recipient pages: shared rules and translated copy

Header: repo checked at commit 86523e83 of `main`. Template: `../00-entry-template.md`. Grounded in `apps/web/app/shared/detail/page.tsx`, `apps/web/app/shared/join/page.tsx`, `apps/web/src/components/share/JoinFlow.tsx` and the new `packages/core/src/share-channels/recipient-pages.ts`. Entries 52.1 and 52.2 said the stage copy was English literals and kept the rules inline in the pages; this entry records what changed.

### SLK-105 Recipient page rules in core, copy in a named lane

- **Parent / sub-features:** area 52. Touches SLK-101 to SLK-104.
- **What it does:** The title and preview cuts, the 100 and 50 item caps, the per-version added / removed / changed counts, the behind-the-manifest check and the share-link parse now live in one pure module. The detail page, the join page and the join flow render copy from lane `share-recipient-pages-S52` in English and Arabic.
- **Rules and edge cases:**
  1. The rules are unchanged from SLK-102 and SLK-103: title from front, title, name, question cut at 120 (the join preview keeps its own 80), preview of four string fields cut at 60, caps of 100 and 50, first version all added and none removed, token from the fragment only, empty host is null.
  2. Counts take plural blocks in both languages (Arabic has all six forms): current items, version history, items per version, "and N more", item count on the join preview.
  3. "(untitled item)" is a translated key; the core returns null and the page words it.
  4. The join page's `closed` stage (publisher ended the share, copy in lane `l11b-channel-close`) is a fifth outcome that SLK-104 rule 1 does not list; it shows no preview.
- **Data:** none stored. No migration and no API change: both pages call the existing `/api/share-channels` actions.
- **Repo placement:** `packages/core/src/share-channels/recipient-pages.ts`; lane `share-recipient-pages-S52` (`.ts` and `.ar.ts`), registered through `scripts/gen-lane-catalogs.mjs`, named in `COMPONENT_SHARE_LANES` and the app shell lanes.
- **Acceptance:**
  - [x] One edited item reports ~1 with +0 / -0 (`packages/core/tests/share-channels-recipient-pages.test.ts`).
  - [x] The 101st current item is cut and counted; an expanded version cuts at 50 (same file).
  - [x] The token is read from the fragment only; empty `h` is null; a link without `c` has an empty channel id (same file).
  - [x] Arabic counts differ for 1, 2, 3 and 11; the Arabic lane has every English key (`apps/web/tests/share-recipient-pages-i18n.test.ts`).
  - [ ] A hosted channel loads without touching localStorage. Not covered: needs a component render with a mocked `apiSend`.
  - [ ] A denied access check disables Join; "already subscribed" lands on joined. Not covered: needs a component render of `JoinFlow` with a mocked `shareAction`.
- **Not built:** component render tests for the two pages (no DOM harness case exists for these pages here); the Arabic copy is the agent's own wording and needs a native read; the Callout text returned by the server in `check-access` and the transport error texts are still server-side English.
- **Baseline:** [x] implemented in this change.
- **Arabic and RTL:** all recipient-page copy is now translated; manifest titles and item text keep their own script.
