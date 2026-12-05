# 08.09 Ambient focus: bundled assets, credits and content pipeline

**Status:** reachable - `packages/core/src/ambient/content-names.ts` exists and the import graph reaches it; `packages/core/tests/ambient-content-names.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/public/` (static assets) and `packages/core/src/focus-soundscape.ts` (all sounds synthesized, no audio files). Entries below are our design unless a Sources line says otherwise.

### AMB-950 Original assets and the credits file

- **Parent / sub-features:** child of AMB-010, children AMB-950.1 (credits), AMB-950.2 (license allowlist), AMB-950.3 (CI check)
- **What it does:** Every bundled image, texture and font that ships with the ambient area is listed in one credits file with its license, author and source, and CI fails when an asset is not listed.
- **Rules and edge cases:**
  - 1. The credits file lists one row per asset: file path, hash, license, author, source and the date added.
  - 2. Allowed licenses are CC0, CC BY 4.0, CC BY-SA 4.0, public domain and original work by the project.
  - 3. CI hashes every file under the ambient asset folder and fails on a file missing from the credits file or a hash mismatch.
  - 4. A file whose license is not on the allowlist fails the build even when credited.
  - 5. Assets derived from another asset record the parent hash and the transformation.
  - 6. The credits file is shipped in the app and reachable from Settings, About.
  - 7. Removing an asset removes its row in the same commit; a test fails if a row points to a missing file.
- **Data:** `apps/web/public/ambient/CREDITS.md` and a machine readable `credits.json`.
- **API and events:** none.
- **UI:** an About page section listing credits with the license name and a link where the license requires attribution.
- **Repo placement:** `apps/web/public/ambient/credits.json` (new), build script `packages/core/scripts/check-assets.ts` (new).
- **Dependencies:** AMB-010, AMB-101.
- **Acceptance:**
  - [ ] Every asset has a row and a hash.
  - [ ] The license allowlist is enforced.
  - [ ] A missing file or a missing row fails the build.
  - [ ] Credits are visible in the app.
- **Test plan:** build check with a deliberately unlisted file, UI (About section), manual script (remove an asset and confirm the build fails).
- **Sources:** our design; the project rule that shipped media must be original or carry a recorded license.
- **Baseline:** `[x]` `packages/core/src/ambient/credits.ts` holds the credit row shape, the five license allowlist and the whole check (a file with no row, a hash mismatch, a license outside the allowlist, a row pointing at a missing file, an uncredited parent of a derived asset). No credits file and no build script exist yet, and all current ambient sound is synthesized.
- **Arabic and RTL:** Credit text stays in the author's language with the license name untranslated; the page mirrors.

### AMB-951 Generated background presets

- **Parent / sub-features:** child of AMB-012, children AMB-951.1 (preset list), AMB-951.2 (parameters), AMB-951.3 (cost)
- **What it does:** A fixed set of generated backgrounds (drifting gradient, aurora, star field, soft grid, paper grain) is available with a small number of parameters, all drawn locally with no image files.
- **Rules and edge cases:**
  - 1. Each preset declares its parameters (speed, intensity, hue shift) with bounds, and no preset exposes raw shader code.
  - 2. Presets render at a capped frame rate and resolution scale, never above 30 fps and 1x device pixel ratio for the animated layer.
  - 3. Every preset has a static frame that is shown under reduced motion and used as the poster.
  - 4. Presets are deterministic for a given seed, so a shared scene looks the same on another device.
  - 5. Each preset declares its approximate GPU cost and is disabled on devices that report a low tier.
  - 6. A preset never covers text without the scrim rule from DSG-302.
  - 7. Presets are listed by name in both languages and are searchable in the scene background picker.
- **Data:** preset registry in `packages/core/src/ambient/presets.ts` (new).
- **API and events:** none.
- **UI:** a background picker section with a preview tile per preset and three sliders.
- **Repo placement:** core registry plus `apps/web/src/lib/ambient-renderer.ts` (new).
- **Dependencies:** AMB-012, AMB-602.
- **Acceptance:**
  - [ ] No preset exposes code as a parameter.
  - [ ] Static frame exists for every preset.
  - [ ] Determinism holds across devices.
  - [ ] Low tier devices disable heavy presets.
- **Test plan:** unit (determinism), visual (each preset in both themes), performance (each preset on a mid range phone).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/ambient/presets.ts` registers the five presets with bounded parameters and no shader code, the 30 fps and 1x pixel ratio caps, a static frame per preset, seeded determinism, GPU cost tiers that disable the heavy presets on a low tier device and the scrim requirement; the renderer is not built.
- **Arabic and RTL:** Names and descriptions are translated; tiles mirror and the sliders follow the reading side.

### AMB-952 Sound catalogue metadata

- **Parent / sub-features:** child of AMB-101, children AMB-952.1 (entry), AMB-952.2 (families), AMB-952.3 (search)
- **What it does:** Every sound, synthesized or sampled, has one catalogue entry with a name in both languages, a family, a description, a cost hint and whether it needs headphones.
- **Rules and edge cases:**
  - 1. Entry fields: id, name en, name ar, family (noise, weather, place, tonal, mechanical), description, cost, headphoneHint, licenseRef for samples.
  - 2. Family determines grouping in the picker and the default volume curve.
  - 3. Search matches both names and the description; an Arabic query finds a sound whose English name differs.
  - 4. The cost hint is one of low, medium, high and maps to the node budget in AMB-101.
  - 5. A sample based sound without a licenseRef fails the build.
  - 6. The catalogue is the only source for the picker; adding a generator without an entry is a build warning.
  - 7. Two sounds cannot share a name in the same language, and the build fails on a duplicate.
- **Data:** catalogue in `packages/core/src/audio/catalogue.ts` (new).
- **API and events:** none.
- **UI:** the picker groups by family and shows a headphone hint icon with a text label.
- **Repo placement:** core catalogue, tests `packages/core/tests/audio-catalogue.test.ts` (new).
- **Dependencies:** AMB-101, AMB-950.
- **Acceptance:**
  - [ ] Every sound has both names and a family.
  - [ ] Duplicate names fail the build.
  - [ ] Samples require a license reference.
  - [ ] Search works across languages.
- **Test plan:** unit (catalogue validation), UI (search in both languages), manual script (add a generator without an entry).
- **Sources:** our design.
- **Baseline:** `[~]` the catalogue rules are built in `packages/core/src/audio/catalogue.ts`,
  the entries are not. Built there: the entry shape (`id`, `nameEn`, `nameAr`, `family`,
  `description`, `cost`, `headphoneHint`, `licenseRef`), `validateCatalogue` refusing a missing
  name or description, a sampled sound with no license reference and a duplicate name in the same
  language, `missingCatalogueEntries` for a generator with no entry, `searchCatalogue` matching
  both names and the description in either language, and `groupByFamily` in the declared family
  order. `CATALOGUE_FAMILIES` extends the generator families with `mechanical`, and
  `COST_NODE_BUDGET` maps each cost hint to a node count capped by `MAX_GENERATOR_NODES`, so the
  two definitions cannot drift. Tests: `packages/core/tests/audio-catalogue.test.ts`. Open: the
  reviewed Arabic names for every bundled sound and the picker that groups and searches them.
- **Baseline:** `[x]` corrected 2026-12-02: sound presets exist in `packages/core/src/audio/generators/` with families and ids but without the catalogue metadata this entry asks for.
- **Arabic and RTL:** Arabic names are written by reviewers, not transliterated; the picker mirrors and the hint has a text label.

### AMB-953 User images: provenance and takedown

- **Parent / sub-features:** child of AMB-010, children AMB-953.1 (record), AMB-953.2 (removal), AMB-953.3 (sharing block)
- **What it does:** A user uploaded background keeps a local record of when it was added and from where (file picker or paste), can be removed with its derived thumbnails, and is never uploaded unless the user shares the scene with attachments.
- **Rules and edge cases:**
  - 1. The record stores the import source (picker, paste, drag), the date and the file hash, and no original file name in shared output.
  - 2. Removing an image deletes the stored variants (full, thumbnail, blurred placeholder) and any scene reference is replaced by the fallback gradient.
  - 3. Sharing a scene with attachments is an explicit checkbox and lists the image name and size before sending.
  - 4. A scene shared without attachments never includes image bytes.
  - 5. If a shared image is later removed locally, the shared copy keeps working for others; the app does not attempt remote deletion.
  - 6. The app never reads image metadata (EXIF GPS) into the record and strips it when re-encoding.
  - 7. A pasted image is handled the same as a picked file, including the strip step.
- **Data:** local `scene_images(hash, source, added_at, variants json)`.
- **API and events:** none.
- **UI:** an image row in scene settings with Replace and Remove, and a note that metadata is stripped.
- **Repo placement:** `apps/web/src/lib/scene-images.ts` (new), `apps/web/src/components/ambient/ImagePicker.tsx` (new).
- **Dependencies:** AMB-010, AMB-800.
- **Acceptance:**
  - [ ] EXIF including GPS is stripped.
  - [ ] Removal deletes all variants.
  - [ ] Sharing requires an explicit checkbox.
  - [ ] No remote deletion is attempted.
- **Test plan:** unit (metadata strip on a fixture with GPS), UI (remove and share), manual script (share without attachments and inspect the file).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/ambient/image-provenance.ts` holds the record (source, date, hash, no file name), the deletion of every variant with the gradient fallback, the explicit share choice that lists images first, the refusal of remote deletion and the metadata policy that never reads GPS and strips on re-encode; the image picker and the web library are not built.
- **Arabic and RTL:** The image row and note are translated; file names keep their own direction.

### AMB-954 Scene names and descriptions review

- **Parent / sub-features:** child of AMB-041, children AMB-954.1 (fields), AMB-954.2 (filter), AMB-954.3 (report)
- **What it does:** Scene names and descriptions published to the marketplace pass the same content filter as library items, and a reported scene is reviewed by the same moderation queue.
- **Rules and edge cases:**
  - 1. Name is capped at 60 characters and description at 500, both filtered before publish.
  - 2. The filter runs on the client for a fast message and on the server as the authority.
  - 3. An Arabic aware word list runs alongside the English list, and a match returns a generic refusal without quoting the matched word.
  - 4. A scene report uses the marketplace reasons and lands in the same queue.
  - 5. A taken down scene stays installed for existing users and cannot be newly installed (MKT-205 rule 2).
  - 6. Names and descriptions are stored in both languages when provided, with the same fallback rule as items.
  - 7. Local scenes never pass through the filter; it applies only at publish.
- **Data:** none beyond scene fields.
- **API and events:** publish route; events `scene.published`, `scene.reported`.
- **UI:** character counters on both fields and a refusal message that says the text was not accepted.
- **Repo placement:** core `packages/core/src/ambient/scene-meta.ts` (new), worker filter reuse from `filterContentSafety`.
- **Dependencies:** AMB-041, MKT-021, MKT-202.
- **Acceptance:**
  - [ ] Caps and filter run on both sides.
  - [ ] Refusals never quote the matched word.
  - [ ] Reports reach the same queue.
  - [ ] Local scenes are unaffected.
- **Test plan:** unit (filter fixtures in both languages), handler (publish refusal), manual script (report a scene).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/ambient/scene-meta.ts` holds the 60 and 500 character caps, the publish-only rule that leaves local scenes alone, the generic refusal that never quotes the matched word, the report reasons and the taken down state; the publish route and the character counters are not built.
- **Arabic and RTL:** Arabic word list reviewed by a native speaker; the refusal message is neutral in both languages.

### AMB-955 Image and audio format rules

- **Parent / sub-features:** child of AMB-950, children AMB-955.1 (formats), AMB-955.2 (sizes), AMB-955.3 (conversion)
- **What it does:** Bundled and user images use a small set of formats and sizes, and any conversion happens locally with a fixed pipeline so output is reproducible.
- **Rules and edge cases:**
  - 1. Images ship as WebP with an AVIF alternative where the build produces one; PNG is allowed only for images that need transparency under 100 KB.
  - 2. Background images cap at 2560 px on the long edge; thumbnails are 320 px and blurred placeholders 32 px.
  - 3. User uploads are converted locally to WebP at quality 82 and never keep the original format when it is HEIC or TIFF.
  - 4. Audio samples are 48 kHz, mono or stereo, Opus in Ogg or WebM, with no lossless files in the bundle.
  - 5. Conversion is deterministic for a given input and settings, verified by hash in tests.
  - 6. A file over the size cap after conversion is refused with the resulting size shown.
  - 7. Animation is not supported in images; an animated file is converted to its first frame with a note.
- **Data:** none.
- **API and events:** none.
- **UI:** the picker reports the converted size and format after selection.
- **Repo placement:** `apps/web/src/lib/image-pipeline.ts` (new), build script for bundled assets.
- **Dependencies:** AMB-950, AMB-953.
- **Acceptance:**
  - [ ] Conversion is deterministic and hash tested.
  - [ ] Caps are applied after conversion.
  - [ ] HEIC and TIFF are converted, not stored.
  - [ ] Animated images keep the first frame with a note.
- **Test plan:** unit (conversion hashes on fixtures), UI (upload a HEIC), manual script (check output sizes).
- **Sources:** our design.
- **Baseline:** `[~]` the decision layer is built in `packages/core/src/ambient/image-rules.ts`,
  the conversion is not. Built there: `bundledImageVerdict` accepts WebP and AVIF as they are,
  keeps PNG only for transparency under 100 KB and converts JPEG, HEIC and TIFF into the bundle
  format; `fitsLongEdge` enforces the 2560 px background cap; `uploadPlan` always stores WebP at
  quality 82, keeps the first frame of an animated file with a note, and applies the size cap
  after conversion, showing the resulting size when it refuses. `IMAGE_RULES` holds the numbers
  once. Tests: `packages/core/tests/ambient-image-rules.test.ts`. Open:
  `apps/web/src/lib/image-pipeline.ts`, the actual byte conversion, and the determinism hash test
  on fixtures, which needs that pipeline to exist.
- **Arabic and RTL:** No direction specific behavior; size text uses locale number formatting.

### AMB-956 Localizing bundled content names

- **Parent / sub-features:** child of AMB-952, children AMB-956.1 (translation source), AMB-956.2 (review), AMB-956.3 (fallback)
- **What it does:** Names and short descriptions of bundled sounds, backgrounds and presets exist in English and Arabic, written and reviewed rather than machine translated, with a fallback when a translation is missing.
- **Rules and edge cases:**
  - 1. Every bundled item has an English and an Arabic name in the string bundle.
  - 2. Arabic names are written for meaning, not transliteration, and a reviewer signs off in the translation file.
  - 3. A missing Arabic name falls back to English and is flagged in the build report, not silently shipped.
  - 4. Descriptions stay under 90 characters in both languages to fit the picker.
  - 5. Names avoid brand terms and avoid words that imply health effects.
  - 6. Changing a name keeps the stable id so scenes and presets do not break.
  - 7. The build report lists the count of missing translations per language.
- **Data:** i18n string bundle.
- **API and events:** none.
- **UI:** pickers show the localized name and keep the id in the settings details.
- **Repo placement:** i18n bundle files, build report script `packages/core/scripts/i18n-report.ts` (new).
- **Dependencies:** AMB-952, AMB-951, 13 settings and i18n area.
- **Acceptance:**
  - [ ] Every bundled item has both names.
  - [ ] Missing translations are reported.
  - [ ] Length limits are enforced in review.
  - [ ] Ids are stable across renames.
- **Test plan:** build report check, visual (Arabic picker), manual script (rename and confirm scenes still load).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/ambient/content-names.ts`: `contentName` returns the
  locale's name with a `translated` flag and falls back to English, `contentNameReport` counts what
  is missing, ids stay the key across renames, and `CONTENT_NAME_MAX` holds the 90 character picker
  limit. Pinned by `packages/core/tests/ambient-content-names.test.ts`.
- **Arabic and RTL:** This entry defines Arabic naming; the picker mirrors and names render right to left.
