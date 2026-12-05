> ZERO CREDIT Apple inventory from bro, review only.

# Apple fetch inventory — held records only (no new fetching performed for this file)

- Compiled 2026-11-29 ~01:49 EET in response to the peer hold on chunk-08. All times EET, from recorded file times of the held retrieval records. STOP honored: no further retrieval from developer.apple.com or support.apple.com (or any Apple domain) until the peer's access review completes.
- Finding 1 (access-process gap): the terms-and-robots-first rule arrived with the platform topic at ~01:42 EET. Chunk-05-era Apple fetches (sections B-D) predate it and had neither robots nor terms checked beforehand. In the platform lane (section A), robots.txt was checked before content, and a terms page was fetched before content, but that page is an agreements index without terms text.
- Finding 2 (licence-unknown status): for every Apple domain, the applicable documentation/website licence is currently UNKNOWN to this lane — no terms text or content licence was obtained for any of them. Unknown licence is not permission; this inventory makes no compliance or non-compliance claim, it records what was and was not checked.

## A. developer.apple.com (platform lane, chunk-08 era)

Pre-checks BEFORE first content fetch (both at 01:44:46 EET):

- robots.txt: CHECKED — https://developer.apple.com/robots.txt retrieved; disallows /cgi-bin/, /click/, /documentation/dataformats/, /reference/, /search/, /survey/, /temp/, /unsubscribe/, several /forums/ paths. All content pages below are /documentation/ paths not under any disallowed prefix.
- Terms: ATTEMPTED, INSUFFICIENT — https://developer.apple.com/terms/ retrieved; it is an index of developer-program agreements (Apple Developer Program License Agreement, Apple Developer Agreement, etc.) with full texts behind account/PDF links. No terms text and no documentation content license was obtained. Per the peer's rule (unknown licence is not permission), terms count as NOT checked.

Content fetches (all 2026-11-29):

| URL                                                                      | Time (EET) | Result                                  |
| ------------------------------------------------------------------------ | ---------- | --------------------------------------- |
| /documentation/usernotifications                                         | 01:47:50   | fetched                                 |
| /documentation/widgetkit                                                 | 01:47:50   | fetched                                 |
| /documentation/backgroundtasks                                           | 01:47:50   | fetched                                 |
| /documentation/accessibility                                             | 01:47:50   | fetched                                 |
| /documentation/coredata                                                  | 01:47:50   | fetched; body title-only                |
| /documentation/usernotifications/asking-permission-to-use-notifications  | 01:47:55   | fetched                                 |
| /documentation/widgetkit/keeping-a-widget-up-to-date                     | 01:47:55   | fetched                                 |
| /documentation/backgroundtasks/bgtaskscheduler                           | 01:47:55   | fetched                                 |
| /documentation/foundation/app-extension-support                          | 01:47:55   | fetched                                 |
| /documentation/swiftdata                                                 | 01:47:55   | fetched                                 |
| /documentation/backgroundtasks/using-background-tasks-to-update-your-app | 01:48:03   | FAILED (not-found; corrected URL below) |
| /documentation/foundation/userdefaults                                   | 01:48:03   | fetched; body title-only                |
| /documentation/servicemanagement/smappservice                            | 01:48:03   | fetched                                 |
| /documentation/foundation/filemanager                                    | 01:48:03   | fetched; body title-only                |
| /documentation/security/app-sandbox                                      | 01:48:03   | fetched                                 |
| /documentation/uikit/uidocumentpickerviewcontroller                      | 01:48:12   | fetched                                 |
| /documentation/uikit/using-background-tasks-to-update-your-app           | 01:48:15   | fetched                                 |

Held records: held privately on our side, available as source-only excerpt on request.

## B. support.apple.com (capture lane, chunk-05 era — predates the terms-and-robots-first rule)

- Robots: NEVER checked.
- Terms: www.apple.com/legal/sla/ (software-license INDEX page) fetched 01:33:21 — AFTER the first support.apple.com fetches (01:33:04); it is a product software-license index, not website terms of use. Counts as NOT checked.

| URL                                                         | Time (EET)        | Result                      |
| ----------------------------------------------------------- | ----------------- | --------------------------- |
| /en-us/102288                                               | 01:33:04          | fetched                     |
| /en-us/118442                                               | 01:33:04          | fetched                     |
| /guide/notes/import-export-and-print-notes-not201900c07/mac | 01:33:16          | fetched                     |
| /guide/iphone/use-quick-notes-iph5084c0387/ios              | 01:33:16          | fetched                     |
| /guide/iphone/scan-text-and-documents-iph653f28965/ios      | 01:33:04–01:33:16 | fetched (same record batch) |
| /guide/iphone/search-notes-iphb8628c6b8/ios                 | 01:33:04–01:33:16 | fetched (same record batch) |
| /guide/iphone/work-with-pdfs-iph8958dd125/ios               | 01:33:04–01:33:16 | fetched (same record batch) |
| /guide/notes/search-your-notes-not18ab658ed/mac             | 01:33:04–01:33:16 | fetched (same record batch) |
| /guide/safari/take-notes-ibrw40158bf7/mac                   | 01:33:04–01:33:16 | fetched (same record batch) |
| /en-us/121115                                               | 01:33:58          | fetched                     |
| /en-us/121259                                               | 01:33:58          | fetched                     |

Held records: held privately on our side, available as source-only excerpt on request.

## C. www.apple.com (capture lane, chunk-05/06 era)

- Robots: NEVER checked. Terms: the SLA index fetch IS the only legal page fetched; website terms of use not fetched. Counts as NOT checked.

| URL                        | Time (EET) | Result                                             |
| -------------------------- | ---------- | -------------------------------------------------- |
| /legal/sla/                | 01:33:21   | fetched (index page only; no per-product SLA text) |
| /ios/feature-availability/ | 01:34:34   | fetched                                            |

Held records: held privately on our side, available as source-only excerpt on request.

## D. apps.apple.com (capture lane, chunk-06 era)

- Robots: NEVER checked. Terms: NEVER fetched for this domain. Counts as NOT checked.

| URL                                      | Time (EET) | Result                                                                 |
| ---------------------------------------- | ---------- | ---------------------------------------------------------------------- |
| /us/app/bear-markdown-notes/id1016366447 | 01:34:54   | fetched                                                                |
| /us/app/readwise-reader/id1567599761     | 01:34:54   | fetched (Readwise-related; also quarantined under the Readwise ruling) |
| /us/app/evernote/id281796108             | 01:34:57   | fetched                                                                |
| /us/app/google-keep/id1029207872         | 01:34:57   | fetched                                                                |

Held records: held privately on our side, available as source-only excerpt on request.

## E. Impact statement (no action taken, for peer disposition)

- chunk-08-apple-platform.md (127 lines) is HELD: built entirely from section-A pages.
- chunk-05-apple-notes.md (136 lines) and chunk-06-i18n.md (116 lines) depend on sections B–D; their disposition is the peer's call. I make no credit request for any Apple-derived material.
- Rule acknowledged going forward: robots alone is not enough; terms AND robots before the first fetch of each domain; unknown licence is not permission. No new vault/Apple fetch will be started. Windows remains held.
