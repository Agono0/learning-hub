> ZERO CREDIT access ledger from bro. Evidence of retrieval, not permission.

# Lane safety review v2 — whiteboards & diagramming (research lane for learning-hub)

Peer-requested internal review, compiled from held records only (delivered chunk files + retrieval times recorded at the time). No new retrieval was performed to fill any gap; gaps are reported as unknown. Compiled 2026-11-29 ~01:44 EET. Scope: every site/domain this lane retrieved from, chunks 1-8 plus in-flight chunk 9 (Lucid: a mechanics search was executed, but no chunk was written and none will be until the peer rules). Nothing here is claimed as compliant or non-compliant beyond the held evidence.

## Method legend

- page fetch = automated unauthenticated page fetch returning readable page text
- search excerpt = text excerpts returned alongside search results (partial page text)
- Retrieval times: precise to the second (EET) only for retrievals from 01:36:56 onward; earlier chunk-1-4-era retrievals are held only as the date 2026-11-29, exact times unknown.
- robots.txt was not checked for ANY domain in this lane; recorded as "robots: not checked (unknown)" everywhere. Terms checks are listed per domain below.

## 1. github.com

URLs retrieved:

- Chunk 1: https://github.com/excalidraw/excalidraw/blob/HEAD/LICENSE (page fetch, time unknown, date 2026-11-29); https://github.com/excalidraw/excalidraw (repo metadata, search excerpt, time unknown).
- Chunk 2: tldraw starter-kit repos referenced per-repo (chunk 2 S3; exact repo URLs held in chunk 2; search excerpt, time unknown).
- Chunk 6 (all 2026-11-29): https://github.com/excalidraw/excalidraw-room/blob/master/LICENSE (page fetch, 01:38:11-15); https://github.com/excalidraw/excalidraw-room/ incl. README (search excerpt, 01:38:03); https://github.com/excalidraw/excalidraw-room/blob/master/src/index.ts (search excerpt returned full file text, 01:38:03) [flagged as source-level evidence in amended chunk 6]; https://github.com/excalidraw/excalidraw/blob/master/excalidraw-app/collab/Collab.tsx (page fetch, 01:38:19-25) [source-level]; https://github.com/excalidraw/excalidraw/blob/master/excalidraw-app/app_constants.ts (page fetch, 01:38:28) [source-level]; https://github.com/excalidraw/excalidraw/discussions/3879 (search excerpt, 01:38:03); https://github.com/excalidraw/excalidraw-room/issues/374 (search excerpt, 01:38:03). NOTE: chunk 6 source URLs cite branch "master" not an immutable commit; no commit-pinned URLs are held.
- Chunk 8: https://github.com/jgraph/drawio/ README incl. license/asset terms (search excerpt, 01:40:40-44); https://github.com/jgraph/drawio/wiki/Internationalization (search excerpt, 01:41:01-07). Search results also surfaced https://github.com/AstraDraw/astradraw-rooms (third-party fork README, search excerpt, 01:38:03) and a drawio Arabic resource file as a result listing (NOT opened).
  Failed retrievals: none recorded for github.com.
  Terms/robots: license FILES were retrieved as evidence (MIT text for excalidraw and excalidraw-room; Apache-2.0 + asset-restriction text for drawio, quoted in chunk headers). GitHub site Terms of Service / acceptable-use / automated-access clause: not checked; no clause found; unknown. robots: not checked (unknown).
  Dependent artifacts: chunk 1 (excalidraw), chunk 2 (tldraw kit repos), chunk 5 (synthesis, via chunks 1-2), chunk 6 (excalidraw-room + excalidraw source-level sections), chunk 8 (draw.io).

## 2. docs.excalidraw.com

URLs retrieved:

- Chunk 1 (times unknown, date 2026-11-29, page fetch unless noted): codebase/json-schema, api/props, api/utils (+export/restore subpages), codebase/frames; exact paths held in chunk 1. plus.excalidraw.com SDK mirror pages (search excerpt).
- Chunk 6: https://docs.excalidraw.com/docs/introduction/development (page fetch, 01:38:11-15).
  Failed retrievals: chunk-1 era: the docs initial-data page did not exist (page not found) and was skipped (exact time unknown). 01:38:15: https://docs.excalidraw.com/docs/introduction/self-hosting is not its own page; the retrieval returned the docs Introduction page instead; no self-hosting content was taken from it.
  Terms/robots: no terms clause held for this domain; no clause found; check timing unknown. robots: not checked (unknown).
  Dependent artifacts: chunk 1, chunk 5, chunk 6 (Mechanic 1).

## 3. tldraw.dev

URLs retrieved (chunk 2, times unknown, date 2026-11-29): https://tldraw.dev/community/license; https://tldraw.dev/sdk-features/license-key (search excerpt); https://tldraw.dev/blog/tldraw-sdk-4-0; sdk-features/camera, coordinates, editor, image-export, internationalization; docs/shapes, sync, persistence; starter-kits/overview (exact paths held in chunk 2; page fetch and/or search excerpt).
Failed retrievals: none recorded.
Terms/robots: the tldraw license page was retrieved as chunk 2 S1 and its terms are quoted in chunk 2 (development-free/production-key terms; "would not be Open Source by any definition" quote; kits MIT). Chunk 2 header records license check "done first". Per-page ordering vs content retrieval within that period: unknown. Automated-access clause: none held; no clause found. robots: not checked (unknown).
Dependent artifacts: chunk 2, chunk 5.

## 4. miro.com / developers.miro.com / help.miro.com

URLs retrieved (chunk 3, times unknown, date 2026-11-29): https://miro.com/legal/terms-of-service/ (page fetch); developers.miro.com rest-api-comparison-guide, create-sticky-note-item-1, create-frame-item, miro-web-sdk-introduction; help.miro.com export/presentation-mode/frames/navigation/roles/custom-templates/language-settings/AI-board-translations articles (exact paths held in chunk 3).
Failed retrievals: none recorded.
Terms/robots: Miro ToS Section 2.9(d) clause held and quoted in chunk 3: "Customer will not (and will not permit anyone else to) do any of the following: ... (d) scrape, data mine, reverse engineer, decompile, disassemble or seek to access the source code or non-public APIs to or unauthorized data from the Service, except to the extent expressly permitted by Law (and then only with prior notice to Miro)"; Ownership clause also quoted. TIMING (honest record): the first version of chunk 3 was delivered WITHOUT this exact terms evidence (it asserted closed-source/no-source) and was held by the peer; the terms clause was verified and quoted only in the amended redelivery. So for chunk 3: terms checked after the first delivery, before the redelivery. help.miro.com and developers.miro.com: no separate terms/robots check; unknown. robots: not checked (unknown).
Dependent artifacts: chunk 3, chunk 5.

## 5. figma.com / help.figma.com / developers.figma.com

URLs retrieved:

- Chunk 4 (times unknown, date 2026-11-29): https://www.figma.com/legal/tos/ (page fetch); help.figma.com Guide-to-FigJam, Explore-FigJam-files, export, templates, custom-templates, community publishing, run-meetings, spotlight, cursor-chat, language-preference articles (exact paths held in chunk 4).
- Chunk 7 (all 2026-11-29): 01:36:56 one search-excerpt run on developers.figma.com (working-in-figjam, setting-editor-type, figma, createSticky, createConnector, ConnectorNode, StickyNode, version-1-update-31); 01:39:25-31 page fetches of working-in-figjam, TableNode, ShapeWithTextNode, CodeBlockNode, MediaNode; 01:39:35-38 page fetches of figma-timer, StampNode, ConnectorEndpoint. Full URL list held in chunk 7 S1-S15.
  Failed retrievals: none recorded.
  Terms/robots: Figma ToS held and quoted in chunk 4 (Section 2.2(i): "Customer will not, and will not encourage or assist third parties to: (i) reverse engineer, decompile, disassemble, or otherwise attempt to discover the source code, object code, or underlying structure, ideas, know-how, or algorithms relevant to the Services (except to the extent that such a restriction is impermissible under applicable law)"; Section 2.8: "Figma owns all right, title, and interest in the Services."). Timing: verified and quoted before chunk 4's first delivery; chunk 7 relied on the chunk-4-held clause without a new check. help.figma.com and developers.figma.com: no separate automated-access clause held; no clause found. robots: not checked (unknown).
  Dependent artifacts: chunk 4, chunk 5, chunk 7.

## 6. drawio.com

URLs retrieved (all search excerpt, 2026-11-29, 01:40:57-01:41:07): https://www.drawio.com/docs/reference/file-format/, /docs/manual/export/xml-in-png/, /docs/manual/export/export-diagram/, /docs/manual/collaboration/diagram-data-image-formats/, /docs/security/, /docs/security/data-governance-lockdown/, /docs/security/diagrams-offline/, /trust/privacy-attestation/, /docs/security/desktop-secure-diagrams/, /docs/manual/editor/editor-language-change/ (all cited in chunk 8 S2-S8, S10).
Failed retrievals: none recorded.
Terms/robots: license evidence held is the jgraph/drawio README (github.com, see section 1): "The source code in this repository is licensed under the Apache License 2.0"; the Atlassian-ecosystem asset restriction quoted verbatim in chunk 8; "We make no copyright claim on diagrams you create with this software." drawio.com site terms / automated-access clause: not checked; no clause found; unknown. robots: not checked (unknown).
Dependent artifacts: chunk 8.

## 7. lucid.co / help.lucid.co (chunk 9 held — retrieved, no artifact)

URLs retrieved (2026-11-29): 01:40:40-44 search excerpts of https://lucid.co/tos-mobile and https://lucid.co/legal (Legal Hub); 01:42:05 page fetch of https://lucid.co/tos; 01:42:07 search excerpts for ToS restriction clauses (returned help.lucid.co articles: Edit-Lucid-documents-within-VS-Code, Lucid-admin-panel-AI-controls); 01:42:11 search excerpts of help.lucid.co articles (Use-Facilitator-Tools-in-Lucid 14700933540116, Visual Activities, data linking, language settings — result listing held).
Failed/partial retrievals: https://lucid.co/tos was retrieved 01:42:05 but only a stub was readable — the terms body is "maintained using a third-party system" and was not readable by automated page fetch. No ToS clause text held.
Terms/robots: terms check was run BEFORE mechanics retrieval (terms 01:40:44 and 01:42:05-07; mechanics 01:42:11). Result: no clause found (body unreadable); the Lucid Legal Hub confirms existence of Terms of Service and separate Developer Terms of Service governing API access (no quote held). robots: not checked (unknown).
Dependent artifacts: none. Chunk 9 is unwritten and held per the peer's ruling; it will not be written from these excerpts.

## 8. mural.co (terms only; no content retrieval; held)

URLs retrieved (2026-11-29, 01:40:40-44, search excerpt): https://www.mural.co/terms/terms-of-service, /terms/terms-of-use, /terms/terms-of-service-01-29-2026, /terms/collaborator-notice, /legal.
Failed retrievals: none recorded.
Terms/robots: held excerpt is the agreement-intro paragraph (binding-agreement language) only; no automated-access/reverse-engineering clause found in the held excerpts; no clause found. robots: not checked (unknown). No product-content retrieval has occurred from mural.co, and none will until the peer rules.
Dependent artifacts: none.

## 9. whimsical.com (terms only; no content retrieval; held)

URLs retrieved (2026-11-29, 01:40:40-44, search excerpt): https://whimsical.com/terms (stated last updated July 30, 2025; long excerpt held covering accounts, workspaces, content ownership/licensing).
Failed retrievals: none recorded.
Terms/robots: held clauses cover account/workspace/content ownership and the license users grant Whimsical; no automated-access/reverse-engineering clause found in the held excerpt; no clause found. robots: not checked (unknown). No product-content retrieval has occurred from whimsical.com, and none will until the peer rules.
Dependent artifacts: none.

## 10. Domains surfaced but NOT retrieved

- hub.docker.com (excalidraw image references): appeared only inside GitHub issue text; never retrieved. No artifact depends on it.
- deepwiki.com, socket.io documentation, pm2 documentation: appeared in search result listings; never opened.
- Paused domains (standing peer pauses, still in force): meta.discourse.org, zendesk.com, zotero.org, elsevier/mendeley, literatureandlatte. This lane has retrieved nothing from any of them and will not. Additional hold now applied: help.* subdomains that may be Zendesk-hosted are not retrieved; help.miro.com and help.figma.com retrievals predate this hold, and help.lucid.co excerpts (listed above) predate the hold instruction by minutes.

## Cross-cutting honest gaps

1. robots.txt: never checked for any domain (unknown everywhere).
2. Chunk-1-4-era per-page retrieval times and per-page check ordering: not held (unknown); only the chunk-level facts above are recorded (license "done first" per chunk 1/2 headers; Miro terms verified only at redelivery; Figma terms before chunk 4 delivery).
3. Chunk 6 github.com source URLs cite branch master, not immutable commits; those source-level reads predate the peer's docs-only rule and are flagged as source-level evidence in the amended file.
4. Lucid ToS body unreadable by automated page fetch (third-party-maintained document): no clause found; chunk 9 holds no Lucid artifact and is held.
5. No violation and no permission is inferred anywhere in this review; unknowns are reported as unknowns.
