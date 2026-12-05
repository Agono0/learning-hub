# Obsidian Mobile app — docs-only research chunk

Area: Obsidian → Mobile app (chunk 12). Claim tags: `[V]` source-verified, `[D]` dated/version-bound, `[I]` inferred, `[U]` unknown.

## 1. Sources and fetch measurements

All times measured with the shell `date` command around the call on 2026-11-29 ~00:53 EET; not estimated.

| #   | URL                                                                                                          | Status                                                                                                 | Measured time                                  |
| --- | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------ | ---------------------------------------------- |
| MB1 | https://help.obsidian.md/mobile                                                                              | Fetched (Mobile app overview)                                                                          | 641 ms wall clock, 4-URL batch with 3 failures |
| MB2 | https://obsidian.md/help/ios                                                                                 | Fetched (Obsidian for iOS and iPadOS) from the official mirror                                         | 165 ms wall clock, two-URL call with MB3       |
| MB3 | https://obsidian.md/help/android                                                                             | Fetched (Obsidian for Android) from the official mirror                                                | same call as MB2                               |
| —   | https://help.obsidian.md/obsidian-for-android, /obsidian-for-ios, /mobile-apps, /mobile/ios, /mobile/android | INACCESSIBLE: CRAWL_NOT_FOUND (wrong slugs; the iOS/Android pages live at /help/ios and /help/android) | 641 ms batch + 613 ms probe                    |
| —   | one `web_search` call to resolve the iOS/Android slugs                                                       | succeeded                                                                                              | 270 ms                                         |

## 2. Cross-platform mobile features [V MB1]

- Apps for iOS/iPadOS and Android via the App Store and Google Play; mobile works like desktop with mobile-only features: widgets, toolbar, quick action. [V MB1]
- Mobile toolbar: customizable action row above the keyboard; scrollable by swiping; reorder/remove/add actions under Settings → Interface → Configure mobile toolbar; global commands (e.g. Change theme) can be added via "Add a command...". [V MB1]
- Quick Action: one command bound to a pull-down gesture from the top of the app; defaults to opening the Command palette; configurable in Settings → Interface. [V MB1]
- Navigation bar (shown when not editing): back/forward, plus button equivalent to Quick switcher (create or find note), tab count with tab switcher/new tab, and an "Open menu" replacing the desktop Ribbon. "Toggle keyboard" toolbar option swaps toolbar for navigation bar. [V MB1]

## 3. iOS and iPadOS [V MB2]

- Widgets require iOS/iPadOS 18+ and are unavailable when "Require Face ID" unlock is on. Lock Screen/Control Center widgets: Quick Capture, new note, specific note, daily note, search, open app. Home Screen widgets: Quick Capture, create note, view note, daily note. Customizable per widget (vault, note). [D MB2]
- Quick Capture: save text without waiting for the vault to load; from Lock Screen, Control Center, Home Screen, or Shortcuts. Requires Obsidian 1.14+ and iOS/iPadOS 26+. With Live Activities enabled, the capture appears on the Lock Screen and in the Dynamic Island on supported iPhones. [D MB2]
- Voice Capture: record a voice note inside Quick Capture with live transcription; editable transcript; pause/resume; keeps recording when the app is minimized or the device locked, with live transcript and timer on Lock Screen/Dynamic Island. Settings: transcription language (None = audio only), microphone source, Save Audio File toggle, and Audio from Other Apps behavior (Keep Playing / Lower Volume / Pause). 24 documented transcription languages (list on the page). [V MB2]
- Capture locations: new note in a folder (optional template and note name), append/prepend to daily note, append/prepend to a bookmarked note, append/prepend to a chosen note; "Open Note after Capture" toggle. [V MB2]
- Quick Capture template placeholders: `{{content}}`, `{{date}}`, `{{time}}`, `{{latitude}}`, `{{longitude}}`, `{{shortAddress}}`, `{{fullAddress}}`, `{{googleMapsLink}}`, `{{appleMapsLink}}`, `{{openStreetMapLink}}`. [V MB2]
- Shortcuts app integration: Quick Capture, Open Bookmark, Open New Note, Open Daily Note, Capture to Daily Note, Capture to Bookmark, Get Bookmarked Note, Get Daily Note, Search Vault, Bookmark Link, Open Obsidian. Capture shortcuts add content in the background. [V MB2]
- Share Sheet (iOS/iPadOS 18+, requires Obsidian 1.13.0+): share from other apps to Obsidian with Locations (new note, daily note, bookmarked note, chosen note, new bookmark); per-location options include folder, template, bookmark group, append/prepend, and full-text vs URL-only for links. [D MB2]
- Share Sheet template placeholders: `{{author}}`, `{{description}}`, `{{domain}}`, `{{favicon}}`, `{{image}}`, `{{published}}` (with custom format variant), `{{site}}`, `{{title}}`, `{{url}}`, `{{wordCount}}`, plus `{{date}}`/`{{time}}` with custom formats. Template is applied first, then shared content added. [V MB2]
- Siri commands documented: "Capture using Obsidian", "Capture to Obsidian", "Open my daily note in Obsidian", "Search in Obsidian". Spotlight quick actions: New Note, Search, Daily Note. [V MB2]

## 4. Android [V MB3]

- Distributed via Google Play or APK; supports Android 5.1+. [V MB3]
- Vault location choice at first launch: device storage (recommended; shared location usable by third-party sync tools; survives uninstall; requires "All files" access, which Google reserves for document-management apps; Obsidian states the data is never accessible to them) or app storage (private sandbox; Obsidian Sync and community sync plugins work, but shared-storage tools like Syncthing do NOT; uninstalling deletes local notes). [V MB3]
- Widgets (static, no note previews, resizable, multiple instances with different parameters): Open Note, New Note, Search, Daily Note, Open Obsidian. [V MB3]
- Quick Settings tiles (Android 7.0+): one tile per type, added from the notification shade, configurable by long-press. [D MB3]
- App shortcuts (Android 7.1+): Open note and Daily note via long-pressing the app icon, dragging to home screen, or launcher search; documented as not configurable in Obsidian 1.11, with an overhaul planned for later versions. [D MB3]

## 5. Overlap notes

- Sync chunk owns sync mechanics; this chunk adds only the Android storage-choice constraints on third-party sync. [V MB3]
- Daily notes chunk: daily note is a capture/share target; only the integration points are new. [V MB2]
- Bookmarks chunk: capture-to-bookmark and Bookmark Link extend the bookmark item semantics on mobile. [V MB2]
- Command palette chunk: Quick Action's default is the palette; no new palette detail. [V MB1]
- Templates chunk: Quick Capture/Share Sheet templates use their own placeholder sets (listed here), distinct from the core Templates plugin's `{{title}}/{{date}}/{{time}}`. [V MB2]
- Notion/AppFlowy mobile inventories: captured separately in those chunks. [I]

## 6. Proposed Learning Hub design hints (proposal — NOT Obsidian documentation)

- Data model hint (proposal): capture targets ("locations") as named, reusable rules: behavior (new note / append / prepend), destination (folder, daily note, bookmarked note, chosen note, bookmark list), optional template, and post-capture navigation. [I]
- Data model hint (proposal): capture templates with typed placeholders (content, date/time, geo coordinates/address/map links; article metadata for shared links). [I]
- Data model hint (proposal): a pull-down quick action bound to exactly one command. [I]
- Data model hint (proposal): mobile storage mode as a first-launch choice with a durability warning for sandboxed storage. [I]
- Data model hint (proposal): voice capture as audio + live transcript with independent save-audio and transcription-language settings. [I]

## 7. Proposed acceptance checks (proposed tests only)

- [ ] A capture location of type "append to daily note" adds text to today's note without opening the editor.
- [ ] A Quick Capture template renders `{{content}}` and geo placeholders.
- [ ] A shared link with a URL-only location saves just the URL; with full-text it saves extracted content.
- [ ] Voice capture continues while the device is locked; disabling transcription keeps audio recording.
- [ ] On app-storage mode, a shared-storage sync tool cannot reach the vault; uninstalling warns about local data loss.
- [ ] The pull-down gesture invokes the configured quick action.

## 8. Unknown / not covered

- iPad-specific (Split View, Pencil) behavior is not described on MB2. [U]
- Android share-sheet/target equivalence to the iOS Share Sheet is not described on MB3. [U]
- Which transcription languages work on which devices is explicitly variable ("some devices support fewer"). [V MB2]
