# 15.12 Workspace creation and first-run defaults

Header: repo read at branch head `97d365d5` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns creating a hosted workspace: who may create one, what it starts with, the slug, the first owner, and what an empty workspace does. The app's own first-run and onboarding is folder 16 (`16-mobile-native-accessibility/11-first-run-and-onboarding.md`, ONB entries) and is not repeated here; settings inside an existing workspace are `04-admin-and-workspace-controls.md` (ADX-005).

Read in the tree before writing:

- `packages/db/src/schema.ts` has no workspace, member, invite or slug table. Every table here is `[ ]` new with a migration placeholder.
- The app is single-workspace in the tree: there is no tenant column anywhere, so adding one is the largest schema change in this folder and is called out in WCR-001.
- `packages/core/src/permissions/index.ts` is the capability model the first owner's role comes from (PRM-003).
- The defaults this file sets are read from the limit table (ENT-001) and the retention settings (RET-001), so they are not restated here as numbers.

### WCR-001 A workspace is created with one owner and nothing else

- **Parent / sub-features:** root of 15.12. Children WCR-002 (slug), WCR-003 (defaults), WCR-004 (empty).
- **What it does:** Creating a workspace produces exactly one owner, the creator, a free plan, default settings, no content and no other member, and the whole creation is one transaction.
- **Rules and edge cases:**
  - 1. The creator becomes the owner with the full capability set (PRM-003), and the workspace cannot exist for even one request with zero owners.
  - 2. The plan starts free, and a paid plan is chosen later through the billing path (BIL-002), never during creation.
  - 3. Creation is one transaction: a failure leaves no workspace, no member and no settings rows behind.
  - 4. The workspace is single-workspace-app compatible: the schema change is a workspace id on every tenant-scoped table, and WCR-001 states that the migration is the largest in this folder and needs the MIG-002 expand/backfill/contract sequence.
  - 5. A user can belong to more than one workspace, and the app states which one is active before any write.
  - 6. Creating a workspace is rate-limited per user with a stated number, because it is an abuse vector for storage and email (FRS-005 has the same reasoning for public forms).
  - 7. A created workspace is immediately usable offline for local features, because local features do not depend on the hosted record (PLN-001).
  - 8. The creation response returns the workspace id, its slug and the owner's role, and nothing else that the client has to guess.
  - 9. A test creates a workspace and asserts one member, one owner role, zero content rows and a free plan.
  - 10. A forced failure mid-creation leaves the database with no trace, asserted by counting rows before and after.
- **Data:** `workspaces(id, name, slug, created_at, created_by, plan_id)` and `workspace_members` (`new`), migration number placeholder.
- **API and events:** `POST /api/workspaces` (`new`). Events `workspace.created`.
- **UI:** the create-workspace screen, reached from the workspace switcher.
- **Repo placement:** core `packages/core/src/workspace/create.ts` (`new`), repo `packages/db/src/repos/workspaces.ts` (`new`), tests (`new`).
- **Dependencies:** ADX-001, PRM-003, ENT-002, MIG-002.
- **Acceptance:**
  - [ ] A workspace never exists with zero owners.
  - [ ] Creation starts on the free plan.
  - [ ] A failure leaves no rows.
  - [ ] A user can hold more than one workspace and the active one is stated.
  - [ ] Creation is rate-limited per user.
- **Test plan:** a creation-shape test; a forced-failure test; a multi-workspace test; a rate-limit test.
- **Sources:** our design; the absence of any tenant column in `packages/db/src/schema.ts` is why rule 4 exists.
- **Baseline:** `[ ]` no workspace table exists.
- **Arabic and RTL:** The create screen mirrors; a workspace name in Arabic is kept as typed and the slug is derived separately (WCR-002).

### WCR-002 A slug is unique, reserved-word safe and changeable once

- **Parent / sub-features:** WCR-001. Children WCR-002.1 (derivation), WCR-002.2 (reserved), WCR-002.3 (change).
- **What it does:** A workspace slug is derived from the name when the name is Latin, asked for when it is not, is unique across the service, avoids reserved words, and can be changed once without breaking links.
- **Rules and edge cases:**
  - 1. A Latin name derives a slug by lowercasing and replacing separators; a name in Arabic or another non-Latin script does not derive a slug at all, because a transliteration we generate would be a guess, so the creator is asked.
  - 2. The slug is unique across the service, checked in the same transaction as creation so a race cannot create two.
  - 3. Reserved words (api, admin, app, www, help, status, support and the route names we serve) are refused with a message naming the reason.
  - 4. The slug is 3 to 40 characters of lowercase Latin letters, digits and hyphens, and cannot start or end with a hyphen.
  - 5. The first change is allowed for a stated window and is free; later changes are refused with the reason, because every old link would break.
  - 6. A change keeps a redirect from the old slug for a stated period, using the same mechanism as site redirects (NAV-003).
  - 7. The slug appears in URLs the workspace shares, so the create screen states that it is public.
  - 8. A slug is never reused by another workspace while its redirect is alive, so an old link cannot silently point at someone else's workspace.
  - 9. A test creates two workspaces with the same derived slug and asserts the second is asked to choose, not given a suffix silently.
  - 10. A test asserts an Arabic name produces no derived slug and the field is required.
- **Data:** `workspaces.slug` unique index (`new`).
- **API and events:** `GET /api/workspaces/slug-available?slug=` (`new`). Events `workspace.slug.changed`.
- **UI:** the slug field with availability feedback and the reserved-word message.
- **Repo placement:** core `packages/core/src/workspace/slug.ts` (`new`), tests (`new`).
- **Dependencies:** WCR-001, NAV-003.
- **Acceptance:**
  - [ ] An Arabic name derives no slug and the field is required.
  - [ ] Uniqueness is checked in the creating transaction.
  - [ ] Reserved words are refused with a reason.
  - [ ] The first change is allowed and later ones are refused.
  - [ ] An old slug redirects and is not reused while the redirect lives.
- **Test plan:** a derivation test for Latin and Arabic names; a race test with two concurrent creates; a reserved-word test; a redirect test.
- **Sources:** our design; the redirect mechanism is NAV-003's.
- **Baseline:** `[ ]` no slug exists.
- **Arabic and RTL:** This entry exists because of the Arabic case: we refuse to transliterate a name automatically, and the field's own direction is left to right because a slug is Latin.

### WCR-003 First-run defaults come from one place and are visible

- **Parent / sub-features:** WCR-001. Children WCR-003.1 (defaults), WCR-003.2 (visibility).
- **What it does:** A new workspace starts with a stated default language, week start, retention periods, limit set and notification defaults, and the create screen shows them before the workspace exists.
- **Rules and edge cases:**
  - 1. Every default is read from its owning table (ADX-005 settings, RET-001 retention, ENT-001 limits), not restated in creation code.
  - 2. The default language is the creator's own locale, not a fixed English default, and a member can override it (ADX-005 rule 3).
  - 3. The default week start follows the creator's locale, and the create screen says which one will be used.
  - 4. Retention defaults are the longest option, because a new workspace should not delete anything before its owner has decided.
  - 5. Notification defaults are on for the owner only, because there is nobody else yet.
  - 6. The create screen shows the defaults in one short list with a link to change them after creation; it does not offer a full settings form during creation.
  - 7. A default that changes later does not retroactively change an existing workspace (LIM-001 rule 6), and the settings screen says when each value was set.
  - 8. The workspace records which defaults it was created with, so a support question about an old workspace has an answer.
  - 9. A test creates a workspace in an Arabic locale and asserts the language, week start and retention values.
  - 10. A test changes a default in the table and asserts a new workspace gets it and an existing one does not.
- **Data:** settings and retention rows created at creation, plus a `created_with` snapshot (`new`).
- **API and events:** part of `POST /api/workspaces`. Events none.
- **UI:** the defaults list on the create screen.
- **Repo placement:** core `packages/core/src/workspace/defaults.ts` (`new`), tests (`new`).
- **Dependencies:** ADX-005, RET-001, ENT-001, WCR-001.
- **Acceptance:**
  - [ ] Defaults come from their owning tables.
  - [ ] The default language is the creator's locale.
  - [ ] Retention defaults to the longest option.
  - [ ] The create screen lists the defaults before creation.
  - [ ] A later default change affects new workspaces only.
- **Test plan:** an Arabic-locale creation test; a defaults-table change test; a snapshot test.
- **Sources:** our design.
- **Baseline:** `[ ]` no defaults path exists.
- **Arabic and RTL:** The defaults list is translated and mirrors; the language and week start are exactly the values an Arabic creator will check first.

### WCR-004 An empty workspace can be deleted immediately, with no grace period

- **Parent / sub-features:** WCR-001. Children WCR-004.1 (empty), WCR-004.2 (not empty).
- **What it does:** A workspace with no content beyond its owner and settings can be deleted in one step, because the two-step grace period in ADX-006 exists to protect content that an empty workspace does not have.
- **Rules and edge cases:**
  - 1. Emptiness is defined: no pages, no cards, no form responses, no members beyond the owner, no uploads, and no export archives.
  - 2. The delete is one action with a typed confirmation of the workspace name, and no grace period.
  - 3. A workspace that was ever non-empty is not empty even if everything was deleted, because tombstones and history exist (RET-003); the check uses that rule, not a current row count.
  - 4. A workspace created by mistake and left empty is cleaned up by a scheduled job after a stated period, with a notice first (OPS-003).
  - 5. The deletion frees the slug immediately, unlike a slug change (WCR-002 rule 8), because there is no content to redirect to.
  - 6. The deletion records the id, the date and the actor and no content.
  - 7. A test creates an empty workspace, deletes it in one step, and asserts the slug is free and the rows are gone.
  - 8. A test creates a workspace, adds a page, deletes the page, and asserts the workspace is no longer eligible for the one-step path.
  - 9. The owner is told at creation that an empty workspace can be removed immediately, so the low friction is not a surprise.
  - 10. A workspace whose owner account is deleted follows the ADX-004 succession rule, not this one.
- **Data:** reads the content tables and `tombstones`.
- **API and events:** `DELETE /api/workspaces/:id` with the empty check (`new`). Events `workspace.deleted`.
- **UI:** the delete action in workspace settings, enabled only when empty.
- **Repo placement:** core `packages/core/src/workspace/empty.ts` (`new`), tests (`new`).
- **Dependencies:** ADX-006, RET-003, WCR-002, WCR-001.
- **Acceptance:**
  - [ ] Emptiness is defined by the listed checks.
  - [ ] A workspace that was ever non-empty is not eligible.
  - [ ] The slug is freed immediately.
  - [ ] The scheduled cleanup notifies before it deletes.
  - [ ] An owner-account deletion follows the succession rule instead.
- **Test plan:** an empty-delete test; an emptied-after-use test; a slug-free test; a succession test.
- **Sources:** our design; ADX-006 owns the two-step path this entry is an exception to.
- **Baseline:** `[ ]` no workspace delete exists.
- **Arabic and RTL:** The confirmation field is the workspace name as authored; the dialog mirrors.
