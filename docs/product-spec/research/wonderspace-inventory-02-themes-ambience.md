# Wonderspace — Chunk 02: Themes, Ambience and the Live-Background System

Docs-only research for the Learning Hub feature spec. Area: everything that makes up the
visual and sonic environment of https://www.wonderspace.app/ — static backgrounds, live
(YouTube-backed) backgrounds, the animation overlay, the ambient sound mixer, the custom
background path, the creator programme, and the free-tier budget that meters all of it.

Assembly notes for this chunk:

- Covers area B (Themes and Ambience). Section ids are B-01 … B-16 so they do not collide with
  chunk 01's F-01 … F-08.
- Overlap with chunk 01, deliberately minimal: chunk 01 §1.1 counts `Theme` and `Ambience` as
  two of the eight dock panels and §6.1 quotes the focus-mode coach mark that points at the
  ambience panel. This chunk owns the panels themselves. Do not restate the dock model here.
- Chunk C (Audio and Music) owns the Spotify/SoundCloud panels and the music library. This
  chunk owns the _sound effects_ mixer and the video-audio layer, and hands off at the boundary
  described in B-09.
- No repository, branch, PR or implementation-status claim. Acceptance checks are proposed
  tests for a spec, not results.

## Evidence conventions

| Tag                | Meaning                                                                                               |
| ------------------ | ----------------------------------------------------------------------------------------------------- |
| `[OBS 2026-11-29]` | Observed live in a logged-out Chrome session at 1280x720 on 29 Nov 2026. Quoted strings are verbatim. |
| `[DOC <date>]`     | Vendor-published, dated.                                                                              |
| `[INF]`            | Inferred design idea or data-model hint. Proposal only.                                               |
| `[UNK]`            | Unknown or inaccessible; reason given.                                                                |

Scope limit, same as chunk 01: everything behind an account or a plan is unreachable in a
logged-out session. The theme and ambience panels themselves are fully usable logged out,
which makes this the best-observed area of the product. Plan-gated _actions_ (custom upload)
are reachable far enough to see the gate and its copy.

---

# B-01. The background system in one picture

**Behavior/UX** `[OBS 2026-11-29]` — The workspace background is built from three independent
layers that compose:

1. **Base layer** — either a static image or a looping live video. One is active at a time.
2. **Animation overlay** — rain and/or snow particles, each an independent toggle, drawn over
   whatever the base layer is.
3. **Caption overlay** — a theme-supplied text line rendered large over the base layer. On a
   shared live theme the text rendered as `Is that our pillow calling out to us|` with a
   blinking cursor bar, i.e. it types itself out.

On top of the visual stack sits an audio stack with three independent sources: the live
video's own audio (off by default, `mute=1`), the ambient sound mixer, and the music panel's
player. B-09 covers how they are meant to coexist.

**Testable detail** `[OBS 2026-11-29]`

- Changing the base layer does not clear the animation toggles: with Snow on, applying a
  shared live theme left the snow falling over the new video.
- The live video element is a YouTube iframe with these parameters, observed verbatim:
  `https://www.youtube.com/embed/ERG5DPp72VA?playlist=ERG5DPp72VA&loop=1&autoplay=1&controls=0&vq=hd1080&cc_load_policy=0&rel=0&mute=1`.
- The caption overlay is theme-specific text, not user text, and it carries a caret.

**Acceptance checks (proposed tests)**

- [ ] Static and live bases are mutually exclusive; applying one removes the other, with no stacking of two videos.
- [ ] Animation overlays persist across base-layer changes.
- [ ] Animation overlays are drawn above the base and below all UI chrome (dock, panels, timers remain legible).
- [ ] Caption overlay text is stored with the theme record, not hardcoded per theme in the client.
- [ ] A theme with no caption renders no overlay rather than an empty element with padding.
- [ ] The base layer never intercepts pointer events meant for the workspace.

**Data-model hint (proposal)** `[INF]` — model the background as a stack, not a single value:
`BackgroundState { base: { kind:'static'|'live'|'custom'|'none', refId }, overlays: { rain:boolean, snow:boolean }, caption?: { text, style } }`.
A single `themeId` cannot express "snow over someone else's video", which is a state the
product actually reaches.

---

# B-02. The Theme panel's information architecture

## B-02.1 Two tabs, then sections, then categories

**Behavior/UX** `[OBS 2026-11-29]` — The panel opens as a wide centred overlay (~760px) with a
close `×` at top-left and two tabs at the top centre: `Static Themes` and `Live Themes`, each
with a small icon. The selected tab is indicated by an amber pill (`tabSelectedBg`) versus a
plain state (`tabNotSelected`). Within a tab, content is grouped by `<h5>` section headings,
and each section begins with a row of category tiles.

- **Static Themes** tab: heading `Background Themes` with seven tiles — `Custom`, `Exclusive`,
  `Animal`, `Anime`, `Cafe`, `City`, `Nature` — then heading `Limited Time Specials 💫` with a
  three-column card grid.
- **Live Themes** tab: heading `Youtube Live Themes` with nine tiles — `Custom`, `Exclusive`,
  `Chill`, `Focus`, `Anime`, `Pets`, `Kpop`, `City`, `Game` — then a sub-heading that names the
  current collection (observed as `Summer Special ☀️` and, after applying a card, as
  `The World is a Beautiful Place 🌳`), then a three-column card grid.

Each category tile is a rounded square, 85x85, with a Material Symbols icon above a label
`[OBS 2026-11-29]`. The selected tile carries `selectedTheme`.

**Testable detail** `[OBS 2026-11-29]`

- Tile size 85x85 with a 42px icon; seven tiles fit one row in the static tab, nine wrap to
  two rows (7 + 2) in the live tab at 1280px width.
- Both tabs contain a `Custom` and an `Exclusive` tile; they are not the same destinations
  (Custom is an upload flow in both, Exclusive is a curated set in both) `[INF]`.
- The live tab carries a `Video Sound` switch at the top-right of the section header, and the
  static tab does not.
- The live tab carries `+ Contribute Themes` and `Request Video Removal`; the static tab
  carries `+ Contribute Themes` only `[OBS 2026-11-29]`.

**Acceptance checks (proposed tests)**

- [ ] The selected tab is exposed as a tab to assistive tech with `aria-selected`; in the observed build the tabs are plain text nodes, which is a gap to fix rather than copy.
- [ ] Switching tabs preserves each tab's own category selection.
- [ ] Category selection filters the grid without a page-level reload and without collapsing the panel.
- [ ] The panel scrolls internally; the dock and timer stay fixed behind it.
- [ ] Category order is data-driven so a new category does not require a client release.

**Data-model hint (proposal)** `[INF]` — `ThemeTab { id:'static'|'live', sections:[ { title, subTitle?, categories:[{ id, label, icon }], collection? } ] }`.
The observed markup already behaves this way (a `themeSection` per heading with a
`themeContainer` per tile), so the spec should keep sections and categories as separate levels
rather than flattening to one list.

## B-02.2 Collections rename themselves

**Behavior/UX** `[OBS 2026-11-29]` — The sub-heading above the live grid is not fixed. It read
`Summer Special ☀️` on first open and `The World is a Beautiful Place 🌳` after a card was
applied. So a "collection" is a named, rotating editorial set that the product swaps, and the
heading is the collection's title.

**Acceptance checks (proposed tests)**

- [ ] A collection has a name, a period (start/end), and an ordered list of themes.
- [ ] Collections can overlap in time; the UI resolves which one to show with a documented rule.
- [ ] Expired collections stop appearing without a client release.
- [ ] A theme that belongs to two collections (the vendor's own posts describe themes appearing under "exclusive" _and_ under "anime"/"chill") is rendered once per collection, not duplicated in one grid.

**Dated context** `[DOC 2024-07-09]` — "You can find these live backgrounds under the
'exclusive' theme for a limited time, or under the 'anime' and 'chill' themes." That sentence
is the vendor stating a theme can be listed in several categories at once, with one of them
temporary. `[DOC 2026-11]`-dated pricing page still sells `Limited Time Specials` as a concept,
so the rotation is a standing mechanism, not a one-off campaign.

---

# B-03. Static themes

## B-03.1 What a static theme is

**Behavior/UX** `[OBS 2026-11-29]` — A static theme is a single image filling the workspace.
Cards are 220x125 thumbnails with rounded corners, laid out three per row, inside a scrollable
grid. Applying one replaces the base layer with that image; the workspace chrome, dock, panels
and clock are unchanged.

**Testable detail** `[OBS 2026-11-29]`

- Thumbnail dimensions 220x125 (16:9-ish), gap ~28px, three columns.
- The static grid in the `Limited Time Specials` section held 30 cards on open; the panel's DOM
  held 50 static images in total across the tab.
- Cards carry no accessible name: every one reported `alt="image not found"`, so a screen
  reader user cannot tell themes apart. This is a real defect in the observed build and a
  lesson for the spec, not a pattern to copy.
- Assets are served from mixed third-party origins, observed: `upload.wikimedia.org`,
  `images.unsplash.com`, `static.wixstatic.com`.

**Acceptance checks (proposed tests)**

- [ ] Every theme card exposes a name to assistive tech (theme title plus category), and the name is the same string shown in the hover card.
- [ ] Thumbnails are lazy-loaded with a reserved aspect box, so the grid does not reflow while scrolling.
- [ ] A failed image load renders a neutral placeholder rather than a broken-image glyph.
- [ ] Applying a theme does not block the workspace: the image may paint in after the chrome is interactive.
- [ ] Theme assets are served from an origin the product controls, or from an origin whose terms permit hot-linking (see B-11).

**Data-model hint (proposal)** `[INF]` — `Theme { id, kind:'static'|'live', title, altText, thumbUrl, assetUrl, categories[], collections[], premium:boolean, source:{ origin, creditUrl?, license? } }`.
The `source` block is not optional in practice: the vendor's own removal procedure (B-10) only
works if each theme knows where it came from.

## B-03.2 The category set is editorial, not taxonomic

**Behavior/UX** `[OBS 2026-11-29]` — Static categories are `Custom`, `Exclusive`, `Animal`,
`Anime`, `Cafe`, `City`, `Nature`. Live categories are `Custom`, `Exclusive`, `Chill`, `Focus`,
`Anime`, `Pets`, `Kpop`, `City`, `Game`. The two sets overlap only on Custom, Exclusive, Anime
and City. `Pets` in live corresponds to `Animal` in static; `Chill`, `Focus`, `Kpop` and `Game`
have no static equivalent.

**Testable detail** `[OBS 2026-11-29]` — category names differ between tabs for the same
concept (`Animal` vs `Pets`), so category identity cannot be a shared enum keyed by label.

**Acceptance checks (proposed tests)**

- [ ] Categories are per-tab, with stable ids independent of the display label.
- [ ] A theme can belong to several categories and appear in each.
- [ ] Renaming a category label does not move themes.
- [ ] Empty categories are hidden rather than shown as empty grids.

**Dated context for category growth** `[DOC 2024-06-24]` — the `Games` live category was
introduced "by popular demand" with two themes. `[DOC 2024-07-03]` — a drop targeted "our Chill,
Pet and Anime categories". `[DOC 2025-03-16]` — ten minimalist themes placed under
`Background Menu > Static Themes > Exclusive`. Categories are added and re-targeted over time,
which is why the spec should treat them as data.

## B-03.3 The Exclusive set

**Behavior/UX** `[OBS 2026-11-29]` — `Exclusive` exists in both tabs and uses a star icon
(`hotel_class` in the static tab, a mask icon in the live tab). `[DOC 2024-07-09]` describes
summer live backgrounds being available "under the 'exclusive' theme for a limited time".
`[DOC 2025-03-16]` puts free minimalist themes under `Static Themes > Exclusive`.

So `Exclusive` is not a synonym for premium: it holds both premium-only content and
temporarily-free content `[INF]`. A person cannot infer the price from the category.

**Acceptance checks (proposed tests)**

- [ ] Locked themes are marked individually on the card, not by category.
- [ ] The lock state and the price path are visible before a click, so a click is not a surprise paywall.
- [ ] A theme that moves from premium to free updates its lock state without being re-created.
- [ ] `Exclusive` is described in the UI as a curation label, not a price label.

---

# B-04. Live themes: YouTube videos as backgrounds

## B-04.1 The core mechanism

**Behavior/UX** `[OBS 2026-11-29]` — A live theme is a YouTube video embedded full-bleed as the
workspace background, muted by default and looped. The iframe parameters observed:

```
https://www.youtube.com/embed/<videoId>?playlist=<videoId>&loop=1&autoplay=1&controls=0&vq=hd1080&cc_load_policy=0&rel=0&mute=1
```

`loop=1` with `playlist=<same id>` is the YouTube idiom for looping a single video. `controls=0`
removes the player UI, `rel=0` suppresses related videos at the end, `cc_load_policy=0` keeps
captions off, `vq=hd1080` requests 1080p, and `mute=1` starts silent.

**Testable detail** `[OBS 2026-11-29]`

- The video id appears twice (path and playlist) — required for single-video looping.
- Audio starts muted; an explicit prompt asks whether to enable it (B-04.4).
- No player chrome is visible; the video is a background, not a player.

**Acceptance checks (proposed tests)**

- [ ] The background video loops indefinitely without a visible end card or related-video grid.
- [ ] It starts muted on every load, regardless of the previous session's audio choice, unless the person opted in for that theme.
- [ ] It pauses when the tab is hidden and resumes without restarting from zero (proposed: resume where it left off).
- [ ] Player controls never appear on hover or tap.
- [ ] The video does not capture keyboard focus or steal scroll.
- [ ] If the embed fails to load, the previous background stays and the failure is not silent (a quiet retry, then a fallback message).

## B-04.2 Card anatomy and the hover card

**Behavior/UX** `[OBS 2026-11-29]` — A live card is a YouTube thumbnail
(`https://img.youtube.com/vi/<videoId>/mqdefault.jpg`) with a hover popover carrying three
lines: a feature line (`Featuring ✨` and, when the video has music, `| Music 🎧`), the title
(e.g. `Chill Cat`), and the creator (`by chill chill journal`), plus a play glyph. The popover
is a tooltip role, 200px wide, and it renders on hover.

**Testable detail** `[OBS 2026-11-29]`

- The `Music 🎧` badge is conditional per card; both variants appear in the same grid.
- Creator attribution is a separate line from the title, prefixed `by `.
- Thumbnails come from YouTube's own CDN, so the product stores only the video id.
- One observed creator field is literally `by ~` (an empty creator name rendered with the
  prefix), so attribution is not enforced at ingestion.

**Acceptance checks (proposed tests)**

- [ ] Every live card shows title and creator on hover and on keyboard focus (hover-only discovery fails keyboard and touch users).
- [ ] The `Music` badge is derived from the theme record, not from probing the video.
- [ ] A missing creator renders nothing rather than `by ~`.
- [ ] The hover card never covers the card it describes or the next card's hit area.
- [ ] Thumbnails have a defined fallback if YouTube's CDN returns 404 (private or removed video).

## B-04.3 Video Sound: one switch for the whole tab

**Behavior/UX** `[OBS 2026-11-29]` — The live section header carries a labelled switch
`Video Sound`, rendered as `role="switch"` with an `el-switch` core, amber when on. It governs
whether live-theme audio is allowed at all, before any per-theme prompt appears.

**Acceptance checks (proposed tests)**

- [ ] With `Video Sound` off, no live theme can produce audio and no audio prompt appears.
- [ ] With it on, applying a theme with music raises the enable prompt (B-04.4) rather than starting audio outright.
- [ ] The switch state persists per person and is visible in the panel, not buried in settings.
- [ ] Turning it off while audio is playing stops the audio immediately.
- [ ] The switch is keyboard-operable and reports its state to assistive tech.

## B-04.4 The audio prompt

**Behavior/UX** `[OBS 2026-11-29]` — Two different prompts were observed for the same intent:

- On applying a live theme from the grid: a modal reading `🎧 Audio Available` — "This space
  comes with beautiful background music. Would you like to enable it?" with a single
  `Enable Audio` action.
- On opening a shared theme URL directly: a toast reading `🔊 Enable Live Theme Audio?` with
  `No` and `Yes`.

Same question, two shapes and two button vocabularies. The modal asks for consent before
audio; the toast offers a binary.

**Testable detail** `[OBS 2026-11-29]`

- Prompt copy names the theme's audio as "background music" and asks a yes/no question.
- The grid path has one action; the share path has two.
- Neither prompt is a browser permission request; they gate the iframe's `mute` parameter.

**Acceptance checks (proposed tests)**

- [ ] One prompt component is used for both entry paths, with the same actions and the same wording.
- [ ] Declining leaves the theme applied and silent, and does not ask again for that theme.
- [ ] Accepting unmutes without reloading the page or restarting the video from zero.
- [ ] The prompt never appears for a theme whose record has no audio.
- [ ] The choice is remembered per theme, not globally (a person may want music on one theme and silence on another).

## B-04.5 Rendering cost, and the notice about it

**Behavior/UX** `[OBS 2026-11-29]` — A toast appears on applying a live theme:
`Background Resolution Render` — "Live backgrounds may take a moment (up to 1min) to render for
improved resolution depending on your internet speed", with a dismiss control.

This is the product admitting a two-stage load: something usable first, then a better
resolution. It also sets an expectation ("up to 1min") that is worth keeping explicit in any
port of the idea.

**Testable detail** `[OBS 2026-11-29]`

- The notice is a dismissible toast, not a blocking loader.
- It names the mechanism ("render"), the ceiling ("up to 1min") and the dependency ("your internet speed").

**Acceptance checks (proposed tests)**

- [ ] The workspace is interactive while the background renders; nothing waits on the video.
- [ ] The notice appears at most once per session, not once per theme change.
- [ ] If rendering completes quickly, the notice does not linger.
- [ ] A person can suppress the notice permanently.
- [ ] On a metered or slow connection the product degrades to a static frame rather than an indefinite spinner.

**Data-model hint (proposal)** `[INF]` — `BackgroundRenderState { themeId, phase:'placeholder'|'streaming'|'hq', startedAt, bytesLoaded? }`.
Keep this out of the theme record; it is per-view state.

## B-04.6 The caption overlay

**Behavior/UX** `[OBS 2026-11-29]` — With the shared theme `ERG5DPp72VA` applied, the workspace
rendered `Is that our pillow calling out to us|` in large white text across the middle, with a
caret. The string reads like a line of dialogue or a lyric tied to the video's content.

**Acceptance checks (proposed tests)**

- [ ] Caption text is optional per theme and stored as data.
- [ ] Caption text never overlaps the dock, the timer card, or an open panel's interactive area (proposed: captions render above the video but below UI, and are suppressed while a panel is open).
- [ ] Captions respect a reduced-motion preference (no typing animation).
- [ ] Long captions wrap and truncate predictably at 320px width.
- [ ] Caption text is selectable-off and does not block clicks.

## B-04.7 The live-theme library as observed

**Behavior/UX** `[OBS 2026-11-29]` — 23 live themes were listed in the `Chill` category. Each
is a distinct YouTube video with its own creator. Observed titles and creators, verbatim, in
grid order: Chill Cat (chill chill journal), White Oak (hu), Pokemon Summer (~), Minecraft
(Drift Away Ambience), Summer Beach (atena), Seaside Camp (Jazzy Coffee), Traverler's Lodge
(Chill Cartoon Vibes), Campfire (Beautiful Relaxation), A Painting Landscape (Motion Bgs),
Sunset Beach (Raf Ratay), Evening Cafe (Relaxing Jazz Piano), Winter Cave (Ambient Renders),
90's Chill Lofi (The Japanese Town), Wish Time Would Stop (Music Drawing), English Summer
Village (varkov), Crystal Tree (DeRez), Warm and Cozy Winter in NYC (Motion Bgs), Blue Sphere
(REYEX), Warmth of Home (Motion Bgs), Soft Lofi (Lofi Tone Art), Cozy Fireplace (Motion Bgs),
Witch Pumpkins (While You Sleep), Hogwarts Dorm (Relaxing Jazz BGM).

`Traverler's Lodge` is misspelled in the product. Recorded here so it is not "corrected" into a
spec as if it were the vendor's intended string.

**Testable detail** — 23 cards, all `mqdefault` thumbnails, all with a `Featuring ✨` line, 10 of
23 carrying `| Music 🎧` in this sample.

**Acceptance checks (proposed tests)**

- [ ] A theme's title and creator are displayed exactly as stored, with no client-side title-casing.
- [ ] The music badge matches the actual audio state of the video (verified at ingestion, not guessed).
- [ ] A removed or private video is filtered out or marked unavailable rather than left as a dead card.
- [ ] Attribution is visible without a click for every third-party theme.

---

# B-05. Custom backgrounds (bring your own)

## B-05.1 The gate and its promise

**Behavior/UX** `[OBS 2026-11-29]` — Selecting the `Custom` tile opens a premium upsell dialog
rather than an upload control. The dialog is titled `Experience True Productivity` with the
line `with premium and enjoy these benefits`, then four benefit rows:

- `No Ads` — "Enjoy an Ad Free experience with premium"
- `Unlock Live Backgrounds Pro` — "Work with your all your favorite videos and images without
  time limits and save them for quick access"
- `Unlimited Todos` — "Create as many todo lists and items as you need"
- `Advance Analytics` — "Unlock the full capability of our stats and analytics to better
  understand your productivity habits"

Below that it embeds the full three-tier pricing block (Free / Unlimited / Pro) with the same
billing toggles as `/pricing`, ending with `Explore the whole premium feature suite` and
`Get Unlimited`.

**Testable detail** `[OBS 2026-11-29]`

- The gate is an upsell, not a sign-up dialog: it sells a plan to a person who may already have
  an account. (Compare chunk 01 §1.2, where the gate was account-shaped.)
- The custom-background benefit promises three things: your own videos _and_ images, no time
  limits, and saved favourites.
- No file input exists in the DOM while gated — the upload control is not merely disabled.

**Acceptance checks (proposed tests)**

- [ ] The gate states the specific benefit that unlocks the feature, not a generic upgrade pitch.
- [ ] The price shown in the gate matches `/pricing` for the same billing period at the same moment.
- [ ] Dismissing the gate returns to the theme panel with the previous selection intact.
- [ ] A person who already has the entitlement never sees the gate.
- [ ] After purchase, the same tile opens the upload control without a reload.

## B-05.2 What "custom" implies

**Known from vendor copy** `[DOC 2025-11-29 pricing, current]` — Free: `45 Mins/day Live
Background`. Pro: `Unlimited Live Backgrounds`. Unlimited: `Unlimited Custom Live Backgrounds`.
The gate copy adds "save them for quick access" `[OBS 2026-11-29]`.

Read together, the tier ladder distinguishes three things: (a) how long a live/custom
background may run per day, (b) whether any background is metered, (c) whether your own
backgrounds can be saved to a personal library. `[INF]`

**Acceptance checks (proposed tests)**

- [ ] Custom upload accepts both still images and video, with stated limits on size, duration and aspect.
- [ ] An uploaded background is stored against the person's account and reappears in their library after sign-out and sign-in.
- [ ] Uploading does not require the person to keep the original file on their device.
- [ ] A custom background that fails to load falls back to the last working base layer.
- [ ] The daily budget (B-06) is not applied twice to a custom background that is also live.

**Data-model hint (proposal)** `[INF]` — `CustomBackground { id, userId, kind:'image'|'video', assetUrl, thumbUrl, title, createdAt, lastUsedAt }`
plus `Entitlement { userId, liveBackground: 'metered'|'unlimited', customLibrary: boolean }`.

---

# B-06. The live-background budget ("45 Mins")

## B-06.1 The counter

**Behavior/UX** `[OBS 2026-11-29]` — Before any live theme is applied the utility bar shows
`0 0` (two bare numeric buttons). After a live theme is applied a third element appears, a
pill reading `45 Mins` with a small amber clock/coin glyph, positioned immediately left of
`Remove Ads`. It then counted down: `45 Mins` → `44 Mins` across roughly 45 seconds of
observation.

**Testable detail** `[OBS 2026-11-29]`

- The pill is a minute-granularity countdown, not a percentage.
- It appears only when a live background is running.
- `45` matches the Free tier's published allowance, `45 Mins/day Live Background`, exactly.

**Acceptance checks (proposed tests)**

- [ ] The budget is shown before it is spent, at the moment a live background would start, not only after.
- [ ] The countdown is accurate to the minute and stops when the background stops.
- [ ] The budget resets on a defined daily boundary in the person's local timezone.
- [ ] Reaching zero stops the background gracefully with an explanation and a one-click way to upgrade, and never leaves a frozen or black frame.
- [ ] An unlimited entitlement hides the pill entirely.
- [ ] Time spent with the tab hidden does not consume budget (proposed: consumption follows playback, not wall clock).

**Data-model hint (proposal)** `[INF]` — `LiveBackgroundUsage { userId, dayKey, secondsUsed, lastStartedAt }`
with `dayKey` computed in the person's timezone. Keep it separate from the theme record so the
budget survives theme changes.

## B-06.2 Why the counter is a design lesson

The observed flow has a real flaw worth not copying: a person who applies a live theme is told
nothing about a 45-minute ceiling until the pill appears, and the pill explains itself with a
number and an icon only. The pricing page states the limit; the workspace does not.

**Acceptance checks (proposed tests)**

- [ ] A first-time live-background selection states the daily allowance in words before the background starts.
- [ ] The pill has an accessible name that says what the number means ("live background time remaining today").
- [ ] Clicking the pill explains the limit and the upgrade path.

---

# B-07. The animation overlay

## B-07.1 Rain and snow

**Behavior/UX** `[OBS 2026-11-29]` — The Ambience panel's second tab, `Animations`, contains
exactly two labelled toggles and one action: `Rain 💦`, `Snow ❄`, and a full-width `Reset All`
button pinned at the bottom of the panel. Each toggle is an `el-switch`; both were independent
(Snow on, Rain off) and the snow rendered over a live video background.

**Testable detail** `[OBS 2026-11-29]`

- Two overlays only; no intensity control, no colour control.
- `Reset All` is a single action covering both toggles (its scope beyond the two toggles is `[UNK]`).
- Emoji are part of the labels, not separate decoration.

**Acceptance checks (proposed tests)**

- [ ] Each overlay toggles independently and both can run at once.
- [ ] `Reset All` clears both toggles and restores the pre-overlay state.
- [ ] Overlays are cheap: they must not drop the frame rate of a live video background below a stated threshold.
- [ ] Overlays pause when the tab is hidden and when a reduced-motion preference is set.
- [ ] Overlay particles never render above UI text or intercept clicks.
- [ ] The panel remembers the toggle state across reloads for a signed-in person.

**Data-model hint (proposal)** `[INF]` — `OverlayConfig { rain:boolean, snow:boolean, intensity?:number }` on the preference record;
particle implementation is a client concern and should not leak into the data model.

---

# B-08. The ambient sound mixer

## B-08.1 The inventory

**Behavior/UX** `[OBS 2026-11-29]` — The Ambience panel's first tab, `Sounds`, shows a heading
`Sounds` with a circular play control beside it, then a 3x4 grid of sound tiles. Each tile is
an icon with its label beneath. Observed in order: `rain`, `birds`, `campfire`, `waves`,
`thunderstorm`, `keyboard`, `cafe`, `wind chimes`, `singing bowl`, `white noise`, `crickets`.

Eleven sounds. Four are available logged out (`rain`, `birds`, `campfire`, `waves`); seven
carry a padlock over the icon (`thunderstorm`, `keyboard`, `cafe`, `wind chimes`,
`singing bowl`, `white noise`, `crickets`) and are premium.

**Testable detail** `[OBS 2026-11-29]`

- Grid is 3 columns x 4 rows with one empty cell (11 items).
- An active sound turns amber and reveals a horizontal level slider directly beneath its label;
  the slider read `50` at rest in an earlier observation.
- Inactive sounds are grey with no slider.
- Locked sounds show a small amber padlock badge over the icon, and the padlock is the only
  affordance difference — the label styling is unchanged.
- The panel's play control next to the `Sounds` heading is unlabeled beyond its icon.

**Acceptance checks (proposed tests)**

- [ ] Any combination of available sounds can play simultaneously, each with its own level.
- [ ] The level slider appears only for active sounds and defaults to a defined value (observed 50%).
- [ ] A locked sound's click leads to the upgrade path, naming the specific benefit, not to a silent no-op.
- [ ] Lock state is per sound and driven by entitlement, not by a client-side list.
- [ ] Each sound has an accessible name and reports on/off plus level.
- [ ] The play control's purpose is stated in text or an accessible name.

**Data-model hint (proposal)** `[INF]` — `SoundMix { channels: [{ soundId, level 0-100, enabled }] }`
persisted per person; `SoundDef { id, label, icon, premium, loopUrl, defaultLevel }` as content.

## B-08.2 Mixing behaviour

**Acceptance checks (proposed tests)**

- [ ] Adding a sound does not change the level of sounds already playing.
- [ ] Total mix output is normalised so five channels at 100% do not clip.
- [ ] A muted workspace shows a persistent mute state rather than merely silencing output.
- [ ] Sound state survives panel close/open and page reload for a signed-in person.
- [ ] Starting a focus session with auto-play ambience on restores the last mix at its saved levels (cross-reference chunk 01 §6.2).
- [ ] Sounds stop when the person leaves the workspace or after a defined idle period, so a forgotten tab does not play all night.

## B-08.3 What the free/premium split says

The four free sounds are the four that carry no padlock, and they are exactly the four that a
first-time visitor sees working. `[DOC 2025-11-29 pricing]` lists `Premium Ambient Sounds` on
Pro only. The design pattern worth keeping: the mixer itself is free to use, and the paywall is
per channel, so the feature demonstrates its value before it asks for money.

**Acceptance checks (proposed tests)**

- [ ] At least one sound in each sensory family (water, fire, creature, machine) is free, so the mixer is meaningful at the free tier.
- [ ] The premium set is discoverable but not nagging: locked tiles do not open a modal on hover or on scroll.
- [ ] Upgrading unlocks all channels in place, with the current mix preserved.

---

# B-09. How the three audio layers are meant to coexist

**Behavior/UX** `[OBS 2026-11-29]` — Three audio sources are live at once in the observed
session: the Spotify embed in the right rail (playing `Late night lofi 🎷` by `WonderSpace Lofi`,
showing `Preview` and a track list), the ambient mixer (rain active at 50%), and the live
theme's own audio (muted, with a prompt offering to enable it). Nothing in the UI reconciles
them: there is no master volume, no "only one source at a time" rule visible, and no
indication of which sources are currently audible.

**Testable detail** `[OBS 2026-11-29]`

- The Spotify player is an iframe from `open.spotify.com` with its own controls.
- The ambience mixer is in-page.
- The live-theme audio is inside a `youtube.com` iframe whose `mute` parameter is the only control.
- The video-audio prompt appears even while music is already playing.

**Acceptance checks (proposed tests)**

- [ ] There is one place that shows every audible source and its state.
- [ ] A master mute silences all three without losing any individual setting.
- [ ] Enabling live-theme audio while music is playing is either warned about or auto-lowers one of them; it never produces two loud sources with no signal.
- [ ] Each source's volume is independently controllable, and the product states the mixing model.
- [ ] Audio never starts without a person's action, in line with browser autoplay rules.

**Data-model hint (proposal)** `[INF]` — `AudioState { master: {muted, volume}, music: {...}, ambience: {...}, videoTheme: {...} }`
with a documented priority rule for which source wins when several are enabled.

Hand-off: the music panel's library, the Spotify/SoundCloud tabs, playlists and favourites
belong to chunk C. This chunk stops at the boundary of "which sources can be audible at once".

---

# B-10. The creator programme

## B-10.1 Contributing a theme

**Behavior/UX** `[OBS 2026-11-29]` — `+ Contribute Themes` sits in the live section header next
to the share icon. It leads to `/creator/submit`, titled
`WonderSpace - Share Your Themes, Art, Photography and Videos`, headed
`Share Your Creative with a Global Audience`, with the line "As a fast-growing producitivity
workspace, we have massive reach and host millions of focus sessions. Work with us to inspire
and motivate people around the world, all while boosting your social media and YouTube
visibility." (`producitivity` is misspelled on the live page.)

Four `Partner Benefits` are listed `[OBS 2026-11-29]`:

- `Make a Difference in the World` — "Breathe life into the workspace of thousands with your art
  Who knows, you may even be inspiring the next Steve Jobs"
- `Global Exposure` — "Your art or videos featured on our platform will allow you to reach a
  diverse and expansive audience worldwide"
- `Drive Free Traffic and Views` — "It's hard and expensive to get your work known these days
  Partnering with us drives traffic and increases views for your YouTube videos, all free of cost"
- `Become verified` — "If your content resonates with our community, we'll proudly recognize you
  as a verified partner on our platform This not only boosts your credibility but also opens
  doors to greater exposure and collaboration opportunities"

**Acceptance checks (proposed tests)**

- [ ] The submission path states what the contributor gives (rights, file, credit name) and what they get, in the same place.
- [ ] Attribution shown in the workspace matches what the contributor supplied.
- [ ] A submitted theme is reviewed before it appears; nothing user-submitted goes live unreviewed.
- [ ] Contributors can see the status of their submission.
- [ ] The benefit copy does not promise reach figures the product does not measure.

## B-10.2 Removing a theme

**Behavior/UX** `[OBS 2026-11-29]` — `Request Video Removal` in the live section leads to
`/creator/request_removal`, headed `Is this really goodbye 🥺` with `Stay on and enjoy these`
followed by the same partner-benefit block, then a three-step `Procedure`:

1. "Login to your Youtube/Social Media's authorized email account. This is an important step for
   us to verify your ownership of the requested content. You may find your youtube channel's
   email under your channel page > links > channel details"
2. "Send an email to us: collab.wonderspace@gmail.com" with `Title: Theme Removal Request`,
   `Theme Link: [Add the youtube link of the video you wish to remove here]`, and an optional
   `Reason`
3. "We will send you an email to notify you of the removal after our team reviews the request."

**Testable detail** `[OBS 2026-11-29]`

- The removal route is a manual email procedure with a required subject line and a required link.
- Ownership is asserted by the claimant, then checked by the team, not verified automatically.
- The confirmation is an email after review; there is no SLA stated on the page.

**Acceptance checks (proposed tests)**

- [ ] A takedown request can be filed without creating an account.
- [ ] The form captures the exact content identifier (the same id the product uses internally), not only a URL.
- [ ] Requests are logged with a timestamp and a state, and the requester gets an acknowledgement immediately and an outcome after review.
- [ ] Removal actually removes the theme from every category and collection and from any saved person's workspace.
- [ ] There is a stated response window.
- [ ] A removal never breaks a person's saved workspace silently: the base layer falls back to a default.

## B-10.3 The rights posture

**Dated claims** `[DOC 2024-07-09]`, `[DOC 2024-07-03]`, `[DOC 2024-12-18]`, `[DOC 2025-03-16]`
— four separate posts end with a variant of: "P.S. We do not own the underlying rights to these
backgrounds. Do write to us if you'd like to take down any of these live themes."

**What this means for the spec** `[INF]` — the vendor is hosting third-party imagery and
third-party YouTube videos as first-class product content, with a rights disclaimer and a
manual takedown path. For a Learning Hub this is a design decision to make deliberately:
either licence the environment assets, or embed from a platform whose terms allow embedding and
keep a provenance record per asset.

**Acceptance checks (proposed tests)**

- [ ] Every theme record carries a provenance field: source, licence or permission basis, and credit.
- [ ] The product can answer "where did this asset come from" for any theme, without a human remembering.
- [ ] Assets whose provenance is unknown are not shipped.
- [ ] Embedding respects the source platform's terms (no proxying or stripping attribution).

---

# B-11. Accessibility and quality observations (recorded as gaps, not patterns)

All `[OBS 2026-11-29]`. These are the places where the observed build would fail a review, kept
here so the spec does not inherit them.

- Theme cards carry `alt="image not found"` on every static thumbnail and no accessible name on live cards; a screen-reader user cannot distinguish themes.
- The `Static Themes` / `Live Themes` tabs are plain text spans, not exposed as tabs, and not reachable by keyboard as a tablist.
- Category tiles are divs with an icon and a label; their selected state is a CSS class with no ARIA equivalent.
- Locked sounds signal premium with a padlock glyph only; nothing textual says "premium".
- The `45 Mins` pill is a bare number with an icon and no accessible name.
- The panel close control is `×` in the visual UI while the accessibility tree names it `Close`, which is correct; keep that pattern.
- The live-theme hover card is hover-only; nothing equivalent appears on focus.

**Acceptance checks (proposed tests)**

- [ ] Every theme, category, sound and toggle has an accessible name that includes its state.
- [ ] The theme panel is fully operable with the keyboard: tab switch, category select, card select, close.
- [ ] Focus order follows visual order and never lands on a hidden tab's controls.
- [ ] Locked content announces both what it is and why it is locked.
- [ ] Contrast of labels over live video backgrounds meets the stated minimum, with a scrim behind text.
- [ ] A reduced-motion preference disables video backgrounds, particle overlays and caption typing.

---

# B-12. Plan boundaries in this area

Consolidated from the current pricing page `[DOC 2025-11-29 pricing, live]` and the observed gate
`[OBS 2026-11-29]`:

| Capability               | Free                          | Pro                          | Unlimited                           |
| ------------------------ | ----------------------------- | ---------------------------- | ----------------------------------- |
| Live background time     | `45 Mins/day`                 | `Unlimited Live Backgrounds` | `Unlimited Custom Live Backgrounds` |
| Custom (own) backgrounds | not offered                   | —                            | offered, with a saved library       |
| Ambient sounds           | 4 of 11 channels              | `Premium Ambient Sounds`     | all                                 |
| Ads                      | present, `Remove Ads` control | `No Ads`                     | `No Ads`                            |

Empty cells are genuinely unknown: the pricing page lists Pro as `Unlimited Live Backgrounds`
and Unlimited as `Unlimited Custom Live Backgrounds`, which implies custom upload is an
Unlimited-tier feature, but the page does not say so explicitly and the gate copy speaks to
"premium" as a whole. `[UNK]`

**Acceptance checks (proposed tests)**

- [ ] The plan matrix above is either true of the product or the pricing page is corrected; a person must not be able to infer a false boundary from either.
- [ ] Every limit is enforced server-side and stated in the UI at the point it applies.
- [ ] Downgrading does not delete a person's custom backgrounds; it restricts their use.

---

# B-13. Data model (proposal, area B)

```
Theme                { id, kind:'static'|'live'|'custom', title, creator?, altText,
                       thumbUrl, assetUrl?, videoId?, hasMusic, caption?,
                       categories:[id], collections:[id], premium:boolean,
                       provenance:{ source, licenseBasis, creditUrl? }, status:'live'|'review'|'removed' }
Category             { id, tab:'static'|'live', label, icon, order }
Collection           { id, title, startsAt?, endsAt?, orderedThemeIds[] }
BackgroundState      { userId?, base:{ kind, refId }, overlays:{ rain, snow }, captionVisible }
CustomBackground     { id, userId, kind:'image'|'video', assetUrl, thumbUrl, title, createdAt }
SoundDef             { id, label, icon, premium, loopUrl, defaultLevel }
SoundMix             { userId, channels:[{ soundId, level, enabled }] }
LiveBackgroundUsage  { userId, dayKey, secondsUsed, lastStartedAt }
Entitlement          { userId, liveBackground:'metered'|'unlimited', customLibrary:boolean, soundChannels:'free'|'premium' }
CreatorSubmission    { id, contributor, kind, assetRef, status, submittedAt, reviewedAt? }
RemovalRequest       { id, themeId, requesterEmail, claimedOwnership, reason?, status, receivedAt, resolvedAt? }
```

Invariants worth writing into the spec:

- A theme is one row with many category and collection links; never duplicate the row per category (B-03.2, B-02.2).
- Provenance is required for anything not owned by the product (B-10.3).
- The background is a stack, not a single id (B-01).
- The daily budget is a per-person, per-day counter keyed to local time, separate from theme state (B-06).
- Lock state is per item and derived from entitlement, never from category membership (B-03.3).
- Removal is a status change that also purges references from categories, collections and saved workspaces (B-10.2).

---

# B-14. Consolidated proposed test matrix (area B)

**Base layer**

- [ ] Applying a static theme replaces a live one completely, and vice versa, with no leftover iframe or image layer.
- [ ] The base layer persists across reloads for a signed-in person and across panel switches for everyone.
- [ ] A removed or failed base layer falls back to a defined default and says so once.
- [ ] The base layer never blocks the timer, the dock, or a panel's controls.

**Live layer**

- [ ] The video loops for at least 30 minutes without an end card.
- [ ] It starts muted every time, and the audio prompt appears only when the theme has audio.
- [ ] The prompt's answer is remembered per theme.
- [ ] Backgrounded tabs pause playback and resume without restarting.
- [ ] A private or deleted video is detected and the card is marked unavailable.

**Budget**

- [ ] The 45-minute allowance is announced before it starts being spent.
- [ ] The countdown matches actual playback seconds within a minute.
- [ ] Hitting zero stops the background with an explanation and an upgrade path.
- [ ] The allowance resets at local midnight.

**Overlays**

- [ ] Rain and snow compose, persist across base changes, and pause when hidden.
- [ ] Reduced motion disables both.
- [ ] `Reset All` restores the exact pre-overlay state.

**Sounds**

- [ ] Eleven channels, four free, seven premium, each with an independent level.
- [ ] A locked channel explains itself before or at the click.
- [ ] The mix persists and is restored on auto-play at session start.
- [ ] The mix stops on idle and on leaving.

**Audio coexistence**

- [ ] One surface shows every audible source.
- [ ] A master mute silences all sources and restores them individually.
- [ ] Two loud sources cannot start simultaneously without a warning.

**Creator programme**

- [ ] Submission captures rights, credit and asset in one flow with a visible status.
- [ ] Removal is possible without an account, is logged, and actually removes the theme everywhere.
- [ ] Provenance is recorded for every theme and queryable.

**Accessibility**

- [ ] Every card, tile, toggle and counter has a name and a state.
- [ ] The whole panel works from the keyboard.
- [ ] Locked content announces why.
- [ ] Text over video meets contrast, with a scrim.

---

# B-15. Unknowns (this chunk)

| Item                                                   | Why unknown                                                                                                     | What would settle it                                |
| ------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| Exact count of static themes per category              | Only the `Limited Time Specials` grid and total image count were measured; per-category grids need a click each | Click each of the seven static categories and count |
| Whether a static card click also raises a prompt       | Only live cards were applied during this window                                                                 | Apply a static card and observe                     |
| `Reset All` scope                                      | Only two toggles exist in the Animations tab, but the label is broader                                          | Read the action's effect on sounds and theme        |
| Behaviour at the 45-minute ceiling                     | Budget was observed counting down from 45, never reaching zero                                                  | A 45-minute session, or the vendor's docs           |
| Custom upload mechanics (formats, limits, library)     | Behind the premium gate; no file input rendered                                                                 | A premium session                                   |
| Whether Pro or only Unlimited includes custom uploads  | Pricing copy is ambiguous (B-12)                                                                                | A premium session, or a vendor doc                  |
| Sound loop assets and their provenance                 | Not exposed in the DOM; audio is streamed                                                                       | Network inspection, or vendor docs                  |
| Whether `+ Contribute Themes` opens a form or an email | The link was present but not followed to a form                                                                 | Follow it and read the destination                  |
| Ads behaviour while a live theme runs                  | Only the `Remove Ads` control and the promo band were seen                                                      | A free signed-in session over time                  |

Nothing here was refused by the vendor; every unknown is a gate or a click I did not spend in
this window.

---

# B-16. Source ledger

Observed live, 29 Nov 2026, logged-out Chrome at 1280x720:

- https://www.wonderspace.app/track — Theme panel (both tabs, sections, categories, cards, hover card), Ambience panel (Sounds and Animations), the Custom upsell dialog, the audio prompts, the resolution toast, the `45 Mins` pill, the dock
- https://www.wonderspace.app/share/ERG5DPp72VA — shared live theme applied on load; YouTube embed parameters; caption overlay; audio toast
- https://www.wonderspace.app/creator/submit — contributor benefits copy
- https://www.wonderspace.app/creator/request_removal — takedown procedure
- https://www.wonderspace.app/pricing — tier feature lists and billing toggles
- https://www.wonderspace.app/gallery — returns `WonderSpace - Invalid Link` (no such route)
- https://www.wonderspace.app/sitemap.xml — confirms `/themes`, `/ambience`, `/creator/submit`, `/creator/request_removal` as real routes

Vendor-dated posts used in this chunk:

- https://wonderspace.beehiiv.com/p/new-live-themes — 19 Jun 2024 — three live themes with `/share/` links; Totoro, Danjin, Blue Sphere
- https://wonderspace.beehiiv.com/p/new-live-theme-drops-v25210 — 24 Jun 2024 — Games category introduced; four live themes with share links; rights disclaimer
- https://wonderspace.beehiiv.com/p/new-notification-system-themes — 3 Jul 2024 — drop targeted Chill, Pet and Anime; rights disclaimer
- https://wonderspace.beehiiv.com/p/bug-fixes-new-live-theme-drops-v25213 — 9 Jul 2024 — themes listed under "exclusive" for a limited time _and_ under "anime"/"chill"; rights disclaimer
- https://wonderspace.beehiiv.com/p/favorite-productivity-space-summer — 19 Jul 2024 — Pokémon, Frieren, Ghibli, Star Wars live themes
- https://wonderspace.beehiiv.com/p/no-tricks-just-treats-study-smarter-with-these-learning-hacks — 9 Oct 2024 — seven Halloween live themes
- https://wonderspace.beehiiv.com/p/new-todo-ui-for-mobile-christmas-backgrounds-v3-0-3 — 18 Dec 2024 — 20 Christmas backgrounds (12 free + 8 exclusive); card-like minimalist style; rights disclaimer
- https://wonderspace.beehiiv.com/p/update-enhanced-minimalist-themes-and-customizable-track-timer-display-options-v3-2-0 — 16 Mar 2025 — 10 minimalist themes free, located at Background Menu > Static Themes > Exclusive
- https://wonderspace.beehiiv.com/p/oh-damn-i-forgot-to-stop-my-focus-timer — 20 Jun 2025 — seasonal curation refresh of backgrounds

End of chunk 02.
