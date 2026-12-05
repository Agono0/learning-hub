# AppFlowy Feature Inventory - Chunk 5: Templates

Scope: user-facing template capabilities. Conventions: **verified** = observed on cited official source; **proposal** = inference; **unknown** = not found. All "Proposed test" items are proposed tests, not verified runtime behavior.

Source URLs used in this chunk:

- T-GAL: https://appflowy.com/templates
- T-PM: https://appflowy.com/templates/project-management-template
- T-MENTEE: https://docs.appflowy.io/docs/appflowy/community/appflowy-mentorship-program/mentorship-2022/mentee-projects/templates (2022 mentorship doc; flagged older)
- B-TASK: https://appflowy.com/blog/project-task-expense-tracker
- B-FORM: https://appflowy.com/blog/appflowy-database-formulas
- The full observed template page list comes from the official sitemap: https://appflowy.com/sitemap.xml (~66 template URLs observed)

## 1. Template gallery (web)

### 1.1 Browsable template gallery

- Behavior/UX: An official template gallery at appflowy.com/templates offers ready-to-use templates for docs, wikis, and projects, organized into categories: Featured, New templates, Project Management, Engineering, Startups, Education, Marketing, Management, Human Resources, Sales & CRM, Team Meetings, AI-powered, Docs, Wiki, Database, Kanban, Product & Design. Templates are attributed to AppFlowy and to third-party creators (observed: Airtable, Trello, HubSpot, Zapier, Template Studio, Manager Tools, GreenPhy Consulting, named individuals). Status: verified. Source: T-GAL.
- Data-model hint: The gallery is served from a template-center backend (a template-center API path on the AppFlowy cloud domain was observed serving creator avatars from the gallery page). The API shape itself is proposal. Sources: T-GAL (observed asset URL host).
- Proposed test: Each category lists at least one template with a creator attribution and summary; category membership is consistent between the gallery sections.

### 1.2 Template detail pages

- Behavior/UX: Each template has a dedicated page with a description, intended audience, and getting-started tips (observed example: Project Management template with tips to customize fields, switch views, and invite collaborators). Status: verified. Sources: T-PM, and ~66 template URLs observed in the official sitemap.
- Data-model hint (proposal): detail pages are marketing pages over template-center entries keyed by slug.
- Proposed test: Every gallery card links to a detail page whose slug matches the sitemap entry.

### 1.3 Use-this-template flow

- Behavior/UX: Templates are instantiated via "Start with this template" / "Use this template", which asks the user to choose a workspace and space, then creates a copy. Copies are independent: two related templates copied separately keep separate project lists until the user reorganizes. Template content can bundle linked database pairs wired with relations, rollups, and formulas (observed: Project Completion Tracker, Project Expense Tracker, Project Budget, Deadline Tracker). Status: verified. Sources: B-TASK, B-FORM.
- Data-model hint (proposal): instantiation deep-copies the template's page tree, databases, and their inter-references into the chosen space, remapping ids so internal relation/rollup references keep pointing inside the copy.
- Proposed test: After instantiation, a template's rollup computes from the copy's own rows, not the gallery original; editing the copy never affects the source template.

## 2. Template import/export format (older doc, flagged)

### 2.1 Export pages as a template ZIP

- Behavior/UX: A template feature lets users export existing pages as templates in ZIP format and import a ZIP to recreate the original structure with content, including nested pages and databases, while maintaining references between referenced databases and linked pages, and including assets when exporting a document. Status: verified as documented in a 2022 mentorship doc; currency not re-confirmed by a recent source. Source: T-MENTEE (flagged older).
- Data-model hint: Verified as documented (T-MENTEE): export generates a `config.json` capturing page structure and configuration from the current view data, plus the exported pages/databases and assets, zipped into one file; import reads the same config to rebuild the structure. Default export location was a `documents/template/` folder.
- Proposed test: Exporting a page tree with an inline linked database and an image, then importing the ZIP into a fresh workspace, recreates nesting, the linked view binding, and the image.

### 2.2 Template marketplace direction

- The 2022 doc names a community template marketplace as a planned later feature; the current gallery (T-GAL) with third-party creators is consistent with that direction but the marketplace mechanics (creator submission, review) are not documented in observed sources. Status: unknown.
- Proposed test: n/a (roadmap item).

## 3. Relationship to other areas

- Templates instantiate databases with relations/rollups/formulas: chunk 2.
- Templates bundle wiki/docs pages with 20+ content types (per T-GAL wiki category copy): chunk 1.
- Whether templates can be shared peer-to-peer as ZIP in current versions: see import/export chunk.

## 4. Gaps and unknowns

- In-app template browsing (vs the web gallery): no official page observed describing an in-app template picker; the blogs route through the web gallery's "Use this template". Status: unknown.
- User-defined template creation in current versions (save current page as reusable template without manual ZIP handling): unknown; only the 2022 import/export design is documented.
- Creator submission process for the gallery: unknown.
