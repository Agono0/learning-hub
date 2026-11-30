# 14.130 The index page of a workspace's public sites

Header: repo read at branch head `deddfa23` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the question a visitor asks at a workspace's site root: is there a list of what this workspace publishes, and who decided there is. Publishing one site is `04-public-sites-and-wikis.md` (SIT-001's family); the platform mark on those pages is `115-the-platform-mark-on-a-public-form.md` (PMK-001's family); the refusal of a public deck library across workspaces is `../10-learning-integration/102-no-public-deck-library.md` (NDL-001), whose stance this file respects while answering a narrower, owner-controlled question.

- SIT-001's family owns visibility per site (`link` or `invite` in `packages/core/src/share-channels/engine.ts`); this file adds one page over those states and changes none of them.
- NDL-001 refuses a cross-workspace discovery surface; this index is per-workspace, off by default and never aggregated anywhere, which keeps that refusal intact.

### SIP-001 A workspace can open an index page of its own public sites, off by default

- **Parent / sub-features:** SIT-001's family. Children SIP-001.1 (the switch), SIP-001.2 (the page).
- **What it does:** The owner turns on one index page at the workspace's site root that lists the workspace's public sites by their titles and descriptions; with the switch off, the root answers exactly what an unpublished page answers, per PUB-022's not-found discipline.
- **Rules and edge cases:**
  - 1. The index lists a site only while that site's own visibility is public (`link`); a site moved to `invite` or unpublished leaves the index at once, because the index is a view over states, never a copy of them.
  - 2. The index is off on a new workspace, and the switch states what it opens, because a page listing everything you publish is a choice, not a default.
  - 3. The page carries each site's own title and description exactly as published, no extra metadata: no view counts, no response counts, no update timestamps, because a listing that leaks activity turns a directory into telemetry.
  - 4. The page is a published page: it carries the platform mark under PMK-001's rule exactly as any free-plan page does.
  - 5. The page lists sites, not forms; a published form joins the list only through a site that contains it, because a form is an interaction surface, and the owner presenting it as reading matter is a per-site decision, not an index default.
- **Data:** reads the sites' existing visibility states; `workspaces.site_index_enabled` boolean (`new`, default false), migration placeholder 124.
- **API and events:** `GET` on the root route (`new`); no events.
- **UI:** the switch in the workspace's publishing settings; the index page itself.
- **Repo placement:** the publishing route next to `packages/core/src/share-channels/publish.ts` (`new` handler), tests (`new`).
- **Dependencies:** SIT-001's family; PUB-022's not-found discipline; PMK-001.
- **Acceptance:**
  - [ ] The index appears only with the switch on, and reflects a visibility change without a republish.
  - [ ] With the switch off, the root is indistinguishable from an unpublished page.
- **Test plan:** a switch-on test; a visibility-change test; a not-found-equivalence test; a platform-mark test per plan.
- **Sources:** our design; the engine's visibility states read in `packages/core/src/share-channels/engine.ts`; the per-workspace scope keeps NDL-001's refusal intact.
- **Baseline:** `[ ]` the route and the setting are new; the visibility states they read are `[x]` in the tree.
- **Arabic and RTL:** The index mirrors; each site's title keeps its own direction inside the mirrored list, as SIT-001's pages already do.

### SIP-002 The index is a list, never a community surface

- **Parent / sub-features:** SIP-001. Children SIP-002.1 (no follow), SIP-002.2 (no cross-workspace view).
- **What it does:** The index offers no follow button, no subscribe, no visitor accounts and no aggregation across workspaces, because the moment an index grows an audience mechanism it is the discovery surface NDL-001 refuses, with a different hat.
- **Rules and edge cases:**
  - 1. There is no follow or subscribe control on the index, stated in the settings next to the switch so the owner is not asked to want it later.
  - 2. No page, endpoint or feed enumerates indexes across workspaces; the index is reachable only at its own root, and nothing links roots together.
  - 3. The index sets no cookies and keeps no visitor counts, per `09-form-analytics-and-custom-domains.md`'s no-visitor-tracking stance applied to this page.
  - 4. Search-engine indexing follows the same rule as every published page in SIT-001's family; the index asks for no special treatment.
- **Data:** none new.
- **API and events:** none.
- **UI:** the settings line stating the refusal next to the switch.
- **Repo placement:** none beyond SIP-001's route; this entry is a stated boundary.
- **Dependencies:** NDL-001; the analytics no-tracking stance.
- **Acceptance:**
  - [ ] No follow, subscribe or cross-workspace endpoint exists for the index.
  - [ ] The settings carry the refusal line.
- **Test plan:** a route inspection test; a settings copy test.
- **Sources:** our design; NDL-001's refusal reasoning applied to the workspace surface.
- **Baseline:** `[x]` by construction today - no such surface exists; this entry keeps it that way.
- **Arabic and RTL:** The refusal line is translated like every other settings string.
