# AppFlowy Feature Inventory - Chunk 9: Offline / Sync

Scope: user-facing offline behavior and synchronization. Conventions: **verified** = observed on cited official source; **proposal** = inference; **unknown** = not found. All "Proposed test" items are proposed tests, not verified runtime behavior.

Source URLs used in this chunk:

- G-VAULT: https://appflowy.com/guide/vault-workspace
- G-BACKUP: https://appflowy.com/guide/back-up-your-data
- G4: https://appflowy.com/guide/v0-11-1-v0-12-0-new-features
- G5: https://appflowy.com/guide/v0-13-0-New-Features-and-Bug-Fixes
- B-CAL: https://appflowy.com/blog/creating-a-calendar-view-for-the-appflowy-database
- SELFHOST: https://appflowy.com/docs/self-host-appflowy-overview
- CL: https://raw.githubusercontent.com/AppFlowy-IO/AppFlowy/main/CHANGELOG.md

## 1. Offline operation

### 1.1 Offline-capable native apps

- Behavior/UX: AppFlowy positions its native apps (macOS, Windows, Linux, iOS, Android) as "designed to work offline". Status: verified (positioning statement). Source: SELFHOST.
- Data-model hint (proposal): local-first storage with sync as a layer on top; reads/writes never require the network.
- Proposed test: With the network off, existing pages open and edits save locally; on reconnect, changes appear on other devices.

### 1.2 Local-only workspaces (Anonymous Vault)

- Behavior/UX: The former Anonymous Mode on the desktop login is now the Anonymous Vault: fully offline, local AI support, one anonymous workspace per device install, no account, no vault/cloud switching, limited non-AI features. Anonymous sign-in also exists on mobile. Status: verified. Sources: G-VAULT, CL (mobile anonymous sign-in entry).
- Data-model hint (proposal): account-less local profile; data keyed to the device installation.
- Proposed test: A workspace created anonymously never appears in a cloud account's workspace list; uninstalling removes access to it.

### 1.3 Vault Workspace offline AI

- Behavior/UX: In a Vault Workspace, data is stored only on the device and all features work without internet except team collaboration and cloud account management; AI (including RAG search) runs fully locally. Details and pricing in chunk 6. Status: verified. Sources: G-VAULT.
- Data-model hint: verified as described (G-VAULT): local document index + local models; vault storage separate from cloud workspaces (proposal).
- Proposed test: Offline, a vault user can search, edit, and run AI chat over vault content; collaboration entry points are the only things unavailable.

## 2. Synchronization

### 2.1 Sync protocol

- Behavior/UX: A syncing protocol introduced in v0.9.4 is optimized for faster, more reliable multi-user and multi-device sync. v0.13.0 increased per-workspace merge workers and improved conflict-merging algorithms, fixed disk-write, unstable-network, and WebSocket issues on Linux and Android, and improved sync for large databases. Status: verified. Sources: CL (v0.9.4), G5 (item 8).
- Data-model hint: CRDT-based sync (verified as documented: `yrs` CRDTs under storage and sync, B-CAL); conflict merging happens server-side per workspace with multiple workers (verified as described, G5).
- Proposed test: Edits from two devices to the same document merge without either edit being lost; a large database syncs completely after first open on a new device.

### 2.2 Background sync and caching

- Behavior/UX: Background syncing of recent view history and database cache persistence: last-viewed pages and database states restore quickly on app reopen; syncing runs in the background. Status: verified. Source: G4 (sync section).
- Data-model hint (proposal): a local cache of recent view states plus persisted database snapshots, refreshed opportunistically.
- Proposed test: Reopening the app after time away shows the last-viewed page immediately, then catches up in the background.

### 2.3 Sync status visibility

- Behavior/UX: A synchronization indicator inside documents and databases shows sync status; a network connection indicator exists on mobile; a disconnect banner appears on connection loss. Status: verified. Sources: CL (sync indicator entries, v0.9.5 network indicator, v0.11.3 disconnect banner fix).
- Data-model hint (proposal): client tracks pending-outbound-changes and connection state to drive the indicators.
- Proposed test: Going offline surfaces the indicator/banner; returning online clears it after pending changes sync.

### 2.4 Settings sync across devices

- Behavior/UX: Date and time formats, language, and week-start day sync across devices under the same account. Favorites ordering syncs (fixed in v0.13.0). Status: verified. Sources: CL (v0.9.8), G5 (mobile fixes).
- Data-model hint (proposal): a per-account settings document synced like other data.
- Proposed test: Changing week start on desktop reflects in mobile's calendar and date picker.

## 3. Backup and restore

### 3.1 Workspace backup

- Behavior/UX: Settings > Manage Data > Backup exports all workspace data (pages, databases, files) as a .zip. Owner-only; members cannot access it. Cloud workspaces: progress popup, zip delivered via email. Local anonymous or Vault workspaces: notification in-app instead of email. Duration scales with workspace size; no strict backup-count limit. Status: verified. Source: G-BACKUP.
- Data-model hint (proposal): backup serializes the workspace's full data set plus file assets into a zip archive generated server-side for cloud, locally otherwise.
- Proposed test: A cloud backup arrives by email as a zip containing pages, databases, and files; a vault backup completes without any email.

### 3.2 Restore

- Behavior/UX: Restore from a backup file is supported; the guide directs users to contact support for assistance with restoration. No self-serve restore flow is documented on the page. Status: verified (restore supported, assisted); self-serve restore unknown. Source: G-BACKUP.
- Data-model hint (proposal): restore reimports the zip into a workspace (related: importing the exported workspace zip as a new workspace is documented in B-WEB, see import/export chunk).
- Proposed test: A backup zip can be brought back into AppFlowy with content intact (the exact supported path, self-serve vs assisted, to be confirmed).

## 4. Data ownership posture

### 4.1 Self-hosting for data control

- Behavior/UX: Self-hosting AppFlowy Cloud gives complete data control; cloud data is otherwise hosted on AWS (per the vault comparison). Status: verified. Sources: SELFHOST, G-VAULT.
- Data-model hint (proposal): same sync/storage stack, operator-controlled deployment.
- Proposed test: n/a (deployment posture).

## 5. Gaps and unknowns

- The old "sync desktop and mobile" guide referenced by the changelog now 404s; no current official end-to-end sync setup/troubleshooting page observed. Status: unknown (guide moved or removed).
- Conflict-resolution UX (whether users ever see conflicting versions to pick from): not described in observed sources. Status: unknown.
- Selective sync (choosing which spaces sync to mobile): unknown.
- Sync encryption details (in transit/at rest) for cloud workspaces: a user question on G-VAULT asks this; no official answer observed. Status: unknown.
