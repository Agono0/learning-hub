# Quote context and tags

**Status:** reachable - `apps/web/app/quotes/page.tsx` exists and the import graph reaches it; `packages/core/tests/quotes-context-cap.test.ts` imports it; not driven in a browser.

Folder 34 owns the quote library. Folder 19 (PLN-244 rewards, PLN-245 motivation dip) does not cover it.

Covers the history line attached to each quote and the tag vocabulary that drives filtering and milestone choice.

### QTS-201 Context line and attribution honesty

- **Parent / sub-features:** QTS-101 child; related QTS-102
- **What it does:** Each quote can carry one short context line saying who said it, where it appears and how solid the attribution is. The library page shows it under the author and the daily hero shows it under the quote. The page subtitle promises "the history of who said it and why it survived", so the context is a product promise, not decoration.
- **Rules and edge cases:**
  1. Context is optional for user quotes, so the UI must render nothing, not an empty line, when it is null. Both the hero and the card already test for a truthy context.
  2. Seeded quotes that are only commonly attributed must say so in the context, per the seed file policy. The product must never present a loose attribution as documented, so a future edit path must not strip that wording.
  3. The create schema accepts `context` as any string with no length cap, so a very long paste would break the card layout. A cap is a gap, not built.
  4. `updateQuote` can change context, but the PATCH route only forwards `favorite`, so users cannot edit context today.
  5. The CLI prints context in parentheses after the author. The MCP tool returns it inside the quote object. Both must keep it, because losing it hides the attribution caveat.
- **Data:** Column `quotes.context` text null. No new migration. Proposal: cap at 280 characters (proposal, not measured from any source).
- **API and events:** Context is part of `POST /api/quotes` body and every GET response. No dedicated route.
- **UI:** Hero line in `text-xs` under the author on `/quotes`; same on each card. Empty state: line omitted.
- **Repo placement:** `packages/db/src/schema.ts`, `apps/web/app/quotes/page.tsx`, `apps/cli/src/commands/system.ts`, `apps/mcp/src/tools/system.ts`.
- **Dependencies:** QTS-101, QTS-102, QTS-302.
- **Acceptance:**
  - [ ] A quote with no context renders no empty context line in the hero or the card.
  - [ ] The CLI output includes the context in parentheses when present.
  - [ ] A context over the proposed cap is rejected by the create schema.
- **Test plan:** Component test for hero and card with and without context; handler test for the length cap once built.
- **Sources:** `packages/db/src/schema.ts` table `quotes` (read); `apps/web/app/quotes/page.tsx` (read); `packages/db/src/seed.ts` (read, policy comment); `apps/cli/src/commands/system.ts` (read).
- **Baseline:** [x] implemented: context cap (`QUOTE_CONTEXT_MAX`, `packages/core/tests/quotes-context-cap.test.ts`) and the create/edit schema in `apps/web/src/server/handlers/quotes/route.ts`.
- **Arabic and RTL:** Context may be an Arabic sentence, which would render left to right in a `text-xs` paragraph with no `dir` attribute today. Quotes are stored and shown as written. Text direction is not set on the quote card, so an Arabic quote would inherit the page direction and render mixed with the Latin author line. No direction-specific behavior is built today.

### QTS-202 Tag vocabulary and tag filtering

- **Parent / sub-features:** QTS-101 child; consumers QTS-103, QTS-503
- **What it does:** Quotes carry up to six tags. The library page offers six fixed chips plus "All": discipline, learning, persistence, focus, mastery, curiosity. Tags also steer milestone quotes (QTS-503) through the `MILESTONE_TAGS` map, so the vocabulary is shared between the library filter and the celebration moments.
- **Rules and edge cases:**
  1. The page chip list `TAGS` is a hard-coded array in the page, not derived from the data, so a user tag such as "stoicism" is stored and shown on the card but has no chip to filter by.
  2. The create schema allows at most six tags per quote but does not trim, lowercase or de-duplicate them. "Focus" and "focus" would be two tags and only the lowercase one matches the chip.
  3. The form accepts tags as one comma-separated string. Empty segments are dropped by the page, but the server does not drop them, so an API caller could store an empty-string tag.
  4. `MILESTONE_TAGS` uses persistence, discipline, mastery and learning. The unit test samples use tags such as "habits" and "wisdom" that are not in the library vocabulary, which is fine for tests but shows the vocabulary is not enforced.
  5. The seed file comment says tags are a subset of the six words. A curated tag outside the six would be invisible in the filter.
- **Data:** Column `quotes.tags` JSON `string[]`. Proposal: normalise to lowercase, trimmed, unique on write; no migration needed for the rule, a one-off backfill would be migration 040 or later (proposal).
- **API and events:** `tag` query parameter on `GET /api/quotes`; `tags` array on POST. No events.
- **UI:** `ChipPicker` with label "Filter quotes by tag", value "all" by default. Tag chips on each card are plain spans.
- **Repo placement:** `apps/web/app/quotes/page.tsx` constant `TAGS`; `packages/db/src/repos/quotes.ts`; `packages/core/src/quotes.ts` `MILESTONE_TAGS`.
- **Dependencies:** QTS-103, QTS-302, QTS-503.
- **Acceptance:**
  - [ ] Selecting the "focus" chip shows only quotes tagged "focus".
  - [ ] A quote saved with tags "Focus" and "focus " stores one normalised tag (after the normalise rule is built).
  - [ ] The chip list is built from the six-word vocabulary and a test fails if the seed uses a tag outside it.
- **Test plan:** Component test for chip filtering; unit test normalising tag input; seed tuple check.
- **Sources:** `apps/web/app/quotes/page.tsx` (read); `packages/core/src/quotes.ts` (read); `apps/web/src/server/handlers/quotes/route.ts` (read); `packages/db/src/seed.ts` (read).
- **Baseline:** [x] implemented: `normaliseQuoteTags` and the data-driven vocabulary (`packages/core/tests/quotes-tag-vocabulary.test.ts`).
- **Arabic and RTL:** Tag chips are English labels; lowercase matching uses plain string equality, with no Arabic normalisation. Quotes are stored and shown as written. Text direction is not set on the quote card, so an Arabic quote would inherit the page direction and render mixed with the Latin author line. No direction-specific behavior is built today.
