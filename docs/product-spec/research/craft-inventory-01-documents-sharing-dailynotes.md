# Chunk 41 — Craft: documents, sharing/publishing, daily notes

Scope: Craft's block/page/document model, collaboration and publishing model, daily notes. Source: support.craft.do (official, primary; Mintlify-hosted). Retrieved 2026-11-29 (freshness metadata, not a version pin). Tags: [V] source-verified, [D] dated, [I] inferred, [U] unknown.

## 1. Blocks, pages, documents [V]

- Every paragraph is a Block with dual purpose: content on the current page, or the title/entry point to a deeper nested page. A block containing nested content is a Page; "Page" and "Card" text styles visually mark such blocks.
- Documents are top-level files: star, folder, sort, delete (documents go to Recently Deleted — nested Pages do not; recovery is Undo or version history of the parent document).
- Group blocks into a page: select blocks, Group (Cmd+G on macOS; swipe-select on iOS) nests them under a new parent block.
- Moving blocks between documents: cut/paste; macOS drag between two windows of the same Space; block links are preserved on moves within the same Space.
- Guidance: write first; structure emerges by grouping when a document grows too long.

## 2. Sharing and collaboration [V]

- Two methods: invite by email (Viewer or Editor; email link opens the doc) or invitation links (View or Edit access for anyone holding the link, no email needed).
- Access levels: Viewer (read + comment) and Editor (edit content and structure); editing requires a Craft account, viewing does not.
- Collaboration limits: paid plans unlimited; Starter (free) up to 50 people per day, max 10 in any 24-hour period.
- Real-time co-editing; anonymous collaborators get random temporary profiles regenerated on every refresh (authorship tracking requires signed-in permanent profiles).
- Comments always available to viewers and editors on shared docs; disabling comments requires publishing instead (published pages have their own comments toggle).
- No folder sharing: collaboration is per-document only.
- Team plans add Shared Spaces, centralized billing, admin controls, space-level permissions; individual sharing works on Plus/Pro without a Team plan.
- Email-export caveat: block links in exported emails error unless the Secret Link feature (plus "Visitors Can Follow Block Links") is enabled before exporting; re-export required after enabling.

## 3. Publishing [V]

- Share > Publish > Create Link generates a public URL (`craft.me/s/...`); viewing needs no account (unlike shared links, which on mobile prompt sign-in/app download — docs explicitly route no-login viewing to Publish).
- URL options: personalized Craft subdomain (all plans incl. free), custom URL path, custom domain (Plus+), QR code.
- Security: password protection, email-domain restriction, link expiration date, search-engine indexing control.
- Engagement: comments toggle; advanced options for TOC, in-page search, print, page navigation; Remove Link unpublishes (document stays in workspace).
- Presentation Mode: separators split a document into slides (`/` separator styles; Cmd+Arrow or swipe navigation); present from published pages or the editor (Mac Info panel); available on all platforms incl. Web/Windows.
- Analytics on published pages for all paid plans.

## 4. Daily notes [V]

- One page per day, accessed via the Calendar view's date grid (not a separate button); auto-organized chronologically; `@` mention links between days; subpages for event/meeting notes (calendar-integration event notes nest automatically under the day).
- Default daily-note template per space (Settings > Templates; applies only to notes created after setting; clearable); manual `/template` insertion for one-off structure (both can stack); only content blocks insert, not document-level styling.
- Calendar view combines daily note + scheduled tasks + synced events (Apple Calendar integration).
- Export daily notes as Markdown, all or a date range (Mac/iPhone/iPad).
- Documented routines: morning planning, daytime capture, evening reflection.

## 5. Proposal-marked Learning Hub hints

- (proposal) Block-as-page-entry (every paragraph is potentially a folder) with styling to mark containers is a lightweight alternative to separate page objects.
- (proposal) The Share vs Publish split (collaboration vs public read-only, with different login requirements per surface) is clearly reasoned and documented.
- (proposal) Temporary profiles with a regeneration warning nudge teams toward real accounts for attribution.
- (proposal) Publish security controls (password, domain restriction, expiration, indexing) as per-link settings cover most external-sharing policies without workspaces.

## 6. Proposed acceptance checks

- [ ] Grouping blocks creates a nested page; deleting it does not reach Recently Deleted (documented warning).
- [ ] A published link opens logged-out on mobile; a shared view link prompts sign-in on mobile.
- [ ] A default daily-note template applies to new notes only.
- [ ] A password-protected published page refuses anonymous viewing.

## 7. Overlap with delivered chunks

- Duplicates: nested pages overlap Notion/Logseq/Tana outline models; daily notes overlap Obsidian/Logseq/Roam/Capacities/Craft-prior chunks; templates overlap Tana/Capacities; publishing overlaps Tana Publish and Obsidian Publish. Distinct semantics counted: block/page duality with container styles, no-folder-sharing constraint, temporary-profile attribution behavior, per-link publish security set, separator-based presentation mode, daily-note template scoping (per space, forward-only), email-export secret-link caveat.

## 8. Sources

- https://support.craft.do/en/introduction/documents [V]
- https://support.craft.do/en/share-and-publish/share [V]
- https://support.craft.do/en/share-and-publish/publish [V]
- https://support.craft.do/en/plan-and-do/daily-notes [V]
