# 14.40 Finding broken links on a site

Header: repo read at branch head `4802f0b1` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the quiet rot: links on a published site that stop working as pages move and slugs change. Sites are `04-public-sites-and-wikis.md` (SIT-001's family); redirects after a slug change are `11-site-navigation-search-and-redirects.md` (NAV-001's family); the not-found page is `17-site-error-pages-and-maintenance.md`.

Read in the tree before writing:

- Internal links are stored against page ids or slugs per SIT's own storage; the check resolves them against the site's current page set, so no crawl of our own site is needed.
- External links are checked by request under the existing host policy (SDO's family states the rule for user-supplied hosts): stated limits, no internal addresses, and only on the owner's demand, never on a schedule.
- The redirect layer (NAV-001's family) already catches slug changes it knows about; the report lists links that have no such safety net.

### BLR-001 The owner can run a link check that lists every dead end on the site

- **Parent / sub-features:** root of 14.40. Children BLR-002 (what the report says), BLR-003 (fixing from the report).
- **What it does:** The site settings offer a check; it walks every published page's links, internal and external, and reports the ones that resolve nowhere, with the page and the link.
- **Rules and edge cases:**
  - 1. The check runs on demand from site settings, never on a timer, because external requests on a schedule are a courtesy problem wearing a maintenance coat.
  - 2. Internal links resolve against the site's current pages; a link to a deleted or unpublished page is reported with the page that carries it.
  - 3. External links get one request each under the host policy's limits, with a stated timeout; a link that times out is reported as unverified, never as broken, because slow is not dead.
  - 4. The report groups by page and states the run's time, and a rerun replaces the previous report, because a history of rot is not a product.
  - 5. Draft pages (DRX-001's family) are excluded, because a page the public cannot see cannot have a public dead end.
  - 6. A test builds a site with good, dead and slow links and asserts the three report states.
  - 7. A test asserts drafts are excluded.
  - 8. A test reruns and asserts the report replaces.
- **Data:** `site_link_reports(id, site_id, ran_at, results JSON)` (`new`), migration number placeholder.
- **API and events:** `POST /api/sites/:id/link-check`, `GET` the latest report (`new`). Events `site.link_check.ran`.
- **UI:** the check action and the report.
- **Repo placement:** core `packages/core/src/sites/link-check.ts` (`new`), tests (`new`).
- **Dependencies:** SIT-001, NAV-001, SDO-001, DRX-001.
- **Acceptance:**
  - [ ] On demand only.
  - [ ] Internal dead ends named with their carrying page.
  - [ ] External timeouts report as unverified.
  - [ ] One current report, replaced on rerun.
  - [ ] Drafts excluded.
- **Test plan:** a three-state test; a draft test; a rerun test.
- **Sources:** our design; the host-policy rule follows SDO's family.
- **Baseline:** `[ ]` no link check exists.
- **Arabic and RTL:** The report is translated; URLs keep their direction.

### BLR-002 The report says why each link is dead and what the fix probably is

- **Parent / sub-features:** BLR-001. Children BLR-002.1 (the kinds), BLR-002.2 (the redirect suggestion).
- **What it does:** Each reported link carries its kind, deleted page, unpublished page, external failure, unverified, and the likely fix, including a redirect suggestion when a moved page is the story.
- **Rules and edge cases:**
  - 1. A link to a deleted page says so and lists the site's current pages with near names, because the owner usually meant the renamed one.
  - 2. A link to an unpublished page says the page exists but is not public, with the publish action one step away.
  - 3. When the target slug changed and no redirect exists, the report suggests creating the redirect (NAV-001's family) with the old and new slugs pre-filled, because that is the fix nine times out of ten.
  - 4. External failures carry the response's own status where one came back, because "refused by their server" and "no such page" are different mornings.
  - 5. The report never auto-fixes anything: every repair is the owner's act, because a link checker that edits pages is an author with no judgment.
  - 6. A test asserts each kind's message and the near-name list.
  - 7. A test asserts the redirect suggestion's pre-fill.
- **Data:** the report rows (BLR-001).
- **API and events:** part of BLR-001's route. No new events.
- **UI:** the report's per-link guidance.
- **Repo placement:** core `packages/core/src/sites/link-check.ts` (`new`), tests (`new`).
- **Dependencies:** BLR-001, NAV-001.
- **Acceptance:**
  - [ ] Each kind has its message.
  - [ ] Near names offered for deleted targets.
  - [ ] Redirect suggestions pre-fill both slugs.
  - [ ] External statuses shown verbatim.
  - [ ] No auto-fixing.
- **Test plan:** a message-kind test; a suggestion test.
- **Sources:** our design.
- **Baseline:** `[ ]` no report exists.
- **Arabic and RTL:** The guidance is translated.

### BLR-003 The check is a tool, not a watchman: nothing is monitored between runs

- **Parent / sub-features:** BLR-001. Children BLR-003.1 (no monitoring), BLR-003.2 (the report's life).
- **What it does:** Between runs nothing is tracked: no link is watched, no alert exists, and the report ages with a stated note until the next run.
- **Rules and edge cases:**
  - 1. No continuous monitoring: the site does not re-check links in the background, per BLR-001 rule 1's reason, stated once more where the settings live.
  - 2. The report shows its age; past a stated age it says it may be stale, because a month-old all-clear is not an all-clear.
  - 3. Deleting the site deletes its reports (cascade), and workspace export (XAR-001's family) does not carry them, because a link report is operational scratch, not content.
  - 4. The check is absent from automations and webhooks: there is no trigger for it, because a trigger would be monitoring by another name.
  - 5. A test asserts the staleness note past the stated age.
  - 6. A test asserts cascade deletion and export exclusion.
  - 7. A test asserts no automation trigger exists for the check.
- **Data:** the report rows (BLR-001).
- **API and events:** part of BLR-001's route. No new events.
- **UI:** the staleness note.
- **Repo placement:** core `packages/core/src/sites/link-check.ts` (`new`), tests (`new`).
- **Dependencies:** BLR-001, XAR-001.
- **Acceptance:**
  - [ ] No background monitoring, stated.
  - [ ] Staleness is named.
  - [ ] Reports cascade-delete and never export.
  - [ ] No automation trigger.
- **Test plan:** a staleness test; a lifecycle test; a no-trigger test.
- **Sources:** our design.
- **Baseline:** `[ ]` no report lifecycle exists.
- **Arabic and RTL:** The note is translated; ages use the locale's relative-time forms.
