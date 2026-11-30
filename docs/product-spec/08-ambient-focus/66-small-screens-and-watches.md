# 08.66 Ambient focus: a session on a watch or a very small screen

Repo checked at commit 4ac509ef. Template: `../00-entry-template.md`. Baseline read from `packages/core/src/focus-soundscape.ts` and the session screen code. Everything below is our design unless a Sources line says otherwise. Phone layouts are AMB-1400s; this covers screens smaller than a phone.

### AMB-6400 There is no watch app

- **Parent / sub-features:** child of AMB-1400, children AMB-6400.1 (decision), AMB-6400.2 (what exists), AMB-6400.3 (limits)
- **What it does:** States that a session runs on the phone and that a watch is not a supported place to run one.
- **Rules and edge cases:**
  - 1. There is no watch app, no watch face and no watch complication.
  - 2. A watch may show the phone's now playing surface through the platform (AMB-5501), and that is the only place a session appears on a watch.
  - 3. A session cannot be started, paused or ended from a watch, except through that platform surface.
  - 4. No copy says the app works on a watch or is available for a watch.
  - 5. The help states that a session runs on the phone, in one sentence.
  - 6. A test asserts no watch route or complication exists.
  - 7. A test asserts no string claims watch support.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** focus session.
- **Dependencies:** AMB-1400.
- **Acceptance:**
  - [ ] No watch app or complication.
  - [ ] Only the platform now playing surface.
  - [ ] No start from a watch.
  - [ ] Phone only, stated.
- **Test plan:** copy review, unit (no route).
- **Sources:** our design.
- **Baseline:** `[ ]` no watch rule.
- **Arabic and RTL:** The sentence is translated.

### AMB-6401 A screen narrower than the session layout expects

- **Parent / sub-features:** child of AMB-6400, children AMB-6401.1 (layout), AMB-6401.2 (controls), AMB-6401.3 (limits)
- **What it does:** Keeps a session usable on a small or split screen, since the timer and one control must both stay reachable.
- **Rules and edge cases:**
  - 1. Below the narrowest phone width the screen keeps the timer, the pause control and the scene name, and moves everything else off the first view.
  - 2. The timer never shrinks below a readable size and never truncates a digit.
  - 3. The pause control stays at least the minimum target size (AMB-5000s) even where that means the scene name is shortened.
  - 4. A label that does not fit is shortened rather than truncated with an ellipsis, as AMB-5200 rule 2 does for other labels.
  - 5. The screen never scrolls horizontally, and a split screen keeps the timer visible in the smaller half.
  - 6. A test asserts the three essentials remain at the narrowest width.
  - 7. A test asserts no horizontal scrolling.
- **Data:** screen width.
- **API and events:** none.
- **UI:** the session screen at narrow widths.
- **Repo placement:** focus session.
- **Dependencies:** AMB-6400.
- **Acceptance:**
  - [ ] Timer, pause and scene name kept.
  - [ ] Timer readable.
  - [ ] Target size respected.
  - [ ] No horizontal scroll.
- **Test plan:** unit (layout at three widths), visual check in a split screen.
- **Sources:** our design.
- **Baseline:** `[ ]` no narrow width rule.
- **Arabic and RTL:** The layout mirrors; the timer stays readable.

### AMB-6402 A session screen with large text turned on

- **Parent / sub-features:** child of AMB-6400, children AMB-6402.1 (scale), AMB-6402.2 (trim), AMB-6402.3 (limits)
- **What it does:** Keeps the session screen working when the reader has asked the system for large text, which often behaves like a small screen.
- **Rules and edge cases:**
  - 1. The session screen follows the system text size up to the largest setting and never caps it.
  - 2. At the largest sizes the scene name and secondary lines move below the timer rather than shrinking the timer.
  - 3. No text is clipped and no control becomes unreachable at the largest size.
  - 4. The layout never switches to a smaller text size to make room, since that would override the reader's choice.
  - 5. A control whose label grows keeps its target size and may become taller.
  - 6. A test asserts no clipping at the largest size.
  - 7. A test asserts the text size is never overridden.
- **Data:** text scale.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** focus session.
- **Dependencies:** AMB-6400.
- **Acceptance:**
  - [ ] System size followed.
  - [ ] No clipping.
  - [ ] Never overridden.
  - [ ] Targets keep their size.
- **Test plan:** unit (layout at the largest size), visual check.
- **Sources:** our design.
- **Baseline:** `[ ]` no large text rule.
- **Arabic and RTL:** Arabic labels follow the same scale.

### AMB-6403 A very small window on a desktop

- **Parent / sub-features:** child of AMB-6400, children AMB-6403.1 (window), AMB-6403.2 (audio), AMB-6403.3 (limits)
- **What it does:** Keeps a session running when the app's window is small, since a small window is not a reason to stop.
- **Rules and edge cases:**
  - 1. A session keeps running at any window size, including one narrower than the timer's own width.
  - 2. Where the window is too small for the timer, the window shows the elapsed minutes only and states that the seconds are hidden.
  - 3. Audio is never affected by the window size, and a minimised window does not stop the sound.
  - 4. The app never refuses to start a session in a small window and never asks for a larger one.
  - 5. The window never forces a minimum size beyond what the platform allows.
  - 6. A test asserts the session runs and the sound plays at the smallest window.
  - 7. A test asserts minutes only with the seconds stated as hidden.
- **Data:** window size.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** focus session.
- **Dependencies:** AMB-6400.
- **Acceptance:**
  - [ ] Runs at any size.
  - [ ] Minutes only with a statement.
  - [ ] Audio unaffected.
  - [ ] Never refuses or nags.
- **Test plan:** unit (layout), manual check at the smallest window.
- **Sources:** our design.
- **Baseline:** `[ ]` no small window rule.
- **Arabic and RTL:** The layout mirrors.

### AMB-6404 What small screen support does not include

- **Parent / sub-features:** child of AMB-6400, children AMB-6404.1 (no mini mode), AMB-6404.2 (wording), AMB-6404.3 (limits)
- **What it does:** States that there is no compact or glanceable mode beyond the screens described here.
- **Rules and edge cases:**
  - 1. There is no mini player, no floating bubble, no picture in picture and no lock screen widget of the app's own.
  - 2. There is no setting to choose a compact session layout.
  - 3. No copy calls the app usable at a glance or one handed, since the app does not measure that.
  - 4. There is no landscape only or portrait only mode, and the screen rotates as the device does.
  - 5. The help states that the session screen keeps the timer and pause reachable on small screens, in one sentence.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no mini player or compact mode route exists.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-6400.
- **Acceptance:**
  - [ ] No mini player or widget.
  - [ ] No compact mode setting.
  - [ ] No glanceability claim.
  - [ ] Rotation free.
- **Test plan:** copy review, unit (no route).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
