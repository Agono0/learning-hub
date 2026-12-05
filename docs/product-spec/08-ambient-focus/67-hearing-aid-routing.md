# 08.67 Ambient focus: audio routed to a hearing aid

Repo checked at commit 4ac509ef. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/audio-engine.ts`, `audio-graph.ts` and the volume safety code. Everything below is our design unless a Sources line says otherwise. Output changes are AMB-5503 and volume limits are AMB-2400s; this covers a hearing aid as the output.

### AMB-6500 A hearing aid as the output

- **Parent / sub-features:** child of AMB-2000, children AMB-6500.1 (treated), AMB-6500.2 (level), AMB-6500.3 (limits)
- **What it does:** Treats a hearing aid as a headphone output, since that is what it is, without special casing it as a health feature.
- **Rules and edge cases:**
  - 1. A hearing aid connected as an audio output is treated as a headphone output, with the headphone volume profile and the headphone safety limit (AMB-2400 rule 2).
  - 2. The app never detects, records or infers that a hearing aid is in use, and no setting mentions hearing aids.
  - 3. The session screen states the output changed, as it does for any output (AMB-5503 rule 1).
  - 4. The scene's layers are unchanged, since routing does not change what is played.
  - 5. The app never adjusts its level for a hearing aid's own settings, since it cannot read them.
  - 6. A test asserts the headphone profile and limit are applied.
  - 7. A test asserts no hearing aid specific setting exists.
- **Data:** output device.
- **API and events:** none.
- **UI:** the output line.
- **Repo placement:** audio engine.
- **Dependencies:** AMB-2000, AMB-2400.
- **Acceptance:**
  - [ ] Treated as headphones.
  - [ ] Headphone limit applied.
  - [ ] No detection or setting.
  - [ ] Layers unchanged.
- **Test plan:** unit (profile selection), manual check with a hearing aid.
- **Sources:** our design.
- **Baseline:** `[ ]` no hearing aid rule.
- **Arabic and RTL:** The line is translated.

### AMB-6501 When the aid's own microphone is in use

- **Parent / sub-features:** child of AMB-6500, children AMB-6501.1 (state), AMB-6501.2 (notice), AMB-6501.3 (limits)
- **What it does:** Keeps the app from competing with a hearing aid mode that is doing something else, such as a room programme.
- **Rules and edge cases:**
  - 1. Where the platform reports the output as unavailable because the aid is in another mode, the app stops the scene and states that the sound stopped.
  - 2. The session keeps its elapsed time and never ends (AMB-5701 rule 2).
  - 3. The app resumes only when the user resumes it, and never retries the output on its own.
  - 4. The app never asks the user to change the aid's programme and never names one.
  - 5. No copy says the app works with a specific aid make or model.
  - 6. A test asserts the scene stops with a line and that the session keeps its time.
  - 7. A test asserts no retry on its own.
- **Data:** output availability.
- **API and events:** none.
- **UI:** a line with resume.
- **Repo placement:** audio engine, focus session.
- **Dependencies:** AMB-6500.
- **Acceptance:**
  - [ ] Scene stops with a line.
  - [ ] Elapsed time kept.
  - [ ] Manual resume.
  - [ ] No make or model named.
- **Test plan:** unit (unavailable path), manual check.
- **Sources:** our design.
- **Baseline:** `[ ]` no unavailable rule.
- **Arabic and RTL:** The line is translated.

### AMB-6502 What the app never claims about hearing

- **Parent / sub-features:** child of AMB-6500, children AMB-6502.1 (no health claim), AMB-6502.2 (wording), AMB-6502.3 (limits)
- **What it does:** Keeps the app from presenting its sound as a hearing aid feature or a hearing benefit.
- **Rules and edge cases:**
  - 1. No copy says a scene helps hearing, improves hearing or compensates for hearing loss.
  - 2. No copy calls the app compatible with hearing aids as a feature, beyond playing through whatever output the device has.
  - 3. The app never offers a hearing test, a tone check or a listening assessment.
  - 4. No copy claims a scene masks tinnitus or relieves it.
  - 5. No copy claims the app is a medical device or a treatment.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no hearing, tinnitus or medical claim string exists.
- **Data:** help text.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** strings.
- **Dependencies:** AMB-6500.
- **Acceptance:**
  - [ ] No hearing benefit claim.
  - [ ] No compatibility feature claim.
  - [ ] No hearing test.
  - [ ] No tinnitus or medical claim.
- **Test plan:** copy review, unit (string test).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** Not applicable.

### AMB-6503 A scene that is too loud for an aid

- **Parent / sub-features:** child of AMB-6500, children AMB-6503.1 (limit), AMB-6503.2 (adjust), AMB-6503.3 (limits)
- **What it does:** Keeps the first play through an aid from being a shock, since the aid adds its own gain.
- **Rules and edge cases:**
  - 1. A scene first played through an aid starts at the headphone safety limit, as any new output does (AMB-5903 rule 1).
  - 2. The app never lowers the level because it assumes an aid amplifies, and it never raises it either.
  - 3. The session screen states the level as a number, so the user can set it against what they hear.
  - 4. Raising the level past the limit asks for confirmation once for that scene on that output (AMB-5903 rule 4).
  - 5. The app never tells the user what level to use, since it cannot hear what they hear.
  - 6. A test asserts the first play through an aid starts at the limit.
  - 7. A test asserts the app never adjusts the level by assumption.
- **Data:** level, output.
- **API and events:** none.
- **UI:** the level control.
- **Repo placement:** audio engine.
- **Dependencies:** AMB-6500, AMB-5903.
- **Acceptance:**
  - [ ] Starts at the limit.
  - [ ] Never adjusted by assumption.
  - [ ] Level shown as a number.
  - [ ] Confirmation once.
- **Test plan:** unit (level selection), manual check.
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for an aid's gain.
- **Arabic and RTL:** Numbers use locale digits.

### AMB-6504 What routing does not include

- **Parent / sub-features:** child of AMB-6500, children AMB-6504.1 (no pairing), AMB-6504.2 (wording), AMB-6504.3 (limits)
- **What it does:** States that the app does not manage the aid, pair it or configure it.
- **Rules and edge cases:**
  - 1. The app never pairs, connects or manages a hearing aid, and pairing stays with the system.
  - 2. There is no aid profile, no per aid level memory and no device list inside the app.
  - 3. No copy says the app tunes an aid or works with an aid's app.
  - 4. The help states that a session plays through whatever audio output the device uses, in one sentence.
  - 5. No copy promises that a scene sounds the same through an aid as through headphones.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no pairing or profile route exists.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-6500.
- **Acceptance:**
  - [ ] No pairing or management.
  - [ ] No aid profile.
  - [ ] No tuning claim.
  - [ ] Output is whatever the device uses, stated.
- **Test plan:** copy review, unit (no route).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
