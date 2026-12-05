# 07.89 Design marketplace: a design that needs surfaces the app may not have

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `packages/core/src/design-tokens/index.ts`, `apps/web/src/lib/plugins.ts` and the block surface entries in `../06-page-designer/`. Install and uninstall are MKT-8500s; this covers what a listing says about the surfaces it uses.

### MKT-8900 A listing states the surfaces it uses

- **Parent / sub-features:** child of MKT-8500, children MKT-8900.1 (the list), MKT-8900.2 (counting), MKT-8900.3 (limits)
- **What it does:** Puts the block surfaces a design uses on the listing, so a visitor knows what they are installing before they install it.
- **Rules and edge cases:**
  - 1. A listing carries the set of surfaces its blocks use, drawn from the three surfaces the app ships, and it lists each surface once however many blocks use it.
  - 2. The listing shows the set as text in the listing body, not as a badge or an icon, so it reads in the same voice as the rest of the listing.
  - 3. A design that uses only the page surface states that one surface and does not pad the list with surfaces it does not use.
  - 4. A design with a block whose surface is unset counts as the page surface, since that is what it draws.
  - 5. The set is written when the design is published and never recomputed on a visitor's device.
  - 6. Where a design's blocks change after publishing, the set is written again at the next publish and the listing carries the newest set.
  - 7. The app never shows a surface a design does not use to make the listing look fuller.
- **Data:** listing, design.
- **API and events:** none.
- **UI:** the listing page.
- **Repo placement:** marketplace listing.
- **Dependencies:** DSG-9201.
- **Acceptance:**
  - [ ] Surfaces listed once each.
  - [ ] Plain text, no badge.
  - [ ] No padding.
  - [ ] Unset counts as page.
  - [ ] Rewritten at publish.
- **Test plan:** unit (set build from blocks), copy review of one listing.
- **Sources:** our design.
- **Baseline:** `[ ]` no listing carries a surface set. `packages/core/src/design-tokens/index.ts` holds the tokens a surface would resolve against, and no block surface exists yet.
- **Arabic and RTL:** The list is translated and reads right to left.

### MKT-8901 A design published against older surfaces

- **Parent / sub-features:** child of MKT-8900, children MKT-8901.1 (version field), MKT-8901.2 (visitor view), MKT-8901.3 (limits)
- **What it does:** Marks a design published when the app shipped fewer surfaces, so a visitor can tell an older design from a broken one.
- **Rules and edge cases:**
  - 1. A listing records the app version it was published against, and the record is written by the app and never by the publisher.
  - 2. Where a design's surfaces are all still shipped, the listing says nothing about its age and installs as any other design does.
  - 3. Where a design names a surface the current app does not ship, the listing says the design uses a surface this version does not have, in one plain sentence.
  - 4. The install button stays available in that case, and installing a design with an unknown surface is refused with the same sentence rather than a broken page.
  - 5. The app never converts an unknown surface to the nearest surface it does have, since a quiet block drawn raised changes what the page looks like.
  - 6. A visitor sees no version number, only the plain sentence, and the version lives in the listing record.
  - 7. Where the sentence applies, the listing still shows the design's blocks, drawn on the page surface.
- **Data:** listing, design version.
- **API and events:** none.
- **UI:** the listing page, the install action.
- **Repo placement:** marketplace listing, install path.
- **Dependencies:** MKT-8900.
- **Acceptance:**
  - [ ] Version recorded by the app.
  - [ ] Nothing said when surfaces are current.
  - [ ] One sentence when not.
  - [ ] Install refused, not silently converted.
  - [ ] No version number shown.
- **Test plan:** unit (install with unknown surface), copy review of the sentence.
- **Sources:** our design.
- **Baseline:** `[ ]` no design record and no version field. `apps/web/src/lib/plugins.ts` exposes only `ensurePluginsLoaded(): Promise<unknown>`, so nothing today checks what a shared thing needs.
- **Arabic and RTL:** The sentence is translated.

### MKT-8902 Previewing the surfaces before installing

- **Parent / sub-features:** child of MKT-8900, children MKT-8902.1 (preview), MKT-8902.2 (mode), MKT-8902.3 (limits)
- **What it does:** Draws the listing's preview page in the visitor's mode, with the design's own surfaces, so the preview matches what installing gives them.
- **Rules and edge cases:**
  - 1. The preview draws the design's blocks with their own surfaces and resolves text pairs for the visitor's mode, as the shared page does.
  - 2. The preview holds the design's blocks as published and never the publisher's draft.
  - 3. A preview draws at most the first ten blocks and says in one line that it is a preview when the design has more.
  - 4. The preview offers no surface control and no mode control, since the device decides the mode.
  - 5. A block whose content needs an image the visitor cannot load draws its surface and text with the image's slot empty, rather than the whole preview failing.
  - 6. The app never counts a preview view against a listing's installs and never records a preview as an install.
  - 7. Where a design has no blocks, the preview draws the page surface and one line saying the design is empty.
- **Data:** design, blocks.
- **API and events:** none.
- **UI:** the listing page.
- **Repo placement:** marketplace listing.
- **Dependencies:** MKT-8900, DSG-9302.
- **Acceptance:**
  - [ ] Visitor's mode.
  - [ ] Published blocks only.
  - [ ] Ten block cap with a line.
  - [ ] Missing image leaves a slot.
  - [ ] Preview is not an install.
- **Test plan:** visual check of one listing in both modes, unit (cap, install count).
- **Sources:** our design.
- **Baseline:** `[ ]` no preview renders a design today.
- **Arabic and RTL:** The preview mirrors and the cap line is translated.

### MKT-8903 A design whose words do not fit the preview

- **Parent / sub-features:** child of MKT-8900, children MKT-8903.1 (sample words), MKT-8903.2 (language), MKT-8903.3 (limits)
- **What it does:** Keeps the preview honest when a design is published in one language and read in another, where its sample words run longer.
- **Rules and edge cases:**
  - 1. A design carries its sample words in the language it was published in, and the preview draws them as written rather than translating them.
  - 2. Where a visitor's language differs from the design's, the preview says in one line which language the design's words are in.
  - 3. A design with no sample words draws its blocks with the block surfaces and no text, and the app never fills in placeholder words of its own.
  - 4. A preview never shortens a design's words to fit a block, since a block that grows with its text is the design's business.
  - 5. A design published in Arabic draws its preview right to left even for a visitor reading the listing in English.
  - 6. The app never reports that a design's words overflow a block in a visitor's language, since the visitor's own words decide that after install.
  - 7. The one line about language appears only when the languages differ, and it names both languages.
- **Data:** design, listing.
- **API and events:** none.
- **UI:** the listing page.
- **Repo placement:** marketplace listing.
- **Dependencies:** MKT-8902.
- **Acceptance:**
  - [ ] Sample words as published.
  - [ ] Language line when they differ.
  - [ ] No invented placeholder text.
  - [ ] No shortening.
  - [ ] Design direction respected.
- **Test plan:** visual check of an Arabic design on an English listing, copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no design record and no preview, so no language handling exists.
- **Arabic and RTL:** This entry is mostly about direction: the preview takes the design's direction.

### MKT-8904 What the surface rules do not promise

- **Parent / sub-features:** child of MKT-8900, children MKT-8904.1 (no pixel match), MKT-8904.2 (no fonts), MKT-8904.3 (limits)
- **What it does:** Keeps a listing from promising that an installed design will look exactly like its preview.
- **Rules and edge cases:**
  - 1. No copy promises a pixel match between a preview and an installed design, since the visitor's own words and mode change what draws.
  - 2. A design carries no fonts of its own, and the app never downloads a font to draw a listing or an installed design.
  - 3. A design carries no colours of its own beyond the surfaces it names, and the app never accepts a raw colour in a design record.
  - 4. No copy calls a design accessible or checked, for the reasons DSG-9304 gives for a page.
  - 5. The app never renders a design's preview outside the app's own token pairs, so a listing cannot show a design the app could not draw.
  - 6. A design that uses a surface the app does not ship is refused at install rather than drawn approximately, as MKT-8901 says.
  - 7. The help states in one sentence that a design sets surfaces and blocks, not fonts or colours.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-8900.
- **Acceptance:**
  - [ ] No pixel match claim.
  - [ ] No fonts.
  - [ ] No raw colours.
  - [ ] No accessibility claim.
  - [ ] Behaviour stated.
- **Test plan:** copy review, unit check that a design record rejects a raw colour and a font.
- **Sources:** our design.
- **Baseline:** `[ ]` no design record exists to reject anything.
- **Arabic and RTL:** The sentence is translated.
