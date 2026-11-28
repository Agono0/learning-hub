# Wonderspace — Chunk 03: Audio and Music

Docs-only research for the Learning Hub feature spec. Area: the Music panel, its two providers
(Spotify and SoundCloud), the curated playlist library, the right-rail player widget, the custom
playlist field, and the content operations behind the library.

Assembly notes for this chunk:

- Covers area C (Audio and Music). Section ids are C-01 … C-13.
- Overlap boundaries: chunk 02 §B-08 owns the ambient sound-effect mixer and §B-09 owns "which
  sources can be audible at once" including the Spotify widget's presence in that stack. This
  chunk owns the music library and player themselves and does not repeat the mixing argument.
- Chunk 01 §6.1 quotes the focus-mode coach mark that points at the ambience panel; irrelevant
  here.
- No repository, branch, PR or implementation-status claim. Acceptance checks are proposed tests.

## Evidence conventions

| Tag                | Meaning                                                                           |
| ------------------ | --------------------------------------------------------------------------------- |
| `[OBS 2026-11-29]` | Observed live, logged-out Chrome, 1280x720, 29 Nov 2026. Quoted strings verbatim. |
| `[DOC <date>]`     | Vendor-published, dated.                                                          |
| `[INF]`            | Inferred design idea or data-model hint. Proposal only.                           |
| `[UNK]`            | Unknown or inaccessible; reason given.                                            |

---

# C-01. Two providers, one panel

## C-01.1 The panel frame

**Behavior/UX** `[OBS 2026-11-29]` — The Music dock item opens a wide panel with a two-tab
switch at the top-right: `Spotify` and `Soundcloud` (note the inconsistent capitalisation:
`Spotify` is capitalised correctly, `Soundcloud` is not — the vendor's own brand is
`SoundCloud`, as the right-rail player title shows). Each tab carries a small provider icon.
A `×` close control sits at the top-left.

Left of the content sits a vertical rail of four icon controls, 16x16 glyphs in 36px-tall hit
boxes at x≈271, y≈98 / 134 / 169 / 205: a heart, a bookmark, a gem, and a plus in a circle.

The panel's content is a media library: a large featured banner, then a three-column grid of
playlist cards, and a `Feedback` text link pinned at the bottom-left.

**Testable detail** `[OBS 2026-11-29]`

- Two tabs, not a dropdown; the inactive tab is a plain state, the active one is filled.
- The rail is fixed while the grid scrolls.
- `Feedback` sits outside the grid, at panel bottom-left, and points at
  `https://forms.gle/Ybu18SEYEQJevf4o6` (a Google Form).
- The panel is the same overlay shell as the Theme panel (wide, centred, internal scroll), so
  panel chrome is shared across the product even though content differs completely.

**Acceptance checks (proposed tests)**

- [ ] Provider tabs are exposed as tabs with `aria-selected`, not as plain text spans (the observed build uses spans).
- [ ] Switching provider keeps each provider's scroll position and selection.
- [ ] The rail controls have accessible names that state what they filter.
- [ ] The panel is fully keyboard-operable: tabs, rail, cards, player.
- [ ] Provider names are spelled the way the provider spells them.
- [ ] `Feedback` opens in a new context and does not lose the person's session.

**Data-model hint (proposal)** `[INF]` — `MusicProvider { id:'spotify'|'soundcloud', label, embedBase, supportsCustomUrl }`
and `Playlist { id, provider, title, description, artworkUrl, featured:boolean, premium:boolean, embedRef }`.
Provider is an attribute of a playlist, not a separate schema per provider — the two libraries
differ in size and copy, not in shape.

---

# C-02. The Spotify library

## C-02.1 The featured banner

**Behavior/UX** `[OBS 2026-11-29]` — The top of the Spotify tab is a full-width banner
(roughly 730x210 at 1280px) with a wide illustration, the word `FEATURING` in small caps, the
playlist title `Late Night Lofi` in large type, the byline `by WonderSpace`, and a small `WS`
logo badge in the lower right. The artwork is a dusk cityscape with a tower.

**Testable detail** `[OBS 2026-11-29]`

- The banner is editorial, not the same as the grid card for the same playlist: the card title
  is `Late night lofi 🎷` while the banner says `Late Night Lofi` with no emoji. Title casing
  and the emoji differ between the two placements of the same item.
- The byline is the studio name, not the artist.
- The `WS` badge is a brand mark inside the artwork, not a UI element.

**Acceptance checks (proposed tests)**

- [ ] A featured playlist is a flag on the playlist record, not a duplicate record with different copy.
- [ ] If the banner and the card show the same item, they show the same title, or the difference is deliberate and stored as separate fields (`displayTitle` vs `bannerTitle`).
- [ ] The banner degrades to a text header if artwork fails.
- [ ] The banner is a control (it opens or plays the playlist) or it is clearly not one; the observed build gives it no accessible role.

**Data-model hint (proposal)** `[INF]` — `FeaturedSlot { playlistId, bannerTitle?, bannerArtUrl, startsAt?, endsAt? }`
so a feature can rotate without touching the playlist row.

## C-02.2 The playlist grid and its copy

**Behavior/UX** `[OBS 2026-11-29]` — Nine curated Spotify playlists, each a card with square
artwork, a title that ends in an emoji, and a one-line description beneath. Verbatim, in grid
order:

| Title                      | Description                                    |
| -------------------------- | ---------------------------------------------- |
| `Late night lofi 🎷`       | `Made for revision and work`                   |
| `Kdrama OSTs 🎴`           | `Saranghaeyo 🫰`                               |
| `Japanese Chill Core 🍵`   | `🤖`                                           |
| `Dark Academia ✒️`         | `The Subtleties of Life`                       |
| `C-POP 🎤`                 | `Karaoke anyone?`                              |
| `Chill Work & Study ☕`    | `Best served in solitude on chill nights`      |
| `Calm Tides 🌚`            | `Emo Songs. Yes.`                              |
| `Christmas Study Music ❄️` | `Soft christmas instrumentals`                 |
| `Christmas Sing Along 🎅`  | `Christmas classics for cold nights of solace` |

Two of the nine descriptions are a single emoji or a fragment (`🤖`), which shows the
description field is optional in spirit but rendered as an empty-looking line in practice.

**Testable detail** `[OBS 2026-11-29]`

- Emoji are part of the title string, not separate decoration, so truncation can eat them.
- Descriptions are short, lower-case, and written in a house voice ("Emo Songs. Yes.").
- The library is curated by the vendor; there is no "your playlists" section in the observed state.

**Acceptance checks (proposed tests)**

- [ ] A playlist card shows artwork, title and description, and truncates both at defined lengths without breaking emoji.
- [ ] An absent description renders nothing rather than an empty line that shifts the grid.
- [ ] Cards are equal height regardless of description length.
- [ ] Selecting a card loads that playlist in the player without a page reload, and the player and the card agree on what is playing.
- [ ] The grid is keyboard-navigable and announces the selected playlist.

## C-02.3 Provider badges on artwork

**Behavior/UX** `[OBS 2026-11-29]` — Card artwork carries a small provider or studio badge in
a corner: some show a `WS` mark, others a Spotify or SoundCloud glyph. The badge is part of the
image asset in some cases and a separate element in others `[UNK which]`.

**Acceptance checks (proposed tests)**

- [ ] Provider is indicated by a consistent element across all cards, not by whichever badge the artwork happens to contain.
- [ ] The badge is not the only indicator of provider; the tab already says it, so the badge must not contradict the tab.

---

# C-03. The SoundCloud library

## C-03.1 A much smaller set, with different copy for the same name

**Behavior/UX** `[OBS 2026-11-29]` — The SoundCloud tab holds two playlists:

| Title                | Description                         |
| -------------------- | ----------------------------------- |
| `Late night lofi 🎷` | `Made for revision and work`        |
| `Calm Tides 🌊`      | `When your mind goes swoosh swoosh` |

`Late night lofi` is identical across providers. `Calm Tides` is not: on Spotify it is
`Calm Tides 🌚` with `Emo Songs. Yes.`, on SoundCloud it is `Calm Tides 🌊` with
`When your mind goes swoosh swoosh`. Same concept name, different emoji and description.

**Testable detail** `[OBS 2026-11-29]`

- Title, emoji and description are per-provider, not shared by a cross-provider "collection" id.
- The SoundCloud set is a subset in spirit but not in data.

**Acceptance checks (proposed tests)**

- [ ] If a concept exists on both providers, the spec decides explicitly whether copy is shared or per-provider, and the data model expresses that choice.
- [ ] Switching tabs never shows a Spotify playlist under the SoundCloud tab.
- [ ] A provider with one or two items still lays out without a broken grid (the observed build leaves the row visibly short).

**Data-model hint (proposal)** `[INF]` — if the same editorial concept exists on two providers,
model `PlaylistGroup { conceptId, title, members:[{ provider, playlistId, title, description }] }`;
otherwise keep playlists independent and accept the copy divergence.

## C-03.2 The SoundCloud embed

**Behavior/UX** `[OBS 2026-11-29]` — The SoundCloud player is an iframe with this src:

```
https://w.soundcloud.com/player/?url=https%3A//api.soundcloud.com/playlists/1483444042
  &color=%23ffb86c&show_artwork=true&hide_related=false&show_comments=false&
```

`color=%23ffb86c` is the amber accent colour, matching the product's palette. `hide_related=false`
leaves SoundCloud's related tracks visible, and `show_comments=false` suppresses comments.

**Acceptance checks (proposed tests)**

- [ ] The embed colour matches the product's accent token rather than a hardcoded literal duplicated in two places.
- [ ] `hide_related` is set to the value the product actually wants; the observed `false` allows SoundCloud to surface unrelated tracks inside the workspace.
- [ ] Comments stay off.
- [ ] The iframe is sandboxed to the minimum it needs.

---

# C-04. The rail: four filters and one outbound link

## C-04.1 Observed behaviour

**Behavior/UX** `[OBS 2026-11-29]` — Four 16px glyphs in 36px hit boxes:

- **heart** (y≈98) — favourites
- **bookmark** (y≈134) — saved
- **gem** (y≈169) — premium
- **plus-circle** (y≈205) — an `<a>` to `https://forms.gle/Ybu18SEYEQJevf4o6`

Clicking heart, bookmark or gem produced no visible change to the library text in the
logged-out state: the same nine Spotify playlists remained, and no empty-state message appeared.
The plus is not a filter at all — it is the same Google Form as the `Feedback` link.

**Testable detail** `[OBS 2026-11-29]`

- Three filter-shaped controls, one navigation-shaped control, all rendered identically.
- No accessible names on any of the four (empty `aria-label`, no text).
- Filtering with no matching items produced no empty state.

**Acceptance checks (proposed tests)**

- [ ] A filter with no matches shows an empty state that names the filter and offers a way back to everything.
- [ ] Filters are mutually exclusive or composable by a stated rule, and the active filter is visible as state.
- [ ] The active filter survives a tab switch or is explicitly reset.
- [ ] A control that navigates away is visually distinct from a control that filters in place, and says where it goes.
- [ ] Every rail control has an accessible name.
- [ ] Filtering requires no account, or the gate says so.

**Data-model hint (proposal)** `[INF]` — `PlaylistFlags { favorite:boolean, saved:boolean, premium:boolean }`
per person per playlist. Favourites and bookmarks are near-synonyms in most products; the spec
should either define the difference in one sentence or drop one.

## C-04.2 The submission path

**Behavior/UX** `[OBS 2026-11-29]` — The plus-circle and the `Feedback` link both point to the
same Google Form (`forms.gle/Ybu18SEYEQJevf4o6`). So "add a playlist" and "give feedback" are
one form in the observed build, and neither is an in-product flow.

**Acceptance checks (proposed tests)**

- [ ] A person can tell from the control whether they are submitting a playlist or reporting a problem.
- [ ] Submission captures the provider and the playlist URL, not free text alone.
- [ ] The form's destination and data handling are disclosed before submission.
- [ ] Submitted playlists are reviewed before appearing; nothing user-submitted is auto-published.

---

# C-05. The right-rail player widget

## C-05.1 Anatomy

**Behavior/UX** `[OBS 2026-11-29]` — A persistent music widget sits in the right rail above the
workspace, independent of whether the Music panel is open. Observed composition, top to bottom:
a square cover thumbnail; the track or playlist title (`Late night lofi 🎷`); the artist or
channel (`WonderSpace Lofi`); a small `Preview` tag; transport controls (previous, play/pause,
next); an add-to-playlist `+`; a `…` more menu; a progress bar; a collapse chevron.

Under it sits the custom URL field (C-06).

**Testable detail** `[OBS 2026-11-29]`

- The `Preview` tag is rendered by the Spotify embed, not by the product: Spotify shows
  `Preview` when the listener is not signed in to Spotify. So the tag is a provider state
  leaking into the product UI.
- The widget's title and artist come from the currently loaded playlist, so it is a second
  view of the same state as the panel, not an independent player.
- Transport controls exist in both the widget and the panel's iframe, i.e. two sets of controls
  for one playback session.

**Acceptance checks (proposed tests)**

- [ ] One source of truth for "what is playing"; the widget and the panel never disagree.
- [ ] Exactly one set of transport controls is authoritative; duplicate controls either mirror state or are removed.
- [ ] The `Preview` limitation (Spotify signed-out previews) is explained in the product when it appears, with a way to get full playback.
- [ ] The widget can be collapsed and the collapsed state persists.
- [ ] The widget never covers the timer card, the dock, or a panel's controls at any supported width.
- [ ] Playback pauses when the tab is hidden, by a stated rule, and resumes without losing position.

**Dated context** `[DOC 2024-07-09]` — the vendor shipped "New look for Spotify widget
buttons", which confirms the widget has its own control set that has been redesigned at least
once. Any port should expect the widget, not the embed, to be the thing that gets attention.

## C-05.2 The widget is not a mini-player

`[INF]` The observed widget has no volume control and no queue. It is a status display with
transport, and the actual audio comes from the provider iframe. That is a legitimate pattern
(provider owns playback, product owns placement) but it means the product cannot implement
"lower the music when the timer ends" without provider support or its own audio graph.

**Acceptance checks (proposed tests)**

- [ ] The product states which audio behaviour it controls and which it delegates to the provider.
- [ ] Anything the product promises about volume, ducking or stopping must be implementable with the chosen integration.

---

# C-06. The custom playlist field

## C-06.1 What it accepts, and what it did

**Behavior/UX** `[OBS 2026-11-29]` — Below the widget is a text input, 243x30, with the
placeholder `Enter your own Spotify playlist/song URL (optional)`. It validates as you type:

- Typing `hello` switched its class to `is-invalid`.
- Typing `https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M` switched it to `is-valid`.
- In both cases the player iframe `src` stayed on the original playlist
  (`open.spotify.com/embed/playlist/1buR1viIOgrYIWWX4j14gL`), i.e. a valid URL did not take
  effect in the logged-out state.

`[UNK]` Whether a submit action, a login, or a plan is required for the URL to load. The field
carried the class `hideDetails`, which suggests it is a progressive-disclosure element that was
visible in this state.

**Testable detail** `[OBS 2026-11-29]`

- Validation is client-side and immediate, on the input element's class.
- The valid state accepts a playlist URL of the `open.spotify.com/playlist/<id>` shape.
- A valid URL alone does not change playback, so validation and application are separate steps.

**Acceptance checks (proposed tests)**

- [ ] Accepted URL shapes are stated in the field's helper text (playlist, album, track), not discovered by trial.
- [ ] Invalid input explains what is wrong, rather than only turning red.
- [ ] A valid URL loads that playlist, and the widget and panel both reflect it.
- [ ] A URL pointing at a private or unavailable playlist produces a specific message.
- [ ] The custom playlist persists for the person and survives reload.
- [ ] Pasting a non-Spotify URL (e.g. a SoundCloud link) is either accepted into the right provider or rejected with a pointer to the other tab.
- [ ] The field is not the only way to reach a custom playlist on mobile widths.

**Data-model hint (proposal)** `[INF]` — `CustomMusicSource { userId, provider, url, externalId, title?, addedAt, lastValidatedAt }`.
Store the parsed provider id, not the raw URL alone, so playback does not depend on string parsing at render time.

## C-06.2 Validation as a design lesson

The observed split — validate now, apply later, no explanation — is the weakest part of this
panel. A field that turns green and does nothing is worse than no field.

---

# C-07. Integration surface (exact embeds observed)

| Purpose                          | URL pattern                                                                                                                                                  |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Spotify playlist player          | `https://open.spotify.com/embed/playlist/<playlistId>?si=<token>&theme=0`                                                                                    |
| SoundCloud player                | `https://w.soundcloud.com/player/?url=https%3A//api.soundcloud.com/playlists/<id>&color=%23ffb86c&show_artwork=true&hide_related=false&show_comments=false&` |
| Playlist submission and feedback | `https://forms.gle/Ybu18SEYEQJevf4o6`                                                                                                                        |

`theme=0` on the Spotify embed selects its dark theme, which matches the workspace.

**Acceptance checks (proposed tests)**

- [ ] Embed URLs are built from configuration, not string-concatenated in components.
- [ ] The `si` tracking token is either intentional and disclosed or removed.
- [ ] Embeds are loaded lazily, only when the panel or widget is first used, so the workspace does not pay for a player a person never opens.
- [ ] A blocked embed (content blocker, privacy setting) leaves the product usable and says the player is unavailable.

---

# C-08. Content operations

**Behavior/UX** `[OBS 2026-11-29]` — The library is entirely vendor-curated. There is no
person-facing playlist creation in the observed state, no reordering, no removal. The only
person-driven inputs are the custom URL field and the Google Form.

**Dated context** `[DOC 2024-07-09]` — "New look for Spotify widget buttons" is the only
music-specific changelog entry across the vendor's dated posts, which suggests music has been
stable while themes changed constantly.

**Acceptance checks (proposed tests)**

- [ ] Curation is a first-class admin capability: create, order, feature, schedule, retire.
- [ ] A retired playlist that a person has saved is marked unavailable rather than silently replaced.
- [ ] Seasonal playlists (two of the nine are Christmas) can be scheduled in and out without a release.
- [ ] Playlist metadata (title, description, artwork) is editable without touching the provider's own data.

---

# C-09. Accessibility and quality observations (gaps, not patterns)

All `[OBS 2026-11-29]`:

- The rail's four controls have empty accessible names.
- The provider tabs are spans, not a tablist.
- The featured banner has no role and no accessible name; it is not announced.
- The `Preview` tag is provider-rendered and unexplained.
- Two sets of transport controls exist for one playback session, which confuses keyboard users about which has focus authority.
- `Soundcloud` is misspelled relative to the provider's own brand.
- A green-valid field that does nothing is a dead end with no feedback.

**Acceptance checks (proposed tests)**

- [ ] Every control in the panel and widget has a name and a state.
- [ ] The panel is operable end to end from the keyboard with a visible focus ring.
- [ ] Duplicate controls are either unified or clearly scoped ("this panel" vs "the whole workspace").
- [ ] Provider brand names are spelled correctly.
- [ ] Any validation state is accompanied by text.

---

# C-10. Data model (proposal, area C)

```
MusicProvider   { id:'spotify'|'soundcloud', label, embedBase, supportsCustomUrl }
Playlist        { id, provider, title, description, artworkUrl, embedRef, premium, active,
                  seasonal:{ startsAt?, endsAt? } }
FeaturedSlot    { playlistId, bannerTitle?, bannerArtUrl, startsAt, endsAt }
PlaylistFlags   { userId, playlistId, favorite, saved, lastPlayedAt }
CustomMusicSource { userId, provider, url, externalId, title?, addedAt, lastValidatedAt }
PlayerState     { userId, source:{ provider, playlistId? , customSourceId? }, positionSeconds, isPlaying, updatedAt }
```

Invariants:

- One `PlayerState` per person; the widget and the panel read it, neither owns it (C-05.1).
- A playlist belongs to exactly one provider; cross-provider concepts are a separate grouping if needed (C-03.1).
- Custom sources store the parsed provider id (C-06.1).
- Featured and seasonal state are time-bounded records, not boolean flags edited by hand (C-02.1, C-08).

---

# C-11. Consolidated proposed test matrix (area C)

**Panel**

- [ ] Two provider tabs, keyboard-operable, with correct `aria-selected` and correct brand spelling.
- [ ] Each tab's scroll and selection survive switching.
- [ ] The rail filters in place, shows an empty state, and is visually distinct from the outbound plus link.
- [ ] `Feedback` and the plus do not both lead to the same undifferentiated form.

**Library**

- [ ] Nine Spotify playlists and two SoundCloud playlists render as observed, with emoji intact and equal-height cards.
- [ ] Selecting a card loads that playlist in the player and updates the widget.
- [ ] A seasonal playlist disappears after its window without a release.

**Player**

- [ ] One authoritative transport; the duplicate control mirrors state or is gone.
- [ ] The `Preview` limitation is explained where it appears.
- [ ] Playback pauses on hidden tab and resumes at position.
- [ ] A blocked embed leaves the workspace usable with a stated reason.

**Custom URL**

- [ ] Valid Spotify playlist URLs load; invalid ones explain why.
- [ ] A SoundCloud URL in the Spotify field is redirected or rejected with a pointer.
- [ ] The custom playlist persists and is re-validated on load.
- [ ] No state where the field is green and nothing happens.

**Content ops**

- [ ] Create, order, feature, schedule, retire are all possible without a release.
- [ ] A retired playlist that someone saved is marked unavailable.

**Accessibility**

- [ ] Every control named, every state exposed, full keyboard path, visible focus.

---

# C-12. Unknowns (this chunk)

| Item                                                        | Why unknown                                                          | What would settle it                        |
| ----------------------------------------------------------- | -------------------------------------------------------------------- | ------------------------------------------- |
| Whether the rail filters work at all, and on what dimension | Clicking heart/bookmark/gem changed nothing visible while logged out | A signed-in session with favourites present |
| What distinguishes "favourite" from "saved"                 | No labels, no docs                                                   | Vendor docs, or a signed-in observation     |
| Whether a custom URL requires login or a plan               | Valid URL did not change playback logged out                         | Signed-in observation                       |
| Whether the custom field accepts albums and tracks          | Only a playlist URL was tested                                       | Try an album and a track URL                |
| SoundCloud library size ceiling                             | Only two items observed                                              | Vendor docs                                 |
| Whether playlists can be created by people                  | No such control observed                                             | Signed-in observation                       |
| Mobile layout of the panel and widget                       | Desktop only in this window                                          | A narrow-viewport observation               |

Every unknown is a gate or an untested branch, not a refusal. No source errored.

---

# C-13. Source ledger

Observed live, 29 Nov 2026, logged-out Chrome at 1280x720:

- https://www.wonderspace.app/track — Music panel (both tabs), playlist grid and copy, featured banner, rail controls, right-rail widget, custom URL field and its validation states
- https://www.wonderspace.app/pricing — tier lists that reference music and sounds

Vendor-dated posts used in this chunk:

- https://wonderspace.beehiiv.com/p/bug-fixes-new-live-theme-drops-v25213 — 9 Jul 2024 — "New look for Spotify widget buttons"

End of chunk 03.
