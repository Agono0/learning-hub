# 32.1 SCAMPER lenses

**Status:** reachable - `apps/web/app/ideas/page.tsx` exists and the import graph reaches it; `packages/core/tests/ideas.test.ts` imports it; not driven in a browser.

FINAL: Spec batch 1 closed. Documentation only, not implementation complete; grounding and unverified notes remain as stated.

Header: repo checked at commit 57ec4eb of `docs/product-spec-1`. Template: `../00-entry-template.md`. Grounded in `packages/core/src/ideas.ts` (scamperLenses, scamperPrompt), the re-export in `packages/core/src/ai/prompts.ts`, and the lens row in `apps/web/app/ideas/page.tsx`.

### IDE-101 Seven SCAMPER lenses as fixed data

- **Parent / sub-features:** area 32 idea inbox and resurfacing. Child IDE-102.
- **What it does:** The product ships Eberle's seven SCAMPER lenses as fixed data: Substitute, Combine, Adapt, Modify / Magnify / Minify, Put to Other Use, Eliminate, Reverse / Rearrange. Each lens has a stable key, a display name, an emoji and a guiding question. `scamperPrompt` builds the model request text for one lens applied to one idea, accepting the lens object or its index 0 to 6.
- **Rules and edge cases:**
  1. Exactly seven lenses exist and the keys are unique; adding or renaming a lens is a data change in one array, not a schema change.
  2. An out-of-range index throws `Unknown SCAMPER lens` instead of silently picking a default.
  3. The request text asks for three concrete variations per lens, each with a one-line title and one sentence on what changes and why it might work.
  4. The lens data is pure: no database, no I/O, no network, so every host renders the same seven lenses.
  5. `SCAMPER_Lenses` in `packages/core/src/ai/prompts.ts` re-exports the same array, so the AI prompt library and the page never carry two copies.
- **Data:** `ScamperLens { key, name, emoji, prompt }`; key is a union of the seven literals. No table.
- **API and events:** none directly; hosts compose `scamperPrompt(idea, lens)` into their own AI calls.
- **UI:** one ghost button per lens on the Ideas page toolbar, emoji plus first word of the name, full question in the button title.
- **Repo placement:** core `packages/core/src/ideas.ts`; re-export `packages/core/src/ai/prompts.ts`; page `apps/web/app/ideas/page.tsx`; tests `packages/core/tests/ideas.test.ts`.
- **Dependencies:** none.
- **Acceptance:**
  - [ ] The array exposes exactly seven lenses with distinct keys and questions longer than ten characters.
  - [ ] Index and object forms build the same request text for the same lens.
  - [ ] An invalid index throws.
- **Test plan:** unit tests in `packages/core/tests/ideas.test.ts` cover lens count, key uniqueness, index and object forms, and the throw on index 9.
- **Sources:** repo verified at 57ec4eb: `packages/core/src/ideas.ts`, `packages/core/src/ai/prompts.ts`, `packages/core/tests/ideas.test.ts`.
- **Baseline:** [x] implemented: `packages/core/src/ideas.ts` ships scamperLenses and scamperPrompt.
- **Arabic and RTL:** lens names and questions are English strings; translation would localize display strings while keeping keys stable. No direction-specific behavior in the data.

### IDE-102 Lens picker copies a ready request into the Tutor chat

- **Parent / sub-features:** IDE-101.
- **What it does:** On the Ideas page the user selects up to two idea cards, taps a SCAMPER lens, and gets a ready-made request text panel to copy into the Tutor chat. Nothing is sent automatically; the page only prepares the text.
- **Rules and edge cases:**
  1. With exactly one idea selected the request names that idea's title; otherwise the placeholder `your idea` is used.
  2. The panel shows the full request text and a Copy & close button that writes to the clipboard and dismisses the panel.
  3. Clipboard failure is silent (`void navigator.clipboard?.writeText`); the text stays visible for manual copying.
  4. Starting an evolution clears any open lens panel, so a stale request cannot linger after the board changes.
  5. The page imports `scamperLenses` and `scamperPrompt` from the subpath `@learning-hub/core/ideas`, not the barrel, to keep the AI and db graph out of the client bundle.
- **Data:** local component state `lensPrompt: string | null`; nothing persisted.
- **API and events:** none.
- **UI:** the SCAMPER request panel below the toolbar, with a Copy & close button.
- **Repo placement:** `apps/web/app/ideas/page.tsx`.
- **Dependencies:** IDE-101; the Tutor chat that receives the pasted text is area 09.
- **Acceptance:**
  - [ ] Tapping a lens shows a panel containing the idea title and the lens name.
  - [ ] Copy & close writes the text to the clipboard and hides the panel.
  - [ ] Running an evolution closes the panel.
- **Test plan:** component test or manual script: select one idea, tap Substitute, verify the text, copy, verify the panel closes.
- **Sources:** repo verified at 57ec4eb: `apps/web/app/ideas/page.tsx`.
- **Baseline:** [x] implemented: the lens row and panel ship in `apps/web/app/ideas/page.tsx`.
- **Arabic and RTL:** the copied text is English; the panel inherits page direction. No direction-specific behavior.
