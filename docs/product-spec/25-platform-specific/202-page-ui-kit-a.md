# Platform UI: page-layer kit A (popover, section header, dropdown menu, accordion, icon tile)

Grounded in `apps/web/src/components/ui/{popover,section-header,dropdown-menu,accordion,icon-tile}.tsx` (read this session).

### PLAT-1421 Page popover contract

- **What it does:** popover.tsx (87 lines) is the clay-restyled Radix popover for the page layer.
- **Repo placement:** `apps/web/src/components/ui/popover.tsx`.
- **Rules:**
  - Wears the same `.panel-elevated` surface as the tooltip but with `p-4`, and is interactive: it stays open while its content has focus and closes on Escape or outside click.
  - The design-system kit in `src/ui` is untouched; the page layer composes over Radix.
  - Motion is transform/opacity only, gated by the synchronous `motionOK()` from `@/lib/motion`, because JS animation bypasses the CSS reduced-motion and e-ink kill-switches in globals.css.
  - SSR safety: Radix mounts content only while open and open state is pure client state, so entrance values never appear in server HTML; `forceMount` must not be passed.
- **Acceptance:**
  - [ ] The popover stays open while focus is inside and closes on Escape.
  - [ ] With reduced motion, no entrance animation runs.
- **Baseline:** [x] Implemented: `apps/web/src/components/ui/popover.tsx` shipped.
- **Dependencies:** radix-ui Popover; framer-motion; `@/lib/motion`.
- **Notes:** Uses `claySpring` from the motion helpers.

### PLAT-1422 Section header contract

- **What it does:** section-header.tsx (66 lines) is the clay-restyled section eyebrow row for the page layer.
- **Repo placement:** `apps/web/src/components/ui/section-header.tsx`.
- **Rules:**
  - One row: optional 14px Lucide icon, eyebrow title (uppercased via CSS, never in the data), optional count pill, and a right-aligned action slot.
  - Kit-izes three divergent uppercase-label styles found in the repo's audit, recorded descriptively.
  - Purely presentational with no client JS; no built-in margins, so rhythm flows through `className`.
- **Acceptance:**
  - [ ] Title, count pill, and action slot compose in one row.
  - [ ] Spacing comes only from the caller's className.
- **Baseline:** [x] Implemented: `apps/web/src/components/ui/section-header.tsx` shipped.
- **Dependencies:** lucide-react icons; the local `cn` helper.
- **Notes:** Consumed by dashboard widgets such as the daily loop (DISC-903).

### PLAT-1423 Dropdown menu contract

- **What it does:** dropdown-menu.tsx (324 lines) is the clay-restyled shadcn-pattern dropdown menu for the page layer.
- **Repo placement:** `apps/web/src/components/ui/dropdown-menu.tsx`.
- **Rules:**
  - Follows the shadcn composition convention: DropdownMenu, Trigger with asChild, Content, Label, Item (with destructive variant), Separator, and Sub.
  - The design-system kit in `src/ui` is untouched; pages may mix both layers freely.
- **Acceptance:**
  - [ ] The documented composition tree renders and items fire onSelect.
  - [ ] The destructive item variant styles distinctly.
- **Baseline:** [x] Implemented: `apps/web/src/components/ui/dropdown-menu.tsx` shipped.
- **Dependencies:** radix-ui menu primitives.
- **Notes:** Composition examples live in the file header.

### PLAT-1424 Accordion contract

- **What it does:** accordion.tsx (159 lines) is the clay-restyled Radix accordion for the page layer, powering the Settings section-nav redesign.
- **Repo placement:** `apps/web/src/components/ui/accordion.tsx`.
- **Rules:**
  - Motion is transform/opacity only: the reveal animates the inner div with opacity plus a slight rise; height is never animated and Radix's content-height tricks are explicitly out.
  - The reveal is gated by `motionOK()` (reduced-motion and e-ink honored).
  - SSR safety: `initial={false}` everywhere, so items open via `defaultValue` render their final state in server HTML; the entrance hides imperatively in an isomorphic layout effect (same pattern as ClayIn). Closed items unmount, so opening one replays the reveal client-side only.
- **Acceptance:**
  - [ ] A default-open item shows final state in server HTML.
  - [ ] Height never animates.
- **Baseline:** [x] Implemented: `apps/web/src/components/ui/accordion.tsx` shipped.
- **Dependencies:** radix-ui Accordion; `@/lib/motion`.
- **Notes:** The no-height-animation rule is stated in the header.

### PLAT-1425 Icon tile contract

- **What it does:** icon-tile.tsx (89 lines) is the clay-restyled sized, toned icon tile for the page layer.
- **Repo placement:** `apps/web/src/components/ui/icon-tile.tsx`.
- **Rules:**
  - Kit-izes 11 hand-rolled tile usages found in the repo's audit into one component, recorded descriptively.
  - Sizes are sm 36px, md 44px (touch law), and lg 56px.
  - Colors ride the aliased theme tokens in globals.css: `hub-accent` plus mode-aware status hues (emerald, amber, rose, sky 300-500), keeping every tone palette-aware and AA-locked; danger is rose, never red, per the repo's design-law note, recorded descriptively.
  - Purely presentational with no client JS.
- **Acceptance:**
  - [ ] Each size preset renders at its pixel size.
  - [ ] Tones resolve through the theme tokens, not hard-coded hex.
- **Baseline:** [x] Implemented: `apps/web/src/components/ui/icon-tile.tsx` shipped.
- **Dependencies:** lucide-react icons; globals.css theme tokens.
- **Notes:** The touch-law 44px middle size is the default hit area.
