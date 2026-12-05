# Learning Hub research: Gap 3 chunk 1 — Locale settings, RTL and Arabic support across corpus products

Area: gap 3 (settings/preferences, RTL, Arabic, Hijri, week-start, search folding, mixed-direction editing). Sources are official pages of corpus products only; no product expansion. Self-contained; numbering starts at 1.
Claim tags: [V] source-verified, [D] dated/version-bound, [I] inferred, [U] unknown.

## 1. Provenance and source state

- Primary sources: official Notion Help, Notion Calendar Help, Obsidian Help, Obsidian Developer Documentation, Logseq docs repo (commit-pinned raw), Anytype tech docs, Anytype official GitHub repo issue, Khan Academy Help Center, Busuu Help Center, plus the already-pinned Anki Manual and already-fetched Readwise Reader docs from earlier chunks. Hosted pages: no version pin available; retrieved 2026-11-29. Logseq pages are commit-pinned raw files (immutable). Anki Manual is commit-pinned (immutable). [V][D]
- Measured fetch times (wall clock, `date`, EET = UTC+2, 2026-11-29): batch 1 (3 Logseq raw pages, Obsidian help language page, Obsidian RTL dev doc): 01:13:40.089–01:13:42.058 (1.97 s, 5 pages). Batch 2 (Notion language, Notion Calendar settings, Anytype l10n, Anytype issue): 01:13:48.277–01:13:48.827 (0.55 s, 4 pages). Batch 3 (2 Khan, 2 Busuu): 01:13:53.582–01:13:54.108 (0.53 s, 4 pages). [V]
- Duolingo: no official help-center article on changing the interface language was found in the pages checked (only a blog post suggesting changing the phone's language for practice). Not treated as evidence either way.

## 2. What the corpus documents

### 2.1 Notion (official help, retrieved 2026-11-29)

- UI language list of 22 including Arabic and Hebrew. Setting the display language to Arabic or Hebrew mirrors the interface on desktop and mobile. [V — change-your-language]
- Auto-detection of language direction in most text-based blocks, with simple tables as the documented exception. Manual block-level text direction override via the block menu. An "Always show direction controls" toggle shows the controls even in an LTR interface. [V]
- Mobile app language follows the system language ranking, not the in-app setting. [V]
- Notion Calendar (separate app): "Start week on" day choice, time format, week numbers/weekends display, and a prompt to change time zone when the user is in a different location. [V — notion-calendar-settings]

### 2.2 Obsidian (official help + developer docs)

- Interface translated by volunteers, changeable in Settings → General; changing the interface language requires an app restart. [V — obsidian.md/help/language, RTL dev doc]
- RTL support reworked in Obsidian 1.6: selecting an RTL interface language mirrors the UI (`.mod-rtl` on `body`, `lang` on `html`); the editor detects each line's direction from its first strongly directional character and sets `dir` per line; reading mode uses `dir="auto"` per block; a default editor direction setting exists; icons are auto-mirrored in RTL mode; a `--direction` CSS variable (1 / -1) supports horizontal calculations; `unicode-bidi: plaintext` is used for single-line UI elements like file names and tooltips. [V — docs.obsidian.md RTL page; D — "New in Obsidian 1.6"]

### 2.3 Logseq (commit-pinned docs)

- The language setting page lists 10 supported UI languages: English, French, German, Simplified and Traditional Chinese, Afrikaans, Spanish, Norwegian, Portuguese, Russian. Arabic is not in the documented list at this commit. An Internationalization page is cross-referenced. [V — setting___language.md at db1d242; D]
- Accent/diacritic folding in search is already covered in Logseq chunk 3 (config option); not re-documented here. Whether it normalizes Arabic-specific orthography (alef variants, taa marbuta) is not stated in the pages fetched. [U]

### 2.4 Anytype (official tech docs + official repo)

- The localization overview states: "Currently, the app does not support right-to-left languages, so we didn't make them available for translation." [V — tech.anytype.io/l10n/overview, source-stated]
- The official client's GitHub repo carries open enhancement issue #757 (created 2024-06-06, still open at last update 2025-04-17) requesting automatic RTL detection, suggesting first-character heuristics or a block-level manual switch. [V — issue state; D]

### 2.5 Anki (commit-pinned manual)

- Per-field "Reverse text direction" option for studying RTL languages (Arabic, Hebrew named); documented as controlling editing only — correct display during review requires adjusting the card template. The template styling docs carry a "Right To Left Text" section. [V — editing.md, templates/styling.md at pin 5e42c2c]

### 2.6 Readwise Reader (official docs, fetched earlier, never chunked)

- Per-document text direction: LTR by default; web command palette "Change text direction to RTL"; mobile via Appearance → More style options → Text direction. [V — reader docs faqs/appearance, retrieved 2026-11-29]

### 2.7 Khan Academy (official help, article updated 2026-07-16)

- Four-tier localization maturity model: Full sites (localized platform, large translated corpus), Demo sites (fully featured, subset translated), Preview sites (partial content/features), Lite sites (temporary video-only pages). Arabic (العربية) is a Lite site; Hebrew, Persian and Dari are also Lite; Urdu is a Full site with mobile-app availability. [V — languages article; D]
- Language access mechanics: account-level primary-language setting; Android in-app language setting; iOS follows the device's language and Preferred Language Order, falling back to English. [V — access article; updated 2025-06-23; D]

### 2.8 Busuu (official help, articles updated 2023)

- 15 interface languages including Arabic; some courses are not available in all interface languages; an app restart may be needed after switching. [V — interface language article]
- Per-script typing guidance: on-screen extra keys for accents on web, tap-and-hold accented forms in the app, and OS-level keyboard setup instructions per script (Arabic named among them). [V — typing article]

### 2.9 Hijri calendars

- Not found in the first-party docs fetched for any corpus product (Notion Calendar settings, Logseq journal formats, Anytype date links checked; all Gregorian). Logseq's 14 journal title formats (chunk 3) are all Gregorian. [V — pages fetched]
- The official Obsidian community-plugin directory lists third-party plugins covering non-Gregorian calendars (Persian Calendar, Salah and Hijri Times, a hijri daily-note plugin repo), i.e. the gap is covered by the plugin ecosystem, not first-party. [V — community.obsidian.md listings]

## 3. Proposed Learning Hub design (proposal, not source documentation)

Per-capability data-model hints. All of section 3 is proposal.

- Direction at three independent layers: UI mirroring (follows UI language), default editor direction (setting), and per-block/per-line auto-detection with manual override — Notion and Obsidian both document this layering; a per-document toggle (Reader) is the lighter variant. [I — informed by 2.1, 2.2, 2.6]
- Auto-detection by first strongly directional character per line, with `dir="auto"` for rendered output, and an explicit documented exception list (Notion documents simple tables as an exception). [I — informed by 2.1, 2.2]
- Localization maturity tiers (Khan's Full/Demo/Preview/Lite) as an honest per-language capability model instead of a binary "supported" flag, including which features each tier carries. [I — informed by 2.7]
- RTL editing state separated from rendering (Anki's edit-only field flag vs template-side display) shows the failure mode to avoid: direction should be content metadata, not an editing-mode toggle. [I — informed by 2.5]
- Calendar preferences as first-class settings: week-start day, time format, weekend visibility, timezone-change prompt. [I — informed by 2.1]
- Hijri calendar support is unclaimed first-party territory across the corpus; the Obsidian plugin ecosystem shows the demand. A journal/date system that pluggable calendar eras would cover it. [I — informed by 2.9]
- Arabic search normalization (alef/hamza variants, taa marbuta, diacritic stripping) is not documented by any fetched page; Logseq's accent folding is the nearest covered mechanic. Treat as open. [U]

## 4. Acceptance checks (proposed tests only)

- [ ] Setting the UI language to Arabic mirrors the interface; content direction is independent of UI language. (Tests 2.1, 2.2)
- [ ] A line beginning with an Arabic character auto-renders RTL; a manual block-level override persists; the documented exception surfaces are listed. (Tests 2.1, 2.2)
- [ ] An RTL toggle exists at document level and as an app default. (Tests 2.2, 2.6)
- [ ] Week-start day, time format, and timezone-change prompt are user settings. (Tests 2.1)
- [ ] Each shipped language carries a declared capability tier (which features are translated). (Tests 2.7)
- [ ] Search treats alef variants (أ إ آ ا) and taa marbuta/haa as equivalent; if unimplemented, the limitation is documented. (Tests 2.3, open in 3)

## 5. Overlap with already delivered chunks

Duplicates listed, not assumed absent:

- Logseq accent folding in search: owned by Logseq chunk 3; referenced, not re-documented.
- Logseq journal title formats: owned by Logseq chunk 3; referenced only for the all-Gregorian finding.
- Obsidian chunks (other worker's index: links, canvas, plugins, graph, sync, properties, bases, search, daily notes, publish, editing syntax): no language/RTL area among them, so 2.2 is new; the Obsidian community-plugin Hijri finding complements, not duplicates, the Obsidian plugins chunk (first-party plugin system mechanics).
- Notion chunks (databases, blocks, templates, sharing, API): no language/calendar-settings area; 2.1 is new.
- Anki chunks 1-3: the RTL field option and template styling section were not part of those chunks (editing.md was fetched for other mechanics); new here.
- Duolingo chunk 1: no locale mechanics there; Duolingo's not-found note is recorded in section 1.

Distinct content in this chunk: Notion's mirrored Arabic/Hebrew UI with block-direction auto-detection and always-on controls, Obsidian 1.6 RTL architecture (per-line detection, icon mirroring, --direction), Logseq's documented 10-language list, Anytype's source-stated no-RTL status plus open issue, Anki's edit-vs-review direction split, Reader's per-document RTL toggle, Khan's four-tier localization model with Arabic at Lite, Busuu's 15-language list with per-course availability, the first-party Hijri gap with plugin-ecosystem coverage.

## 6. Source ledger (exact URLs)

No version pin available; retrieved 2026-11-29, unless noted:

1. https://www.notion.com/help/change-your-language
2. https://www.notion.com/help/notion-calendar-settings
3. https://obsidian.md/help/language
4. https://docs.obsidian.md/Plugins/User+interface/Right-to-left
5. https://raw.githubusercontent.com/logseq/docs/db1d242dfb09b56013bfd8c16d55fba0788c48de/pages/setting___language.md (commit-pinned, immutable)
6. https://tech.anytype.io/l10n/overview
7. https://github.com/anyproto/anytype-ts/issues/757 (issue state as retrieved)
8. https://support.khanacademy.org/hc/en-us/articles/226457308-What-languages-is-Khan-Academy-available-in (updated 2026-07-16)
9. https://support.khanacademy.org/hc/en-us/articles/204707160-How-can-I-access-Khan-Academy-in-languages-other-than-English (updated 2025-06-23)
10. https://help.busuu.com/hc/en-us/articles/15966588705169-Can-I-change-the-interface-language (updated 2023-12-13)
11. https://help.busuu.com/hc/en-us/articles/16252455894033-How-can-I-type-in-a-different-language-alphabet (updated 2023-10-04)
12. Anki Manual `editing.md`, `templates/styling.md`, commit-pinned at https://github.com/ankitects/anki-manual/tree/5e42c2c4bfc6ef3af87a995920137c8d4ca6771e
13. Readwise Reader docs appearance FAQ via https://docs.readwise.io/reader/llms.txt (retrieved 2026-11-29)
14. https://community.obsidian.md/plugins/salah-hijri-times (third-party plugin listing, official directory)
