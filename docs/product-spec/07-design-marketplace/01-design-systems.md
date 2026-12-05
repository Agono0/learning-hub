# 07.01 Design-system marketplace

Users can create, publish, share and import custom design systems (themes and tokens), and the same pipeline carries dashboard layouts (`../06-page-designer/`) and page templates.

Research note: AppFlowy has no runtime end-user plugin marketplace by design (plugins are injected at compile time, see `../research/appflowy-inventory-08-plugins.md`). Its template gallery copies content into a workspace. So this feature has no direct counterpart to copy. It is built from the repo's own pieces: the token system and contrast tests, the signed-request worker, and the community library.

## What exists

- Tokens: `--hub-*` CSS variables and `[data-theme]` palettes in `apps/web/app/globals.css`, switched by `ThemeSync.tsx`. Palettes are a fixed list in code. Light and dark are separate blocks.
- Gates: contrast tests (`tests/design-token-contrast.test.ts`, `token-contrast.test.ts`) enforce WCAG AA for every palette in both modes. `packages/core/src/design-tokens` has the color math (sRGB, OKLab, `color-mix`, `var()` resolution) usable outside tests.
- Worker: `apps/worker/src/index.ts` has community library routes, signed publish (`library/publish`, 512 KB cap, device-key attribution), search and download, content-safety filter (`filterContentSafety`), and `communityItemSchema` limited to `deck` and `course`.
- Missing: a data format for a design system, an editor, a safe import path, and library item types for themes and layouts.

## Design rules

1. A design system is data only: colors, type scale, radii, spacing, motion durations, shadow recipes. It cannot contain CSS text, URLs to fetch, scripts, `@import` or arbitrary property names. Applying it means setting a fixed, allowlisted set of CSS variables.
2. Accessibility is a gate, not a suggestion. A theme cannot be applied, published or imported as "ready" if any required pair fails AA in either mode. The editor can fix pairs automatically.
3. Fonts are chosen from a bundled set plus a safe system stack. No remote font loading in v1 (privacy and speed). Optional user-supplied fonts are a later, local-only feature.
4. Importing is previewed in a sandboxed preview before anything changes. One click reverts.
5. Marketplace content is moderated and reportable. Nothing is published without a verified device key.

### MKT-001 [ ] Design system format (`lhdesign`)

Source: Learning HUB (tokens), Wonderspace (shared themes by link; idea only), Notion (none)
Priority: P0 Effort: L Depends on: existing tokens
Existing code: `globals.css` palettes, `packages/core/src/design-tokens`
Summary: A versioned JSON document that fully describes a theme. Light and dark are two token sets under one id. Colors are stored as OKLCH or sRGB hex, and derived tokens (hover, subtle backgrounds) are computed so the author sets few values.
Data model:

```
DesignSystem {
  v: 1, id, name, author, license: 'cc0' | 'cc-by' | 'all-rights',
  description?, tags[], preview?: PreviewSpec,
  seeds: { light: Seeds, dark: Seeds },      // few author choices
  overrides?: { light?: TokenMap, dark?: TokenMap }, // allowlisted names only
  type: { display: FontKey, body: FontKey, mono: FontKey, scale: 1.125 | 1.2 | 1.25 },
  shape: { radius: 'sharp' | 'soft' | 'round' | 'clay', density: 'compact' | 'comfortable' | 'spacious' },
  motion: { style: 'none' | 'calm' | 'lively' },
  marks: MarkTokens                          // text and highlight colors for BLK-022
}
Seeds { bg, surface, text, accent, accent2?, success, warning, danger }
```

Allowlist: only token names in a registry (`HUB_TOKEN_NAMES`) may appear in `overrides`. Values must parse as colors, lengths within bounds, or enumerated keywords.
Acceptance:

- Schema rejects unknown top-level keys and unknown token names with a path in the error.
- Values like `url(...)`, `expression(...)`, `;`, `}` and `/*` are rejected anywhere in a value (fuzz test).
- Document size cap 32 KB.
- Round trip: parse, serialize, parse gives equal documents.
  Sub-features:
- [ ] MKT-001.1 Schema and validators in `packages/core/src/design-systems/`.
- [ ] MKT-001.2 Token name registry generated from `globals.css` (a test fails when a token is added to CSS without a registry decision).
- [ ] MKT-001.3 Fuzz and hostile value tests.
- [ ] MKT-001.4 Version field and migration chain.

### MKT-002 [ ] Token derivation

Source: Learning HUB
Priority: P0 Effort: M Depends on: MKT-001
Existing code: `design-tokens/index` color math
Summary: From seeds produce the full `--hub-*` set: surfaces in 4 steps, borders, text levels, accent strong, mid, soft, deep, status colors, focus ring, selection, mark tokens. Uses OKLab so lightness steps look even.
Acceptance:

- Deterministic: same seeds give byte-identical tokens.
- For random seeds that pass the seed-level checks, the derived set passes AA for every required pair (property test over 5,000 seeds); seeds that cannot pass are reported with the failing pair, not silently adjusted.
- Existing palettes (calm, forest, ocean, sunset, blossom, midnight, atelier) can be expressed as seeds and derive within a small tolerance of their hand-tuned values (documented per token).
  Sub-features:
- [ ] MKT-002.1 Derivation functions.
- [ ] MKT-002.2 Pair table: every foreground and background pair that must meet AA (text, secondary text 4.5:1; large text and UI components 3:1).
- [ ] MKT-002.3 Auto-fix: nudge lightness along the OKLab L axis until pairs pass, with a record of changes shown to the user.
- [ ] MKT-002.4 Port of existing palettes to seeds (optional, behind a test that shows differences).

### MKT-003 [ ] Applying a design system safely

Source: Learning HUB
Priority: P0 Effort: M Depends on: MKT-002
Existing code: `ThemeSync.tsx`
Summary: The app sets variables on a dedicated `<style id="lh-design">` element created from the allowlist, never from the raw document. Removing it returns to the built-in palette. Per-surface scoping for layouts (DSG-050) uses a class and the same generator.
Acceptance:

- Generated CSS contains only `--hub-*` and `--theme-*` custom properties and the font-family stack values from the bundled map.
- A test feeds hostile documents and asserts the generated CSS equals the allowlisted subset.
- First paint has no flash: the last applied design is inlined in the init script from local storage.
- A CSP-compatible implementation (no `unsafe-inline` additions beyond what already exists).
  Sub-features:
- [ ] MKT-003.1 CSS generator from `DesignSystem`.
- [ ] MKT-003.2 Init script integration and no-flash test.
- [ ] MKT-003.3 Scoped application for layouts.
- [ ] MKT-003.4 Panic revert: `?theme=reset` and a Settings button restore the default even if the active design breaks the UI.

### MKT-004 [ ] Fonts for design systems

Source: Learning HUB (Newsreader serif display exists on the atelier theme)
Priority: P1 Effort: M Depends on: MKT-001
Existing code: font setup in `apps/web/app/layout.tsx`
Summary: A bundled set of open-license fonts (display serif, humanist sans, geometric sans, mono, an Arabic naskh and an Arabic sans) loaded on demand. Designs reference font keys, never URLs.
Acceptance:

- Every font entry lists its license and is checked in CI against an allowlist of licenses.
- Arabic text always has a matching Arabic family in each pairing (no fallback to tofu).
- Fonts load with `font-display: swap` and are cached for offline use.
  Sub-features:
- [ ] MKT-004.1 Font registry with license metadata.
- [ ] MKT-004.2 Lazy loading and offline caching.
- [ ] MKT-004.3 Arabic pairing table.
- [ ] MKT-004.4 Optional local user font (file picked on this device only, never uploaded or shared).

## Editor

### MKT-010 [ ] Theme editor

Source: Learning HUB, Wonderspace (theme browsing; idea only)
Priority: P0 Effort: L Depends on: MKT-002
Existing code: palette list in `app/settings/page.tsx`
Summary: A route `/settings/design` with a live editor: seed pickers for light and dark side by side, type pairing, shape, density and motion controls, and a live preview pane showing real components (dashboard widgets, a note page, a table, buttons, inputs, a card).
UX: changes apply to the preview only until "Use this theme". A contrast panel lists every pair with its ratio and a pass or fail badge, with a fix button. Undo and redo.
Acceptance:

- Preview renders in an isolated container with scoped variables (the app chrome does not change while editing).
- A failing pair blocks "Use this theme" and "Publish", and a non-blocking "Fix automatically" resolves it.
- Keyboard accessible, color inputs have text fields for hex and OKLCH.
- Editing never takes more than one frame to update the preview on the reference laptop.
  Sub-features:
- [ ] MKT-010.1 Editor route and state.
- [ ] MKT-010.2 Seed controls with a color picker that supports OKLCH.
- [ ] MKT-010.3 Preview pane with real components.
- [ ] MKT-010.4 Contrast panel and auto-fix.
- [ ] MKT-010.5 Type, shape, density, motion controls.
- [ ] MKT-010.6 Light and dark side by side with a link toggle.
- [ ] MKT-010.7 Start from any built-in theme, duplicate, rename, delete.
- [ ] MKT-010.8 Image-to-palette: pick a photo, extract dominant colors locally, propose seeds.

### MKT-011 [ ] Local library of designs

Source: Learning HUB
Priority: P0 Effort: M Depends on: MKT-001
Existing code: none
Summary: Created and imported designs live in a `designs` table (migration 045), synced. The active design id is a device setting. Built-in palettes appear in the same list as read-only entries.
Acceptance: a deleted active design falls back to the default and tells the user; duplicate ids on import get a new local id and keep the origin id for update checks.
Sub-features:

- [ ] MKT-011.1 Table and repository.
- [ ] MKT-011.2 List UI with preview chips, duplicate, export, delete.
- [ ] MKT-011.3 Active design setting per device and per layout.

### MKT-012 [ ] Share and import by file, link and string

Source: Wonderspace (public share links for themes; observed link style `/share/<id>`, details unverified), Learning HUB (share strings exist for decks)
Priority: P0 Effort: M Depends on: MKT-001
Existing code: `packages/core/src/share*`
Summary: Export as a `.lhdesign` file, a compact share string (base64url of deflated JSON with a checksum), or a link to a marketplace entry. Import from any of them through one dialog with a validated preview.
Acceptance:

- Strings over 8 KB are rejected before decoding (zip-bomb guard, decoded size capped at 64 KB).
- The preview shows the design applied to a sample page and the contrast report, and lists exactly what will be stored.
- Importing never changes the active theme until the user confirms.
  Sub-features:
- [ ] MKT-012.1 File export and import.
- [ ] MKT-012.2 Share string codec with limits and checksum.
- [ ] MKT-012.3 Import dialog with preview and report.
- [ ] MKT-012.4 Deep link `learninghub://design/<id>` (native) and web equivalent.

## Marketplace

### MKT-020 [ ] Library item types for designs, layouts and templates

Source: Learning HUB
Priority: P0 Effort: M Depends on: worker community library, MKT-001
Existing code: `communityItemSchema` (deck, course) in `packages/core/src/online/index.ts`, worker routes, migration `0001_initial.sql`
Summary: Extend the community library with `design`, `layout` and `page-template` item types. The share string carries the document. Server stores it as an opaque string with a size cap and validates it with the same schema code as the client.
Data model: add `type` values, a `preview_hash`, `contrast_report` (computed on the server at publish), and `license`. Migration `0002` in `apps/worker/migrations`.
Acceptance:

- Old clients ignore unknown types (the schema's enum is read leniently on the client) and do not crash.
- Publish validates the document server-side and rejects invalid ones with the validation path.
- The server recomputes the contrast report and refuses items with a failing required pair.
  Sub-features:
- [ ] MKT-020.1 Schema and migration.
- [ ] MKT-020.2 Server validation reuse (shared core package imported by the worker).
- [ ] MKT-020.3 Lenient client parsing of unknown types.
- [ ] MKT-020.4 Server contrast gate.

### MKT-021 [ ] Publish flow

Source: Learning HUB
Priority: P0 Effort: M Depends on: MKT-020
Existing code: signed publish in `apps/worker/src/signed-request.ts`
Summary: From the editor: Publish opens a form (name, description, tags, license, preview screenshot generated locally), shows the exact data that will leave the device, then sends a signed request. Authorship is attributed to the device key (`authorVerified`). Unpublish is available to the same key.
Acceptance:

- Nothing is sent before an explicit confirm that lists the payload size and fields.
- Name and description pass `filterContentSafety`.
- Rate limit: 5 publishes per hour per key, enforced on the worker.
- Unpublish removes the item from search immediately and from downloads within a minute.
  Sub-features:
- [ ] MKT-021.1 Publish form and payload preview.
- [ ] MKT-021.2 Screenshot generation of the preview locally (canvas render, no network).
- [ ] MKT-021.3 Signed publish and unpublish endpoints.
- [ ] MKT-021.4 Per-key rate limit and storage quota (20 items).
- [ ] MKT-021.5 License choice displayed on the entry and honored on remix.

### MKT-022 [ ] Browse, search, preview and install

Source: Learning HUB, Wonderspace (theme gallery with categories like cafe, nature, anime; idea only)
Priority: P0 Effort: L Depends on: MKT-020
Existing code: library search route, `app/online`
Summary: A marketplace page with tabs (Themes, Layouts, Templates), search, tag filters, sort (new, popular, top rated), and a detail page with live preview, contrast report, license and author. "Try" applies it temporarily for 60 seconds with a countdown and a revert button. "Install" saves it locally.
Acceptance:

- Search is paged and returns in under 400 ms for 10,000 items (indexed).
- The preview uses the sandboxed preview component and never applies globally until Try.
- Offline: installed items work, the marketplace shows a cached list with an offline notice.
- Items from blocked authors or reported items are hidden.
  Sub-features:
- [ ] MKT-022.1 Browse and search UI.
- [ ] MKT-022.2 Detail page with live preview.
- [ ] MKT-022.3 Try (temporary) and Install.
- [ ] MKT-022.4 Offline cache of listings.
- [ ] MKT-022.5 Download counter (increment once per device key per item).

### MKT-023 [ ] Ratings, reports and moderation

Source: Learning HUB
Priority: P1 Effort: M Depends on: MKT-022
Existing code: `filterContentSafety`, rating column in the library table
Summary: Signed one-vote ratings (one per key per item, changeable), a report button with reasons, automatic hiding after N independent reports pending review, and an admin-only review route that is not part of the public app.
Acceptance:

- A key cannot rate its own item.
- Report floods are limited (10 per hour per key).
- A hidden item stays downloadable by those who already installed it (no remote breakage) but cannot be newly installed.
  Sub-features:
- [ ] MKT-023.1 Rating endpoints and UI.
- [ ] MKT-023.2 Report endpoint and reasons.
- [ ] MKT-023.3 Auto-hide threshold and review queue.
- [ ] MKT-023.4 Block author (local setting).

### MKT-024 [ ] Versions, updates and remix

Source: Learning HUB
Priority: P2 Effort: M Depends on: MKT-021
Summary: Authors publish new versions of an item. Installed copies show "Update available" and a diff preview (changed seeds and tokens). Remixing creates a local copy with `derivedFrom` set and respects the license (all-rights items cannot be remixed or republished).
Acceptance: updates never apply silently; a user can pin a version; `derivedFrom` credit is shown on remixes.
Sub-features:

- [ ] MKT-024.1 Version history per item.
- [ ] MKT-024.2 Update check and diff preview.
- [ ] MKT-024.3 Remix and license enforcement.

### MKT-025 [ ] Collections and featured

Source: Wonderspace (curated categories; idea only)
Priority: P3 Effort: S Depends on: MKT-022
Summary: Curated collections ("Calm for exams", "Dark and quiet") and a featured row maintained from a signed JSON manifest hosted with the app.
Acceptance: the manifest is signed and verified, and a bad signature falls back to no featured row.
Sub-features:

- [ ] MKT-025.1 Manifest format and signature check.
- [ ] MKT-025.2 Featured and collections UI.

### MKT-030 [ ] Layout and template marketplace extras

Source: Learning HUB
Priority: P2 Effort: M Depends on: MKT-020, DSG-060
Summary: Layout items declare required widgets and data bindings. The install dialog shows what is needed ("needs: database with a Status property") and the binding mapping step (DSG-060.3).
Acceptance: installing never creates or deletes user data without a visible confirmation; missing widgets show placeholders.
Sub-features:

- [ ] MKT-030.1 Requirement declaration and check.
- [ ] MKT-030.2 Binding wizard.
- [ ] MKT-030.3 Template packs that include databases with sample rows (flagged, removable in one action).

### MKT-040 [ ] Security review checklist (blocking before any public launch)

Source: Learning HUB
Priority: P0 Effort: M Depends on: MKT-001 to MKT-023
Summary: Items that must pass before the marketplace is exposed to others:

- Hostile document fuzzing on client and server with identical validators.
- CSS output is allowlist-only, tested.
- No remote fetch triggered by any design field.
- Payload size caps at every layer (HTTP body cap, decoded string cap, document cap).
- Signed requests for every write, rate limits, quotas.
- Content safety on all free text, and an Arabic-aware word list.
- Rollback: a kill switch (worker flag) that hides the marketplace without a client release.
  Acceptance: a written threat model in `docs/design-marketplace-threat-model.md`, reviewed, with tests linked for each row.
  Sub-features:
- [ ] MKT-040.1 Threat model document.
- [ ] MKT-040.2 Fuzz and allowlist tests wired in CI.
- [ ] MKT-040.3 Kill switch.
