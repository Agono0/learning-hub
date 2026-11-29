# 08.69 Ambient focus: the first launch of the app

Repo checked at commit 4ac509ef. Template: `../00-entry-template.md`. Baseline read from `packages/core/src/focus-soundscape.ts` and the focus session entry screen. Everything below is our design unless a Sources line says otherwise. Starting a session is AMB-2700 and the app's own sounds are AMB-4700s; this covers the very first launch.

### AMB-6700 What the first launch shows

- **Parent / sub-features:** child of AMB-2700, children AMB-6700.1 (screen), AMB-6700.2 (no setup), AMB-6700.3 (limits)
- **What it does:** Opens straight into the focus screen, since the app needs nothing from a user before a session can start.
- **Rules and edge cases:**
  - 1. The first launch opens the focus screen with the minimal scene selected, and no onboarding, tour or setup wizard.
  - 2. No account, name, goal, schedule or preference is asked for before a session can start.
  - 3. One line states that the minimal scene has no sound and that other scenes come from the marketplace.
  - 4. A session can be started from the first launch without leaving the screen.
  - 5. The app never asks for notification permission on the first launch, since nothing needs it yet (AMB-3400 covers notifications).
  - 6. A test asserts the first launch shows the focus screen and asks for nothing.
  - 7. A test asserts no permission prompt appears before a session.
- **Data:** first launch flag.
- **API and events:** none.
- **UI:** the focus screen.
- **Repo placement:** focus session.
- **Dependencies:** AMB-2700.
- **Acceptance:**
  - [ ] Focus screen first.
  - [ ] No onboarding or setup.
  - [ ] Minimal scene with a line.
  - [ ] Session startable at once.
- **Test plan:** unit (first launch state), manual check on a fresh install.
- **Sources:** our design.
- **Baseline:** `[ ]` no first launch rule.
- **Arabic and RTL:** The line is translated.

### AMB-6701 The scene a first launch starts with

- **Parent / sub-features:** child of AMB-6700, children AMB-6701.1 (scene), AMB-6701.2 (sound), AMB-6701.3 (limits)
- **What it does:** Keeps a first session honest about having no sound, since a silent session that looks normal is confusing.
- **Rules and edge cases:**
  - 1. The first launch uses the minimal scene, which ships with the app and has no layers (AMB-4902 rule 5).
  - 2. The focus screen states in one line that this scene has no sound and that the session still counts.
  - 3. The line appears on the first launch and stays until the user installs a scene with sound, and it is never shown again after that.
  - 4. The app never starts a session with a sound it downloaded without asking.
  - 5. The session record for a silent session is a normal record with no sound named.
  - 6. A test asserts the line appears once and that a silent session records normally.
  - 7. A test asserts nothing is downloaded without the user asking.
- **Data:** installed scenes.
- **API and events:** none.
- **UI:** the focus screen.
- **Repo placement:** focus session.
- **Dependencies:** AMB-6700.
- **Acceptance:**
  - [ ] Minimal scene first.
  - [ ] Silent session stated.
  - [ ] Line shown until a sound scene is installed.
  - [ ] Nothing downloaded unasked.
- **Test plan:** unit (line state), integration (install a scene).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for the first scene.
- **Arabic and RTL:** The line is translated.

### AMB-6702 A first launch with no network

- **Parent / sub-features:** child of AMB-6700, children AMB-6702.1 (works), AMB-6702.2 (marketplace), AMB-6702.3 (limits)
- **What it does:** Keeps a first launch usable offline, since the app needs no account and no download to start a session.
- **Rules and edge cases:**
  - 1. The first launch works with no network and a session can be started and recorded on the device.
  - 2. The marketplace states that it needs a connection, in one line, and does not retry on its own.
  - 3. A record made offline is kept and appears in the record list immediately.
  - 4. Nothing about a first launch offline is different once the network returns, and no line says the app was offline.
  - 5. A test asserts a session starts and records with no network.
  - 6. A test asserts the marketplace states the connection need.
  - 7. A test asserts no offline notice appears later.
- **Data:** network state.
- **API and events:** none.
- **UI:** the focus screen and the marketplace line.
- **Repo placement:** focus session.
- **Dependencies:** AMB-6700.
- **Acceptance:**
  - [ ] Works offline.
  - [ ] Record kept.
  - [ ] Marketplace states the need.
  - [ ] No later offline notice.
- **Test plan:** unit (offline path), integration (fresh install offline).
- **Sources:** our design.
- **Baseline:** `[ ]` no offline first launch rule.
- **Arabic and RTL:** The line is translated.

### AMB-6703 What the first launch does not ask for

- **Parent / sub-features:** child of AMB-6700, children AMB-6703.1 (no account), AMB-6703.2 (no data), AMB-6703.3 (limits)
- **What it does:** Keeps the first launch free of data collection prompts, since none is needed to use the app.
- **Rules and edge cases:**
  - 1. No account is required to use the app, and no sign in is offered on the first launch.
  - 2. The first launch asks for no name, age, goal, wake time, prayer practice or language preference (LANES rule 9).
  - 3. No analytics consent prompt appears, since the app collects nothing for analytics.
  - 4. No survey, rating prompt or feedback request appears on the first launch.
  - 5. The app never asks a question whose answer would not change what it does.
  - 6. A test asserts no prompt other than the focus screen appears.
  - 7. A test asserts no practice or religious question exists.
- **Data:** none.
- **API and events:** none.
- **UI:** the focus screen.
- **Repo placement:** focus session.
- **Dependencies:** AMB-6700.
- **Acceptance:**
  - [ ] No account.
  - [ ] No personal questions.
  - [ ] No consent or survey prompt.
  - [ ] No unneeded question.
- **Test plan:** manual check on a fresh install, unit (no prompt path).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule against prompts.
- **Arabic and RTL:** Not applicable.

### AMB-6704 What the first launch does not promise

- **Parent / sub-features:** child of AMB-6700, children AMB-6704.1 (no tour), AMB-6704.2 (wording), AMB-6704.3 (limits)
- **What it does:** States that the app does not teach itself and that its first session is not a demo.
- **Rules and edge cases:**
  - 1. There is no guided first session, no sample data and no demo scene.
  - 2. No copy calls the first session a trial, a demo or a practice run.
  - 3. No copy promises the app gets better as it is used, since it does not learn.
  - 4. There is no welcome back flow after the first launch, and the app never mentions that it is the second or tenth session.
  - 5. The help states that a session can be started straight away, in one sentence.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no tour, demo or sample data exists.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-6700.
- **Acceptance:**
  - [ ] No guided session or demo.
  - [ ] No learning claim.
  - [ ] No session count mention.
  - [ ] Immediate start stated.
- **Test plan:** copy review, unit (no route).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
