# 25. Platform-specific: media handling

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per media concern.

### PLAT-360 Image format support matrix

- **Parent / sub-features:** PLAT-001, PLAT-020, PLAT-080.
- **What it does:** Which image formats the app reads and writes per platform.
- **Rules and edge cases:**
  1. Read support: JPEG, PNG, GIF, WebP on every platform; HEIC on iOS and macOS natively, on Android per device codec support, on web per browser (support matrix maintained in this entry at implementation; unverified per browser version).
  2. Unsupported formats still attach and sync as files; they show a placeholder instead of a preview, never an error (aligns with LSYN-032 rule 2).
  3. Written exports convert to a universally readable format (JPEG or PNG) unless the user picks original (new rule).
  4. Format detection sniffs content, never trusts the file extension (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Preview placeholders.
- **Repo placement:** Platform media layers (`unknown`: confirm locations).
- **Dependencies:** LSYN-032, PLAT-245.
- **Acceptance:**
  - [ ] Extensions are never trusted for format.
  - [ ] Unsupported formats attach without error.
- **Test plan:** Format matrix tests per platform.
- **Sources:** Platform codec conventions; browser support unverified per version.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-361 Thumbnail generation

- **Parent / sub-features:** PLAT-360.
- **What it does:** How previews are generated and cached per platform.
- **Rules and edge cases:**
  1. Thumbnails generate lazily on first display, in a background queue, capped at proposal 4 concurrent jobs (proposal).
  2. Thumbnails live in the platform cache directory (PLAT-160 through PLAT-165); a cache purge costs regeneration, never data loss (aligns with the storage entries).
  3. Thumbnail size is fixed per surface (proposal two sizes: list and detail); no unbounded original-size previews (new rule).
  4. Generation failures mark the item with the placeholder (PLAT-360 rule 2) and log once per item, never retry in a loop (new rule).
- **Data:** Thumbnails in cache only.
- **API and events:** None.
- **UI:** Thumbnails and placeholders.
- **Repo placement:** Platform media layers (`unknown`).
- **Dependencies:** PLAT-160..165, PLAT-360.
- **Acceptance:**
  - [ ] Cache purge loses no user data.
  - [ ] Failures never retry-loop.
- **Test plan:** Cache-purge walkthrough; failure injection.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-362 Media upload constraints

- **Parent / sub-features:** PLAT-360, PLAT-174.
- **What it does:** Size and type limits for attachments per platform.
- **Rules and edge cases:**
  1. One attachment limit applies across platforms (value owned by the attachments lane; this entry enforces consistent client-side checks) (new rule).
  2. Client-side checks reject oversize before upload starts with the limit named (aligns with PLAT-174 rule 3).
  3. Mobile photo-library picks may transcode HEIC to JPEG per the user's export setting (PLAT-360 rule 3); transcoding is shown in the picker UI when it will happen (new rule).
  4. Resumable uploads follow LSYN-011 semantics on every platform (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Picker notices, rejection errors.
- **Repo placement:** Platform upload code (`unknown`).
- **Dependencies:** PLAT-174, PLAT-360, LSYN-011.
- **Acceptance:**
  - [ ] Oversize rejected before upload with the limit named.
  - [ ] Transcoding is announced in the picker.
- **Test plan:** Constraint tests per platform.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Notices localized.

### PLAT-363 Audio and video playback

- **Parent / sub-features:** PLAT-360.
- **What it does:** Playing attached audio and video per platform.
- **Rules and edge cases:**
  1. Playback uses the platform player on every platform; no bundled codec pack in v1 (new rule).
  2. Formats the platform cannot play download and hand off to the system handler, never show a broken player (new rule).
  3. Playback respects the device mute state and audio focus rules; the app pauses on calls and other-app audio (platform conventions; new rule).
  4. Background audio playback is out of scope for v1; leaving the app pauses playback (scope rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Player.
- **Repo placement:** Platform players (`unknown`).
- **Dependencies:** PLAT-360.
- **Acceptance:**
  - [ ] Unplayable formats hand off cleanly.
  - [ ] Audio focus rules hold.
- **Test plan:** Playback matrix per platform.
- **Sources:** Platform media conventions; rules ours.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Player chrome localized.
