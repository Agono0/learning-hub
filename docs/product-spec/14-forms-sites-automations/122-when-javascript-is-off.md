# 14.122 When JavaScript is off

Header: repo read at branch head `c4c88720` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the no-JavaScript stance for the surfaces strangers touch: published forms, published sites and embeds. The publishing model is `03-form-publishing-and-responses.md` (FRS-001); sites are `04-public-sites-and-wikis.md` (SIT-001); embeds are `10-embeds-and-cross-origin.md`. The repo has no public form render route yet, so this file is the decision those routes will be built against, marked as such.

Read in the tree before writing:

- FRS-001's publish path (the route this stance constrains)

### NJS-001 A published form renders and submits with JavaScript disabled

- **Parent / sub-features:** FRS-001.
- **What it does:** The public form page is server-rendered HTML; answering and submitting work as a plain form post, so a respondent on a locked-down browser, a slow connection or a reader with scripts off can still answer.
- **Rules and edge cases:**
  - 1. The respondent's side of a published form is a stranger-facing surface, and strangers get the floor we can guarantee: HTML that works before a single script runs, because a school computer or a decade-old phone should not decide who gets to answer.
  - 2. Progressive enhancement layers on top: conditional logic, progress save and resume (02's family) are script features, and the no-script path presents the whole form linearly with every question visible, because a hidden question that can never appear is an answer the form refuses to receive.
  - 3. A form whose logic makes a linear render contradictory (a later question pipes an earlier answer, 55's family) still renders; the pipe reads as the question's plain text, and the owner is warned at publish time that piping needs scripts, stated in the publish checklist rather than discovered by respondents.
  - 4. File upload (the attachment field) degrades to the browser's native file input; the drag-and-drop layer is the enhancement, never the requirement.
  - 5. Spam protection (81's family) must not depend on scripts alone; the no-script path gets the server-side check, because a captcha wall that only renders with scripts turns this stance into a lie for exactly the people it serves.
  - 6. A test runs a full submit with scripts disabled in a headless browser.
- **Data:** none.
- **API and events:** the submit endpoint accepts the plain post; the response lands in the same pipeline (FRS-002).
- **UI:** the server-rendered form page.
- **Repo placement:** the public form route (`apps/web`, `new`), the no-script submit handler beside FRS-002's path.
- **Dependencies:** FRS-001; FRS-002; 02's family; 55's family; 81's family.
- **Acceptance:**
  - [ ] A scripted-off browser completes a submit end to end; the publish checklist warns about script-only features.
- **Test plan:** the headless no-script submit; the checklist warning test.
- **Sources:** our design.
- **Baseline:** [ ] no public form route exists; this is the build contract.
- **Arabic and RTL:** the server render carries direction from the form's language without any script (CCS-001's stance).

### NJS-002 Published sites read fully without scripts; embeds degrade to a link

- **Parent / sub-features:** NJS-001.
- **What it does:** A published site is server-rendered reading matter - navigation, search landing and pages work without scripts - and an embedded form or page in a no-script host falls back to a link to the full page.
- **Rules and edge cases:**
  - 1. Site search (11's family) degrades to a server round trip: the box is a plain form whose GET lands on a results page, because finding a page is reading, and reading is the no-script floor.
  - 2. The embed fallback link opens the canonical page (10's family), stated in the snippet itself as a `noscript` block, because an embed that vanishes leaves a hole in someone else's page with no explanation.
  - 3. The owner's builder and admin surfaces make no no-script promise; those are signed-in tools, stated here so the stance's boundary is explicit and the test suite knows what not to test.
  - 4. A test covers the site's no-script read path and the embed's noscript block.
- **Data:** none.
- **API and events:** none.
- **UI:** the server-rendered site pages and the noscript fallback.
- **Repo placement:** the site render (`apps/web`, `new`), the embed snippet template (`edit`).
- **Dependencies:** NJS-001; SIT-001's family; 11's family; 10's family.
- **Acceptance:**
  - [ ] A site is fully readable without scripts; an embed without scripts offers the link.
- **Test plan:** the two cases.
- **Sources:** our design.
- **Baseline:** [ ] none; the render routes are unbuilt.
- **Arabic and RTL:** the server render carries direction per page language.
