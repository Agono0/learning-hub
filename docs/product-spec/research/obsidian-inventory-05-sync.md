# Obsidian research - Area 5: Obsidian Sync (multi-device sync service)

Docs-only research for the Learning Hub feature spec. No Learning Hub status is claimed and no source code is reproduced.

Provenance tags: [V] source-stated; [D] dated or version-bound; [I] inferred proposal; [U] not stated. Checkboxes are proposed acceptance tests, not executed results.

## Sources (measured fetch times, 2026-11-29 EET)

Batch at 00:41:14:

- https://help.obsidian.md/Obsidian+Sync/Introduction+to+Obsidian+Sync
- https://help.obsidian.md/Obsidian+Sync/Set+up+Obsidian+Sync
- https://help.obsidian.md/Obsidian+Sync/Plans+and+storage+limits
- https://help.obsidian.md/Obsidian+Sync/Version+history
- https://help.obsidian.md/Obsidian+Sync/Security+and+privacy
- https://help.obsidian.md/Obsidian+Sync/Troubleshoot+Obsidian+Sync

Batch at 00:43:15:

- https://help.obsidian.md/Obsidian+Sync/Sync+settings+and+selective+syncing
- https://help.obsidian.md/Obsidian+Sync/Status+icon+and+messages
- https://help.obsidian.md/Obsidian+Sync/Sync+regions
- https://help.obsidian.md/Obsidian+Sync/Headless+Sync
- https://help.obsidian.md/Obsidian+Sync/Frequently+asked+questions
- https://help.obsidian.md/Obsidian+Sync/Switch+to+Obsidian+Sync
- https://help.obsidian.md/Obsidian+Sync/Local+and+remote+vaults

Inaccessible at fetch time (three attempts): https://help.obsidian.md/Obsidian+Sync/Collaborate+on+a+shared+vault (empty content). Also 404: Sync+limitations, Select+files+to+sync, Troubleshooting (the working page is Troubleshoot+Obsidian+Sync), Sync+FAQ (the working page is Frequently+asked+questions). Shared-vault collaboration details below come only from cross-references in other pages (20-person share limit, shared vaults do not count toward the vault limit, a version-history image is referenced from that page).

---

## 1. Service model

### 1.1 Remote vault as centralized storage

- **Behavior/UX** [V]: Sync is an add-on service that keeps notes private across devices by connecting each device's local vault to a remote vault. Local vaults connect to that remote vault directly through the app, unlike folder-monitoring services (Dropbox, iCloud, OneDrive, Google Drive) where the cloud service is a passthrough over a monitored folder.
- **Testable detail** [V]: The vault can live in almost any folder (external drive, `C:\`, Android app storage), because sync is app-mediated rather than tied to a special folder. Recommended locations avoid third-party synced folders.
- **Data model hint (proposal)** [I]: model three entities - local vault (device, path), remote vault (id, region, encryption mode), and account (plan, storage) - with the device-to-remote link as its own record so one device can point at one remote vault at a time.
- **Proposed tests (not run)**:
  - [ ] A local vault in any writable folder can be connected without moving it.
  - [ ] Disconnecting removes the device link but leaves local files untouched.
  - [ ] Deleting a remote vault does not delete any local vault.

### 1.2 File-level change tracking

- **Behavior/UX** [V]: Sync tracks changes at the file level and transfers only modified files, not whole folders, which reduces bandwidth and sync time.
- **Testable detail** [V]: Changes made offline are queued and sync when the device reconnects and the app is open; the local vault stays fully functional offline.
- **Testable detail** [V]: Files are only synced while Obsidian is running; there is no background sync when the app is closed.
- **Data model hint (proposal)** [I]: a per-file sync state (clean, dirty, uploading, downloading, conflicted, skipped) plus a durable outbound queue is the minimum to support offline editing and resume.
- **Proposed tests (not run)**:
  - [ ] Editing one note uploads one file, not the folder.
  - [ ] Edits made offline sync on reconnect without user action.
  - [ ] Closing the app pauses syncing and reopening resumes it.
  - [ ] A large file that exceeds the plan limit is refused with a clear reason and does not block other files.

### 1.3 Account, plan and device prerequisites

- **Behavior/UX** [V]: Sync needs an Obsidian account and an active Sync subscription, and the Sync core plugin must be enabled. A backup system is recommended and the docs state plainly that a syncing service is not a backup.
- **Testable detail** [V]: Sync supports every platform Obsidian runs on: Windows, macOS, Linux, Android, iOS. Apple Lockdown Mode requires Obsidian to be added as an exclusion.
- **Data model hint (proposal)** [I]: entitlement checks (plan, expiry) should gate the sync engine at start-up and surface a single clear state, rather than failing per file.
- **Proposed tests (not run)**:
  - [ ] With no subscription, the Sync settings explain the requirement instead of failing silently.
  - [ ] With the plugin disabled, no network activity occurs.
  - [ ] An expired subscription produces one blocking message, not one per file.

---

## 2. Plans, storage and retention

### 2.1 Plan comparison (as documented)

|                   | Sync Standard | Sync Plus       |
| ----------------- | ------------- | --------------- |
| Synced vaults     | 1             | 10              |
| Maximum file size | 5 MB          | 200 MB          |
| Total storage     | 1 GB          | 10 GB to 100 GB |
| Version history   | 1 month       | 12 months       |
| Devices           | Unlimited     | Unlimited       |
| Shared vaults     | Yes           | Yes             |

- **Testable detail** [V]: Storage is a single account-wide limit across all vaults; there is no per-vault limit. Version history and attachments count toward it. Shared vaults do not count toward the vault limit.
- **Testable detail** [V]: A remote vault can be shared with up to 20 people.
- **Data model hint (proposal)** [I]: keep limits as plan attributes (max vaults, max file size, storage cap, retention window) rather than hard-coded checks, so a plan change is data, not code.
- **Proposed tests (not run)**:
  - [ ] Uploading a file above the plan's per-file limit is refused with the limit named.
  - [ ] Total usage across vaults is shown as one number with a breakdown.
  - [ ] A shared vault does not consume a vault slot.

### 2.2 When storage runs out

- **Behavior/UX** [V]: At the limit, Sync stops syncing files and prompts the user to prune remote vaults. The documented flow: open Settings, Sync, "View largest files" next to "Vault size over limit", delete large local files, wait for sync to finish, then select Prune to remove them from the remote vault.
- **Testable detail** [V]: Pruning is a separate, explicit step from deleting; a deleted local file stays in the remote vault until pruned, which is also why it keeps counting against storage.
- **Data model hint (proposal)** [I]: separate "deleted locally, retained remotely" from "purged remotely" as distinct states with their own storage accounting, and show both in the usage UI.
- **Proposed tests (not run)**:
  - [ ] Hitting the limit stops uploads but keeps downloads and local editing working.
  - [ ] The largest-files view lists files by size with paths.
  - [ ] Prune only removes files already deleted locally, and reports freed space.

### 2.3 Downgrade and expiry behavior

- **Behavior/UX** [V]: There is no direct way to remove specific files from a remote vault quickly; attachments are retained in version history for up to two weeks, so the documented way to shrink storage is to create a new remote vault with attachments disabled and delete the old one, losing version history. Downgrading from Plus to Standard also requires reducing to one vault.
- **Testable detail** [V]: After a subscription expires, remote vaults and version history are kept for one month; a refund deletes the data immediately. Local vaults are unaffected in both cases.
- **Data model hint (proposal)** [I]: retention should be a documented, queryable policy per account state (active, expired, refunded), because "data still there" versus "data gone" is a user-visible commitment.
- **Proposed tests (not run)**:
  - [ ] An expired account shows a one-month countdown before remote data is removed.
  - [ ] Creating a new remote vault warns that version history will be reset.
  - [ ] A downgrade blocked by vault count names the vaults to remove.

### 2.4 Region choice

- **Behavior/UX** [V]: A remote vault is created on a regional server: Automatic (chosen by IP at setup), Asia (Singapore), Europe (Frankfurt), North America (San Francisco), Oceania (Sydney).
- **Testable detail** [V]: After creation the data center cannot be moved without re-uploading; the documented migration is destructive - remote data is removed and re-uploaded, and all version history is lost.
- **Data model hint (proposal)** [I]: store the region as an immutable attribute of the remote vault and make migration a new-vault operation with an explicit warning, rather than an in-place setting.
- **Proposed tests (not run)**:
  - [ ] The region is visible in settings after creation.
  - [ ] Migration requires an explicit acknowledgement of version-history loss.
  - [ ] Each device reconnects to the new vault and keeps its per-device settings.

---

## 3. Setup and connection

### 3.1 First-time setup order

- **Behavior/UX** [V]: Log in with the Obsidian account, enable the Sync core plugin, then under Settings, Sync choose Remote vault, Create new vault, enter a name, pick a region and set an encryption password. Then connect, unlock, and - deliberately - adjust settings before starting sync.
- **Testable detail** [V]: The docs advise not starting sync immediately: a pop-up offering to exclude folders and start syncing should be dismissed so selective sync can be configured first, and the app must be restarted after changing sync settings.
- **Data model hint (proposal)** [I]: make "connected but not syncing" a first-class state with a visible resume action, since the documented flow depends on it.
- **Proposed tests (not run)**:
  - [ ] A new remote vault ends in a connected, paused state until the user starts syncing.
  - [ ] Changing selective sync prompts for the required restart.
  - [ ] The encryption password is required at connect time and never shown again.

### 3.2 Adding a second device

- **Behavior/UX** [V]: On a fresh install the vault switcher offers Setup (desktop) or Setup Obsidian Sync (mobile); after login and 2FA the user picks the remote vault, names the local vault, and creates it. The docs suggest reusing the same local vault name as the other device if Obsidian URIs are used.
- **Testable detail** [V]: If the local vault already has notes, the user is warned that they will be merged, and conflicts are handled by the conflict-resolution rules.
- **Data model hint (proposal)** [I]: device onboarding should be resumable, since it spans login, 2FA, vault selection, naming, and a settings pass before the first sync.
- **Proposed tests (not run)**:
  - [ ] Onboarding a second device requires no manual file copying.
  - [ ] A non-empty local vault shows the merge warning before any download.
  - [ ] The chosen local name is used for Obsidian URIs on that device.

### 3.3 Managing remote vaults

- **Behavior/UX** [V]: Settings, Sync shows the connected remote vault with Disconnect and Manage; Manage lists every remote vault the account can access, including shared ones. Deleting a remote vault requires confirmation and does not delete local data; the trash icon may be hidden until the device disconnects.
- **Testable detail** [V]: If a local vault sits inside a third-party sync service, the Sync settings show a red error with a link to the migration guide.
- **Data model hint (proposal)** [I]: detect and warn about a vault inside a monitored folder at connect time, because double-syncing is the documented cause of disappearing files.
- **Proposed tests (not run)**:
  - [ ] Manage lists shared vaults distinctly from owned ones.
  - [ ] Deleting a remote vault leaves the local vault readable and warns about the consequence.
  - [ ] A vault inside a synced folder is flagged before syncing starts.

### 3.4 Settings profiles

- **Behavior/UX** [V]: Multiple configuration folders can sync to the same remote vault, creating separate profiles (for example one for mobile, one for a laptop), by setting "Override config folder" under Files and links to a name starting with a dot, then relaunching.
- **Testable detail** [V]: Changing the profile requires reconfiguring sync settings, and the docs suggest copying the existing `.obsidian` folder to the new profile name to avoid re-downloading plugins and themes.
- **Data model hint (proposal)** [I]: treat the config folder name as part of the device profile identity, not a hidden path detail, since it determines what syncs.
- **Proposed tests (not run)**:
  - [ ] Two profiles on one device keep independent settings while sharing notes.
  - [ ] Switching profiles does not re-download plugins when the folder was copied.
  - [ ] A profile name without a leading dot is rejected.

---

## 4. Selective sync and configuration sync

### 4.1 File types

- **Behavior/UX** [V]: By default, notes, images, audio, video, PDFs and the configuration folder sync; other file types require toggling "Sync all other types". Selective sync defaults turn on images, audio, videos and PDFs.
- **Testable detail** [V]: Adding a file to Excluded files does not remove it from the remote vault if it was already synced, so settings must be configured before the first sync to save storage.
- **Data model hint (proposal)** [I]: an explicit allow-list per vault of synced categories plus a separate "already uploaded" set, so the UI can warn "this exclusion will not free space".
- **Proposed tests (not run)**:
  - [ ] A `.zip` does not sync until "Sync all other types" is on.
  - [ ] Excluding a type stops new uploads of that type.
  - [ ] The UI states when an excluded file is still consuming remote storage.

### 4.2 Vault configuration sync

- **Behavior/UX** [V]: Configuration sync defaults include other file types, main settings, appearance, themes and snippets, hotkeys, the active core plugin list, and core plugin settings. Community plugin lists (active and installed) are off by default and must be enabled manually.
- **Testable detail** [V]: Sync settings themselves never sync; device name and conflict resolution are per device and must be set on each one.
- **Data model hint (proposal)** [I]: group configuration into named categories with a per-category toggle, and mark each category as device-scoped or vault-scoped so the UI can explain why a setting does not travel.
- **Proposed tests (not run)**:
  - [ ] Enabling community plugin sync makes a plugin install appear on the second device after restart.
  - [ ] A hotkey change syncs without a restart on the other device.
  - [ ] Conflict resolution stays per device even after a settings sync.

### 4.3 Excluded folders and always-excluded items

- **Behavior/UX** [V]: Folders can be excluded from sync through a managed list. Always excluded: file recovery snapshots (kept in global settings), any file or folder beginning with `.` (except the vault's `.obsidian` configuration folder), and Sync's own settings.
- **Testable detail** [V]: Common examples that never sync: `.vscode`, `.git`, `.idea`, `.gitignore`.
- **Data model hint (proposal)** [I]: exclusion should be a single ordered rule list (patterns plus forced system rules) evaluated in one place, so "why is this file not syncing" has one answer.
- **Proposed tests (not run)**:
  - [ ] A `.git` folder never uploads, even if a user tries to include it.
  - [ ] Excluding a folder removes it from future uploads and shows it as excluded in the UI.
  - [ ] `.obsidian` syncs while other dot-folders do not.

### 4.4 Primary and secondary devices

- **Behavior/UX** [V]: The docs describe a primary device as the source of truth for settings and secondary devices as receivers, while stating that the terms are for clarity only and Sync does not differentiate between devices.
- **Testable detail** [V]: Applying synced settings may require a reload or force-quit; some settings hot-reload (most configuration, hotkeys, properties, appearance, already-enabled core plugin configs) and some do not (CSS snippets, themes, graph view configuration, core plugin states, and typically community plugins).
- **Data model hint (proposal)** [I]: label each settings category with its reload requirement so the UI can say "restart needed" before the user wonders why nothing changed.
- **Proposed tests (not run)**:
  - [ ] A theme change arrives on the second device and is visible after restart.
  - [ ] A hotkey change applies without restart.
  - [ ] Enabling a core plugin on one device propagates as a plugin state, not as a settings file diff.

---

## 5. Conflicts

### 5.1 How conflicts arise and are resolved

- **Behavior/UX** [V]: A conflict happens when the same file changes on two devices before syncing, most often when working offline. Markdown files are merged with Google's diff-match-patch algorithm; all other file types, including canvases, use last-modified-wins; settings JSON files are merged with local keys applied on top of remote keys.
- **Testable detail** [V]: Starting in Obsidian 1.9.7 the user chooses between Automatically merge (default) and Create conflict file. The conflict file is named `original-note-name (Conflicted copy device-name YYYYMMDDHHMM).md`, contains the local device's changes, and the original file keeps the remote version.
- **Testable detail** [V]: Conflict resolution is a per-device setting, so the same choice must be made on every device; the Sync log can be filtered by Merge Conflicts.
- **Data model hint (proposal)** [I]: a merge must preserve both sides as recoverable states (version history or conflict file) whatever the strategy, because automatic merge can produce duplicated text that a user has to fix by hand.
- **Proposed tests (not run)**:
  - [ ] Concurrent edits to different paragraphs merge without loss.
  - [ ] Concurrent edits to the same paragraph produce either a merged result or a conflict file matching the documented name pattern.
  - [ ] A canvas edited on two devices resolves last-modified-wins and the loser is recoverable.
  - [ ] A settings conflict keeps local keys on top and does not drop unknown remote keys.

### 5.2 Known conflict edge cases

- **Behavior/UX** [V]: If a note is created locally and, within a couple of minutes, a remote version of the same note is downloaded, Sync keeps the remote version without merging; the local version is recoverable through File recovery.
- **Testable detail** [V]: Automatic note creation at startup (daily notes, Templater) is called out as the pattern that triggers this.
- **Data model hint (proposal)** [I]: treat "same path created on two devices within a short window" as its own conflict class with its own resolution, rather than letting last-writer-wins decide silently.
- **Proposed tests (not run)**:
  - [ ] Creating the same daily note offline on two devices leaves both contents recoverable.
  - [ ] The conflict is reported in the log with the paths involved.
  - [ ] Recovery from File recovery restores the local version intact.

---

## 6. Status and diagnostics

### 6.1 Status icon

- **Behavior/UX** [V]: The status icon sits in the desktop status bar and the mobile right sidebar and has four documented states: Synced (green), Syncing (purple), Paused (purple), Disconnected (red). Clicking it opens a menu with Pause/Resume, Version history (greyed out unless viewing a note), Open Sync log, Deleted files, and Sync settings.
- **Testable detail** [V]: Disconnected means the plugin is active but the local vault is not connected to a remote vault - a distinct state from paused.
- **Data model hint (proposal)** [I]: four states with distinct icons and colors are enough for a user to act; adding more states without distinct actions mostly adds noise.
- **Proposed tests (not run)**:
  - [ ] The icon reflects each of the four states accurately within a few seconds of the change.
  - [ ] Pausing keeps the connection but stops transfers.
  - [ ] The version-history action is disabled when no note is open.

### 6.2 Activity log

- **Behavior/UX** [V]: The log records uploads, downloads, deletions, conflicts and connectivity problems, with timestamps, and can be opened from the status icon, Settings, Sync, Activity log, or the command palette. It can be filtered by All, Errors, Skipped and Merge Conflicts, and searched.
- **Testable detail** [V]: The log does not persist after the app closes; the docs advise copying it before closing.
- **Data model hint (proposal)** [I]: an in-memory ring buffer with copy/export is the honest design; if the product promises post-crash diagnosis it needs a persisted log, which Obsidian deliberately does not do.
- **Proposed tests (not run)**:
  - [ ] Each sync operation produces one log line with a timestamp and a path.
  - [ ] Filtering by Errors hides successful operations.
  - [ ] Closing and reopening the app starts an empty log, and the UI says so.

### 6.3 Message catalogue

- **Behavior/UX** [V]: Documented message types are General (Connecting to server, Connected to server, Fully synced, Merging conflicted file, Rejected server change), Error (Out of memory), Skipped (Unable to download file with illegal name), Account (Vault limit exceeded, Vault not found, subscription expired, not logged in), and Network (Disconnected from server).
- **Testable detail** [V]: "Rejected server change" means the remote change is older than the local version, so the local version is kept. "Vault not found" has three documented causes: deleted from another device, subscription inactive over 30 days, or cancellation or refund.
- **Data model hint (proposal)** [I]: each message should carry a stable code, a human sentence and a suggested action, so translations and support can key off the code rather than the prose.
- **Proposed tests (not run)**:
  - [ ] Every skipped file reports a reason naming the file and the rule.
  - [ ] Account errors link to the fix (resubscribe, log in, reconnect).
  - [ ] A repeated "Connected, detecting changes" state is visible as a stall rather than looking healthy.

---

## 7. Version history

### 7.1 Sync history sidebar

- **Behavior/UX** [D]: Sync history, introduced in Obsidian 1.7, lists recently created or modified notes and attachments that have synced, with context menus to open, move, or view version history. Hovering a file shows who last edited it (desktop only), which matters for shared vaults. Settings and deleted items do not appear there.
- **Testable detail** [V]: The view is enabled by default with the plugin but is not shown until added via command ("Sync: Show Sync history") or a hotkey.
- **Data model hint (proposal)** [I]: an editing history needs (path, device, user, timestamp, version id) per change; "who edited" requires identity, which a personal vault does not otherwise have.
- **Proposed tests (not run)**:
  - [ ] The sidebar lists changes newest first with timestamps.
  - [ ] A context menu opens the file's version history.
  - [ ] Deleted files are absent from this list and present in version history.

### 7.2 Retention and restore

- **Behavior/UX** [V]: Notes are retained 1 month on Standard and 12 months on Plus; attachments are retained two weeks. Versions are viewed and restored from the file explorer (Open version history), and deleted or renamed files are restored from Deleted files, including bulk restore with checkboxes or shift-click.
- **Testable detail** [V]: Bulk-restored files cannot be reviewed in that menu; restoring puts a note back at its original path.
- **Data model hint (proposal)** [I]: retention must be enforced per file type with the deletion date visible, because "two weeks for attachments, one month for notes" is easy to get wrong in the UI.
- **Proposed tests (not run)**:
  - [ ] Restoring a version replaces the note content and keeps the previous version available.
  - [ ] A file deleted on one device can be restored from another device's Deleted files.
  - [ ] Attachment versions disappear after two weeks while note versions persist per plan.

### 7.3 Settings history

- **Behavior/UX** [V]: Version history also covers vault configuration: under Vault configuration sync, Settings version history lets the user pick a settings file, view changes and restore a previous version, then reload or restart to apply.
- **Testable detail** [V]: This is separate from note version history and is reached from the Sync settings, not from a note.
- **Data model hint (proposal)** [I]: configuration files need the same versioning treatment as notes, with a diff view, because a bad settings sync can break the app on every device.
- **Proposed tests (not run)**:
  - [ ] Restoring a settings file shows a diff before applying.
  - [ ] The app asks for the restart it needs after restore.
  - [ ] A restored setting propagates to other devices as a normal change.

---

## 8. Security and privacy

### 8.1 Encryption choices

- **Behavior/UX** [V]: At creation the user chooses end-to-end encryption (the default) or standard encryption. E2EE means data is encrypted on the device and decryptable only with the user's key; Obsidian cannot read it, and a lost password means the data is unrecoverable. Standard encryption uses a key managed by Obsidian, comparable to mainstream cloud storage without advanced protection. The choice applies only to the remote vault; Obsidian does not encrypt the local vault.
- **Testable detail** [V]: Documented cryptography: scrypt key derivation with salt, AES-256 in GCM mode. Obsidian publishes a verification guide and states it has had third-party audits.
- **Data model hint (proposal)** [I]: encryption mode is an immutable property of the remote vault, chosen at creation, with the password never stored server-side; the recovery story must be explicit in the UI at creation time.
- **Proposed tests (not run)**:
  - [ ] A wrong password fails to unlock with a clear message and no partial sync.
  - [ ] The mode is visible in settings for an existing vault.
  - [ ] Creating a vault without a password is only possible in standard mode.

### 8.2 Deliberate limitations

- **Behavior/UX** [V]: File hashes are encrypted deterministically (same content, key and salt produce the same encrypted hash) so the server can detect duplicates and avoid re-uploading; the docs note this means an attacker who compromises the server and can force a user to upload chosen files could test whether a file was uploaded before. Some metadata is not end-to-end encrypted: which device uploaded or deleted a file, when, and the mapping between encrypted paths and encrypted content, which the server needs to route changes and build version history.
- **Testable detail** [V]: The documented consequence of the path/content mapping being readable is that a compromised server could deliver one file's content under a different path; plaintext stays encrypted.
- **Data model hint (proposal)** [I]: if the spec claims "zero knowledge", these two limitations must be stated alongside it or the claim is false; deduplication and path routing are the usual places where it leaks.
- **Proposed tests (not run)**:
  - [ ] The product's security page states which metadata is visible to the server.
  - [ ] Disabling deduplication is possible if the threat model requires it (or the limitation is accepted explicitly).
  - [ ] A path-mapping tamper is detectable by the client.

### 8.3 Hosting and network

- **Behavior/UX** [V]: Servers are hosted by DigitalOcean in the regions listed above; the sync host is `sync-xx.obsidian.md` with `xx` from 1 to 100, and network administrators should allow `sync-*.obsidian.md`.
- **Testable detail** [V]: The current server can be read from Copy debug info (`Host server: wss://sync-xx.obsidian.md`), and service status is published on a status page.
- **Data model hint (proposal)** [I]: a stable hostname pattern plus a status page is enough for enterprise allow-listing; publishing the pattern is a support feature, not an implementation detail.
- **Proposed tests (not run)**:
  - [ ] Copy debug info includes the host and region.
  - [ ] A blocked hostname produces an actionable message, not a silent stall.

---

## 9. Headless sync (CLI)

### 9.1 Purpose and status

- **Behavior/UX** [D]: A headless client (Obsidian Headless, described as open beta) syncs vaults without the desktop app, for CI pipelines, agents and automated workflows, with the same encryption and privacy protections including end-to-end encryption. It is installed as a global npm package and requires an active Sync subscription.
- **Testable detail** [V]: The docs warn against running desktop Sync and headless Sync on the same device because it can cause conflicts; only one sync method per device.
- **Data model hint (proposal)** [I]: a vault configured for headless sync needs a persisted config (remote vault id, local path, device name, config dir, mode, conflict strategy) that is inspectable and editable, since automation has no settings UI.
- **Proposed tests (not run)**:
  - [ ] `ob sync` performs a one-time sync and exits with a non-zero code on failure.
  - [ ] `ob sync --continuous` keeps watching and stops cleanly on signal.
  - [ ] Running both desktop and headless sync on one device is refused or warned.

### 9.2 Command surface (as documented)

- **Behavior/UX** [V]: Commands: `ob login`, `ob sync-list-remote`, `ob sync-list-local`, `ob sync-create-remote` (`--name`, `--encryption standard|e2ee`, `--password`, `--region`), `ob sync-setup` (`--vault`, `--path`, `--password`, `--device-name`, `--config-dir`), `ob sync` (`--path`, `--continuous`), `ob sync-config`, `ob sync-status`, `ob sync-unlink`.
- **Testable detail** [V]: `ob sync-config` accepts `--mode bidirectional|pull-only|mirror-remote`, `--conflict-strategy merge|conflict`, `--file-types image,audio,video,pdf,unsupported`, `--configs app,appearance,appearance-data,hotkey,core-plugin,core-plugin-data,community-plugin,community-plugin-data`, `--excluded-folders`, `--device-name`, `--config-dir`.
- **Testable detail** [V]: `pull-only` only downloads and ignores local changes; `mirror-remote` only downloads and reverts local changes. That distinction is the difference between a read-only replica and an authoritative mirror.
- **Data model hint (proposal)** [I]: sync mode belongs to the device, not the vault: the same remote vault should be bidirectional on a laptop and mirror-remote on a build agent.
- **Proposed tests (not run)**:
  - [ ] In pull-only mode, a local edit is ignored and reported, not uploaded.
  - [ ] In mirror-remote mode, a local edit is reverted to the remote content.
  - [ ] `sync-unlink` removes credentials so a later `ob sync` fails with an auth error.

### 9.3 Timestamp preservation

- **Behavior/UX** [V]: Headless sync includes a prebuilt native addon that sets file creation time (birthtime) on Windows and macOS, preserving original creation timestamps when downloading; on Linux birthtime is unsupported and sync runs without it.
- **Testable detail** [V]: The addon targets N-API version 3 with prebuilt binaries for win32 x64/arm64/ia32 and darwin x64/arm64.
- **Data model hint (proposal)** [I]: this exists because creation time is user-visible (graph time-lapse uses it), so a sync client that loses it silently degrades other features.
- **Proposed tests (not run)**:
  - [ ] A file downloaded on macOS keeps its original creation date.
  - [ ] On Linux the client reports that creation time cannot be preserved.
  - [ ] Re-uploading a downloaded file does not change its recorded creation time.

---

## 10. File naming and failure modes

### 10.1 Illegal names across platforms

- **Behavior/UX** [V]: Files whose names the receiving OS cannot store are skipped with "Unable to download file with illegal name". The docs list: reserved characters (`/ \ : * ? " < > |`), a trailing space or period, Windows reserved device names (CON, PRN, AUX, NUL, COM1-9, LPT1-9), link characters (`# ^ [ ]`) if note names should stay link-friendly, and multiple periods or emoji that some Android devices reject.
- **Testable detail** [V]: The recommended safe set is letters, numbers, regular spaces inside the name, hyphens, underscores and one period before the extension.
- **Data model hint (proposal)** [I]: validate names against the union of supported platforms at creation, not only against the current device's filesystem, because the failure appears on a different device later.
- **Proposed tests (not run)**:
  - [ ] Creating a note with `:` on macOS warns about Windows sync at creation time.
  - [ ] A skipped file appears in the log with the offending rule.
  - [ ] Renaming on the source device and re-syncing resolves the skip.

### 10.2 Environment-caused data loss

- **Behavior/UX** [V]: Documented causes of files disappearing: Windows Defender quarantining notes with code blocks; double-syncing with another service; restoring a file on one device and then having it removed from a secondary device because of an illegal name. On Android, Google Photos may delete received attachments, and a `.nomedia` file (not synced itself) prevents that.
- **Testable detail** [V]: On-demand or online-only files from OneDrive/Dropbox are interpreted by Sync as deletions and removed from the remote vault, so on-demand downloads must be disabled.
- **Data model hint (proposal)** [I]: a "file missing locally but present remotely" state should be distinguishable from "deleted by user", otherwise the client cannot avoid treating evicted files as deletions.
- **Proposed tests (not run)**:
  - [ ] An evicted placeholder file is not treated as a deletion.
  - [ ] Restoring a file on one device does not delete it elsewhere.
  - [ ] A warning appears when a vault sits in a monitored folder.

---

## 11. Data-model sketch (proposal, inferred)

```
account { id, plan(standard|plus), storage_used, storage_cap, expires_at }
remote_vault { id, name, region, encryption(e2ee|standard), owner_account, shared_with[] }
device_link { device_id, device_name, remote_vault_id, mode(bidirectional|pull-only|mirror-remote),
              conflict_strategy(merge|conflict), selective{types[], folders_excluded[]}, config_categories[] }
file_state { path, content_hash, version_id, state(clean|dirty|uploading|downloading|conflicted|skipped|evicted),
             updated_at, device_id }
version { file_id, version_id, device_id, created_at, size, kind(note|attachment|settings) }
conflict { file_id, detected_at, strategy, resolution(merged|conflict_file|remote_won), artifact_path? }
sync_event { code, level(general|error|skipped|account|network), path?, ts, action? }
```

- [U] The docs do not describe the sync protocol, chunking, or how merge is applied beyond naming diff-match-patch.

## 12. Unknowns and open questions

- [U] Whether shared-vault collaboration has roles, permissions or per-member history (the page could not be fetched; only the 20-person limit and that shared vaults do not count toward the vault limit are documented elsewhere).
- [U] Whether version history is stored per file or as a snapshot set, and whether restores are themselves versioned.
- [U] Whether the headless client's pull-only mode still writes conflict files.
- [U] Whether the desktop app can be configured to mirror-remote or pull-only (only the CLI documents modes).
- [U] Whether attachment retention (two weeks) is measured from replacement or from upload.
- [U] Whether there is any per-file pause or per-note sync control beyond folder and type exclusions.
- [U] Whether the "who last edited" attribution in Sync history shows an account, a device, or both.
- [U] Whether sync applies to `.canvas` conflict resolution differently from other non-Markdown files (the docs group it with "all other files").
- [U] Whether a shared vault has an owner transfer flow.

## 13. Design implications (proposal)

- [I] A learning product that stores study state in files inherits this whole problem set: conflicts, illegal names, evicted files, storage caps, and version retention. Deciding the unit of sync (file vs record) early is cheaper than retrofitting.
- [I] Per-file version history with a visible retention window is the feature users actually notice; a plan-gated retention period is also a clean monetization boundary.
- [I] "Automatically merge" as default plus an optional conflict file is a defensible default for text, but only if the merge result is recoverable. For binary formats, last-modified-wins needs a visible loser artifact.
- [I] Headless sync with explicit modes is what makes automated agents safe: pull-only for readers, bidirectional for writers, never both on one device.
- [I] The documented security limitations (deterministic hashes, readable path mapping) are the honest cost of deduplication and routing; a spec that claims zero knowledge without them is overclaiming.

## Overlap and correction notes for assembly

- Links chunk owns link syntax; this chunk mentions link characters only as a filename constraint.
- Plugins chunk owns plugin settings and core plugin toggles; this chunk covers only which of those sync.
- Canvas chunk owns the canvas format; this chunk notes that canvases resolve conflicts as "other files" (last modified wins).
- Graph chunk owns time-lapse; this chunk notes that creation time matters for it, which is why the headless client preserves birthtime.
- If the AppFlowy inventory covers "workspace sync" or "cloud sync", keep it there; every entry above is Obsidian Sync-specific (plans, remote vaults, regions, headless CLI, documented limitations).
