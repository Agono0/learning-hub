# 09.99 Link previews in shared pages

Repo facts checked at commit 37105ab against COL-010 (real-time co-editing). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. The server fetches a link title once and shares the card.

### COL-1020 Link preview card

- **Parent / sub-features:** parent COL-010, children COL-1020.1 to COL-1020.2
- **What it does:** Shows a title and domain card under a pasted link.
- **Rules and edge cases:**
  1. A card shows page title, domain and a small icon.
  2. The title is fetched by the server, never by other members' browsers.
  3. The fetch times out after 5 seconds (proposal).
  4. Only http and https links get cards.
  5. A member can remove a card; the link stays.
  6. A test asserts that other schemes get no card.
- **Data:** preview rows; new migration, number assigned at implementation.
- **API and events:** `POST /api/previews`.
- **UI:** a card block.
- **Repo placement:** `packages/core/src/previews/model.ts` (new)
- **Dependencies:** COL-010
- **Acceptance:**
  - [ ] Card shows.
  - [ ] Schemes limited.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No preview exists.
- **Arabic and RTL:** Titles keep their own direction.

### COL-1021 Preview fetch safety

- **Parent / sub-features:** parent COL-1020, children COL-1021.1 to COL-1021.2
- **What it does:** Keeps the server fetch safe.
- **Rules and edge cases:**
  1. The fetch refuses private, loopback and link local addresses.
  2. It follows at most 3 redirects and checks each target.
  3. It reads at most 512 KB of the page (proposal).
  4. It sends no cookies and no user data.
  5. A failed fetch stores a failure row and does not retry for 1 hour (proposal).
  6. A test asserts that loopback is refused.
- **Data:** none.
- **API and events:** error code `preview_refused`.
- **UI:** a plain link without card.
- **Repo placement:** `packages/core/src/previews/fetch.ts` (new)
- **Dependencies:** COL-1020
- **Acceptance:**
  - [ ] Private blocked.
  - [ ] Redirects capped.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No safe fetch exists.
- **Arabic and RTL:** None.

### COL-1022 Preview privacy

- **Parent / sub-features:** parent COL-1020, children COL-1022.1 to COL-1022.2
- **What it does:** States what a card reveals.
- **Rules and edge cases:**
  1. Cards are created once and shared; viewers never trigger a fetch.
  2. The fetched title is plain text, with markup removed.
  3. Images are not stored in version one.
  4. A page owner can turn cards off for the page.
  5. Off hides cards but keeps stored rows.
  6. A test asserts that viewers trigger no fetch.
- **Data:** page flag; new migration, number assigned at implementation.
- **API and events:** `PATCH /api/pages/:id` field `previews_enabled`.
- **UI:** a page toggle.
- **Repo placement:** `packages/core/src/previews/policy.ts` (new)
- **Dependencies:** COL-1020
- **Acceptance:**
  - [ ] No viewer fetch.
  - [ ] Toggle works.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No preview policy exists.
- **Arabic and RTL:** Toggle label is translated.

### COL-1023 Preview refresh

- **Parent / sub-features:** parent COL-1020, children COL-1023.1 to COL-1023.2
- **What it does:** Updates a stale title.
- **Rules and edge cases:**
  1. A card can be refreshed by an editor.
  2. Refresh is limited to once per 10 minutes per link (proposal).
  3. A changed title replaces the old one as one edit.
  4. An unreachable link keeps the old title with a stale mark.
  5. Cards older than 90 days show a refresh hint.
  6. A test asserts the 10 minute limit.
- **Data:** none.
- **API and events:** `POST /api/previews/:id/refresh`.
- **UI:** a refresh action.
- **Repo placement:** `packages/core/src/previews/refresh.ts` (new)
- **Dependencies:** COL-1020
- **Acceptance:**
  - [ ] Limit holds.
  - [ ] Stale mark shows.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No refresh exists.
- **Arabic and RTL:** None.

### COL-1024 Preview sync and offline

- **Parent / sub-features:** parent COL-1020, children COL-1024.1 to COL-1024.2
- **What it does:** States how cards behave offline.
- **Rules and edge cases:**
  1. A link pasted offline shows as plain link.
  2. On reconnect the device asks for the card once.
  3. A card created on another device arrives through sync.
  4. A duplicate request for one link in a page returns the same card.
  5. Card rows merge by link and page id.
  6. A test asserts the duplicate rule.
- **Data:** none.
- **API and events:** preview ops in the sync batch.
- **UI:** none.
- **Repo placement:** `packages/core/src/previews/sync.ts` (new)
- **Dependencies:** COL-1020, COL-010
- **Acceptance:**
  - [ ] Offline plain.
  - [ ] No duplicates.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No preview sync exists.
- **Arabic and RTL:** None.

### COL-1025 Preview limits and young mode

- **Parent / sub-features:** parent COL-1020, children COL-1025.1 to COL-1025.2
- **What it does:** Bounds cards per page.
- **Rules and edge cases:**
  1. A page holds at most 200 cards (proposal).
  2. A member can create at most 20 cards per minute (proposal).
  3. Young mode shows cards only for domains on a teacher list.
  4. Other links show as plain text.
  5. A blocked domain is never fetched.
  6. A test asserts that unlisted domains are not fetched.
- **Data:** domain list rows; new migration, number assigned at implementation.
- **API and events:** error code `preview_rate_limited`.
- **UI:** an inline error.
- **Repo placement:** `packages/core/src/previews/limits.ts` (new)
- **Dependencies:** COL-1020
- **Acceptance:**
  - [ ] Caps hold.
  - [ ] List enforced.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No preview limit exists.
- **Arabic and RTL:** Domains show in Latin form.
