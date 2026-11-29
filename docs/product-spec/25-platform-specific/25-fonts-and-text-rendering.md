# 25. Platform-specific: fonts and text rendering

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per text rendering concern.

### PLAT-290 Font stack per platform

- **Parent / sub-features:** PLAT-001, PLAT-040, PLAT-080.
- **What it does:** Which fonts render UI text on each platform.
- **Rules and edge cases:**
  1. The stack prefers the platform system font on every platform; no bundled display font ships in v1 (new rule; keeps bundle size and licensing simple).
  2. Arabic renders through the platform's Arabic-capable system font; the stack never falls back to a font that breaks Arabic shaping (new rule).
  3. Code, IDs and pairing codes render in a monospace stack on every platform (new rule).
  4. Font loading never blocks first paint; fallback rendering is acceptable during load (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Global styles.
- **Repo placement:** `apps/web` styles (`unknown`: confirm location).
- **Dependencies:** None.
- **Acceptance:**
  - [ ] Arabic shaping is correct on every platform.
  - [ ] Codes render monospace everywhere.
- **Test plan:** Font audit per platform in English and Arabic.
- **Sources:** Platform font conventions; rules ours.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Core of rule 2.

### PLAT-291 Text scaling and Dynamic Type

- **Parent / sub-features:** PLAT-290.
- **What it does:** Respecting user text-size settings.
- **Rules and edge cases:**
  1. Every platform's text-size setting scales app text: iOS Dynamic Type, Android font scale, browser zoom and OS text scaling on desktop (new rule).
  2. Layouts survive 200 percent text scale without truncation of critical actions; content may scroll (new rule).
  3. Code and tabular data may pin their size when scaling would break alignment, with the exception documented per surface (new rule).
  4. No fixed pixel heights on text containers (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** All surfaces.
- **Repo placement:** Global styles and components (`unknown`).
- **Dependencies:** PLAT-290; lane 11 owns the broader accessibility rules.
- **Cross-references:** Overlapping but distinct: PLAT-492 cover the same scenario from their own edge-file angles; this entry is canonical for the general case (recorded in the duplicate-reconciliation pass).
- **Acceptance:**
  - [ ] 200 percent scale keeps critical actions reachable.
- **Test plan:** Scale walkthroughs per platform.
- **Sources:** Platform text-scaling conventions; rules ours.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Arabic line heights checked at scale.

### PLAT-292 Bidirectional text isolation

- **Parent / sub-features:** PLAT-290.
- **What it does:** Mixed-direction text rendering rules.
- **Rules and edge cases:**
  1. User content is direction-isolated from surrounding UI chrome: an Arabic title inside an English UI never flips the layout of neighboring elements (unicode bidi isolation; new rule).
  2. Mixed strings (Arabic text with Latin IDs or numbers) use isolates, never bare embedding (new rule).
  3. Truncation happens after bidi resolution so ellipses land on the correct side (new rule).
  4. Search and sort treat presentation forms and shaped variants as the same characters (normalization beyond NFC; new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** All text surfaces.
- **Repo placement:** Text rendering utilities (`unknown`).
- **Dependencies:** DISC-007 for name normalization.
- **Acceptance:**
  - [ ] Arabic content never flips English chrome.
  - [ ] Ellipses land on the correct side.
- **Test plan:** Bidi snapshot tests.
- **Sources:** Unicode bidi algorithm conventions; rules ours.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Core of this entry.

### PLAT-293 Line breaking and hyphenation

- **Parent / sub-features:** PLAT-290.
- **What it does:** How text wraps per platform and language.
- **Rules and edge cases:**
  1. Line breaking follows the platform's locale-aware breaker; no character-count wrapping for Arabic or Latin text (new rule).
  2. Arabic text never hyphenates; Latin hyphenation follows the locale dictionary where available (new rule).
  3. Long unbroken strings (URLs, IDs) break with an explicit break opportunity, never overflow (new rule).
  4. Justified text is never used for Arabic; Arabic justification uses platform kashida rules or left alignment (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** All text surfaces.
- **Repo placement:** Global styles (`unknown`).
- **Dependencies:** PLAT-290.
- **Acceptance:**
  - [ ] No overflow on long unbroken strings.
  - [ ] Arabic never hyphenates.
- **Test plan:** Wrapping snapshot tests.
- **Sources:** Platform text layout conventions; rules ours.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Core of rules 2 and 4.
