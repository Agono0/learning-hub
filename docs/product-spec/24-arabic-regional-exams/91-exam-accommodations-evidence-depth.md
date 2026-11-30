# 24.91 Exam accommodations evidence handling depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-654+). Anchors: accommodations ARE-452, roles ARE-289, audit ARE-170, privacy ARE-585.

### ARE-654 Accommodation request model

- **Parent / sub-features:** ARE-452.
- **What it does:** learners request accommodations per workspace: the request names the accommodation type from a documented list, with an optional note.
- **Rules and edge cases:**
  1. The type list is fixed by the app (extra time, breaks, screen-reader mode, alternative format); custom types go through the note, documented.
  2. Requests are per workspace; the learner sees status (pending, approved, declined, expired) in one place.
  3. The request never requires diagnosis disclosure; the note field is free and optional, stated prominently.
  4. Requests route to the workspace role the workspace configured (default owner).
  5. Every status change notifies the learner per ARE-426 with a plain-language summary.
- **Data:** Request rows with status.
- **API and events:** Workspace routes; exam routes.
- **UI:** Request flow; status surface.
- **Repo placement:** Workspaces; settings.
- **Dependencies:** ARE-289, ARE-426, ARE-452.
- **Acceptance:**
  - [ ] Optional-note enforcement (UI test).
  - [ ] Status notifications (handler test).
- **Test plan:** UI; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both locales ship.

### ARE-655 Evidence attachment handling

- **Parent / sub-features:** ARE-654.
- **What it does:** where a workspace requires supporting documents, attachments upload with strict access: only the configured reviewer role sees them.
- **Rules and edge cases:**
  1. The requirement is a workspace setting; the app never requires evidence by default, stated.
  2. Attachments encrypt at rest per the app's storage rules; access logs per view (ARE-170).
  3. Attachments never appear in exports, analytics or shared surfaces, enforced.
  4. The learner can replace or withdraw attachments while pending.
  5. Retention of attachments follows the request lifecycle: deleted on withdrawal, and on a documented schedule after resolution (default 90 days `proposal`), stated at upload.
- **Data:** Attachment rows with access log.
- **API and events:** Workspace routes.
- **UI:** Attachment flow.
- **Repo placement:** Workspaces; settings.
- **Dependencies:** ARE-170, ARE-289, ARE-654.
- **Acceptance:**
  - [ ] Role-scoped access (handler test).
  - [ ] No export leakage (code review check).
- **Test plan:** Handler; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-656 Approval scope and expiry

- **Parent / sub-features:** ARE-654.
- **What it does:** approvals carry scope (one exam, one term, or standing within the workspace) and can expire; scope and expiry state to the learner plainly.
- **Rules and edge cases:**
  1. Scope choices are fixed; standing approvals require a stated review date.
  2. Expired accommodations stop applying automatically; the learner gets a renewal reminder before expiry.
  3. The approval record lists what it changes in app behavior (for example, time multiplier), factual only.
  4. Scope and expiry render wherever the accommodation applies (slot views, attempt screens).
  5. Changes to scope are new versions; old versions persist for audit.
- **Data:** Approval rows with scope and expiry.
- **API and events:** Workspace routes; exam routes.
- **UI:** Approval surfaces.
- **Repo placement:** Workspaces; exam player; settings.
- **Dependencies:** ARE-170, ARE-452, ARE-651, ARE-654.
- **Acceptance:**
  - [ ] Automatic expiry (unit test).
  - [ ] Renewal reminder (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-657 Accommodation privacy perimeter

- **Parent / sub-features:** ARE-654.
- **What it does:** accommodation data stays inside a documented perimeter: the learner, the reviewer role, and applied effects; nothing else.
- **Rules and edge cases:**
  1. Other members, other teachers without the reviewer role, and group surfaces never see requests or approvals, enforced.
  2. Applied effects (longer slots, extended timers) render without reason labels (ARE-651).
  3. Analytics never segment by accommodation status (ARE-585).
  4. The perimeter states in Settings -> Privacy and in the request flow.
  5. Breach-surface checks are a documented code review item per release.
- **Data:** None beyond request rows.
- **API and events:** Workspace routes.
- **UI:** Privacy copy.
- **Repo placement:** Settings -> Privacy; workspaces.
- **Dependencies:** ARE-585, ARE-651, ARE-654, ARE-655.
- **Acceptance:**
  - [ ] Perimeter enforcement (handler tests).
  - [ ] No analytics segmentation (code review check).
- **Test plan:** Handler; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-658 Decline and appeal path

- **Parent / sub-features:** ARE-654.
- **What it does:** declined requests include the workspace's stated reason category and the appeal path; appeals go to a different reviewer where the workspace has one.
- **Rules and edge cases:**
  1. Reason categories are fixed (insufficient scope, policy, timing); detail goes in an optional note.
  2. The appeal path states in the decline notice, with the expected route (workspace appeal or re-request with changes).
  3. Appeals where no second reviewer exists state that plainly and route to the workspace owner.
  4. Appeal outcomes record like requests, with the same privacy perimeter.
  5. The flow never argues; notices are factual and short, documented in copy guidance.
- **Data:** Appeal rows.
- **API and events:** Workspace routes.
- **UI:** Decline and appeal surfaces.
- **Repo placement:** Workspaces; settings.
- **Dependencies:** ARE-654, ARE-657, HLP-003.
- **Acceptance:**
  - [ ] Reason category required (handler test).
  - [ ] Perimeter on appeals (handler test).
- **Test plan:** Handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both locales ship.

### ARE-659 Accommodation records in attempt bundles

- **Parent / sub-features:** ARE-654.
- **What it does:** attempt bundles (ARE-468) record that an accommodation applied, with the approval id; evidence and notes never enter the bundle.
- **Rules and edge cases:**
  1. The bundle lists applied effects (time multiplier, breaks) with the approval reference.
  2. Evidence attachments and request notes stay outside the bundle, enforced.
  3. Dispute flows (ARE-468) see applied effects, never medical content, stated.
  4. The bundle's accommodation section renders in exports scoped to the learner or authorized reviewers.
  5. The rule documents as a standing privacy invariant.
- **Data:** Bundle accommodation refs.
- **API and events:** Exam routes.
- **UI:** Bundle surfaces.
- **Repo placement:** Results; workspaces.
- **Dependencies:** ARE-468, ARE-654, ARE-655, ARE-657.
- **Acceptance:**
  - [ ] Effects-only bundle section (unit test).
  - [ ] Evidence exclusion (code review check).
- **Test plan:** Unit; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
