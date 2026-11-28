# 99. Traceability index

Generated from the spec files by counting entry ids and checkbox states. It describes the files as committed, and it carries no claims about other products. Baseline marks: `[x]` exists in the repo, `[~]` partial, `[ ]` not built. `[unverified]` marks entries with no research backing.

| File                                                                | Lines | Entry ids | [x] | [~] |  [ ] | unverified | Id prefixes                           |
| ------------------------------------------------------------------- | ----: | --------: | --: | --: | ---: | ---------: | ------------------------------------- |
| `02-editor-blocks/01-block-model.md`                                |   213 |        10 |   0 |   0 |   57 |          0 | BLK 10                                |
| `02-editor-blocks/02-rich-text-and-inline.md`                       |   205 |        10 |   0 |   0 |   52 |          0 | BLK 10                                |
| `02-editor-blocks/03-editing-mechanics.md`                          |   195 |        10 |   0 |   0 |   49 |          0 | BLK 10                                |
| `02-editor-blocks/04-block-types.md`                                |   477 |        29 |   0 |   0 |  123 |          0 | BLK 29                                |
| `03-databases/01-database-core.md`                                  |   146 |         7 |   0 |   0 |   36 |          0 | DBS 7                                 |
| `03-databases/02-property-types.md`                                 |   228 |        15 |   0 |   0 |   60 |          0 | DBS 15                                |
| `03-databases/03-views.md`                                          |   265 |        15 |   0 |   0 |   75 |          0 | DBS 15                                |
| `03-databases/04-formulas-and-calculations.md`                      |   121 |         8 |   0 |   0 |   32 |          0 | DBS 8                                 |
| `03-databases/05-database-extras.md`                                |    94 |         7 |   0 |   0 |   27 |          0 | DBS 7                                 |
| `03-databases/06-formula-function-reference.md`                     |   534 |        90 |   0 |   0 |   90 |          0 | FN 90                                 |
| `04-pages-workspace/01-pages-and-tree.md`                           |   340 |        20 |   0 |   0 |   95 |          0 | PGS 20                                |
| `04-pages-workspace/02-search-tags-navigation.md`                   |   152 |         8 |   0 |   2 |   38 |          0 | PGS 8                                 |
| `04-pages-workspace/03-tasks-and-planner-links.md`                  |   102 |         6 |   0 |   0 |   27 |          0 | TSK 6                                 |
| `05-linking-knowledge/01-links-graph-canvas.md`                     |   277 |        16 |   0 |   0 |   72 |          0 | KNW 16                                |
| `06-page-designer/01-layout-and-widgets.md`                         |   313 |        19 |   0 |   0 |   91 |          0 | DSG 19                                |
| `07-design-marketplace/01-design-systems.md`                        |   291 |        15 |   0 |   0 |   75 |          0 | MKT 15                                |
| `08-ambient-focus/01-ambient-focus-space.md`                        |   348 |        19 |   0 |   0 |   90 |          0 | AMB 19                                |
| `08-ambient-focus/02-stats-and-journal.md`                          |    73 |         4 |   0 |   0 |   18 |          0 | STS 4                                 |
| `09-collab-sync-ai/01-collaboration-and-comments.md`                |   118 |         6 |   0 |   0 |   30 |          0 | COL 6                                 |
| `09-collab-sync-ai/02-ai-assistant.md`                              |   144 |         7 |   0 |   0 |   36 |          0 | COL 7                                 |
| `10-learning-integration/01-notes-to-learning.md`                   |   121 |         8 |   0 |   0 |   35 |          0 | LRN 8                                 |
| `10-learning-integration/02-scheduling-comparison.md`               |   138 |         8 |   4 |   1 |   26 |          0 | SCH 8                                 |
| `10-learning-integration/03-import-tts-card-stats.md`               |    59 |        27 |   3 |   1 |   13 |          2 | CST 8, IMP 12, TTS 7                  |
| `11-permissions-security/01-roles-sharing-privacy.md`               |   130 |        37 |   7 |   4 |   46 |          9 | PRM 37                                |
| `12-history-sync/01-history-trash-sync.md`                          |   143 |        49 |   7 |   5 |   33 |          8 | HIS 49                                |
| `13-settings-i18n/01-settings-rtl-arabic-calendars.md`              |   113 |        41 |   4 |   5 |   31 |          9 | ACC 10, ARB 6, CAL 6, LAN 7, SET 12   |
| `14-forms-sites-automations/01-forms-publishing-automations-api.md` |   105 |        55 |   7 |   2 |   21 |         10 | API 12, AUT 13, FRM 12, INT 6, PUB 12 |
| `15-plans-admin-export/01-plan-limits-admin-export.md`              |    40 |        20 |   0 |   0 |    9 |          3 | ADM 6, EXP 7, PLN 7                   |
| **Total**                                                           |  5485 |       566 |  32 |  20 | 1387 |         41 |                                       |

Note: files 02 to 10.2 state the repo baseline once in prose at the top (see `01-existing-baseline.md`), so their checkboxes are all unchecked acceptance criteria and the [x] and [~] columns read 0 for them. Files 10.3 and later mark each entry against the repo.

## Dependencies between areas

Written by hand from the entries themselves.

- PRM (11) is the base for every shared surface: PUB and FRM (14) need PRM-013, PRM-033 and PRM-081. EXP (15) needs PRM-003 and HIS-051.
- HIS (12) sync decisions (HIS-031) must land before COL (09) real-time collaboration, and before any server-side AUT run.
- LAN, ARB and CAL (13) feed search (PGS-040..054), stats (STS), the weekly report and typed answer checking (ARB-003).
- IMP and CST (10.3) depend on SCH (10.2) and on the CAL-004 day boundary.
- PLN (15) limits are read by AUT-007, API-022 and PRM-005.
- INT-005 and PRM-070 depend on the pinned-fetch host policy in `share-channels/host-policy.ts`.
