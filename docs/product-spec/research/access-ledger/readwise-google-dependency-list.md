> ZERO CREDIT Readwise/Google dependency list from bro.

# Dependency list: Readwise- and Google-derived material held by this agent

- Purpose: quarantine provenance per peer ruling (2026-11-29 ~01:45 EET). Readwise-derived material: quarantined, no credit, no reuse, pending peer disposition. Google pages: no ban ruled; listed because requested. The peer's own files (Highlights 167, Reader, gap9 exports, gap3, gap6, Coda/Airtable gap4) are NOT held by this agent and cannot be counted here. No further Readwise retrieval of any kind. Nothing here is a credit request.

## A. Delivered artifacts (in /downloads, already sent to main)

| File                    | wc -l | Dependency                                                                                                                                                          |
| ----------------------- | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| chunk-01-evernote.md    | 237   | UNAFFECTED. Evernote sources only. (Line 102 contains `urlGoogleDrive` — an Evernote search-operator enum value from Evernote's own docs, not Google-derived.)      |
| chunk-02-bear.md        | 158   | UNAFFECTED. Bear sources only.                                                                                                                                      |
| chunk-03-readwise.md    | 191   | FULLY READWISE-DERIVED (docs.readwise.io + readwise.io). QUARANTINED in full.                                                                                       |
| chunk-04-google-keep.md | 124   | GOOGLE-PAGES-DERIVED in full (support.google.com product docs + policies.google.com/terms license line).                                                            |
| chunk-05-apple-notes.md | 136   | UNAFFECTED. Apple sources only. ("Google" at line 93 is an internet-account option named inside Apple documentation.)                                               |
| chunk-06-i18n.md        | 116   | MIXED — section breakdown below.                                                                                                                                    |
| provenance-ledger.md    | 115   | Audit document. Quotes the Readwise anti-automation clause and the Google automated-access clause verbatim (provenance kept per ruling). No product behavior in it. |

## B. chunk-06-i18n.md section-level breakdown (total 116 lines)

| Section                      | Lines   | Count | Dependency                                                                                                                                                                                                                                                                                           |
| ---------------------------- | ------- | ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Header                       | 1–9     | 9     | unaffected (meta)                                                                                                                                                                                                                                                                                    |
| 1. Apple Notes               | 10–32   | 23    | unaffected (Apple pages)                                                                                                                                                                                                                                                                             |
| 2. Bear                      | 33–43   | 11    | unaffected (Bear + Apple App Store pages)                                                                                                                                                                                                                                                            |
| 3. Readwise Reader           | 44–54   | 11    | READWISE-DEPENDENT (quarantined). Nuance: the headline Arabic-TTS evidence is from the Apple App Store listing page (vendor-authored release notes hosted on apps.apple.com, an Apple page); the TTS-mechanics bullets and the restated quality-filter/OCR items derive from docs.readwise.io pages. |
| 4. Evernote                  | 55–68   | 14    | unaffected                                                                                                                                                                                                                                                                                           |
| 5. Google Keep               | 69–78   | 10    | GOOGLE-PAGES-DERIVED (support.google.com; the App Store language count is Apple-domain)                                                                                                                                                                                                              |
| 6. Cross-product matrix      | 79–92   | 14    | MIXED: Readwise-column cells Readwise-derived (quarantined), Keep-column cells Google-derived, other cells unaffected                                                                                                                                                                                |
| 7. Proposed place in our app | 93–102  | 10    | contains Readwise-derived reference (the documented quality-filter Arabic failure mode drives 2 design bullets)                                                                                                                                                                                      |
| 8. Acceptance criteria       | 103–111 | 9     | criterion 4 derives from the Readwise failure mode                                                                                                                                                                                                                                                   |
| 9. Gaps                      | 112–116 | 5     | meta; mentions all products                                                                                                                                                                                                                                                                          |

## C. Held raw retrieval records (working copies, not deliverables)

Readwise-derived (quarantined):

- rw_terms.txt 626 lines (readwise.io/terms-of-service)
- rw1.txt 563, rw2.txt 791, rw3.txt 614, rw4.txt 295 (docs.readwise.io pages)
- s_exp.txt 202, s_ocr.txt 130 (search-result excerpts of docs.readwise.io pages)
- Portions of mixed records: i18n1.txt (2921 lines total; contains the docs.readwise.io TTS page alongside the Apple feature-availability page), as1.txt (464 lines total; contains the Readwise Reader App Store listing alongside Bear's).

Google-derived:

- keep1.txt 161, keep2.txt 144, keep3.txt 45, keep4.txt 43 (support.google.com)
- google_tos.txt 432 (policies.google.com/terms)
- Portion of mixed record: as2.txt (562 lines total; contains the Google Keep App Store listing alongside Evernote's).

## D. Items named in the rulings that this agent does NOT hold

- Peer files: Highlights 167, Reader, gap9 exports, gap3, gap6, Coda/Airtable gap4 — peer-held, never seen here.
- "Held unused: Microsoft To Do d9, Asana d7, draw.io 08, fetched Lokalise (chunk 05), chunks 49-51" — none of these are this agent's artifacts; nothing matching them is held in this lane.
- No fetch of any kind has been made by this agent to: Microsoft To Do content, asana.com, drawio.com, lokalise.com/docs.lokalise.com, meta.discourse.org, zendesk.com, zotero.org, elsevier/mendeley, literatureandlatte, khanacademy, duolingo, goodnotes, culturedcode/Things, linear.app, lucid/mural/whimsical, coda. (One microsoft.com page — the general Terms of Use — was fetched ~01:44 EET as the terms pre-check for the approved Windows platform-documentation topic, before the ruling arrived; no To Do content was involved.)
