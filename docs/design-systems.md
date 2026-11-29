# Design systems: theme data format and token registry

This is the token and theme half of bundle 4 (spec folders `06-page-designer` and
`07-design-marketplace`). It ships the data layer only: a theme is now a
validated document, it derives a complete set of `--hub-*` variables, it can be
checked for contrast, and it can be imported and exported. The page designer and
the marketplace screens build on top of it in later slices.

Spec ids closed by this slice: MKT-001 (format), MKT-002 (derivation), MKT-003
(allowlisted CSS output), MKT-010 (registry), MKT-011 (built-ins), MKT-012
(import and export carriers), MKT-100 to MKT-106 (registry, contrast, shape,
type, scoping), and the typography half of DSG-200 to DSG-207.

Everything lives in `packages/core/src/design-systems/`, re-exported from
`packages/core/src/design-systems.ts` and `packages/core/src/fonts.ts`.

## The document (`lhdesign` v1)

A theme is JSON, `v: 1`, validated by zod in `schema.ts`. The author writes
_seeds_, not 200 variables, and derivation fills the rest.

```jsonc
{
  "v": 1,
  "id": "my-palette", // ^[a-z0-9][a-z0-9-]{2,63}$
  "name": "My palette", // <= 80 chars
  "author": "ag", // <= 80 chars
  "license": "cc-by", // cc0 | cc-by | all-rights
  "description": "...", // <= 400 chars
  "tags": ["warm", "low-contrast"],
  "seeds": {
    "light": {
      "bg": "...",
      "surface": "...",
      "text": "...",
      "accent": "...",
      "success": "...",
      "warning": "...",
      "danger": "...",
    },
    "dark": { "...": "same shape" },
  },
  "overrides": { "light": { "--text-faint": "..." }, "dark": {} }, // <= 96 per mode
  "type": {
    "display": "serif",
    "body": "inter",
    "mono": "mono",
    "arabicDisplay": "noto-arabic",
    "arabicBody": "noto-arabic",
    "scale": 1.2,
    "bodySize": 16,
  },
  "shape": { "radius": "soft", "density": "comfortable", "elevation": "subtle" },
  "motion": { "style": "calm" },
  "marks": { "highlight": "marker", "text": "optional" },
  "derivationVersion": 1,
}
```

Rules the validator enforces, and why:

- **Seeds are required, everything else has a default.** A person opening the
  editor answers four questions (background, surface, text, accent) and gets a
  legal theme. Status colours default to hues rotated off the accent, so a theme
  never inherits the wrong brand's green.
- **Colours are parsed, not pattern-matched.** `parseColor` in `color.ts`
  accepts hex, `rgb()`/`rgba()`, `hsl()`/`hsla()`, `oklch()` and the CSS named
  colours, and returns normalized sRGB. It uses `Object.hasOwn` for the named
  table, requires hex bodies to match `/^[0-9a-fA-F]+$/` and rejects non-finite
  rgb channels. This closes the class of values that would otherwise slip a
  `'toString' in NAMED` check or a `#ggg` hex and produce `undefined` in CSS.
- **Override keys must exist in the registry and be themeable.** An unknown key
  is an error with a path, not silently dropped: a typo in `--text-faint` would
  otherwise ship as an invisible change the author cannot find (rule 5 of the
  spec's honesty section).
- **Values may not contain `url(`, `expression(`, `javascript:`, `@import` or
  `</style>`.** The generator is the only writer of CSS, but the value strings
  come from an imported file, so the check happens at validation time and again
  in `isSafeDeclaration` at generation time.
- **A whole document is capped at 32 KB.** A shareable theme that is bigger than
  that is a theme trying to be a stylesheet.

`migrateDesignDocument` runs the version chain (`DESIGN_MIGRATIONS`, empty at v1)
before validation, so a v1 file keeps loading after the format moves to v2.
`derivationVersion` is stored in the document: when derivation changes, old
themes are re-derived rather than frozen.

## Token registry (MKT-010, MKT-100)

`registry.ts` holds every `--hub-*` name the app reads, with a type
(`color` | `length` | `number` | `duration` | `font` | `shadow` | `easing`),
bounds, a family (`surface`, `text`, `border`, `accent`, `status`, `danger`,
`type`, `space`, `radius`, `shadow`, `motion`, `layout`) and whether a theme may
set it (`themeable`).

Two tests keep it honest:

- `registryDrift()` compares the registry against `apps/web/app/globals.css` and
  fails when a token exists in one and not the other. CSS stays the source of
  truth; the registry is the typed mirror.
- `deprecatedTokens()` and `currentTokenName()` carry old names forward so an
  imported theme using a renamed token still applies.

`isThemeSurfaceProperty` and `THEMEABLE_PREFIXES` decide what a theme is allowed
to touch. Layout, spacing and z-index are deliberately _not_ themeable: a theme
that can change the grid can break every screen, and the spec puts layout in the
page designer, not the palette.

## Derivation (MKT-002, MKT-101)

`deriveTokens(doc, mode)` is a pure function: seeds in, a complete `TokenMap`
out. It never reads the DOM and never reads storage, so the editor preview, the
server render and the tests all see the same values.

The pipeline:

1. `resolveSeeds` normalizes seeds and rotates the accent hue into status hues
   (success, warning, danger) unless the author set them.
2. Surfaces come from `bg` and `surface` by OKLab lightness steps; borders are
   the surface moved a small step toward the text colour.
3. Text levels (`--text-strong` … `--text-faint`) are the text seed at fixed
   contrast targets against their own surface.
4. Accent ramps (`--ac-soft`, `--ac`, `--ac-strong`, `--ac-text`) keep the
   accent's chroma and move lightness, so a soft accent still reads as the same
   hue.
5. `shape`, `type` and `motion` map choices onto the existing token names, so
   the CSS side did not need a single change.
6. Overrides apply last, after derivation, and are recorded in the report.

`autofixTokens` then walks the required contrast pairs, worst first, nudging one
token's lightness at a time (`FIX_STEP`, capped at `FIX_MAX_ITERATIONS`) and
recording every move as an `Adjustment` with the pair id that caused it. Pairs
that no lightness move can repair come back in `unfixable` and are shown to the
author instead of being hidden. `closestPassingLightness` is the single-step
helper the editor uses when the author drags one text token.

`deriveDesign` and `deriveMode` are the convenience wrappers used by the editor
and the CSS generator.

## Contrast (MKT-102)

`pairs.ts` splits the table into **required** and **advisory** pairs, and this is
the one judgement call in the slice worth spelling out.

- Required: the four text levels on the four surfaces, status and danger text on
  their surfaces, accent text on the page, and white on `--ac-strong` and
  `--danger-strong`. These are pairs where failing makes text unreadable, and
  every built-in design passes them.
- Advisory: borders against surfaces (1.1:1 to 2.4:1 by design), white on status
  _fills_ (used for badges, not body copy), text on `--danger-soft`, and accent
  text on `--ac-soft`.

The shipped palettes in `globals.css` do not meet 3:1 on borders and do not put
white on status fills at 4.5:1. A single flat table would make all seven
built-in designs illegal on day one, which is not a useful gate. The split keeps
the gate meaningful for reading and reports the rest as warnings. Ratios are
computed on normalized sRGB with the WCAG relative-luminance formula;
`contrastReport`, `worstFirst`, `formatRatio` and `describeFailure` are the whole
surface, and `resolveColorRef` follows `var(--x)` indirection inside a token set
so a pair can reference a token rather than a literal.

## CSS output (MKT-003)

`generateDesignCss` writes only declarations built from registry names and
validated values, one block per mode, prefixed by a selector from `selector.ts`.
`generateScopedCss` wraps the block in a scope (`.lh-design-preview[data-design="id"]`)
for the editor's live preview, and `emittedTokenNames` / `touchedFamilies` let a
test assert that a theme emits exactly the tokens it claims. No author string is
ever concatenated into a selector.

## Where a design lives (MKT-105)

- `<style id="lh-design">` carries the active design's tokens.
- `data-design="<id>"` on `<html>` names the active design.
- `lh-design-active` in local storage remembers it across reloads.
- `?theme=reset` (`isDesignResetRequested`) drops back to the shipped palette,
  which is the escape hatch when a design makes the settings page unreadable.
- `sanitizeDesignId` and `designSelector` keep ids out of selector injection.

## Import and export (MKT-012)

Three carriers, all in `share.ts`:

1. **File.** `exportDesignFile` produces pretty-printed JSON with a stable key
   order; `importDesignFile` reads text, migrates, validates and returns the
   document plus warnings.
2. **Share string.** `encodeShareString` produces `lhd1.<base64url>` where the
   payload is `checksum + deflate(document)`. Decoding enforces
   `SHARE_STRING_MAX_CHARS` (8 KB) on the input, `SHARE_DECODED_MAX_BYTES`
   (64 KB) after inflation and the FNV-1a checksum before parsing. `inflateCapped`
   inflates with the cap rather than after it, so a zip bomb cannot allocate
   first and check second.
3. **Link.** `designDeepLink` (`learninghub://design/<id>`) and `designWebLink`
   for the marketplace URL shape, plus `parseDesignLink` for both. Links carry
   the id only; the document is fetched.

## Built-in designs (MKT-011)

`builtin-data.ts` is generated from `apps/web/app/globals.css` by
`scripts/emit-builtin.ts` and carries all seven shipped palettes (atelier, calm,
forest, ocean, sunset, blossom, midnight) as `lhdesign` documents, each with a
**full set of themeable-token overrides** for both modes.

That last part matters: the built-ins must reproduce the CSS exactly, not
approximately. Deriving them from four seeds would drift the moment a hand-tuned
value in `globals.css` changed. `builtin.test.ts` asserts, for every palette and
both modes, that the derived document equals the CSS values for every themeable
token, so the generator cannot fall behind the stylesheet.

`startFromBuiltin(id)` is how the editor opens a copy of a built-in; the copy
gets a new id and is editable, the original never is.

## Fonts

`fonts/registry.ts` is the allowlisted font set: keys, family stacks, weights,
subsets and the CSS variable each one binds (`--font-heading`, `--font-serif`,
`--font-body`, plus the Arabic pair). The document stores _keys_, never font
families or URLs, so a theme cannot request an arbitrary webfont. `next/font`
in `apps/web/app/layout.tsx` loads the families; a theme selects among them.

## Not in this slice

The token editor screen, the marketplace pages, the design table and the API
routes come next, in this order: database and sync, API handlers, the
`/settings/design` editor with live preview and the contrast panel, then
`ThemeSync` reading `data-design`. The page designer half of bundle 4 waits for
the block model (bundle 1).

## Repo note

`AGENTS.md` in this repo says tests and builds must not be run locally. The
assignment for this slice says the opposite (tests passing locally before push),
and the branch was verified locally: `vitest` for the design-system suites,
`tsc --noEmit` for `packages/core`, `eslint` and `prettier`. No test, build or
generator run touches the network or any external system.
