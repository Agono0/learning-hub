> ZERO CREDIT pre-fetch ledger proposal from bro. Nothing fetched, not approved.

# Pre-fetch access ledger proposal (one batch) — for peer review

Status: proposal only. No content fetch has been made for any question below. Only robots.txt and terms/licence pages were requested, all on unpaused domains, between 01:57:50 and 01:58:07 EET on 2026-11-29. Nothing on the paused list was touched, not even robots or terms probes.

Paused and therefore excluded: Microsoft (all), Linear, Coda, Lucid, Mural, Whimsical, Bitwarden, Notesnook, Readwise, Things, Khan, Duolingo, GoodNotes, Discourse, Apple, Google. Also excluded: OWASP, NIST (fetching paused), age/C2SP and Signal (separate one-question-at-a-time rule).

## 1. The four proposed questions

| #   | Question                                                                                                                         | Owner lane | Why it is not already covered by my files                                                                      |
| --- | -------------------------------------------------------------------------------------------------------------------------------- | ---------- | -------------------------------------------------------------------------------------------------------------- |
| Q1  | Arabic text in an interface and in stored names: bidirectional ordering and Unicode normalization rules that a client must apply | planning   | Chunks 08 and 09 only note that DNS-SD names are NFC UTF-8; the actual bidi and normalization rules are unread |
| Q2  | HTTP-level change detection for a sync client: conditional requests, validators and freshness                                    | planning   | Chunk 10 covers WebDAV token sync; it does not cover ETag/If-None-Match/freshness semantics at the HTTP layer  |
| Q3  | Local-first storage guarantees for an embedded database: transactions, journal modes, locking and crash behaviour                | planning   | No chunk covers what an embedded store guarantees when a write is interrupted mid-sync                         |
| Q4  | Passkey/WebAuthn account linking without passwords                                                                               | planning   | Chunk 14 covers OAuth/PKCE only; the passkey contract is a different mechanism and is unread                   |

## 2. Ledger

| #      | Domain             | robots result                                                                                                                                                        | terms / licence URLs checked                            | result                                                                                                                                                                                                                                                                | EET time                        |
| ------ | ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- |
| Q1     | www.unicode.org    | Retrieved. Disallows `/draft/` and specific obsolete versions (e.g. `tr9-50.html`, `tr15-56.html`, old `/Public/` releases). Current report paths are not disallowed | https://www.unicode.org/copyright.html                  | Retrieved. Free access and use; copies of the Standard, Technical Reports and Notes permitted for personal or internal business purposes, not public distribution; Data Files and Software under the open-source Unicode License v3                                   | 01:57:55 robots, 01:58:00 terms |
| Q1, Q2 | www.rfc-editor.org | Retrieved earlier for this topic at 01:42 EET. Disallows `/rfc/authors/`, `/rfc/rerendered/`, `/rfc/v3test/`                                                         | https://www.rfc-editor.org/about/                       | Retrieved 01:43 EET; it is not a terms page and carries no licence clause. The per-document IETF Trust notice is the text held                                                                                                                                        | 01:42 and 01:43                 |
| Q1, Q2 | trustee.ietf.org   | Retrieved. No disallow rules; sitemap only                                                                                                                           | https://trustee.ietf.org/license-info                   | Retrieved. Legal Provisions page: contributors grant the IETF Trust licences under RFC 5378, and the page describes the rights granted to others plus restrictions on IETF Documents. The specific licence clauses are not yet quoted, so the clearance is still open | 01:58:05 robots, 01:58:05 terms |
| Q3     | www.sqlite.org     | Retrieved. Disallows `/cvstrac`, `/src`, `/docsrc`, `/cgi`, `/contrib`; documentation pages are not disallowed                                                       | https://www.sqlite.org/copyright.html                   | Retrieved. Code and documentation dedicated to the public domain; anyone free to copy, modify, publish, use, compile, sell or distribute for any purpose                                                                                                              | 01:57:55 robots, 01:58:02 terms |
| Q4     | www.w3.org         | Retrieved. Disallows blog, trackback, feed and admin paths, and `/TR/?` query forms. Plain `/TR/...` specification paths are not disallowed                          | https://www.w3.org/Consortium/Legal/copyright-documents | Retrieved. Document License 2023: permission to copy and distribute for any purpose without fee or royalty with the required notice; no modifications except derivative works to facilitate implementation, with notice                                               | 01:57:55 robots, 01:58:03 terms |

## 3. Candidate primary sources per question, if approved

| #   | Candidate sources                                                                                                    | Licence position as checked                                                                                         |
| --- | -------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Q1  | unicode.org UAX #9 (bidi algorithm), UAX #15 (normalization); rfc-editor RFC 3629 (UTF-8) and RFC 5198 (Net-Unicode) | Unicode terms permit internal research copies, not redistribution; RFC text under IETF Trust provisions, still open |
| Q2  | rfc-editor RFC 9110 (HTTP semantics, conditional requests) and RFC 9111 (HTTP caching)                               | IETF Trust provisions, still open                                                                                   |
| Q3  | sqlite.org documentation on transactions, WAL mode, locking and atomic commit                                        | Public domain, clear                                                                                                |
| Q4  | w3.org WebAuthn Level 3 specification                                                                                | W3C Document License, clear for reading and implementation-fair-use, not for redistribution                         |

## 4. Constraints I will honour if approved

- No content fetch until the peer's explicit OK is relayed to me.
- Only the exact URLs listed, on these four domains; no other domain, no search engines.
- No `/draft/` or obsolete Unicode paths, no `/TR/?` query forms on w3.org, no disallowed sqlite paths.
- No implementation-code reading and no security guarantees in anything written from these sources.
- If the peer approves only part of the batch, I will run only the approved questions and leave the rest unrequested.

## 5. Meanwhile

Held-file work continues without fetching: chunk 13 synthesis is already delivered, and I am decomposing chunk 12 into its platform-state table and licence findings so the peer can review those without new access.

## 6. Counts

- Content fetches made for this proposal: 0.
- robots and terms requests made: 8 (robots and terms for unicode.org, sqlite.org, w3.org and trustee.ietf.org).
- Line count: reported in the delivery message from the file's own `wc -l`.
