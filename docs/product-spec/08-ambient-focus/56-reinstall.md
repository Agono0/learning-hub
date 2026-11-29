# 08.56 Ambient focus: deleting and reinstalling the app

Repo checked at commit 60380c19. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts`, the settings storage code and `packages/core/src/focus-soundscape.ts`. Everything below is our design unless a Sources line says otherwise. Record sync is AMB-4003 and per device counts are AMB-4903; this covers a reinstall.

### AMB-5400 What survives a reinstall

- **Parent / sub-features:** child of AMB-4903, children AMB-5400.1 (survives), AMB-5400.2 (lost), AMB-5400.3 (limits)
- **What it does:** Lists what comes back after deleting and reinstalling the app, so a user is not surprised by what is gone.
- **Rules and edge cases:**
  - 1. Records come back when the user signs in, since they sync (AMB-4003).
  - 2. Installed scenes and packs do not come back, since installs are per device and local (AMB-4903 rule 2).
  - 3. Settings, pairings and per scene trims do not come back, since they are per device.
  - 4. The required minimal scene is present again, since it ships with the app (AMB-4902 rule 1).
  - 5. A user's own imported audio is not restored, since the app never stored it elsewhere.
  - 6. The help page lists these five outcomes in a plain table of what comes back and what does not.
  - 7. A test asserts records return and installed scenes do not after a reinstall fixture.
- **Data:** reinstall outcomes.
- **API and events:** none.
- **UI:** a table in help.
- **Repo placement:** settings, strings.
- **Dependencies:** AMB-4903.
- **Acceptance:**
  - [ ] Records return on sign in.
  - [ ] Installs and settings do not.
  - [ ] Minimal scene present again.
  - [ ] Imported audio not restored.
- **Test plan:** integration (reinstall fixture), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no reinstall statement.
- **Arabic and RTL:** The table mirrors; its text is translated.

### AMB-5401 Reinstalling and the first session

- **Parent / sub-features:** child of AMB-5400, children AMB-5401.1 (state), AMB-5401.2 (message), AMB-5401.3 (limits)
- **What it does:** Keeps a first session after a reinstall from failing, since the paired scene and the last scene are gone.
- **Rules and edge cases:**
  - 1. With no scenes installed beyond the minimal one, the scene list shows the minimal scene and the available scenes.
  - 2. Starting a session uses the minimal scene and states in one line that no other scene is installed, once.
  - 3. A pairing left over in a synced record is not applied, and the app does not offer to restore pairings.
  - 4. No copy says your setup was restored.
  - 5. The scene list offers the marketplace, and the user decides what to install.
  - 6. A session on the minimal scene records normally, with no sound (AMB-4902 rule 5).
  - 7. A test asserts a first session after reinstall starts without an installed scene.
- **Data:** post reinstall state.
- **API and events:** none.
- **UI:** one line on the scene list.
- **Repo placement:** scene catalog, focus session.
- **Dependencies:** AMB-5400.
- **Acceptance:**
  - [ ] Minimal scene usable.
  - [ ] Line states nothing else installed, once.
  - [ ] No pairing restore offer.
  - [ ] Records work on the minimal scene.
- **Test plan:** integration (reinstall fixture), unit (no pairing applied).
- **Sources:** our design.
- **Baseline:** `[ ]` no first session handling.
- **Arabic and RTL:** The line is translated.

### AMB-5402 Removing the app with a session running

- **Parent / sub-features:** child of AMB-5400, children AMB-5402.1 (end), AMB-5402.2 (record), AMB-5402.3 (limits)
- **What it does:** Decides what happens to a running session when the app is deleted, since the app cannot write afterwards.
- **Rules and edge cases:**
  - 1. A running session is ended by the deletion, and its last state write becomes the record (AMB-4700 rule 1).
  - 2. The record is written as ended early at the last state write time, since the app cannot know the deletion time.
  - 3. If the session had not reached its first state write, no record exists and nothing is invented.
  - 4. The record appears after the user reinstalls and signs in, with the elapsed time it had.
  - 5. No copy says a session is saved when the app is deleted.
  - 6. A session that was paused at deletion records the paused time as excluded (AMB-4000 rule 2).
  - 7. A test asserts a deletion mid session produces an ended early record at the last write.
- **Data:** last state write.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** focus session, session state.
- **Dependencies:** AMB-5400, AMB-4700.
- **Acceptance:**
  - [ ] Record from the last state write.
  - [ ] Ended early, not completed.
  - [ ] Nothing invented without a write.
  - [ ] Appears after reinstall and sign in.
- **Test plan:** integration (delete mid session fixture), unit (no write path).
- **Sources:** our design.
- **Baseline:** `[ ]` no deletion mid session rule.
- **Arabic and RTL:** Not applicable beyond the record's dates.

### AMB-5403 Installing on a new device

- **Parent / sub-features:** child of AMB-5400, children AMB-5403.1 (new device), AMB-5403.2 (records), AMB-5403.3 (limits)
- **What it does:** Keeps a new device's first run honest about what it has, since it starts with no scenes and its own records view.
- **Rules and edge cases:**
  - 1. A new device starts with the minimal scene and no other scenes or packs.
  - 2. Records sync from the account, so history appears, and the device states that history came from the account.
  - 3. No scene or pack is installed by the sync, and no copy says scenes follow your account.
  - 4. Settings, pairings and trims start at their defaults on the new device.
  - 5. The device's scene counts are its own and are shown on the storage screen (AMB-4903 rule 3).
  - 6. A test asserts a new device installs no scene through sync.
  - 7. A test asserts history appears after sign in without any install.
- **Data:** new device state.
- **API and events:** none.
- **UI:** a line about history coming from the account.
- **Repo placement:** settings, focus records.
- **Dependencies:** AMB-5400, AMB-4003.
- **Acceptance:**
  - [ ] Minimal scene only at first.
  - [ ] History from the account, stated.
  - [ ] No scene sync.
  - [ ] Defaults for settings.
- **Test plan:** integration (new device fixture), unit (no install on sync).
- **Sources:** our design.
- **Baseline:** `[ ]` no new device rules.
- **Arabic and RTL:** The line is translated.

### AMB-5404 What a reinstall does not promise

- **Parent / sub-features:** child of AMB-5400, children AMB-5404.1 (no backup), AMB-5404.2 (wording), AMB-5404.3 (limits)
- **What it does:** Keeps a reinstall from reading as a backup and restore, since it restores records and nothing else.
- **Rules and edge cases:**
  - 1. No copy calls the account a backup, or says a reinstall restores your setup.
  - 2. The help states that records return and everything else starts fresh, in one sentence (AMB-5400 rule 6).
  - 3. No copy promises that no data is lost, since installs and settings are lost.
  - 4. No copy says scenes can be reinstalled automatically.
  - 5. No copy offers a restore point or an app level backup file.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no string uses the words backup or restore about a reinstall.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-5400.
- **Acceptance:**
  - [ ] No backup wording.
  - [ ] Records only, stated.
  - [ ] No data loss free claim.
  - [ ] No restore point.
- **Test plan:** copy review, unit (string test).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** Translated with the same limits.
