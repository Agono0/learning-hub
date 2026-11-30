# 06.391 Page designer: a colour the user types for a block

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A page whose blocks the user tints is 06.226, keeping a block's text readable is 06.93, and the colour reading is `parseColor`, `contrastRatio` and `assertAA` in `packages/core/src/design-tokens/index.ts`.

### DSG-39100 A colour in a format the parser does not read

- **Parent / sub-features:** child of DSG-37000, children DSG-39100.1 (the format), DSG-39100.2 (the user), DSG-39100.3 (limits)
- **What it does:** Records that `parseColor` reads hex, `rgb()`, `rgba()`, white, black, transparent, `var()` and `color-mix` in OKLab, and returns null for anything else such as `hsl()`, `oklch()` or a name like red, and sets what the user sees for it.
- **Rules and edge cases:**
  - 1. A colour the parser cannot read is refused with the list of formats it reads, on the rule in DSG-37000.
  - 2. The app never stores a colour it could not read, on the rule in DSG-39104.
  - 3. A user who types red is offered the hex value to use, on the rule in DSG-39100.
  - 4. The app never guesses a named colour, on the rule in DSG-39100.
  - 5. A user who types a valid hex sees it applied at once, on the rule in DSG-39102.
  - 6. The app never fails the whole page for one bad colour, on the rule in DSG-39104.
  - 7. A test passes hsl and oklch strings and finds null for each, on the rule in DSG-39101.
- **Data:** the block's own colour text.
- **API and events:** none.
- **UI:** the block settings panel; states: colour refused.
- **Repo placement:** `packages/core/src/design-tokens/index.ts` for `parseColor`.
- **Dependencies:** DSG-37000.
- **Acceptance:**
  - [ ] Refused with formats.
  - [ ] Not stored.
  - [ ] Hex offered.
  - [ ] No named guess.
  - [ ] Page kept.
- **Test plan:** unit (hsl and oklch give null), manual script (type red into the colour field).
- **Sources:** `packages/core/src/design-tokens/index.ts`.
- **Baseline:** `[x]` `packages/core/src/design-tokens/index.ts` returns null for a format it does not read at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-39101 An alpha written as a number above one

- **Parent / sub-features:** child of DSG-39100, children DSG-39101.1 (the alpha), DSG-39101.2 (the user), DSG-39101.3 (limits)
- **What it does:** Records that `parseColor` reads an alpha above 1 as a value out of 255, so `rgba(0, 0, 0, 50)` becomes about 0.2, which differs from CSS, and sets the rule for what the editor accepts.
- **Rules and edge cases:**
  - 1. An alpha above 1 is refused with a note that it must be 0 to 1, on the rule in DSG-37000.
  - 2. The app never turns an alpha of 50 into 0.2 without telling the user, on the rule in DSG-39104.
  - 3. A user who types 0.5 sees half see-through, on the rule in DSG-39101.
  - 4. The app never reads a percent alpha as a 255 value, on the rule in DSG-39101.
  - 5. A user who types 1 sees a solid colour, on the rule in DSG-39102.
  - 6. The app never lets the parser's own reading differ from what the page paints, on the rule in DSG-39104.
  - 7. A test of alpha 50 finds it refused in the editor, on the rule in DSG-39100.
- **Data:** the block's own alpha.
- **API and events:** none.
- **UI:** the block settings panel; states: alpha refused.
- **Repo placement:** `packages/core/src/design-tokens/index.ts` for `parseColor`.
- **Dependencies:** DSG-39100.
- **Acceptance:**
  - [ ] Above one refused.
  - [ ] No silent change.
  - [ ] Half see-through works.
  - [ ] Percent not a 255 value.
  - [ ] Parser matches paint.
- **Test plan:** unit (alpha 50), manual script (type an alpha above one).
- **Sources:** `packages/core/src/design-tokens/index.ts`.
- **Baseline:** `[ ]` `packages/core/src/design-tokens/index.ts` divides an alpha above 1 by 255 at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-39102 A colour held in a chain of variables

- **Parent / sub-features:** child of DSG-39100, children DSG-39102.1 (the chain), DSG-39102.2 (the user), DSG-39102.3 (limits)
- **What it does:** Records that `parseColor` follows `var()` references with fallbacks and stops at a depth of 32, returning null for a cycle, and sets the rule that a cycle never freezes the editor.
- **Rules and edge cases:**
  - 1. A colour variable that refers back to itself is refused, on the rule in DSG-37000.
  - 2. The app never loops past 32 steps, on the rule in DSG-39104.
  - 3. A user who makes a cycle is told which variable closes it, on the rule in DSG-39102.
  - 4. The app never uses the fallback of a cycle as if it were the colour, on the rule in DSG-39102.
  - 5. A variable with a fallback and no value uses the fallback, on the rule in DSG-39103.
  - 6. The app never reads a variable from another page, on the rule in DSG-39104.
  - 7. A test with two variables pointing at each other finds null, on the rule in DSG-39101.
- **Data:** the page's own colour variables.
- **API and events:** none.
- **UI:** the block settings panel; states: cycle.
- **Repo placement:** `packages/core/src/design-tokens/index.ts` for `parseColor`.
- **Dependencies:** DSG-39100.
- **Acceptance:**
  - [ ] Cycle refused.
  - [ ] 32 steps at most.
  - [ ] Variable named.
  - [ ] No fallback misuse.
  - [ ] Own page only.
- **Test plan:** unit (a cycle of two variables), manual script (point a variable at itself).
- **Sources:** `packages/core/src/design-tokens/index.ts`.
- **Baseline:** `[x]` `packages/core/src/design-tokens/index.ts` returns null when `depth > 32` at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-39103 A see-through colour behind text

- **Parent / sub-features:** child of DSG-39100, children DSG-39103.1 (the alpha), DSG-39103.2 (the user), DSG-39103.3 (limits)
- **What it does:** Records that `contrastRatio` ignores alpha and expects the caller to mix a see-through colour over its real surface first, and sets the rule that the editor does this before it warns.
- **Rules and edge cases:**
  - 1. A see-through background is mixed over the page surface before contrast is checked, on the rule in DSG-37000.
  - 2. The app never checks contrast on the raw colour of a see-through fill, on the rule in DSG-39104.
  - 3. A user with a pale see-through fill and white text sees the warning, on the rule in DSG-39103.
  - 4. The app never blocks the choice, on the rule in DSG-39103.
  - 5. A user who changes the surface behind sees the check follow, on the rule in DSG-39102.
  - 6. The app never uses 4.5 for large text, which takes 3, on the rule in DSG-39104.
  - 7. A test of white text on a 20 percent black fill over white finds a fail, on the rule in DSG-39100.
- **Data:** the block's own fill and surface.
- **API and events:** none.
- **UI:** the block settings panel; states: contrast warning.
- **Repo placement:** `packages/core/src/design-tokens/index.ts` for `contrastRatio` and `mixOklab`.
- **Dependencies:** DSG-39100.
- **Acceptance:**
  - [ ] Mixed first.
  - [ ] Raw colour not checked.
  - [ ] Warning shown.
  - [ ] Choice free.
  - [ ] Large text uses 3.
- **Test plan:** unit (white text on a light see-through fill), manual script (pick a pale fill with white text).
- **Sources:** `packages/core/src/design-tokens/index.ts`.
- **Baseline:** `[x]` `packages/core/src/design-tokens/index.ts` documents that `contrastRatio` ignores alpha at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-39104 Limits of a typed colour

- **Parent / sub-features:** child of DSG-39100, children DSG-39104.1 (the limits), DSG-39104.2 (the user), DSG-39104.3 (checks)
- **What it does:** Holds the limits for typed colours, and never lets one case widen what the parser promises.
- **Rules and edge cases:**
  - 1. A typed colour follows the limits here, on the rule in DSG-37000.
  - 2. The app never promises the parser reads every CSS colour, on the rule in DSG-39104.
  - 3. A reader of the spec finds the limits in plain words, on the rule in DSG-39104.
  - 4. The app never changes a limit for one page, on the rule in DSG-39100.
  - 5. A tester who hits a limit sees which one, on the rule in DSG-39101.
  - 6. The app never counts a limit hit as a fault, on the rule in DSG-39103.
  - 7. A tester who reports a limit finds it logged, on the rule in DSG-39102.
- **Data:** the parser's own limits.
- **API and events:** none.
- **UI:** none; this is a parser rule.
- **Repo placement:** `packages/core/src/design-tokens/index.ts` for the parser.
- **Dependencies:** DSG-39100.
- **Acceptance:**
  - [ ] Plain words.
  - [ ] No read-all promise.
  - [ ] Limit named.
  - [ ] Not a fault.
  - [ ] Report logged.
- **Test plan:** unit (limit path), manual script (read the limits beside the parser).
- **Sources:** `packages/core/src/design-tokens/index.ts`.
- **Baseline:** `[ ]` `packages/core/src/design-tokens/index.ts` holds the parser at commit 37105ab and no rule covers its limits.
- **Arabic and RTL:** Direction independent.
