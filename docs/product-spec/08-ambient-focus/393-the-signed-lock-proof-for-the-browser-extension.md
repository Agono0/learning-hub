# 08.393 Ambient focus: the signed lock proof for the browser extension

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The proof code is `packages/core/src/focus-lock/fallback-proof.ts` (`signLockProof`, `verifyLockProof`, `isValidNonce`, `normalizeProofDomains`), the route is `apps/web/src/server/handlers/focus/max/route.ts`, and the pairing token calls are in `packages/db/src/repos/focus-lock.ts`. The lock that ran out is AMB-39000, the allowlist is AMB-39100, and the exit rules are AMB-39200.

### AMB-39300 A proof that is only asked for with a nonce

- **Parent / sub-features:** child of AMB-39100, children AMB-39300.1 (the nonce), AMB-39300.2 (the reply), AMB-39300.3 (limits)
- **What it does:** Records that `GET /api/focus/max` signs the lock only when a valid `nonce` is in the address, and sets what the extension does when no proof comes back.
- **Rules and edge cases:**
  - 1. A nonce of 16 to 64 letters, digits, dash or underscore is valid, and anything else is ignored with no error.
  - 2. A reply with no proof is still a complete lock status for the app's own screen.
  - 3. The extension treats a missing proof as unproven and keeps its last proven state until it expires.
  - 4. The app never signs a lock for a nonce it did not pass the check for.
  - 5. A nonce is used once by the extension, and a reply carrying an old nonce is refused by the extension.
  - 6. The signed lock reads active only when the session has an end time, so a standard timer is never enforced.
  - 7. The pairing token is read, never created, by this route, and is never returned.
- **Data:** the pairing token and the lock status.
- **API and events:** `GET /api/focus/max?nonce=...` returns the status and, if possible, `proof`.
- **UI:** none for the person; the extension's own popup shows paired or not.
- **Repo placement:** `apps/web/src/server/handlers/focus/max/route.ts` for `GET`.
- **Dependencies:** AMB-39100.
- **Acceptance:**
  - [ ] Valid nonce signed.
  - [ ] Bad nonce ignored.
  - [ ] No proof means unproven.
  - [ ] Standard timer not enforced.
  - [ ] Token never returned.
- **Test plan:** unit (nonce of 15, 16 and 65 characters), manual script (call with and without a nonce, read the reply).
- **Sources:** `apps/web/src/server/handlers/focus/max/route.ts`, `packages/core/src/focus-lock/fallback-proof.ts`.
- **Baseline:** `[x]` the route checks `isValidNonce`, reads the token with `getFocusBridgeToken`, sets `active: lock.active && lock.endsAt !== null` and wraps `signLockProof` in a `try` that leaves `proof` undefined at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-39301 A proof that lasts two minutes at most

- **Parent / sub-features:** child of AMB-39300, children AMB-39301.1 (the window), AMB-39301.2 (the clock), AMB-39301.3 (limits)
- **What it does:** Records the time limits `verifyLockProof` checks, and sets what a person with a wrong clock sees.
- **Rules and edge cases:**
  - 1. A proof is signed for 60 seconds by default and never for more than 120 seconds.
  - 2. The extension refuses a proof issued more than 120 seconds away from its own clock, with the reason `issued-window`.
  - 3. A person whose computer clock is wrong by minutes sees the extension say the clock is off, not that the lock failed.
  - 4. The app never widens the skew to make a wrong clock work.
  - 5. A proof past its end is refused as `expired`, and the extension asks again with a new nonce.
  - 6. A signed end more than four hours ahead of the extension's clock is refused as `lock-horizon`.
  - 7. When the end time is later than the hard cap, the earlier of the two is used.
- **Data:** the issued and expiry times and the lock end.
- **API and events:** the proof fields `issuedAt` and `expiresAt`.
- **UI:** the extension's popup; states: clock off.
- **Repo placement:** `packages/core/src/focus-lock/fallback-proof.ts` for `verifyLockProof`.
- **Dependencies:** AMB-39300.
- **Acceptance:**
  - [ ] 60 and 120 second limits.
  - [ ] Skew refused.
  - [ ] Clock message plain.
  - [ ] Expired refused.
  - [ ] Four hour ceiling.
- **Test plan:** unit (proofs issued at plus and minus 121 seconds, an expired proof, an end at four hours and one minute), manual script (set the clock five minutes off and open the popup).
- **Sources:** `packages/core/src/focus-lock/fallback-proof.ts`.
- **Baseline:** `[x]` `PROOF_SKEW_MS` and `PROOF_MAX_TTL_MS` are both 120000, the default TTL is 60000, and the `lock-horizon` and earlier-of-the-two rules are in `verifyLockProof`; `[ ]` the popup message for a wrong clock is not in this package at commit 37105ab.
- **Arabic and RTL:** The clock message is translated.

### AMB-39302 A pairing token that is turned over

- **Parent / sub-features:** child of AMB-39300, children AMB-39302.1 (the rotation), AMB-39302.2 (the extension), AMB-39302.3 (limits)
- **What it does:** Records that `rotateFocusBridgeToken` writes a new 32 byte token and clears the stored `extensionId`, and sets what happens to a lock proof signed with the old token.
- **Rules and edge cases:**
  - 1. After a rotation, a proof signed with the old token fails its check in the extension, and the extension asks the person to pair again.
  - 2. A rotation during a Max Focus lock is allowed, and the extension falls back to its last proven end time until pairing is done.
  - 3. The stored extension id is cleared so a new pairing is the only way to set it again.
  - 4. The app never shows the token on a screen or in a log, and the pairing step moves it by the paired channel only.
  - 5. A second rotation in a row works and leaves one row.
  - 6. The first heartbeat after pairing records the new extension id.
  - 7. The token is 43 characters of letters, digits, dash and underscore.
- **Data:** the bridge row's token, extension id and times.
- **API and events:** the rotate call and the heartbeat call.
- **UI:** the settings pairing card; states: paired, needs pairing.
- **Repo placement:** `packages/db/src/repos/focus-lock.ts` for `rotateFocusBridgeToken`.
- **Dependencies:** AMB-39300.
- **Acceptance:**
  - [ ] Old proofs fail.
  - [ ] Rotation during a lock works.
  - [ ] Extension id cleared.
  - [ ] Token never shown.
  - [ ] Token shape fixed.
- **Test plan:** unit (rotate, then verify an old proof), manual script (rotate twice and read the row).
- **Sources:** `packages/db/src/repos/focus-lock.ts`.
- **Baseline:** `[x]` the function upserts the single row `default`, sets `extensionId: null` on conflict, and the token is 32 random bytes written as base64url with no padding; `[ ]` what the extension shows after a failed proof is not in this repo's server code at commit 37105ab.
- **Arabic and RTL:** The pairing card is translated.

### AMB-39303 A lock whose allowlist is too long to sign

- **Parent / sub-features:** child of AMB-39300, children AMB-39303.1 (the size), AMB-39303.2 (the quiet drop), AMB-39303.3 (limits)
- **What it does:** Records that `normalizeProofDomains` returns null for more than 500 domains or for any malformed one, and the route then sends no proof at all, and sets how the person is told.
- **Rules and edge cases:**
  - 1. A lock with more than 500 allowed domains still starts, and the settings screen says the browser extension cannot be given a proof for it.
  - 2. A single domain that fails the shape check drops the whole proof, so the app checks each domain when it is saved, on the rule in AMB-39100.
  - 3. The app never trims the list to fit, since a shorter list would let more sites through to be blocked by mistake.
  - 4. The start call allows up to 100 extra domains plus the default and saved lists, and the sum is checked against 500 before the lock begins.
  - 5. A person told the list is too long is shown how many domains it has and the limit.
  - 6. A domain with an underscore, which the check allows, is not rejected by the app.
  - 7. The same list gives the same proof input every time, since the list is lowercased, de-duplicated and sorted.
- **Data:** the allowlist snapshot.
- **API and events:** none new.
- **UI:** the start sheet; states: list too long.
- **Repo placement:** `packages/core/src/focus-lock/fallback-proof.ts` and the start call in `packages/db/src/repos/focus-lock.ts`.
- **Dependencies:** AMB-39300.
- **Acceptance:**
  - [ ] Long list warned.
  - [ ] Bad domain caught on save.
  - [ ] No trimming.
  - [ ] Sum checked at start.
  - [ ] Stable input.
- **Test plan:** unit (500 and 501 domains, one bad domain, the same list in two orders), manual script (start a lock with a long saved list).
- **Sources:** `packages/core/src/focus-lock/fallback-proof.ts`, `packages/db/src/repos/focus-lock.ts`.
- **Baseline:** `[x]` `MAX_PROOF_DOMAINS` is 500 and the function sorts and de-duplicates; `[ ]` `startMaxFocusSession` does not compare the snapshot size to 500, and whether the default list plus a long saved list can pass 500 was not counted and is unverified at commit 37105ab.
- **Arabic and RTL:** The count uses the reader's digits.

### AMB-39304 Limits of the signed proof

- **Parent / sub-features:** child of AMB-39300, children AMB-39304.1 (the limits), AMB-39304.2 (the extension), AMB-39304.3 (checks)
- **What it does:** Holds the limits for the proof, and notes two start-call gaps found beside it.
- **Rules and edge cases:**
  - 1. The proof is a fallback for the extension and never the only lock, since the native bridge enforces the lock as well.
  - 2. The app never accepts a proof body larger than 64 KB.
  - 3. A start call whose `allowlistId` names no saved list is refused with a plain message, and does not start with only the defaults.
  - 4. The start call's minutes are checked by the shared schema, 10 to 240, and a direct repo call applies the same bounds.
  - 5. A non-number of minutes reaching the repo throws on the date, so the repo refuses it first with a plain message.
  - 6. A reader of the spec finds each limit with its constant name.
  - 7. A person who reports the extension not enforcing finds the proof reason in the extension log.
- **Data:** none stored.
- **API and events:** none.
- **UI:** none; this is a repo rule.
- **Repo placement:** `packages/core/src/focus-lock/fallback-proof.ts` and `packages/db/src/repos/focus-lock.ts`.
- **Dependencies:** AMB-39300.
- **Acceptance:**
  - [ ] Native bridge also enforces.
  - [ ] 64 KB limit.
  - [ ] Unknown list refused.
  - [ ] Minutes bounded in the repo.
  - [ ] Reason in the log.
- **Test plan:** unit (start with `allowlistId` 9999, start with minutes NaN), manual script (post a start with a missing list).
- **Sources:** `packages/core/src/focus-lock/fallback-proof.ts`, `packages/db/src/repos/focus-lock.ts`, `packages/core/src/focus-lock/index.ts`.
- **Baseline:** `[x]` `MAX_PROOF_BODY_BYTES` is 64 KB and `maxFocusStartSchema` bounds minutes to 10 through 240 at the route; `[ ]` `startMaxFocusSession` skips an `allowlistId` that finds no row and leaves `selectedAllowlistId` null with no error, and it does not check `input.minutes` itself, at commit 37105ab.
- **Arabic and RTL:** Direction independent.
