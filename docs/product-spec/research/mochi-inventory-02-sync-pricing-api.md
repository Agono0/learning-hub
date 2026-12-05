# Learning Hub research: Mochi chunk 2 — Sync, pricing, API

Area: Mochi Cards (docs-only). Self-contained; numbering starts at 1. Chunk 1 of this Mochi series covered cards, templates, markdown, and scheduling.
Claim tags: [V] source-verified, [D] dated/version-bound, [I] inferred, [U] unknown.

## 1. Provenance and source state

- Primary sources: official Mochi pricing page and API reference. No version pin available; retrieved 2026-11-29. [V][D]
- No source was inaccessible (mochi.cards/docs/llms.txt 404 already reported in chunk 1). [V]
- Measured fetch times (wall clock, `date`, EET = UTC+2, 2026-11-29):
  - Batch M2, 4 pages (templates intro, API reference, pricing, llms.txt [failed]): 01:01:21.433–01:01:22.482 (1.05 s). [V]

## 2. What Mochi documents

### 2.1 Sync and accounts

- No account needed for the app: download and use offline. An account exists only for Pro features (sync, AI services). [V — pricing]
- Sync itself ("keeps your cards and notes the same on every device", 10 GB cloud storage for synced cards/notes/attachments) is Pro-only; sync mechanics (conflict handling, encryption) are not documented on the fetched pages. [V — feature existence and quota; U — mechanics]
- Downgrade behavior: cards and notes stay on-device and fully usable offline; Pro features stop at the end of the billing period. [V — pricing]

### 2.2 Pricing (as documented, retrieved 2026-11-29)

- Free ($0): unlimited offline usage, unlimited cards and decks, import/export; no sync, no publishing, no API keys, local-only storage. [V — pricing]
- Pro ($5/month billed annually; monthly billing switchable in Settings > Subscription): adds sync, deck publishing (share by link or list in the deck library), dynamic fields, AI integration, email support, 10 GB cloud storage, API keys. [V — pricing]
- AI/language services are metered per calendar month, resetting on the 1st with no carryover; hitting a limit stops that one service until reset; already-created cards remain; per-service usage visible in Settings > Subscription: [V — pricing]
  - AI completion: 5,000 tokens free / 500,000 Pro
  - Dictionary lookups: 20 / 1,000
  - Translation: 1,000 / 100,000 characters
  - Transcription: 500 / 20,000 seconds
  - Text to speech: 200 / 200,000 characters
  - Image search: 20 / 1,000 searches

### 2.3 HTTP API

- REST at `https://app.mochi.cards/api/`; accepts JSON or transit+json; keyword parameters sent as strings in JSON. [V — api]
- Auth: HTTP Basic with the API key as username and empty password; keys managed in Account Settings; API keys are a Pro feature. Error 403 example in the docs: "Please upgrade to use this feature." [V — api, pricing]
- Pagination: list responses carry `docs` plus an opaque `bookmark` for the next page; a bookmark does not guarantee more pages. [V — api]
- Rate limiting: 429 on bursts; a concurrency limiter allows one concurrent request per account — callers must serialize. [V — api]
- Resources and endpoints: [V — api]
  - Cards: `GET/POST /cards`, `GET/POST/DELETE /cards/:id`, attachment add/delete endpoints. Create parameters include content (Markdown), deck-id, template-id, archived?, review-reverse?, pos (lexicographic ordering key, e.g. insert between "6" and "7" with "6V"), manual-tags (without `#`), and a `fields` map of field IDs to {id, value} — with fields present, content may be blank and is ignored at render.
  - Decks: `GET/POST /decks`, `GET/POST/DELETE /decks/:id`.
  - Templates: `POST /templates`, `GET /templates/:id`, `GET /templates`; docs suggest retrieving an existing template as a basis for new ones.
  - Due: `GET /due`, `GET /due/:deck-id`, optional ISO 8601 date (defaults to today).
  - Card payloads embed a `reviews` array (date, due, remembered?, optional duration in seconds — added later, older reviews not backfilled).

## 3. Proposed Learning Hub design (proposal, not Mochi documentation)

Per-capability data-model hints. All of section 3 is proposal.

- Account-less core: the app is fully functional offline with no identity; accounts exist solely to entitle network services (sync, AI). Downgrade is non-destructive by design. [I — informed by 2.1]
- Paid tier as a bundle of network capabilities (sync, publish, API, AI quotas) over an unlimited local core. [I — informed by 2.2]
- Per-service monthly meters with independent caps and a visible usage screen, rather than one bundled quota. [I — informed by 2.2]
- API shape: Basic-auth key, bookmark pagination, per-account concurrency of one — a simple contract that externalizes rate control to the client. [I — informed by 2.3]
- Lexicographic position keys for user-orderable lists, allowing inserts without renumbering. [I — informed by 2.3]
- Due-cards endpoint by date, so external tools can build review reminders without replicating the scheduler. [I — informed by 2.3]

## 4. Acceptance checks (proposed tests only)

- [ ] The app creates and reviews cards with no account; only sync/AI features demand one. (Tests 2.1)
- [ ] After Pro lapses, local data is intact and editable offline. (Tests 2.1)
- [ ] Hitting one AI service's monthly cap blocks only that service. (Tests 2.2)
- [ ] Two concurrent API requests: the second receives 429 or waits per the one-concurrency rule. (Tests 2.3)
- [ ] Paginating with a returned bookmark yields the next page; a null/absent bookmark ends the list. (Tests 2.3)
- [ ] Creating a card with fields and blank content renders from the template. (Tests 2.3)
- [ ] `GET /due?date=<tomorrow>` returns exactly the cards due that date. (Tests 2.3)

## 5. Overlap with already delivered chunks

Duplicates listed, not assumed absent:

- Token/character-metered AI features: Wonderspace chunks mention AI-adjacent features, but per-service monthly metering is distinct to this chunk; nothing restated.
- Cloud sync as a paid feature: Obsidian sync chunk (398) covers Obsidian Sync's model; Mochi documents only feature existence and quota (10 GB), so no mechanics could duplicate — marked [U].
- HTTP API: Anytype chunk 4 (localhost API, challenge pairing) and Notion API chunk (413) cover those products; Mochi's Basic-auth key, transit+json, bookmark pagination, and single-concurrency rule are distinct and recorded only here.
- Publishing decks by link: Anytype chunk 3 and Logseq chunk 6 cover their publishing; Mochi's deck-library/link publishing noted as feature existence only.
- Quizlet chunk 2 (mine): subscription tiering patterns cross-referenced, not repeated.

Distinct content in this chunk: account-less offline core with downgrade guarantee, per-service monthly AI quotas with exact numbers, one-concurrent-request API rule, pos-key ordering, due-by-date endpoint, reviews array with unbackfilled duration.

## 6. Source ledger (exact URLs)

Official Mochi pages (no version pin available; retrieved 2026-11-29):

1. https://www.mochi.cards/pricing/
2. https://www.mochi.cards/docs/api/
