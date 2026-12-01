# Design marketplace threat model

Spec row: `MKT-040` in `docs/product-spec/07-design-marketplace/01-design-systems.md`.

## Status of this document

Written by the lane that built the code it describes, from the tree at the commit that adds it. **It has not been reviewed by anyone else yet.** The spec's acceptance line for `MKT-040` asks for "a written threat model in `docs/design-marketplace-threat-model.md`, reviewed, with tests linked for each row". The review half is outstanding, so treat every row here as the author's claim rather than a cleared finding. A row marked partial is a known gap, not a passing control.

Two of the three `MKT-040` sub-features remain open and this document does not close them:

- `MKT-040.2` Fuzz and allowlist tests wired in CI: the tests named below run in the normal `vitest` suite. Continuous or mutational fuzzing is not wired into CI.
- `MKT-040.3` Kill switch: the decision logic exists in core, the operational switch does not. See row 7.

Scope: the marketplace path a design travels, from a publisher's document to a reader's rendered page. Out of scope: the deck and course library proxy (`/api/online/library`), account and session security, and payment, none of which this lane owns.

## Assets

1. The reader's page: whatever a design renders into must not execute code, load remote content, or break out of the stylesheet.
2. The publisher's identity: an item's author and its versions must not be changeable by anyone else.
3. The reader's privacy: opening a listing or a page with an installed design must not tell a third party who is reading.
4. Availability: a hostile document must not exhaust the worker or the browser, and the marketplace must be closable during an incident.

## Rows

### Row 1: hostile document fuzzing on client and server with identical validators

- **Asset:** the design system document, which every themed page parses.
- **Attacker:** a publisher who submits a crafted design document or share string.
- **Attack path:** malformed or hostile values in tokens, overrides or free text; an oversized document; duplicate or unexpected keys; a share string that decodes to something larger than it claims.
- **Mitigation in code today:** one validator, in core, imported by both the client and the server route, so there is no second implementation to drift. `packages/core/src/design-systems/schema.ts`: `validateDesignSystem(input)`, `parseDesignSystem(input)`, `hasForbiddenFragment(value)`, with `FORBIDDEN_VALUE_FRAGMENTS`, `DESIGN_DOC_MAX_BYTES` (32 KB), `DESIGN_OVERRIDES_MAX` (96), `DESIGN_NAME_MAX`, `DESIGN_DESCRIPTION_MAX`. Share strings decode through `packages/core/src/design-systems/share.ts` with `SHARE_STRING_MAX_CHARS` (8 K) and `SHARE_DECODED_MAX_BYTES` (64 KB), the decompression guard.
- **Test:** `packages/core/tests/design-systems-schema.test.ts`, 24 cases, including a table of hostile fragments asserted against color values and free text, and "fuzzes override values: anything accepted is safe to print". `packages/core/tests/design-systems-share.test.ts`, 16 cases, covers the share codec and its caps.
- **Honest limit:** a fixed hostile table plus a seeded fuzz over override values is not continuous fuzzing. It covers the design document shape only; the layout document and theme package binary content are covered by their own validation (rows 4 and 5), not by this test.

### Row 2: CSS output is allowlist-only, tested

- **Asset:** the stylesheet a design produces.
- **Attacker:** a publisher putting arbitrary CSS into a token value.
- **Attack path:** breaking out of a declaration with `;`, `}`, `/*` or `url(`, or naming a property outside the allowlist so a rule does more than set a token.
- **Mitigation in code today:** the generator walks the registry rather than the input, so a name that is not a registered token never reaches output. `packages/core/src/design-systems/css.ts`: `isSafeDeclaration(name, value)`, `generateDesignCss(doc)`, `generateScopedCss(doc)`, `emittedTokenNames(doc)`, `touchedFamilies(doc)`, over the allowlist in `packages/core/src/design-systems/registry.ts`.
- **Test:** `packages/core/tests/design-systems-css.test.ts`, 12 cases, asserting the emitted CSS equals the allowlisted subset for a document, and that an off-allowlist name produces nothing.
- **Honest limit:** the allowlist governs CSS this generator writes. Any future surface that writes CSS by hand is outside it.

### Row 3: no remote fetch triggered by any design field

- **Asset:** reader privacy and network egress from the app.
- **Attacker:** a publisher referencing a remote URL so that a reader's client fetches it, which leaks an IP and a viewing time, or a reader loading attacker-controlled bytes.
- **Attack path:** `url(...)` inside a color or token value, an `@import`, a remote font family, or an image reference pointing off-device.
- **Mitigation in code today:** every value passes `hasForbiddenFragment` against `FORBIDDEN_VALUE_FRAGMENTS` in `packages/core/src/design-systems/schema.ts`, which includes `url(` and the declaration breakouts, and runs on free text as well as token values. Theme packages accept only `assets/` paths with PNG or SVG types: `packages/core/src/online/theme-package.ts`, `ASSET_PREFIX`, `ASSET_TYPES`, `validatePackage(input)`, `hasExecutableContent(text)`.
- **Test:** the hostile-fragment cases in `packages/core/tests/design-systems-schema.test.ts`, and `packages/core/tests/online-theme-package.test.ts` for the package rules.
- **Honest limit:** this row rests on an executable scan of string values. That is a strong control and it is not a proof: it matches known-fragment shapes, so a field that never passes through `validateDesignSystem` is not scanned, and the app is not network-sandboxed. Treat row 3 as mitigated for every path that validates, and unproven for a path that does not.

### Row 4: payload size caps at every layer

- **Asset:** worker and browser availability.
- **Attacker:** a publisher sending a very large body, or a small share string that expands enormously.
- **Attack path:** oversized HTTP body, oversized decoded document, oversized document tree.
- **Mitigation in code today:**
  - HTTP: `apps/web/src/lib/api.ts`, `DEFAULT_JSON_BODY_BYTES` (1 MiB) and `readBodyText(req, limit)`, which counts the stream rather than trusting `Content-Length` and answers 413 as soon as the limit is passed; routes read bodies through `readJson`, and an exception must pass `maxBytes` explicitly.
  - Design document: `DESIGN_DOC_MAX_BYTES` 32 KB and the field caps in `packages/core/src/design-systems/schema.ts`.
  - Decoded share string: `SHARE_DECODED_MAX_BYTES` 64 KB in `packages/core/src/design-systems/share.ts`.
  - Layout document: `MAX_DOC_BYTES` 1 MiB, `MAX_CONFIG_BYTES` 64 KB, `MAX_PLACEMENTS` 300 in `packages/core/src/layout-engine/schema.ts`.
  - Theme package: `PACKAGE_MAX_BYTES` 2 MiB, `ASSET_MAX_BYTES` 400 KB in `packages/core/src/online/theme-package.ts`.
- **Test:** `apps/web/tests/request-size-policy.test.ts` and `request-size-large-bodies.test.ts` for the HTTP layer, the schema tests for each document cap, `design-systems-share.test.ts` for the decompression guard.
- **Honest limit:** each cap is enforced by the reader that applies it. A new route that reads its own body, or a new document type added without a cap, is not covered until it uses these helpers.

### Row 5: signed requests for every write, rate limits, quotas

- **Asset:** publisher identity and the integrity of published items.
- **Attacker:** someone publishing or altering an item without the author's signing key, replaying a captured request, or flooding the publish path.
- **Attack path:** forged author, replayed request inside the freshness window, burst publishing to exhaust quota or drown moderation.
- **Mitigation in code today:** `packages/core/src/online/publish.ts`: `canonicalRequest(request)`, `isFresh(timestamp, now, windowMs)` with `SIGNATURE_WINDOW_MS` (5 minutes), `acceptNonce(seen, nonce)`, `mayChangeItem({ action, author, signingKeyId })`, `digestMatches(stored, incoming)`, `receipt(itemId, version, bodyHash)`, and a fixed refusal string so a refusal does not describe its cause. `packages/core/src/online/quota.ts`: `LIMITS`, `checkPublish`, `recordBurst`, `quotaLine`. The web layer signs with `apps/web/src/server/online-signing.ts`.
- **Test:** `packages/core/tests/online-publish.test.ts` and `packages/core/tests/online-quota.test.ts`.
- **Honest limit:** nonce memory and quota counters are modelled per process here. Durability and cross-instance behaviour belong to the store the route uses; this document does not claim it.

### Row 6: content safety on all free text, with an Arabic-aware word list

- **Asset:** readers of listing names, descriptions, tags and notes.
- **Attacker:** a publisher putting abusive or harmful text into free text, including Arabic script variants.
- **Attack path:** obfuscation rather than novel wording: diacritics, tatweel, Arabic-Indic digits, zero-width joiners, mixed Latin and Arabic script, and direction control characters inside a name.
- **Mitigation in code today:** `packages/core/src/online/content-safety.ts`: `indexText(input)`, `normalizeTerm(term)`, `findBlockedTerms(input)`, `filterContentSafetyText(input)`, over `BLOCKED_TERMS` grouped by category, with `REDACTION`. Matching normalizes first, through the same normalization the rest of the app uses (`packages/core/src/i18n/normalize.ts`, `normalizeForSearch`), so a term is matched on the form the app would display.
- **Test:** `packages/core/tests/online-content-safety.test.ts`.
- **Honest limit:** this is a filter, not a classifier. It matches a list against normalized text, so it will miss rephrasing, new slang, transliteration the list does not carry, and any word it has never seen. It does not judge intent and it does not replace moderation review. When it blocks, it is right to block; when it passes, that is not a clearance.

### Row 7: rollback, a kill switch that hides the marketplace without a client release

- **Asset:** availability and user trust during an incident.
- **Attacker:** not a person so much as a failure mode: a bad publish wave or a bad release that requires the marketplace to be closed immediately.
- **Attack path:** the marketplace stays reachable while it should not, or closing it takes a client release, or closing it destroys installed data.
- **Mitigation in code today:** the decision logic only. `packages/core/src/online/status.ts`: `KillSwitch`, `statusAnswer(flag)` (503 with a reason code), `installedItemsWork(flag)` (installed items keep working), `describeChange(flag)` for the admin record.
- **Test:** `packages/core/tests/online-status.test.ts`.
- **Honest limit, stated plainly:** this row is **partial**. The switch is not operational. There is no worker settings row read on each library request, and no `library/status` handler registered in `apps/web/src/hub/handlers-registry.ts` or `apps/worker`, so an operator cannot currently close the marketplace without a release. `MKT-207` carries that work and its baseline is still unchecked.

## Summary

| Row                    | Control                                             | State                                                     |
| ---------------------- | --------------------------------------------------- | --------------------------------------------------------- |
| 1 hostile documents    | shared validator, caps, hostile tables, seeded fuzz | mitigated for the design document; not continuous fuzzing |
| 2 CSS allowlist        | registry-driven generator                           | mitigated                                                 |
| 3 no remote fetch      | forbidden fragments, package asset rules            | mitigated on validated paths; a scan, not a proof         |
| 4 payload caps         | HTTP stream cap plus per-document caps              | mitigated where the shared readers are used               |
| 5 signed writes, quota | signature window, nonce, author check, quotas       | mitigated in core; store durability is the route's        |
| 6 content safety       | Arabic-aware normalized term filter                 | partial by nature: a filter, not a classifier             |
| 7 kill switch          | decision logic in core                              | **partial: not operational**                              |

## Open work this document does not cover

- `MKT-040.2`: wire fuzz and allowlist tests into CI as their own job rather than relying on the unit suite.
- `MKT-040.3` / `MKT-207`: worker setting, `library/status` route, admin record of who changed the flag and when.
- Review: the acceptance line requires a reviewer other than the author. Until that happens, this document is a claim list awaiting review.
