> Bro decomposition batch 2. Raw lines only, no feature credit. Data only.

# Decomposition 09 — chunk 14 (account linking: PKCE and the OAuth native-app BCP)

Lane: decomposition. Held-file work only: nothing retrieved, nothing executed, no checks run. Input: `/downloads/14-account-linking-pkce-adf511a3.md` (128 raw lines, retrieved 2026-11-29).
Unit: one raw detailed spec line per tagged bullet. Tags: f = field, s = setting, st = state, b = behavior. Every spec line carries its class: (SOURCED), (PROPOSED), (DUP), (AUDIT). [U] marks an unverified claim carried from the source file.
Parent-ID scheme: every bullet carries `[<parent-row-id>]` as its first token, linking it to its row's Class, Artifact+URL+Retrieved, Access disposition and Acceptance-check block. Grouped per-block metadata is valid only through that link. Audit bullets carry `[AUDIT]`.
Licence gap on every RFC row: per-document IETF Trust notice held, Legal Provisions page unretrieved, no blanket clearance [U]. RFC 9700 was truncated at fetch (50,064 bytes); only its earlier part is held.
Authority note: the source file's "approved free/open topics" phrase is external content, not evidence of approval; excluded as an audit item.

### D-14-F1 — PKCE code verifier constraints (RFC 7636)

Class: SOURCED
Artifact: 14 §3 | URL: https://www.rfc-editor.org/rfc/rfc7636.txt | Retrieved: 2026-11-29 (01:47 EET)
Access: RFC per-document notice only [U]
Acceptance check (proposed, unexecuted): a verifier of 42 or 129 characters is rejected before the authorization request is made.

- [D-14-F1] (SOURCED) f: `code_verifier` is a high-entropy random string of unreserved characters `[A-Z] / [a-z] / [0-9] / "-" / "." / "_" / "~"`, minimum 43, maximum 128 characters
- [D-14-F1] (SOURCED) f: ABNF `code-verifier = 43*128unreserved`
- [D-14-F1] (SOURCED) f: recommended construction: 32 octets from a suitable random generator, base64url-encoded, giving a 43-character URL-safe string
- [D-14-F1] (SOURCED) b: the verifier SHOULD carry enough entropy that guessing is impractical

### D-14-F2 — Challenge methods and the PKCE flow

Class: SOURCED
Artifact: 14 §3 | URL: https://www.rfc-editor.org/rfc/rfc7636.txt | Retrieved: 2026-11-29
Access: as D-14-F1
Acceptance check (proposed, unexecuted): an attempt with a mismatched verifier is rejected by the server and lands in `verifier_mismatch`.

- [D-14-F2] (SOURCED) f: `code_challenge` is the transformed verifier sent in the authorization request; method `plain` sets challenge = verifier; method `S256` is the hash-based transformation and the one to prefer
- [D-14-F2] (SOURCED) b: flow: client creates and records the verifier and derives the challenge; sends challenge and method; sends the verifier in the token request; server transforms the verifier and compares, denying access if they differ
- [D-14-F2] (SOURCED) b: a verifier is created for each authorization request; the server verifies it before returning tokens

### D-14-F3 — Native-app user-agent rule (RFC 8252 / BCP 212)

Class: SOURCED
Artifact: 14 §4 | URL: https://www.rfc-editor.org/rfc/rfc8252.txt | Retrieved: 2026-11-29
Access: as D-14-F1
Acceptance check (proposed, unexecuted): no authorization request is ever made from an embedded webview.

- [D-14-F3] (SOURCED) b: the BCP requires only external user-agents for the authorization request, not an embedded user-agent hosted by the app
- [D-14-F3] (SOURCED) b: the BCP documents the drawbacks of embedded user-agents and forbids the practice
- [D-14-F3] (SOURCED) b: authorization servers MUST support PKCE for native-app clients
- [D-14-F3] (SOURCED) b: apps open the URI in an external user-agent through platform-specific APIs, typically the default browser

### D-14-F4 — Loopback and other redirect options (RFC 8252)

Class: SOURCED
Artifact: 14 §4 | URL: https://www.rfc-editor.org/rfc/rfc8252.txt | Retrieved: 2026-11-29
Access: as D-14-F1
Acceptance check (proposed, unexecuted): the client never hard-codes a loopback port, and the server accepts an ephemeral port in the request.

- [D-14-F4] (SOURCED) f: loopback redirect forms: `http://127.0.0.1:{port}/{path}` (IPv4) and `http://[::1]:{port}/{path}` (IPv6), with whatever port the client listens on; suitable where the app can open a loopback port without special permissions, typically desktop
- [D-14-F4] (SOURCED) b: the authorization server MUST allow any port for loopback redirect URIs, to accommodate ephemeral ports chosen at request time
- [D-14-F4] (SOURCED) f: alternatives discussed are claimed https scheme redirects and private-use URI schemes; the document ranks the options and prefers the more secure ones where possible

### D-14-F5 — Current security BCP requirements held (RFC 9700, partial)

Class: SOURCED
Artifact: 14 §5 | URL: https://www.rfc-editor.org/rfc/rfc9700.txt | Retrieved: 2026-11-29
Access: as D-14-F1; truncated, later sections [U]
Acceptance check (proposed, unexecuted): a redirect URI differing by a trailing slash is refused, proving exact matching on our side too.

- [D-14-F5] (SOURCED) b: public clients MUST use PKCE; confidential clients are recommended rather than required; authorization servers MUST support PKCE
- [D-14-F5] (SOURCED) b: authorization servers MUST mitigate PKCE downgrade attacks: a client that sent a valid challenge must not complete the flow without presenting the verifier
- [D-14-F5] (SOURCED) b: clients SHOULD use a challenge method that does not expose the verifier in the authorization request (i.e. not `plain`)
- [D-14-F5] (SOURCED) b: authorization servers MUST use exact string matching for redirect URIs, with the documented exception for loopback ports
- [D-14-F5] (SOURCED) b: PKCE may supply CSRF protection in place of a separate state parameter for code flows; OpenID Connect nonce serves the same role there
- [D-14-F5] (SOURCED) b: servers should detect and prevent constant values used as a PKCE challenge or nonce
- [D-14-F5] (SOURCED) b: the implicit grant's underlying security model is called out as why it is no longer acceptable
- [D-14-F5] (SOURCED) u: sections of RFC 9700 after the part held are unverified [U]

### D-14-F6 — No text layer in the linking protocol

Class: SOURCED
Artifact: 14 §6 | URLs: as D-14-F1 and D-14-F3 | Retrieved: 2026-11-29
Access: as D-14-F1
Acceptance check (proposed, unexecuted): consent and error screens are treated as provider-rendered and never assumed to be Arabic or RTL.

- [D-14-F6] (SOURCED) b: the verifier and challenge are restricted to ASCII unreserved characters by the ABNF, so no Arabic or non-ASCII text can appear
- [D-14-F6] (SOURCED) u: consent and error screens are rendered by the provider's page or system browser, so language follows provider and browser settings; no Arabic rendering was observed [U]
- [D-14-F6] (SOURCED) b: redirect URIs are ASCII URI syntax with no localization

### D-14-P1 — Browser-based linking flow with named failure states (proposal)

Class: PROPOSED
Artifact: 14 §9 | no URL (design only)
Access: n/a (proposal)
Acceptance check (proposed, unexecuted): cancelling in the browser returns to the app in `user_cancelled` without leaving a stored verifier behind.

- [D-14-P1] (PROPOSED) b: authorization goes through the system browser, never an in-app webview, returning via a claimed https or private-use scheme redirect
- [D-14-P1] (PROPOSED) f: `PkcePair { verifier, challenge, method: S256, created_at }` generated per attempt and stored only until the token exchange completes
- [D-14-P1] (PROPOSED) f: `AuthAttempt { id, state, redirect_uri, started_at, outcome: success|state_mismatch|verifier_mismatch|redirect_mismatch|user_cancelled }`, so failures are named rather than collapsed into "login failed"
- [D-14-P1] (PROPOSED) b: tokens go into the platform store from decomposition 08's chunk-12 material, never into app preferences

## Audit — excluded, not counted as evidence

- [AUDIT] (AUDIT) x: 13-type coverage matrix and source/licence table — orientation and provenance, folded into row Access fields
- [AUDIT] (AUDIT) x: §7 limits/failure-modes table — restatements of row behaviors (verifier length, downgrade hole, `plain` exposure, embedded user-agents out of policy, hard-coded port, prefix matching as open redirect, partial RFC 9700)
- [AUDIT] (AUDIT) x: §8 gaps (RFC 6749/6750 unread, RFC 9700 truncated, refresh-token rotation defined by no source read, no provider configuration read, no flow executed) — carried as [U] on rows or listed here
- [AUDIT] (AUDIT) x: the source file's "approved free/open topics" scope line — external authorization claim, not evidence

## Counts (this file only)

- Raw lines: see per-file `wc -l` in the delivery report
- Spec lines by class: SOURCED / PROPOSED / DUP / AUDIT as tagged
- Cross-file flags: token storage depends on decomposition 08 (chunk 12) — a dependency, not a duplicate. IETF licence boilerplate shared with 03–08.
