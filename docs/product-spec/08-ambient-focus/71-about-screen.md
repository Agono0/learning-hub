# 08.71 Ambient focus: the about screen

Repo checked at commit 01ccc63c. Template: `../00-entry-template.md`. Baseline read from the app shell, the pack licence fields and the settings page. Everything below is our design unless a Sources line says otherwise. The sensory settings page is AMB-702; this covers the screen that states what the app is.

### AMB-6900 What the about screen states

- **Parent / sub-features:** child of AMB-702, children AMB-6900.1 (contents), AMB-6900.2 (version), AMB-6900.3 (limits)
- **What it does:** States the app's version and what it is, in one place, without a marketing page.
- **Rules and edge cases:**
  - 1. The screen states the app's name, its version and the build number, read from the installed app rather than typed.
  - 2. It states in one line what the app does: a focus timer with ambient sound.
  - 3. It lists the licences of the bundled sound and font assets, each with the licence name and a link to the licence text.
  - 4. It states that no measurement of a person, their health or their attention is performed (AMB-3000s rule on claims).
  - 5. The screen never shows a rating prompt, a share the app action or a follow us link.
  - 6. A test asserts the version and build come from the installed app.
  - 7. A test asserts every bundled asset has a licence entry.
- **Data:** version, licences.
- **API and events:** none.
- **UI:** the about screen.
- **Repo placement:** app shell, settings.
- **Dependencies:** AMB-702.
- **Acceptance:**
  - [ ] Name, version, build.
  - [ ] One line on what it does.
  - [ ] Licence per bundled asset.
  - [ ] No rating or share prompt.
- **Test plan:** unit (licence coverage), visual check.
- **Sources:** our design.
- **Baseline:** `[ ]` no about screen rule.
- **Arabic and RTL:** Licence names stay as written; the rest is translated.

### AMB-6901 The version shown when a report is made

- **Parent / sub-features:** child of AMB-6900, children AMB-6901.1 (copy), AMB-6901.2 (contents), AMB-6901.3 (limits)
- **What it does:** Gives a user a way to tell someone which version they are on, since that is the first thing a bug report needs.
- **Rules and edge cases:**
  - 1. The version and build can be copied with one action, and the copy states what was copied.
  - 2. The copied text holds the version, the build, the platform and the app's language, and nothing about the user, their sessions or their scenes.
  - 3. The copy never includes a session record, a note or an item list.
  - 4. The screen states that the copied text holds no personal detail, in one line.
  - 5. A test asserts the copied text has the four fields and no personal detail.
  - 6. A test asserts the confirmation names what was copied.
  - 7. A test asserts no session or note text can be copied from here.
- **Data:** version, build, platform, language.
- **API and events:** none.
- **UI:** a copy action.
- **Repo placement:** app shell.
- **Dependencies:** AMB-6900.
- **Acceptance:**
  - [ ] Copy with confirmation.
  - [ ] Four fields only.
  - [ ] No personal detail.
  - [ ] Nothing from sessions or notes.
- **Test plan:** unit (copy contents), integration (copy and paste).
- **Sources:** our design.
- **Baseline:** `[ ]` no copy rule.
- **Arabic and RTL:** The copied text stays left to right.

### AMB-6902 Licences for installed packs

- **Parent / sub-features:** child of AMB-6900, children AMB-6902.1 (listed), AMB-6902.2 (missing), AMB-6902.3 (limits)
- **What it does:** Keeps the licence of a pack the user installed visible, since a bundled licence list does not cover a download.
- **Rules and edge cases:**
  - 1. An installed pack's licence is stated on the pack's own details in the scene library, with its name and a link to the text.
  - 2. A pack whose licence field is missing states that the licence is not stated, and the library marks it for the publisher to fix.
  - 3. A pack that is removed takes its licence entry with it, and the about screen lists only what is installed.
  - 4. The app never infers a licence from the pack's kind or from its author.
  - 5. A paid licence is never shown, since no paid pack is allowed (AMB-1900s rule on free packs).
  - 6. A test asserts an installed pack's licence appears on its details.
  - 7. A test asserts a missing licence is stated rather than guessed.
- **Data:** pack licence fields.
- **API and events:** none.
- **UI:** pack details and the about screen.
- **Repo placement:** scene library, settings.
- **Dependencies:** AMB-6900.
- **Acceptance:**
  - [ ] Licence per installed pack.
  - [ ] Missing stated.
  - [ ] Removed packs drop out.
  - [ ] Never inferred.
- **Test plan:** unit (licence listing), integration (install and remove a pack).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for pack licences on this screen.
- **Arabic and RTL:** Licence names stay as written.

### AMB-6903 What the about screen never says

- **Parent / sub-features:** child of AMB-6900, children AMB-6903.1 (no claims), AMB-6903.2 (wording), AMB-6903.3 (limits)
- **What it does:** Keeps the about screen from carrying claims the rest of the app avoids.
- **Rules and edge cases:**
  - 1. No copy claims a health, sleep, concentration or productivity benefit.
  - 2. No copy claims a number of users, a rating, an award or a recommendation.
  - 3. No copy compares the app with another app.
  - 4. No copy claims the app is endorsed by a professional, a clinic or an institution.
  - 5. No copy states a founding story or a mission, since that is not what a user needs here.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts none of these claims exists on the screen.
- **Data:** screen text.
- **API and events:** none.
- **UI:** the about screen.
- **Repo placement:** strings.
- **Dependencies:** AMB-6900.
- **Acceptance:**
  - [ ] No benefit claim.
  - [ ] No user count or award.
  - [ ] No comparison.
  - [ ] No endorsement claim.
- **Test plan:** copy review, unit (string test).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule against claims.
- **Arabic and RTL:** Screen text is translated.

### AMB-6904 What the screen does not include

- **Parent / sub-features:** child of AMB-6900, children AMB-6904.1 (no links), AMB-6904.2 (wording), AMB-6904.3 (limits)
- **What it does:** Keeps the about screen free of outbound links and account prompts.
- **Rules and edge cases:**
  - 1. There is no website link, no social link, no newsletter and no contact form on this screen.
  - 2. There is no account, upgrade, subscription or restore purchase action.
  - 3. There is no changelog and no what's new list.
  - 4. The licence links open the licence text inside the app rather than a web page, since a link out is not needed to read a licence.
  - 5. No copy calls the screen a home or a hub.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no outbound web link and no upgrade action exists.
- **Data:** screen text.
- **API and events:** none.
- **UI:** the about screen.
- **Repo placement:** strings.
- **Dependencies:** AMB-6900.
- **Acceptance:**
  - [ ] No outbound links.
  - [ ] No account or upgrade.
  - [ ] No changelog.
  - [ ] Licence text in app.
- **Test plan:** copy review, unit (no link).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule against links.
- **Arabic and RTL:** Not applicable.
