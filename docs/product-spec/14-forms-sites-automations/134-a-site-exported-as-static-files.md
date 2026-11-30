# 14.134 A site exported as static files

Header: repo read at branch head `0976bd14` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the door sketched as PUB-007 in `01-forms-publishing-automations-api.md`: taking a published site away as a folder of static files to host anywhere. The sketch stays where it is and keeps its id; this file states the mechanism in full. Hosted publishing is `04-public-sites-and-wikis.md` (SIT-001's family); what print and save lose, stated as rules, is SIT-009's family; the export manifest discipline is `../15-plans-admin-export/05-export-and-archive.md` (XAR-001); a restorable snapshot is `42-backing-up-a-published-site.md` (SBA-001), which is a different act: a snapshot comes back, a static export leaves.

- The public pages are already server-rendered HTML (NJS-001's build contract), so a static export renders the same pages once more and writes them down; no second rendering pipeline is invented.
- XAR-001's manifest rules bind: the archive opens with a manifest that says what is inside and what was left out, with reasons.

### STX-001 A static export is a folder of rendered pages and their assets, with the manifest first

- **Parent / sub-features:** PUB-007's family. Children STX-001.1 (the render), STX-001.2 (the archive shape).
- **What it does:** The owner exports a published site as an archive of plain HTML pages with their images, fonts and stylesheet, one file per page at the same paths the site serves, so the folder can be dropped onto any static host and behave like the site.
- **Rules and edge cases:**
  - 1. Each page renders through the same server-rendered path the public site uses (NJS-001), so the exported page and the served page are the same page, not two truths.
  - 2. Paths inside the archive are relative, so the folder works from a subdirectory of any host; a page that links absolutely would break the move, and the render pass forbids it.
  - 3. Only the currently published state exports, per DRX-001's boundary: drafts and unpublished changes do not exist for this path, stated in the manifest.
  - 4. The manifest (XAR-001's shape, scope field set to the site) lists the pages rendered, the assets copied and every feature that does not survive, each with its reason from STX-002.
  - 5. The platform mark follows PMK-001's rule exactly: a free-plan site's exported pages carry the mark, because the mark's rule is about the page, not about who serves it.
  - 6. A page over the export's stated size cap is listed in the manifest with its reason rather than silently truncated.
- **Data:** none new; renders read the published page set.
- **API and events:** rides the export job path (XAR-003's family) with the scope field; no new events.
- **UI:** a "static export" choice on the site's menu, with the surviving-and-lost list shown before the job starts (XAR-001's dialog rule).
- **Repo placement:** the publishing render reused from `packages/core/src/share-channels/publish.ts`, an archive writer (`new`), tests (`new`).
- **Dependencies:** SIT-001's family; NJS-001; DRX-001; XAR-001, XAR-003's family; PMK-001.
- **Acceptance:**
  - [ ] The exported folder serves from a subdirectory with no absolute links.
  - [ ] Drafts never appear, and the manifest says so.
  - [ ] The mark follows the plan's rule on every exported page.
- **Test plan:** a two-page export served from a subdirectory; a draft-absence test; a manifest completeness test; an Arabic page export test; an oversized-page manifest test.
- **Sources:** our design; PUB-007's sketch in `01-forms-publishing-automations-api.md`; the server-rendered contract of NJS-001 and XAR-001's manifest rules read in the tree.
- **Baseline:** `[~]` the render path and the export job exist; the archive writer and the menu choice are `[ ]` new.
- **Arabic and RTL:** Pages export with their direction and fonts intact, per SIT-001's rendering; the manifest is UTF-8 with ASCII field names, per XAR-001.

### STX-002 What does not survive the move is stated on the page and in the manifest

- **Parent / sub-features:** STX-001. Children: none.
- **What it does:** A static copy cannot carry anything that needs our server: forms stop accepting, search stops searching, live embeds freeze, and the export states each loss in the manifest and on a stated line in the affected pages, because a site that looks alive but answers nothing is a trap for its visitors.
- **Rules and edge cases:**
  - 1. A form block renders as the form's fields with a stated line that submission is closed here, and the submit control is removed, never left to fail silently; the owner is told the form keeps working on the hosted site only.
  - 2. Site search renders as a stated note in place of the box, since there is no index to query; per SIT-009.3's discipline, the note names what was there.
  - 3. An interactive block renders as its static statement exactly as SIT-009's print rule renders it, one rule serving both doors.
  - 4. A live embed renders as the placeholder naming the embed, per SIT-009's rule 9, never a broken frame.
  - 5. Visitor-dependent surfaces (comments, the feedback widget of 30's family) do not render at all and are listed in the manifest, because a comment box that accepts into the void is worse than none.
- **Data:** none.
- **API and events:** none.
- **UI:** the stated lines inside the rendered pages; the manifest's loss list.
- **Repo placement:** the render pass's loss handlers (`new`), tests (`new`).
- **Dependencies:** SIT-009's family; FRS-001's family (the hosted form keeps its own life); 30's family.
- **Acceptance:**
  - [ ] No exported control accepts input into nothing.
  - [ ] Every loss appears in the manifest with its reason.
- **Test plan:** a form-page export test; an embed placeholder test; a manifest loss-list test.
- **Sources:** our design; SIT-009's static-render rules read in the tree and reused rather than restated.
- **Baseline:** `[ ]` the loss handlers are new; the static shapes they reuse from SIT-009 are `[x]` spec'd.
- **Arabic and RTL:** The stated loss lines are translated like every other page string and mirror with the page.
