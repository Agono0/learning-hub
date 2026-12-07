# Spec inventory

Machine-read inventory of what `docs/product-spec` asked for that the code at `122d2a9bb` does not contain: 704 paths the spec names that exist nowhere, with the pages that name them, and 22 paths that moved, with the file that carries them now.

This file exists because the spec folder is being removed before the 0.1 alpha (phase 4 of the release plan). It is the record of what was promised and is not in the tree, so a later reader can tell a feature that was never built from one that was built under another name.

Read at main `122d2a9bb` on 7 December 2026. Nothing was run, built or rendered to produce it. The classification is the repo's own census (`scripts/spec-status-census.mjs`) plus a read of the tree, and every "moved" row was checked by reading the target file's header. The tables are machine-generated: they are an inventory, not prose.

**Count correction.** An earlier count of 319 was the distinct path count on the 186 pages where no cited path had a same-name file elsewhere. Across all 364 absent pages the distinct count is **704**, and part 1 is that full set. Of the 178 pages that had a same-name lead, **22** old paths were verified as real moves on **17** pages (part 2). The other **161** pages did not survive a read of the candidate file header; their paths stay in part 1 with the lead column filled, marked as a lead and not a replacement. A page can appear in both tables: it can cite one path that moved and another that is gone.

## Part 1. Paths the spec names that exist nowhere

Sorted by path. `Lead in the tree` is a file with the same name somewhere else in the tree. It is a place to look, not a claim that the path moved there; part 2 holds the ones confirmed.

| Path the spec names | Pages that name it | What the page is for | Lead in the tree (not a replacement) |
| --- | --- | --- | --- |
| `apps/desktop/src/windows.ts` | `04-pages-workspace/70-error-states-recents-popout-html-office-import.md` | 04.70 Error and state detail for recent items, pop-out windows, HTML paste import and Office import | same file name at: `packages/core/src/planner/windows.ts` |
| `apps/web/app/dev/a11y/page.tsx` | `16-mobile-native-accessibility/09-accessibility-testing-and-audit.md` | 16.9 Accessibility testing, audits and regression gates |  |
| `apps/web/app/dev/gallery/page.tsx` | `16-mobile-native-accessibility/09-accessibility-testing-and-audit.md` | 16.9 Accessibility testing, audits and regression gates |  |
| `apps/web/package.js` | `25-platform-specific/305-docs-b.md`<br>`26-local-sync-device-discovery/311-root-mds-b.md` | Platform Spec Entries - Docs B<br>26. Root markdown docs, group B, plus web app manifests (wrap-up) |  |
| `apps/web/src/app/api/bookmarks/fetch/route.ts` | `05-linking-knowledge/25-embed-providers-and-safety.md` | 05.25 Embed providers and safety |  |
| `apps/web/src/app/home/page.tsx` | `04-pages-workspace/44-workspace-home-page.md` | 04.44 Workspace home page |  |
| `apps/web/src/app/published/reader-actions.ts` | `04-pages-workspace/100-reader-takedown-shortcut-registry-rebind-detail.md` | 04.100 State and error detail for the published reader, take down and expiry, the shortcut registry and rebinding |  |
| `apps/web/src/app/published/reader.ts` | `04-pages-workspace/100-reader-takedown-shortcut-registry-rebind-detail.md` | 04.100 State and error detail for the published reader, take down and expiry, the shortcut registry and rebinding | same file name at: `packages/core/src/epub/reader.ts` |
| `apps/web/src/app/workspace/[id]/members/delegations.tsx` | `11-permissions-security/39-acting-for-someone-else.md` | 11.39 Acting for someone else |  |
| `apps/web/src/app/workspace/[id]/security/delegations.tsx` | `11-permissions-security/39-acting-for-someone-else.md` | 11.39 Acting for someone else |  |
| `apps/web/src/components/BookmarkGroups.tsx` | `04-pages-workspace/66-error-states-semantic-bookmarks-query-planner.md` | 04.66 Error and state detail for semantic search, bookmarks, query input and the AI planner |  |
| `apps/web/src/components/Breadcrumbs.tsx` | `04-pages-workspace/67-error-states-grouping-jump-create-breadcrumbs.md` | 04.67 Error and state detail for result grouping, jump mode, create from palette and breadcrumbs | same file name at: `apps/web/src/components/pages/Breadcrumbs.tsx` |
| `apps/web/src/components/CreateRow.tsx` | `04-pages-workspace/67-error-states-grouping-jump-create-breadcrumbs.md` | 04.67 Error and state detail for result grouping, jump mode, create from palette and breadcrumbs |  |
| `apps/web/src/components/JumpList.tsx` | `04-pages-workspace/67-error-states-grouping-jump-create-breadcrumbs.md` | 04.67 Error and state detail for result grouping, jump mode, create from palette and breadcrumbs |  |
| `apps/web/src/components/NavBadge.tsx` | `04-pages-workspace/69-error-states-sidebar-sections-filter-badges-pins.md` | 04.69 Error and state detail for sidebar sections, sidebar filter, badges and pinned navigation |  |
| `apps/web/src/components/PdfFormLayer.tsx` | `18-reading-annotation-ink/11-pdf-forms.md` | 18.11 PDF forms and fillable fields |  |
| `apps/web/src/components/PlanRow.tsx` | `04-pages-workspace/66-error-states-semantic-bookmarks-query-planner.md` | 04.66 Error and state detail for semantic search, bookmarks, query input and the AI planner |  |
| `apps/web/src/components/PrintSettings.tsx` | `04-pages-workspace/72-error-states-html-pdf-print-export.md` | 04.72 Error and state detail for HTML export, PDF export and print layout |  |
| `apps/web/src/components/RecentList.tsx` | `04-pages-workspace/70-error-states-recents-popout-html-office-import.md` | 04.70 Error and state detail for recent items, pop-out windows, HTML paste import and Office import |  |
| `apps/web/src/components/RelativeTime.tsx` | `04-pages-workspace/54-locale-and-time.md` | 04.54 Workspace locale, time zone and week settings |  |
| `apps/web/src/components/SemanticToggle.tsx` | `04-pages-workspace/66-error-states-semantic-bookmarks-query-planner.md` | 04.66 Error and state detail for semantic search, bookmarks, query input and the AI planner |  |
| `apps/web/src/components/SidebarFilter.tsx` | `04-pages-workspace/69-error-states-sidebar-sections-filter-badges-pins.md` | 04.69 Error and state detail for sidebar sections, sidebar filter, badges and pinned navigation |  |
| `apps/web/src/components/SidebarSection.tsx` | `04-pages-workspace/69-error-states-sidebar-sections-filter-badges-pins.md` | 04.69 Error and state detail for sidebar sections, sidebar filter, badges and pinned navigation |  |
| `apps/web/src/components/SoundscapeBar.tsx` | `08-ambient-focus/104-the-scene-list-on-a-phone.md`<br>`08-ambient-focus/107-a-scene-that-is-missing.md` | 08.104 Ambient focus: the scene list on a phone<br>08.107 Ambient focus: a scene that is not there |  |
| `apps/web/src/components/accounts/lost-device.tsx` | `11-permissions-security/60-getting-back-in-after-losing-a-phone.md` | 11.60 Getting back in after losing a phone |  |
| `apps/web/src/components/board/align.ts` | `05-linking-knowledge/84-mirror-plugins-board-selection-snapping-detail.md` | 05.84 State and error detail for the plain files mirror, plugin APIs, board selection and snapping |  |
| `apps/web/src/components/board/selection-state.ts` | `05-linking-knowledge/84-mirror-plugins-board-selection-snapping-detail.md` | 05.84 State and error detail for the plain files mirror, plugin APIs, board selection and snapping |  |
| `apps/web/src/components/board/selection.ts` | `05-linking-knowledge/84-mirror-plugins-board-selection-snapping-detail.md` | 05.84 State and error detail for the plain files mirror, plugin APIs, board selection and snapping | same file name at: `packages/core/src/blocks/selection.ts`<br>`packages/core/src/capture/selection.ts` |
| `apps/web/src/components/canvas/BoardComments.tsx` | `05-linking-knowledge/20-whiteboard-collaboration-surface.md` | 05.20 Whiteboard collaboration surface |  |
| `apps/web/src/components/canvas/BoardRole.tsx` | `05-linking-knowledge/20-whiteboard-collaboration-surface.md` | 05.20 Whiteboard collaboration surface |  |
| `apps/web/src/components/canvas/BoardSearch.tsx` | `05-linking-knowledge/62-error-states-canvas-format-outline-layout-curriculum.md` | 05.62 Error and state detail for canvas format, outline, graph layout and curriculum bridge |  |
| `apps/web/src/components/canvas/Follow.tsx` | `05-linking-knowledge/75-error-states-layers-presence-slide-deck-presets.md` | 05.75 Error and state detail for layers, live presence, board to slide deck and export presets |  |
| `apps/web/src/components/canvas/Frames.tsx` | `05-linking-knowledge/19-canvas-presentation-mode.md` | 05.19 Canvas presentation mode |  |
| `apps/web/src/components/canvas/FreeText.tsx` | `05-linking-knowledge/74-error-states-recognition-connectors-text-eraser.md` | 05.74 Error and state detail for shape recognition, connectors, text on shapes and eraser and lasso |  |
| `apps/web/src/components/canvas/ImageNode.tsx` | `05-linking-knowledge/65-error-states-canvas-cards-links-files-presentation.md` | 05.65 Error and state detail for canvas page cards, link nodes, image and file nodes and presentation mode |  |
| `apps/web/src/components/canvas/Lasso.tsx` | `05-linking-knowledge/74-error-states-recognition-connectors-text-eraser.md` | 05.74 Error and state detail for shape recognition, connectors, text on shapes and eraser and lasso |  |
| `apps/web/src/components/canvas/LayersPanel.tsx` | `05-linking-knowledge/75-error-states-layers-presence-slide-deck-presets.md` | 05.75 Error and state detail for layers, live presence, board to slide deck and export presets |  |
| `apps/web/src/components/canvas/LinkCard.tsx` | `05-linking-knowledge/54-canvas-to-notes.md` | 05.54 Canvas cards to notes |  |
| `apps/web/src/components/canvas/LinkNode.tsx` | `05-linking-knowledge/65-error-states-canvas-cards-links-files-presentation.md` | 05.65 Error and state detail for canvas page cards, link nodes, image and file nodes and presentation mode |  |
| `apps/web/src/components/canvas/Outline.tsx` | `05-linking-knowledge/62-error-states-canvas-format-outline-layout-curriculum.md` | 05.62 Error and state detail for canvas format, outline, graph layout and curriculum bridge |  |
| `apps/web/src/components/canvas/PageCard.tsx` | `05-linking-knowledge/65-error-states-canvas-cards-links-files-presentation.md` | 05.65 Error and state detail for canvas page cards, link nodes, image and file nodes and presentation mode |  |
| `apps/web/src/components/canvas/PenTool.tsx` | `05-linking-knowledge/73-error-states-pen-shapes-sticky-notes.md` | 05.73 Error and state detail for pen and highlighter, shape tools and sticky notes |  |
| `apps/web/src/components/canvas/Presence.tsx` | `05-linking-knowledge/20-whiteboard-collaboration-surface.md` | 05.20 Whiteboard collaboration surface |  |
| `apps/web/src/components/canvas/PresentMode.tsx` | `05-linking-knowledge/19-canvas-presentation-mode.md` | 05.19 Canvas presentation mode |  |
| `apps/web/src/components/canvas/PresenterView.tsx` | `05-linking-knowledge/19-canvas-presentation-mode.md` | 05.19 Canvas presentation mode |  |
| `apps/web/src/components/canvas/RecognizeChip.tsx` | `05-linking-knowledge/74-error-states-recognition-connectors-text-eraser.md` | 05.74 Error and state detail for shape recognition, connectors, text on shapes and eraser and lasso |  |
| `apps/web/src/components/canvas/ShapeStyle.tsx` | `05-linking-knowledge/73-error-states-pen-shapes-sticky-notes.md` | 05.73 Error and state detail for pen and highlighter, shape tools and sticky notes |  |
| `apps/web/src/components/canvas/align.ts` | `05-linking-knowledge/45-canvas-alignment-and-layers.md` | 05.45 Canvas alignment, snapping and layers |  |
| `apps/web/src/components/canvas/edge-geometry.ts` | `05-linking-knowledge/59-error-states-groups-undo-orphans-edges.md` | 05.59 Error and state detail for groups, undo, orphans and edges |  |
| `apps/web/src/components/canvas/edge-label.ts` | `05-linking-knowledge/59-error-states-groups-undo-orphans-edges.md` | 05.59 Error and state detail for groups, undo, orphans and edges |  |
| `apps/web/src/components/canvas/focus-order.ts` | `05-linking-knowledge/61-error-states-embed-cycles-graph-filters-list-keyboard.md` | 05.61 Error and state detail for embed cycles, graph performance, filters, list view and board keyboard | same file name at: `packages/core/src/a11y/focus-order.ts` |
| `apps/web/src/components/canvas/group-move.ts` | `05-linking-knowledge/59-error-states-groups-undo-orphans-edges.md` | 05.59 Error and state detail for groups, undo, orphans and edges |  |
| `apps/web/src/components/canvas/guides.ts` | `05-linking-knowledge/45-canvas-alignment-and-layers.md` | 05.45 Canvas alignment, snapping and layers |  |
| `apps/web/src/components/canvas/keyboard.ts` | `05-linking-knowledge/61-error-states-embed-cycles-graph-filters-list-keyboard.md` | 05.61 Error and state detail for embed cycles, graph performance, filters, list view and board keyboard |  |
| `apps/web/src/components/canvas/layers.ts` | `05-linking-knowledge/45-canvas-alignment-and-layers.md` | 05.45 Canvas alignment, snapping and layers | same file name at: `packages/core/src/audio/layering/layers.ts`<br>`packages/core/src/ink/layers.ts` |
| `apps/web/src/components/canvas/lod.ts` | `05-linking-knowledge/66-error-states-board-export-templates-limits-permissions.md` | 05.66 Error and state detail for board export, templates, limits and permissions |  |
| `apps/web/src/components/capture/CaptureDialog.tsx` | `04-pages-workspace/46-quick-capture-inbox.md` | 04.46 Quick capture and inbox |  |
| `apps/web/src/components/capture/Inbox.tsx` | `04-pages-workspace/46-quick-capture-inbox.md` | 04.46 Quick capture and inbox |  |
| `apps/web/src/components/cards/Candidates.tsx` | `05-linking-knowledge/33-link-based-card-generation.md` | 05.33 Link based card generation rules |  |
| `apps/web/src/components/cards/NeighborhoodQuiz.tsx` | `05-linking-knowledge/33-link-based-card-generation.md` | 05.33 Link based card generation rules |  |
| `apps/web/src/components/denial.tsx` | `11-permissions-security/38-denial-messages.md` | 11.38 Saying no well |  |
| `apps/web/src/components/editor/AudienceWarning.tsx` | `05-linking-knowledge/27-links-and-sharing-rules.md` | 05.27 Links and sharing rules |  |
| `apps/web/src/components/editor/ConflictResolver.tsx` | `02-editor-blocks/22-collaboration-presence-details.md` | 02.22 Editor collaboration and presence (full template entries) |  |
| `apps/web/src/components/editor/CrossLinkChip.tsx` | `05-linking-knowledge/31-cross-workspace-links.md` | 05.31 Cross workspace links |  |
| `apps/web/src/components/editor/DateMention.tsx` | `04-pages-workspace/37-pages-on-the-calendar.md` | 04.37 Pages on the calendar and date mentions |  |
| `apps/web/src/components/editor/DatePicker.tsx` | `02-editor-blocks/27-date-time-details.md` | 02.27 Date and time in the editor (full template entries) |  |
| `apps/web/src/components/editor/DateReminder.tsx` | `04-pages-workspace/37-pages-on-the-calendar.md` | 04.37 Pages on the calendar and date mentions |  |
| `apps/web/src/components/editor/EmojiPicker.tsx` | `02-editor-blocks/32-emoji-details.md` | 02.32 Emoji and special character details (full template entries) |  |
| `apps/web/src/components/editor/MentionChip.tsx` | `04-pages-workspace/47-person-mentions.md` | 04.47 Person mentions in pages |  |
| `apps/web/src/components/editor/RemoteCursors.tsx` | `02-editor-blocks/22-collaboration-presence-details.md` | 02.22 Editor collaboration and presence (full template entries) |  |
| `apps/web/src/components/editor/VirtualBlocks.tsx` | `04-pages-workspace/57-large-page-safeguards.md` | 04.57 Large page safeguards |  |
| `apps/web/src/components/editor/presence.ts` | `02-editor-blocks/22-collaboration-presence-details.md` | 02.22 Editor collaboration and presence (full template entries) | same file name at: `packages/core/src/online/presence.ts`<br>`packages/db/src/repos/presence.ts` |
| `apps/web/src/components/embeds/EmbedFrame.tsx` | `05-linking-knowledge/25-embed-providers-and-safety.md`<br>`05-linking-knowledge/72-error-states-embed-editing-export-accessibility.md` | 05.25 Embed providers and safety<br>05.72 Error and state detail for embed editing, embed export and embed accessibility |  |
| `apps/web/src/components/embeds/EmbedPlaceholder.tsx` | `05-linking-knowledge/25-embed-providers-and-safety.md` | 05.25 Embed providers and safety |  |
| `apps/web/src/components/embeds/MediaEmbed.tsx` | `05-linking-knowledge/71-error-states-media-embeds-view-embeds-embed-permissions.md` | 05.71 Error and state detail for media embeds, view and board embeds and embed permissions |  |
| `apps/web/src/components/embeds/PdfEmbed.tsx` | `05-linking-knowledge/71-error-states-media-embeds-view-embeds-embed-permissions.md` | 05.71 Error and state detail for media embeds, view and board embeds and embed permissions |  |
| `apps/web/src/components/embeds/SurfaceEmbed.tsx` | `05-linking-knowledge/71-error-states-media-embeds-view-embeds-embed-permissions.md` | 05.71 Error and state detail for media embeds, view and board embeds and embed permissions |  |
| `apps/web/src/components/embeds/embed-rtl.ts` | `05-linking-knowledge/72-error-states-embed-editing-export-accessibility.md` | 05.72 Error and state detail for embed editing, embed export and embed accessibility |  |
| `apps/web/src/components/error-state.tsx` | `11-permissions-security/38-denial-messages.md` | 11.38 Saying no well |  |
| `apps/web/src/components/forms/FieldEditor.tsx` | `14-forms-sites-automations/67-duplicating-a-question.md` | 14.67 Duplicating a question |  |
| `apps/web/src/components/glossary/EntryEditor.tsx` | `05-linking-knowledge/30-glossary-and-term-links.md` | 05.30 Glossary and term links |  |
| `apps/web/src/components/glossary/Index.tsx` | `05-linking-knowledge/30-glossary-and-term-links.md` | 05.30 Glossary and term links |  |
| `apps/web/src/components/glossary/MakeCards.tsx` | `05-linking-knowledge/30-glossary-and-term-links.md` | 05.30 Glossary and term links |  |
| `apps/web/src/components/held-banner.tsx` | `11-permissions-security/33-legal-hold.md` | 11.33 Legal hold |  |
| `apps/web/src/components/home/GuestHome.tsx` | `04-pages-workspace/44-workspace-home-page.md` | 04.44 Workspace home page |  |
| `apps/web/src/components/home/PinnedCards.tsx` | `04-pages-workspace/44-workspace-home-page.md` | 04.44 Workspace home page |  |
| `apps/web/src/components/import/ImportReport.tsx` | `04-pages-workspace/27-import-from-other-tools.md` | 04.27 Import from other note tools |  |
| `apps/web/src/components/ink/Review.tsx` | `05-linking-knowledge/21-ink-recognition-and-conversion.md` | 05.21 Ink recognition and conversion |  |
| `apps/web/src/components/knowledge/AnalyticsReport.tsx` | `05-linking-knowledge/76-error-states-svg-import-stylus-analytics-health.md` | 05.76 Error and state detail for SVG import, stylus input, link analytics and link health |  |
| `apps/web/src/components/knowledge/Constellation.tsx` | `05-linking-knowledge/69-error-states-mindmap-layout-constellation-diagnosis-spaces.md` | 05.69 Error and state detail for mind map layout, constellation, result diagnosis and knowledge space studio |  |
| `apps/web/src/components/knowledge/CourseMap.tsx` | `05-linking-knowledge/68-error-states-course-map-graph-states-outline-cards.md` | 05.68 Error and state detail for the course mind map, graph page states, outline mind maps and node to card extraction |  |
| `apps/web/src/components/knowledge/FilterStates.tsx` | `05-linking-knowledge/61-error-states-embed-cycles-graph-filters-list-keyboard.md` | 05.61 Error and state detail for embed cycles, graph performance, filters, list view and board keyboard |  |
| `apps/web/src/components/knowledge/Fringe.tsx` | `05-linking-knowledge/70-error-states-assessment-fringe-audit-kst-decks.md` | 05.70 Error and state detail for adaptive assessment, fringes, structure audit and calibrated decks |  |
| `apps/web/src/components/knowledge/GraphDisplay.tsx` | `05-linking-knowledge/63-error-states-graph-groups-display-local-timelapse-views.md` | 05.63 Error and state detail for graph groups, display, local graph, time-lapse and saved views |  |
| `apps/web/src/components/knowledge/GraphExport.tsx` | `05-linking-knowledge/53-graph-export.md` | 05.53 Graph export |  |
| `apps/web/src/components/knowledge/GraphStates.tsx` | `05-linking-knowledge/68-error-states-course-map-graph-states-outline-cards.md` | 05.68 Error and state detail for the course mind map, graph page states, outline mind maps and node to card extraction |  |
| `apps/web/src/components/knowledge/GroupLegend.tsx` | `05-linking-knowledge/63-error-states-graph-groups-display-local-timelapse-views.md` | 05.63 Error and state detail for graph groups, display, local graph, time-lapse and saved views |  |
| `apps/web/src/components/knowledge/HealthReport.tsx` | `05-linking-knowledge/76-error-states-svg-import-stylus-analytics-health.md` | 05.76 Error and state detail for SVG import, stylus input, link analytics and link health |  |
| `apps/web/src/components/knowledge/LocalGraphBlock.tsx` | `05-linking-knowledge/63-error-states-graph-groups-display-local-timelapse-views.md` | 05.63 Error and state detail for graph groups, display, local graph, time-lapse and saved views |  |
| `apps/web/src/components/knowledge/MentionList.tsx` | `05-linking-knowledge/77-error-states-suggestions-mentions-exclusions.md` | 05.77 Error and state detail for link suggestions, accept and undo, mention detection, conversion and exclusions |  |
| `apps/web/src/components/knowledge/StudioStart.tsx` | `05-linking-knowledge/69-error-states-mindmap-layout-constellation-diagnosis-spaces.md` | 05.69 Error and state detail for mind map layout, constellation, result diagnosis and knowledge space studio |  |
| `apps/web/src/components/knowledge/a11y.ts` | `05-linking-knowledge/78-error-states-analytics-limits-export-a11y-link-types.md` | 05.78 Error and state detail for analytics limits, analytics export, analytics accessibility and link types | same file name at: `packages/core/src/a11y.ts`<br>`packages/core/src/confirm/a11y.ts` |
| `apps/web/src/components/knowledge/bidi.ts` | `05-linking-knowledge/78-error-states-analytics-limits-export-a11y-link-types.md` | 05.78 Error and state detail for analytics limits, analytics export, analytics accessibility and link types | same file name at: `packages/core/src/blocks/bidi.ts`<br>`packages/core/src/capture/bidi.ts` |
| `apps/web/src/components/knowledge/graph-sim.ts` | `05-linking-knowledge/62-error-states-canvas-format-outline-layout-curriculum.md` | 05.62 Error and state detail for canvas format, outline, graph layout and curriculum bridge |  |
| `apps/web/src/components/knowledge/link-a11y.ts` | `05-linking-knowledge/81-error-states-retire-query-a11y-whiteboard.md` | 05.81 State and error detail for retiring link types, link queries, link accessibility and whiteboard accessibility |  |
| `apps/web/src/components/knowledge/link-labels.ts` | `05-linking-knowledge/81-error-states-retire-query-a11y-whiteboard.md` | 05.81 State and error detail for retiring link types, link queries, link accessibility and whiteboard accessibility |  |
| `apps/web/src/components/links/BrokenLinks.tsx` | `05-linking-knowledge/15-aliases-and-rename-refactoring.md` | 05.15 Aliases and rename refactoring |  |
| `apps/web/src/components/members/Directory.tsx` | `04-pages-workspace/41-members-directory-and-profiles.md` | 04.41 Members directory and profiles |  |
| `apps/web/src/components/members/Groups.tsx` | `04-pages-workspace/41-members-directory-and-profiles.md` | 04.41 Members directory and profiles | same file name at: `apps/web/src/components/graph/Groups.tsx` |
| `apps/web/src/components/members/ProfileForm.tsx` | `04-pages-workspace/41-members-directory-and-profiles.md` | 04.41 Members directory and profiles |  |
| `apps/web/src/components/mentions/MentionList.tsx` | `04-pages-workspace/47-person-mentions.md` | 04.47 Person mentions in pages |  |
| `apps/web/src/components/mindmap/BranchStyle.tsx` | `05-linking-knowledge/24-mindmap-templates-and-export.md` | 05.24 Mind map templates and export |  |
| `apps/web/src/components/mindmap/Fold.tsx` | `05-linking-knowledge/24-mindmap-templates-and-export.md` | 05.24 Mind map templates and export |  |
| `apps/web/src/components/mindmap/MindMap.tsx` | `05-linking-knowledge/24-mindmap-templates-and-export.md` | 05.24 Mind map templates and export |  |
| `apps/web/src/components/mindmap/Pins.tsx` | `05-linking-knowledge/69-error-states-mindmap-layout-constellation-diagnosis-spaces.md` | 05.69 Error and state detail for mind map layout, constellation, result diagnosis and knowledge space studio |  |
| `apps/web/src/components/mobile/RowMenu.tsx` | `04-pages-workspace/77-error-states-trash-links-retention-mobile-tree.md` | 04.77 Error and state detail for trash and links, trash retention, mobile tree drawer and mobile page actions | same file name at: `apps/web/src/components/databases/RowMenu.tsx` |
| `apps/web/src/components/mobile/TreeDrawer.tsx` | `04-pages-workspace/77-error-states-trash-links-retention-mobile-tree.md` | 04.77 Error and state detail for trash and links, trash retention, mobile tree drawer and mobile page actions |  |
| `apps/web/src/components/mobile/TreeReorder.tsx` | `04-pages-workspace/77-error-states-trash-links-retention-mobile-tree.md` | 04.77 Error and state detail for trash and links, trash retention, mobile tree drawer and mobile page actions |  |
| `apps/web/src/components/mobile/switcher-cards.ts` | `04-pages-workspace/98-split-peek-restore-mobile-switcher-detail.md` | 04.98 State and error detail for split view, peek preview, tab restore and the mobile page switcher |  |
| `apps/web/src/components/mobile/switcher-dialog.ts` | `04-pages-workspace/98-split-peek-restore-mobile-switcher-detail.md` | 04.98 State and error detail for split view, peek preview, tab restore and the mobile page switcher |  |
| `apps/web/src/components/onboarding/a11y.ts` | `04-pages-workspace/91-onboarding-failures-a11y-reading-mode-detail.md` | 04.91 State and error detail for the onboarding checklist, switcher failures, switcher accessibility and reading mode | same file name at: `packages/core/src/a11y.ts`<br>`packages/core/src/confirm/a11y.ts` |
| `apps/web/src/components/onboarding/skip.ts` | `04-pages-workspace/90-workspace-sync-first-run-empty-import-detail.md` | 04.90 State and error detail for workspace sync states, first run, empty workspaces and the first run import |  |
| `apps/web/src/components/onboarding/steps.ts` | `04-pages-workspace/90-workspace-sync-first-run-empty-import-detail.md` | 04.90 State and error detail for workspace sync states, first run, empty workspaces and the first run import | same file name at: `packages/core/src/blocks/steps.ts`<br>`packages/core/src/cognitive/steps.ts` |
| `apps/web/src/components/pages/Aliases.tsx` | `05-linking-knowledge/15-aliases-and-rename-refactoring.md` | 05.15 Aliases and rename refactoring |  |
| `apps/web/src/components/pages/DateMentions.tsx` | `04-pages-workspace/37-pages-on-the-calendar.md` | 04.37 Pages on the calendar and date mentions |  |
| `apps/web/src/components/pages/HeaderStrip.tsx` | `04-pages-workspace/76-error-states-header-strip-sidebar-customization-layout.md` | 04.76 Error and state detail for the header property strip, sidebar customization and sidebar layout |  |
| `apps/web/src/components/pages/LinkedViewBlock.tsx` | `04-pages-workspace/74-error-states-inline-db-linked-views-row-pages.md` | 04.74 Error and state detail for inline databases, linked views and row pages |  |
| `apps/web/src/components/pages/LockBanner.tsx` | `04-pages-workspace/75-error-states-danger-properties-locks.md` | 04.75 Error and state detail for workspace danger actions, property types, property editing and lock scopes |  |
| `apps/web/src/components/pages/PropertyRow.tsx` | `04-pages-workspace/75-error-states-danger-properties-locks.md` | 04.75 Error and state detail for workspace danger actions, property types, property editing and lock scopes |  |
| `apps/web/src/components/pages/ReplacePreview.tsx` | `04-pages-workspace/53-find-and-replace.md` | 04.53 Find and replace across pages |  |
| `apps/web/src/components/pages/RowPage.tsx` | `04-pages-workspace/74-error-states-inline-db-linked-views-row-pages.md` | 04.74 Error and state detail for inline databases, linked views and row pages |  |
| `apps/web/src/components/pages/Target.tsx` | `04-pages-workspace/38-progress-and-rollups-in-pages.md` | 04.38 Progress and rollups in pages |  |
| `apps/web/src/components/pages/TaskRollup.tsx` | `04-pages-workspace/38-progress-and-rollups-in-pages.md` | 04.38 Progress and rollups in pages |  |
| `apps/web/src/components/pages/badge-states.ts` | `04-pages-workspace/82-identity-description-badges-tree-share-detail.md` | 04.82 State and error detail for page description, badge row, tree identity and share identity |  |
| `apps/web/src/components/pages/badges.ts` | `04-pages-workspace/82-identity-description-badges-tree-share-detail.md` | 04.82 State and error detail for page description, badge row, tree identity and share identity |  |
| `apps/web/src/components/pages/create-a11y.ts` | `04-pages-workspace/80-create-offline-states-a11y-cover-detail.md` | 04.80 State and error detail for offline create, create states, creation accessibility and page cover |  |
| `apps/web/src/components/pages/create-date-a11y.ts` | `04-pages-workspace/80-create-offline-states-a11y-cover-detail.md` | 04.80 State and error detail for offline create, create states, creation accessibility and page cover |  |
| `apps/web/src/components/pages/display-a11y.ts` | `04-pages-workspace/94-display-reset-a11y-template-grammar-save-detail.md` | 04.94 State and error detail for display defaults and reset, display accessibility, template placeholders and saving a template |  |
| `apps/web/src/components/pages/info-panel.ts` | `04-pages-workspace/85-page-info-a11y-checks-settings-outline-detail.md` | 04.85 State and error detail for page information, accessibility checks, settings store and outline |  |
| `apps/web/src/components/pages/outline-scroll.ts` | `04-pages-workspace/85-page-info-a11y-checks-settings-outline-detail.md` | 04.85 State and error detail for page information, accessibility checks, settings store and outline |  |
| `apps/web/src/components/pages/outline-tree.ts` | `04-pages-workspace/85-page-info-a11y-checks-settings-outline-detail.md` | 04.85 State and error detail for page information, accessibility checks, settings store and outline |  |
| `apps/web/src/components/pages/reading-mode.ts` | `04-pages-workspace/91-onboarding-failures-a11y-reading-mode-detail.md` | 04.91 State and error detail for the onboarding checklist, switcher failures, switcher accessibility and reading mode |  |
| `apps/web/src/components/pages/reading-state.ts` | `04-pages-workspace/91-onboarding-failures-a11y-reading-mode-detail.md` | 04.91 State and error detail for the onboarding checklist, switcher failures, switcher accessibility and reading mode | same file name at: `packages/db/src/repos/reading-state.ts` |
| `apps/web/src/components/pages/sticky-focus.ts` | `04-pages-workspace/92-display-width-typography-measure-header-detail.md` | 04.92 State and error detail for page width, typography, measure and spacing, and the sticky header |  |
| `apps/web/src/components/pages/sticky-header.ts` | `04-pages-workspace/92-display-width-typography-measure-header-detail.md` | 04.92 State and error detail for page width, typography, measure and spacing, and the sticky header |  |
| `apps/web/src/components/pages/tree-identity.ts` | `04-pages-workspace/82-identity-description-badges-tree-share-detail.md` | 04.82 State and error detail for page description, badge row, tree identity and share identity |  |
| `apps/web/src/components/palette/degraded.ts` | `04-pages-workspace/83-palette-actions-keyboard-states-preview-detail.md` | 04.83 State and error detail for palette actions, keyboard model, empty and error states, and preview pane |  |
| `apps/web/src/components/palette/hints.ts` | `04-pages-workspace/83-palette-actions-keyboard-states-preview-detail.md` | 04.83 State and error detail for palette actions, keyboard model, empty and error states, and preview pane | same file name at: `packages/core/src/firstread/hints.ts` |
| `apps/web/src/components/palette/preview-load.ts` | `04-pages-workspace/83-palette-actions-keyboard-states-preview-detail.md` | 04.83 State and error detail for palette actions, keyboard model, empty and error states, and preview pane |  |
| `apps/web/src/components/peek/content.ts` | `04-pages-workspace/98-split-peek-restore-mobile-switcher-detail.md` | 04.98 State and error detail for split view, peek preview, tab restore and the mobile page switcher | same file name at: `packages/core/src/anchored/content.ts`<br>`packages/core/src/apprenticeship/content.ts` |
| `apps/web/src/components/search/facets.ts` | `04-pages-workspace/86-search-experience-states-detail.md` | 04.86 State and error detail for live search, filters, result rows and search history |  |
| `apps/web/src/components/search/filter-url.ts` | `04-pages-workspace/86-search-experience-states-detail.md` | 04.86 State and error detail for live search, filters, result rows and search history |  |
| `apps/web/src/components/search/request.ts` | `04-pages-workspace/86-search-experience-states-detail.md` | 04.86 State and error detail for live search, filters, result rows and search history | same file name at: `packages/core/src/deletion/request.ts`<br>`packages/core/src/reviews/request.ts` |
| `apps/web/src/components/settings/AdminTrash.tsx` | `04-pages-workspace/51-admin-trash.md` | 04.51 Admin view of workspace trash |  |
| `apps/web/src/components/settings/AuditViewer.tsx` | `04-pages-workspace/43-page-audit-log.md` | 04.43 Page and workspace audit log |  |
| `apps/web/src/components/settings/ExpiringShares.tsx` | `04-pages-workspace/49-guest-access-expiry.md` | 04.49 Guest access expiry |  |
| `apps/web/src/components/settings/InkLanguages.tsx` | `05-linking-knowledge/21-ink-recognition-and-conversion.md` | 05.21 Ink recognition and conversion |  |
| `apps/web/src/components/settings/MyAudit.tsx` | `04-pages-workspace/43-page-audit-log.md` | 04.43 Page and workspace audit log |  |
| `apps/web/src/components/settings/PenSettings.tsx` | `05-linking-knowledge/21-ink-recognition-and-conversion.md` | 05.21 Ink recognition and conversion | same file name at: `apps/web/src/components/reading/PenSettings.tsx` |
| `apps/web/src/components/settings/Reassign.tsx` | `04-pages-workspace/34-page-ownership-and-transfer.md` | 04.34 Page ownership and transfer |  |
| `apps/web/src/components/settings/TitlePolicy.tsx` | `05-linking-knowledge/15-aliases-and-rename-refactoring.md` | 05.15 Aliases and rename refactoring |  |
| `apps/web/src/components/settings/UsageBreakdown.tsx` | `04-pages-workspace/42-workspace-usage-and-limits-panel.md` | 04.42 Workspace usage and limits panel |  |
| `apps/web/src/components/settings/UsagePanel.tsx` | `04-pages-workspace/42-workspace-usage-and-limits-panel.md` | 04.42 Workspace usage and limits panel |  |
| `apps/web/src/components/settings/rebind.ts` | `04-pages-workspace/100-reader-takedown-shortcut-registry-rebind-detail.md` | 04.100 State and error detail for the published reader, take down and expiry, the shortcut registry and rebinding |  |
| `apps/web/src/components/share/Transfer.tsx` | `04-pages-workspace/34-page-ownership-and-transfer.md` | 04.34 Page ownership and transfer |  |
| `apps/web/src/components/sidebar/ProgressRing.tsx` | `04-pages-workspace/38-progress-and-rollups-in-pages.md` | 04.38 Progress and rollups in pages |  |
| `apps/web/src/components/sidebar/TreeDnd.tsx` | `04-pages-workspace/32-tree-ordering-and-drag-drop.md` | 04.32 Tree ordering and drag and drop |  |
| `apps/web/src/components/sidebar/TreeSelection.tsx` | `04-pages-workspace/31-multi-select-and-bulk-tree-actions.md` | 04.31 Multi select and bulk actions in the page tree |  |
| `apps/web/src/components/sidebar/VirtualTree.tsx` | `04-pages-workspace/32-tree-ordering-and-drag-drop.md` | 04.32 Tree ordering and drag and drop |  |
| `apps/web/src/components/sidebar/useTreeMoveKeys.ts` | `04-pages-workspace/32-tree-ordering-and-drag-drop.md` | 04.32 Tree ordering and drag and drop |  |
| `apps/web/src/components/sidebar/useTreeSelectKeys.ts` | `04-pages-workspace/31-multi-select-and-bulk-tree-actions.md` | 04.31 Multi select and bulk actions in the page tree |  |
| `apps/web/src/components/simulation-banner.tsx` | `11-permissions-security/28-access-simulation-and-explanations.md` | 11.28 Explaining access and simulating it |  |
| `apps/web/src/components/spaces/Claim.tsx` | `04-pages-workspace/34-page-ownership-and-transfer.md` | 04.34 Page ownership and transfer |  |
| `apps/web/src/components/studio/a11y-alternatives.ts` | `05-linking-knowledge/82-error-states-curriculum-bridge-space-limits-studio-a11y.md` | 05.82 State and error detail for the curriculum bridge, knowledge space limits and studio accessibility |  |
| `apps/web/src/components/studio/announce.ts` | `05-linking-knowledge/82-error-states-curriculum-bridge-space-limits-studio-a11y.md` | 05.82 State and error detail for the curriculum bridge, knowledge space limits and studio accessibility | same file name at: `packages/core/src/capture/a11y/announce.ts`<br>`packages/core/src/discovery/announce.ts` |
| `apps/web/src/components/studio/rtl.ts` | `05-linking-knowledge/82-error-states-curriculum-bridge-space-limits-studio-a11y.md` | 05.82 State and error detail for the curriculum bridge, knowledge space limits and studio accessibility |  |
| `apps/web/src/components/tabs/keyboard.ts` | `04-pages-workspace/97-quick-switch-bookmarks-tabs-keyboard-detail.md` | 04.97 State and error detail for the quick switch list, page bookmarks, the tab strip and tab keyboard |  |
| `apps/web/src/components/tabs/reopen.ts` | `04-pages-workspace/97-quick-switch-bookmarks-tabs-keyboard-detail.md` | 04.97 State and error detail for the quick switch list, page bookmarks, the tab strip and tab keyboard | same file name at: `packages/core/src/assignments/reopen.ts` |
| `apps/web/src/components/tabs/strip.ts` | `04-pages-workspace/97-quick-switch-bookmarks-tabs-keyboard-detail.md` | 04.97 State and error detail for the quick switch list, page bookmarks, the tab strip and tab keyboard |  |
| `apps/web/src/components/tags/TagPage.tsx` | `05-linking-knowledge/32-tag-and-graph-bridges.md` | 05.32 Tag and graph bridges |  |
| `apps/web/src/components/templates/picker-preview.ts` | `04-pages-workspace/95-template-apply-picker-versions-scope-detail.md` | 04.95 State and error detail for template apply modes, the template picker, template versions and template scope |  |
| `apps/web/src/components/templates/picker.ts` | `04-pages-workspace/95-template-apply-picker-versions-scope-detail.md` | 04.95 State and error detail for template apply modes, the template picker, template versions and template scope |  |
| `apps/web/src/components/whiteboard/keyboard.ts` | `05-linking-knowledge/81-error-states-retire-query-a11y-whiteboard.md` | 05.81 State and error detail for retiring link types, link queries, link accessibility and whiteboard accessibility |  |
| `apps/web/src/components/workspace/DangerDialog.tsx` | `04-pages-workspace/75-error-states-danger-properties-locks.md` | 04.75 Error and state detail for workspace danger actions, property types, property editing and lock scopes |  |
| `apps/web/src/components/workspace/sync-state.ts` | `04-pages-workspace/90-workspace-sync-first-run-empty-import-detail.md` | 04.90 State and error detail for workspace sync states, first run, empty workspaces and the first run import | same file name at: `apps/web/src/lib/sync-state.ts` |
| `apps/web/src/lib/csrf.ts` | `11-permissions-security/51-browser-hardening-headers.md` | 11.51 Browser hardening for the web app |  |
| `apps/web/src/lib/display-prefs.ts` | `04-pages-workspace/94-display-reset-a11y-template-grammar-save-detail.md` | 04.94 State and error detail for display defaults and reset, display accessibility, template placeholders and saving a template |  |
| `apps/web/src/lib/embed-drop.ts` | `05-linking-knowledge/72-error-states-embed-editing-export-accessibility.md` | 05.72 Error and state detail for embed editing, embed export and embed accessibility |  |
| `apps/web/src/lib/export-worker.ts` | `05-linking-knowledge/66-error-states-board-export-templates-limits-permissions.md` | 05.66 Error and state detail for board export, templates, limits and permissions |  |
| `apps/web/src/lib/graph-cache.ts` | `05-linking-knowledge/68-error-states-course-map-graph-states-outline-cards.md` | 05.68 Error and state detail for the course mind map, graph page states, outline mind maps and node to card extraction |  |
| `apps/web/src/lib/graph-fresh.ts` | `05-linking-knowledge/60-error-states-graph-data-contract.md` | 05.60 Error and state detail for the graph data contract |  |
| `apps/web/src/lib/host-guard.ts` | `25-platform-specific/169-server-telemetry.md` | Platform contracts: headless REST server and worker telemetry |  |
| `apps/web/src/lib/layout-keys.ts` | `04-pages-workspace/76-error-states-header-strip-sidebar-customization-layout.md` | 04.76 Error and state detail for the header property strip, sidebar customization and sidebar layout |  |
| `apps/web/src/lib/palm-rejection.ts` | `05-linking-knowledge/76-error-states-svg-import-stylus-analytics-health.md` | 05.76 Error and state detail for SVG import, stylus input, link analytics and link health |  |
| `apps/web/src/lib/paste-sanitize.ts` | `04-pages-workspace/70-error-states-recents-popout-html-office-import.md` | 04.70 Error and state detail for recent items, pop-out windows, HTML paste import and Office import |  |
| `apps/web/src/lib/pdf-export.ts` | `04-pages-workspace/72-error-states-html-pdf-print-export.md` | 04.72 Error and state detail for HTML export, PDF export and print layout | same file name at: `packages/core/src/design-tokens/pdf-export.ts` |
| `apps/web/src/lib/pdf-layout.ts` | `04-pages-workspace/72-error-states-html-pdf-print-export.md` | 04.72 Error and state detail for HTML export, PDF export and print layout |  |
| `apps/web/src/lib/presence.ts` | `05-linking-knowledge/75-error-states-layers-presence-slide-deck-presets.md` | 05.75 Error and state detail for layers, live presence, board to slide deck and export presets | same file name at: `packages/core/src/online/presence.ts`<br>`packages/db/src/repos/presence.ts` |
| `apps/web/src/lib/reading-position-clear.ts` | `04-pages-workspace/93-reading-position-display-scope-density-print-detail.md` | 04.93 State and error detail for reading position, display scope, density and print parity |  |
| `apps/web/src/lib/reading-position.ts` | `04-pages-workspace/93-reading-position-display-scope-density-print-detail.md` | 04.93 State and error detail for reading position, display scope, density and print parity |  |
| `apps/web/src/lib/session-cookie.ts` | `11-permissions-security/51-browser-hardening-headers.md` | 11.51 Browser hardening for the web app |  |
| `apps/web/src/lib/share-target.ts` | `04-pages-workspace/46-quick-capture-inbox.md` | 04.46 Quick capture and inbox |  |
| `apps/web/src/lib/sidebar-layout.ts` | `04-pages-workspace/76-error-states-header-strip-sidebar-customization-layout.md` | 04.76 Error and state detail for the header property strip, sidebar customization and sidebar layout |  |
| `apps/web/src/middleware/csp.ts` | `11-permissions-security/51-browser-hardening-headers.md` | 11.51 Browser hardening for the web app | same file name at: `packages/core/src/platform-security/csp.ts` |
| `apps/web/src/platform/drag.ts` | `16-mobile-native-accessibility/13-native-file-handling.md` | 16.13 Native file handling and document exchange |  |
| `apps/web/src/platform/save.ts` | `16-mobile-native-accessibility/13-native-file-handling.md` | 16.13 Native file handling and document exchange | same file name at: `packages/core/src/announce/save.ts`<br>`packages/core/src/fragments/save.ts` |
| `apps/web/src/platform/sheet.ts` | `17-capture/15-widgets-and-lock-screen.md` | 17.15 Home screen widgets, lock screen and quick actions | same file name at: `packages/core/src/capture/a11y/sheet.ts` |
| `apps/web/src/server/handlers/access-requests/route.ts` | `11-permissions-security/38-denial-messages.md` | 11.38 Saying no well |  |
| `apps/web/src/server/handlers/capture/widget/route.ts` | `17-capture/15-widgets-and-lock-screen.md` | 17.15 Home screen widgets, lock screen and quick actions |  |
| `apps/web/src/server/handlers/items/access/explain/route.ts` | `11-permissions-security/28-access-simulation-and-explanations.md` | 11.28 Explaining access and simulating it |  |
| `apps/web/src/server/handlers/workspaces/holds/route.ts` | `11-permissions-security/33-legal-hold.md` | 11.33 Legal hold |  |
| `apps/web/src/study-room/clock-offset.ts` | `09-collab-sync-ai/124-pomodoro-phases-in-rooms.md` | 09.124 Pomodoro phases in rooms |  |
| `apps/web/src/study-room/hand-a11y.ts` | `09-collab-sync-ai/100-raise-hand-in-study-rooms.md` | 09.100 Raise hand in study rooms |  |
| `apps/web/src/study-room/phase-notice.ts` | `09-collab-sync-ai/124-pomodoro-phases-in-rooms.md` | 09.124 Pomodoro phases in rooms |  |
| `apps/web/src/study-room/reconnect.ts` | `09-collab-sync-ai/120-room-delivery-and-reconnect.md` | 09.120 Room delivery and reconnect | same file name at: `packages/core/src/offlineuse/reconnect.ts` |
| `apps/web/tests/a11y-exceptions.ts` | `16-mobile-native-accessibility/09-accessibility-testing-and-audit.md` | 16.9 Accessibility testing, audits and regression gates |  |
| `apps/web/tsconfig.js` | `26-local-sync-device-discovery/311-root-mds-b.md` | 26. Root markdown docs, group B, plus web app manifests (wrap-up) |  |
| `packages/core/src/a11y/announce.ts` | `16-mobile-native-accessibility/21-voice-control-and-screen-reader-support.md` | 16.21 Voice control and screen reader support | same file name at: `packages/core/src/capture/a11y/announce.ts`<br>`packages/core/src/discovery/announce.ts` |
| `packages/core/src/a11y/authoring.ts` | `16-mobile-native-accessibility/25-conformance-statement-and-regression.md` | 16.25 Conformance statement and regression | same file name at: `packages/core/src/curriculum/authoring.ts`<br>`packages/core/src/elaborative-interrogation/authoring.ts` |
| `packages/core/src/a11y/chords.ts` | `16-mobile-native-accessibility/20-keyboard-switch-and-pointer-alternatives.md` | 16.20 Keyboard, switch and pointer alternatives |  |
| `packages/core/src/a11y/ci.ts` | `16-mobile-native-accessibility/25-conformance-statement-and-regression.md` | 16.25 Conformance statement and regression |  |
| `packages/core/src/a11y/color.ts` | `16-mobile-native-accessibility/25-conformance-statement-and-regression.md` | 16.25 Conformance statement and regression | same file name at: `packages/core/src/decks/color.ts`<br>`packages/core/src/design-systems/color.ts` |
| `packages/core/src/a11y/dictation.ts` | `16-mobile-native-accessibility/21-voice-control-and-screen-reader-support.md` | 16.21 Voice control and screen reader support | same file name at: `apps/web/src/lib/dictation.ts`<br>`packages/core/src/capture/dictation.ts` |
| `packages/core/src/a11y/drag.ts` | `16-mobile-native-accessibility/20-keyboard-switch-and-pointer-alternatives.md` | 16.20 Keyboard, switch and pointer alternatives |  |
| `packages/core/src/a11y/dwell.ts` | `16-mobile-native-accessibility/20-keyboard-switch-and-pointer-alternatives.md` | 16.20 Keyboard, switch and pointer alternatives |  |
| `packages/core/src/a11y/forms.ts` | `16-mobile-native-accessibility/21-voice-control-and-screen-reader-support.md` | 16.21 Voice control and screen reader support | same file name at: `packages/core/src/designer/forms.ts`<br>`packages/core/src/forms.ts` |
| `packages/core/src/access/answer.ts` | `09-collab-sync-ai/115-access-requests.md` | 09.115 Access requests |  |
| `packages/core/src/access/approvers.ts` | `09-collab-sync-ai/115-access-requests.md` | 09.115 Access requests |  |
| `packages/core/src/access/request-privacy.ts` | `09-collab-sync-ai/115-access-requests.md` | 09.115 Access requests |  |
| `packages/core/src/accounts/recovery.ts` | `11-permissions-security/60-getting-back-in-after-losing-a-phone.md` | 11.60 Getting back in after losing a phone | same file name at: `packages/core/src/link-index/recovery.ts`<br>`packages/core/src/support/recovery.ts` |
| `packages/core/src/admin/announcements.ts` | `15-plans-admin-export/43-an-announcement-to-all-members.md` | 15.43 An announcement to all members | same file name at: `packages/core/src/courses/announcements.ts`<br>`packages/core/src/workspace/announcements.ts` |
| `packages/core/src/admin/member-export.ts` | `15-plans-admin-export/42-exporting-the-member-list.md` | 15.42 Exporting the member list |  |
| `packages/core/src/admin/members.ts` | `15-plans-admin-export/55-deactivating-a-member.md` | 15.55 Deactivating a member | same file name at: `packages/core/src/workspace/members.ts` |
| `packages/core/src/ai/cancel.ts` | `09-collab-sync-ai/117-ai-request-queue-and-limits.md` | 09.117 AI request queue and limits |  |
| `packages/core/src/ai/deck-caps.ts` | `09-collab-sync-ai/45-the-assistant-in-a-deck.md` | 09.45 The assistant inside a shared deck |  |
| `packages/core/src/ai/deck-context.ts` | `09-collab-sync-ai/45-the-assistant-in-a-deck.md` | 09.45 The assistant inside a shared deck |  |
| `packages/core/src/ai/deck-insert.ts` | `09-collab-sync-ai/45-the-assistant-in-a-deck.md` | 09.45 The assistant inside a shared deck |  |
| `packages/core/src/ai/feedback-privacy.ts` | `09-collab-sync-ai/119-ai-answer-feedback.md` | 09.119 AI answer feedback |  |
| `packages/core/src/ai/feedback-shared.ts` | `09-collab-sync-ai/119-ai-answer-feedback.md` | 09.119 AI answer feedback |  |
| `packages/core/src/ai/feedback-young.ts` | `09-collab-sync-ai/119-ai-answer-feedback.md` | 09.119 AI answer feedback |  |
| `packages/core/src/ai/limit.ts` | `09-collab-sync-ai/117-ai-request-queue-and-limits.md` | 09.117 AI request queue and limits |  |
| `packages/core/src/ai/queue-tabs.ts` | `09-collab-sync-ai/117-ai-request-queue-and-limits.md` | 09.117 AI request queue and limits |  |
| `packages/core/src/alt/charts.ts` | `16-mobile-native-accessibility/58-alt-text-and-descriptions.md` | 16.58 Alt text and descriptions for user content |  |
| `packages/core/src/alt/export.ts` | `16-mobile-native-accessibility/58-alt-text-and-descriptions.md` | 16.58 Alt text and descriptions for user content | same file name at: `packages/core/src/annotations/export.ts`<br>`packages/core/src/arena/export.ts` |
| `packages/core/src/alt/ink.ts` | `16-mobile-native-accessibility/58-alt-text-and-descriptions.md` | 16.58 Alt text and descriptions for user content | same file name at: `packages/core/src/resume/ink.ts`<br>`packages/core/src/search/ink.ts` |
| `packages/core/src/audit/alerts.ts` | `04-pages-workspace/43-page-audit-log.md` | 04.43 Page and workspace audit log |  |
| `packages/core/src/audit/export.ts` | `11-permissions-security/10-policy-interactions.md` | 11.10 Policy interactions | same file name at: `packages/core/src/annotations/export.ts`<br>`packages/core/src/arena/export.ts` |
| `packages/core/src/audit/write.ts` | `11-permissions-security/23-workspace-templates.md` | 11.23 Workspace templates |  |
| `packages/core/src/auth/device-policy.ts` | `04-pages-workspace/59-devices-and-sessions.md` | 04.59 Devices and sessions |  |
| `packages/core/src/auth/end-session.ts` | `04-pages-workspace/59-devices-and-sessions.md` | 04.59 Devices and sessions |  |
| `packages/core/src/auth/new-device.ts` | `04-pages-workspace/59-devices-and-sessions.md` | 04.59 Devices and sessions |  |
| `packages/core/src/billing/cancel.ts` | `15-plans-admin-export/61-cancelling-the-subscription.md` | 15.61 Cancelling the subscription |  |
| `packages/core/src/billing/credit-balance.ts` | `15-plans-admin-export/68-a-credit-balance-on-the-account.md` | 15.68 A credit balance on the account |  |
| `packages/core/src/billing/currency.ts` | `15-plans-admin-export/46-changing-the-billing-currency.md` | 15.46 Changing the billing currency |  |
| `packages/core/src/billing/discounts.ts` | `15-plans-admin-export/69-a-standing-discount-on-a-workspace.md` | 15.69 A standing discount on a workspace |  |
| `packages/core/src/billing/dunning.ts` | `15-plans-admin-export/97-a-disputed-charge.md` | 15.97 A disputed charge |  |
| `packages/core/src/billing/invoice-mail.ts` | `15-plans-admin-export/50-invoice-delivery-and-resend.md` | 15.50 Invoice delivery and resend |  |
| `packages/core/src/billing/limit-warnings.ts` | `15-plans-admin-export/77-approaching-a-plan-limit.md` | 15.77 Approaching a plan limit | same file name at: `apps/web/src/server/limit-warnings.ts`<br>`packages/core/src/admin/limit-warnings.ts` |
| `packages/core/src/billing/manual-settlement.ts` | `15-plans-admin-export/64-marking-an-invoice-paid-by-hand.md` | 15.64 Marking an invoice paid by hand |  |
| `packages/core/src/billing/one-off-charges.ts` | `15-plans-admin-export/82-a-one-off-charge-on-an-invoice.md` | 15.82 A one-off charge on an invoice |  |
| `packages/core/src/billing/promo-codes.ts` | `15-plans-admin-export/67-redeeming-a-promo-code.md` | 15.67 Redeeming a promo code |  |
| `packages/core/src/billing/refunds.ts` | `15-plans-admin-export/66-requesting-a-refund.md` | 15.66 Requesting a refund |  |
| `packages/core/src/billing/spend-cap.ts` | `15-plans-admin-export/51-a-spending-cap-with-alerts.md` | 15.51 A spending cap with alerts |  |
| `packages/core/src/billing/subscription.ts` | `15-plans-admin-export/72-starting-a-paid-subscription.md`<br>`15-plans-admin-export/73-the-seller-identity-on-invoices.md` | 15.72 Starting a paid subscription<br>15.73 The seller identity on invoices |  |
| `packages/core/src/billing/voiding.ts` | `15-plans-admin-export/78-voiding-an-issued-invoice.md` | 15.78 Voiding an issued invoice |  |
| `packages/core/src/blocks/case.ts` | `02-editor-blocks/19-text-tools-details.md` | 02.19 Text tool details (full template entries) |  |
| `packages/core/src/blocks/comments.ts` | `02-editor-blocks/24-comment-thread-details.md` | 02.24 Comment threads in the editor (full template entries) | same file name at: `packages/core/src/private-vault/comments.ts`<br>`packages/core/src/reading/comments.ts` |
| `packages/core/src/blocks/conversions.ts` | `02-editor-blocks/33-turn-into-details.md` | 02.33 Turn-into and block conversion details (full template entries) |  |
| `packages/core/src/blocks/dateParse.ts` | `02-editor-blocks/27-date-time-details.md` | 02.27 Date and time in the editor (full template entries) |  |
| `packages/core/src/blocks/export/envelope.ts` | `02-editor-blocks/21-exporter-internals.md` | 02.21 Markdown exporter and importer internals (full template entries) |  |
| `packages/core/src/blocks/export/escape.ts` | `02-editor-blocks/21-exporter-internals.md` | 02.21 Markdown exporter and importer internals (full template entries) |  |
| `packages/core/src/blocks/export/pipeline.ts` | `02-editor-blocks/21-exporter-internals.md` | 02.21 Markdown exporter and importer internals (full template entries) | same file name at: `packages/core/src/platform-print/pipeline.ts` |
| `packages/core/src/blocks/smart-punctuation.ts` | `02-editor-blocks/19-text-tools-details.md` | 02.19 Text tool details (full template entries) |  |
| `packages/core/src/blocks/spellcheck.ts` | `02-editor-blocks/19-text-tools-details.md` | 02.19 Text tool details (full template entries) |  |
| `packages/core/src/blocks/storage.ts` | `02-editor-blocks/26-storage-persistence-details.md` | 02.26 Document storage and persistence details (full template entries) | same file name at: `apps/web/src/platform/storage.ts`<br>`apps/web/src/server/storage.ts` |
| `packages/core/src/blocks/tree-ops.ts` | `02-editor-blocks/20-outliner-reference-details.md` | 02.20 Outliner and block reference details (full template entries) |  |
| `packages/core/src/bulkcap/email.ts` | `17-capture/57-power-capture-bulk-tools.md` | 17.57 Bulk capture tools |  |
| `packages/core/src/bulkcap/export.ts` | `17-capture/57-power-capture-bulk-tools.md` | 17.57 Bulk capture tools | same file name at: `packages/core/src/annotations/export.ts`<br>`packages/core/src/arena/export.ts` |
| `packages/core/src/bulkcap/links.ts` | `17-capture/57-power-capture-bulk-tools.md` | 17.57 Bulk capture tools | same file name at: `packages/core/src/blocks/links.ts`<br>`packages/core/src/convert/links.ts` |
| `packages/core/src/calendar/delegation.ts` | `11-permissions-security/62-permissions-on-a-calendar-and-its-events.md` | 11.62 Permissions on a calendar and its events |  |
| `packages/core/src/calendar/share.ts` | `11-permissions-security/62-permissions-on-a-calendar-and-its-events.md` | 11.62 Permissions on a calendar and its events | same file name at: `packages/core/src/arena/share.ts`<br>`packages/core/src/design-systems/share.ts` |
| `packages/core/src/canvas/export-policy.ts` | `05-linking-knowledge/66-error-states-board-export-templates-limits-permissions.md` | 05.66 Error and state detail for board export, templates, limits and permissions | same file name at: `packages/core/src/decks/export-policy.ts` |
| `packages/core/src/canvas/shape.ts` | `05-linking-knowledge/73-error-states-pen-shapes-sticky-notes.md` | 05.73 Error and state detail for pen and highlighter, shape tools and sticky notes | same file name at: `packages/core/src/design-systems/shape.ts`<br>`packages/core/src/teaching-systems/shape.ts` |
| `packages/core/src/capture/archive-cite.ts` | `17-capture/36-offline-web-archive.md` | 17.36 Offline web archive |  |
| `packages/core/src/capture/archive-hash.ts` | `17-capture/36-offline-web-archive.md` | 17.36 Offline web archive |  |
| `packages/core/src/capture/archive-page.ts` | `17-capture/36-offline-web-archive.md` | 17.36 Offline web archive |  |
| `packages/core/src/capture/batch.ts` | `17-capture/19-capture-help-search-and-recovery.md` | 17.19 Capture help, search and recovery |  |
| `packages/core/src/capture/bookmarklet.ts` | `17-capture/17-bookmarklet-deeplink-and-capture-address.md` | 17.17 Bookmarklet, deep link and capture address |  |
| `packages/core/src/capture/class-log.ts` | `17-capture/33-class-schedule-and-terms.md` | 17.33 Class schedule and terms |  |
| `packages/core/src/capture/class-reminder.ts` | `17-capture/33-class-schedule-and-terms.md` | 17.33 Class schedule and terms |  |
| `packages/core/src/capture/class-schedule.ts` | `17-capture/33-class-schedule-and-terms.md` | 17.33 Class schedule and terms |  |
| `packages/core/src/capture/daily.ts` | `17-capture/27-capture-workflows-by-situation.md` | 17.27 Capture workflows by situation | same file name at: `packages/core/src/pages/daily.ts` |
| `packages/core/src/capture/deeplink.ts` | `17-capture/17-bookmarklet-deeplink-and-capture-address.md` | 17.17 Bookmarklet, deep link and capture address |  |
| `packages/core/src/capture/email-address.ts` | `17-capture/17-bookmarklet-deeplink-and-capture-address.md` | 17.17 Bookmarklet, deep link and capture address |  |
| `packages/core/src/capture/exam-mode.ts` | `17-capture/27-capture-workflows-by-situation.md` | 17.27 Capture workflows by situation |  |
| `packages/core/src/capture/export-attachments.ts` | `17-capture/37-open-formats-and-folder-mirror.md` | 17.37 Open formats and folder mirror |  |
| `packages/core/src/capture/export-private.ts` | `17-capture/37-open-formats-and-folder-mirror.md` | 17.37 Open formats and folder mirror |  |
| `packages/core/src/capture/export-verify.ts` | `17-capture/37-open-formats-and-folder-mirror.md` | 17.37 Open formats and folder mirror |  |
| `packages/core/src/capture/field.ts` | `17-capture/27-capture-workflows-by-situation.md` | 17.27 Capture workflows by situation |  |
| `packages/core/src/capture/lock-drafts.ts` | `17-capture/15-widgets-and-lock-screen.md` | 17.15 Home screen widgets, lock screen and quick actions |  |
| `packages/core/src/capture/privacy.ts` | `17-capture/19-capture-help-search-and-recovery.md` | 17.19 Capture help, search and recovery | same file name at: `packages/core/src/assignments/privacy.ts`<br>`packages/core/src/collaborative/privacy.ts` |
| `packages/core/src/capture/scan-batch.ts` | `17-capture/28-document-scanning.md` | 17.28 Document scanning |  |
| `packages/core/src/capture/scan-evidence.ts` | `17-capture/28-document-scanning.md` | 17.28 Document scanning |  |
| `packages/core/src/capture/scan-filters.ts` | `17-capture/28-document-scanning.md` | 17.28 Document scanning |  |
| `packages/core/src/capture/search.ts` | `17-capture/19-capture-help-search-and-recovery.md` | 17.19 Capture help, search and recovery | same file name at: `packages/core/src/annotations/search.ts`<br>`packages/core/src/discussion/search.ts` |
| `packages/core/src/cards/duplicate-check.ts` | `10-learning-integration/58-a-duplicate-warning-when-saving-a-card.md` | 10.58 A duplicate warning when saving a card |  |
| `packages/core/src/cards/merge.ts` | `10-learning-integration/74-merging-two-cards.md` | 10.74 Merging two cards | same file name at: `packages/core/src/capture/merge.ts`<br>`packages/core/src/curriculum/authoring/merge.ts` |
| `packages/core/src/cards/mnemonic.ts` | `10-learning-integration/53-a-mnemonic-on-a-card.md` | 10.53 A mnemonic on a card |  |
| `packages/core/src/cards/move.ts` | `10-learning-integration/44-moving-and-copying-cards-between-decks.md` | 10.44 Moving and copying cards between decks | same file name at: `packages/core/src/access/move.ts`<br>`packages/core/src/blocks/move.ts` |
| `packages/core/src/cards/reset.ts` | `10-learning-integration/49-resetting-progress.md` | 10.49 Resetting progress | same file name at: `packages/core/src/prompts/reset.ts`<br>`packages/core/src/settings/reset.ts` |
| `packages/core/src/cards/retire.ts` | `10-learning-integration/46-retiring-a-card.md` | 10.46 Retiring a card |  |
| `packages/core/src/cards/set-due.ts` | `10-learning-integration/51-setting-a-cards-due-date-by-hand.md` | 10.51 Setting a card's due date by hand |  |
| `packages/core/src/code/block.ts` | `09-collab-sync-ai/93-code-in-shared-cards.md` | 09.93 Code in shared cards and pages |  |
| `packages/core/src/code/cards.ts` | `09-collab-sync-ai/93-code-in-shared-cards.md` | 09.93 Code in shared cards and pages | same file name at: `apps/mcp/src/tools/cards.ts`<br>`packages/core/src/cards.ts` |
| `packages/core/src/code/display.ts` | `09-collab-sync-ai/93-code-in-shared-cards.md` | 09.93 Code in shared cards and pages | same file name at: `packages/core/src/reading/display.ts` |
| `packages/core/src/collab/comments.ts` | `11-permissions-security/64-permissions-while-people-edit-at-the-same-time.md` | 11.64 Permissions while people edit at the same time | same file name at: `packages/core/src/private-vault/comments.ts`<br>`packages/core/src/reading/comments.ts` |
| `packages/core/src/collab/conn-state.ts` | `09-collab-sync-ai/68-connection-states-in-collaboration.md` | 09.68 Connection states in collaboration |  |
| `packages/core/src/collab/grace.ts` | `09-collab-sync-ai/68-connection-states-in-collaboration.md` | 09.68 Connection states in collaboration |  |
| `packages/core/src/collab/merge.ts` | `11-permissions-security/64-permissions-while-people-edit-at-the-same-time.md` | 11.64 Permissions while people edit at the same time | same file name at: `packages/core/src/capture/merge.ts`<br>`packages/core/src/curriculum/authoring/merge.ts` |
| `packages/core/src/collab/offline-message.ts` | `09-collab-sync-ai/68-connection-states-in-collaboration.md` | 09.68 Connection states in collaboration |  |
| `packages/core/src/collab/presence.ts` | `11-permissions-security/64-permissions-while-people-edit-at-the-same-time.md` | 11.64 Permissions while people edit at the same time | same file name at: `packages/core/src/online/presence.ts`<br>`packages/db/src/repos/presence.ts` |
| `packages/core/src/colorvision/checker.ts` | `16-mobile-native-accessibility/64-color-blindness-and-visual-modes.md` | 16.64 Color vision and visual modes |  |
| `packages/core/src/colorvision/dyslexia.ts` | `16-mobile-native-accessibility/64-color-blindness-and-visual-modes.md` | 16.64 Color vision and visual modes |  |
| `packages/core/src/colorvision/forced.ts` | `16-mobile-native-accessibility/64-color-blindness-and-visual-modes.md` | 16.64 Color vision and visual modes |  |
| `packages/core/src/compliance/holds.ts` | `11-permissions-security/33-legal-hold.md` | 11.33 Legal hold |  |
| `packages/core/src/composer/basic.ts` | `17-capture/48-capture-composer.md` | 17.48 Capture composer | same file name at: `packages/core/src/resume/basic.ts` |
| `packages/core/src/composer/dictation.ts` | `17-capture/48-capture-composer.md` | 17.48 Capture composer | same file name at: `apps/web/src/lib/dictation.ts`<br>`packages/core/src/capture/dictation.ts` |
| `packages/core/src/composer/drafts.ts` | `17-capture/48-capture-composer.md` | 17.48 Capture composer |  |
| `packages/core/src/context/course.ts` | `17-capture/58-context-aware-capture.md` | 17.58 Context attached to captures | same file name at: `packages/core/src/terms/course.ts` |
| `packages/core/src/context/export.ts` | `17-capture/58-context-aware-capture.md` | 17.58 Context attached to captures | same file name at: `packages/core/src/annotations/export.ts`<br>`packages/core/src/arena/export.ts` |
| `packages/core/src/context/fields.ts` | `17-capture/58-context-aware-capture.md` | 17.58 Context attached to captures | same file name at: `packages/core/src/forms/fields.ts` |
| `packages/core/src/dates/calendar.ts` | `04-pages-workspace/54-locale-and-time.md` | 04.54 Workspace locale, time zone and week settings | same file name at: `packages/core/src/databases/calendar.ts`<br>`packages/core/src/study-calendar/calendar.ts` |
| `packages/core/src/dates/digits.ts` | `04-pages-workspace/54-locale-and-time.md` | 04.54 Workspace locale, time zone and week settings |  |
| `packages/core/src/db.ts` | `10-learning-integration/55-freezing-new-cards-in-a-deck.md`<br>`10-learning-integration/58-a-duplicate-warning-when-saving-a-card.md`<br>`10-learning-integration/65-quick-adding-a-card.md`<br>`10-learning-integration/66-splitting-a-deck.md` | 10.55 Freezing new cards in a deck<br>10.58 A duplicate warning when saving a card<br>10.65 Quick-adding a card<br>10.66 Splitting a deck | same file name at: `apps/web/src/lib/db.ts` |
| `packages/core/src/db/schema.ts` | `11-permissions-security/39-acting-for-someone-else.md`<br>`11-permissions-security/43-merging-and-splitting-workspaces.md`<br>`11-permissions-security/46-two-people-for-the-sharpest-actions.md`<br>`11-permissions-security/49-trusted-domains.md` | 11.39 Acting for someone else<br>11.43 Merging and splitting workspaces<br>11.46 Two people for the sharpest actions<br>11.49 Trusted domains and joining by email |  |
| `packages/core/src/decks.ts` | `10-learning-integration/76-suspending-a-whole-deck.md`<br>`10-learning-integration/77-merging-two-decks.md`<br>`10-learning-integration/80-a-note-on-a-deck.md` | 10.76 Suspending a whole deck<br>10.77 Merging two decks<br>10.80 A note on a deck |  |
| `packages/core/src/decks/duplicate.ts` | `10-learning-integration/45-duplicating-a-deck.md` | 10.45 Duplicating a deck | same file name at: `packages/core/src/exam-profiles/duplicate.ts`<br>`packages/core/src/pages/duplicate.ts` |
| `packages/core/src/decks/freeze.ts` | `10-learning-integration/55-freezing-new-cards-in-a-deck.md` | 10.55 Freezing new cards in a deck |  |
| `packages/core/src/decks/last-studied.ts` | `10-learning-integration/67-a-decks-last-studied-day.md` | 10.67 A deck's last-studied day |  |
| `packages/core/src/decks/split.ts` | `10-learning-integration/66-splitting-a-deck.md` | 10.66 Splitting a deck | same file name at: `packages/core/src/chunks/split.ts`<br>`packages/core/src/knowledge/split.ts` |
| `packages/core/src/deps/audit.ts` | `22-observability-testing-release/11-dependencies-and-supply-chain.md` | 22.11 Dependencies and supply chain | same file name at: `packages/core/src/admin-export/audit.ts`<br>`packages/core/src/capture/access/audit.ts` |
| `packages/core/src/deps/registry.ts` | `22-observability-testing-release/11-dependencies-and-supply-chain.md` | 22.11 Dependencies and supply chain | same file name at: `apps/cli/src/commands/registry.ts`<br>`apps/web/src/components/dashboard/systems/registry.ts` |
| `packages/core/src/deps/repro.ts` | `22-observability-testing-release/11-dependencies-and-supply-chain.md` | 22.11 Dependencies and supply chain |  |
| `packages/core/src/diag/cache.ts` | `16-mobile-native-accessibility/34-diagnostics-and-logs.md` | 16.34 Diagnostics and logs | same file name at: `apps/web/src/platform/cache.ts`<br>`packages/core/src/discovery/cache.ts` |
| `packages/core/src/diag/codes.ts` | `16-mobile-native-accessibility/34-diagnostics-and-logs.md` | 16.34 Diagnostics and logs | same file name at: `packages/core/src/errors/codes.ts`<br>`packages/core/src/time/codes.ts` |
| `packages/core/src/diag/log.ts` | `16-mobile-native-accessibility/34-diagnostics-and-logs.md` | 16.34 Diagnostics and logs | same file name at: `apps/web/src/lib/log.ts`<br>`packages/core/src/authoring/log.ts` |
| `packages/core/src/digest/a11y.ts` | `17-capture/55-digests-and-summaries-of-captures.md` | 17.55 Capture digests | same file name at: `packages/core/src/a11y.ts`<br>`packages/core/src/confirm/a11y.ts` |
| `packages/core/src/digest/daily.ts` | `17-capture/55-digests-and-summaries-of-captures.md` | 17.55 Capture digests | same file name at: `packages/core/src/pages/daily.ts` |
| `packages/core/src/digest/export.ts` | `17-capture/55-digests-and-summaries-of-captures.md` | 17.55 Capture digests | same file name at: `packages/core/src/annotations/export.ts`<br>`packages/core/src/arena/export.ts` |
| `packages/core/src/discovery/identity.ts` | `26-local-sync-device-discovery/23-data-lifecycle.md` | 26. Local sync: data lifecycle | same file name at: `apps/web/src/server/social/identity.ts`<br>`packages/core/src/device-discovery/identity.ts` |
| `packages/core/src/discovery/pairing.ts` | `26-local-sync-device-discovery/13-pairing-ux.md` | 26. Local sync: pairing user experience | same file name at: `apps/server/src/routes/pairing.ts`<br>`packages/core/src/auth/pairing.ts` |
| `packages/core/src/discovery/trust-store.ts` | `26-local-sync-device-discovery/13-pairing-ux.md`<br>`26-local-sync-device-discovery/23-data-lifecycle.md` | 26. Local sync: pairing user experience<br>26. Local sync: data lifecycle |  |
| `packages/core/src/emoji/dataset.ts` | `02-editor-blocks/32-emoji-details.md` | 02.32 Emoji and special character details (full template entries) |  |
| `packages/core/src/exam-profiles/import.ts` | `24-arabic-regional-exams/09-exam-content-authoring.md` | 24.9 Exam content authoring (detailed entries) | same file name at: `packages/core/src/import.ts`<br>`packages/core/src/share-channels/import.ts` |
| `packages/core/src/export/file-names.ts` | `05-linking-knowledge/35-link-round-trip-in-export-and-import.md` | 05.35 Link round trip in export and import |  |
| `packages/core/src/export/json-links.ts` | `05-linking-knowledge/35-link-round-trip-in-export-and-import.md` | 05.35 Link round trip in export and import |  |
| `packages/core/src/export/link-forms.ts` | `05-linking-knowledge/35-link-round-trip-in-export-and-import.md` | 05.35 Link round trip in export and import |  |
| `packages/core/src/extension/auth.ts` | `17-capture/38-browser-extension-capture.md` | 17.38 Browser extension capture | same file name at: `apps/cli/src/commands/auth.ts`<br>`apps/web/src/lib/auth.ts` |
| `packages/core/src/extension/blocklist.ts` | `17-capture/38-browser-extension-capture.md` | 17.38 Browser extension capture | same file name at: `packages/core/src/focus-lock/blocklist.ts` |
| `packages/core/src/extension/permissions.ts` | `17-capture/38-browser-extension-capture.md` | 17.38 Browser extension capture | same file name at: `apps/web/src/platform/permissions.ts`<br>`packages/core/src/capture/permissions.ts` |
| `packages/core/src/favorites/add.ts` | `04-pages-workspace/96-favorites-recents-pins-sections-detail.md` | 04.96 State and error detail for favorites, recent pages, pinned pages and sidebar sections |  |
| `packages/core/src/favorites/order.ts` | `04-pages-workspace/96-favorites-recents-pins-sections-detail.md` | 04.96 State and error detail for favorites, recent pages, pinned pages and sidebar sections | same file name at: `packages/core/src/blocks/order.ts`<br>`packages/core/src/tasks/order.ts` |
| `packages/core/src/features/client.ts` | `09-collab-sync-ai/121-collab-feature-switches.md` | 09.121 Collab feature switches | same file name at: `packages/db/src/client.ts`<br>`tests/wiring-controls/route-fixture/apps/web/src/lib/client.ts` |
| `packages/core/src/features/emergency.ts` | `09-collab-sync-ai/121-collab-feature-switches.md` | 09.121 Collab feature switches | same file name at: `packages/core/src/focus-lock/emergency.ts`<br>`packages/core/src/private-vault/emergency.ts` |
| `packages/core/src/features/graph.ts` | `09-collab-sync-ai/121-collab-feature-switches.md` | 09.121 Collab feature switches | same file name at: `packages/core/src/course-path/graph.ts` |
| `packages/core/src/files/errors.ts` | `16-mobile-native-accessibility/13-native-file-handling.md` | 16.13 Native file handling and document exchange | same file name at: `apps/web/src/server/handlers/errors.ts`<br>`packages/core/src/collaborative/errors.ts` |
| `packages/core/src/files/preview.ts` | `11-permissions-security/68-permissions-on-the-preview-of-a-file.md` | 11.68 Permissions on the preview of a file | same file name at: `packages/core/src/capture/preview.ts`<br>`packages/core/src/course-path/preview.ts` |
| `packages/core/src/find/deck.ts` | `09-collab-sync-ai/89-finding-text-in-a-shared-page.md` | 09.89 Finding text in a shared page |  |
| `packages/core/src/find/live.ts` | `09-collab-sync-ai/89-finding-text-in-a-shared-page.md` | 09.89 Finding text in a shared page |  |
| `packages/core/src/find/options.ts` | `09-collab-sync-ai/89-finding-text-in-a-shared-page.md` | 09.89 Finding text in a shared page | same file name at: `apps/extension/src/options.ts` |
| `packages/core/src/firstrun/empty-states.ts` | `09-collab-sync-ai/85-first-run-in-a-workspace.md` | 09.85 First run in a shared workspace |  |
| `packages/core/src/firstrun/hints.ts` | `09-collab-sync-ai/85-first-run-in-a-workspace.md` | 09.85 First run in a shared workspace | same file name at: `packages/core/src/firstread/hints.ts` |
| `packages/core/src/firstrun/join-mid.ts` | `09-collab-sync-ai/85-first-run-in-a-workspace.md` | 09.85 First run in a shared workspace |  |
| `packages/core/src/focus-soundscape.ts` | `08-ambient-focus/104-the-scene-list-on-a-phone.md`<br>`08-ambient-focus/107-a-scene-that-is-missing.md`<br>`08-ambient-focus/113-a-break-started-by-hand.md`<br>`08-ambient-focus/116-the-silent-scene.md`<br>`08-ambient-focus/131-a-scene-s-own-description.md`<br>`08-ambient-focus/163-the-app-in-a-language-it-has-no-translation-for.md`<br>`08-ambient-focus/167-a-scene-shared-by-a-link-that-has-expired.md`<br>`08-ambient-focus/168-a-scene-that-will-not-fit-on-the-device.md`<br>`08-ambient-focus/181-a-scene-list-longer-than-the-screen.md`<br>`08-ambient-focus/250-a-scene-whose-parts-the-user-solos.md`<br>`08-ambient-focus/257-a-scene-the-user-compares-with-another.md`<br>`08-ambient-focus/259-a-scene-the-user-plays-at-a-volume-they-set-once.md`<br>`08-ambient-focus/264-a-scene-whose-parts-the-user-locks.md`<br>`08-ambient-focus/273-a-scene-the-user-keeps-for-one-hour-of-the-day.md`<br>`08-ambient-focus/275-a-scene-the-user-plays-for-a-pet.md`<br>`08-ambient-focus/278-a-scene-the-user-keeps-but-never-plays.md`<br>`08-ambient-focus/381-a-scene-built-from-two-recordings.md`<br>`08-ambient-focus/384-a-scene-the-user-sends-to-a-friend.md`<br>`08-ambient-focus/387-a-noise-buffer-the-engine-generates.md`<br>`08-ambient-focus/54-language-change-mid-session.md`<br>`08-ambient-focus/55-clock-change-mid-session.md`<br>`08-ambient-focus/60-pack-uninstalled-mid-session.md`<br>`08-ambient-focus/61-first-play-of-a-scene.md`<br>`08-ambient-focus/66-small-screens-and-watches.md`<br>`08-ambient-focus/69-first-launch.md`<br>`08-ambient-focus/98-a-long-break.md` | 08.104 Ambient focus: the scene list on a phone<br>08.107 Ambient focus: a scene that is not there<br>08.113 Ambient focus: a break a user starts<br>08.116 Ambient focus: the silent scene<br>08.131 Ambient focus: a scene's own description<br>08.163 Ambient focus: the app in a language it has no translation for<br>08.167 Ambient focus: a scene shared by a link that has expired<br>08.168 Ambient focus: a scene that will not fit on the device<br>08.181 Ambient focus: a scene list longer than the screen<br>08.250 Ambient focus: a scene whose own parts the user solos<br>08.257 Ambient focus: a scene the user compares with another<br>08.259 Ambient focus: a scene the user plays at a volume they set once<br>08.264 Ambient focus: a scene whose own parts the user locks<br>08.273 Ambient focus: a scene the user keeps for one hour of the day<br>08.275 Ambient focus: a scene the user plays for a pet<br>08.278 Ambient focus: a scene the user keeps but never plays<br>08.381 Ambient focus: a scene built from two recordings<br>08.384 Ambient focus: a scene the user sends to a friend<br>08.387 Ambient focus: a noise buffer the engine generates<br>08.54 Ambient focus: changing the app's language while a session runs<br>08.55 Ambient focus: a session that spans a clock change<br>08.60 Ambient focus: the scene's pack removed during a session<br>08.61 Ambient focus: the first time a scene is played<br>08.66 Ambient focus: a session on a watch or a very small screen<br>08.69 Ambient focus: the first launch of the app<br>08.98 Ambient focus: a break that runs long |  |
| `packages/core/src/forms/approval.ts` | `14-forms-sites-automations/37-an-approval-step-for-responses.md` | 14.37 An approval step for responses |  |
| `packages/core/src/forms/blocks.ts` | `14-forms-sites-automations/59-text-and-image-blocks-between-questions.md` | 14.59 Text and image blocks between questions | same file name at: `packages/core/src/content/blocks.ts`<br>`packages/core/src/planner/blocks.ts` |
| `packages/core/src/forms/digest.ts` | `14-forms-sites-automations/56-a-daily-digest-of-responses.md` | 14.56 A daily digest of responses | same file name at: `apps/server/src/digest.ts`<br>`packages/core/src/capture/digest.ts` |
| `packages/core/src/forms/duplicate-field.ts` | `14-forms-sites-automations/67-duplicating-a-question.md` | 14.67 Duplicating a question |  |
| `packages/core/src/forms/editor.ts` | `14-forms-sites-automations/87-moving-a-question.md`<br>`14-forms-sites-automations/92-an-internal-note-on-a-field.md` | 14.87 Moving a question<br>14.92 An internal note on a field | same file name at: `packages/core/src/ink/editor.ts` |
| `packages/core/src/forms/fields/choice-other.ts` | `14-forms-sites-automations/53-an-other-option-with-free-text.md` | 14.53 An "Other" option with free text |  |
| `packages/core/src/forms/fields/image-choice.ts` | `14-forms-sites-automations/54-an-image-choice-field.md` | 14.54 An image choice field |  |
| `packages/core/src/forms/fields/location.ts` | `14-forms-sites-automations/49-a-location-field.md` | 14.49 A location field |  |
| `packages/core/src/forms/fields/matrix.ts` | `14-forms-sites-automations/60-a-matrix-question.md` | 14.60 A matrix question | same file name at: `packages/core/src/tasks/matrix.ts` |
| `packages/core/src/forms/fields/ranking.ts` | `14-forms-sites-automations/48-a-ranking-question-field.md` | 14.48 A ranking question field |  |
| `packages/core/src/forms/fields/signature.ts` | `14-forms-sites-automations/61-a-signature-field.md` | 14.61 A signature field | same file name at: `packages/core/src/template-package/signature.ts` |
| `packages/core/src/forms/kiosk.ts` | `14-forms-sites-automations/34-kiosk-mode-for-in-person-responses.md` | 14.34 Kiosk mode for in-person responses |  |
| `packages/core/src/forms/live-results.ts` | `14-forms-sites-automations/46-a-live-results-page-for-a-form.md` | 14.46 A live results page for a form |  |
| `packages/core/src/forms/lookup.ts` | `14-forms-sites-automations/52-a-respondents-submission-lookup.md` | 14.52 A respondent's submission lookup | same file name at: `packages/core/src/reading/lookup.ts`<br>`packages/core/src/terms/lookup.ts` |
| `packages/core/src/forms/ownership.ts` | `14-forms-sites-automations/44-form-ownership-and-moving-a-form.md` | 14.44 Form ownership and moving a form | same file name at: `packages/core/src/workspace/ownership.ts` |
| `packages/core/src/forms/pagination.ts` | `14-forms-sites-automations/38-paginating-a-long-form.md` | 14.38 Paginating a long form |  |
| `packages/core/src/forms/piping.ts` | `14-forms-sites-automations/55-answer-piping-into-later-questions.md` | 14.55 Answer piping into later questions |  |
| `packages/core/src/forms/print-blank.ts` | `14-forms-sites-automations/39-printing-a-blank-form.md` | 14.39 Printing a blank form |  |
| `packages/core/src/forms/response-search.ts` | `14-forms-sites-automations/36-searching-responses.md` | 14.36 Searching responses |  |
| `packages/core/src/forms/responses.ts` | `11-permissions-security/69-permissions-on-a-form-and-its-answers.md` | 11.69 Permissions on a form and its answers |  |
| `packages/core/src/forms/scoring.ts` | `14-forms-sites-automations/33-a-scored-form-with-an-answer-key.md` | 14.33 A scored form with an answer key | same file name at: `packages/core/src/exam-profiles/scoring.ts`<br>`packages/core/src/exam-sim/scoring.ts` |
| `packages/core/src/forms/sheets-sync.ts` | `14-forms-sites-automations/57-syncing-responses-to-a-spreadsheet.md` | 14.57 Syncing responses to a spreadsheet |  |
| `packages/core/src/forms/submit.ts` | `14-forms-sites-automations/77-limiting-one-response-per-respondent.md`<br>`14-forms-sites-automations/78-a-test-response-that-never-pollutes-the-inbox.md`<br>`14-forms-sites-automations/81-spam-protection-on-a-public-form.md` | 14.77 Limiting one response per respondent<br>14.78 A test response that never pollutes the inbox<br>14.81 Spam protection on a public form | same file name at: `packages/core/src/assignments/submit.ts`<br>`packages/core/src/reviews/submit.ts` |
| `packages/core/src/forms/time-slot.ts` | `14-forms-sites-automations/35-a-time-slot-field.md` | 14.35 A time-slot field |  |
| `packages/core/src/forms/upload-field.ts` | `14-forms-sites-automations/43-a-file-upload-field.md` | 14.43 A file-upload field |  |
| `packages/core/src/glance/evidence.ts` | `16-mobile-native-accessibility/37-glance-surfaces-and-wearables.md` | 16.37 Glance surfaces and wearables | same file name at: `packages/core/src/interference/evidence.ts` |
| `packages/core/src/glance/lock-screen.ts` | `16-mobile-native-accessibility/37-glance-surfaces-and-wearables.md` | 16.37 Glance surfaces and wearables |  |
| `packages/core/src/glance/minimize.ts` | `16-mobile-native-accessibility/37-glance-surfaces-and-wearables.md` | 16.37 Glance surfaces and wearables |  |
| `packages/core/src/global/actions.ts` | `16-mobile-native-accessibility/62-global-shortcuts-and-voice.md` | 16.62 Global actions and voice control | same file name at: `packages/core/src/automations/actions.ts`<br>`packages/core/src/moderation/actions.ts` |
| `packages/core/src/global/compat.ts` | `16-mobile-native-accessibility/62-global-shortcuts-and-voice.md` | 16.62 Global actions and voice control |  |
| `packages/core/src/global/hotkey.ts` | `16-mobile-native-accessibility/62-global-shortcuts-and-voice.md` | 16.62 Global actions and voice control |  |
| `packages/core/src/guide/a11y-onboarding.ts` | `16-mobile-native-accessibility/48-guidance-tutorials-and-help.md` | 16.48 Guidance, tutorials and help |  |
| `packages/core/src/guide/help-center.ts` | `16-mobile-native-accessibility/48-guidance-tutorials-and-help.md` | 16.48 Guidance, tutorials and help |  |
| `packages/core/src/guide/hints.ts` | `16-mobile-native-accessibility/48-guidance-tutorials-and-help.md` | 16.48 Guidance, tutorials and help | same file name at: `packages/core/src/firstread/hints.ts` |
| `packages/core/src/highlights/a11y.ts` | `09-collab-sync-ai/95-personal-highlights-in-shared-pages.md` | 09.95 Personal highlights in shared pages | same file name at: `packages/core/src/a11y.ts`<br>`packages/core/src/confirm/a11y.ts` |
| `packages/core/src/highlights/list.ts` | `09-collab-sync-ai/95-personal-highlights-in-shared-pages.md` | 09.95 Personal highlights in shared pages | same file name at: `packages/core/src/convert/list.ts`<br>`packages/core/src/terms/list.ts` |
| `packages/core/src/highlights/model.ts` | `09-collab-sync-ai/95-personal-highlights-in-shared-pages.md` | 09.95 Personal highlights in shared pages |  |
| `packages/core/src/history/assisted-export.ts` | `12-history-sync/77-history-of-assisted-changes.md` | 12.77 History of assisted changes |  |
| `packages/core/src/history/assisted-filter.ts` | `12-history-sync/77-history-of-assisted-changes.md` | 12.77 History of assisted changes |  |
| `packages/core/src/history/assisted-sync.ts` | `12-history-sync/77-history-of-assisted-changes.md` | 12.77 History of assisted changes |  |
| `packages/core/src/history/room-totals.ts` | `12-history-sync/81-history-of-room-visits.md` | 12.81 History of room visits |  |
| `packages/core/src/history/room-visit-delete.ts` | `12-history-sync/81-history-of-room-visits.md` | 12.81 History of room visits |  |
| `packages/core/src/history/room-visit-retention.ts` | `12-history-sync/81-history-of-room-visits.md` | 12.81 History of room visits |  |
| `packages/core/src/host-policy.ts` | `11-permissions-security/10-policy-interactions.md` | 11.10 Policy interactions | same file name at: `packages/core/src/share-channels/host-policy.ts` |
| `packages/core/src/import/enex.ts` | `04-pages-workspace/27-import-from-other-tools.md` | 04.27 Import from other note tools |  |
| `packages/core/src/import/logseq.ts` | `04-pages-workspace/27-import-from-other-tools.md` | 04.27 Import from other note tools |  |
| `packages/core/src/import/vault-job.ts` | `05-linking-knowledge/83-frontmatter-daily-view-import-detail.md` | 05.83 State and error detail for frontmatter, daily notes, page views and vault import |  |
| `packages/core/src/import/vault-links.ts` | `05-linking-knowledge/83-frontmatter-daily-view-import-detail.md` | 05.83 State and error detail for frontmatter, daily notes, page views and vault import |  |
| `packages/core/src/ink/audio-cost.ts` | `18-reading-annotation-ink/38-audio-synced-notes.md` | 18.38 Audio synced notes |  |
| `packages/core/src/ink/audio-edit.ts` | `18-reading-annotation-ink/38-audio-synced-notes.md` | 18.38 Audio synced notes |  |
| `packages/core/src/ink/audio-export.ts` | `18-reading-annotation-ink/38-audio-synced-notes.md` | 18.38 Audio synced notes |  |
| `packages/core/src/ink/covers.ts` | `18-reading-annotation-ink/34-page-management-and-notebooks.md` | 18.34 Page management and notebooks | same file name at: `packages/core/src/shelf/covers.ts` |
| `packages/core/src/ink/insert-pages.ts` | `18-reading-annotation-ink/34-page-management-and-notebooks.md` | 18.34 Page management and notebooks |  |
| `packages/core/src/ink/notebook-export.ts` | `18-reading-annotation-ink/34-page-management-and-notebooks.md` | 18.34 Page management and notebooks |  |
| `packages/core/src/input/dnd.ts` | `16-mobile-native-accessibility/41-keyboards-ime-and-text-input.md` | 16.41 Keyboards, IME and text input | same file name at: `packages/core/src/notifications/dnd.ts` |
| `packages/core/src/input/emoji.ts` | `16-mobile-native-accessibility/41-keyboards-ime-and-text-input.md` | 16.41 Keyboards, IME and text input |  |
| `packages/core/src/input/ime.ts` | `16-mobile-native-accessibility/41-keyboards-ime-and-text-input.md` | 16.41 Keyboards, IME and text input | same file name at: `packages/core/src/platform-input/ime.ts` |
| `packages/core/src/jobs/workspace-merge.ts` | `11-permissions-security/43-merging-and-splitting-workspaces.md` | 11.43 Merging and splitting workspaces |  |
| `packages/core/src/journal/calendar.ts` | `17-capture/56-narrative-captures-and-journaling.md` | 17.56 Journal and daily note captures | same file name at: `packages/core/src/databases/calendar.ts`<br>`packages/core/src/study-calendar/calendar.ts` |
| `packages/core/src/journal/daily.ts` | `17-capture/56-narrative-captures-and-journaling.md` | 17.56 Journal and daily note captures | same file name at: `packages/core/src/pages/daily.ts` |
| `packages/core/src/journal/export.ts` | `17-capture/56-narrative-captures-and-journaling.md` | 17.56 Journal and daily note captures | same file name at: `packages/core/src/annotations/export.ts`<br>`packages/core/src/arena/export.ts` |
| `packages/core/src/knowledge-graph/access.ts` | `05-linking-knowledge/27-links-and-sharing-rules.md` | 05.27 Links and sharing rules | same file name at: `apps/web/src/server/handlers/nearby/access.ts`<br>`packages/core/src/designer/access.ts` |
| `packages/core/src/knowledge-graph/cap.ts` | `05-linking-knowledge/60-error-states-graph-data-contract.md` | 05.60 Error and state detail for the graph data contract |  |
| `packages/core/src/knowledge-graph/cross-workspace.ts` | `05-linking-knowledge/31-cross-workspace-links.md` | 05.31 Cross workspace links |  |
| `packages/core/src/knowledge-graph/edge-validate.ts` | `05-linking-knowledge/60-error-states-graph-data-contract.md` | 05.60 Error and state detail for the graph data contract |  |
| `packages/core/src/knowledge-graph/export-filter.ts` | `05-linking-knowledge/53-graph-export.md` | 05.53 Graph export | same file name at: `apps/web/src/server/handlers/backup/export-filter.ts` |
| `packages/core/src/knowledge-graph/export-limits.ts` | `05-linking-knowledge/53-graph-export.md` | 05.53 Graph export |  |
| `packages/core/src/knowledge-graph/spaces.ts` | `05-linking-knowledge/56-cross-space-links.md` | 05.56 Links across spaces in one workspace |  |
| `packages/core/src/knowledge-graph/tag-groups.ts` | `05-linking-knowledge/32-tag-and-graph-bridges.md` | 05.32 Tag and graph bridges |  |
| `packages/core/src/knowledge-graph/tag-nodes.ts` | `05-linking-knowledge/32-tag-and-graph-bridges.md` | 05.32 Tag and graph bridges |  |
| `packages/core/src/knowledge-space/audit.ts` | `05-linking-knowledge/70-error-states-assessment-fringe-audit-kst-decks.md` | 05.70 Error and state detail for adaptive assessment, fringes, structure audit and calibrated decks | same file name at: `packages/core/src/admin-export/audit.ts`<br>`packages/core/src/capture/access/audit.ts` |
| `packages/core/src/knowledge-space/deck-generate.ts` | `05-linking-knowledge/70-error-states-assessment-fringe-audit-kst-decks.md` | 05.70 Error and state detail for adaptive assessment, fringes, structure audit and calibrated decks |  |
| `packages/core/src/knowledge/attachment-export.ts` | `05-linking-knowledge/48-attachment-links.md` | 05.48 Links to attachments and files |  |
| `packages/core/src/knowledge/attachment-refs.ts` | `05-linking-knowledge/48-attachment-links.md` | 05.48 Links to attachments and files |  |
| `packages/core/src/knowledge/audience.ts` | `05-linking-knowledge/56-cross-space-links.md` | 05.56 Links across spaces in one workspace | same file name at: `packages/core/src/share-channels/audience.ts` |
| `packages/core/src/knowledge/card-convert-bulk.ts` | `05-linking-knowledge/54-canvas-to-notes.md` | 05.54 Canvas cards to notes |  |
| `packages/core/src/knowledge/card-convert.ts` | `05-linking-knowledge/54-canvas-to-notes.md` | 05.54 Canvas cards to notes |  |
| `packages/core/src/knowledge/daily-key.ts` | `05-linking-knowledge/83-frontmatter-daily-view-import-detail.md` | 05.83 State and error detail for frontmatter, daily notes, page views and vault import |  |
| `packages/core/src/knowledge/file-delete.ts` | `05-linking-knowledge/48-attachment-links.md` | 05.48 Links to attachments and files |  |
| `packages/core/src/knowledge/publish-links.ts` | `05-linking-knowledge/56-cross-space-links.md` | 05.56 Links across spaces in one workspace |  |
| `packages/core/src/language/errors.ts` | `16-mobile-native-accessibility/60-terminology-and-plain-language.md` | 16.60 Plain language and terminology | same file name at: `apps/web/src/server/handlers/errors.ts`<br>`packages/core/src/collaborative/errors.ts` |
| `packages/core/src/language/formats.ts` | `16-mobile-native-accessibility/60-terminology-and-plain-language.md` | 16.60 Plain language and terminology |  |
| `packages/core/src/language/glossary.ts` | `16-mobile-native-accessibility/60-terminology-and-plain-language.md` | 16.60 Plain language and terminology | same file name at: `packages/core/src/reading/glossary.ts` |
| `packages/core/src/layout/evidence.ts` | `16-mobile-native-accessibility/22-tablet-foldable-and-multiwindow-layout.md` | 16.22 Tablet, foldable and multi window layout | same file name at: `packages/core/src/interference/evidence.ts` |
| `packages/core/src/layout/input-mix.ts` | `16-mobile-native-accessibility/22-tablet-foldable-and-multiwindow-layout.md` | 16.22 Tablet, foldable and multi window layout |  |
| `packages/core/src/layout/multiwindow.ts` | `16-mobile-native-accessibility/22-tablet-foldable-and-multiwindow-layout.md` | 16.22 Tablet, foldable and multi window layout |  |
| `packages/core/src/limits/index.ts` | `04-pages-workspace/42-workspace-usage-and-limits-panel.md` | 04.42 Workspace usage and limits panel |  |
| `packages/core/src/links/accept-batch.ts` | `05-linking-knowledge/77-error-states-suggestions-mentions-exclusions.md` | 05.77 Error and state detail for link suggestions, accept and undo, mention detection, conversion and exclusions |  |
| `packages/core/src/links/accept.ts` | `05-linking-knowledge/77-error-states-suggestions-mentions-exclusions.md` | 05.77 Error and state detail for link suggestions, accept and undo, mention detection, conversion and exclusions | same file name at: `packages/core/src/exam-prep/accept.ts`<br>`packages/core/src/workspace/accept.ts` |
| `packages/core/src/links/alias-audit.ts` | `05-linking-knowledge/80-error-states-display-unresolved-repair-counts.md` | 05.80 State and error detail for display text, unresolved links, link repair and body counts |  |
| `packages/core/src/links/backlink-access.ts` | `05-linking-knowledge/27-links-and-sharing-rules.md` | 05.27 Links and sharing rules |  |
| `packages/core/src/links/block-copy.ts` | `05-linking-knowledge/79-error-states-context-relations-block-heading-links.md` | 05.79 State and error detail for link context, typed relations, block links and heading links |  |
| `packages/core/src/links/block-counts.ts` | `05-linking-knowledge/80-error-states-display-unresolved-repair-counts.md` | 05.80 State and error detail for display text, unresolved links, link repair and body counts |  |
| `packages/core/src/links/block-open.ts` | `05-linking-knowledge/79-error-states-context-relations-block-heading-links.md` | 05.79 State and error detail for link context, typed relations, block links and heading links |  |
| `packages/core/src/links/card-staleness.ts` | `05-linking-knowledge/33-link-based-card-generation.md` | 05.33 Link based card generation rules |  |
| `packages/core/src/links/compute-budget.ts` | `05-linking-knowledge/78-error-states-analytics-limits-export-a11y-link-types.md` | 05.78 Error and state detail for analytics limits, analytics export, analytics accessibility and link types |  |
| `packages/core/src/links/context-export.ts` | `05-linking-knowledge/79-error-states-context-relations-block-heading-links.md` | 05.79 State and error detail for link context, typed relations, block links and heading links |  |
| `packages/core/src/links/count-setting.ts` | `05-linking-knowledge/80-error-states-display-unresolved-repair-counts.md` | 05.80 State and error detail for display text, unresolved links, link repair and body counts |  |
| `packages/core/src/links/cross-access.ts` | `05-linking-knowledge/31-cross-workspace-links.md` | 05.31 Cross workspace links |  |
| `packages/core/src/links/deep.ts` | `09-collab-sync-ai/81-deep-links-and-qr-codes.md` | 09.81 Deep links and QR codes for shared items |  |
| `packages/core/src/links/lifecycle.ts` | `09-collab-sync-ai/81-deep-links-and-qr-codes.md` | 09.81 Deep links and QR codes for shared items | same file name at: `packages/core/src/courses/lifecycle.ts`<br>`packages/core/src/exam-profiles/lifecycle.ts` |
| `packages/core/src/links/open.ts` | `09-collab-sync-ai/81-deep-links-and-qr-codes.md` | 09.81 Deep links and QR codes for shared items | same file name at: `packages/core/src/firstread/open.ts` |
| `packages/core/src/local-sync/auto-sync.ts` | `26-local-sync-device-discovery/52-settings-failure-modes.md` | 26. Local sync: settings failure modes |  |
| `packages/core/src/local-sync/connect.ts` | `26-local-sync-device-discovery/70-multihoming-edge.md` | 26. Local sync: multihoming and coexistence edge cases |  |
| `packages/core/src/local-sync/coordinator.ts` | `26-local-sync-device-discovery/75-lan-cloud-interaction-edge.md`<br>`26-local-sync-device-discovery/81-background-limits-edge.md` | 26. Local sync: LAN and cloud interaction edge cases<br>26. Local sync: background limits edge cases |  |
| `packages/core/src/local-sync/devices.ts` | `26-local-sync-device-discovery/49-discovery-scale-edge.md` | 26. Local sync: discovery at scale |  |
| `packages/core/src/local-sync/discovery.ts` | `26-local-sync-device-discovery/46-nat-and-firewall.md`<br>`26-local-sync-device-discovery/49-discovery-scale-edge.md`<br>`26-local-sync-device-discovery/67-apple-discovery-edge.md`<br>`26-local-sync-device-discovery/70-multihoming-edge.md`<br>`26-local-sync-device-discovery/75-lan-cloud-interaction-edge.md`<br>`26-local-sync-device-discovery/78-service-naming-edge.md`<br>`26-local-sync-device-discovery/79-mdns-hygiene-edge.md` | 26. Local sync: NAT, firewall and network segmentation<br>26. Local sync: discovery at scale<br>26. Local sync: Apple discovery edge cases<br>26. Local sync: multihoming and coexistence edge cases<br>26. Local sync: LAN and cloud interaction edge cases<br>26. Local sync: service naming and standby edge cases<br>26. Local sync: mDNS hygiene edge cases |  |
| `packages/core/src/local-sync/manual.ts` | `26-local-sync-device-discovery/56-manual-connect-edge.md` | 26. Local sync: manual connect edge cases | same file name at: `packages/core/src/ai/manual.ts` |
| `packages/core/src/local-sync/merge.ts` | `26-local-sync-device-discovery/72-merge-rules-edge.md` | 26. Local sync: merge rules edge cases | same file name at: `packages/core/src/capture/merge.ts`<br>`packages/core/src/curriculum/authoring/merge.ts` |
| `packages/core/src/local-sync/one-shot.ts` | `26-local-sync-device-discovery/34-one-shot-receive.md` | 26. Local sync: one-shot receive without pairing |  |
| `packages/core/src/local-sync/oneshot.ts` | `26-local-sync-device-discovery/57-one-shot-receive-edge.md` | 26. Local sync: one-shot receive edge cases |  |
| `packages/core/src/local-sync/reachability.ts` | `26-local-sync-device-discovery/46-nat-and-firewall.md`<br>`26-local-sync-device-discovery/67-apple-discovery-edge.md`<br>`26-local-sync-device-discovery/69-poor-networks-edge.md`<br>`26-local-sync-device-discovery/70-multihoming-edge.md` | 26. Local sync: NAT, firewall and network segmentation<br>26. Local sync: Apple discovery edge cases<br>26. Local sync: poor-network edge cases<br>26. Local sync: multihoming and coexistence edge cases | same file name at: `apps/web/src/lib/reachability.ts` |
| `packages/core/src/local-sync/storage.ts` | `26-local-sync-device-discovery/80-storage-pressure-edge.md` | 26. Local sync: storage pressure edge cases | same file name at: `apps/web/src/platform/storage.ts`<br>`apps/web/src/server/storage.ts` |
| `packages/core/src/local-sync/telemetry.ts` | `26-local-sync-device-discovery/53-observability-failure-modes.md` | 26. Local sync: observability failure modes | same file name at: `apps/web/src/lib/telemetry.ts`<br>`apps/worker/src/telemetry.ts` |
| `packages/core/src/local-sync/testing.ts` | `26-local-sync-device-discovery/69-poor-networks-edge.md`<br>`26-local-sync-device-discovery/83-release-testing-edge.md` | 26. Local sync: poor-network edge cases<br>26. Local sync: release testing edge cases |  |
| `packages/core/src/local-sync/tls.ts` | `26-local-sync-device-discovery/46-nat-and-firewall.md`<br>`26-local-sync-device-discovery/56-manual-connect-edge.md`<br>`26-local-sync-device-discovery/64-lan-server-lifecycle-edge.md` | 26. Local sync: NAT, firewall and network segmentation<br>26. Local sync: manual connect edge cases<br>26. Local sync: LAN server lifecycle edge cases |  |
| `packages/core/src/local-sync/transfer.ts` | `26-local-sync-device-discovery/69-poor-networks-edge.md`<br>`26-local-sync-device-discovery/71-wire-format-edge.md`<br>`26-local-sync-device-discovery/80-storage-pressure-edge.md` | 26. Local sync: poor-network edge cases<br>26. Local sync: wire format edge cases<br>26. Local sync: storage pressure edge cases | same file name at: `packages/core/src/context-variability/transfer.ts`<br>`packages/core/src/leagues/transfer.ts` |
| `packages/core/src/local-sync/transport.ts` | `26-local-sync-device-discovery/67-apple-discovery-edge.md`<br>`26-local-sync-device-discovery/80-storage-pressure-edge.md` | 26. Local sync: Apple discovery edge cases<br>26. Local sync: storage pressure edge cases | same file name at: `apps/web/src/lib/transport.ts`<br>`packages/core/src/ai/transport.ts` |
| `packages/core/src/local-sync/wire.ts` | `26-local-sync-device-discovery/71-wire-format-edge.md` | 26. Local sync: wire format edge cases | same file name at: `packages/core/src/discovery/wire.ts` |
| `packages/core/src/math/a11y.ts` | `09-collab-sync-ai/90-math-in-shared-content.md` | 09.90 Math in shared content | same file name at: `packages/core/src/a11y.ts`<br>`packages/core/src/confirm/a11y.ts` |
| `packages/core/src/math/cards.ts` | `09-collab-sync-ai/90-math-in-shared-content.md` | 09.90 Math in shared content | same file name at: `apps/mcp/src/tools/cards.ts`<br>`packages/core/src/cards.ts` |
| `packages/core/src/math/concurrent.ts` | `09-collab-sync-ai/90-math-in-shared-content.md` | 09.90 Math in shared content |  |
| `packages/core/src/media/camera-aids.ts` | `16-mobile-native-accessibility/47-camera-microphone-and-media-devices.md` | 16.47 Camera, microphone and media devices |  |
| `packages/core/src/media/denied.ts` | `16-mobile-native-accessibility/47-camera-microphone-and-media-devices.md` | 16.47 Camera, microphone and media devices |  |
| `packages/core/src/media/devices.ts` | `16-mobile-native-accessibility/47-camera-microphone-and-media-devices.md` | 16.47 Camera, microphone and media devices |  |
| `packages/core/src/meetings/recording.ts` | `11-permissions-security/56-recordings-and-transcripts.md` | 11.56 Recordings and transcripts | same file name at: `packages/core/src/private-vault/recording.ts` |
| `packages/core/src/meetings/transcript.ts` | `11-permissions-security/56-recordings-and-transcripts.md` | 11.56 Recordings and transcripts | same file name at: `apps/web/src/server/handlers/ai/feynman/grade/transcript.ts` |
| `packages/core/src/members/end-actions.ts` | `09-collab-sync-ai/76-time-limited-membership.md` | 09.76 Time-limited membership |  |
| `packages/core/src/members/end-apply.ts` | `09-collab-sync-ai/76-time-limited-membership.md` | 09.76 Time-limited membership |  |
| `packages/core/src/members/end-bulk.ts` | `09-collab-sync-ai/76-time-limited-membership.md` | 09.76 Time-limited membership |  |
| `packages/core/src/mentions/notify.ts` | `04-pages-workspace/47-person-mentions.md` | 04.47 Person mentions in pages | same file name at: `packages/core/src/deletion/notify.ts`<br>`packages/core/src/forms/notify.ts` |
| `packages/core/src/mydata/format.ts` | `09-collab-sync-ai/86-member-data-requests.md` | 09.86 A member's request for their data in a workspace | same file name at: `apps/web/src/lib/format.ts` |
| `packages/core/src/mydata/limits.ts` | `09-collab-sync-ai/86-member-data-requests.md` | 09.86 A member's request for their data in a workspace | same file name at: `packages/core/src/assignments/limits.ts`<br>`packages/core/src/automations/limits.ts` |
| `packages/core/src/mydata/name-policy.ts` | `09-collab-sync-ai/86-member-data-requests.md` | 09.86 A member's request for their data in a workspace |  |
| `packages/core/src/nav/context-menus.ts` | `16-mobile-native-accessibility/38-navigation-chrome-and-home.md` | 16.38 Navigation chrome and home |  |
| `packages/core/src/nav/evidence.ts` | `16-mobile-native-accessibility/38-navigation-chrome-and-home.md` | 16.38 Navigation chrome and home | same file name at: `packages/core/src/interference/evidence.ts` |
| `packages/core/src/nav/home.ts` | `16-mobile-native-accessibility/38-navigation-chrome-and-home.md` | 16.38 Navigation chrome and home | same file name at: `packages/core/src/discover/home.ts`<br>`packages/core/src/pages/home.ts` |
| `packages/core/src/notifications/access.ts` | `11-permissions-security/14-notifications-and-message-surfaces.md`<br>`11-permissions-security/25-digests-vs-access-changes.md` | 11.14 Notifications and message surfaces<br>11.25 Digests versus access changes | same file name at: `apps/web/src/server/handlers/nearby/access.ts`<br>`packages/core/src/designer/access.ts` |
| `packages/core/src/notifications/delivery.ts` | `11-permissions-security/14-notifications-and-message-surfaces.md` | 11.14 Notifications and message surfaces | same file name at: `packages/core/src/platform-notifications/delivery.ts`<br>`packages/core/src/platform-server/delivery.ts` |
| `packages/core/src/notifications/digest.ts` | `11-permissions-security/25-digests-vs-access-changes.md` | 11.25 Digests versus access changes | same file name at: `apps/server/src/digest.ts`<br>`packages/core/src/capture/digest.ts` |
| `packages/core/src/notifications/email.ts` | `11-permissions-security/14-notifications-and-message-surfaces.md` | 11.14 Notifications and message surfaces |  |
| `packages/core/src/notifications/prefs.ts` | `11-permissions-security/25-digests-vs-access-changes.md` | 11.25 Digests versus access changes | same file name at: `packages/core/src/tips/prefs.ts` |
| `packages/core/src/notify/order.ts` | `09-collab-sync-ai/113-snooze-notifications.md` | 09.113 Snooze notifications | same file name at: `packages/core/src/blocks/order.ts`<br>`packages/core/src/tasks/order.ts` |
| `packages/core/src/notify/page-snooze.ts` | `09-collab-sync-ai/113-snooze-notifications.md` | 09.113 Snooze notifications |  |
| `packages/core/src/notify/snooze-list.ts` | `09-collab-sync-ai/113-snooze-notifications.md` | 09.113 Snooze notifications |  |
| `packages/core/src/ops/incidents.ts` | `15-plans-admin-export/11-operator-runbooks-and-incidents.md` | 15.11 Operator runbooks and incident response | same file name at: `packages/core/src/privacy/incidents.ts` |
| `packages/core/src/ops/notice.ts` | `15-plans-admin-export/11-operator-runbooks-and-incidents.md` | 15.11 Operator runbooks and incident response | same file name at: `packages/core/src/plans/notice.ts` |
| `packages/core/src/packets/annotations.ts` | `18-reading-annotation-ink/64-packets-and-course-readers.md` | 18.64 Course packets | same file name at: `packages/core/src/settings/annotations.ts`<br>`packages/db/src/repos/annotations.ts` |
| `packages/core/src/packets/export.ts` | `18-reading-annotation-ink/64-packets-and-course-readers.md` | 18.64 Course packets | same file name at: `packages/core/src/annotations/export.ts`<br>`packages/core/src/arena/export.ts` |
| `packages/core/src/packets/progress.ts` | `18-reading-annotation-ink/64-packets-and-course-readers.md` | 18.64 Course packets | same file name at: `packages/core/src/curriculum/progress.ts`<br>`packages/core/src/lists/progress.ts` |
| `packages/core/src/pages/admin-purge.ts` | `04-pages-workspace/51-admin-trash.md` | 04.51 Admin view of workspace trash |  |
| `packages/core/src/pages/admin-restore.ts` | `04-pages-workspace/51-admin-trash.md` | 04.51 Admin view of workspace trash |  |
| `packages/core/src/pages/aliases.ts` | `04-pages-workspace/79-create-detail-period-slug-source-limits.md` | 04.79 State and error detail for period pages, slugs, row and card pages, and create limits | same file name at: `packages/core/src/links/aliases.ts` |
| `packages/core/src/pages/bulk-move.ts` | `04-pages-workspace/31-multi-select-and-bulk-tree-actions.md` | 04.31 Multi select and bulk actions in the page tree |  |
| `packages/core/src/pages/change-batches.ts` | `04-pages-workspace/57-large-page-safeguards.md` | 04.57 Large page safeguards |  |
| `packages/core/src/pages/compact-scope.ts` | `04-pages-workspace/93-reading-position-display-scope-density-print-detail.md` | 04.93 State and error detail for reading position, display scope, density and print parity |  |
| `packages/core/src/pages/cover-asset.ts` | `04-pages-workspace/80-create-offline-states-a11y-cover-detail.md` | 04.80 State and error detail for offline create, create states, creation accessibility and page cover |  |
| `packages/core/src/pages/db-convert.ts` | `04-pages-workspace/74-error-states-inline-db-linked-views-row-pages.md` | 04.74 Error and state detail for inline databases, linked views and row pages |  |
| `packages/core/src/pages/display-reset-all.ts` | `04-pages-workspace/94-display-reset-a11y-template-grammar-save-detail.md` | 04.94 State and error detail for display defaults and reset, display accessibility, template placeholders and saving a template |  |
| `packages/core/src/pages/duplicate-hint.ts` | `04-pages-workspace/79-create-detail-period-slug-source-limits.md` | 04.79 State and error detail for period pages, slugs, row and card pages, and create limits |  |
| `packages/core/src/pages/font-fallback.ts` | `04-pages-workspace/92-display-width-typography-measure-header-detail.md` | 04.92 State and error detail for page width, typography, measure and spacing, and the sticky header |  |
| `packages/core/src/pages/import-split.ts` | `04-pages-workspace/57-large-page-safeguards.md` | 04.57 Large page safeguards |  |
| `packages/core/src/pages/limit-states.ts` | `04-pages-workspace/79-create-detail-period-slug-source-limits.md` | 04.79 State and error detail for period pages, slugs, row and card pages, and create limits |  |
| `packages/core/src/pages/move-limits.ts` | `04-pages-workspace/55-moving-pages-between-spaces.md` | 04.55 Moving pages between spaces |  |
| `packages/core/src/pages/move-links.ts` | `04-pages-workspace/55-moving-pages-between-spaces.md` | 04.55 Moving pages between spaces |  |
| `packages/core/src/pages/move-perms.ts` | `04-pages-workspace/55-moving-pages-between-spaces.md` | 04.55 Moving pages between spaces |  |
| `packages/core/src/pages/replace-limits.ts` | `04-pages-workspace/53-find-and-replace.md` | 04.53 Find and replace across pages |  |
| `packages/core/src/pages/replace-match.ts` | `04-pages-workspace/53-find-and-replace.md` | 04.53 Find and replace across pages |  |
| `packages/core/src/pairs/chat.ts` | `09-collab-sync-ai/65-study-pairs.md` | 09.65 Study pairs |  |
| `packages/core/src/pairs/membership.ts` | `09-collab-sync-ai/65-study-pairs.md` | 09.65 Study pairs | same file name at: `packages/core/src/focus/partner/membership.ts`<br>`packages/core/src/groups/membership.ts` |
| `packages/core/src/pairs/model.ts` | `09-collab-sync-ai/65-study-pairs.md` | 09.65 Study pairs |  |
| `packages/core/src/pdf/form-autofill.ts` | `18-reading-annotation-ink/11-pdf-forms.md` | 18.11 PDF forms and fillable fields |  |
| `packages/core/src/pdf/form-export.ts` | `18-reading-annotation-ink/11-pdf-forms.md` | 18.11 PDF forms and fillable fields |  |
| `packages/core/src/permissions/account-delete.ts` | `11-permissions-security/47-deleting-a-workspace-and-its-data.md` | 11.47 Deleting a workspace and its data |  |
| `packages/core/src/permissions/approvals.ts` | `11-permissions-security/61-when-two-owners-disagree.md` | 11.61 When two owners disagree | same file name at: `packages/core/src/collaboration/approvals.ts` |
| `packages/core/src/permissions/attendance.ts` | `11-permissions-security/135-attendance-and-check-in-records.md` | 11.135 Attendance and check in records | same file name at: `packages/core/src/tutoring/attendance.ts` |
| `packages/core/src/permissions/audit-events.ts` | `11-permissions-security/60-getting-back-in-after-losing-a-phone.md` | 11.60 Getting back in after losing a phone |  |
| `packages/core/src/permissions/audit-read.ts` | `11-permissions-security/110-who-may-read-the-record-of-permission-changes.md` | 11.110 Who may read the record of permission changes |  |
| `packages/core/src/permissions/audit.ts` | `11-permissions-security/43-merging-and-splitting-workspaces.md`<br>`11-permissions-security/46-two-people-for-the-sharpest-actions.md`<br>`11-permissions-security/49-trusted-domains.md` | 11.43 Merging and splitting workspaces<br>11.46 Two people for the sharpest actions<br>11.49 Trusted domains and joining by email | same file name at: `packages/core/src/admin-export/audit.ts`<br>`packages/core/src/capture/access/audit.ts` |
| `packages/core/src/permissions/bulk.ts` | `11-permissions-security/128-actions-done-to-many-items-at-once.md` | 11.128 Actions done to many items at once | same file name at: `packages/core/src/browser/bulk.ts`<br>`packages/core/src/capture/bulk.ts` |
| `packages/core/src/permissions/canvas.ts` | `11-permissions-security/118-a-whiteboard-shared-by-a-group.md` | 11.118 A whiteboard shared by a group | same file name at: `packages/db/src/repos/canvas.ts` |
| `packages/core/src/permissions/deal-room.ts` | `11-permissions-security/63-permissions-when-a-workspace-changes-hands.md` | 11.63 Permissions when a workspace changes hands |  |
| `packages/core/src/permissions/denial-visibility.ts` | `11-permissions-security/57-who-can-see-that-someone-was-denied.md` | 11.57 Who can see that someone was denied |  |
| `packages/core/src/permissions/deny.ts` | `04-pages-workspace/60-error-states-share-publish.md` | 04.60 Error and state detail for sharing and publishing |  |
| `packages/core/src/permissions/directory.ts` | `11-permissions-security/116-the-list-of-members-and-who-can-browse-it.md` | 11.116 The list of members and who can browse it | same file name at: `packages/core/src/blueprint/directory.ts` |
| `packages/core/src/permissions/domain-disputes.ts` | `11-permissions-security/49-trusted-domains.md` | 11.49 Trusted domains and joining by email |  |
| `packages/core/src/permissions/dry-run.ts` | `11-permissions-security/28-access-simulation-and-explanations.md` | 11.28 Explaining access and simulating it |  |
| `packages/core/src/permissions/dual-control.ts` | `11-permissions-security/46-two-people-for-the-sharpest-actions.md` | 11.46 Two people for the sharpest actions | same file name at: `packages/core/src/private-vault/dual-control.ts` |
| `packages/core/src/permissions/effective.ts` | `04-pages-workspace/60-error-states-share-publish.md` | 04.60 Error and state detail for sharing and publishing |  |
| `packages/core/src/permissions/events.ts` | `11-permissions-security/129-invitations-to-an-event-and-who-sees-the-replies.md` | 11.129 Invitations to an event and who sees the replies | same file name at: `apps/web/src/server/handlers/sites/events.ts`<br>`apps/web/src/server/handlers/workspace/access/events.ts` |
| `packages/core/src/permissions/exam-mode.ts` | `11-permissions-security/139-an-exam-where-access-is-narrowed-for-a-while.md` | 11.139 An exam where access is narrowed for a while |  |
| `packages/core/src/permissions/export.ts` | `11-permissions-security/109-printing-and-exporting-a-shared-item-to-paper-or-p.md` | 11.109 Printing and exporting a shared item to paper or PDF | same file name at: `packages/core/src/annotations/export.ts`<br>`packages/core/src/arena/export.ts` |
| `packages/core/src/permissions/feed.ts` | `11-permissions-security/105-a-calendar-feed-read-by-a-program.md` | 11.105 A calendar feed read by a program |  |
| `packages/core/src/permissions/forum.ts` | `11-permissions-security/133-a-discussion-forum-and-its-moderators.md` | 11.133 A discussion forum and its moderators |  |
| `packages/core/src/permissions/glossary.ts` | `11-permissions-security/136-a-shared-glossary-many-people-edit.md` | 11.136 A shared glossary many people edit | same file name at: `packages/core/src/reading/glossary.ts` |
| `packages/core/src/permissions/groups.ts` | `04-pages-workspace/60-error-states-share-publish.md` | 04.60 Error and state detail for sharing and publishing | same file name at: `apps/cli/src/commands/groups.ts`<br>`packages/core/src/groups.ts` |
| `packages/core/src/permissions/inbound.ts` | `11-permissions-security/108-a-message-arriving-by-email-into-an-item.md` | 11.108 A message arriving by email into an item | same file name at: `packages/core/src/webhooks/inbound.ts` |
| `packages/core/src/permissions/item-delete.ts` | `11-permissions-security/47-deleting-a-workspace-and-its-data.md` | 11.47 Deleting a workspace and its data |  |
| `packages/core/src/permissions/links.ts` | `11-permissions-security/107-an-item-linked-from-another-item.md` | 11.107 An item linked from another item | same file name at: `packages/core/src/blocks/links.ts`<br>`packages/core/src/convert/links.ts` |
| `packages/core/src/permissions/media-library.ts` | `11-permissions-security/134-a-shared-library-of-images-and-files.md` | 11.134 A shared library of images and files |  |
| `packages/core/src/permissions/mentoring.ts` | `11-permissions-security/140-a-one-to-one-mentor-pairing.md` | 11.140 A one to one mentor pairing |  |
| `packages/core/src/permissions/office-hours.ts` | `11-permissions-security/138-booking-a-slot-with-a-tutor.md` | 11.138 Booking a slot with a tutor |  |
| `packages/core/src/permissions/peer-review.ts` | `11-permissions-security/132-peer-review-where-reviewers-may-stay-unnamed.md` | 11.132 Peer review where reviewers may stay unnamed |  |
| `packages/core/src/permissions/personal-tokens.ts` | `11-permissions-security/126-a-token-a-person-makes-for-their-own-script.md` | 11.126 A token a person makes for their own script |  |
| `packages/core/src/permissions/polls.ts` | `11-permissions-security/114-a-poll-and-who-sees-the-answers.md` | 11.114 A poll and who sees the answers |  |
| `packages/core/src/permissions/presence.ts` | `11-permissions-security/115-presence-typing-and-who-is-looking.md` | 11.115 Presence, typing, and who is looking | same file name at: `packages/core/src/online/presence.ts`<br>`packages/db/src/repos/presence.ts` |
| `packages/core/src/permissions/profile.ts` | `11-permissions-security/113-what-other-people-see-on-a-person-profile.md` | 11.113 What other people see on a person profile |  |
| `packages/core/src/permissions/progress.ts` | `11-permissions-security/122-progress-and-grades-and-who-can-see-them.md` | 11.122 Progress and grades and who can see them | same file name at: `packages/core/src/curriculum/progress.ts`<br>`packages/core/src/lists/progress.ts` |
| `packages/core/src/permissions/public-comments.ts` | `11-permissions-security/124-comments-left-by-the-public.md` | 11.124 Comments left by the public |  |
| `packages/core/src/permissions/quiz.ts` | `11-permissions-security/137-a-quiz-and-who-can-see-the-answers.md` | 11.137 A quiz and who can see the answers |  |
| `packages/core/src/permissions/reactions.ts` | `11-permissions-security/112-reactions-and-who-can-see-them.md` | 11.112 Reactions and who can see them | same file name at: `packages/core/src/comments/reactions.ts` |
| `packages/core/src/permissions/reading-list.ts` | `11-permissions-security/130-a-reading-list-that-people-share.md` | 11.130 A reading list that people share |  |
| `packages/core/src/permissions/reminders.ts` | `11-permissions-security/127-reminders-about-items-other-people-can-see.md` | 11.127 Reminders about items other people can see | same file name at: `apps/web/src/platform/reminders.ts`<br>`packages/core/src/exam-dates/reminders.ts` |
| `packages/core/src/permissions/requests.ts` | `11-permissions-security/111-a-shared-queue-of-requests.md` | 11.111 A shared queue of requests | same file name at: `packages/core/src/groups/requests.ts` |
| `packages/core/src/permissions/responses.ts` | `11-permissions-security/117-answers-collected-from-people-outside-the-workspac.md` | 11.117 Answers collected from people outside the workspace |  |
| `packages/core/src/permissions/restore.ts` | `11-permissions-security/106-an-item-that-is-deleted-and-then-restored.md` | 11.106 An item that is deleted and then restored | same file name at: `packages/core/src/admin/restore.ts`<br>`packages/core/src/deletion/restore.ts` |
| `packages/core/src/permissions/rollover.ts` | `11-permissions-security/125-a-school-year-that-rolls-over.md` | 11.125 A school year that rolls over |  |
| `packages/core/src/permissions/rooms.ts` | `11-permissions-security/123-a-study-room-people-join-and-leave.md` | 11.123 A study room people join and leave |  |
| `packages/core/src/permissions/saved.ts` | `11-permissions-security/121-saved-searches-and-shared-filters.md` | 11.121 Saved searches and shared filters |  |
| `packages/core/src/permissions/series.ts` | `11-permissions-security/120-a-series-of-meeting-notes.md` | 11.120 A series of meeting notes |  |
| `packages/core/src/permissions/streaks.ts` | `11-permissions-security/141-a-shared-study-streak.md` | 11.141 A shared study streak | same file name at: `packages/core/src/streaks.ts` |
| `packages/core/src/permissions/translation.ts` | `11-permissions-security/131-a-translator-working-on-someone-else-item.md` | 11.131 A translator working on someone else item |  |
| `packages/core/src/permissions/versions.ts` | `11-permissions-security/119-who-can-see-the-history-of-an-item.md` | 11.119 Who can see the history of an item | same file name at: `packages/core/src/audio/marketplace/versions.ts`<br>`packages/core/src/cards/versions.ts` |
| `packages/core/src/permissions/workspace-delete.ts` | `11-permissions-security/47-deleting-a-workspace-and-its-data.md` | 11.47 Deleting a workspace and its data |  |
| `packages/core/src/pins/moves.ts` | `04-pages-workspace/96-favorites-recents-pins-sections-detail.md` | 04.96 State and error detail for favorites, recent pages, pinned pages and sidebar sections |  |
| `packages/core/src/policies/break-glass.ts` | `11-permissions-security/10-policy-interactions.md` | 11.10 Policy interactions |  |
| `packages/core/src/practice/context.ts` | `18-reading-annotation-ink/58-quiz-from-reading.md` | 18.58 Practice questions from reading |  |
| `packages/core/src/practice/history.ts` | `18-reading-annotation-ink/58-quiz-from-reading.md` | 18.58 Practice questions from reading | same file name at: `packages/core/src/blueprint/history.ts`<br>`packages/core/src/exam-profiles/history.ts` |
| `packages/core/src/practice/io.ts` | `18-reading-annotation-ink/58-quiz-from-reading.md` | 18.58 Practice questions from reading |  |
| `packages/core/src/presence/follow-layout.ts` | `09-collab-sync-ai/102-follow-mode-in-shared-pages.md` | 09.102 Follow mode in shared pages |  |
| `packages/core/src/presence/follow-policy.ts` | `09-collab-sync-ai/102-follow-mode-in-shared-pages.md` | 09.102 Follow mode in shared pages |  |
| `packages/core/src/presence/follow-rate.ts` | `09-collab-sync-ai/102-follow-mode-in-shared-pages.md` | 09.102 Follow mode in shared pages |  |
| `packages/core/src/presence/status-a11y.ts` | `09-collab-sync-ai/109-idle-and-away-status.md` | 09.109 Idle and away status |  |
| `packages/core/src/presence/status-notify.ts` | `09-collab-sync-ai/109-idle-and-away-status.md` | 09.109 Idle and away status |  |
| `packages/core/src/presence/status-privacy.ts` | `09-collab-sync-ai/109-idle-and-away-status.md` | 09.109 Idle and away status |  |
| `packages/core/src/previews/fetch.ts` | `09-collab-sync-ai/99-link-previews-in-shared-pages.md` | 09.99 Link previews in shared pages |  |
| `packages/core/src/previews/limits.ts` | `09-collab-sync-ai/99-link-previews-in-shared-pages.md` | 09.99 Link previews in shared pages | same file name at: `packages/core/src/assignments/limits.ts`<br>`packages/core/src/automations/limits.ts` |
| `packages/core/src/previews/model.ts` | `09-collab-sync-ai/99-link-previews-in-shared-pages.md` | 09.99 Link previews in shared pages |  |
| `packages/core/src/privacy/archive.ts` | `11-permissions-security/24-settings-catalog.md` | 11.24 The settings catalog | same file name at: `packages/core/src/export/archive.ts`<br>`packages/core/src/pages/archive.ts` |
| `packages/core/src/publish/address.ts` | `04-pages-workspace/99-publish-address-exposure-private-blocks-preview-detail.md` | 04.99 State and error detail for the publish switch, published exposure, private blocks and search and share previews |  |
| `packages/core/src/publish/exposure.ts` | `04-pages-workspace/99-publish-address-exposure-private-blocks-preview-detail.md` | 04.99 State and error detail for the publish switch, published exposure, private blocks and search and share previews | same file name at: `apps/cli/src/commands/exposure.ts`<br>`packages/core/src/exposure.ts` |
| `packages/core/src/publish/indexing.ts` | `04-pages-workspace/99-publish-address-exposure-private-blocks-preview-detail.md` | 04.99 State and error detail for the publish switch, published exposure, private blocks and search and share previews |  |
| `packages/core/src/reactions/limits.ts` | `09-collab-sync-ai/96-emoji-reactions-on-shared-content.md` | 09.96 Emoji reactions on shared content | same file name at: `packages/core/src/assignments/limits.ts`<br>`packages/core/src/automations/limits.ts` |
| `packages/core/src/reactions/merge.ts` | `09-collab-sync-ai/96-emoji-reactions-on-shared-content.md` | 09.96 Emoji reactions on shared content | same file name at: `packages/core/src/capture/merge.ts`<br>`packages/core/src/curriculum/authoring/merge.ts` |
| `packages/core/src/reactions/model.ts` | `09-collab-sync-ai/96-emoji-reactions-on-shared-content.md` | 09.96 Emoji reactions on shared content |  |
| `packages/core/src/reading/group-marks.ts` | `18-reading-annotation-ink/40-shared-reading-groups.md` | 18.40 Shared reading groups |  |
| `packages/core/src/reading/group-mod.ts` | `18-reading-annotation-ink/40-shared-reading-groups.md` | 18.40 Shared reading groups |  |
| `packages/core/src/reading/group-plan.ts` | `18-reading-annotation-ink/40-shared-reading-groups.md` | 18.40 Shared reading groups |  |
| `packages/core/src/reading/margin-notes.ts` | `18-reading-annotation-ink/41-mark-styles-and-display.md` | 18.41 Mark styles and display |  |
| `packages/core/src/reading/mark-styles.ts` | `18-reading-annotation-ink/41-mark-styles-and-display.md` | 18.41 Mark styles and display |  |
| `packages/core/src/reading/overlaps.ts` | `18-reading-annotation-ink/41-mark-styles-and-display.md` | 18.41 Mark styles and display |  |
| `packages/core/src/regional/bidi.ts` | `16-mobile-native-accessibility/65-regional-formats-and-calendars.md` | 16.65 Regional formats and calendars | same file name at: `packages/core/src/blocks/bidi.ts`<br>`packages/core/src/capture/bidi.ts` |
| `packages/core/src/regional/hijri.ts` | `16-mobile-native-accessibility/65-regional-formats-and-calendars.md` | 16.65 Regional formats and calendars | same file name at: `packages/core/src/reading/hijri.ts`<br>`packages/core/src/time-prefs/hijri.ts` |
| `packages/core/src/regional/locale.ts` | `16-mobile-native-accessibility/65-regional-formats-and-calendars.md` | 16.65 Regional formats and calendars | same file name at: `packages/core/src/platform-locale/locale.ts` |
| `packages/core/src/release/backup.ts` | `16-mobile-native-accessibility/35-release-readiness-and-rollout.md` | 16.35 Release readiness and rollout | same file name at: `packages/db/src/backup.ts` |
| `packages/core/src/release/breaking.ts` | `16-mobile-native-accessibility/44-release-notes-and-change-communication.md` | 16.44 Release notes and change communication |  |
| `packages/core/src/release/changelog.ts` | `16-mobile-native-accessibility/44-release-notes-and-change-communication.md` | 16.44 Release notes and change communication | same file name at: `packages/core/src/courses/changelog.ts` |
| `packages/core/src/release/comm-a11y.ts` | `16-mobile-native-accessibility/44-release-notes-and-change-communication.md` | 16.44 Release notes and change communication |  |
| `packages/core/src/release/compat.ts` | `16-mobile-native-accessibility/35-release-readiness-and-rollout.md` | 16.35 Release readiness and rollout |  |
| `packages/core/src/release/dogfood.ts` | `16-mobile-native-accessibility/35-release-readiness-and-rollout.md` | 16.35 Release readiness and rollout |  |
| `packages/core/src/review/deck-selection.ts` | `10-learning-integration/64-a-session-over-several-decks.md` | 10.64 A session over several decks |  |
| `packages/core/src/review/summary.ts` | `10-learning-integration/50-the-session-end-summary.md` | 10.50 The session-end summary | same file name at: `packages/core/src/chunks/summary.ts`<br>`packages/core/src/discover/summary.ts` |
| `packages/core/src/rooms/background.ts` | `09-collab-sync-ai/82-live-rooms-on-weak-devices.md` | 09.82 Live rooms on weak devices |  |
| `packages/core/src/rooms/bans.ts` | `09-collab-sync-ai/107-removing-people-from-study-rooms.md` | 09.107 Removing people from study rooms |  |
| `packages/core/src/rooms/battery.ts` | `09-collab-sync-ai/82-live-rooms-on-weak-devices.md` | 09.82 Live rooms on weak devices | same file name at: `packages/core/src/device/battery.ts`<br>`packages/core/src/focus-lock/battery.ts` |
| `packages/core/src/rooms/large-room.ts` | `09-collab-sync-ai/82-live-rooms-on-weak-devices.md` | 09.82 Live rooms on weak devices |  |
| `packages/core/src/rooms/recap-privacy.ts` | `09-collab-sync-ai/125-room-review-counts-and-recap.md` | 09.125 Room review counts and recap |  |
| `packages/core/src/rooms/recap-share.ts` | `09-collab-sync-ai/125-room-review-counts-and-recap.md` | 09.125 Room review counts and recap |  |
| `packages/core/src/rooms/recap.ts` | `09-collab-sync-ai/125-room-review-counts-and-recap.md` | 09.125 Room review counts and recap |  |
| `packages/core/src/rooms/report.ts` | `09-collab-sync-ai/107-removing-people-from-study-rooms.md` | 09.107 Removing people from study rooms | same file name at: `packages/core/src/context-variability/report.ts`<br>`packages/core/src/convert/report.ts` |
| `packages/core/src/rooms/young-moderation.ts` | `09-collab-sync-ai/107-removing-people-from-study-rooms.md` | 09.107 Removing people from study rooms |  |
| `packages/core/src/scheduler.ts` | `10-learning-integration/76-suspending-a-whole-deck.md` | 10.76 Suspending a whole deck | same file name at: `packages/core/src/elaborative-interrogation/scheduler.ts` |
| `packages/core/src/search/saved.ts` | `11-permissions-security/65-permissions-on-a-saved-search.md` | 11.65 Permissions on a saved search |  |
| `packages/core/src/sequence/board.ts` | `17-capture/60-sequences-and-multi-step-capture.md` | 17.60 Multi step and guided capture |  |
| `packages/core/src/sequence/crop.ts` | `17-capture/60-sequences-and-multi-step-capture.md` | 17.60 Multi step and guided capture |  |
| `packages/core/src/sequence/mixed.ts` | `17-capture/60-sequences-and-multi-step-capture.md` | 17.60 Multi step and guided capture |  |
| `packages/core/src/sessions/change.ts` | `09-collab-sync-ai/51-scheduling-a-shared-session-across-time-zones.md` | 09.51 Scheduling a shared session across time zones |  |
| `packages/core/src/sessions/dst.ts` | `09-collab-sync-ai/51-scheduling-a-shared-session-across-time-zones.md` | 09.51 Scheduling a shared session across time zones | same file name at: `packages/core/src/planner/dst.ts` |
| `packages/core/src/sessions/ics.ts` | `09-collab-sync-ai/51-scheduling-a-shared-session-across-time-zones.md` | 09.51 Scheduling a shared session across time zones | same file name at: `packages/core/src/ics.ts`<br>`packages/core/src/planner/ics.ts` |
| `packages/core/src/settings.ts` | `26-local-sync-device-discovery/52-settings-failure-modes.md` | 26. Local sync: settings failure modes | same file name at: `apps/web/tests/visual/nav-render/stubs/settings.ts`<br>`packages/core/src/a11y/settings.ts` |
| `packages/core/src/settings/catalog.ts` | `11-permissions-security/24-settings-catalog.md` | 11.24 The settings catalog | same file name at: `packages/core/src/commands/catalog.ts`<br>`packages/core/src/designer/catalog.ts` |
| `packages/core/src/settings/impact.ts` | `11-permissions-security/24-settings-catalog.md` | 11.24 The settings catalog |  |
| `packages/core/src/sharing/enforce.ts` | `04-pages-workspace/49-guest-access-expiry.md` | 04.49 Guest access expiry | same file name at: `packages/core/src/plans/enforce.ts` |
| `packages/core/src/sharing/expiry.ts` | `04-pages-workspace/49-guest-access-expiry.md` | 04.49 Guest access expiry |  |
| `packages/core/src/shortcuts/registry.ts` | `04-pages-workspace/101-help-overlay-navigation-platform-shortcut-accessibility-detail.md` | 04.101 State and error detail for the help overlay, navigation shortcuts, platform differences and shortcut accessibility | same file name at: `apps/cli/src/commands/registry.ts`<br>`apps/web/src/components/dashboard/systems/registry.ts` |
| `packages/core/src/signing/completion.ts` | `11-permissions-security/58-permissions-on-a-document-that-has-to-be-signed.md` | 11.58 Permissions on a document that has to be signed | same file name at: `packages/core/src/grading/completion.ts` |
| `packages/core/src/signing/fields.ts` | `11-permissions-security/58-permissions-on-a-document-that-has-to-be-signed.md` | 11.58 Permissions on a document that has to be signed | same file name at: `packages/core/src/forms/fields.ts` |
| `packages/core/src/signing/identity.ts` | `11-permissions-security/58-permissions-on-a-document-that-has-to-be-signed.md` | 11.58 Permissions on a document that has to be signed | same file name at: `apps/web/src/server/social/identity.ts`<br>`packages/core/src/device-discovery/identity.ts` |
| `packages/core/src/sites/backup.ts` | `14-forms-sites-automations/42-backing-up-a-published-site.md` | 14.42 Backing up a published site | same file name at: `packages/db/src/backup.ts` |
| `packages/core/src/sites/changelog.ts` | `14-forms-sites-automations/47-a-sites-public-changelog-page.md` | 14.47 A site's public changelog page | same file name at: `packages/core/src/courses/changelog.ts` |
| `packages/core/src/sites/drafts.ts` | `14-forms-sites-automations/41-draft-pages-and-unpublished-changes.md` | 14.41 Draft pages and unpublished changes |  |
| `packages/core/src/sites/feed.ts` | `14-forms-sites-automations/45-an-rss-feed-for-a-published-site.md` | 14.45 An RSS feed for a published site |  |
| `packages/core/src/sites/link-check.ts` | `14-forms-sites-automations/40-finding-broken-links-on-a-site.md` | 14.40 Finding broken links on a site | same file name at: `packages/core/src/authoring/link-check.ts` |
| `packages/core/src/slides/handout.ts` | `18-reading-annotation-ink/59-slides-and-lecture-material.md` | 18.59 Slides and lecture material |  |
| `packages/core/src/slides/ink.ts` | `18-reading-annotation-ink/59-slides-and-lecture-material.md` | 18.59 Slides and lecture material | same file name at: `packages/core/src/resume/ink.ts`<br>`packages/core/src/search/ink.ts` |
| `packages/core/src/slides/outline.ts` | `18-reading-annotation-ink/59-slides-and-lecture-material.md` | 18.59 Slides and lecture material | same file name at: `packages/core/src/blocks/outline.ts`<br>`packages/core/src/courses/outline.ts` |
| `packages/core/src/snippets/io.ts` | `04-pages-workspace/52-text-snippets.md` | 04.52 Text snippets |  |
| `packages/core/src/snippets/model.ts` | `04-pages-workspace/52-text-snippets.md` | 04.52 Text snippets |  |
| `packages/core/src/snippets/shared.ts` | `04-pages-workspace/52-text-snippets.md` | 04.52 Text snippets | same file name at: `apps/server/src/routes/shared.ts`<br>`packages/core/src/course-path/shared.ts` |
| `packages/core/src/sound/a11y.ts` | `09-collab-sync-ai/83-sound-cues-in-collaboration.md` | 09.83 Sound cues in collaboration | same file name at: `packages/core/src/a11y.ts`<br>`packages/core/src/confirm/a11y.ts` |
| `packages/core/src/sound/devices.ts` | `09-collab-sync-ai/83-sound-cues-in-collaboration.md` | 09.83 Sound cues in collaboration |  |
| `packages/core/src/sound/events.ts` | `09-collab-sync-ai/83-sound-cues-in-collaboration.md` | 09.83 Sound cues in collaboration | same file name at: `apps/web/src/server/handlers/sites/events.ts`<br>`apps/web/src/server/handlers/workspace/access/events.ts` |
| `packages/core/src/spell/check.ts` | `09-collab-sync-ai/97-spell-check-in-shared-pages.md` | 09.97 Spell check in shared pages |  |
| `packages/core/src/spell/dictionary.ts` | `09-collab-sync-ai/97-spell-check-in-shared-pages.md` | 09.97 Spell check in shared pages |  |
| `packages/core/src/spell/schedule.ts` | `09-collab-sync-ai/97-spell-check-in-shared-pages.md` | 09.97 Spell check in shared pages | same file name at: `packages/core/src/chunks/schedule.ts`<br>`packages/core/src/course-path/schedule.ts` |
| `packages/core/src/stats.ts` | `10-learning-integration/79-a-daily-time-goal.md` | 10.79 A daily time goal | same file name at: `packages/core/src/context-variability/stats.ts`<br>`packages/core/src/curriculum/lhcf/stats.ts` |
| `packages/core/src/tags/suspension.ts` | `10-learning-integration/75-suspending-a-whole-tag.md` | 10.75 Suspending a whole tag | same file name at: `packages/core/src/workspace/suspension.ts` |
| `packages/core/src/templates/access.ts` | `04-pages-workspace/95-template-apply-picker-versions-scope-detail.md` | 04.95 State and error detail for template apply modes, the template picker, template versions and template scope | same file name at: `apps/web/src/server/handlers/nearby/access.ts`<br>`packages/core/src/designer/access.ts` |
| `packages/core/src/templates/apply.ts` | `11-permissions-security/23-workspace-templates.md` | 11.23 Workspace templates | same file name at: `packages/core/src/exam-blueprints/apply.ts`<br>`packages/core/src/firstread/apply.ts` |
| `packages/core/src/templates/builtin.ts` | `17-capture/49-draft-and-template-captures.md` | 17.49 Capture templates | same file name at: `packages/core/src/design-systems/builtin.ts` |
| `packages/core/src/templates/calendar.ts` | `17-capture/49-draft-and-template-captures.md` | 17.49 Capture templates | same file name at: `packages/core/src/databases/calendar.ts`<br>`packages/core/src/study-calendar/calendar.ts` |
| `packages/core/src/templates/export.ts` | `11-permissions-security/23-workspace-templates.md` | 11.23 Workspace templates | same file name at: `packages/core/src/annotations/export.ts`<br>`packages/core/src/arena/export.ts` |
| `packages/core/src/templates/model.ts` | `17-capture/49-draft-and-template-captures.md` | 17.49 Capture templates |  |
| `packages/core/src/theme/accents.ts` | `16-mobile-native-accessibility/31-theme-color-and-typography.md` | 16.31 Theme, color and typography |  |
| `packages/core/src/theme/doc-dark.ts` | `16-mobile-native-accessibility/31-theme-color-and-typography.md` | 16.31 Theme, color and typography |  |
| `packages/core/src/theme/icons.ts` | `16-mobile-native-accessibility/31-theme-color-and-typography.md` | 16.31 Theme, color and typography |  |
| `packages/core/src/triage/batch.ts` | `17-capture/46-tag-suggestions-and-inbox-triage.md` | 17.46 Tag suggestions and triage |  |
| `packages/core/src/triage/course.ts` | `17-capture/46-tag-suggestions-and-inbox-triage.md` | 17.46 Tag suggestions and triage | same file name at: `packages/core/src/terms/course.ts` |
| `packages/core/src/triage/empty.ts` | `17-capture/46-tag-suggestions-and-inbox-triage.md` | 17.46 Tag suggestions and triage | same file name at: `packages/core/src/firstread/empty.ts` |
| `packages/core/src/unread/count.ts` | `09-collab-sync-ai/112-unread-markers-in-shared-pages.md` | 09.112 Unread markers in shared pages |  |
| `packages/core/src/unread/jump.ts` | `09-collab-sync-ai/112-unread-markers-in-shared-pages.md` | 09.112 Unread markers in shared pages | same file name at: `packages/core/src/outline/jump.ts` |
| `packages/core/src/unread/large.ts` | `09-collab-sync-ai/112-unread-markers-in-shared-pages.md` | 09.112 Unread markers in shared pages |  |
| `packages/core/src/workspace/join-requests.ts` | `11-permissions-security/67-someone-asking-to-join-a-workspace.md` | 11.67 Someone asking to join a workspace |  |
| `packages/core/src/workspace/pins.ts` | `11-permissions-security/66-pinning-something-to-the-top.md` | 11.66 Pinning something to the top | same file name at: `packages/core/src/pages/pins.ts`<br>`packages/core/src/reading/pins.ts` |
| `packages/core/src/workspaces/freeze-jobs.ts` | `09-collab-sync-ai/77-workspace-freeze.md` | 09.77 Freezing a workspace |  |
| `packages/core/src/workspaces/freeze-notify.ts` | `09-collab-sync-ai/77-workspace-freeze.md` | 09.77 Freezing a workspace |  |
| `packages/core/src/workspaces/freeze-offline.ts` | `09-collab-sync-ai/77-workspace-freeze.md` | 09.77 Freezing a workspace |  |
| `packages/core/src/workspaces/terms.ts` | `15-plans-admin-export/57-recording-members-terms-acceptance.md` | 15.57 Recording members' terms acceptance | same file name at: `packages/core/src/curriculum/authoring/terms.ts`<br>`packages/db/src/repos/terms.ts` |
| `packages/core/src/workspaces/timezone.ts` | `15-plans-admin-export/63-the-workspaces-default-timezone.md` | 15.63 The workspace's default timezone | same file name at: `packages/core/src/exam-prep/timezone.ts`<br>`packages/core/src/planner/timezone.ts` |
| `packages/core/tests/dateparse/phrases.js` | `02-editor-blocks/27-date-time-details.md` | 02.27 Date and time in the editor (full template entries) |  |

## Part 2. Paths that moved, verified

Every row was checked by reading the file named in `Now at`, not by name matching. Where the rule layer exists but the screen or route does not, the note says so.

| Old path the spec names | Now at | Page | Evidence | Note |
| --- | --- | --- | --- | --- |
| `apps/web/src/app/published/reader.ts` | `apps/web/src/components/public/Reader.tsx` | `04-pages-workspace/100-reader-takedown-shortcut-registry-rebind-detail.md` | The public reader (spec 04 PGS-294, with PGS-291 and PGS-293) in the file header |  |
| `apps/web/src/components/sidebar/TreeSelection.tsx` | `apps/web/src/components/pages/useTreeSelection.ts` | `04-pages-workspace/31-multi-select-and-bulk-tree-actions.md` | The hook implements the selection model; the model itself is packages/core/src/pages/tree-selection.ts, header "Spec 04.31 PGS-420 and PGS-425: the tree selection model" |  |
| `packages/core/src/pages/bulk-move.ts` | `packages/core/src/pages/bulk-plan.ts` | `04-pages-workspace/31-multi-select-and-bulk-tree-actions.md` | Header: "Spec 04.31 PGS-421, PGS-422 and PGS-423: plan a bulk action before any write" |  |
| `apps/web/src/components/sidebar/TreeDnd.tsx` | `packages/core/src/pages/tree-drop.ts` | `04-pages-workspace/32-tree-ordering-and-drag-drop.md` | Header: "Drag and drop planning for the page tree (spec 04 PGS-002 rules 1 and 2)" | The rules moved to core; the component is apps/web/src/components/pages/PageTree.tsx (dropZoneAt, planTreeDrop) |
| `apps/web/src/components/sidebar/VirtualTree.tsx` | `apps/web/src/components/pages/PageTree.tsx` | `04-pages-workspace/32-tree-ordering-and-drag-drop.md` | Same role: the tree component, which imports planTreeDrop and renders the rows | Windowing not verified; apps/web/src/components/editor/VirtualBlocks.tsx (04.57) is absent |
| `apps/web/src/components/settings/AuditViewer.tsx` | `apps/web/src/components/WorkspaceAuditStudio.tsx` | `04-pages-workspace/43-page-audit-log.md` | Header: "Workspace audit log screen (PRM-040 to PRM-046)" | One screen, not the spec's separate workspace and own-activity views |
| `apps/web/src/components/settings/MyAudit.tsx` | `apps/web/src/components/WorkspaceAuditStudio.tsx` | `04-pages-workspace/43-page-audit-log.md` | Same file and header as the row above | Same note: the "my activity" view is not separate |
| `apps/web/src/components/Breadcrumbs.tsx` | `apps/web/src/components/pages/Breadcrumbs.tsx` | `04-pages-workspace/67-error-states-grouping-jump-create-breadcrumbs.md` | Same file name in a different directory; imports buildBreadcrumbs from packages/core/src/pages/breadcrumbs.ts |  |
| `packages/core/src/blocks/dateParse.ts` | `packages/core/src/blocks/date-line.ts` | `02-editor-blocks/27-date-time-details.md` | Header: "The date block as a line of the live-preview Markdown (BLK-378, BLK-385, DSG-14300)" |  |
| `packages/core/src/pages/cover-asset.ts` | `packages/core/src/pages/cover.ts` | `04-pages-workspace/80-create-offline-states-a11y-cover-detail.md` | Header: "A page's cover image (DSG-11900..11904)" |  |
| `packages/core/src/pages/admin-purge.ts` | `packages/core/src/pages/trash.ts` | `04-pages-workspace/51-admin-trash.md` | Header: "The page trash (PGS-004): what a Trash view lists ... and which deletions the 30-day purge would take" |  |
| `packages/core/src/pages/admin-restore.ts` | `packages/core/src/pages/trash.ts` | `04-pages-workspace/51-admin-trash.md` | Same file: trashPage and restorePage are one module |  |
| `packages/core/src/pages/publish/address.ts` | `packages/core/src/pages/publish.ts` | `04-pages-workspace/99-publish-address-exposure-private-blocks-preview-detail.md` | Header: "Publishing a page to the web (spec 04 PGS-290 to PGS-295)" | The page also cites publish/exposure.ts and publish/indexing.ts; one module covers the address and the record, exposure and indexing were not found |
| `apps/web/src/app/home/page.tsx` | `packages/core/src/pages/home.ts` | `04-pages-workspace/44-workspace-home-page.md` | Header: "The workspace home (spec 04 PGS-550, PGS-551)" | Rules exist; the /home route does not. The app's home is the Today dashboard at apps/web/app/page.tsx |
| `packages/core/src/workspaces/timezone.ts` | `packages/core/src/workspace/timezone.ts` | `15-plans-admin-export/63-the-workspaces-default-timezone.md` | Header: "The workspace's default timezone (spec 15.63, WTZ-001 to WTZ-003)" | Directory renamed from workspaces/ to workspace/ |
| `packages/core/src/billing/promo-codes.ts` | `packages/core/src/billing/promo-code.ts` | `15-plans-admin-export/67-redeeming-a-promo-code.md` | Header: "Promo codes (PCM-001 to PCM-003, spec 15.67)" |  |
| `packages/core/src/admin/announcements.ts` | `packages/core/src/workspace/announcements.ts` | `15-plans-admin-export/43-an-announcement-to-all-members.md` | Header: "An announcement to all members (ANC-001 to ANC-003, spec 15.43)" |  |
| `packages/core/src/forms/editor.ts` | `apps/web/src/lib/form-editor.ts` | `14-forms-sites-automations/67-duplicating-a-question.md` | Header: "Pure helpers for the field editor and the response inbox (FFM-002, FFM-004, FRS-002)" | Also named on 14-forms-sites-automations/87-moving-a-question.md |
| `apps/web/src/components/forms/FieldEditor.tsx` | `apps/web/src/components/forms/FormFieldsEditor.tsx` | `14-forms-sites-automations/67-duplicating-a-question.md` | Header: "The field editor (FFM-002, FFM-004)" |  |
| `packages/core/src/knowledge-graph/tag-groups.ts` | `apps/web/src/components/graph/Groups.tsx` | `05-linking-knowledge/32-tag-and-graph-bridges.md` | Header: "Group rules and legend (spec 05.22 KNW-361)" | Rules and the legend live in the component; there is no core module for them |
| `apps/web/src/components/knowledge/LocalGraphBlock.tsx` | `packages/core/src/knowledge-graph/local.ts` | `05-linking-knowledge/63-error-states-graph-groups-display-local-timelapse-views.md` | Header: "Local graph of one note (spec 05.47 KNW-600 to KNW-604)" | The rule layer exists; the block component does not |
| `apps/web/src/components/pages/Aliases.tsx` | `apps/web/src/components/pages/AliasesPanel.tsx` | `05-linking-knowledge/15-aliases-and-rename-refactoring.md` | Header: "The other names a page answers to (KNW-282)" |  |

## Counts

- 364 spec pages cite a path that does not exist at its stated location.
- 704 distinct paths among them, listed in part 1.
- 22 verified moves on 17 pages, listed in part 2.
- 161 pages whose same-name lead could not be confirmed. Their paths are in part 1 with the lead column filled.
- 488 of the 704 paths have no lead at all: no file of that name anywhere in the tree.
