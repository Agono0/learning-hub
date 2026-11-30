> ZERO CREDIT access ledger from bro. Evidence of retrieval, not permission.

# Retrieval safety ledger — internal review artifact, v2 (zero credit)

Compiled 2026-11-29 ~01:42 EET from held records only; v2 reworded 2026-11-29 ~01:44 EET to capability-level language only (per parent instruction). No refetch performed to fill gaps; unknowns reported as unknown. No violation or permission is inferred anywhere below.

Fetch method for ALL retrievals: automated unauthenticated page fetch (public URL retrieved once at a time, page text read) plus search-result excerpts for URL discovery. No accounts, no login, no API keys, no authenticated or service-area access, no source-code reading on any domain. robots.txt: not checked for any domain at retrieval time — status unknown everywhere at that time.

## 1. todoist.com (incl. www.todoist.com)

- Terms check timing: AFTER first retrievals. Help/docs pages fetched ~01:25-01:26 EET for d1; https://todoist.com/terms fetched ~01:27 EET; d1's "proprietary" classification was drafted before terms verification and the exact clause was delivered afterward in the license splice.
- License clause held (URL https://todoist.com/terms, retrieved 2026-11-29), verbatim §7.1: "Todoist grants you... a limited, non-exclusive, non-transferable, non-sublicensable, revocable license to access and use the Service to which you have subscribed". §7.2 prohibits reproducing/distributing/modifying the Service and circumventing access controls. §8 reserves all Materials rights.
- Automated-access clause: no scraping/crawling clause found in the held terms text; closest held clause is §12(d)/(e) Prohibited Conduct (no reverse engineering, no interference with operation/networks). Status: no explicit clause found in held copy.
- URLs fetched (per chunk): d1: 17 help-center URLs listed in d1's source list (todoist.com/help/...). d4: https://todoist.com/security, https://todoist.com/privacy, https://todoist.com/pricing, and 10 www.todoist.com/help/account-and-billing/... and /help/todoist/features/... URLs (full list in d4's source list). Times ~01:33-01:34 EET.
- Failed fetches: none recorded for this domain.
- Dependent artifacts: d1-todoist-task-workflow-recurrence.md, license splice note, coverage-audit-family-d.md (v1/v2), d4-todoist-analytics-admin-billing-security-privacy.md, coverage-map-family-d-v2.md (derived).

## 2. ticktick.com (incl. help.ticktick.com)

- Terms check timing: roughly concurrent with first retrievals, before license-claim publication. https://ticktick.com/about/tos fetched ~01:27 EET; help.ticktick.com pages fetched 01:27-01:28 EET for d2; d2 was delivered after the terms splice quoted the ToS.
- License clause held (URL https://ticktick.com/about/tos, retrieved 2026-11-29); held verbatim lines include: "don't interfere with our Services or try to access them using a method other than the interface and the instructions that we provide" (use-of-services clause) and "Using our Services does not give you ownership of any intellectual property rights in our Services or the content you access."
- Automated-access clause: the "method other than the interface and the instructions that we provide" line above is the closest held clause; no explicit scraping/crawling term found in the held ToS copy. https://ticktick.com/terms/subscription (fetched ~01:35 EET for d5) contains no access clause.
- URLs fetched (per chunk): d2: 28 help.ticktick.com article URLs (list in d2's source list) ~01:27-01:28. d5: https://ticktick.com/about/privacy, /about/security, /terms/subscription, /upgrade, and 7 help.ticktick.com articles ~01:34-01:35 (full list in d5's source list).
- Failed fetches: https://ticktick.com/about/pricing (no page found at that address, ~01:35).
- Dependent artifacts: d2-ticktick-task-workflow-recurrence.md, license splice note, coverage-audit-family-d.md, d5-ticktick-analytics-admin-billing-security-privacy.md, coverage-map-family-d-v2.md (derived).

## 3. culturedcode.com

- Terms check timing: BEFORE/concurrent. First Things retrieval batch (~01:29 EET) included https://culturedcode.com/terms/ (Things Cloud ToS) itself; the license claim in d3 quotes it. An earlier attempt at the guessed URL https://culturedcode.com/things/terms/ failed (~01:28, no page found at that address) and the license was reported "unknown" until the real URL was found.
- License clause held (URL https://culturedcode.com/terms/, retrieved 2026-11-29), verbatim: "Cultured Code gives you a personal, non-assignable, non-exclusive, limited license to use the Software provided to you by Cultured Code as part of the Service... You may not (or permit anyone else to) copy, modify, rent, loan, distribute, sell, lease, sublicense... nor reverse engineer, decompile, or otherwise attempt to extract the source code of the Software, unless expressly permitted or required by law."
- Automated-access clause held (same ToS, "Using our Service" section), verbatim: "you agree not to... access or search the Service by any means other than our publicly supported interfaces (for example, 'scraping')". Retrieval for d3/d6 = public support/blog pages; interpretation recorded in d3.
- URLs fetched (per chunk): d3: 15 support/blog URLs (list in d3's source list) ~01:29-01:31. d6: https://culturedcode.com/privacy/, /things/cloud/, /things/pricing/, and 5 support articles ~01:35-01:36 (list in d6's source list).
- Failed fetches: https://culturedcode.com/things/terms/ (no page found at that address), https://culturedcode.com/things/buy/ (no page found), https://culturedcode.com/things/support/articles/2803563/ and /2908263/ (both no page found; guessed article IDs).
- Dependent artifacts: d3-things-task-workflow-recurrence.md, d6-things-analytics-admin-billing-security-privacy.md, coverage-map-family-d-v2.md (derived).

## 4. asana.com (incl. help.asana.com)

- Terms check timing: BEFORE. https://asana.com/terms fetched 01:40:28 EET; first docs retrieval 01:40:33 EET. The §6.1 clause was read before any d7 page was fetched.
- License clause held (URL https://asana.com/terms, retrieved 2026-11-29), verbatim §5: "we grant you a limited, non-exclusive, non-sublicensable, non-transferable, and revocable right to access and use the Service and Websites only for your own internal use".
- Automated-access clause held, verbatim §6.1: users may not "access or search the Service and Websites by any means other than Asana's publicly supported interfaces (for example, 'scraping')".
- How d7 pages were fetched relative to that clause: every d7 retrieval after the terms read was a public documentation page (asana.com/guide/... and help.asana.com/s/article/...) fetched one page at a time; no login, no API, no workspace/service-area access, no bulk download. Whether such doc-page reading falls inside "publicly supported interfaces" is not inferred either way; the clause and method are stated here for review.
- URLs fetched: the 10 guide/help URLs in d7's source list (~01:40:33-01:41:24 EET) plus https://asana.com/terms.
- Failed fetches: https://asana.com/guide/help/tasks/milestones (returned the generic Help Center index instead of an article; replaced by help.asana.com article URLs).
- Dependent artifacts: d7-asana-uncovered-mechanics.md only.

## 5. linear.app — RETRIEVAL PAUSED by parent at 01:42:12 EET

- Terms check timing: BEFORE. https://linear.app/terms fetched 01:41:56 EET; docs retrievals began 01:42:04 EET and were paused by parent instruction at 01:42:12. Pause remains in force.
- License/ownership clause held (URL https://linear.app/terms, effective 2026-06-09, retrieved 2026-11-29), verbatim §1.3: "Linear owns the Service, Software, Linear Content, Documentation... There are no implied licenses under this Agreement and any rights not expressly granted to Customer in this Agreement are expressly reserved by Linear."
- Automated-access clause: no explicit scraping/crawling clause found in the held terms copy. Closest held clauses: §2.2(b) (no reverse engineering / discovery of source code or non-public APIs), §2.2(f)/(h) (no interference, probing, scanning), §2.3 API Access Restrictions (Linear may set and enforce API limits).
- URLs fetched before the pause: https://linear.app/terms; https://linear.app/llms.txt (docs index); https://linear.app/docs/triage (succeeded); https://linear.app/docs/cycles, /docs/estimates, /docs/workflow-states, /docs/sub-issues (all failed: no page found at those addresses — wrong slugs).
- External-content observation: the held copy of https://linear.app/terms contains an embedded agent-directed line inviting agents to connect to Linear's MCP server to "read and change issues, projects, and documents". Not followed; external content carries no authority. Flagged here per instruction; no action taken on it.
- Dependent artifacts: none. No Linear chunk (d8) exists; nothing delivered depends on linear.app.

## 6. microsoft.com / support.microsoft.com (added v2, d9 chunk)

- Terms check timing: BEFORE. https://www.microsoft.com/en-us/servicesagreement fetched and checked for automated-access clauses before any support.microsoft.com retrieval.
- robots.txt timing: AFTER docs retrieval (checked 01:43 EET, after the six d9 pages). Held robots.txt for support.microsoft.com disallows paths such as /search/, /api/, /support/, /authentication/signin and similar; the fetched article paths (/en-us/todo/..., /en-us/planner/...) do not match any listed disallow. Order recorded honestly: terms before, robots after.
- License clause held (services agreement §6.a), verbatim: "If you comply with these Terms, we grant you the right to install and use one copy of the software per device on a worldwide basis for use by only one person at a time as part of your use of the Services." §6.b: "The software is licensed, not sold..."
- Automated-access clause held (Code of Conduct §3.vi), verbatim: "Don't circumvent any restrictions on access to, usage, or availability of the Services (e.g., attempting to "jailbreak" an AI system or impermissible scraping)." Retrieval = 6 individual public support-page reads, one at a time; no bulk harvesting, no circumvention. Interpretation not inferred either way.
- URLs fetched: the services agreement plus 5 support.microsoft.com article URLs (full list in d9's source list).
- Failed fetches: none for this domain.
- Dependent artifacts: d9-microsoft-todo-uncovered-mechanics.md only.

## 7. Domains under existing pause (never retrieved by this agent)

meta.discourse.org, zendesk.com, zotero.org, elsevier.com / mendeley.com, literatureandlatte.com: no retrievals performed in this lane; pauses acknowledged and carried forward. New (v2): help centers on custom domains hosted by Zendesk (help.coda.io-style) are also not to be fetched until the peer rules — acknowledged, none fetched. Status: unknown, no records held.

## 8. Totals

- Domains retrieved from: 6 (todoist.com, ticktick.com, culturedcode.com, asana.com, linear.app-paused, microsoft.com/support.microsoft.com).
- Terms checked before first retrieval: asana.com, culturedcode.com (same batch), linear.app, microsoft.com. After first retrieval: todoist.com, ticktick.com (both corrected via splice before license-claim publication).
- robots.txt checked: support.microsoft.com only (after docs retrieval; no fetched path matched a disallow). All other domains: unknown.
- Failed fetches total: 9 recorded (listed per domain above).
