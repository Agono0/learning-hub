# 25. Platform specific: media failure modes

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per media failure mode. Media basics live in 32-media-per-platform; these entries cover oversized files, decode failures, metadata and accessibility.

### PLAT-602 Oversized media handling

- **Parent / sub-features:** 32-media-per-platform.
- **What it does:** Media files too large for comfortable handling.
- **Rules and edge cases:**
  1. Media over the inline threshold (proposal 25 MB) renders as a file card with preview on demand (new rule).
  2. Previews generate with size caps and lazy loading (new rule).
  3. Sync of oversized media follows the chunking rules (LSYN-081) unchanged (new rule).
  4. The editor never loads full oversized media into memory (new rule).
- **Data:** Preview cache.
- **API and events:** None.
- **UI:** File card and preview.
- **Repo placement:** Shared media layer (`unknown`).
- **Dependencies:** 32-media-per-platform entries, LSYN-081.
- **Acceptance:**
  - [ ] Oversized media never stalls the editor.
- **Test plan:** Large media corpus.
- **Sources:** Threshold is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Card labels localized.

### PLAT-603 Unsupported and corrupt media

- **Parent / sub-features:** PLAT-602.
- **What it does:** Files the platform cannot decode.
- **Rules and edge cases:**
  1. Undecodable media shows a file card with a cannot-preview state, never an error flash (new rule).
  2. Corrupt files detect at decode, not at import, to keep import fast (new rule).
  3. Format support per platform is documented in 32-media-per-platform; unsupported formats keep the original bytes intact (new rule).
  4. Download or open-in-other-app is always offered for unpreviewable media (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Cannot-preview state.
- **Repo placement:** Shared media layer (`unknown`).
- **Dependencies:** PLAT-602.
- **Acceptance:**
  - [ ] Undecodable files never lose bytes.
- **Test plan:** Corrupt media corpus.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** State copy localized.

### PLAT-604 HDR and wide-gamut media

- **Parent / sub-features:** PLAT-602.
- **What it does:** HDR photos and video across mixed displays.
- **Rules and edge cases:**
  1. HDR media renders in HDR where the display supports it, tone-mapped elsewhere (unverified per platform pipeline) (new rule).
  2. Synced media preserves HDR metadata end to end (new rule).
  3. Thumbnails generate in SDR consistently across platforms (new rule).
  4. Mixed HDR and SDR documents render each item per its own metadata (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Media rendering.
- **Repo placement:** Shared media layer (`unknown`).
- **Dependencies:** PLAT-602.
- **Acceptance:**
  - [ ] HDR never washes out or clips.
- **Test plan:** HDR corpus across displays.
- **Sources:** Pipeline behavior unverified per platform.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-605 Media metadata stripping on share

- **Parent / sub-features:** PLAT-552.
- **What it does:** EXIF and location data leaving the app.
- **Rules and edge cases:**
  1. Shares strip location metadata by default (aligns with PLAT-552 privacy rules) (new rule).
  2. Other EXIF (camera info) follows the include-metadata option (PLAT-552) (new rule).
  3. Originals in the vault keep all metadata; stripping applies to shares and exports only (new rule).
  4. The share preview notes when location was stripped (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Share preview note.
- **Repo placement:** Shared export layer (`unknown`).
- **Dependencies:** PLAT-552, PLAT-602.
- **Acceptance:**
  - [ ] Default shares carry no location.
- **Test plan:** EXIF inspection of shared output.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Note localized.

### PLAT-606 Media under storage pressure

- **Parent / sub-features:** LSYN-096, PLAT-602.
- **What it does:** Media caches when space runs out.
- **Rules and edge cases:**
  1. Media previews and thumbnails evict first under pressure (aligns with LSYN-096) (new rule).
  2. Original media follows attachment fetch rules (LSYN-098) (new rule).
  3. Evicted previews regenerate on demand (new rule).
  4. Camera-capture flows check space before capture (aligns with LSYN-093) (new rule).
- **Data:** Cache state.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** Shared media layer (`unknown`).
- **Dependencies:** LSYN-093, LSYN-096, LSYN-098, PLAT-602.
- **Acceptance:**
  - [ ] Pressure never destroys originals.
- **Test plan:** Storage pressure with media corpus.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-607 Media accessibility

- **Parent / sub-features:** PLAT-484, PLAT-602.
- **What it does:** Alt text and media descriptions.
- **Rules and edge cases:**
  1. Images support alt text; missing alt text flags in the accessibility audit (PLAT-495) (new rule).
  2. Audio and video support captions where the format allows (new rule).
  3. Decorative media marks as decorative so screen readers skip it (new rule).
  4. Alt text syncs with the item (new rule).
- **Data:** Alt text fields.
- **API and events:** None.
- **UI:** Alt text editing.
- **Repo placement:** Shared media layer (`unknown`).
- **Dependencies:** PLAT-484, PLAT-495, PLAT-602.
- **Acceptance:**
  - [ ] Audit flags missing alt text.
- **Test plan:** Screen-reader media pass.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Alt text localizes independently.

### PLAT-608 Animated media control

- **Parent / sub-features:** PLAT-490, PLAT-602.
- **What it does:** GIFs and autoplaying video.
- **Rules and edge cases:**
  1. Animated media autoplays only in focus contexts; lists show static first frames (new rule).
  2. Reduced motion (PLAT-490) disables autoplay everywhere (new rule).
  3. A play control is always available for paused animations (new rule).
  4. Looping animations cap loops in ambient contexts (proposal 3 loops) (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Media rendering with controls.
- **Repo placement:** Shared media layer (`unknown`).
- **Dependencies:** PLAT-490, PLAT-602.
- **Acceptance:**
  - [ ] Reduced motion stops all autoplay.
- **Test plan:** Animation policy matrix.
- **Sources:** Loop cap is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Controls localized.

### PLAT-609 Media capture integration failures

- **Parent / sub-features:** PLAT-602.
- **What it does:** Camera and microphone capture going wrong.
- **Rules and edge cases:**
  1. Capture permission denial shows the education path, never a blank preview (aligns with 09-permission-matrix) (new rule).
  2. Capture interruption (call, app switch) saves partial recordings where the format allows (new rule).
  3. Hardware-in-use errors name the likely cause in plain words (new rule).
  4. Captured media lands in the vault only after explicit save (new rule).
- **Data:** Partial recordings.
- **API and events:** None.
- **UI:** Capture flow errors.
- **Repo placement:** Platform capture layers (`unknown`).
- **Dependencies:** PLAT-602.
- **Acceptance:**
  - [ ] Denials and interruptions never lose accepted captures.
- **Test plan:** Capture interruption matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Error copy localized.
