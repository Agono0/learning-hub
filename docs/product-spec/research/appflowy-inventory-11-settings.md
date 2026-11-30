# AppFlowy Feature Inventory - Chunk 11: Settings

Scope: user-facing settings and personalization. Conventions: **verified** = observed on cited official source; **proposal** = inference; **unknown** = not found. All "Proposed test" items are proposed tests, not verified runtime behavior.

Source URLs used in this chunk:

- G-TABS: https://appflowy.com/guide/tab-management
- D-SHORT: https://docs.appflowy.io/docs/appflowy/community/appflowy-mentorship-program/mentorship-2022/mentee-projects/shortcuts-and-customized-hotkeys-for-appflowy (2023 mentorship doc; flagged older)
- D-THEMES: https://docs.appflowy.io/docs/appflowy/community/appflowy-mentorship-program/mentorship-2022/mentee-projects/custom-themes (mentorship doc; flagged older)
- G-MEET: https://appflowy.com/guide/ai-meeting-notes
- G-BACKUP: https://appflowy.com/guide/back-up-your-data
- G4: https://appflowy.com/guide/v0-11-1-v0-12-0-new-features
- SELFHOST: https://appflowy.com/docs/self-host-appflowy-overview
- R1: https://raw.githubusercontent.com/AppFlowy-IO/AppFlowy/main/README.md
- CL: https://raw.githubusercontent.com/AppFlowy-IO/AppFlowy/main/CHANGELOG.md

## 1. Appearance and personalization

### 1.1 Themes

- Behavior/UX: Predefined themes switchable from Settings; custom theme creation is documented as a feature goal (users set colors and styles of elements such as links, fonts, sizes); themes are defined in light/dark pairs. Fonts, themes, shortcuts, and RTL support are listed as personalization features. Status: predefined themes verified (D-THEMES, SELFHOST); the full custom-theme builder is from an older mentorship doc and its current shipped state is unknown.
- Data-model hint: Verified as documented (D-THEMES, developer section): a theme is a named color scheme with light and dark variants registered in a theme map and surfaced in the appearance settings; a user-facing custom-theme editor would persist the same structure (proposal).
- Proposed test: Switching theme re-renders the app without restart; a custom theme (if present) persists across launches in both light and dark mode.

### 1.2 Document and display options

- Behavior/UX: Document width setting; app display-size scaling on mobile; font size persistence across restarts. Status: verified. Sources: CL (v0.8.6 width, v0.8.2 scaling, v0.9.3 font-size fix).
- Data-model hint (proposal): per-device or per-account display settings (cross-device settings sync exists for language/date formats/week start, chunk 9).
- Proposed test: Changing document width applies to the open document; mobile display scaling survives relaunch.

### 1.3 Language and regional settings

- Behavior/UX: UI translations are community-maintained (inlang; JSON translation files in the repo). Language, date/time formats, and week-start day sync across devices under one account. Week start can be set to Monday, controlling calendar layouts and the date picker. RTL mode supported. Status: verified. Sources: R1 (translations), CL (v0.9.8, v0.9.8 week start, RTL fixes).
- Data-model hint (proposal): locale bundle selection plus per-account regional settings document.
- Proposed test: Setting week start to Monday re-renders calendar view and date pickers on all the account's devices.

## 2. Keyboard and shortcuts

### 2.1 Shortcuts settings page

- Behavior/UX: A Shortcuts page in Settings lists custom shortcuts with a link to predefined shortcuts; clicking a key combination opens a popup to capture and assign a new combination. Status: verified as designed and shipped in parts (D-SHORT, flagged older; CL v0.8.2 references the Shortcuts page). Current editable-shortcut catalog unknown.
- Data-model hint (proposal): a keymap table binding command ids to key combinations, user overrides stored separately from defaults.
- Proposed test: Rebinding a command takes effect immediately; resetting restores the default binding.

### 2.2 Tab and window management

- Behavior/UX: Full tab system: open in new tab via Cmd/Ctrl+Click or middle-click (sidebar pages, inline page links), + in tab bar opens Quick Open, Cmd/Ctrl+T opens search/new page in a tab; close Cmd/Ctrl+W (last tab protected); next/previous tab Cmd/Ctrl+PgDn/PgUp; cycle Ctrl+Tab; reopen closed tab Cmd/Ctrl+Shift+T; per-tab back/forward history with buttons and Cmd/Ctrl+[ / ]; drag to reorder; context menu with Copy Link, Refresh, Duplicate, Pin, Reopen Last Closed, Close, Close Others, Close Left/Right; pinned tabs show icon only, resist Cmd/Ctrl+W, persist across launches; full session restore including pinned state; deleted pages restore as "Page not found" or route to Trash if recoverable. Status: verified. Sources: G-TABS, B-125 (v0.12.5).
- Data-model hint (proposal): a tab list of page references with per-tab navigation stacks and a pinned flag, persisted for session restore.
- Proposed test: Relaunching restores all tabs with pinned state and per-tab histories; closing the only tab is ignored.

## 3. Notifications

### 3.1 Notification settings

- Behavior/UX: Setting to enable or disable mobile push notifications; push covers mentions, page invites, and permission changes. In-app notification center (chunk 7). Status: verified. Sources: CL (v0.10.3, v0.11.4).
- Data-model hint (proposal): per-device push toggle plus server-side notification routing.
- Proposed test: With push off, mentions still appear in the notification center but no push arrives.

## 4. Account and security

### 4.1 Account settings

- Behavior/UX: Password login with forgot/change password options (desktop and mobile); in-app sign-in on iOS; OAuth-style sign-in for AI app connections (chunk 8). Workspace user profile: avatar, about me, profile card banner. Status: verified. Sources: CL (v0.9.1, v0.9.5 iOS, v0.9.9).
- Data-model hint (proposal): account credentials managed by the auth service (AppFlowy Cloud); profile is workspace-scoped metadata.
- Proposed test: Changing the password invalidates the old one for new sign-ins; profile edits show across the workspace.

### 4.2 Members and Groups administration

- Behavior/UX: Settings > Members shows member avatar and joined time and manages pending members; workspace Groups managed under Settings > Workspace > People > Groups tab (also referenced as Settings > Members in v0.14.0). Invitation by copied link. Status: verified. Sources: CL (v0.9.1, v0.9.8), G-PAGE (chunk 7), B-140.
- Data-model hint (proposal): member roster with invite state; groups as membership sets (see chunk 7).
- Proposed test: Removing a pending member revokes their unused invite; group edits propagate to page access.

## 5. Data management

### 5.1 Manage Data

- Behavior/UX: Settings > Manage Data exposes file storage location (click path to open the local directory), Clear cache, and workspace Backup (owner-only). Local audio recordings live under an audio_recordings folder relative to the storage location. Status: verified. Sources: G-MEET, G-BACKUP.
- Data-model hint (proposal): configurable local storage root; cache is derived data safe to clear.
- Proposed test: Clearing cache does not lose synced content; changing storage location moves local files.

### 5.2 Default transcript language

- Behavior/UX: A Settings option picks the default language for AI transcripts, applied to all new transcripts. Status: verified. Source: G4 (AI section).
- Data-model hint (proposal): a workspace/user AI preference consumed at transcript creation.
- Proposed test: A new transcript defaults to the configured language without per-transcript selection.

## 6. Self-hosted administration

### 6.1 Admin panel capabilities

- Behavior/UX: Toggle AI features on/off instance-wide (AI UI hidden when disabled); signup whitelist by domain or email, toggleable without redeploy; guest invite approval queue with email notifications to admins; MCP enable/disable, per-user MCP restrictions, approval requests; custom namespaces; web server URL configuration in Settings enables Publish, Copy Link to Share, and Custom URLs. Status: verified. Sources: G4 (self-hosted section), GH-AIPLUG (chunk 8), CL (v0.10.5, v0.8.1).
- Data-model hint (proposal): instance-level config store gating feature availability and access control lists.
- Proposed test: Each toggle takes effect without redeploy: AI hidden, signup restricted, invites queued, MCP refused with the documented message.

## 7. Gaps and unknowns

- Complete current Settings menu structure: no single official page observed enumerating it; assembled here from feature docs and changelog. Status: unknown (structure), individual items verified as cited.
- Custom theme builder current availability: unknown (older mentorship doc only).
- Custom shortcut catalog extent: unknown.
- Per-workspace vs per-account vs per-device settings boundaries (except the verified synced set: language, date/time formats, week start): unknown.
