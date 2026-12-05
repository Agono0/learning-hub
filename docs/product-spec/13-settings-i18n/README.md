# 13 Settings and i18n

**This folder is generated.** It is spec batch 1 output (commit 026c3f7, "docs: product spec batch 1 (#331)", 2026-11-30), not a baselined backlog. The old README said "1,955 spec files, 235,740 lines and 9,843 detailed entries"; those entries were five template entries per topic, and counting their `[ ]` boxes read as 9,694 unbuilt items. 99 of the 9,853 entries name a repository path.

## What is here

| part | files | entries | what it is |
| --- | --- | --- | --- |
| hand-written spec | 21 (`01`-`21`) | 170 | real entries: rules, data, routes, repo paths, re-checked baseline marks |
| generated topic stubs | 1934 | 3709 (from 9683) | one topic per setting-shaped idea, five template entries each, four of them stock |
| `00-standard-behaviors.md` | 1 | 4 | the stock behaviors the generator repeated in every file |
| `manifest.json` | 1 | 1934 topics + 170 entries | the countable form of both parts |

The collapse removed 5974 stock sub-entries and kept 3709 entries; the folder went from 235813 lines to 100505.

## How it was generated

- One commit added the whole generated part: `026c3f7`, 2026-11-30. Only seven commits touch this path.
- 1,952 files carried "repo checked at commit X" across 129 SHAs: 212 at `37105ab`, then 110 pins with exactly 15 files each and 18 with five. A script looped 15 topics per batch and pinned whatever `HEAD` was.
- The text repeats: 48,982 numbered rule lines, 9,035 distinct, the top fifteen covering about 30,000 ("3. Tests cover each, tested." 4,844 times). 317 distinct `Sources:` lines for 9,853 entries. The `Arabic and RTL:` field is five stock sentences in 8,800 of 9,852 cases.
- `scripts/spec-status-census.py` classifies the folder as 35 reachable pages, 9 unproven, 0 absent and 1,912 unspecified - pages that promise nothing checkable. Its count of unfinished work here is 9.

## The manifest

One row per generated topic:

```json
{"id": "appearance.map-zoom-control-style", "file": "1234-map-zoom-control-style.md",
 "topic": "Map zoom control style", "group": "Interface", "section": "appearance",
 "type": "enum", "default": null, "scope": "device",
 "coverage": null, "disposition": "review", "reason": "decorative surface: whether it is a preference is a product call"}
```

`type`, `default` and `scope` are proposals from the entry's own text; `default` is null wherever the entry never states one. `coverage` is a token match against the settings registry, the `settings.*` catalog keys, the settings routes and the section components.

### Rubric

A setting is accepted only when a person would change it twice a year; everything else is a fixed default or a design decision.

| disposition | count | meaning |
| --- | --- | --- |
| drop | 954 | internal or developer surface |
| copy | 343 | catalog string, not a setting |
| merge | 298 | covered by an existing setting or a sibling topic |
| accept | 213 | a person would change it twice a year |
| aggregate | 112 | page-level topic that restates its members |
| engine | 14 | i18n behavior: code, not a preference |

### Sections the topics propose

| registry section | topics |
| --- | --- |
| appearance | 1380 |
| advanced | 230 |
| study | 149 |
| language | 118 |
| notifications | 30 |
| privacy | 22 |
| account | 5 |

## The hand-written part

170 entries in 21 files, re-checked against the tree at `68a0b66a`:

| mark | entries |
| --- | --- |
| [~] | 89 |
| [ ] | 59 |
| [x] | 22 |

No mark was raised to [x]: existence is not proof. A [ ] became [~] only where a cited module now exists, or where a file of the same name moved to another package. The previous marks were checked at `37105ab`; the settings registry, the routed sections, settings search and section reset have landed since, so the cited paths exist even where the entry's own behavior is still unproven.

## What the work actually is

- **213 accepted settings.** Each is one registry declaration in `packages/core/src/settings/`, three or four catalog keys in English and Arabic, and a test. The registry renders rows itself, so no page work per setting.
- **14 i18n behaviors.** Code, not settings: matching, collation, numeral conversion, mixed-direction isolation, folding. `packages/core/src/i18n/` already has `normalize.ts`, `collation.ts`, `isolate.ts`, `direction-rules.ts` and `arabic-text.ts` to extend.
- **343 copy rows.** Catalog strings inside another setting.
- **112 page-level topics** that restate the settings inside them.
- **0 rows need a product call** before they can be accepted or dropped; they are decorative surfaces where "would a person change this twice a year" is the whole question.
- **298 rows merge** into an existing setting or a sibling topic.

## Regenerating

`python3 scripts/spec-13-manifest.py --write` rewrites the manifest, the standard-behaviors page and the headers from the files themselves. It is deterministic: the same tree gives the same output.
