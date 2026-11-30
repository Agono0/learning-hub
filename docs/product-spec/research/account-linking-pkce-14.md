> Provisional bro chunk 14 (account linking, PKCE, native OAuth; RFC docs, partial BCP, unexecuted). Dedupe against E1 and Encryption11.

# Chunk 14 — Account linking from a native app: PKCE and the OAuth native-app BCP

Scope: approved free/open topics "vaults/privacy" and "platform". IETF Standards Track and Best Current Practice RFCs only. No accounts, installs, purchases, code copying, implementation or testing. Retrieval date 2026-11-29 (EET).

Unit: one raw detailed spec line = one parameter, constraint, MUST or failure an implementer must reproduce, with its source. No padding; nothing repeated from chunks 08–13.

## 1. Coverage by the 13 types

| #   | Type                   | What this chunk holds                                                                                                            |
| --- | ---------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Admin / billing        | Nothing.                                                                                                                         |
| 2   | Accessibility          | Nothing sourced; the consent screen belongs to the provider. [U]                                                                 |
| 3   | Offline                | Thin: token lifetime and refresh are out of scope of these three documents beyond what is cited. [U]                             |
| 4   | Security / privacy     | The whole chunk: PKCE against code interception, external user-agent requirement, exact redirect matching, downgrade mitigation. |
| 5   | Integrations           | Strong: this is the contract for "sign in with a provider" inside a mobile app.                                                  |
| 6   | Analytics              | Nothing.                                                                                                                         |
| 7   | Gamification           | Nothing.                                                                                                                         |
| 8   | Social / collaboration | Nothing.                                                                                                                         |
| 9   | Content authoring      | Nothing.                                                                                                                         |
| 10  | Moderation             | Nothing.                                                                                                                         |
| 11  | Support                | Thin: distinguishable failure states (state mismatch, verifier mismatch, redirect mismatch) are what support can act on.         |
| 12  | Onboarding             | Moderate: this is the first-run sign-in path, including the browser hand-off.                                                    |
| 13  | Bilingual / i18n       | Nothing sourced; consent and error screens are provider-rendered. [U]                                                            |

## 2. Sources and licensing

| Source                                                  | URL                                        | Retrieved | Licence / access                                                                                                                                                                                |
| ------------------------------------------------------- | ------------------------------------------ | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| RFC 7636 — Proof Key for Code Exchange (PKCE)           | https://www.rfc-editor.org/rfc/rfc7636.txt | 01:47 EET | Free and open publication; IETF Trust copyright notice, subject to BCP 78 and the IETF Trust Legal Provisions. The Legal Provisions page was not retrieved, so no blanket clearance is claimed. |
| RFC 8252 — OAuth 2.0 for Native Apps (BCP 212)          | https://www.rfc-editor.org/rfc/rfc8252.txt | 01:47 EET | Same notice form and same limitation.                                                                                                                                                           |
| RFC 9700 — Best Current Practice for OAuth 2.0 Security | https://www.rfc-editor.org/rfc/rfc9700.txt | 01:47 EET | Retrieved but truncated by the fetch at 50,064 bytes, so only the earlier part is held; later sections are [U].                                                                                 |

Robots for www.rfc-editor.org were checked before the first fetch of that domain in this topic (chunk 08, section 2); no disallowed path was fetched.

## 3. RFC 7636 — PKCE

Sourced behavior.

| Element                  | Rule                                                                                                                                                                                                                                                              |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| code_verifier            | High-entropy cryptographic random string of unreserved characters `[A-Z] / [a-z] / [0-9] / "-" / "." / "_" / "~"`, minimum 43 characters, maximum 128                                                                                                             |
| ABNF                     | `code-verifier = 43*128unreserved`                                                                                                                                                                                                                                |
| Recommended construction | 32 octets from a suitable random generator, base64url-encoded, giving a 43-character URL-safe string                                                                                                                                                              |
| code_challenge           | The transformed verifier sent in the authorization request                                                                                                                                                                                                        |
| Method `plain`           | `code_challenge = code_verifier`                                                                                                                                                                                                                                  |
| Method `S256`            | Hash-based transformation (the method to prefer; see RFC 9700 below)                                                                                                                                                                                              |
| Flow                     | A: client creates and records the verifier and derives the challenge. B: sends the challenge and method in the authorization request. C: sends the verifier in the token request. D: server transforms the verifier and compares; access is denied if they differ |
| Per-request              | A verifier is created for each authorization request                                                                                                                                                                                                              |
| Server duty              | The server verifies the verifier before returning tokens                                                                                                                                                                                                          |
| Entropy                  | The verifier SHOULD carry enough entropy that guessing is impractical                                                                                                                                                                                             |

## 4. RFC 8252 — OAuth for native apps

Sourced behavior.

| Element                | Rule                                                                                                                                                                                                                               |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| User-agent choice      | The BCP requires that only external user-agents be used for the authorization request, not an embedded user-agent hosted by the app                                                                                                |
| Why                    | Previously native apps commonly used embedded user-agents; the BCP documents the drawbacks and forbids the practice                                                                                                                |
| PKCE                   | Authorization servers MUST support PKCE for native-app clients                                                                                                                                                                     |
| Opening the browser    | Apps use platform-specific APIs to open the URI in an external user-agent, typically the default browser                                                                                                                           |
| Loopback redirect      | `http://127.0.0.1:{port}/{path}` for IPv4 and `http://[::1]:{port}/{path}` for IPv6, with whatever port the client is listening on; suitable where the app can open a loopback port without special permissions, typically desktop |
| Any port               | The authorization server MUST allow any port in the request for loopback redirect URIs, to accommodate ephemeral ports chosen at request time                                                                                      |
| Other redirect options | Claimed https scheme redirects and private-use URI schemes are the alternatives discussed; the document ranks the options and prefers the more secure ones where possible                                                          |

## 5. RFC 9700 — current security BCP

Sourced behavior from the portion held.

| Element               | Rule                                                                                                                                                                   |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Public clients        | MUST use PKCE                                                                                                                                                          |
| Confidential clients  | PKCE use is recommended rather than mandatory                                                                                                                          |
| Authorization servers | MUST support PKCE                                                                                                                                                      |
| Downgrade             | Authorization servers MUST mitigate PKCE downgrade attacks: a client that sent a valid challenge must not be able to complete the flow without presenting the verifier |
| Method choice         | Clients SHOULD use a challenge method that does not expose the verifier in the authorization request (i.e. not `plain`)                                                |
| Redirect matching     | Authorization servers MUST use exact string matching for redirect URIs, with the documented exception for loopback ports                                               |
| CSRF                  | PKCE may supply CSRF protection in place of a separate state parameter for code flows; OpenID Connect nonce serves the same role there                                 |
| Constant challenges   | Servers should detect and prevent constant values used as a PKCE challenge or nonce                                                                                    |
| Implicit grant        | Its underlying security model is called out as the reason it is no longer acceptable                                                                                   |

## 6. Arabic and RTL in this chunk

| Item                      | Observation                                                                                                        | Status                                 |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------ | -------------------------------------- |
| Verifier and challenge    | Restricted to ASCII unreserved characters by the ABNF, so no Arabic or non-ASCII text can appear                   | Sourced.                               |
| Consent and error screens | Rendered by the provider's page or the system browser, so their language follows the provider and browser settings | [U]; no Arabic rendering was observed. |
| Redirect URIs             | ASCII URI syntax; no localization                                                                                  | Sourced from the URI examples.         |

## 7. Limits and failure modes

| Source            | Limit or failure                                                                                              |
| ----------------- | ------------------------------------------------------------------------------------------------------------- |
| PKCE              | A verifier outside 43–128 unreserved characters is invalid                                                    |
| PKCE              | A server that accepts a token request without the verifier when a challenge was sent has a downgrade hole     |
| PKCE              | `plain` exposes the verifier in the authorization request, which is why S256 is preferred                     |
| Native apps       | Embedded user-agents are forbidden by the BCP, so an in-app webview login is out of policy even when it works |
| Loopback          | Hard-coding a port breaks the "any port" rule servers must honour, and can collide with other apps            |
| Redirect matching | Prefix or wildcard matching breaks the exact-match rule and is an open redirect risk                          |
| RFC 9700          | Held only in part; later sections of the BCP are [U] here                                                     |

## 8. Gaps

- RFC 6749 (the OAuth 2.0 framework itself) and RFC 6750 (bearer tokens) were not retrieved in this session, so grant types and token handling are described only as the three documents above cite them. [U]
- RFC 9700 was truncated at fetch; sections after the part held are [U].
- Token storage is covered by chunk 12 (platform key storage), not here; refresh-token rotation policy is defined by none of the sources read. [U]
- No provider's actual configuration was read, and no flow was executed. Every statement is documentation-derived.
- Licence: per-document IETF Trust notice held, Legal Provisions page unretrieved, no blanket clearance.

## 9. Proposed place in our app — design only, unexecuted

Proposed account-linking flow, design only:

- Browser-based authorization through the system browser, never an in-app webview, returning via a claimed https or private-use scheme redirect.
- `PkcePair { verifier, challenge, method: S256, created_at }` generated per attempt and stored only until the token exchange completes.
- `AuthAttempt { id, state, redirect_uri, started_at, outcome: success|state_mismatch|verifier_mismatch|redirect_mismatch|user_cancelled }`, so failures are named rather than collapsed into "login failed".
- Tokens go into the platform store from chunk 12, never into app preferences.

Acceptance criteria (unexecuted, no test run):

1. An attempt with a mismatched verifier is rejected by the server and lands in `verifier_mismatch`. Unexecuted.
2. A redirect URI that differs by a trailing slash is refused, proving exact matching on our side too. Unexecuted.
3. Cancelling in the browser returns to the app in `user_cancelled` without leaving a stored verifier behind. Unexecuted.
4. No authorization request is ever made from an embedded webview. Unexecuted.

## 10. Counts

- Sources read for this chunk: 3 RFCs (7636, 8252, 9700 partial).
- Line count of this file: reported in the delivery message from the file's own `wc -l`.
