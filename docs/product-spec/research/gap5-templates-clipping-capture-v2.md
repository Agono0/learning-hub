> EVIDENCE: PKM gap 5 (98 raw lines, 13 are URL-repair ledger lines with zero credit, 22 observed URLs). Roam evidence is secondary and the original Obsidian comparison was unavailable. The template-inheritance critique is opinion. Do not generalize that all four tools default to a daily note without per-tool confirmation. Possible repeat of research/gap5-templates-clipping-capture.md, zero extra credit.

# Chunk 47 — Gap 5: templates, web clipping, quick capture, mobile share extensions

Scope: gap 5 deltas for Roam, Tana, Capacities, Heptabase, AFFiNE, AppFlowy, Coda, Craft, Airtable, RemNote, Obsidian. Retrieved 2026-11-29 (no version pin available; retrieval date is freshness metadata only). Tags: [V] source-verified, [D] dated, [I] inferred, [U] unknown, [S] secondary (community mirror / vendor forum). Nothing was tested: no accounts, no installs, no extension runs; every behavior below is as stated on the fetched page, never executed evidence.

## 1. Capacities: three-tier capture strategy [V]

- The docs deliberately split web capture into three tools by workflow: (a) Capacities' own Web Extension for "simply collecting links" (Chrome/Edge/Safari/Firefox; requires being logged into Capacities in the browser; saves URL + title + cover image as a Weblink; per-save space switcher, comma-separated tags, note field; notes accept the full markdown shortcut set `#`..`####`); (b) Web Highlights extension for highlight import ("first-class integration"); (c) Readwise for multi-media-type workflows. The docs explicitly recommend a built-for-purpose bookmarking app for pure bookmarking [V, page dateModified 2026-11-27 D].
- Quick Capture (desktop only, not browser; Mac/Windows/Linux): system-wide shortcuts per tab (note Cmd+Ctrl+N / Alt+Shift+N; search Cmd+Ctrl+K; daily note Cmd+Ctrl+J; task Cmd+Ctrl+T, Pro-only) with a strict input discipline: Esc discards the draft, clicking outside keeps it; undo window is 10 seconds (Cmd+Z in the empty box removes the capture including any object it created); "Add to" routing to today/tomorrow daily note (Alt+1/Alt+2); task date assignment (Alt+0/1/2); space switching by number (Cmd/Ctrl+1-9, 0 = all spaces) [V, dateModified 2026-11-26 D].
- Mobile share sheet (iOS/Android system share): links become weblinks; text, images, media files supported; no need to open the app first [V]. Mobile extras: tab-bar re-tap conventions (Calendar re-tap focuses the daily note editor, long-press starts a quick note; Create long-press = new Page); Timeline mode is mobile-only; daily-note ⋯ menu has Load templates [V, dateModified 2026-11-26 D].

## 2. Tana: capture pipeline as a typed, field-autofilling inbox [V]

- Tana Capture (standalone mobile app: text, voice, photos, links, scan-to-text, lock-screen widgets) is DEPRECATED, replaced by Tana Mobile [V, D].
- Tana Mobile capture tab: five formats (Write, Voice, Camera, Media, Files); destination picker = Today / Tomorrow / Inbox / Pinned nodes (long-press sets default); a supertag can be pre-selected, and for voice memos on paid plans Tana auto-fills the supertag's fields from the transcript, with auto language detection and manual override [V].
- Voice pipeline mechanics: memo lands via the Inbox on the current daily note, transcribed, entity-enriched; "Inbox Audio Processing Command" (on the Inbox node's On-child-added) has exactly one documented parameter, Tag candidates (default = chosen #task tag), plus an addable "Target location for voice memos" parameter (empty = don't move); setup replaces existing On-added commands on the Inbox [V]. Rewrite action on recordings: Summary / Pros and cons / Article / Tweet; rewriting as Article surfaces a Publish button for Tana Publish [V].
- iOS integrations: Siri, Shortcuts, Spotlight; lock/home-screen widgets per capture workflow [V]. Mobile search limit: complex queries needing the full graph are unsupported on mobile [V].

## 3. RemNote: tag-bound templates + side-panel clipper [V, pages dated 2026-08-21 D]

- Templates live ON TAGS, not in a template store: created from a tag's configuration (Create Template), edited in a popup like a normal document; applying pastes template bullets as children of the tagged bullet. Four apply paths: ## tag search (applies tag + content together), one auto-apply template per tag (pastes immediately on tagging), the blue templates/properties indicator on tagged bullets, the top-of-document template selector for switching [V].
- Properties can live inside a template while remaining part of the tag — moving a property into a template (cut/paste while shown "As Bullet") changes only which instances get it auto-added, not its availability [V].
- Quick Add: Omnibar (Ctrl/Cmd+K) → "q", or dedicated shortcut (Cmd+Fn+` Mac / Ctrl+Fn+` Windows, customizable); desktop-only "Operating System: Quick Add" shortcut focuses the app from anywhere; full editor inside (flashcards, [[ refs, ## tags, !! date refs, todos); default destination today's Daily Document, changeable via "Adding to"; mobile home-screen Quick Add field + widget that opens with keyboard focused [V].
- Clipper (Chrome-based browsers): save-page creates a document under the Links power-up; repeated "Save note" appends bullets to that page's document; Alt+Enter "Edit in Side-panel" opens a full RemNote editor beside the page; selecting text on the page offers Add Note AND "AI Generate Cards" (flashcards straight from selection) [V].

## 4. Craft: template gallery + first-party web clipper [V]

- Templates are per-space; entry points differ by platform (macOS Settings→Templates; Web/Windows sidebar My Templates; iOS gallery via All Docs). Guidance embedded in docs: duplicate for one-offs, template for routines [V].
- Gallery localization: built-in gallery follows the app language; if a language has no localized set, English shows; changing app language downloads that language's template set (needs internet; until then the previously downloaded set shows); language affects ONLY built-ins, never custom templates, the Daily Note template, or already-created documents [V].
- Custom templates: from scratch or convert an existing document; Daily Note template is a distinct concept [V].
- Web Clipper (Chrome, Safari, Firefox desktop; Safari extension on iOS/iPadOS): clips entire articles or selections; formats into Craft blocks; retains source metadata (title, favicon, author, publish date); save targets = existing documents, folders, or Daily Notes [V].

## 5. Coda: workspace-scoped template lifecycle [V]

- Custom templates are workspace objects: created from scratch via workspace → Manage templates, or by converting an existing doc (owner-only conversion; conversion puts the doc in draft mode and CHANGES sharing — collaborators may lose access) [V].
- Lifecycle: all templates start in Draft; publishing scopes to private (only you) or entire workspace; custom templates CANNOT be published to the Doc Gallery or beyond the workspace [V].
- Accessibility axis (chosen at publish): new-doc-only (the only mode supporting multi-page templates), existing-doc-only (Insert panel + / command; multi-page excluded), or both (default) [V].
- Drag-and-drop templates: Explore panel → Templates (browse popular/collections, search) or / on the canvas [V]. Gallery: community docs + Packs at coda.io/gallery, categories set by the doc owner at publish; Discoverable-to-anyone toggle; only Doc Makers can publish [V].

## 6. Airtable: templates vs Universe [V, "Last updated 3 months ago" D on Universe]

- Official templates (Airtable-built) vs Universe (user-published bases) are explicitly separated; using either requires owner/creator permission in a workspace; template-created bases are ordinary bases (sample data clearable) [V].
- Universe publishing exposes the publisher's public profile; extension visibility in a published base is a toggle [V].

## 7. AFFiNE: template as a page property [V]

- Any page becomes a template by checking Template in its Property (top bar or doc-info area); a Template edit affordance then appears. Entry points: blank-document bottom bar, journal template (separate slot, editable from the Journal sidebar and Settings→Workspace→Preference→My Template), and a default template for every new doc. Precedence is documented: Journal template > doc default template [V].
- v0.20+: Settings→Editor→New doc default mode "Ask me every time" offers blank Page / blank edgeless / Template at creation [V, D].
- Templates are mode-agnostic: import/export uses Snapshot, so edgeless and page content both land in the new document; official website templates are NOT directly usable in-app (import via the website, then set Property) [V].

## 8. Roam: roam/templates + ;; trigger; graph-less quick capture [S — roamdocs.fyi community mirror of official help; official parity stated by mirror, unverified]

- Native templates: blocks under the #roam/templates convention; insert trigger is typing `;;` and searching the template name [S]. Daily-template examples with {{query}}, {{TODO}}, attributes are community-contributed patterns, not engine features [S].
- Mobile Quick Capture: the app OPENS on the capture screen; it does not load the graph (that is what makes it fast); pick graph → type → save; captures go to Daily Notes unless retargeted; offline captures sync later; encrypted graphs unsupported in quick capture AND in the optional native view (servers can't decrypt) [S].

## 9. AppFlowy: template center; capture unverified [V]

- Official template center at appflowy.com/templates: featured/new/category browsing (project management, engineering, startups...), templates by AppFlowy and third parties; a documented self-hosted templates store (appflowy.com/docs/Build-Your-Self-hosted-Templates-Store); template assets served from a template-center API (beta.appflowy.cloud/api/template-center avatars observed) [V].
- Quick capture / mobile share extension / web clipper: not found in the pages fetched (docs.appflowy.io search surfaced only a 2022 community mentee project on templates) [U scoped to those pages].

## 10. Heptabase, Obsidian, Coda-mobile capture (scoped)

- Heptabase web clipper: existence corroborated by the official support article (login-failure troubleshooting, dated 2026-09-22); a Chrome Web Store listing also appeared in search results but was not fetched, so it corroborates existence only and upgrades nothing. Clipping mechanics not documented on the pages fetched [V existence via support article, U mechanics]. Inbox as capture target (Cmd+N, mobile, clipper) is chunk 36's [V cross-ref].
- Obsidian: templates, web clipper (incl. triggers/filters), and mobile share are delivered chunks 8/9/11 which I hold (obsidian-templates-research.md, obsidian-web-clipper-research.md, obsidian-mobile-research.md): candidate zero-credit, unverified against the original Obsidian chunk set (01-05) held elsewhere.
- Coda mobile quick capture: not found in the pages fetched [U scoped].

## 11. Proposed place in our app (design only, not authority to implement; nothing here is sourced behavior)

- Screen: a global capture surface (desktop hotkey window + mobile share target + clipper popup) writing to one typed Inbox, mirroring Capacities' three-tab quick capture and Tana's destination picker.
- Data model: template as a first-class object bound to a type/tag (RemNote/Coda pattern) with an auto-apply flag and per-template apply-scope (new-object-only vs insertable), NOT a page copy (Craft/AFFiNE copy model loses inheritance).
- API needs: capture endpoint accepting {content, destination, supertag/type, source-metadata(title, favicon, author, publish_date per Craft's clipper)}; template CRUD with draft/published state and workspace-vs-private visibility (Coda lifecycle); clipper→highlight pipeline pluggable like Capacities' Web Highlights tier.
- Edge cases to adopt: 10-second capture undo (Capacities), Esc-discards vs click-outside-keeps (Capacities), multi-page template insertion restriction (Coda), journal-template precedence over doc template (AFFiNE), offline capture queue (Roam), encrypted-space capture exclusion (Roam).

## 12. Proposed acceptance criteria (unexecuted; grounded in the sources above; NOT evidence)

- [ ] A capture saved via hotkey with no destination set lands on today's daily note (Capacities, RemNote, Tana, Roam all default so).
- [ ] Applying a tag with an auto-apply template pastes template children immediately (RemNote).
- [ ] A template converted from an existing doc warns that sharing may change (Coda).
- [ ] A journal with its own template ignores the workspace default template (AFFiNE precedence).
- [ ] A clip saves source metadata: title, favicon, author, publish date (Craft).
- [ ] A capture undone within 10 s removes created objects (Capacities).

## 13. Overlap with delivered chunks (explicit)

- Duplicates: Tana meeting capture/transcription = chunk 26; Tana Inbox processing basics = chunk 28's live-search/AI chunks where noted; Capacities weblinks object type = chunk 30; Capacities templates of object types = chunk 30's ready-made types (the capture-side mechanics here are new); Craft daily notes = chunk 41; Heptabase Inbox sources = chunk 36; RemNote tag/property system = chunks 15/18; Roam encrypted-graph limits = chunk 23.
- Distinct semantics credited here (compared against the held files named above): Capacities three-tier capture split + quick-capture input discipline; Tana voice field-autofill + Inbox Audio Processing Command parameters; RemNote tag-bound templates with auto-apply + clipper side-panel AI-cards; Craft gallery localization + clipper metadata retention; Coda template draft/publish/visibility lifecycle + multi-page restriction; Airtable official-vs-Universe split; AFFiNE template-as-property with precedence; Roam graph-less quick capture; AppFlowy template center. Obsidian: candidate zero-credit per §10.

## 14. Sources (exact URLs as fetched, from the fetch record; all official/primary except those tagged [S]; measured tool times, ~01:26-01:27 EET)

- https://docs.capacities.io/reference/web-extension [V; JSON-LD dateModified 2026-11-27 D] (fetch batch 205 ms)
- https://docs.capacities.io/reference/quick-capture [V; dateModified 2026-11-26 D] (batch 205 ms)
- https://docs.capacities.io/reference/mobile [V; dateModified 2026-11-26 D] (batch 592 ms)
- https://outliner.tana.inc/learn/features/tana-capture [V] (batch 205 ms)
- https://outliner.tana.inc/learn/features/tana-mobile [V] (batch 205 ms)
- https://help.remnote.com/en/articles/8117687-templates [V, D 2026-08-21] (batch 161 ms)
- https://help.remnote.com/en/articles/14499461-quick-add [V, D 2026-08-21] (batch 161 ms)
- https://help.remnote.com/en/articles/6030855-using-the-remnote-clipper [V, D 2026-08-21] (batch 199 ms)
- https://help.remnote.com/en/articles/7000505-mobile-app [V] (batch 592 ms)
- https://support.craft.do/en/write-and-edit/templates [V] (batch 199 ms)
- https://support.craft.do/en/integrate/web-clipper [V] (batch 199 ms)
- https://help.coda.io/hc/en-us/articles/39555740982669-Create-custom-templates [V] (batch 199 ms)
- https://help.coda.io/hc/en-us/articles/39560548159629-Discover-docs-and-Packs-in-the-Gallery [V] (batch 161 ms)
- https://help.coda.io/hc/en-us/articles/39555759541389-Drag-and-drop-templates [V] (batch 592 ms)
- https://support.airtable.com/articles/3008352242-using-airtable-templates [V] (batch 199 ms)
- https://support.airtable.com/articles/7447788665-airtable-universe [V, "Last updated 3 months ago" D] (batch 592 ms)
- https://docs.affine.pro/features/template [V] (batch 161 ms)
- https://roamdocs.fyi/help/templates [S] (batch 116 ms)
- https://roamdocs.fyi/help/roam-templates [S] (batch 205 ms)
- https://roamdocs.fyi/help/roam-mobile [S] (batch 161 ms)
- https://appflowy.com/templates [V] (batch 116 ms)
- https://support.heptabase.com/en/articles/11176546-i-can-t-use-the-web-clipper-extension [V, D 2026-09-22] (batch 116 ms)
- Not fetched: https://chromewebstore.google.com/detail/heptabase-web-clipper/mlnkfjffdpccejmkcdhhbjfmdfokmkjh (search-result snippet only; corroborates existence, nothing more [U])
- Failed: wiki.heptabase.com/web-clipper — CRAWL_NOT_FOUND (guessed slug; measured in the 592 ms batch)
