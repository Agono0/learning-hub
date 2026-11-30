# Notion research — Chunk 4: Sharing, permissions, publishing, connections

Docs-only feature research for the Learning Hub feature spec. No repo, branch or PR touched. No Notion source code copied.

**Sources observed:** 2026-11-29. **Primary sources:** Notion Help and the Notion developer docs; exact URLs in §10.
**Tags:** **[SV]** source-verified, **[DC]** dated claim (plan/version/date anchor), **[INF]** inferred design idea (proposal only), **[UNK]** unknown (listed in §9).
**Checkboxes** are proposed acceptance tests. None was executed against Notion.

### Overlap notes

- Chunk 1 covers **property-level** access rules (per-column). This chunk covers everything around them: people, roles, page access levels, general access, inheritance, page-level rules driven by person properties, publishing, and connections.
- Chunk 2 covers backlink visibility and block-level permission effects; this chunk covers the permission model those rely on.
- Sharing links here are about access control, not about messaging; no user-facing send behavior is described.

---

## 1. Area map

```
Sharing & permissions
├── People
│   ├── Workspace roles: workspace owner, membership admin, member
│   ├── Temporary members (time-limited, no paid seat)
│   ├── Guests (outside the organization, page-scoped)
│   ├── Groups (members only; group owners; SCIM-synced groups)
│   └── Teamspaces (own members and permission levels; default teamspace)
├── Page sharing
│   ├── Share tab: invite people/groups, access list, copy link, general access
│   ├── Access levels: Full access, Can edit, Can edit content, Can create, Can comment, Can view
│   ├── General access: invited only / everyone at workspace (+hide in search) / anyone with link (+expiry)
│   ├── Inheritance: subpages inherit; Private override; teamspace defaults
│   ├── Broadest-access-wins override
│   └── Access requests and edit-access requests
├── Database page-level access
│   ├── Rules driven by person properties or created-by
│   ├── Per data source rules
│   └── Behavior for viewers with and without database access
├── Groups and teamspaces
├── Connections (API access)
│   ├── Connection added to a page → page and children
│   ├── Content, comment, user and agent capabilities
│   ├── Enterprise page-access control and manager policy
│   └── Capability changes force re-authentication
├── Publishing
│   ├── Public sharing link vs Notion Site
│   ├── Site slug rules, indexing, duplicate-as-template, embed
│   ├── Subpages published by default; metadata exposes contributors
│   └── Enterprise disable switch; no password protection
└── Comments, mentions, reactions
    ├── Page-level, inline, block, database page and property comments
    ├── Resolve / edit / delete / reopen
    ├── Mention notifications and the no-access rule
    └── Reactions on text and comments
```

---

## 2. People and roles

### 2.1 Workspace roles

**[SV]** Three assignable roles: `Workspace owner`, `Membership admin`, `Member`. Roles are changed in `Settings → People` (or `Members`, depending on plan) → `Members` → role dropdown.

- Adding a member: by email with a role, by a secret invite link (join automatically as a paid member; the `Invite link` toggle can be turned off), or automatically through `Allowed email domains` (only domains that existing members' accounts are under).
- On paid plans you are billed per member.

**Testable detail**

- If the inviter lacks invite permission, the UI offers "request to add a member" instead.
- Someone whose email is on an allowed/owner/verified domain is added as a **member**, never a guest, whether they join from onboarding or from a page share.

**Acceptance checks (proposed tests)**

- [ ] Each role can be assigned and takes effect immediately on the member's capabilities.
- [ ] An invite link can be disabled and, once disabled, stops granting membership.
- [ ] A signup with an allowed domain is offered workspace join and, on joining, is billed as a member.
- [ ] A user with no invite permission cannot add a member directly.

### 2.2 Temporary members

**[SV]** A `Temporary member` role grants member-level access until an expiration date (up to one year out), then access is removed automatically. Temporary members do not consume a paid seat. Invites show as pending until accepted; admins can `Edit expiration date` or `Remove from workspace`.

**Acceptance checks (proposed tests)**

- [ ] A temporary member loses access at expiry without manual action.
- [ ] The role cannot be created with an expiration more than one year ahead.
- [ ] A temporary member does not count toward the paid seat count.
- [ ] Extending the date keeps the account active past the original expiry.

### 2.3 Guests

**[SV]** Guests are people outside the organization, added to **pages**, not to the workspace.

- Invite from `Share` on a page, choose an access level, `Invite`. Choosing `Skip for now` ensures they are added as a guest rather than converted to a member.
- Guests need their own Notion account; they receive an email link.
- Adding someone to a page grants access to all its subpages by default, adjustable per subpage.
- Guest limits vary by plan (the number is on the pricing page, not the help page).

**Why a guest invite can fail (documented)**

- Email is on one of the organization's domains (becomes a member).
- The guest's domain is not an allowed email domain for the workspace.
- The workspace or teamspace has prevented guests on that page.
- The workspace has hit its guest limit.
- On Enterprise, the owner may have disabled member-initiated guest invites, in which case invitees are added as members.

**Guest access requests [SV]** — non-members can request access to pages; the feature is on by default for all plans except Enterprise. Plus and Business can turn it off (`Settings → Security → Allow page access requests from non-members`); Free cannot. Requests notify the page creator, who can approve with a chosen access level or ignore.

**Enterprise guest governance [SV]** — owners can enable `Allow members to invite guests to pages` and/or `Allow members to request adding guests`. With requests enabled, members and admins must request; owners are exempt. Requests are approved per page, per guest, and only owners can approve, from the notification or `Settings → Members → Guests`. The workspace-level request setting overrides a teamspace-level guest allowance.

**Acceptance checks (proposed tests)**

- [ ] A guest invite to an address on an owned domain results in a member, and the UI warns before inviting.
- [ ] A guest sees only the pages they were invited to (plus subpages, unless restricted).
- [ ] With page access requests disabled, a non-member's request path is unavailable.
- [ ] On Enterprise with requests enabled, a member's guest invite creates a pending request rather than access.
- [ ] Approving a request grants exactly the requested access level on exactly that page.

### 2.4 Turning guests into members, and removing people

**[SV]** Guests can be upgraded to members in bulk from `Settings → Members → Guests` (`Upgrade {#} guest(s) to member`); non-Enterprise plans also surface `Suggestions`. Removing a member or guest: owner or membership admin, from the Members or Guests tab.

**Removal semantics**

- Removing a member instantly revokes workspace access; pages in their `Private` section are hidden from view (not deleted).
- If the person rejoins within 30 days, their private pages, shared pages, group membership and teamspace membership are restored.

**Acceptance checks (proposed tests)**

- [ ] Upgrading a guest to member preserves their existing page access and adds workspace access.
- [ ] Removing a member hides their private pages from others and does not delete them.
- [ ] Rejoining within 30 days restores private pages, group and teamspace membership.
- [ ] Rejoining after 30 days does not restore them.

### 2.5 Groups

**[SV]** Groups bundle workspace members for access and mentions.

- Created by workspace owners and membership admins: `Settings → Members → Groups → Create a group`, with optional icon.
- Membership search splits into `In this group` and `Not in group`; add one or several at a time; remove individuals.
- **Only members can belong to groups; guests cannot.**
- Group owners: the creator becomes one by default; owners and membership admins can `Make group owner` or `Remove from group`. Group owners can add/remove members, rename, delete, assign other owners, and create teamspaces from the group, but cannot manage other groups.
- `Synced` (SCIM-managed) groups are controlled by the identity provider; edits in Notion can be overwritten.
- Enterprise owners can restrict group creation to owners and membership admins.
- Groups can be shared on pages (same access levels as people, with `Can edit` gated to paid plans) and added to teamspaces.
- Groups can be @-mentioned in pages and in person properties; a person property can be configured to notify groups when mentioned (groups are **not** notified by default).

**Acceptance checks (proposed tests)**

- [ ] A guest cannot be added to a group.
- [ ] Sharing a page with a group grants the level to all current members and to members added later.
- [ ] A synced group rejects rename or membership edits made in Notion, with a warning.
- [ ] Group mention notification is off by default and can be enabled per person property.
- [ ] Group owners can manage only the groups they own.

### 2.6 Teamspaces

**[SV]** Teamspaces are spaces with their own members and permission levels, managed by teamspace owners.

- Pages can be created inside a teamspace or dragged into it from the sidebar.
- Pages inside a **default teamspace** are accessible to everyone in the workspace except restricted members. `Teamspace settings → Members → Permissions` shows `Default` when a teamspace is a default one.
- Teamspace owners can set default permissions for new pages; changing them later requires per-page changes.
- Guests and groups can be added to teamspaces (groups via `Teamspace settings`).

**Acceptance checks (proposed tests)**

- [ ] A page created in a teamspace inherits the teamspace's default permissions.
- [ ] Everyone in the workspace can open pages in a default teamspace, except restricted members.
- [ ] A non-member of a non-default teamspace cannot open its pages without an explicit grant.
- [ ] Changing teamspace defaults affects only pages created afterwards.

---

## 3. Page sharing

### 3.1 The Share surface

**[SV]** `Share` at the top of any page opens:

- Invite people, groups, or guests by name or email.
- The current access list with a per-entry access level dropdown.
- A copyable page link.
- A `Publish` tab for publishing to the web.
- `General access` configuration.

**Testable detail**

- Pages shared with specific members appear in the `Shared` sidebar section.
- Permission-change requests from others appear in the owner's `Inbox` for approval or rejection.

**Acceptance checks (proposed tests)**

- [ ] The access list shows every person, group and teamspace with an explicit level.
- [ ] Changing a level takes effect on the next request by that person.
- [ ] A page shared with one member appears under `Shared` for that member only.
- [ ] An access-change request can be approved or rejected from the inbox.

### 3.2 Access levels

**[SV]** Six levels, with different applicability:

| Level              | What it allows                                                                                                                | Where it applies                                      |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| `Full access`      | Edit content and share the page with anyone                                                                                   | Any page                                              |
| `Can edit`         | Edit content, cannot share                                                                                                    | Any page                                              |
| `Can edit content` | Create and edit pages in the database and their property values; cannot change structure, properties, views, sorts or filters | Database pages only                                   |
| `Can create`       | Create new pages in the database, cannot view or edit existing pages not individually granted                                 | Database pages only; Business and Enterprise **[DC]** |
| `Can comment`      | Read and comment; no edit or share                                                                                            | Any page                                              |
| `Can view`         | Read only                                                                                                                     | Any page                                              |

**Design intent worth copying:** `Can create` exists for intake surfaces (IT tickets, task requests, form responses) where contributors must submit without seeing others' entries.

**Acceptance checks (proposed tests)**

- [ ] `Can edit` cannot change the share list; `Full access` can.
- [ ] `Can edit content` cannot add or remove properties, views, filters or sorts.
- [ ] `Can create` lets a user create a page but not open a page they were not granted.
- [ ] `Can comment` cannot edit block content.
- [ ] `Can view` cannot comment.
- [ ] Levels not valid for the object type are not offered.

### 3.3 General access

**[SV]** Three modes, each with an assignable level:

1. `Only people invited`.
2. `Everyone at {workspace}` — reachable by search or link; a `Hide in search` toggle hides it from people who have not visited it and do not hold the link.
3. `Anyone on the web with link` — works for non-members and non-users; visitors must be signed in to comment or edit; `Link expires` sets a time or date.

Enterprise owners can disable public sharing links entirely (`Settings → Security → Disable publishing sites, forms and public links`).

**Testable detail (documented leak paths)**
A page set to `Anyone with link` can be reachable even by people without the direct link when:

- it is mentioned in, or linked from, a more broadly shared page;
- it is linked through a two-way relation to a more broadly shared page;
- it is nested inside a more broadly shared page.

**Acceptance checks (proposed tests)**

- [ ] `Hide in search` hides the page from non-visitors while keeping the link working.
- [ ] A link expiry blocks access after the chosen time.
- [ ] A workspace-only page is not reachable by a signed-out visitor.
- [ ] With public links disabled at the workspace level, the mode is unavailable and existing public links stop working.
- [ ] The three documented leak paths are each tested and either closed or explicitly accepted.

### 3.4 Inheritance and overrides

**[SV]**

- A subpage inherits its parent's permissions; changing them requires editing the subpage.
- Moving a shared page into `Private` removes everyone else's access **on that page only**; subpage permissions stay as they are.
- Notion applies the **broadest** access a person has: a person-level `Can view` plus workspace-wide `Full access` results in `Full access`.
- Teamspace defaults apply to new pages.

**Data-model hint (proposal)**

```
grant { subject: user|group|teamspace|workspace|public, level, scope: page|database|property }
effective_level(person, page) = max(all grants that reach the page, inherited parent grants)
```

Compute effective access at request time from the full set of grants; never store a single "current level" per page, because the broadest-wins rule makes it unstable.

**Acceptance checks (proposed tests)**

- [ ] A subpage created under a shared parent is accessible to the same people.
- [ ] Restricting a subpage does not change the parent.
- [ ] Moving a page to Private revokes access on that page and leaves subpages unchanged.
- [ ] A person with two conflicting grants receives the broader one.
- [ ] Removing a workspace-wide grant falls back to the person's remaining grants, not to no access.

### 3.5 Database page-level access

**[SV]** On Business and Enterprise **[DC]**, a database with at least one person property (or a created-by property) can grant access per row:

1. Open the **source** database (not a linked view) → `Share` → `Page-level access` → `Add a new rule`.
2. Choose a person or created-by property, choose an access level, `Create rule`.
3. With multiple data sources, each source can have its own rules; toggle between sources in the Share menu.
4. Delete a rule from its dropdown.

**Behavior**

- Rules apply across all views of the database, including linked views.
- People named in the property are notified by default; groups are not.
- If the person already has database access, the rule adds to it (a commenter assigned a row can then edit that row).
- If the person has **no** database access, they cannot open the database at all; they reach their row through the assignment notification or through a linked view shared with them.
- Such a person cannot create new pages in the database; a form is the documented way to allow that.
- The broadest-access rule still applies: a workspace-wide grant can override a narrow rule.

**Acceptance checks (proposed tests)**

- [ ] A rule on a person property grants exactly that level on rows where the person appears.
- [ ] Rules apply in linked views.
- [ ] A person without database access can open their assigned row from the notification but cannot open the database itself.
- [ ] A person granted only via a rule cannot create pages; a form path exists.
- [ ] A workspace-wide grant supersedes a restrictive rule.
- [ ] Deleting a rule removes the derived access on the next request.

### 3.6 Access requests

**[SV]** Opening a page without access offers `No access` → send a request, notifying the page's creators or editors, who accept or deny. A viewer with view or comment access can request edit access from `Share`; the request goes to the page creator and can be accepted or ignored, with a notification on acceptance.

**Acceptance checks (proposed tests)**

- [ ] A request reaches only the page's creators/editors.
- [ ] Accepting grants the requested level; denying leaves access unchanged.
- [ ] A second request is not sent while one is pending.

---

## 4. Connections (API access)

**[SV]** Connections follow a permission model similar to user sharing: a connection must be added to the specific page where it will act.

- Add: page `•••` → `More` → `Connections` → `Add connections`; remove with `Disconnect` on the connection's name.
- **Access scope:** "If a connection is added to a page, then the connection can access the page's children." Access is granted to the resource and its children.
- Connections are added to a workspace from `Settings → Connections` (members and owners), grouped by app; a developer can restrict a connection to specific workspaces, in which case the install fails with an error.

**Capabilities [SV]** — capabilities gate both endpoints and returned fields:

| Group    | Capabilities                                                                                               |
| -------- | ---------------------------------------------------------------------------------------------------------- |
| Content  | `Read content`, `Update content`, `Insert content` (any combination)                                       |
| Comments | `Read comments`, `Insert comments`                                                                         |
| Agent    | `View sessions and interact with agents`, `Edit selected agents`                                           |
| User     | `No user information`, `User information without email addresses`, `User information with email addresses` |

Notes:

- `Insert content` alone allows creating but not reading full objects.
- A comment-only connection can still retrieve its own bot user.
- User capability levels control whether user objects include name, photo and email, and gate `List all users` and `Retrieve a user`.
- For public connections, changing capabilities requires users to re-authenticate.
- Requesting the minimum capabilities is recommended because it improves installability.

**Enterprise controls [SV]** — owners can restrict who adds connections and who manages page access; `Settings → Connections → Manage → ••• → Manage page access` sets allowed pages and whether access can be managed by `Connection owners & workspace members` or `Connection owners only`. Each connection has one or more owners, all of whom can retrieve its API token.

**Data-model hint (proposal)**
Treat a connection as a principal with its own grants (`read`, `update`, `insert`, `comment_read`, `comment_insert`) evaluated alongside user grants. Adding a connection to a page is a grant on that page subtree, not a workspace-wide key. Never let a capability imply access to content the connection was not added to.

**Acceptance checks (proposed tests)**

- [ ] A connection added to a page can read and write that page's children, per its capabilities.
- [ ] A connection with only `Read content` cannot update or create.
- [ ] A connection with only `Insert content` cannot read full objects back.
- [ ] With `No user information`, user objects omit name, photo and email.
- [ ] Changing capabilities invalidates existing public-connection authorization.
- [ ] Disconnecting removes access on the next request.
- [ ] Enterprise page-access restrictions limit a connection even when a member adds it elsewhere.

---

## 5. Publishing

### 5.1 Two different things

**[SV]** Notion separates:

| Mechanism                                           | What it gives                                                                                       | Where configured           |
| --------------------------------------------------- | --------------------------------------------------------------------------------------------------- | -------------------------- |
| Public sharing link (`Anyone on the web with link`) | Access to the page for anyone holding the URL; collaboration still requires sign-in                 | `Share` → `General access` |
| Notion Site (`Publish`)                             | A published website with a domain, optional search indexing, theming, embeds, duplicate-as-template | `Share` → `Publish`        |

The help page states the distinction explicitly, and the two settings are independent: unpublishing a Site does **not** turn off `Anyone on the web with link`.

### 5.2 Publishing a Site

**[SV]**

- `Share` → `Publish` → `Publish`; `View site` opens the live page; edits to the page update the site automatically.
- Publishing publishes **all subpages** by default, including their subpages; individual subpages can be restricted to hide them from public view.
- Site settings: copy the live link; customize the slug (paid); `Site customization`; `Search engine indexing` → `Discoverable on the web` (paid plans can also edit link title and description); `Duplicate as template` toggle; `Embed this page` (copy code, optional `Show page title`); `All published sites`.
- Claiming one `notion.site` domain; custom domains are a paid add-on; analytics/themes/SEO on paid plans.

**Slug rules**

- Letters, numbers and hyphens only; up to 60 characters.
- Home pages cannot have slugs.
- Slugs are set per Site, not inherited by subpages.
- A slug cannot repeat across pages in a workspace, even on different domains.
- A permanently deleted page's slug cannot be reused; change the slug before deleting if it may be wanted later.

**Indexing:** can take up to four weeks to appear in search results.

**Metadata disclosure [SV]:** when a page is published, or shared as `Anyone on the web with link`, the page's metadata includes the names, profile photos and email addresses of Notion users who contributed to it.

**Visitor behavior**

- Anyone can view; viewers can toggle database views and open database pages.
- Depending on settings, viewers may duplicate or search the site.

**Unpublish:** `Share` → `Publish` → `Unpublish`, then separately remove `Anyone on the web with link` to actually close access.

**No password protection [SV]** — the documented alternative is inviting the person as a member/guest.

**Acceptance checks (proposed tests)**

- [ ] Publishing a page makes it and all subpages publicly viewable.
- [ ] Restricting a subpage keeps it out of the published site while the parent stays live.
- [ ] Unpublishing leaves the public link active if `Anyone on the web with link` is still set, and the UI says so.
- [ ] A slug rejects characters outside letters/numbers/hyphens and lengths over 60.
- [ ] Two pages in one workspace cannot hold the same slug.
- [ ] A deleted page's slug cannot be reassigned.
- [ ] Published metadata exposes contributor names, photos and emails, and this is surfaced before publishing.
- [ ] With `Duplicate as template` off, site visitors cannot duplicate the page.
- [ ] `Embed this page` code renders the page inside an external site with an optional title.

### 5.3 Workspace-level publishing controls

**[SV]** Enterprise owners can toggle `Disable publishing sites, forms, and public links` in `Settings → Security`. Turning it on takes down already-live Sites and blocks new form sharing to the web.

**Acceptance checks (proposed tests)**

- [ ] Enabling the control takes existing published Sites offline.
- [ ] Enabling the control prevents new public form links.
- [ ] Disabling it again does not automatically republish anything.

---

## 6. Comments, mentions and reactions

### 6.1 Comment surfaces

**[SV]** Comments can attach at several levels:

- **Page-level discussion** — hover the top of the page → `Add comment`.
- **Inline** — select text → `Comment`; block `⋮⋮` → `Comment`; hover a block → `💬`; shortcut `cmd/ctrl + shift + M`.
- **Comments pane** — `💬` at the top; unread indicated by a red dot; filter by person or status; threads sorted by most recent reply; the pane does **not** re-sort while open (reopen to refresh).
- **Database page comments** — from the page, from `💬` in a table, from `⋮⋮` in table/list, `•••` in gallery/board, right-click in any view except timeline; in timeline only when the table pane is open.
- **Database property comments** — see chunk 1 §3.6.

**Behavior**

- Resolve with ✔️; edit or delete via `•••`; reopen from `💬` → filter `Resolved` → `↪️`.
- You cannot comment on multiple blocks at once, but you can select text spanning blocks and comment.
- Inline comment display: `•••` → `Customize page` → `Inline comments` → `Default` (all comments at the right) or `Minimal` (icons only).

**Acceptance checks (proposed tests)**

- [ ] A page-level comment and an inline comment are visually distinct and both appear in the pane.
- [ ] Resolving a comment removes it from the default view and reopening restores it.
- [ ] Selecting across blocks allows one comment; selecting two separate blocks does not.
- [ ] The pane keeps its order while open and re-sorts after reopening.
- [ ] `Minimal` mode collapses comments to icons without losing them.

### 6.2 Mentions

**[SV]**

- `@` + person or group name, resolved from a live search; `@` + page title; `@` + a date or the words today/tomorrow/yesterday (which resolve to dates over time).
- Mentioning in a database page body or adding someone to a person property produces the same kind of notification.
- Renaming a mentioned page updates the mention text everywhere.
- Hovering a group mention previews up to 10 members; the full list is in `Settings → Members → Groups`.

**Notification rules [SV]**

- Mentions and comment replies always arrive and cannot be filtered off; they appear under the `Mentions` inbox filter.
- If the mentioned person lacks access to the page, **they are not notified**.
- If Notion is open on any device, the person gets an inbox badge rather than email; if Notion is closed, they get email.

**Acceptance checks (proposed tests)**

- [ ] Mentioning a user without page access produces no notification and no title leak.
- [ ] Mentioning a group notifies members according to the group notification setting.
- [ ] Mention notifications cannot be disabled by inbox filters.
- [ ] Renaming a page updates existing mentions' displayed text.
- [ ] A date mention resolves relative words to concrete dates as time passes.

### 6.3 Reactions

**[SV]** Reactions apply to selected text (`🙂` in the selection menu) and to comments (`🙂` at the top right of the comment). They are per-user and do not change content.

**Acceptance checks (proposed tests)**

- [ ] Text reactions are visible to all viewers with page access.
- [ ] Comment reactions are independent of the comment's edit history.
- [ ] Removing a reaction is possible and leaves no residue.

---

## 7. Limits summary (sharing and publishing)

| Limit                               | Value                                           | Source        |
| ----------------------------------- | ----------------------------------------------- | ------------- |
| Temporary member expiry             | up to 1 year                                    | members help  |
| Removal → rejoin restoration window | 30 days                                         | members help  |
| Group mention preview               | 10 members                                      | comments help |
| Slug characters                     | letters, numbers, hyphens; ≤60                  | Sites help    |
| Slug uniqueness                     | per workspace across domains                    | Sites help    |
| Search indexing delay               | up to 4 weeks                                   | Sites help    |
| Guest limit                         | varies by plan (not published on the help page) | members help  |
| Site domain claims                  | one `notion.site` domain                        | Sites help    |

---

## 8. Inferred design ideas (proposal, not Notion behavior)

All **[INF]**.

1. **Model grants, compute access.** Store grants (subject, level, scope) and compute effective access at request time with a broadest-wins rule. A stored per-page level cannot express inheritance, workspace-wide grants, and person-property rules at once.
2. **Six levels, object-specific.** Reuse one ladder but mark which levels are valid per object type (database pages add `Can edit content` and `Can create`). Intake-only access (`Can create`) is a genuinely useful level for submissions.
3. **Public links and publishing are separate switches.** One controls access, the other controls presentation. Merging them produces the "unpublished but still public" bug Notion explicitly warns about.
4. **Leak paths need explicit tests.** Public pages reachable through mentions, relations and nesting are documented behaviors. Any reimplementation should enumerate these paths and decide, per path, whether to allow or block.
5. **Metadata is a disclosure surface.** Publishing exposes contributor names, photos and emails. A spec should state that before publish, not after.
6. **Connections as scoped principals.** A connection added to a page gets that subtree and nothing else, with capabilities that gate both endpoints and fields. Capability changes should invalidate authorization, not silently widen it.
7. **Access requests as a queue with owners.** Both page-level and guest requests go to a specific approver with a specific decision, and the requester is told the outcome. This is the minimum for a workflow people can trust.
8. **Temporary membership with automatic expiry.** Time-boxed access that does not consume a seat solves the consultant/guest case without a manual cleanup ritual.
9. **Groups over parallel workspaces.** Notion's own advice is to use groups plus `Workspace access` off rather than multiplying workspaces. If the Learning Hub has cohorts, groups are the cheaper primitive.
10. **Mentions must not leak titles.** Notifying nobody when the person lacks access is the correct default; the alternative (a notification naming a private page) leaks more than it helps.

---

## 9. Unknowns

- **[UNK-28]** The numeric guest limit per plan (help page defers to pricing).
- **[UNK-29]** Whether `Can create` is enforced identically in every view type and in the API.
- **[UNK-30]** How page-level access rules interact with property-level rules when both apply to the same row and person (both pages describe broadest-wins, but the combined resolution order is not documented).
- **[UNK-31]** Whether a public link's expiry can be extended after it is set, or only replaced.
- **[UNK-32]** Whether publishing a page exposes contributor emails retroactively for people who contributed before the publish.
- **[UNK-33]** Whether connection page-access restrictions on Enterprise apply to personal access tokens, or only to connections.
- **[UNK-34]** Whether the `Hide in search` flag affects API search results or only the UI search.
- **[UNK-35]** Whether teamspace-level guest settings can override a workspace-level block in either direction (the help page states the workspace setting overrides teamspace for requests, not for direct invites).

---

## 10. Sources (observed 2026-11-29)

Notion Help:

- `https://www.notion.com/help/sharing-and-permissions`
- `https://www.notion.com/help/add-members-admins-guests-and-groups`
- `https://www.notion.com/help/create-and-manage-groups`
- `https://www.notion.com/help/share-your-work`
- `https://www.notion.com/help/public-pages-and-web-publishing`
- `https://www.notion.com/help/duplicate-public-pages`
- `https://www.notion.com/help/connect-a-custom-domain-with-notion-sites`
- `https://www.notion.com/help/notion-sites-availability-and-pricing`
- `https://www.notion.com/help/comments-mentions-and-reminders`
- `https://www.notion.com/help/add-and-manage-connections-with-the-api`
- `https://www.notion.com/help/create-integrations-with-the-notion-api`
- `https://www.notion.com/help/database-property-access` (cross-reference for property-level rules)

Notion developer docs:

- `https://developers.notion.com/reference/capabilities`

Not read for this chunk (deferred, not blocked, and therefore not cited as evidence above): `https://developers.notion.com/reference/user`, `https://developers.notion.com/reference/comment-object`, `https://www.notion.com/help/updates-and-notifications`, the Enterprise security settings page, SCIM provisioning details, the audit log, and the custom-domain setup page body beyond the availability summary.
