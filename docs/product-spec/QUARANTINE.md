# Quarantine and provisional ledger

Updated 2026-11-29. Quarantined files are held from credit and reuse because the source terms may restrict automated or systematic retrieval, or access was not cleared. Provenance is kept and nothing is deleted. No factual falsity is implied. No further automated retrieval from these domains. Counts of quarantined material are reported separately from credited totals.

## Quarantined families (no credit, no reuse, not cited as support)

| Family                                 | Reason                                                                                                       | Files (under `research/quarantine/`)                                                                                                                                                                                              |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Discourse                              | meta.discourse.org terms restrict automated forum access, earlier fetches predated the check                 | `discourse-moderation-inventory-01.md`, `discourse-spam-abuse-inventory-05.md`, `synthesis-support-cross-product-zero-credit.md`, `support-lane-index-zero-credit.md` (dependent)                                                 |
| Zotero, Elsevier, Mendeley (citations) | Zotero terms 6(h) and Elsevier terms may restrict automated or systematic retrieval. Scrivener terms unknown | `citations-writing-inventory.md`, `citations-deep-dive-inventory.md`                                                                                                                                                              |
| Khan                                   | help terms reportedly restrict scraping and bots                                                             | `khan-inventory-01-mastery-progress.md`. Partial: Khan sections inside `gap7-platform-accessibility-performance.md`, `onboarding-inventory-01.md`, `coursera-edx-inventory-01-progress-certificates.md` (banner added, not split) |
| Duolingo                               | access-compliance hold                                                                                       | `duolingo-gamification-inventory-g2.md`. Partial: Duolingo sections inside `onboarding-inventory-01.md`                                                                                                                           |
| Goodnotes                              | access-compliance hold                                                                                       | `goodnotes-inventory-01-ink-ocr-audio-pdf.md`                                                                                                                                                                                     |

## Flagged provisional (still credited, flagged, no new fetching)

| Family                                                                    | Note                                                                                                                                                                                                                           |
| ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Zendesk                                                                   | robots and terms review found no prohibition, which is not permission. New fetching paused. Files: `zendesk-inventory-02-states-sla.md`, `zendesk-inventory-03-automation-routing-kb.md`, `zendesk-inventory-06-views-csat.md` |
| Planning: Sunsama, Motion, Notion Calendar, Google Calendar, Calendar API | corrected copies, license unknown where not established, terms limited-use only                                                                                                                                                |
| Coda                                                                      | help paused, unresolved, nothing credited                                                                                                                                                                                      |
| Nagwa, Almaany                                                            | terms restrict automated access, no collection                                                                                                                                                                                 |
| Notability, OneNote                                                       | not named in a hold, listed here because they sit in the same ink lane as Goodnotes. Review pending                                                                                                                            |
| Things (Cultured Code)                                                    | Things Cloud scraping clause. Quarantined, see above                                                                                                                                                                           |
| Readwise                                                                  | hold, quarantined                                                                                                                                                                                                              | files named readwise in `research/quarantine/` |

## Effect on our own spec

Own-spec entries stand on mechanisms described in our own words. Behavior-level ideas are fine. Entries whose "Sources" line points to a quarantined file say so and take no credit from it: `18-reading-annotation-ink/01-ink-audio-pdf.md` (Goodnotes), `08-ambient-focus/02-stats-and-journal.md` (Khan reference), `16-mobile-native-accessibility/01-accessibility-platform.md` (Khan references removed).
Asana, Linear, draw.io: never delivered, nothing credited. Ledgers: research/access-ledger/ (zero credit).

## Held, not credited (undelivered or on hold)

Microsoft To Do, Asana, draw.io, citations chunk 51, Lokalise (5 pages). Nothing from these is credited or reused. Release only on Ag's word. Ten access ledgers from bro are in `research/access-ledger/` (zero credit, evidence of retrieval and not permission), plus one proposed-only decomposition sample.

## Counts (raw lines, markdown under docs/product-spec)

Own spec 7270. Credited research 27156 (of which flagged provisional about 1900). Idea proposals 4618 (separate). Quarantined 2067 (no credit). Access ledgers 2389 (zero credit). Distinct full-template entries 388.

## Partial Things sections (isolate, keep unrelated Todoist and TickTick evidence)

Things-derived cells are quarantined, the rest stays credited. Quarantined: `coverage-map-tasks-v2-zero-credit.md` (all Things cells, lines 3, 8, 9, 11, 12, 13, 15 per bro list); Things dedup citations in the Todoist and TickTick analytics/admin files (3 and 2 lines, citations only); Microsoft To Do file (held, 4 Things lines, file undelivered). Ledger sections about culturedcode.com are kept as provenance. Full list: `research/access-ledger/things-quarantine-dependency-list.md`. No redaction has been done in place yet. No comparison fact from Things may be used in the spec.

## Readwise and Google isolation

Readwise-dependent sections of mixed files (capture-i18n and similar) are quarantined, independent sections stay credited, no in-place redaction yet. Keep 124 stays flagged provisional. Full list: `research/access-ledger/readwise-google-dependency-list.md`. Earlier Readwise files are already in `research/quarantine/`.

Notesnook: quarantined (nothing held in research/). Vault artifact: held, not credited. Bitwarden: paused, nothing credited.

Things-isolated replacements are now in research/ (coverage map, Todoist 04, TickTick 05, coverage audit). Quarantined cells are marker-replaced, so those files are credited again outside the markers.

## Flagged provisional: Apple and Android developer docs

Apple-sourced portions of the local discovery, platform and secret-storage chunks (developer.apple.com fetched without a terms check) and Android developer docs (android-platform-07 and related) are flagged provisional: credited, no new fetching, terms review pending. Apple platform127 is held and undelivered, nothing credited.
