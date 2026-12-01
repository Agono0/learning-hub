# 08.01 Ambient focus space

An immersive study screen: a background scene, a sound mixer, a timer and a few widgets, all tuned for long sessions. Inspired by public information about WonderSpace (https://www.wonderspace.app/).

## Sources and how far to trust them

WonderSpace's pages are mostly an app shell, so these observations come from the public site, its track page, its newsletter changelog (https://wonderspace.beehiiv.com/) and third-party reviews. What was seen:

- Site home: date header, a Sounds menu, categories "Cafe" and "Nature", limited-time and summer specials, "Youtube Live Themes" with categories (Chill, swords, Anime, pets, Kpop, City, Game). Seen on https://www.wonderspace.app/.
- Track page (https://www.wonderspace.app/track): a sounds list (rain, birds, campfire, fireplace, waves, thunderstorm, keyboard, cafe, wind chimes, singing bowl, white noise, crickets) where some are locked behind a paid plan, an Animations section (rain, snow), Reset All, and static themes.
- Changelog posts: mobile todo UI and Christmas static backgrounds (v3.0.3, Dec 2024), minimalist themes and customizable track timer display (v3.2.0, Mar 2025), stats chart and a "focus safeguard" and archiving options (v3.1.1), live themes with shareable links of the form `/share/<id>` (June 2024), a "Live Theme" game category (v2.5.2.10).
- Third-party reviews describe: custom background, rain or snow overlay, a Pomodoro timer whose duration was not adjustable at the time of one review, a to-do list that needs an account, your own Spotify playlist, work journaling, and a paid tier at about 5.99 USD per month (observations, not our plan).

Unverified: how the focus safeguard works, exact sharing mechanics, journaling UI. Entries that depend on those say so and describe our own design.

## What exists in Learning HUB

- Focus timer and global chip (`packages/core/src/focus-timer`, `use-global-timer.tsx`, `TimerChip.tsx`, `app/focus`).
- Synthesized soundscapes: white, pink, brown noise, rain, rain on window, thunderstorm, 40 Hz, 10 Hz, 6 Hz, cafe (`packages/core/src/audio/generators/`, `apps/web/src/components/ambient/SceneAudioControl.tsx`, `lib/audio-engine.ts`). Because sounds are generated, there are no audio files and no licensing.
- Max Focus lock with allowlist and exit gate (`components/MaxFocus*.tsx`).
- 3D world and arena (separate surfaces).
- Not present: scene backgrounds, particle overlays, a multi-channel mixer with per-channel volume, shared scenes, live video, session journaling.

### AMB-001 [ ] Focus scene model

Source: WonderSpace (scenes of background plus sounds plus timer; observed), Learning HUB
Priority: P0 Effort: M Depends on: DSG-001
Existing code: none
Summary: A `Scene` bundles everything about the ambient screen: background, overlays, mixer state, timer preset, widgets (a `LayoutDoc` of surface type `scene`), and a theme reference. It can be saved, switched and shared.
Data model:

```
Scene { v:1, id, name, background: Background, overlays: Overlay[],
  mixer: Channel[], timer: TimerPreset, layout: LayoutDocRef,
  themeRef?: ThemeRef, tags[], license }
Background = { kind:'color', value } | { kind:'gradient', stops } | { kind:'image', asset }
  | { kind:'video', asset, loop:true } | { kind:'generated', preset }
  | { kind:'embed', provider:'youtube', videoId }   // live themes, see AMB-011
Overlay { kind:'rain'|'snow'|'stars'|'fireflies'|'dust'|'leaves', intensity: 0..1, wind?: number }
Channel { sound: SoundId, volume: 0..1, on: boolean }
```

Acceptance:

- Switching scenes crossfades background and mixer in 600 ms (instant under reduced motion).
- A scene document validates with a size cap of 64 KB and assets referenced by hash.
- Opening the app on a scene restores timer state if a session was running.
  Sub-features:
- [ ] AMB-001.1 Schema and validators.
- [ ] AMB-001.2 `scenes` table (migration 046), synced.
- [ ] AMB-001.3 Scene switcher with thumbnails.
- [ ] AMB-001.4 Crossfade engine.

### AMB-002 [ ] Immersive screen (focus mode view)

Source: WonderSpace (full-screen scene with timer and sounds; observed), Learning HUB
Priority: P0 Effort: L Depends on: AMB-001
Existing code: `app/focus`
Summary: A full-viewport route that shows the scene with widgets above it. Controls fade out after 5 seconds of no pointer movement and return on movement or any key.
UX: `F` toggles browser fullscreen, `Space` pauses the timer, `M` mutes, `Esc` exits. On touch, a tap shows controls. The scene never hides the timer when it is running (the timer has a minimum contrast backing).
Acceptance:

- Text over any background keeps 4.5:1 contrast through an automatic scrim whose strength is computed from the background luminance.
- Battery saver: animated backgrounds pause when the tab is hidden and on low-power mode (where detectable).
- Screen reader users get timer and state announcements without scene noise.
  Sub-features:
- [ ] AMB-002.1 Route and fullscreen handling.
- [ ] AMB-002.2 Auto-hide controls and keyboard shortcuts.
- [ ] AMB-002.3 Adaptive scrim for text contrast.
- [ ] AMB-002.4 Visibility and power handling.
- [ ] AMB-002.5 Wake lock so the screen stays on during a session (opt-in).

## Backgrounds

### AMB-010 [ ] Static and gradient backgrounds

Source: WonderSpace (static and minimalist themes, seasonal packs; observed)
Priority: P0 Effort: M Depends on: AMB-001
Existing code: none
Summary: Solid, gradient (linear, radial, mesh made of blurred blobs), and generated patterns, plus a bundled set of original images. No third-party artwork.
Acceptance:

- Bundled images are original or CC0 with a credits file checked in CI.
- Large images are downscaled to the screen size at import and cached.
- Gradients are rendered with CSS only (no image) and match in light and dark.
  Sub-features:
- [ ] AMB-010.1 Color, gradient and mesh backgrounds with an editor.
- [ ] AMB-010.2 Bundled original image set and credits file.
- [ ] AMB-010.3 User image import (local file, downscale, blur and dim sliders).
- [ ] AMB-010.4 Seasonal packs (data-only, shipped through the marketplace, MKT-020).

### AMB-011 [ ] Live themes via embedded video

Source: WonderSpace (YouTube live themes with categories; observed)
Priority: P2 Effort: M Depends on: AMB-010, BLK-053
Existing code: none
Summary: A background from an embedded YouTube live or looping stream (lofi streams, city, nature). Uses the privacy-enhanced embed host, muted by default, with the sandboxed iframe rules of BLK-053.
Acceptance:

- Embed is off until the user enables "Online scenes" (privacy default) and the setting explains that the video host receives the viewer's IP.
- Only video ids are stored, never URLs.
- If the stream is unavailable the scene falls back to its still image.
- Sound from the embed is separate from the mixer and defaults to muted.
  Sub-features:
- [ ] AMB-011.1 Embed background with fallback.
- [ ] AMB-011.2 Online scenes opt-in setting and disclosure.
- [ ] AMB-011.3 Curated category list as signed manifest (MKT-025).

### AMB-012 [ ] Local video and animated backgrounds

Source: WonderSpace (animated themes; observed at feature level)
Priority: P2 Effort: M Depends on: AMB-010, BLK-056
Existing code: none
Summary: Looping muted video from a local file, or generated animations (drifting gradient, slow aurora, star field) drawn with canvas or WebGL at a capped frame rate.
Acceptance:

- Generated backgrounds cap at 30 fps and 5 percent CPU on the reference laptop.
- Video file size cap 100 MB, must be H.264 or VP9 in MP4 or WebM; poster frame auto generated.
- `prefers-reduced-motion` shows the poster frame.
  Sub-features:
- [ ] AMB-012.1 Local video background with poster.
- [ ] AMB-012.2 Generated animations (aurora, stars, drifting gradient).
- [ ] AMB-012.3 Frame cap and performance test.

### AMB-013 [ ] Particle overlays

Source: WonderSpace (rain and snow animations; observed)
Priority: P1 Effort: M Depends on: AMB-001
Existing code: `lib/gsap.ts`, three.js dependency
Summary: Canvas overlays: rain (with window droplets), snow, leaves, fireflies, dust motes, stars twinkle. Intensity and wind sliders. Rain overlay can pair with the rain sound channel.
Acceptance:

- Particle count scales with screen area, capped at 800 particles.
- Pointer events pass through the overlay.
- Reduced motion replaces overlays with a static texture at low opacity.
  Sub-features:
- [ ] AMB-013.1 Overlay engine with a shared render loop.
- [ ] AMB-013.2 Rain, snow, leaves, fireflies, dust, stars.
- [ ] AMB-013.3 Intensity and wind controls.
- [ ] AMB-013.4 Link overlay to sound channel (optional).

## Sound

### AMB-020 [ ] Multi-channel sound mixer

Source: WonderSpace (many ambient sounds with individual toggles, some paid; observed), Learning HUB (synthesized soundscapes exist)
Priority: P0 Effort: L Depends on: existing audio engine
Existing code: `packages/core/src/audio/generators/`, `apps/web/src/lib/audio-engine.ts`, `audio-graph.ts`, `apps/web/src/components/ambient/SceneAudioControl.tsx`
Summary: Replace the single soundscape selector with a mixer: any number of channels playing together, each with its own volume, plus a master volume and a fade on start and stop. Channels come from two sources: synthesized (existing generators plus new ones) and optional sample packs.
New synthesized sounds: fireplace, campfire, waves, wind, wind chimes, crickets, birds, keyboard typing, pages turning, singing bowl, distant train, night forest, library hum.
Acceptance:

- Up to 8 channels run at once with no audible clicks when toggling (gain ramps of at least 80 ms).
- Total CPU stays under 8 percent on the reference laptop with 4 channels.
- Mixer state persists per scene.
- The binaural and isochronous channels (40 Hz, 10 Hz, 6 Hz) keep their existing safety notes and a volume cap.
  Sub-features:
- [ ] AMB-020.1 Mixer data model and UI with per-channel sliders and a "Reset all" action.
- [ ] AMB-020.2 Master volume, fades, mute.
- [ ] AMB-020.3 New generators (each a separate checkbox):
  - [ ] AMB-020.3.1 Fireplace and campfire.
  - [ ] AMB-020.3.2 Waves and wind.
  - [ ] AMB-020.3.3 Birds and crickets.
  - [ ] AMB-020.3.4 Keyboard and pages.
  - [ ] AMB-020.3.5 Wind chimes and singing bowl.
  - [ ] AMB-020.3.6 Night forest, train, library hum.
- [ ] AMB-020.4 Randomized variation so synthesized loops do not repeat audibly.
- [ ] AMB-020.5 Presets ("Rainy cafe", "Night study") stored as scenes.

### AMB-021 [ ] Optional sample packs

Source: general
Priority: P3 Effort: M Depends on: AMB-020, BLK-056
Existing code: none
Summary: Higher quality recorded loops as optional downloads, each with a license file. Off by default so the app stays small and offline-first.
Acceptance: packs are content-addressed, verified by hash after download, removable, and show their size before download.
Sub-features:

- [ ] AMB-021.1 Pack manifest and verified download.
- [ ] AMB-021.2 License display and credits.
- [ ] AMB-021.3 Storage management UI.

### AMB-022 [ ] External music embed

Source: WonderSpace (add your own Spotify playlist; observed via a review)
Priority: P3 Effort: S Depends on: BLK-053
Existing code: none
Summary: A widget that embeds a user-chosen playlist from an allowlisted music provider in the sandboxed iframe. No account linking, no API access.
Acceptance: only the embed URL's playlist id is stored; the widget shows a privacy note; mixer ducking is not attempted (embed audio cannot be controlled).
Sub-features:

- [ ] AMB-022.1 Music embed widget.
- [ ] AMB-022.2 Privacy note.

### AMB-023 [ ] Audio ducking and speech

Source: Learning HUB
Priority: P2 Effort: M Depends on: AMB-020
Existing code: `apps/web/src/lib/speech.ts`
Summary: Lower ambient volume while the app speaks (tutor voice, timer announcements) and restore it after.
Acceptance: ducking ramps over 300 ms and restores within 1 second after speech ends.
Sub-features:

- [ ] AMB-023.1 Ducking bus.
- [ ] AMB-023.2 Timer announcement voice cues (optional).

## Timer

### AMB-030 [ ] Timer presets and configurable display

Source: WonderSpace (timer display options; a review noted the duration was fixed at the time, so ours is configurable), Learning HUB
Priority: P0 Effort: M Depends on: existing focus timer
Existing code: `packages/core/src/focus-timer`, `TimerChip.tsx`
Summary: Presets (25/5, 50/10, 90/20, custom, flow mode with no end) and display styles (digital, analog, ring, minimal text, hidden until the last minute). Fonts and size follow the theme.
Acceptance:

- Display styles are accessible: the remaining time is available as text for assistive tech in every style.
- Custom durations from 1 to 240 minutes, breaks 1 to 60.
- Timer state survives reload and device sleep (based on timestamps, never tick counting).
  Sub-features:
- [ ] AMB-030.1 Presets and custom editor.
- [ ] AMB-030.2 Display styles.
- [ ] AMB-030.3 Flow mode.
- [ ] AMB-030.4 Long break cycles.

### AMB-031 [ ] Focus safeguard (accidental exit protection)

Source: WonderSpace (a "focus safeguard" was announced in a changelog heading; the mechanism is unverified, so this is our own design), Learning HUB (Max Focus exit gate exists)
Priority: P1 Effort: M Depends on: AMB-030
Existing code: `MaxFocusExitGate.tsx`
Summary: Confirm before leaving a running session, before resetting the timer, and before closing the tab (`beforeunload` where allowed). The strength is a setting: off, confirm, or type-to-confirm. Max Focus remains the strict mode.
Acceptance:

- Confirm dialogs never trigger when the timer is paused or complete.
- Leaving through a navigation inside the app shows the in-app dialog, not the browser one.
- The setting is per scene and per device.
  Sub-features:
- [ ] AMB-031.1 Exit and reset guard.
- [ ] AMB-031.2 Tab close guard.
- [ ] AMB-031.3 Strength setting.

### AMB-032 [ ] Session journal

Source: WonderSpace (work journaling; observed via a review, mechanics unverified), Learning HUB (metacognitive journal exists)
Priority: P1 Effort: M Depends on: AMB-030, BLK-001
Existing code: `MetacognitiveJournalStudio.tsx`, `app/journal`
Summary: At the end of a session a small prompt asks what was done, what blocked, and a focus rating, and saves a block page entry linked to the task or course. Optionally a start-of-session intention (implementation intentions, existing studio).
Acceptance:

- The prompt can be dismissed in one key, and skipping is recorded without nagging.
- Entries are pages in a "Study log" database with properties (duration, rating, task, course).
- Entries feed the metrics page.
  Sub-features:
- [ ] AMB-032.1 End-of-session prompt.
- [ ] AMB-032.2 Start intention (links to implementation intentions).
- [ ] AMB-032.3 Study log database and views.
- [ ] AMB-032.4 Metrics hooks.

### AMB-033 [ ] Focus statistics

Source: WonderSpace (stats chart; observed in changelog), Learning HUB
Priority: P1 Effort: M Depends on: AMB-032
Existing code: `app/metrics`, `app/worklog`
Summary: Daily, weekly and monthly focus time, streaks, best hours, by course and tag, as charts (DBS-046 components) and a heat map.
Acceptance: totals match the study log; charts have table alternatives; archiving old sessions keeps totals.
Sub-features:

- [ ] AMB-033.1 Charts and heat map.
- [ ] AMB-033.2 Per-course and per-tag breakdown.
- [ ] AMB-033.3 Archiving with retained aggregates (changelog mentions archiving options).
- [ ] AMB-033.4 Export to CSV.

## Tasks, sharing and social

### AMB-040 [ ] Todo panel on the scene

Source: WonderSpace (todo list on the main screen; mobile todo UI; observed)
Priority: P1 Effort: M Depends on: existing tasks
Existing code: `app/tasks`, `components/tasks/*`
Summary: A compact task list widget bound to the existing task system (not a second list). Add by typing, check off, drag to reorder, pick "current task" to show under the timer.
Acceptance: tasks created here appear in the task system and vice versa; touch targets are 44 px; completing a task logs it in the worklog.
Sub-features:

- [ ] AMB-040.1 Task list widget.
- [ ] AMB-040.2 Current task selection.
- [ ] AMB-040.3 Mobile layout.

### AMB-041 [ ] Share a scene

Source: WonderSpace (themes shared by link; observed)
Priority: P1 Effort: M Depends on: AMB-001, MKT-012
Existing code: share strings
Summary: Share a scene as a file, a share string or a marketplace entry (same pipeline as designs). Background assets over 2 MB are not embedded, a bundled image id or a generated preset is used instead.
Acceptance: imported scenes show a preview and a list of anything that needs permission (online scenes, music embeds); no autoplay audio on import.
Sub-features:

- [ ] AMB-041.1 Export and import.
- [ ] AMB-041.2 Asset handling rules.
- [ ] AMB-041.3 Permission list on import.

### AMB-042 [ ] Co-study rooms with ambient

Source: Learning HUB (live study rooms exist), WonderSpace (not observed)
Priority: P2 Effort: L Depends on: AMB-002, existing study room
Existing code: `apps/worker/src/study-room.ts`, `app/collaborative`
Summary: Join a study room and see others' presence (focus timers synchronized, no chat required), with an optional shared scene chosen by the host.
Acceptance: a room can run silent (presence only); participants can opt out of showing their name; rate limits and body caps apply (see worker hardening).
Sub-features:

- [ ] AMB-042.1 Presence and synchronized timers.
- [ ] AMB-042.2 Host-chosen shared scene (viewers can override locally).
- [ ] AMB-042.3 Silent mode.

### AMB-050 [ ] Mobile and tablet layouts

Source: WonderSpace (mobile todo UI; observed)
Priority: P1 Effort: M Depends on: AMB-002
Existing code: native shell
Summary: Portrait and landscape layouts, a bottom sheet for the mixer, a minimal "bedside" mode with a dim clock, and wake lock.
Acceptance: portrait layout needs no horizontal scroll; controls reachable with one thumb; night mode lowers brightness and blue light.
Sub-features:

- [ ] AMB-050.1 Portrait and landscape layouts.
- [ ] AMB-050.2 Mixer bottom sheet.
- [ ] AMB-050.3 Night mode.

### AMB-060 [ ] Accessibility and sensory safety

Source: Learning HUB
Priority: P0 Effort: M Depends on: AMB-002
Summary: Ambient features must not harm: no flashing above 3 times per second, motion-sickness-safe parallax, volume cap defaults, no autoplay audio without a user gesture, captions for any spoken cue.
Acceptance:

- A flash-rate test on every generated animation.
- Reduced motion is respected by every overlay and background.
- Audio starts only after a gesture and at the last used volume capped to 70 percent.
  Sub-features:
- [ ] AMB-060.1 Flash and motion checks.
- [ ] AMB-060.2 Volume safety defaults.
- [ ] AMB-060.3 Sensory settings page (motion, sound, brightness).

## Research input

`../research/wonderspace-inventory-01-focus-engine.md` (WonderSpace focus and session engine) is the detailed source for AMB-010 to AMB-013 and LRN-006. It rests on signed-out UI and dated vendor posts only, with no authenticated testing, so controls do not prove signed-in outcomes. Themes and ambience chunks follow.

`../research/wonderspace-inventory-02-themes-ambience.md` (WonderSpace themes and ambience) informs AMB-020 to AMB-042. Its evidence is signed-out and dated, and premium and upload entitlements are unknown. Embedding or takedown statements do not license media reuse: every image, video and sound Learning HUB ships must be original or have a recorded license (see the branding rule for the theme work).

`../research/wonderspace-inventory-03-audio-music.md` (WonderSpace audio and music) informs AMB-030 to AMB-033 and the existing synthesized soundscapes. Observations are signed-out only and confer no media rights. The "green validation but no playback" symptom is one observation with unknown cause, not a universal bug. Provider branding and catalog copy are not requirements.
