# 04.11 Page identity: cover, icon, color, description and badges

**Status:** reachable - `apps/web/app/api/import/route.ts` exists and the import graph reaches it; `apps/web/tests/branched-nav.test.ts` imports it; not driven in a browser.

The parts of a page that make it recognizable before anyone reads it. PGS-001 owns the page entity and PGS-010 the property panel; this file owns the cover, the icon, the accent color, the description line, the badge row and how that identity shows up in the tree, in a share preview and in an export.

Research: `../research/notion-inventory-02-blocks.md` (page header, cover and icon surfaces), `../research/craft-inventory-01-documents-sharing-dailynotes.md` (document covers and display), `../research/obsidian-inventory-06-properties.md` (frontmatter as identity fields). Behavior sources only; no vendor asset size or plan limit is adopted.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- `notes` in `packages/db/src/schema.ts` (line 40) has `title`, `content`, `supertag`, `fields`, `status`, `deckId` and timestamps. There is no cover, icon, color or description column.
- `apps/web/app/notes/[id]/page.tsx` renders the editor with a title; there is no header identity area.
- `apps/web/src/components/nav.ts` holds navigation labels and icons for app sections, not for pages.
- Assets are handled per feature (for example `apps/web/app/api/import/route.ts` for imports); there is no page asset table.

### PGS-180 [ ] Page cover image

- **Parent / sub-features:** parent PGS-001. Children PGS-180.1 add a cover, PGS-180.2 change and reposition, PGS-180.3 remove.
- **What it does:** A page can carry one cover image shown above the title. A user can pick from files, from a small set of generated gradients, from a page image, or from an external URL, and can drag the image vertically to choose the visible band.
- **Rules and edge cases:**
  1. One cover per page; adding a second replaces the first and the replacement is one undo step that restores the previous cover and its position.
  2. The cover stores a reference to a workspace asset, not a copy of the bytes in the page row, and a page that references a deleted asset shows a neutral placeholder with a replace action instead of a broken image.
  3. Reposition stores a percentage from 0 to 100, and the same percentage renders the same band at every viewport width, so a cover chosen on a desktop is not cropped differently on a phone.
  4. An external URL cover is fetched through the app's image proxy and cached as an asset on first load; a URL that fails to load falls back to the placeholder and keeps the URL so the user can fix it.
  5. A cover file over the asset limit is refused before upload with the limit and the file size, and the page is unchanged.
  6. A cover on a page in a read-only view renders without the add and remove controls, and the absence is stated in the page information panel.
  7. Printing and PDF export include the cover only when the print setting says so, and the setting is per page.
  8. A cover is not part of search content and never becomes alt text by default; the alt text is empty unless the user writes one, and the cover is then not announced as an image.
- **Data:** `page_covers(page_id, asset_id, source, url, position_pct, alt, created_at)`; asset rows in `assets(id, workspace_id, path, mime, byte_size, sha256, created_at)`. New migration, number assigned at implementation.
- **API and events:** `POST /api/pages/[id]/cover`, `PATCH /api/pages/[id]/cover`, `DELETE /api/pages/[id]/cover`; emits `page.cover.changed`.
- **UI:** a cover area with add, replace, reposition and remove, a source picker with four sources, a neutral placeholder, and an alt text field in the page information panel.
- **Repo placement:** `packages/core/src/pages/identity.ts` (new), `packages/db/src/repos/page-covers.ts` (new), handler `apps/web/src/server/handlers/pages/cover/route.ts` (new), component `apps/web/src/components/pages/PageCover.tsx` (new), tests `packages/core/tests/page-cover.test.ts` (new).
- **Dependencies:** PGS-001, PGS-011, PGS-106.
- **Acceptance:**
  - [ ] One cover per page and replacing it is one undo step.
  - [ ] The stored position percentage renders the same band at two viewport widths.
  - [ ] An oversized file is refused before upload with both numbers.
  - [ ] A cover has empty alt text unless the user writes it.
- **Test plan:** unit tests for position math at three widths; asset deletion placeholder test; oversized upload test; print toggle test.
- **Sources:** `../research/notion-inventory-02-blocks.md` (cover and reposition surfaces, behavior only); our percentage rule.
- **Baseline:** [ ] no cover column, no asset table and no header identity area.
- **Arabic and RTL:** The cover is a full width image and does not mirror. The reposition control is a vertical drag only, so direction does not change it, and the alt text field follows the page direction.

### PGS-181 [ ] Cover layout and title overlay

- **Parent / sub-features:** parent PGS-180. Children PGS-181.1 cover height, PGS-181.2 title over cover, PGS-181.3 icon over cover.
- **What it does:** A cover has three heights (short, medium, tall), the title can sit over the cover or below it, and the page icon can overlap the cover edge. The combination is per page and is chosen from one control.
- **Rules and edge cases:**
  1. The three heights are fixed values in the design tokens, not free pixels, so a page cannot be given a cover that hides the title on a small screen.
  2. With the title over the cover, the title uses a scrim that keeps a contrast ratio of at least 4.5 to 1 against the brightest and the darkest part of the image, and the scrim is not optional.
  3. With the title over a light cover and a light interface theme, the scrim still applies, because contrast is computed against the image and not against the theme.
  4. The icon overlaps the cover by a fixed amount and sits at the inline start of the title block, so it moves to the right in RTL with the title.
  5. A page with no cover cannot choose a cover height or a title position, and the control states that a cover is needed first.
  6. On a viewport under 640 px the cover height drops one step and the title moves below the cover automatically, and the control shows the effective value with a note.
  7. The layout is stored per page and is not inherited by child pages.
- **Data:** `page_covers.height` with values `short`, `medium`, `tall`; `pages.title_over_cover` boolean. New migration, number assigned at implementation.
- **API and events:** `PATCH /api/pages/[id]/cover` accepts `height` and `titleOverCover`; emits `page.cover.layout.changed`.
- **UI:** one layout control with a height segmented control, a title position toggle, a live preview of the combination, and an effective-value note on a narrow viewport.
- **Repo placement:** `apps/web/src/components/pages/PageCover.tsx` (new), tokens in `packages/core/src/design-tokens.ts` (exists), tests `apps/web/tests/page-cover-layout.test.ts` (new).
- **Dependencies:** PGS-180, PGS-190.
- **Acceptance:**
  - [ ] Title over cover always carries a scrim with at least 4.5 to 1 contrast.
  - [ ] The icon moves with the title block in RTL.
  - [ ] A page without a cover cannot set a height and is told why.
  - [ ] Under 640 px the height drops a step and the title moves below the cover.
- **Test plan:** contrast computation test against a light and a dark image; narrow viewport visual check; control state test with no cover; RTL visual check.
- **Sources:** our design; `../research/notion-inventory-02-blocks.md` for the existence of cover heights only.
- **Baseline:** [ ] no cover exists.
- **Arabic and RTL:** The title block and the icon sit at the inline start, so both move to the right in RTL. The scrim is a vertical gradient and does not mirror, and the title over a cover isolates its own direction.

### PGS-182 [ ] Page icon and emoji picker

- **Parent / sub-features:** parent PGS-001. Children PGS-182.1 pick an emoji, PGS-182.2 pick a built-in icon, PGS-182.3 remove the icon.
- **What it does:** A page can have one icon shown in the header and in the tree. The picker offers emoji by category and name, and the app's built-in icon set by name, with a search field that matches both.
- **Rules and edge cases:**
  1. One icon per page; choosing a new icon replaces the old one and is one undo step.
  2. The picker search matches emoji names in the interface language and in English, and matches icon names in English only, and says which it matched.
  3. A chosen emoji is stored as its code point sequence plus a normalized name, so a system without the emoji font shows the name in a tooltip instead of a blank box.
  4. Recently used icons appear first, capped at 12 and stored per device, because an icon choice is personal.
  5. The picker is keyboard operable: arrows move through the grid, Enter chooses, Escape closes and restores focus to the icon button.
  6. Removing the icon restores the default display, which is the first letter of the title in a colored square, and the default is described in the picker.
  7. An emoji with a skin tone modifier is stored as chosen and is not normalized to its base, because the user chose it.
  8. An icon is not part of the accessible name of a page when the page also has a title, so a screen reader hears the title once.
- **Data:** `pages.icon_kind` with values `emoji`, `builtin` or null; `pages.icon_value` text. New migration, number assigned at implementation.
- **API and events:** `PATCH /api/pages/[id]` with `{icon}`; emits `page.icon.changed`.
- **UI:** an icon button in the header, a picker with a search field, category tabs, a recently used row, and a default-letter fallback.
- **Repo placement:** `packages/core/src/pages/icons.ts` (new), component `apps/web/src/components/pages/IconPicker.tsx` (new), tests `packages/core/tests/page-icon.test.ts` (new).
- **Dependencies:** PGS-001, PGS-002, PGS-190.
- **Acceptance:**
  - [ ] The picker search matches emoji names in both languages and icon names in English.
  - [ ] An emoji without a font shows its name in a tooltip.
  - [ ] The picker is fully keyboard operable and restores focus.
  - [ ] The icon is not repeated in the page's accessible name.
- **Test plan:** search test with an Arabic and an English query; keyboard grid test; missing glyph test with a restricted font; recently used cap test.
- **Sources:** `../research/notion-inventory-02-blocks.md` (icon surfaces, behavior only); our two language search rule.
- **Arabic and RTL:** The grid follows the interface direction, the icon sits at the inline start of the title, and an emoji name is shown in the interface language when one exists.

### PGS-183 [ ] Icon and cover sources: file, page image, URL

- **Parent / sub-features:** parent PGS-180. Children PGS-183.1 upload an image, PGS-183.2 pick from page images, PGS-183.3 paste a URL.
- **What it does:** Beyond the built-in choices, a cover or an icon can come from an uploaded file, from an image already inside the page body, or from a URL. Each source states what it stores and what happens if the source goes away.
- **Rules and edge cases:**
  1. Upload accepts the image types the app can render (PNG, JPEG, WebP, GIF, SVG) and refuses anything else with the accepted list, before reading the file into memory.
  2. An SVG upload is sanitized: scripts, event attributes and external references are removed, and a sanitized file is marked in the asset row.
  3. Picking an image from the page body copies a reference to the same asset, so deleting the body image does not break the cover, and the cover does not duplicate bytes.
  4. A pasted URL is validated as http or https, fetched once through the proxy, and stored as an asset; the original URL is kept as a note on the asset.
  5. A source that requires authentication (an internal URL that returns 401 or 403) is refused with "the image could not be fetched" and no partial asset is stored.
  6. A GIF cover plays only when the reduced motion preference is off, and otherwise shows its first frame with a play control.
  7. An uploaded file larger than the asset limit is refused with the limit and the size, and an image with more pixels than the decode limit is downscaled on upload with a note in the asset row.
- **Data:** `assets.source` with values `upload`, `page_image`, `url`; `assets.sanitized` boolean; `assets.original_url` text. New migration, number assigned at implementation.
- **API and events:** `POST /api/assets` with `{kind, pageId}`; emits `asset.created`, `asset.rejected`.
- **UI:** a source picker with three tabs, an upload drop zone listing accepted types, a page image grid, a URL field with a fetch state, and an asset note in the page information panel.
- **Repo placement:** `packages/core/src/assets/upload.ts` (new), handler `apps/web/src/server/handlers/assets/route.ts` (new), tests `packages/core/tests/asset-upload.test.ts` (new).
- **Dependencies:** PGS-180, PGS-182, PGS-189.
- **Acceptance:**
  - [ ] An unsupported type is refused with the accepted list before reading the file.
  - [ ] An SVG with a script is sanitized and marked.
  - [ ] A page image cover shares the asset and survives the body image being deleted.
  - [ ] A 401 or 403 URL stores nothing.
- **Test plan:** type table test with 8 types; SVG sanitizer test with three payload shapes; asset sharing test; auth failure test; decode limit test.
- **Sources:** our design; `../research/obsidian-inventory-14-web-clipper.md` for the image capture surface only, no rule adopted.
- **Baseline:** [ ] no asset table exists; uploads are per feature.
- **Arabic and RTL:** The picker follows the interface direction, a URL field is forced left to right, and an asset note shows a file name in its own direction.

### PGS-184 [ ] Page accent color

- **Parent / sub-features:** parent PGS-001. Children PGS-184.1 color set, PGS-184.2 where the color appears, PGS-184.3 color and theme contrast.
- **What it does:** A page can carry one accent color from the design token palette, used for its icon background, its link chip in other pages, and its tree highlight. The color is a choice from tokens, not a free hex value.
- **Rules and edge cases:**
  1. The palette is a fixed set of named tokens that exist in both light and dark themes, and the page stores the token name, so a theme change renders the right shade without migration.
  2. The accent never carries meaning alone: a page with a red accent is not "urgent" unless a property says so, and the UI does not imply it.
  3. Link chips in other pages use the target page's accent at a contrast-checked tint, and the chip text keeps at least 4.5 to 1 against that tint in both themes.
  4. The tree highlight uses the accent as a 2 px inline-start bar plus a background tint, so the marker is visible in a forced colors mode where tints disappear.
  5. An accent set on a parent is not inherited by children.
  6. Removing the accent returns to the default, and the default is described as "no accent" rather than a specific color.
  7. A page with an accent exports the token name in Markdown frontmatter and the resolved color in the HTML export, so both round trip.
- **Data:** `pages.accent_token` text, nullable. New migration, number assigned at implementation.
- **API and events:** `PATCH /api/pages/[id]` with `{accent}`; emits `page.accent.changed`.
- **UI:** a color row in the page menu with named swatches, a tree bar and tint, link chips, and a forced colors fallback.
- **Repo placement:** `packages/core/src/pages/identity.ts` (new), tokens in `packages/core/src/design-tokens.ts` (exists), tests `packages/core/tests/page-accent.test.ts` (new).
- **Dependencies:** PGS-001, PGS-182, PGS-190.
- **Acceptance:**
  - [ ] The accent is stored as a token name and renders in both themes.
  - [ ] Link chips meet 4.5 to 1 in both themes.
  - [ ] The tree marker survives forced colors as a bar plus a tint.
  - [ ] The accent is not inherited by children.
- **Test plan:** token round trip in both themes; contrast test on every token pair; forced colors visual check; export round trip test.
- **Sources:** our design; no vendor palette is adopted.
- **Baseline:** [ ] no accent exists.
- **Arabic and RTL:** The tree bar sits at the inline start, so it moves to the right in RTL. Color names are localized, and the swatch order follows the interface direction.

### PGS-185 [ ] Page description line

- **Parent / sub-features:** parent PGS-001. Children PGS-185.1 description field, PGS-185.2 where it appears, PGS-185.3 description versus first paragraph.
- **What it does:** A page can carry one line of description shown under the title, in the tree tooltip, in search results and in a share preview. It is separate from the body, so it never appears twice in the page.
- **Rules and edge cases:**
  1. The description is a single line capped at 200 characters, stored without newlines, and a paste with newlines keeps only the first line and says so.
  2. With no description, the preview surfaces fall back to the first paragraph of the body, marked as derived in the page information panel, and the fallback is never written into the description field.
  3. The description appears under the title only when the page has one; a derived fallback does not show under the title, so the page does not repeat its first paragraph.
  4. Search matches the description with a higher weight than the body, and a result shows the description as its snippet when it exists.
  5. A share preview uses the description when present and the derived first paragraph otherwise, and states which in the share dialog.
  6. A description is included in export frontmatter and in print output when the print setting says so.
  7. An Arabic description of 200 characters counts grapheme clusters, so a word is not cut inside a letter join.
- **Data:** `pages.description` text. New migration, number assigned at implementation.
- **API and events:** `PATCH /api/pages/[id]` with `{description}`; emits `page.description.changed`.
- **UI:** a description field in the header area, a tree tooltip, a search snippet, a share preview, and a derived-fallback note.
- **Repo placement:** `packages/core/src/pages/identity.ts` (new), search ranking in `packages/db/src/repos/search.ts` (exists), tests `packages/core/tests/page-description.test.ts` (new).
- **Dependencies:** PGS-001, PGS-040, PGS-020.
- **Acceptance:**
  - [ ] The description is one line, capped at 200 grapheme clusters.
  - [ ] A derived fallback is marked as derived and never written into the field.
  - [ ] Search weights the description above the body.
  - [ ] A share preview states whether the text is the description or derived.
- **Test plan:** paste with newlines; Arabic length test; search weight test with two pages; share preview test with and without a description.
- **Sources:** our design; `../research/obsidian-inventory-08-search.md` for snippet surfaces only.
- **Baseline:** [ ] no description column exists.
- **Arabic and RTL:** The description renders in its own direction under a title that may be in the other direction, and the tree tooltip isolates both.

### PGS-186 [ ] Page badge row

- **Parent / sub-features:** parent PGS-001. Children PGS-186.1 badge set, PGS-186.2 badge priority, PGS-186.3 badge actions.
- **What it does:** The page header shows a small row of state badges: lock, share, sync, template source, offline and draft. Each badge has a word in its accessible name and an action where an action makes sense.
- **Rules and edge cases:**
  1. At most three badges show in the header, ordered by a fixed priority (draft, offline, failed sync, lock, share, template), and the rest are listed in the page information panel.
  2. Every badge is a word plus an icon, never an icon alone, and the word is localized.
  3. A sync badge has three states (synced, syncing, failed) and a failed state opens the sync detail with the reason.
  4. A lock badge opens the lock detail and names the locker, and its action is the unlock or request path.
  5. A share badge appears only when the page has at least one share link or a non-private permission, and it opens the share panel.
  6. A draft badge appears only for a page that has never been saved, and it disappears on first save without a toast.
  7. A badge never covers the title on a narrow viewport; the row wraps below the title instead.
  8. A page with no badges shows no empty row and no placeholder.
- **Data:** none new; badges are derived from page, sync and share state.
- **API and events:** none new.
- **UI:** a badge row with priority order, a detail panel per badge, wrapping under the title on narrow viewports, and no placeholder when empty.
- **Repo placement:** `apps/web/src/components/pages/PageBadges.tsx` (new), tests `apps/web/tests/page-badges.test.ts` (new).
- **Dependencies:** PGS-143, PGS-020, PGS-031, PGS-162.
- **Acceptance:**
  - [ ] At most three badges show and the priority order is fixed.
  - [ ] Every badge is a word plus an icon.
  - [ ] A failed sync badge opens the reason.
  - [ ] No empty badge row renders.
- **Test plan:** priority test with all six states; narrow viewport visual check; badge action test for lock and sync; accessibility name test.
- **Sources:** our design; `../research/notion-inventory-04-sharing.md` for share state surfaces only.
- **Baseline:** [ ] no badges exist.
- **Arabic and RTL:** Badge words follow the interface language, the row follows the interface direction, and the lock owner's name is isolated inside the badge detail.

### PGS-187 [ ] Page identity in the tree: truncation, order and tooltip

- **Parent / sub-features:** parent PGS-002. Children PGS-187.1 title truncation, PGS-187.2 icon alignment, PGS-187.3 tooltip content.
- **What it does:** In the tree, a page row shows its icon, its title truncated at the available width, and its badges only when they are urgent. The full title and description are in the tooltip, and truncation never hides the difference between two similar titles.
- **Rules and edge cases:**
  1. Truncation uses an ellipsis at the end of the visible width and never in the middle, so a shared prefix stays readable.
  2. Two rows that truncate to the same visible text keep enough characters to differ, and when they cannot, the tooltip shows the full titles and the rows are marked as similar.
  3. The tooltip shows the full title, the description when present, and the parent path, and it opens on keyboard focus as well as hover after a 500 ms delay.
  4. A long Arabic title truncates at a grapheme boundary and the ellipsis is placed at the logical end, which is the left side in RTL.
  5. The icon is a fixed 16 px box, so a missing glyph or a wide emoji does not shift the title.
  6. Only the lock and failed sync badges show in the tree; the rest stay in the header, so a row does not become a status bar.
  7. A row in a forced colors mode keeps its selected and current markers through a border and a text weight, not a background alone.
- **Data:** none new.
- **API and events:** none new.
- **UI:** tree row with icon, truncated title, urgent badges, a tooltip with title, description and path, and forced colors markers.
- **Repo placement:** `apps/web/src/components/pages/PageTreeRow.tsx` (new), tests `apps/web/tests/page-tree-row.test.ts` (new).
- **Dependencies:** PGS-002, PGS-182, PGS-186.
- **Acceptance:**
  - [ ] Truncation happens at the end of the visible width.
  - [ ] The tooltip opens on keyboard focus and includes the parent path.
  - [ ] An Arabic title truncates at a grapheme boundary with the ellipsis on the left.
  - [ ] Only lock and failed sync show in the tree.
- **Test plan:** truncation test with three widths; similar titles test; RTL visual check; forced colors check.
- **Sources:** `../research/obsidian-inventory-12-tags-navigation.md` (file tree display, behavior only); our truncation rules.
- **Baseline:** [ ] no page tree exists.
- **Arabic and RTL:** Truncation and the ellipsis follow the logical end, which is the left in RTL. The icon sits at the inline start, and the tooltip isolates a title that differs in direction from the interface.

### PGS-188 [ ] Identity in shares, exports and the browser tab

- **Parent / sub-features:** parent PGS-001. Children PGS-188.1 share preview, PGS-188.2 favicon from icon, PGS-188.3 export frontmatter.
- **What it does:** A page's identity travels: a shared link previews with its title, description and cover, a published page uses its icon as the favicon, and an export carries the identity fields in frontmatter so a re-import restores them.
- **Rules and edge cases:**
  1. A share preview uses the title, the description or derived paragraph, and the cover image, and it renders without the workspace name when the page is a public link.
  2. A page with no cover shares a generated preview card with the title and the workspace mark, never a broken image tag.
  3. The favicon is generated from the icon at 32 and 180 px, cached per page, and regenerated when the icon changes.
  4. An export writes `title`, `description`, `icon`, `accent` and `cover` in frontmatter, and an import restores each field it recognizes and lists the ones it did not.
  5. A cover asset is exported as a file next to the Markdown and referenced by a relative path, so the export opens with its image without the app.
  6. A private page never leaks its cover through a preview service: the preview endpoint requires the share token and returns 404 without it.
  7. An icon that is a built-in icon name exports as that name and falls back to a neutral icon when the name is unknown on import, with a note.
- **Data:** none new.
- **API and events:** `GET /api/share/[token]/preview`, `GET /api/pages/[id]/favicon`; emits `page.preview.generated`.
- **UI:** share preview card, generated favicon, export frontmatter, and an import report listing unknown identity fields.
- **Repo placement:** `packages/core/src/pages/export-identity.ts` (new), handlers `apps/web/src/server/handlers/share/preview/route.ts` and `pages/favicon/route.ts` (new), tests `packages/core/tests/identity-export.test.ts` (new).
- **Dependencies:** PGS-180, PGS-182, PGS-020, PGS-106.
- **Acceptance:**
  - [ ] A page with no cover previews with a generated card and no broken image.
  - [ ] The favicon regenerates when the icon changes.
  - [ ] The preview endpoint returns 404 without a valid token.
  - [ ] An export carries all five identity fields and an import reports unknown ones.
- **Test plan:** preview test with and without a cover; favicon cache invalidation; token-less preview request; export and import round trip of all five fields.
- **Sources:** our design; `../research/obsidian-inventory-10-publish.md` for publish surfaces only, no plan rule adopted.
- **Baseline:** [ ] no share preview, favicon or identity export exists.
- **Arabic and RTL:** The preview card follows the page direction, the generated card sets direction from the title language, and the frontmatter keeps Arabic values unescaped.

### PGS-189 [ ] Identity asset limits and cleanup

- **Parent / sub-features:** parent PGS-180. Children PGS-189.1 size limits, PGS-189.2 orphan cleanup, PGS-189.3 storage accounting.
- **What it does:** Covers and uploaded icons are assets with a stated size limit, a deduplication rule and a cleanup path, so identity images never grow the workspace without a number the user can see.
- **Rules and edge cases:**
  1. The asset limit is 10 MB per image and 2 MB for an icon, stated as proposals, and both are settings with the value shown at the point of upload.
  2. An asset is deduplicated by its sha256 within a workspace, so the same image used twice is stored once and deleting one reference does not remove the bytes.
  3. An asset with no remaining reference is marked orphaned and removed after 30 days, and the settings page shows the orphaned count and size with a clean now action.
  4. Cleanup never removes an asset referenced by a trashed page, because restoring the page must restore its cover.
  5. Storage accounting shows the total asset size per workspace and the largest ten assets, so a user can find what is big.
  6. A page that shares an asset with another page keeps working when the other page is deleted, because the reference count decides removal.
  7. A failed upload leaves no asset row and no partial file, and the error states whether the size, the type or the network was the cause.
- **Data:** `assets.ref_count`, `assets.orphaned_at`; `workspace_usage(workspace_id, bytes, computed_at)`. New migration, number assigned at implementation.
- **API and events:** `POST /api/assets/cleanup`, `GET /api/workspace/usage`; emits `asset.orphaned`, `asset.cleaned`.
- **UI:** limit shown at upload, orphaned count and size in settings, a largest assets list, and a cleanup action with confirmation.
- **Repo placement:** `packages/core/src/assets/lifecycle.ts` (new), handler `apps/web/src/server/handlers/assets/cleanup/route.ts` (new), tests `packages/core/tests/asset-lifecycle.test.ts` (new).
- **Dependencies:** PGS-183, PGS-032, PGS-130.
- **Acceptance:**
  - [ ] Two identical images are stored once and share a reference count.
  - [ ] An orphaned asset is removed after 30 days and never while a trashed page references it.
  - [ ] Storage accounting lists the largest ten assets.
  - [ ] A failed upload leaves no row and no partial file.
- **Test plan:** dedup test with the same bytes twice; ref count test across three pages; cleanup with a clock; failed upload with a stubbed write.
- **Sources:** our design; limits are proposals and are not taken from any vendor page.
- **Baseline:** [ ] no asset table, no reference count and no usage accounting.
- **Arabic and RTL:** Sizes use the interface numerals and units, file names render in their own direction, and the cleanup confirmation follows the interface language.

### PGS-190 [ ] Identity accessibility and RTL

- **Parent / sub-features:** parent PGS-012. Children PGS-190.1 cover and title, PGS-190.2 icon and color, PGS-190.3 badges and tree row.
- **What it does:** The identity surfaces are readable and operable in both directions and with a screen reader: contrast holds over any cover, color never carries meaning alone, and every badge and control has a name.
- **Rules and edge cases:**
  1. A title over a cover meets at least 4.5 to 1 against the scrim in both themes, and the check is a test over a light, a mid and a dark image.
  2. The cover is decorative by default and is not announced; when a user writes alt text it is announced once as an image description.
  3. An accent color is never the only signal: the tree marker is a bar plus a tint, and a color name appears in the page menu and in the information panel.
  4. Every badge exposes its word, its state and its action in one accessible name, and a badge with an action is a button, not a span with a click handler.
  5. The icon picker is a grid with a labelled search field, arrow key movement, a live count of matches, and focus return to the icon button on close.
  6. The tree row exposes level, expanded state, current state and the urgent badges in its accessible name, and the full title is available without hover.
  7. At 200 percent zoom the cover keeps its aspect and the title over it stays readable, and the title moves below the cover when the space is too small.
  8. In a forced colors mode the accent bar, the selected row and the badge borders remain visible.
- **Data:** none.
- **API and events:** none.
- **UI:** contrast-checked scrim, decorative cover, word plus icon badges, a keyboard grid picker, and forced colors markers.
- **Repo placement:** `apps/web/src/components/pages/` (new components above), tests `apps/web/tests/page-identity-a11y.test.ts` (new).
- **Dependencies:** PGS-180 to PGS-189, PGS-012.
- **Acceptance:**
  - [ ] The title over a cover passes 4.5 to 1 on three test images in both themes.
  - [ ] A cover without alt text is not announced.
  - [ ] Every badge is a button when it has an action.
  - [ ] At 200 percent zoom the title moves below the cover when needed.
- **Test plan:** contrast computation on three images and two themes; axe run on the header, picker and tree row; forced colors check; zoom check.
- **Sources:** our design; `../research/notion-inventory-02-blocks.md` for the surfaces only.
- **Baseline:** [~] `packages/core/src/a11y/wcag.ts` holds a checklist; none of these identity surfaces exist.
- **Arabic and RTL:** The header block, the icon and the tree marker sit at the inline start and mirror in RTL. Cover images do not mirror, badges follow the interface language, and every title is isolated from the surrounding interface text.
