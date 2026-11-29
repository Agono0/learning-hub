> Bro approved-research delivery (7 approved URLs only, all consumed). Raw credit only, no unique-feature credit. RFC parts are own-word summaries, reuse conditions unresolved. Not independently tested. Request logs kept. Data only.

# Chunk 22: HTTP 304 revalidation, freshness lifetime and cache reuse (v3)

Research chunk for question Q2. The seven exact content URLs listed in `17-prefetch-ledger-v2.md` were approved for retrieval at 01:59:52 EET on 2026-11-29, and that approval was reconfirmed at 02:00:02 EET; ledger v4 (`19-prefetch-ledger-v4.md`) then narrowed this question, which is the scope used below. The two pages here are the HTTP entries in that approved list. Retrieval stayed inside those exact URLs: no search, no follow-on links, no other pages on the domain. This file grants no access; it records only what was read. Retrieved 2026-11-29, summarized in my own words with no verbatim reuse.

Scope, following the narrowed HTTP question recorded in ledger v4: only what chunk 10 and 06-decomp-10 do not hold, namely 304 revalidation, freshness lifetime computation, and the headers that decide whether a stored response may be reused. Validator comparison, If-Match, 412, If-None-Match matching rules, the lost-update problem and the token model are excluded as already held in those files.

Parent IDs here are a citation scheme, the stable IDs each bullet carries so a later file can reference it: `S-22-304`, `S-22-UPDATE`, `S-22-FRESH`, `S-22-VARY`, `S-22-P1`.

## 0. What this version corrects

- v3 changes wording only: the opening statement is now a neutral access statement, and internal routing wording is removed. No sourced claim, gap or count changed.
- v1's section 3 restated validator comparison and If-None-Match matching rules that chunk 10 and 06-decomp-10 already hold. Those bullets are removed; the section is now only the framing needed to read the 304 material, and the excluded primitives are named once.
- v1's gap note said section 4.3.4 of the caching specification was "not read directly" while its own section 6 used 4.3.4 content. The read scope is now settled: 4.3.4 was in the plain fetch of RFC 9111 before the cut, and was extracted again in the browser session at 02:00:32. It is read, and the unread remainder starts later in the document.
- v1 said both RFCs were "truncated at 50,064 bytes" without saying where each cut fell, which made the gap list unusable. Section 2 gives the cut point and the read sections for each page.
- Nothing was refetched for v2 or v3. Every correction comes from the two fetch texts and the extraction results already held.

## 1. Request log (EET), reconciled

| Time     | URL                                        | Result                                                                          |
| -------- | ------------------------------------------ | ------------------------------------------------------------------------------- |
| 02:00:14 | https://www.rfc-editor.org/rfc/rfc9110.txt | Plain fetch, cut at 50,064 bytes, inside section 4.2.3                          |
| 02:00:14 | https://www.rfc-editor.org/rfc/rfc9111.txt | Plain fetch, cut at 50,064 bytes, inside section 5.2.1.4                        |
| 02:00:24 | https://www.rfc-editor.org/rfc/rfc9110.txt | Same URL in the browser session; sections 13 and 15.4.5 extracted               |
| 02:00:32 | https://www.rfc-editor.org/rfc/rfc9111.txt | Same URL in the browser session; sections 4.1, 4.2.1, 4.2.2 and 4.3.4 extracted |

No other requests, no follow-on links, no search.

## 2. Read scope, exactly

- `[S-22-304] [S]` RFC 9110, held from the start through part of section 4.2.3 on URI normalization, then sections 13 and 15.4.5 from the browser extraction. Not read: sections 5 to 12, section 14, section 15 except 15.4.5, section 16 onward, and the appendices.
- `[S-22-304] [S]` RFC 9111, held from the start through part of section 5.2.1.4, which includes sections 4.1, 4.2.1, 4.2.2, 4.3.4 and 4.3.5, and the same sections 4.1, 4.2.1, 4.2.2 and 4.3.4 were extracted again in the browser session. Not read: the remainder of section 5 including the response directives after the request directives, section 6, section 7, and the appendices.

## 3. Reuse conditions

- `[U]` Unresolved. The per-document notice is the only licence text I hold, and the IETF Trust Legal Provisions page was read only at summary level (https://trustee.ietf.org/license-info, 01:58:05 EET), where the grant clauses themselves are not quoted. I therefore summarize and do not reuse text verbatim, and I make no reuse claim.

## 4. Coverage against the type matrix

| Type                      | Coverage in this chunk                                                                                |
| ------------------------- | ----------------------------------------------------------------------------------------------------- |
| 3 offline                 | Partial. Cache freshness and reuse conditions for stored responses.                                   |
| 13 product bilingual/i18n | Partial. Only the Vary keying point, which bears on serving Arabic and English variants from one URL. |
| All other types           | Not addressed by this chunk.                                                                          |

## 5. What a 304 response carries

- `[S-22-304] [S]` 304 means the conditional GET or HEAD would have produced 200 had the condition not failed, and the server is directing the client to use its stored representation as if it were the body of a 200.
- `[S-22-304] [S]` On a 304 the server MUST generate any of these fields it would have sent in a 200: Content-Location, Date, ETag, Vary, Cache-Control and Expires.
- `[S-22-304] [S]` Other representation metadata SHOULD NOT be sent, except where it exists to guide cache updates, for example Last-Modified when there is no ETag.
- `[S-22-304] [S]` A 304 ends at the end of the header section and cannot carry content or trailers.
- `[S-22-304] [S]` A proxy SHOULD forward a 304 to the originating client when the conditional request came from that client.
- `[S-22-304] [S]` How a cache applies a 304 to its stored responses is defined in section 4.3.4 of the caching specification, which is summarized next.
- `[U]` The validator comparison rules that decide whether a 304 is generated at all are held in chunk 10 and 06-decomp-10 and are deliberately not restated here.

## 6. How a cache applies a 304 to what it stores

- `[S-22-UPDATE] [S]` On a 304 the cache first identifies the stored responses that could have been chosen for that request: those meeting the reuse requirements except the last one, meaning freshness, ability to be served stale, or having just been validated is not required for a response to enter this initial set.
- `[S-22-UPDATE] [S]` That set is then filtered by the first matching rule. If the new response carries one or more strong validators, each identifies a selected representation, and every stored response in the initial set with one of those same strong validators is identified for update. If none of the initial set carries one of them, the cache MUST NOT use the new response to update any stored response.
- `[S-22-UPDATE] [S]` If the new response carries no strong validator but does carry a weak validator that corresponds to a stored response in the initial set, the most recent of those matching stored responses is identified for update.
- `[S-22-UPDATE] [U]` The third rule, for a response carrying no validator at all, was cut off in the held text at the point where it describes the single-response case. I do not state its outcome.
- `[S-22-UPDATE] [S]` This is why a 304 is not simply "keep the body": the cache has to decide which of possibly several stored variants the 304 refreshes, and it may refuse to update anything.

## 7. Freshness lifetime

- `[S-22-FRESH] [S]` Freshness lifetime is computed by the first matching rule: shared cache with `s-maxage` uses that value; otherwise `max-age`; otherwise `Expires` minus the `Date` value, using receipt time when Date is absent; otherwise no explicit expiry exists and a heuristic may apply.
- `[S-22-FRESH] [S]` The calculation deliberately uses the origin's clock where possible, to reduce skew.
- `[S-22-FRESH] [S]` With duplicate values for a directive, either use the first occurrence or treat the response as stale; with conflicting directives such as max-age plus no-cache, honour the most restrictive; invalid freshness information, such as a non-integer max-age, should be treated as stale.
- `[S-22-FRESH] [S]` A cache MAY assign a heuristic expiry when no explicit one exists, and this specification imposes only worst-case constraints rather than a specific algorithm.
- `[S-22-FRESH] [S]` A cache MUST NOT use heuristics when an explicit expiry is present, and heuristics apply only to status codes defined as heuristically cacheable or to responses explicitly marked cacheable.
- `[S-22-FRESH] [S]` The specification notes that status codes previously called "cacheable by default" are the ones now called heuristically cacheable.

## 8. Which stored response may be reused: Vary

- `[S-22-VARY] [S]` When a stored response carries a Vary field, a cache MUST NOT use it without revalidation unless all request header fields named by Vary match those of the original request.
- `[S-22-VARY] [S]` Two requests match if the first can be transformed into the second by adding or removing whitespace where the syntax allows, by combining repeated field lines with the same name, or by normalizing both values in a way known to have identical semantics, such as reordering values where order is not significant or case-normalizing case-insensitive values.
- `[S-22-VARY] [S]` A nominated field absent from one request can only match another request where it is also absent.
- `[S-22-VARY] [S]` A stored response whose Vary value contains `*` always fails to match, so it is never reused without revalidation.
- `[S-22-VARY] [S]` When several stored responses match, the cache chooses one, and may use a ranking mechanism such as the quality values on Accept where one exists. The held text is cut off inside this rule.

## 9. Proposed place in our app, design only

- `[S-22-P1] [P]` Treat 304 as "keep the stored body, refresh the metadata", and update ETag, Date, Cache-Control and Vary from the 304, because those are exactly the fields the server must send.
- `[S-22-P1] [P]` When a 304 arrives, match it against our stored variants by strong validator first, and if none of our stored responses matches, leave them alone rather than refreshing an arbitrary one.
- `[S-22-P1] [P]` Do not infer freshness from a missing Expires; if we depend on freshness, compute it from the rules above rather than assuming the response is fresh or stale.
- `[S-22-P1] [P]` Treat a Vary-bearing response as keyed by the named request headers, so a language header difference, which matters for our Arabic and English UI, does not reuse the wrong stored body.
- `[S-22-P1] [P]` Treat a `Vary: *` response as never reusable from storage without revalidation, since the specification makes it fail every match.

Acceptance criteria, all unexecuted:

1. `[S-22-P1] [P]` A revalidation that returns 304 updates ETag and Date without discarding the stored body. Unexecuted.
2. `[S-22-P1] [P]` A 304 whose strong validator matches none of our stored variants leaves every stored variant unchanged. Unexecuted.
3. `[S-22-P1] [P]` A response with `Vary: Accept-Language` is not reused across a language switch. Unexecuted.
4. `[S-22-P1] [P]` A max-age with a non-integer value is treated as stale rather than as fresh. Unexecuted.

## 10. Gaps

- `[U]` Both pages were cut in the plain fetch, and only the sections named in section 2 were read beyond the cut. The caching specification's response directives, its section 6 and 7 material, and the HTTP semantics sections on methods, status codes other than 304 and authentication are unread.
- `[U]` The third matching rule in 4.3.4 and the tail of the Vary selection rule are cut off in the held text, as noted above.
- `[U]` No client or server was run; nothing here is a test result.
- `[U]` Reuse conditions unresolved, as stated in section 3.

## 11. Counts

- Pages read: 2, both in part. Sections read are listed in section 2; neither document was read end to end.
- Line count: the file's own `wc -l` count is reported alongside it.
