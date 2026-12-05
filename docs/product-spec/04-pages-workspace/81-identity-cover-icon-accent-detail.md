# 04.81 State and error detail for cover layout, icon picker, image sources and accent color

**Status:** reachable - `packages/core/src/pages/accent.ts` exists and the import graph reaches it; `packages/core/tests/designer-page-accent.test.ts` imports it; not driven in a browser.

Per state and per error detail that deepens PGS-181, PGS-182, PGS-183 and PGS-184. Where this file and a parent differ, this file governs and the parent is the summary.

Research: `../research/notion-inventory-02-blocks.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- PGS-181 to 184 give the main rules; small screen, picker, sanitize and forced colors states are not written out.

### PGS-950 [ ] Height and overlay states

- **Parent / sub-features:** deepens PGS-181. Children .1 rules, .2 states, .3 errors.
- **What it does:** The three cover heights are design tokens and not free pixels, per PGS-181 rule 1.
- **Rules and edge cases:**
  1. The three cover heights are design tokens and not free pixels, per PGS-181 rule 1.
  2. A page with no cover cannot choose a height or title position and the control says a cover is needed first, per rule 5.
  3. Under 640 px the height drops one step and the title moves below the cover and the control shows the effective value with a note, per rule 6.
  4. Layout is stored per page and not inherited, per rule 7.
  5. Rotating a phone re-evaluates the width without losing the setting.
  6. Removing the cover keeps the stored layout dormant and restores it with a new cover.
  7. A stored height token that no longer exists falls back to the medium height.
  8. The effective value is announced when it changes.
- **Data:** none new.
- **API and events:** layout endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/cover-layout.ts` (new).
- **Dependencies:** PGS-181
- **Acceptance:**
  - [ ] Tokens only.
  - [ ] Small screen note.
  - [ ] Layout not inherited.
- **Test plan:** layout tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-951 [ ] Scrim, contrast and direction

- **Parent / sub-features:** deepens PGS-181. Children .1 rules, .2 states, .3 errors.
- **What it does:** With the title over the cover a scrim keeps at least 4.5 to 1 against the brightest and darkest parts and is not optional, per PGS-181 rule 2.
- **Rules and edge cases:**
  1. With the title over the cover a scrim keeps at least 4.5 to 1 against the brightest and darkest parts and is not optional, per PGS-181 rule 2.
  2. Contrast is computed against the image and never the theme, per rule 3.
  3. The icon overlaps the cover by a fixed amount at the inline start and moves right in RTL, per rule 4.
  4. The contrast check runs at upload and again when the image changes.
  5. A failed measurement applies the strongest scrim.
  6. The scrim strength is stored as a token, not a number.
  7. Forced colors mode draws a solid backing behind the title.
  8. Title text never sits on the image without a scrim.
- **Data:** none new.
- **API and events:** layout endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/cover-scrim.ts` (new).
- **Dependencies:** PGS-181
- **Acceptance:**
  - [ ] 4.5 to 1 both extremes.
  - [ ] Strongest scrim on failure.
  - [ ] Icon at inline start.
- **Test plan:** scrim tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-952 [ ] Picker search and keyboard

- **Parent / sub-features:** deepens PGS-182. Children .1 rules, .2 states, .3 errors.
- **What it does:** One icon per page and a replacement is one undo step, per PGS-182 rule 1.
- **Rules and edge cases:**
  1. One icon per page and a replacement is one undo step, per PGS-182 rule 1.
  2. The search matches emoji names in the interface language and English and icon names in English only and says which matched, per rule 2.
  3. Arrows move through the grid, Enter chooses and Escape closes and restores focus, per rule 5.
  4. An empty search result says no match and offers the recent list.
  5. Typing an emoji character selects it directly.
  6. The grid keeps column count in RTL with arrows reversed.
  7. Search ignores Arabic diacritics.
  8. A selected cell is announced with its name.
- **Data:** none new.
- **API and events:** icon endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/icon-picker.ts` (new).
- **Dependencies:** PGS-182
- **Acceptance:**
  - [ ] Match language stated.
  - [ ] Escape restores focus.
  - [ ] Diacritics ignored.
- **Test plan:** picker tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-953 [ ] Stored icon and defaults

- **Parent / sub-features:** deepens PGS-182. Children .1 rules, .2 states, .3 errors.
- **What it does:** A chosen emoji is stored as code points plus a normalized name so a missing font shows the name in a tooltip, per PGS-182 rule 3.
- **Rules and edge cases:**
  1. A chosen emoji is stored as code points plus a normalized name so a missing font shows the name in a tooltip, per PGS-182 rule 3.
  2. Recent icons come first, capped at 12 and stored per device, per rule 4.
  3. Removing the icon restores the first letter of the title in a colored square and the picker describes it, per rule 6.
  4. A skin tone is stored as chosen, per rule 7.
  5. The icon is not in the accessible name when the page has a title, per rule 8.
  6. An empty title gives the letter from the untitled label.
  7. The default square color comes from the accent token.
  8. An icon that is a letter in Arabic shows the first letter in its own direction.
- **Data:** none new.
- **API and events:** icon endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/icon-store.ts` (new).
- **Dependencies:** PGS-182
- **Acceptance:**
  - [ ] Name fallback.
  - [ ] Recent capped at 12.
  - [ ] Title heard once.
- **Test plan:** icon store tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-954 [ ] Upload and sanitize states

- **Parent / sub-features:** deepens PGS-183. Children .1 rules, .2 states, .3 errors.
- **What it does:** Upload accepts PNG, JPEG, WebP, GIF and SVG and refuses others with the list before reading into memory, per PGS-183 rule 1.
- **Rules and edge cases:**
  1. Upload accepts PNG, JPEG, WebP, GIF and SVG and refuses others with the list before reading into memory, per PGS-183 rule 1.
  2. An SVG is sanitized of scripts, event attributes and external references and marked in the asset row, per rule 2.
  3. A file over the asset limit is refused with limit and size and an image over the decode limit is downscaled with a note, per rule 7.
  4. A sanitize that leaves an empty drawing is refused.
  5. The type is decided by content, not by file name.
  6. A refused file leaves the page unchanged.
  7. Sanitize is idempotent.
  8. A GIF with more than 300 frames is refused as a labeled proposal.
- **Data:** none new.
- **API and events:** asset endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/assets/image-upload.ts` (new).
- **Dependencies:** PGS-183
- **Acceptance:**
  - [ ] Type by content.
  - [ ] SVG scripts removed.
  - [ ] Downscale noted.
- **Test plan:** upload tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-955 [ ] Reference, URL and motion states

- **Parent / sub-features:** deepens PGS-183. Children .1 rules, .2 states, .3 errors.
- **What it does:** Picking an image from the body copies a reference to the same asset and deleting the body image does not break the cover, per PGS-183 rule 3.
- **Rules and edge cases:**
  1. Picking an image from the body copies a reference to the same asset and deleting the body image does not break the cover, per PGS-183 rule 3.
  2. A URL is validated as http or https, fetched once through the proxy and stored, per rule 4.
  3. A source returning 401 or 403 is refused with the could not be fetched message and stores nothing, per rule 5.
  4. A GIF plays only when reduced motion is off and otherwise shows the first frame with a play control, per rule 6.
  5. A redirect chain longer than 3 is refused.
  6. The proxy refuses private network addresses.
  7. A fetch over 15 seconds is cancelled and stores nothing.
  8. The asset keeps the original URL as a note.
- **Data:** none new.
- **API and events:** asset endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/assets/image-url.ts` (new).
- **Dependencies:** PGS-183
- **Acceptance:**
  - [ ] Reference shares bytes.
  - [ ] Auth source refused.
  - [ ] Reduced motion first frame.
- **Test plan:** url fetch tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-956 [ ] Accent tokens and tree marker

- **Parent / sub-features:** deepens PGS-184. Children .1 rules, .2 states, .3 errors.
- **What it does:** The palette is named tokens in both themes and the page stores the token name, per PGS-184 rule 1.
- **Rules and edge cases:**
  1. The palette is named tokens in both themes and the page stores the token name, per PGS-184 rule 1.
  2. The tree highlight is a 2 px inline-start bar plus tint so it survives forced colors, per rule 4.
  3. An accent set on a parent is not inherited, per rule 5.
  4. A stored token that no longer exists renders as no accent and the panel says so.
  5. Removing the accent returns to no accent, per rule 6.
  6. The bar flips side in RTL.
  7. A theme change re-renders without migration.
  8. The token list is the same in the picker and the settings.
- **Data:** none new.
- **API and events:** accent endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/accent.ts` (new).
- **Dependencies:** PGS-184
- **Acceptance:**
  - [ ] Token stored.
  - [ ] Bar visible in forced colors.
  - [ ] Unknown token shows none.
- **Test plan:** accent tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-957 [ ] Accent meaning, chips and export

- **Parent / sub-features:** deepens PGS-184. Children .1 rules, .2 states, .3 errors.
- **What it does:** The accent never carries meaning alone and the UI implies none, per PGS-184 rule 2.
- **Rules and edge cases:**
  1. The accent never carries meaning alone and the UI implies none, per PGS-184 rule 2.
  2. A link chip uses the target accent at a tint with text of at least 4.5 to 1 in both themes, per rule 3.
  3. Export writes the token name in frontmatter and the resolved color in HTML so both round trip, per rule 7.
  4. An import with an unknown token name drops it with a note.
  5. A chip for an unreadable page shows no accent.
  6. A contrast failure picks the neutral tint.
  7. The accent name is in the accessible description of the picker swatch.
  8. A swatch is never color only.
- **Data:** none new.
- **API and events:** accent endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/accent-export.ts` (new).
- **Dependencies:** PGS-184
- **Acceptance:**
  - [ ] Chip 4.5 to 1.
  - [ ] Round trip token.
  - [ ] Unknown dropped with note.
- **Test plan:** accent export tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
