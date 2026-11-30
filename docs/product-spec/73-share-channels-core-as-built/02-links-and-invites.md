# 73.2 Links, invites and access (AS BUILT)

Header: read at `origin/main` `16a06ea13e61649d8dfd4b29c2e7480225160483`. Files: `links.ts` (153 lines), `invites.ts` (41), plus the invite section of `engine.ts`. Nothing was run.

### SHC-103 Visibility gating and invite tokens

- **Status:** AS BUILT.
- **Parent / sub-features:** SHC. Siblings: SHC-101, SHC-102, SHC-104 to SHC-110. Children: none.
- **What it does:** Decides whether a subscriber may join or sync a channel: link channels admit anyone holding the manifest, invite channels need a token derived from the creator's secret. It also gives a host the hash helpers it needs to store invites without storing working links.
- **Rules and edge cases:**
  1. The token is a 128-bit truncated HMAC-SHA-256 over `lh-invite/v2:<channelId>`, keyed by the creator's invite secret, written as `lh2.` plus 22 base64url characters (`engine.ts` lines 388 to 401).
  2. The secret must be at least 8 characters; issuing with a shorter one throws (line 397).
  3. The token is deterministic: the same channel and secret always give the same token, so a host can verify offline and a creator can rotate access by changing the secret, which invalidates every outstanding token (lines 388 to 393).
  4. The format is enforced before comparison: `lh2.[A-Za-z0-9_-]{22}` (line 393). Older 32-bit tokens are refused with a message telling the user to ask for a re-issue, which is deliberate: they could be brute-forced offline (lines 388 to 391).
  5. Verification is constant time over the whole token and trims the presented value (`verifyInviteToken`, lines 404 to 407).
  6. `canSubscribe` returns a reason string, not a bare boolean. Link channels pass; an invite channel without a token, with a token in an old format, or with a token that does not match is refused with a different message for each case (lines 414 to 449).
  7. A subscriber-side check without the creator's secret can only assert that a token is present and well-formed; the comment says so, and the creator verifies with the secret (lines 434 to 439).
  8. Host-side storage keeps SHA-256 hashes of accepted tokens, never the tokens, so a database leak does not hand out working links and one invite can be revoked without rotating the secret (`invites.ts` lines 1 to 12).
  9. `inviteTokenMatches` hashes the presented token and compares it against every stored hash without short-circuiting, so timing does not reveal which invite matched or how many were checked (`invites.ts` lines 34 to 41).
  10. `normalizeInviteToken` treats an empty or whitespace token as absent rather than as a token (`invites.ts` lines 14 to 17).
- **Data:** none persisted here. The host stores token hashes (see `67-db-existing-modules-as-built/05-db-share-channel-credentials-as-built.md`).
- **API and events:** none. The HTTP surface passes the token as `x-lh-invite-token` (SHC-107).
- **UI:** the join flow asks for a token when a channel is invite-only; that screen is `52-share-link-recipient-pages` SLK-103 and SLK-104.
- **Repo placement:** `packages/core/src/share-channels/engine.ts` (invite section), `packages/core/src/share-channels/invites.ts`. Tests: `packages/core/tests/share-channels-invites.test.ts`.
- **Dependencies:** `../crypto-sync` (`hmacSha256`, `constantTimeEqual`, `sha256Hex`, `toBase64Url`, `utf8`).
- **Acceptance:**
  - [ ] Issuing with a 7-character secret throws.
  - [ ] The same channel and secret always produce the same token.
  - [ ] A token from another channel is refused with the mismatch reason.
  - [ ] A legacy 8-hex token is refused with the re-issue reason.
  - [ ] `inviteTokenMatches` accepts a hash produced by `hashInviteToken` and rejects a near miss.
- **Test plan:** `share-channels-invites.test.ts` covers the helpers; `share-channels.test.ts` covers issuing and gating. Add a case for a token with surrounding whitespace and one for an empty hash list.
- **Sources:** `engine.ts` invite section and `invites.ts` (read, whole file).
- **Baseline:** [x] shipped on main at `16a06ea1`.
- **Arabic and RTL:** no direction logic. Tokens are ASCII and are compared as bytes. Refusal reasons are English strings returned to the caller; the translated strings live in the pages that show them.

### SHC-104 Share links and pasted share targets

- **Status:** AS BUILT.
- **Parent / sub-features:** SHC. Children: none.
- **What it does:** Builds the link a creator shares and reads back what a subscriber pasted, either a link or a manifest JSON. The link carries the channel id, an optional separate host, and, for invite channels, the token in the URL fragment.
- **Rules and edge cases:**
  1. The path is `/shared/join` and the format version is `2` (`links.ts` lines 15 to 18).
  2. Parameters are short: `v` version, `c` channel id, `h` host base URL only when it differs from the link's origin, and `t` invite token in the fragment (lines 62 to 88).
  3. The token goes in the fragment, not the query, so it is not sent to a web server, does not land in access logs and does not leak through a Referer header (lines 1 to 12).
  4. Hosts must be https, except plain http for loopback names (`localhost`, `127.0.0.1`, `::1`, `[::1]`), and must carry no credentials, query or fragment; a trailing slash is stripped (`normalizeHostBaseUrl`, lines 42 to 60).
  5. Building a link with a non-https origin or host throws, as does an empty channel id (lines 68 to 75).
  6. `parseShareTarget` never throws. It returns a discriminated result: a link, a manifest value, or an invalid target with a reason a screen can show (lines 96 to 153).
  7. A pasted JSON is accepted only when it looks like a manifest: `channelId` string, `currentVersion` number, `versions` array (lines 90 to 100). Anything else is refused with its own reason.
  8. A link is parsed against a placeholder base so a bare path also works, and its path must end with `/shared/join` (lines 106 to 122).
  9. A version other than `2` is refused with a message naming both versions, so an old link fails loudly instead of half-working (lines 123 to 128).
  10. A host parameter that fails the same normalization as a built link is refused rather than dropped, so a link cannot silently fetch from somewhere else (lines 133 to 139).
  11. The invite token is read from the fragment first, then from the query, so a link copied with the token in either place still works (lines 143 to 145).
  12. Gap: there is no link expiry and no signature. A link is as durable as the channel id and, for invite channels, the token; revocation is by rotating the secret (SHC-103 rule 3).
- **Data:** none. A link is a string; a parsed target is a small object.
- **API and events:** none.
- **UI:** the share dialog builds the link; the join page parses it (`52-share-link-recipient-pages` SLK-103).
- **Repo placement:** `packages/core/src/share-channels/links.ts`. Tests: `packages/core/tests/share-channels-links.test.ts`.
- **Dependencies:** the URL and URLSearchParams web APIs only.
- **Acceptance:**
  - [ ] A link built with a separate host contains `h` and a link on the same origin does not.
  - [ ] An invite token appears after `#t=`, never in the query.
  - [ ] `http://localhost:3000` is accepted as a host and `http://example.com` is not.
  - [ ] Parsing a v1 link returns an invalid target naming the versions.
  - [ ] Parsing a pasted manifest returns `kind: 'manifest'`.
- **Test plan:** `share-channels-links.test.ts` covers building and parsing. Add a case for a token present in both the fragment and the query, and one for a link with credentials in the host.
- **Sources:** `links.ts` (read, whole file).
- **Baseline:** [x] shipped on main at `16a06ea1`.
- **Arabic and RTL:** no direction logic. Channel ids and tokens are ASCII; the link is a URL and is displayed left to right. Titles are not part of the link, so no Arabic text is percent-encoded into it.
