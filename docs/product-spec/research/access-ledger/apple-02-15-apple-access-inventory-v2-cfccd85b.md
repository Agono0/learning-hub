> ZERO CREDIT Apple inventory from bro, review only.

# Apple access inventory (v2) — developer.apple.com, held records only

No new retrieval. Everything below is from records already held in this lane. Times are EET, 2026-11-29. support.apple.com: zero requests, ever.

## 1. What was checked, and when

| Check      | Domain                          | Time                                              | Result                                                                                                                                                                                                                            |
| ---------- | ------------------------------- | ------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| robots.txt | developer.apple.com             | 01:42 EET, before any Apple content request       | Retrieved. Disallows `/cgi-bin/`, `/click/`, `/documentation/dataformats/`, `/reference/`, `/search/`, `/survey/`, `/temp/` and forum-internal paths. No disallowed path was requested.                                           |
| terms      | developer.apple.com (`/terms/`) | 01:43 EET, before the first Apple content request | Retrieved. The page is an index of developer agreements (Program License Agreement and others). No documentation-reuse clause was captured from it, and no documentation-level terms text was read before content requests began. |

Sequence: robots.txt was retrieved at 01:42 EET, the /terms/ index at 01:43 EET before the first content request, and content after that.

Two separate findings, neither of which is a compliance ruling:

1. Access-process gap: the terms check was made at index level only. The page retrieved is a list of developer agreements, so no documentation-level terms text was read before content requests began.
2. Licence status: unknown. No documentation-reuse clause was captured, so the licence for Apple documentation text is "license unknown / source availability not verified".

## 2. Every Apple URL requested

| #   | URL                                                                                                            | Time (EET) | Purpose                                      | Result                                                                        |
| --- | -------------------------------------------------------------------------------------------------------------- | ---------- | -------------------------------------------- | ----------------------------------------------------------------------------- |
| 1   | https://developer.apple.com/robots.txt                                                                         | 01:42      | robots check                                 | Retrieved, rules recorded                                                     |
| 2   | https://developer.apple.com/terms/                                                                             | 01:43      | terms check                                  | Agreements index; no reuse clause captured                                    |
| 3   | https://developer.apple.com/documentation/technotes/tn3179-understanding-local-network-privacy                 | 01:43:43   | local network privacy technote, for chunk 08 | Retrieved in full text, 692 lines of fetched text                             |
| 4   | https://developer.apple.com/documentation/multipeerconnectivity                                                | 01:43:54   | Multipeer Connectivity API index, chunk 08   | Retrieved, thin index page                                                    |
| 5   | https://developer.apple.com/documentation/network/nwbrowser                                                    | 01:44:59   | NWBrowser API page, chunk 09                 | Retrieved, 6 lines only (client-rendered page)                                |
| 6   | https://developer.apple.com/tutorials/data/documentation/network/nwbrowser.json                                | 01:44:59   | structured form of the same page             | Retrieved, 20,887 bytes                                                       |
| 7   | https://developer.apple.com/documentation/multipeerconnectivity/mcsession                                      | 01:44:59   | MCSession API page, chunk 09                 | Retrieved, 6 lines only (client-rendered page)                                |
| 8   | https://developer.apple.com/tutorials/data/documentation/multipeerconnectivity/mcsession.json                  | 01:44:59   | structured form of the same page             | Retrieved but truncated at 50,160 bytes, so only part of the document is held |
| 9   | https://developer.apple.com/tutorials/data/documentation/network/nwbrowser/state.json                          | 01:45:08   | state enum for NWBrowser                     | Failed, not found (CRAWL_NOT_FOUND); no content held                          |
| 10  | https://developer.apple.com/documentation/security/restricting-keychain-item-accessibility                     | 01:47:05   | keychain accessibility article, for chunk 12 | Retrieved in full text, 193 lines of fetched text                             |
| 11  | https://developer.apple.com/tutorials/data/documentation/security/restricting-keychain-item-accessibility.json | 01:47:05   | structured form of the same article          | Retrieved, 26,712 bytes                                                       |

Count: 11 requests to developer.apple.com, of which 9 returned content and 2 were the robots and terms pages; 1 content request failed. Zero requests to support.apple.com.

## 3. Where the Apple material was used

| File                            | Apple content used                                                                                                                                                                                                                                                          |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 08-local-discovery-sync.md      | TN3179 only (privilege states, per-operation access table, plist keys, entitlement, iOS and macOS specifics), plus the Multipeer note. Section 2 records Apple as "license unknown / source availability not verified" and says the material is summarized, not reproduced. |
| 09-local-discovery-lifecycle.md | NWBrowser API surface only, with state case names marked unknown because the state page failed.                                                                                                                                                                             |
| 12-platform-secret-storage.md   | Keychain accessibility article only, summarized, with Apple marked licence unknown.                                                                                                                                                                                         |

No Apple text is quoted at length in any file. No Apple-derived material was used in chunks 10, 11, 13 or 14.

## 4. Consequence

- All Apple retrieval stops now, at developer.apple.com and support.apple.com, pending the peer's access review.
- No refetch to fill any inventory gap. The truncated MCSession document and the failed NWBrowser state page stay as they are.
- Nothing in the three files above is offered as cleared. If the review rules against, mark the Apple sections in 08, 09 and 12 quarantined with their provenance intact, and I will do that on instruction.

## 5. Counts

- New requests made to produce this file: none.
- Line count: reported in the delivery message from the file's own `wc -l`.
