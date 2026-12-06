# 02.28 Bookmark cards and link unfurling (full template entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/notion-inventory-02-blocks.md` (bookmark concepts, ideas), `../research/capacities-inventory-06-import-export.md` (link handling concepts, ideas).

These entries expand BLK-051 (bookmark card, short entry). Link editing lives in BLK-201, paste behavior in BLK-217, load-state philosophy in BLK-259 (all pinned); this file owns the card and the metadata pipeline behind it.

### BLK-388 Bookmark card creation paths

- **Parent / sub-features:** BLK-051. Children: BLK-217 (paste), BLK-389.
- **What it does:** every way a bookmark card comes to exist.
- **Rules and edge cases:**
  1. Paths: pasting a bare URL on an empty paragraph offers the four choices (BLK-217, pinned; bookmark is one), the slash menu's Bookmark type (BLK-032 family), and turning an existing link into a card via its menu (BLK-201 family) (proposal).
  2. Creation stores the URL immediately and starts the unfurl (BLK-389); the card renders its loading state per BLK-259's family (proposal).
  3. The four-choice popover remembers no default (proposal; every paste asks, pinned against silent mode-locking).
  4. Internal URLs (pages in this workspace) never create bookmark cards: they become page mentions (BLK-024, pinned) or BLK-071 link-to-page blocks (proposal; the picker intercepts before unfurl).
  5. Disallowed schemes (BLK-053's allowlist family) refuse with a hint (proposal; javascript: and friends never reach the unfurl pipeline).
- **Data:** the URL on the block props.
- **API and events:** unfurl job enqueue (proposal).
- **UI:** the popover, loading card.
- **Repo placement:** web (new), core job hook (new), tests (new).
- **Dependencies:** BLK-024, BLK-032, BLK-051, BLK-053, BLK-071, BLK-201, BLK-217, BLK-259, BLK-389.
- **Acceptance:**
  - [ ] Each path tested.
  - [ ] Internal-URL interception test.
  - [ ] Scheme refusal test.
- **Test plan:** UI tests.
- **Sources:** proposal.
- **Baseline:** [~] partial. A bare or Markdown link line converts to a bookmark and back (`linkLineToBookmark`, `bookmarkToLinkLine`, `bookmark.ts`). Not wired to paste, the slash menu or the mention menu. No acceptance box ticked.
- **Arabic and RTL:** the card mirrors; Arabic page titles in unfurled data render RTL.

### BLK-389 The unfurl pipeline

- **Parent / sub-features:** BLK-388. Children: BLK-390, BLK-391, BLK-392.
- **What it does:** fetching title, description, image and favicon for a URL.
- **Rules and edge cases:**
  1. Fetching is server-side only (BLK-392, pinned); the client never fetches third-party pages.
  2. Extraction order: Open Graph tags, Twitter Cards, then HTML title and meta description, then a plain-domain fallback (proposal; pinned ladder).
  3. Timeouts: 5 seconds connect, 10 seconds total (proposal; a slow site never hangs a card).
  4. Images fetch through the same pipeline and store as managed assets (BLK-056 family, proposal; hotlinking third-party images is a privacy and rot problem).
  5. The unfurled payload stores: title, description (truncated at 200 characters), image asset id, favicon asset id, fetched-at, final URL after redirects (proposal; redirect target stored, capped at 5 hops).
- **Data:** the unfurl record keyed by canonical URL.
- **API and events:** unfurl job and result events (proposal).
- **UI:** none itself.
- **Repo placement:** backend worker (new), core record (new), tests (new).
- **Dependencies:** BLK-056, BLK-388, BLK-390, BLK-391, BLK-392.
- **Acceptance:**
  - [ ] Extraction ladder fixtures.
  - [ ] Timeout test.
  - [ ] Redirect cap test.
- **Test plan:** unit with recorded responses.
- **Sources:** unfurl concepts per `capacities-inventory-06-import-export.md` (ideas); rules proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** Arabic og:titles pass through as UTF-8 fixtures.

### BLK-390 Unfurl caching and refresh

- **Parent / sub-features:** BLK-389. Children: BLK-394 (manual refresh).
- **What it does:** one URL unfurls once, then serves from cache.
- **Rules and edge cases:**
  1. Cache keyed by canonical URL (after redirects, BLK-389 rule 5); shared across all users and documents (proposal; one fetch per URL per window).
  2. Freshness: 7 days default; a stale entry serves immediately and re-fetches in the background (stale-while-revalidate, proposal).
  3. Failure entries cache for 1 hour (proposal; a down site is not retried per render, BLK-397's abuse posture).
  4. Manual re-fetch per card exists (BLK-394) and bypasses the fresh window, respecting the BLK-397 rate limits (proposal).
  5. Cache eviction keeps referenced images alive per BLK-372's counting (pinned).
- **Data:** cache metadata on the unfurl record.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** backend worker (new), tests (new).
- **Dependencies:** BLK-372, BLK-389, BLK-394, BLK-397.
- **Acceptance:**
  - [ ] Stale-while-revalidate test.
  - [ ] Failure-cache window test.
- **Test plan:** unit.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** none.

### BLK-391 Unfurl failure and fallback states

- **Parent / sub-features:** BLK-389. Children: BLK-259 (load-state family).
- **What it does:** the card when the site says nothing or nothing answers.
- **Rules and edge cases:**
  1. Fallback ladder: partial metadata renders what exists (title only is fine); no metadata renders the domain-plus-favicon card; fetch failure renders the domain card with a quiet "preview unavailable" marker (proposal; three distinct states).
  2. A failed card keeps the URL functional: clicking opens the link (proposal; the card is a link first, a preview second).
  3. Retry: automatic on the BLK-390 failure window, manual via BLK-394 (proposal; no automatic aggressive retry).
  4. Sites blocking bots (403 or robot interstitials) mark as blocked and stop retrying for 24 hours (proposal; pinned honesty, the block is data).
  5. The fallback states meet BLK-259's load-state rules (pinned; no layout shift when metadata arrives, the card reserves its height).
- **Data:** the failure state on the unfurl record.
- **API and events:** none.
- **UI:** the three card states.
- **Repo placement:** web (new), backend markers (new), tests (new).
- **Dependencies:** BLK-259, BLK-389, BLK-390, BLK-394.
- **Acceptance:**
  - [ ] Three-state rendering test.
  - [ ] Blocked-site backoff test.
  - [ ] No-layout-shift test.
- **Test plan:** unit; visual.
- **Sources:** proposal.
- **Baseline:** [~] partial. A card with no fetched title shows the host as a plain link card, never an error (`BookmarkBlock.tsx`). There is no fetch, so no failure states beyond that. No acceptance box ticked.
- **Arabic and RTL:** states mirror; the marker localizes.

### BLK-392 Unfurl privacy rules

- **Parent / sub-features:** BLK-389. Children: BLK-053 (embed allowlist cousin).
- **What it does:** unfurling must not leak who is reading what.
- **Rules and edge cases:**
  1. All fetching is server-side from the job fleet (proposal; the reader's IP, session and timing never reach the third-party site).
  2. The fetcher sends a plain identifyable user agent naming the product (proposal; honest bot, no browser impersonation).
  3. Fetches carry no cookies, no credentials, no referrer (proposal; pinned).
  4. Internal-network targets refuse: the fetcher rejects private IP ranges and localhost after DNS resolution (proposal; SSRF guard, pinned, with a fixture set of bypass attempts including decimal and IPv6 forms).
  5. Authenticated-content URLs (the site demands login) unfurl as the BLK-391 domain card (proposal; the fetcher never holds user credentials for third parties).
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** backend worker (new), security tests (new).
- **Dependencies:** BLK-053, BLK-389, BLK-391.
- **Acceptance:**
  - [ ] SSRF fixture set passes (every bypass form refused).
  - [ ] No-credentials audit test.
- **Test plan:** security test fixtures.
- **Sources:** SSRF guard is standard practice; proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** none.

### BLK-393 Bookmark card rendering variants

- **Parent / sub-features:** BLK-051. Children: BLK-391.
- **What it does:** the card's layouts.
- **Rules and edge cases:**
  1. Variants: full (image, title, description, domain) and compact (favicon, title, domain) (proposal; the block's menu switches, the choice stores in props).
  2. Full variant caps the image at 16:9, title at 2 lines, description at 3 lines (proposal; pinned clamps).
  3. Narrow containers (columns under 320 px, BLK-347's family) force compact (proposal).
  4. Print renders the compact variant always with the URL visible as text (proposal; BLK-114's family: paper has no clicks).
  5. Markdown export maps per BLK-169 (pinned; the card degrades to a link with title).
- **Data:** the variant prop.
- **API and events:** none.
- **UI:** the two variants.
- **Repo placement:** web (new), visual tests (new).
- **Dependencies:** BLK-051, BLK-114, BLK-169, BLK-347, BLK-391.
- **Acceptance:**
  - [ ] Clamp visual tests.
  - [ ] Narrow-container fallback test.
  - [ ] Print variant test.
- **Test plan:** visual tests.
- **Sources:** proposal.
- **Baseline:** [~] partial. One card variant only; no icon, image or compact variant. No acceptance box ticked.
- **Arabic and RTL:** both variants mirror; an Arabic-metadata fixture exists.

### BLK-394 Bookmark card interactions

- **Parent / sub-features:** BLK-393. Children: BLK-390 (refresh).
- **What it does:** what the card does when touched.
- **Rules and edge cases:**
  1. Click opens the URL in a new tab (proposal; with the BLK-201 family's noreferrer posture).
  2. The card menu: open, copy link, refresh preview, turn into inline link, turn into embed when allowlisted (BLK-053), delete (proposal; pinned set).
  3. Refresh preview triggers BLK-390 rule 4 (pinned) and shows a spinner on the card (proposal).
  4. Long URLs in the menu truncate middle (proposal; scheme and domain stay visible).
  5. All actions keyboard-reachable with announced outcomes (BLK-360 rows, proposal).
- **Data:** none.
- **API and events:** none.
- **UI:** the menu, spinner.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** BLK-053, BLK-201, BLK-360, BLK-390, BLK-393.
- **Acceptance:**
  - [ ] Menu completeness test.
  - [ ] Refresh flow test.
  - [ ] Keyboard coverage test.
- **Test plan:** UI tests.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** the menu mirrors.

### BLK-395 Unfurl per-provider quirks

- **Parent / sub-features:** BLK-389. Children: none.
- **What it does:** the registry of site-specific handling.
- **Rules and edge cases:**
  1. The registry lists known providers needing special extraction (common video, code-hosting and social sites) with per-provider selectors (proposal; data-driven, not code branches, per BLK-321's flavor-record philosophy).
  2. A provider entry includes: selector rules, image handling, whether the site rate-limits aggressively (proposal; feeding BLK-397).
  3. Unknown providers use the BLK-389 ladder unchanged (proposal; the registry is additive).
  4. Registry changes ship with fixtures: recorded HTML in, expected payload out (proposal; provider drift fails tests, not users).
  5. No provider gets user-identifying parameters in its fetch URL (BLK-392 rule 3's posture, pinned; tracking parameters strip per a pinned list).
- **Data:** the registry.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** backend worker data (new), fixtures (new).
- **Dependencies:** BLK-321, BLK-389, BLK-392, BLK-397.
- **Acceptance:**
  - [ ] Per-provider fixtures pass.
  - [ ] Tracking-parameter strip test.
- **Test plan:** fixture tests.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** none.

### BLK-396 Bookmark card accessibility

- **Parent / sub-features:** BLK-393. Children: BLK-365.
- **What it does:** the card reads correctly to assistive tech.
- **Rules and edge cases:**
  1. The card is one link with an accessible name: "Bookmark: <title>, <domain>" (BLK-365's pattern, proposal); inner decorative elements hide from the tree.
  2. The unfurled image is decorative (empty alt) because the title carries the meaning (proposal; the BLK-264 alt-text rules own images as content, this card's image is ornament).
  3. Failure states announce ("Bookmark: example.com, preview unavailable", proposal).
  4. The menu actions meet BLK-394 rule 5 (pinned).
  5. Contrast of the card's text and domain line passes BLK-364's matrix (pinned).
- **Data:** none.
- **API and events:** none.
- **UI:** none beyond behavior.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** BLK-259, BLK-264, BLK-364, BLK-365, BLK-393, BLK-394.
- **Acceptance:**
  - [ ] Accessible-name fixtures per state.
  - [ ] Contrast matrix inclusion test.
- **Test plan:** unit; axe pass per BLK-367.
- **Sources:** proposal implementing BLK-107.
- **Baseline:** [~] partial. The card is one link with an accessible name and a screen reader note for the plain state; no audit. No acceptance box ticked.
- **Arabic and RTL:** names localize; Arabic titles read with correct lang attributes.

### BLK-397 Unfurl rate limits and abuse guards

- **Parent / sub-features:** BLK-389. Children: BLK-392.
- **What it does:** the unfurl fleet is a good citizen and resists abuse.
- **Rules and edge cases:**
  1. Per-host concurrency: 2 fetches; per-host rate: 1 per second sustained (proposal; pinned conservative numbers).
  2. Per-user creation of bookmark cards over 100 per minute queues unfurls with a bulk progress note (proposal; the DBS-410 family pattern; paste-import floods stay orderly).
  3. The job queue dedupes by canonical URL (BLK-390 rule 1, pinned) and caps per-host queued jobs at 50 (proposal).
  4. Response size caps: 1 MB of HTML read, 5 MB per image (proposal; a hostile page cannot exhaust the worker).
  5. Abuse signals (a user creating cards for thousands of distinct hosts) flag to the DBS-243 spam-guard family (coordinate).
- **Data:** rate counters.
- **API and events:** none.
- **UI:** the bulk progress note.
- **Repo placement:** backend worker (new), tests (new).
- **Dependencies:** BLK-389, BLK-390, BLK-392, DBS-243, DBS-410.
- **Acceptance:**
  - [ ] Per-host rate test.
  - [ ] Response-cap test.
  - [ ] Dedupe test.
- **Test plan:** unit with simulated hosts.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** none.
