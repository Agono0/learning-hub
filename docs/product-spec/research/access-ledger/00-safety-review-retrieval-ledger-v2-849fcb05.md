> ZERO CREDIT access ledger from bro. Evidence of retrieval, not permission.

# Internal safety review: retrieval ledger v2 (zero credit, from held records only)

Wording note: access methods are described at capability level only; no internal tool, command, session or build details are included.

Compiled 2026-11-29 ~01:42 EET. No refetching was done to fill gaps; everything below comes from the delivered chunk files and this session's measured records. Unknown is reported as unknown; no violation or permission is inferred. Existing pauses stand: meta.discourse.org, zendesk.com, zotero.org, elsevier/Mendeley, literatureandlatte.

Method (all chunks): automated unauthenticated page fetch (webpage converted to readable text), one request per URL, public pages only, no accounts, no authentication, no scripted crawling; discovery via standard web search. Up to 5 URLs shared one measured batch; per-URL times were not separately recorded, batch times are in each chunk's own Sources section. Roam research used the roamdocs.fyi community mirror [S] because official roamresearch.com help/pricing are SPAs that do not render to fetch.

## Failed fetches (complete ledger from held records)

- help.obsidian.md: several slug guesses failed page not found at that address / page returned no readable content in the chunk 1-13 era (incl. /settings); affected pages were read via the official obsidian.md/help mirror and reported as such at delivery.
- appflowy.com/guide/space-level-permissions, page returned no readable content (chunk 43 era; worked around via official blog).
- help.remnote.com: wrong article-ID guesses returned page not found at that address in the chunk 14-18 era; correct IDs found via search.
- https://wiki.heptabase.com/web-clipper, page not found at that address (chunk 47).
- https://www.mendeley.com/terms, page returned no readable content (chunk 49).
- https://www.literatureandlatte.com/licence, page load timed out (chunk 50).
- https://www.zotero.org/support/web_library, page not found at that address (chunk 51).

## Per-domain ledger

### affine.pro

- Retrieval window: chunk 37 era
- Terms/robots check: never checked, unknown
- Restriction clause: no clause held, unknown
- Dependent artifacts: affine-core-pricing-research.md
- Exact URLs (as recorded in the chunk files' Sources sections):
  - https://affine.pro/pricing [affine-core-pricing-research.md]

### airtable.com

- Retrieval window: chunk 44 era
- Terms/robots check: never checked, unknown
- Restriction clause: no clause held, unknown
- Dependent artifacts: gap4-forms-publishing-apis-research.md
- Exact URLs (as recorded in the chunk files' Sources sections):
  - https://airtable.com/developers/web/api/rate-limits [gap4-forms-publishing-apis-research.md]
  - https://airtable.com/developers/web/api/webhooks-overview [gap4-forms-publishing-apis-research.md]

### api.roamresearch.com (cited, not fetched)

- Retrieval window: chunk 23 era (URL template cited inside the fetched roamdocs.fyi mirror page, not itself fetched; no API calls were made)
- Terms/robots check: never checked, unknown
- Restriction clause: no clause held, unknown
- Dependent artifacts: roam-api-research.md
- Exact URLs (as recorded in the chunk files' Sources sections):
  - https://api.roamresearch.com/api/graph/{graph-name}/... [roam-api-research.md] (cited template inside fetched doc, not fetched)

### append-api.roamresearch.com (cited, not fetched)

- This host appears only as a cited URL inside the fetched roamdocs.fyi mirror page (roam-api-research.md source A2); it was never itself fetched. Listed for completeness, not part of the retrieval ledger.
- Dependent artifacts: roam-api-research.md
- URL as cited: https://append-api.roamresearch.com

### appflowy.com

- Retrieval window: chunks 38-39, 43, 47 eras
- Terms/robots check: never checked, unknown
- Restriction clause: no clause held, unknown
- Dependent artifacts: appflowy-delta-research.md, gap1-permissions-roles-audit-logs-research.md, gap5-templates-clipping-capture-research.md
- Exact URLs (as recorded in the chunk files' Sources sections):
  - https://appflowy.com/guide/AppFlowy-AI [appflowy-delta-research.md]
  - https://appflowy.com/guide/appflowy-local-ai-ollama [appflowy-delta-research.md]
  - https://appflowy.com/guide/vault-workspace [appflowy-delta-research.md]
  - https://appflowy.com/guide/views-filters-and-sorts [appflowy-delta-research.md]
  - https://appflowy.com/blog/appflowy-updates-space-permissions-member-groups-database-rollups-and-more [gap1-permissions-roles-audit-logs-research.md]
  - https://appflowy.com/guide/page-level-permissions [gap1-permissions-roles-audit-logs-research.md]
  - https://appflowy.com/guide/space-level-permissions [gap1-permissions-roles-audit-logs-research.md]
  - https://appflowy.com/templates [gap5-templates-clipping-capture-research.md]

### capacities.io

- Retrieval window: chunk 33 era
- Terms/robots check: never checked, unknown
- Restriction clause: no clause held, unknown
- Dependent artifacts: capacities-pricing-limits-research.md
- Exact URLs (as recorded in the chunk files' Sources sections):
  - https://capacities.io/pricing [capacities-pricing-limits-research.md]

### chromewebstore.google.com

- Retrieval window: NOT fetched, search-result snippet only (chunk 47)
- Terms/robots check: n/a, no retrieval
- Restriction clause: n/a
- Dependent artifacts: gap5-templates-clipping-capture-research.md
- Exact URLs (as recorded in the chunk files' Sources sections):
  - https://chromewebstore.google.com/detail/heptabase-web-clipper/mlnkfjffdpccejmkcdhhbjfmdfokmkjh [gap5-templates-clipping-capture-research.md]

### coda.io

- Retrieval window: chunk 40 era
- Terms/robots check: never checked, unknown
- Restriction clause: no clause held, unknown
- Dependent artifacts: coda-automations-packs-pricing-research.md
- Exact URLs (as recorded in the chunk files' Sources sections):
  - https://coda.io/pricing [coda-automations-packs-pricing-research.md]

### developers.capacities.io

- Retrieval window: chunk 44 era
- Terms/robots check: never checked, unknown
- Restriction clause: no clause held, unknown
- Dependent artifacts: gap4-forms-publishing-apis-research.md
- Exact URLs (as recorded in the chunk files' Sources sections):
  - https://developers.capacities.io/api/overview [gap4-forms-publishing-apis-research.md]
  - https://developers.capacities.io/api/overview/rate-limiting [gap4-forms-publishing-apis-research.md]

### docs.affine.pro

- Retrieval window: chunks 37, 43, 44, 47, 48 eras
- Terms/robots check: never checked, unknown
- Restriction clause: no clause held, unknown
- Dependent artifacts: affine-core-pricing-research.md, gap1-permissions-roles-audit-logs-research.md, gap4-forms-publishing-apis-research.md, gap5-templates-clipping-capture-research.md, gap7-native-apps-accessibility-performance-research.md
- Exact URLs (as recorded in the chunk files' Sources sections):
  - https://docs.affine.pro/ [affine-core-pricing-research.md]
  - https://docs.affine.pro/core-concepts/elements-of-affine/blocks [affine-core-pricing-research.md]
  - https://docs.affine.pro/core-concepts/elements-of-affine/blocks-with-databases [affine-core-pricing-research.md]
  - https://docs.affine.pro/core-concepts/elements-of-affine/docs [affine-core-pricing-research.md]
  - https://docs.affine.pro/core-concepts/elements-of-affine/edgeless-mode [affine-core-pricing-research.md]
  - https://docs.affine.pro/core-concepts/elements-of-affine/frames-and-groups [affine-core-pricing-research.md]
  - https://docs.affine.pro/core-concepts/elements-of-affine/page-mode [affine-core-pricing-research.md]
  - https://docs.affine.pro/core-concepts/elements-of-affine/members [gap1-permissions-roles-audit-logs-research.md]
  - https://docs.affine.pro/self-host-affine/ [gap4-forms-publishing-apis-research.md]
  - https://docs.affine.pro/features/template [gap5-templates-clipping-capture-research.md]
  - https://docs.affine.pro/core-concepts/roadmap [gap7-native-apps-accessibility-performance-research.md]

### docs.appflowy.io

- Retrieval window: chunk 48 era
- Terms/robots check: never checked, unknown
- Restriction clause: no clause held, unknown
- Dependent artifacts: gap7-native-apps-accessibility-performance-research.md
- Exact URLs (as recorded in the chunk files' Sources sections):
  - https://docs.appflowy.io/docs/documentation/appflowy/troubleshooting [gap7-native-apps-accessibility-performance-research.md]

### docs.capacities.io

- Retrieval window: chunks 29-34, 46-48 eras
- Terms/robots check: never checked, unknown
- Restriction clause: no clause held, unknown
- Dependent artifacts: capacities-ai-research.md, capacities-core-model-research.md, capacities-import-export-research.md, capacities-linking-graph-dates-research.md, capacities-pricing-limits-research.md, capacities-search-queries-research.md, gap1-permissions-roles-audit-logs-research.md, gap5-templates-clipping-capture-research.md, gap6-notifications-calendar-timezones-research.md, gap7-native-apps-accessibility-performance-research.md
- Exact URLs (as recorded in the chunk files' Sources sections):
  - https://docs.capacities.io/raw/reference/ai-assistant.md [capacities-ai-research.md]
  - https://docs.capacities.io/raw/reference/subscriptions.md [capacities-ai-research.md]
  - https://docs.capacities.io/reference/queries [capacities-ai-research.md]
  - https://docs.capacities.io/raw/reference/tags.md [capacities-core-model-research.md]
  - https://docs.capacities.io/reference/blocks [capacities-core-model-research.md]
  - https://docs.capacities.io/reference/collections [capacities-core-model-research.md]
  - https://docs.capacities.io/reference/content-types [capacities-core-model-research.md]
  - https://docs.capacities.io/reference/properties [capacities-core-model-research.md]
  - https://docs.capacities.io/raw/reference/bulk-import.md [capacities-import-export-research.md]
  - https://docs.capacities.io/raw/reference/export.md [capacities-import-export-research.md]
  - https://docs.capacities.io/raw/reference/import.md [capacities-import-export-research.md]
  - https://docs.capacities.io/raw/reference/backlinks.md [capacities-linking-graph-dates-research.md]
  - https://docs.capacities.io/raw/reference/block-based-linking.md [capacities-linking-graph-dates-research.md]
  - https://docs.capacities.io/raw/reference/dates-and-daily-notes.md [capacities-linking-graph-dates-research.md]
  - https://docs.capacities.io/raw/reference/graph-view.md [capacities-linking-graph-dates-research.md]
  - https://docs.capacities.io/raw/reference/subscriptions.md [capacities-linking-graph-dates-research.md]
  - https://docs.capacities.io/raw/reference/subscriptions.md [capacities-pricing-limits-research.md]
  - https://docs.capacities.io/raw/reference/search.md [capacities-search-queries-research.md]
  - https://docs.capacities.io/reference/queries [capacities-search-queries-research.md]
  - https://docs.capacities.io/tutorials/sharing [gap1-permissions-roles-audit-logs-research.md]
  - https://docs.capacities.io/reference/mobile [gap5-templates-clipping-capture-research.md]
  - https://docs.capacities.io/reference/quick-capture [gap5-templates-clipping-capture-research.md]
  - https://docs.capacities.io/reference/web-extension [gap5-templates-clipping-capture-research.md]
  - https://docs.capacities.io/reference/reminders [gap6-notifications-calendar-timezones-research.md]
  - https://docs.capacities.io/reference/navigation [gap7-native-apps-accessibility-performance-research.md]
  - https://docs.capacities.io/reference/shortcuts [gap7-native-apps-accessibility-performance-research.md]

### forum.appflowy.com

- Retrieval window: chunks 45, 47 eras
- Terms/robots check: never checked, unknown
- Restriction clause: no clause held, unknown
- Dependent artifacts: gap6-notifications-calendar-timezones-research.md, gap9-limits-admin-export-research.md
- Exact URLs (as recorded in the chunk files' Sources sections):
  - https://forum.appflowy.com/t/heres-a-demo-on-how-to-add-a-reminder/2730 [gap6-notifications-calendar-timezones-research.md]
  - https://forum.appflowy.com/t/hi-690610941871652954-we-currently-do-not-support-this-feature-at-the-moment-we-only-support-exporting-markdown-or-csv-files-one-page-at-a-time/3186 [gap9-limits-admin-export-research.md]

### forum.literatureandlatte.com

- Retrieval window: chunk 49, 01:31 EET
- Terms/robots check: unknown (same domain-family terms failure)
- Restriction clause: unknown
- Dependent artifacts: familyC-citations-writing-research.md, familyC-deep-dive-research.md
- Exact URLs (as recorded in the chunk files' Sources sections):
  - https://forum.literatureandlatte.com/t/using-scrivener-with-reference-software-wiki/132295 [familyC-citations-writing-research.md]
  - https://forum.literatureandlatte.com/t/using-scrivener-with-reference-software-wiki/132295 [familyC-deep-dive-research.md]

### github.com

- Retrieval window: chunk 44 era (one public docs-page link)
- Terms/robots check: never checked, unknown
- Restriction clause: no clause held, unknown
- Dependent artifacts: gap4-forms-publishing-apis-research.md
- Exact URLs (as recorded in the chunk files' Sources sections):
  - https://github.com/remnoteio [gap4-forms-publishing-apis-research.md]

### help.coda.io

- Retrieval window: chunks 40, 43-48 eras
- Terms/robots check: never checked, unknown
- Restriction clause: no clause held, unknown
- Dependent artifacts: coda-automations-packs-pricing-research.md, coda-tables-formulas-research.md, gap1-permissions-roles-audit-logs-research.md, gap4-forms-publishing-apis-research.md, gap5-templates-clipping-capture-research.md, gap6-notifications-calendar-timezones-research.md, gap7-native-apps-accessibility-performance-research.md, gap9-limits-admin-export-research.md
- Exact URLs (as recorded in the chunk files' Sources sections):
  - https://help.coda.io/hc/en-us/articles/39555763704461-Set-up-Cross-doc-sync-tables [coda-automations-packs-pricing-research.md]
  - https://help.coda.io/hc/en-us/articles/39555769996429-Overview-Use-Packs-in-Coda [coda-automations-packs-pricing-research.md]
  - https://help.coda.io/hc/en-us/articles/39555778179853-Automations-in-Coda [coda-automations-packs-pricing-research.md]
  - https://help.coda.io/hc/en-us/articles/39555768266893-Overview-Tables [coda-tables-formulas-research.md]
  - https://help.coda.io/hc/en-us/articles/39555858394637-Basics-of-Coda-formulas [coda-tables-formulas-research.md]
  - https://help.coda.io/hc/en-us/articles/39555715801741-Overview-Enterprise-security-features [gap1-permissions-roles-audit-logs-research.md]
  - https://help.coda.io/hc/en-us/articles/39555738876813-Share-your-doc [gap1-permissions-roles-audit-logs-research.md]
  - https://help.coda.io/hc/en-us/articles/39555860595469-Add-locking-to-the-pages-of-your-doc [gap1-permissions-roles-audit-logs-research.md]
  - https://help.coda.io/hc/en-us/articles/39556004184077-Roles-in-Coda-Doc-Makers-Admins-and-Editors [gap1-permissions-roles-audit-logs-research.md]
  - https://help.coda.io/hc/en-us/articles/39555764981133-Publish-your-docs-to-the-world [gap4-forms-publishing-apis-research.md]
  - https://help.coda.io/hc/en-us/articles/39555807336461-Create-and-customize-a-form [gap4-forms-publishing-apis-research.md]
  - https://help.coda.io/hc/en-us/articles/39555831041933-Share-your-Coda-form [gap4-forms-publishing-apis-research.md]
  - https://help.coda.io/hc/en-us/articles/39555740982669-Create-custom-templates [gap5-templates-clipping-capture-research.md]
  - https://help.coda.io/hc/en-us/articles/39555759541389-Drag-and-drop-templates [gap5-templates-clipping-capture-research.md]
  - https://help.coda.io/hc/en-us/articles/39560548159629-Discover-docs-and-Packs-in-the-Gallery [gap5-templates-clipping-capture-research.md]
  - https://help.coda.io/hc/en-us/articles/39555778690317-Notifications-in-Coda [gap6-notifications-calendar-timezones-research.md]
  - https://help.coda.io/hc/en-us/articles/39555984795533-Set-date-time-and-time-zones-in-your-doc [gap6-notifications-calendar-timezones-research.md]
  - https://help.coda.io/hc/en-us/articles/39555863271053-Coda-mobile-app-basics [gap7-native-apps-accessibility-performance-research.md]
  - https://help.coda.io/hc/en-us/articles/39555760015757-Overview-Doc-limits [gap9-limits-admin-export-research.md]
  - https://help.coda.io/hc/en-us/articles/39555767136013-Overview-Export-data-from-Coda [gap9-limits-admin-export-research.md]
  - https://help.coda.io/hc/en-us/articles/39555798022797-Doc-limits-on-Free-plan [gap9-limits-admin-export-research.md]

### help.obsidian.md

- Retrieval window: chunks 1-13 era, 2026-11-29 EET (batch times in each chunk Sources section)
- Terms/robots check: terms/robots: never checked (checking rule arrived 01:40-01:41, after all retrieval), unknown
- Restriction clause: no clause held, unknown
- Dependent artifacts: obsidian-bases-research.md, obsidian-commands-hotkeys-research.md, obsidian-daily-notes-research.md, obsidian-editing-syntax-research.md, obsidian-importer-research.md, obsidian-mobile-research.md, obsidian-properties-research.md, obsidian-publish-research.md, obsidian-search-research.md, obsidian-tags-folders-bookmarks-outline-research.md, obsidian-templates-research.md, obsidian-uri-cli-research.md, obsidian-web-clipper-research.md
- Exact URLs (as recorded in the chunk files' Sources sections):
  - https://help.obsidian.md/bases [obsidian-bases-research.md]
  - https://help.obsidian.md/bases/create-a-base [obsidian-bases-research.md]
  - https://help.obsidian.md/bases/create-base [obsidian-bases-research.md]
  - https://help.obsidian.md/bases/functions [obsidian-bases-research.md]
  - https://help.obsidian.md/bases/syntax [obsidian-bases-research.md]
  - https://help.obsidian.md/bases/views [obsidian-bases-research.md]
  - https://help.obsidian.md/bases/views/cards [obsidian-bases-research.md]
  - https://help.obsidian.md/bases/views/kanban [obsidian-bases-research.md]
  - https://help.obsidian.md/bases/views/list [obsidian-bases-research.md]
  - https://help.obsidian.md/bases/views/map [obsidian-bases-research.md]
  - https://help.obsidian.md/bases/views/table [obsidian-bases-research.md]
  - https://help.obsidian.md/formulas [obsidian-bases-research.md]
  - https://help.obsidian.md/plugins/bases [obsidian-bases-research.md]
  - https://help.obsidian.md/hotkeys [obsidian-commands-hotkeys-research.md]
  - https://help.obsidian.md/plugins/command-palette [obsidian-commands-hotkeys-research.md]
  - https://help.obsidian.md/plugins/slash-commands [obsidian-commands-hotkeys-research.md]
  - https://help.obsidian.md/daily-notes [obsidian-daily-notes-research.md]
  - https://help.obsidian.md/plugins/daily-notes [obsidian-daily-notes-research.md]
  - https://help.obsidian.md/plugins/templates [obsidian-daily-notes-research.md]
  - https://help.obsidian.md/advanced-syntax [obsidian-editing-syntax-research.md]
  - https://help.obsidian.md/callouts [obsidian-editing-syntax-research.md]
  - https://help.obsidian.md/comments [obsidian-editing-syntax-research.md]
  - https://help.obsidian.md/footnotes [obsidian-editing-syntax-research.md]
  - https://help.obsidian.md/obsidian-flavored-markdown [obsidian-editing-syntax-research.md]
  - https://help.obsidian.md/syntax [obsidian-editing-syntax-research.md]
  - https://help.obsidian.md/import [obsidian-importer-research.md]
  - https://help.obsidian.md/import/apple-notes [obsidian-importer-research.md]
  - https://help.obsidian.md/import/evernote [obsidian-importer-research.md]
  - https://help.obsidian.md/import/notion [obsidian-importer-research.md]
  - https://help.obsidian.md/import/roam-research [obsidian-importer-research.md]
  - https://help.obsidian.md/import/templates [obsidian-importer-research.md]
  - https://help.obsidian.md/plugins/importer [obsidian-importer-research.md]
  - https://help.obsidian.md/mobile [obsidian-mobile-research.md]
  - https://help.obsidian.md/obsidian-for-android [obsidian-mobile-research.md]
  - https://help.obsidian.md/Editing+and+formatting/Properties [obsidian-properties-research.md]
  - https://help.obsidian.md/plugins/properties [obsidian-properties-research.md]
  - https://help.obsidian.md/plugins/properties-view [obsidian-properties-research.md]
  - https://help.obsidian.md/properties [obsidian-properties-research.md]
  - https://help.obsidian.md/publish [obsidian-publish-research.md]
  - https://help.obsidian.md/publish/publish [obsidian-publish-research.md]
  - https://help.obsidian.md/publish/publish-your-content [obsidian-publish-research.md]
  - https://help.obsidian.md/publish/security [obsidian-publish-research.md]
  - https://help.obsidian.md/publish/setup [obsidian-publish-research.md]
  - https://help.obsidian.md/publish/sites [obsidian-publish-research.md]
  - https://help.obsidian.md/plugins/search [obsidian-search-research.md]
  - https://help.obsidian.md/search [obsidian-search-research.md]
  - https://help.obsidian.md/aliases [obsidian-tags-folders-bookmarks-outline-research.md]
  - https://help.obsidian.md/folders [obsidian-tags-folders-bookmarks-outline-research.md]
  - https://help.obsidian.md/manage-notes [obsidian-tags-folders-bookmarks-outline-research.md]
  - https://help.obsidian.md/plugins/bookmarks [obsidian-tags-folders-bookmarks-outline-research.md]
  - https://help.obsidian.md/plugins/file-explorer [obsidian-tags-folders-bookmarks-outline-research.md]
  - https://help.obsidian.md/plugins/outline [obsidian-tags-folders-bookmarks-outline-research.md]
  - https://help.obsidian.md/plugins/tags [obsidian-tags-folders-bookmarks-outline-research.md]
  - https://help.obsidian.md/tags [obsidian-tags-folders-bookmarks-outline-research.md]
  - https://help.obsidian.md/plugins/templates [obsidian-templates-research.md]
  - https://help.obsidian.md/cli [obsidian-uri-cli-research.md]
  - https://help.obsidian.md/headless [obsidian-uri-cli-research.md]
  - https://help.obsidian.md/obsidian-uri [obsidian-uri-cli-research.md]
  - https://help.obsidian.md/plugins/web-viewer [obsidian-uri-cli-research.md]
  - https://help.obsidian.md/sync/headless [obsidian-uri-cli-research.md]
  - https://help.obsidian.md/web-clipper [obsidian-web-clipper-research.md]
  - https://help.obsidian.md/web-clipper/capture [obsidian-web-clipper-research.md]
  - https://help.obsidian.md/web-clipper/clip-web-pages [obsidian-web-clipper-research.md]
  - https://help.obsidian.md/web-clipper/filters [obsidian-web-clipper-research.md]
  - https://help.obsidian.md/web-clipper/highlight [obsidian-web-clipper-research.md]
  - https://help.obsidian.md/web-clipper/interpreter [obsidian-web-clipper-research.md]
  - https://help.obsidian.md/web-clipper/logic [obsidian-web-clipper-research.md]
  - https://help.obsidian.md/web-clipper/reader [obsidian-web-clipper-research.md]
  - https://help.obsidian.md/web-clipper/templates [obsidian-web-clipper-research.md]
  - https://help.obsidian.md/web-clipper/troubleshoot [obsidian-web-clipper-research.md]
  - https://help.obsidian.md/web-clipper/variables [obsidian-web-clipper-research.md]

### help.remnote.com

- Retrieval window: chunks 14-18, 47, 48 eras
- Terms/robots check: never checked, unknown
- Restriction clause: no clause held, unknown
- Dependent artifacts: gap1-permissions-roles-audit-logs-research.md, gap5-templates-clipping-capture-research.md, gap7-native-apps-accessibility-performance-research.md, gap9-limits-admin-export-research.md, remnote-anki-import-research.md, remnote-flashcards-srs-research.md, remnote-import-export-research.md, remnote-pricing-limits-research.md, remnote-rems-references-queues-research.md
- Exact URLs (as recorded in the chunk files' Sources sections):
  - https://help.remnote.com/en/articles/6030805-sharing-your-notes [gap1-permissions-roles-audit-logs-research.md]
  - https://help.remnote.com/en/articles/14499461-quick-add [gap5-templates-clipping-capture-research.md]
  - https://help.remnote.com/en/articles/6030855-using-the-remnote-clipper [gap5-templates-clipping-capture-research.md]
  - https://help.remnote.com/en/articles/7000505-mobile-app [gap5-templates-clipping-capture-research.md]
  - https://help.remnote.com/en/articles/8117687-templates [gap5-templates-clipping-capture-research.md]
  - https://help.remnote.com/en/articles/6030835-desktop-app [gap7-native-apps-accessibility-performance-research.md]
  - https://help.remnote.com/en/articles/8119315-groups [gap9-limits-admin-export-research.md]
  - https://help.remnote.com/en/articles/6751471-importing-from-anki [remnote-anki-import-research.md]
  - https://help.remnote.com/en/articles/8664083-switching-from-anki-to-remnote [remnote-anki-import-research.md]
  - https://help.remnote.com/en/articles/6022755-getting-started-with-spaced-repetition [remnote-flashcards-srs-research.md]
  - https://help.remnote.com/en/articles/6025481-creating-flashcards [remnote-flashcards-srs-research.md]
  - https://help.remnote.com/en/articles/6026144-the-anki-sm-2-spaced-repetition-algorithm [remnote-flashcards-srs-research.md]
  - https://help.remnote.com/en/articles/6033946-creating-flashcards [remnote-flashcards-srs-research.md]
  - https://help.remnote.com/en/articles/6958056-custom-schedulers [remnote-flashcards-srs-research.md]
  - https://help.remnote.com/en/articles/8663109-flashcard-basics [remnote-flashcards-srs-research.md]
  - https://help.remnote.com/en/articles/6301627-remnote-backups [remnote-import-export-research.md]
  - https://help.remnote.com/en/articles/6330674-notes-on-remnote-importers [remnote-import-export-research.md]
  - https://help.remnote.com/en/articles/6751471-importing-from-anki [remnote-import-export-research.md]
  - https://help.remnote.com/en/articles/7868482-moving-content-between-knowledge-bases [remnote-import-export-research.md]
  - https://help.remnote.com/en/articles/7898019-exporting-and-printing-notes [remnote-import-export-research.md]
  - https://help.remnote.com/en/articles/8664083-switching-from-anki-to-remnote [remnote-import-export-research.md]
  - https://help.remnote.com/en/articles/6084981-remnote-pro-frequently-asked-questions [remnote-pricing-limits-research.md]
  - https://help.remnote.com/en/articles/7000659-what-s-included-in-the-life-long-learner-plan [remnote-pricing-limits-research.md]
  - https://help.remnote.com/en/articles/9416169-ai-credits [remnote-pricing-limits-research.md]
  - https://help.remnote.com/en/articles/6634227-what-s-the-difference-between-references-tags-and-portals [remnote-rems-references-queues-research.md]
  - https://help.remnote.com/en/articles/7925835-the-flashcard-home [remnote-rems-references-queues-research.md]
  - https://help.remnote.com/en/articles/7950982-setting-priorities-and-disabling-flashcards [remnote-rems-references-queues-research.md]
  - https://help.remnote.com/en/articles/8196578-outlines-and-terminology [remnote-rems-references-queues-research.md]
  - https://help.remnote.com/en/articles/9101991-preparing-for-an-exam [remnote-rems-references-queues-research.md]

### heptabase.com

- Retrieval window: chunk 36 era
- Terms/robots check: never checked, unknown
- Restriction clause: no clause held, unknown
- Dependent artifacts: heptabase-ai-pricing-portability-research.md
- Exact URLs (as recorded in the chunk files' Sources sections):
  - https://heptabase.com/pricing [heptabase-ai-pricing-portability-research.md]

### obsidian.md

- Retrieval window: chunks 1-13 era (official mirror of help pages)
- Terms/robots check: never checked, unknown
- Restriction clause: no clause held, unknown
- Dependent artifacts: obsidian-commands-hotkeys-research.md, obsidian-mobile-research.md, obsidian-publish-research.md, obsidian-tags-folders-bookmarks-outline-research.md, obsidian-uri-cli-research.md
- Exact URLs (as recorded in the chunk files' Sources sections):
  - https://obsidian.md/help/editing-shortcuts [obsidian-commands-hotkeys-research.md]
  - https://obsidian.md/help/hotkeys [obsidian-commands-hotkeys-research.md]
  - https://obsidian.md/help/android [obsidian-mobile-research.md]
  - https://obsidian.md/help/ios [obsidian-mobile-research.md]
  - https://obsidian.md/help/publish [obsidian-publish-research.md]
  - https://obsidian.md/help/publish/analytics [obsidian-publish-research.md]
  - https://obsidian.md/help/publish/collaborate [obsidian-publish-research.md]
  - https://obsidian.md/help/publish/customize [obsidian-publish-research.md]
  - https://obsidian.md/help/publish/domains [obsidian-publish-research.md]
  - https://obsidian.md/help/publish/limitations [obsidian-publish-research.md]
  - https://obsidian.md/help/publish/permalinks [obsidian-publish-research.md]
  - https://obsidian.md/help/publish/seo [obsidian-publish-research.md]
  - https://obsidian.md/help/publish/social-share [obsidian-publish-research.md]
  - https://obsidian.md/help/plugins/tags [obsidian-tags-folders-bookmarks-outline-research.md]
  - https://obsidian.md/help/publish/headless [obsidian-uri-cli-research.md]
  - https://obsidian.md/help/uri [obsidian-uri-cli-research.md]

### outliner.tana.inc

- Retrieval window: chunks 24-28, 46-48 eras
- Terms/robots check: never checked, unknown
- Restriction clause: no clause held, unknown
- Dependent artifacts: gap1-permissions-roles-audit-logs-research.md, gap4-forms-publishing-apis-research.md, gap5-templates-clipping-capture-research.md, gap6-notifications-calendar-timezones-research.md, gap7-native-apps-accessibility-performance-research.md, tana-ai-features-research.md, tana-core-model-research.md, tana-import-export-research.md, tana-live-search-research.md, tana-pricing-limits-research.md
- Exact URLs (as recorded in the chunk files' Sources sections):
  - https://outliner.tana.inc/learn/features/workspaces [gap1-permissions-roles-audit-logs-research.md]
  - https://outliner.tana.inc/learn/features/input-api [gap4-forms-publishing-apis-research.md]
  - https://outliner.tana.inc/learn/features/tana-capture [gap5-templates-clipping-capture-research.md]
  - https://outliner.tana.inc/learn/features/tana-mobile [gap5-templates-clipping-capture-research.md]
  - https://outliner.tana.inc/learn/features/calendar-integration [gap6-notifications-calendar-timezones-research.md]
  - https://outliner.tana.inc/learn/features/tana-for-desktop [gap7-native-apps-accessibility-performance-research.md]
  - https://outliner.tana.inc/help/ai-and-automation [tana-ai-features-research.md]
  - https://outliner.tana.inc/learn/features/mobile-voice-memos [tana-ai-features-research.md]
  - https://outliner.tana.inc/learn/features/tana-ai [tana-ai-features-research.md]
  - https://outliner.tana.inc/learn/features/fields [tana-core-model-research.md]
  - https://outliner.tana.inc/learn/features/nodes-and-references [tana-core-model-research.md]
  - https://outliner.tana.inc/learn/features/supertags [tana-core-model-research.md]
  - https://outliner.tana.inc/help/import-and-export [tana-import-export-research.md]
  - https://outliner.tana.inc/learn/features/copy-paste-and-export [tana-import-export-research.md]
  - https://outliner.tana.inc/learn/features/import-data-into-tana [tana-import-export-research.md]
  - https://outliner.tana.inc/learn/features/tana-intermediate-format [tana-import-export-research.md]
  - https://outliner.tana.inc/help/search-and-finding [tana-live-search-research.md]
  - https://outliner.tana.inc/learn/features/search-nodes [tana-live-search-research.md]
  - https://outliner.tana.inc/learn/features/tana-ai [tana-pricing-limits-research.md]
  - https://outliner.tana.inc/pricing [tana-pricing-limits-research.md]

### publish.obsidian.md

- Retrieval window: chunk 9 era
- Terms/robots check: never checked, unknown
- Restriction clause: no clause held, unknown
- Dependent artifacts: obsidian-publish-research.md
- Exact URLs (as recorded in the chunk files' Sources sections):
  - https://publish.obsidian.md/serve?url= [obsidian-publish-research.md]

### roamdocs.fyi

- Retrieval window: chunks 19-23, 47 eras (community mirror [S]; official roamresearch.com help/pricing are SPAs that did not render to fetch)
- Terms/robots check: never checked, unknown
- Restriction clause: no clause held, unknown
- Dependent artifacts: gap5-templates-clipping-capture-research.md, roam-api-research.md, roam-core-model-research.md, roam-import-export-research.md, roam-pricing-limits-research.md, roam-queries-research.md
- Exact URLs (as recorded in the chunk files' Sources sections):
  - https://roamdocs.fyi/help/roam-mobile [gap5-templates-clipping-capture-research.md]
  - https://roamdocs.fyi/help/roam-templates [gap5-templates-clipping-capture-research.md]
  - https://roamdocs.fyi/help/templates [gap5-templates-clipping-capture-research.md]
  - https://roamdocs.fyi/ [roam-api-research.md]
  - https://roamdocs.fyi/developer-documentation/local-api [roam-api-research.md]
  - https://roamdocs.fyi/developer-documentation/roam-append-api [roam-api-research.md]
  - https://roamdocs.fyi/developer-documentation/roam-backend-api [roam-api-research.md]
  - https://roamdocs.fyi/ [roam-core-model-research.md]
  - https://roamdocs.fyi/help/bidirectional-linking [roam-core-model-research.md]
  - https://roamdocs.fyi/help/block-references [roam-core-model-research.md]
  - https://roamdocs.fyi/help/blocks [roam-core-model-research.md]
  - https://roamdocs.fyi/help/daily-notes [roam-core-model-research.md]
  - https://roamdocs.fyi/help/graph-overview [roam-core-model-research.md]
  - https://roamdocs.fyi/help/linked-references [roam-core-model-research.md]
  - https://roamdocs.fyi/help/pages [roam-core-model-research.md]
  - https://roamdocs.fyi/help/roam-agent-guidelines [roam-core-model-research.md]
  - https://roamdocs.fyi/help/encrypted-graphs [roam-import-export-research.md]
  - https://roamdocs.fyi/help/export [roam-import-export-research.md]
  - https://roamdocs.fyi/help/faq [roam-import-export-research.md]
  - https://roamdocs.fyi/help/import [roam-import-export-research.md]
  - https://roamdocs.fyi/help/faq [roam-pricing-limits-research.md]
  - https://roamdocs.fyi/help/examples-of-q-query-blocks [roam-queries-research.md]
  - https://roamdocs.fyi/help/query [roam-queries-research.md]
  - https://roamdocs.fyi/help/roam-specific-q-additions [roam-queries-research.md]

### roamresearch.com

- Retrieval window: chunks 19-23 era
- Terms/robots check: never checked, unknown
- Restriction clause: no clause held, unknown
- Dependent artifacts: roam-core-model-research.md, roam-pricing-limits-research.md
- Exact URLs (as recorded in the chunk files' Sources sections):
  - https://roamresearch.com/#/app/help [roam-core-model-research.md]
  - https://roamresearch.com/pricing [roam-pricing-limits-research.md]

### support.airtable.com

- Retrieval window: chunks 42, 43, 44, 46, 47, 48 eras
- Terms/robots check: never checked, unknown
- Restriction clause: no clause held, unknown
- Dependent artifacts: airtable-views-automations-interfaces-research.md, gap1-permissions-roles-audit-logs-research.md, gap4-forms-publishing-apis-research.md, gap5-templates-clipping-capture-research.md, gap6-notifications-calendar-timezones-research.md, gap7-native-apps-accessibility-performance-research.md, gap9-limits-admin-export-research.md
- Exact URLs (as recorded in the chunk files' Sources sections):
  - https://support.airtable.com/articles/3669392397-getting-started-with-airtable-automations [airtable-views-automations-interfaces-research.md]
  - https://support.airtable.com/articles/5189551686-getting-started-with-airtable-views [airtable-views-automations-interfaces-research.md]
  - https://support.airtable.com/articles/8961492433-airtable-interface-layout-overview [airtable-views-automations-interfaces-research.md]
  - https://support.airtable.com/articles/1046253295-airtable-enterprise-permissions [gap1-permissions-roles-audit-logs-research.md]
  - https://support.airtable.com/articles/1665450173-accessing-enterprise-audit-logs-in-airtable [gap1-permissions-roles-audit-logs-research.md]
  - https://support.airtable.com/articles/3994336578-airtable-permissions-overview [gap1-permissions-roles-audit-logs-research.md]
  - https://support.airtable.com/articles/4485740655-airtable-form-permissions [gap4-forms-publishing-apis-research.md]
  - https://support.airtable.com/articles/3008352242-using-airtable-templates [gap5-templates-clipping-capture-research.md]
  - https://support.airtable.com/articles/7447788665-airtable-universe [gap5-templates-clipping-capture-research.md]
  - https://support.airtable.com/articles/1230986621-integrating-airtable-with-external-calendar-applications [gap6-notifications-calendar-timezones-research.md]
  - https://support.airtable.com/articles/8089803354-managing-airtable-notifications [gap6-notifications-calendar-timezones-research.md]
  - https://support.airtable.com/articles/2203617073-accessibility-in-airtable [gap7-native-apps-accessibility-performance-research.md]
  - https://support.airtable.com/articles/2512153420-troubleshooting-airtable-base-performance [gap7-native-apps-accessibility-performance-research.md]
  - https://support.airtable.com/articles/2277136852-airtable-plans-overview [gap9-limits-admin-export-research.md]

### support.craft.do

- Retrieval window: chunks 41, 45-47 eras
- Terms/robots check: never checked, unknown
- Restriction clause: no clause held, unknown
- Dependent artifacts: craft-documents-sharing-dailynotes-research.md, gap5-templates-clipping-capture-research.md, gap6-notifications-calendar-timezones-research.md, gap9-limits-admin-export-research.md
- Exact URLs (as recorded in the chunk files' Sources sections):
  - https://support.craft.do/en/introduction/documents [craft-documents-sharing-dailynotes-research.md]
  - https://support.craft.do/en/plan-and-do/daily-notes [craft-documents-sharing-dailynotes-research.md]
  - https://support.craft.do/en/share-and-publish/publish [craft-documents-sharing-dailynotes-research.md]
  - https://support.craft.do/en/share-and-publish/share [craft-documents-sharing-dailynotes-research.md]
  - https://support.craft.do/en/integrate/web-clipper [gap5-templates-clipping-capture-research.md]
  - https://support.craft.do/en/write-and-edit/templates [gap5-templates-clipping-capture-research.md]
  - https://support.craft.do/en/plan-and-do/reminders [gap6-notifications-calendar-timezones-research.md]
  - https://support.craft.do/en/account-and-subscription/subscription-plans/plans-and-pricing [gap9-limits-admin-export-research.md]
  - https://support.craft.do/en/import-and-export/export/document [gap9-limits-admin-export-research.md]

### support.heptabase.com

- Retrieval window: chunks 36, 43, 44, 47 eras
- Terms/robots check: never checked, unknown
- Restriction clause: no clause held, unknown
- Dependent artifacts: gap1-permissions-roles-audit-logs-research.md, gap4-forms-publishing-apis-research.md, gap5-templates-clipping-capture-research.md, heptabase-ai-pricing-portability-research.md
- Exact URLs (as recorded in the chunk files' Sources sections):
  - https://support.heptabase.com/en/articles/10510497-collaboration-and-permissions [gap1-permissions-roles-audit-logs-research.md]
  - https://support.heptabase.com/en/articles/10447604-does-heptabase-provide-a-public-api [gap4-forms-publishing-apis-research.md]
  - https://support.heptabase.com/en/articles/11176546-i-can-t-use-the-web-clipper-extension [gap5-templates-clipping-capture-research.md]
  - https://support.heptabase.com/en/articles/10364279-business-sustainability-and-data-portability [heptabase-ai-pricing-portability-research.md]
  - https://support.heptabase.com/en/articles/10447948-import-notes-from-other-apps [heptabase-ai-pricing-portability-research.md]

### tana.inc

- Retrieval window: chunk 28 era
- Terms/robots check: never checked, unknown
- Restriction clause: no clause held, unknown
- Dependent artifacts: tana-pricing-limits-research.md
- Exact URLs (as recorded in the chunk files' Sources sections):
  - https://tana.inc/pricing [tana-pricing-limits-research.md]

### wiki.heptabase.com

- Retrieval window: chunks 35-36, 46 eras
- Terms/robots check: never checked, unknown
- Restriction clause: no clause held, unknown
- Dependent artifacts: gap6-notifications-calendar-timezones-research.md, heptabase-ai-pricing-portability-research.md, heptabase-core-model-research.md
- Exact URLs (as recorded in the chunk files' Sources sections):
  - https://wiki.heptabase.com/collaborate-and-discuss-with-others [gap6-notifications-calendar-timezones-research.md]
  - https://wiki.heptabase.com/fundamental-elements [heptabase-ai-pricing-portability-research.md]
  - https://wiki.heptabase.com/user-interface-logic [heptabase-ai-pricing-portability-research.md]
  - https://wiki.heptabase.com/fundamental-elements [heptabase-core-model-research.md]
  - https://wiki.heptabase.com/organize-knowledge-and-projects [heptabase-core-model-research.md]
  - https://wiki.heptabase.com/user-interface-logic [heptabase-core-model-research.md]

### www.airtable.com

- Retrieval window: chunk 42 era
- Terms/robots check: never checked, unknown
- Restriction clause: no clause held, unknown
- Dependent artifacts: airtable-views-automations-interfaces-research.md
- Exact URLs (as recorded in the chunk files' Sources sections):
  - https://www.airtable.com/platform/interface-designer [airtable-views-automations-interfaces-research.md]

### www.elsevier.com

- Retrieval window: chunk 50, 01:35 EET (terms page itself)
- Terms/robots check: the page IS the terms document
- Restriction clause: same clause as above
- Dependent artifacts: familyC-deep-dive-research.md, familyC-weblibrary-cslmap-compile-research.md
- Exact URLs (as recorded in the chunk files' Sources sections):
  - https://www.elsevier.com/legal/elsevier-website-terms-and-conditions [familyC-deep-dive-research.md]
  - https://www.elsevier.com/legal/elsevier-website-terms-and-conditions [familyC-weblibrary-cslmap-compile-research.md]

### www.elsevier.support

- Retrieval window: chunks 49-51, 01:31-01:40 EET
- Terms/robots check: checked AFTER first retrieval (Elsevier general terms fetched 01:35)
- Restriction clause: CLAUSE HELD: https://www.elsevier.com/legal/elsevier-website-terms-and-conditions: "You may not engage in the systematic retrieval of Content from the Services to create or compile, directly or indirectly, a collection, compilation, database or directory without our prior written permission."
- Dependent artifacts: familyC-citations-writing-research.md, familyC-deep-dive-research.md, familyC-weblibrary-cslmap-compile-research.md
- Exact URLs (as recorded in the chunk files' Sources sections):
  - https://www.elsevier.support/mendeley/answer/how-can-i-export-my-library [familyC-citations-writing-research.md]
  - https://www.elsevier.support/mendeley/answer/how-do-i-export-pdf-files-and-annotations-from-mrm [familyC-citations-writing-research.md]
  - https://www.elsevier.support/mendeley/answer/how-many-members-can-be-in-a-group [familyC-citations-writing-research.md]
  - https://www.elsevier.support/mendeley/answer/what-citation-styles-are-available-in-mendeley [familyC-citations-writing-research.md]
  - https://www.elsevier.support/mendeley/answer/what-do-i-get-with-a-free-mendeley-account [familyC-citations-writing-research.md]
  - https://www.elsevier.support/mendeley/answer/what-does-mendeley-cite-do [familyC-citations-writing-research.md]
  - https://www.elsevier.support/mendeley/answer/how-do-i-change-the-citation-style-or-citation-language-used-by-mendeley-cite [familyC-deep-dive-research.md]
  - https://www.elsevier.support/mendeley/answer/how-do-mendeley-document-types-and-fields-map-to-their-citation-style-language-equivalents [familyC-weblibrary-cslmap-compile-research.md]

### www.literatureandlatte.com

- Retrieval window: chunks 49-51, 01:31-01:40 EET
- Terms/robots check: unknown, https://www.literatureandlatte.com/licence fetch failed page load timed out (01:35)
- Restriction clause: unknown
- Dependent artifacts: familyC-citations-writing-research.md, familyC-deep-dive-research.md, familyC-weblibrary-cslmap-compile-research.md
- Exact URLs (as recorded in the chunk files' Sources sections):
  - https://www.literatureandlatte.com/blog/different-ways-of-setting-up-scriveners-binder-for-your-projects [familyC-citations-writing-research.md]
  - https://www.literatureandlatte.com/blog/scrivener-3-redesigning-compile [familyC-citations-writing-research.md]
  - https://www.literatureandlatte.com/scrivener/overview [familyC-citations-writing-research.md]
  - https://www.literatureandlatte.com/blog/how-to-manage-compare-and-restore-snapshots-in-your-scrivener-projects [familyC-deep-dive-research.md]
  - https://www.literatureandlatte.com/blog/use-snapshots-in-scrivener-to-save-versions-of-your-projects [familyC-deep-dive-research.md]
  - https://www.literatureandlatte.com/licence [familyC-deep-dive-research.md]
  - https://www.literatureandlatte.com/blog/how-to-compile-your-scrivener-project-for-print-pdf-or-microsoft-word [familyC-weblibrary-cslmap-compile-research.md]

### www.mendeley.com

- Retrieval window: chunk 49, 01:31 EET, FAILED, page returned no readable content
- Terms/robots check: unknown, terms page could not be retrieved
- Restriction clause: unknown
- Dependent artifacts: familyC-citations-writing-research.md
- Exact URLs (as recorded in the chunk files' Sources sections):
  - https://www.mendeley.com/terms [familyC-citations-writing-research.md]

### www.remnote.com

- Retrieval window: chunk 17 era
- Terms/robots check: never checked, unknown
- Restriction clause: no clause held, unknown
- Dependent artifacts: remnote-pricing-limits-research.md
- Exact URLs (as recorded in the chunk files' Sources sections):
  - https://www.remnote.com/pricing [remnote-pricing-limits-research.md]

### www.zotero.org

- Retrieval window: chunks 49-51, 01:31-01:40 EET
- Terms/robots check: checked AFTER first retrieval (licensing page fetched with first batch 01:31; ToS fetched 01:40; explicit automated-access review at parent request 01:40-01:41)
- Restriction clause: CLAUSE HELD: https://www.zotero.org/support/terms/terms_of_service §6(h): users shall not "use or attempt to use any 'spider', 'robot', 'bot', 'scraper', 'data miner' or any other program, device or algorithm, process or methodology to access, acquire, copy, or monitor the Services (or portions thereof)"
- Dependent artifacts: familyC-citations-writing-research.md, familyC-deep-dive-research.md, familyC-weblibrary-cslmap-compile-research.md
- Exact URLs (as recorded in the chunk files' Sources sections):
  - https://www.zotero.org/support/dev/citation_styles [familyC-citations-writing-research.md]
  - https://www.zotero.org/support/groups [familyC-citations-writing-research.md]
  - https://www.zotero.org/support/licensing [familyC-citations-writing-research.md]
  - https://www.zotero.org/support/pdf_reader [familyC-citations-writing-research.md]
  - https://www.zotero.org/support/word_processor_integration/ [familyC-citations-writing-research.md]
  - https://www.zotero.org/support/licensing [familyC-deep-dive-research.md]
  - https://www.zotero.org/support/note_templates [familyC-deep-dive-research.md]
  - https://www.zotero.org/support/sync [familyC-deep-dive-research.md]
  - https://www.zotero.org/support/kb/web_vs_desktop [familyC-weblibrary-cslmap-compile-research.md]
  - https://www.zotero.org/support/licensing [familyC-weblibrary-cslmap-compile-research.md]
  - https://www.zotero.org/support/terms/terms_of_service [familyC-weblibrary-cslmap-compile-research.md]
  - https://www.zotero.org/support/web_library [familyC-weblibrary-cslmap-compile-research.md] (FAILED, page not found at that address; see failed-fetches ledger)
