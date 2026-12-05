# Arabic review, section 5

Base 780cb00. Reviewed every key the section added or changed in the Arabic lane files, against the English, on meaning, grammar, bidi/interpolation and terminology.

Term fixed across the surface: highlight = تظليل (was a mix of تمييز and تظليل).

## Changed keys

| Key                              | Verdict and change                                                                  |
| -------------------------------- | ----------------------------------------------------------------------------------- |
| `l6.rpage.noEncounters`          | Arabic stopped mid-sentence. Completed.                                             |
| `l6.rpage.surveyHint`            | Second English sentence was missing. Added.                                         |
| `l6.rpage.reciteHint`            | Arabic stopped before "into FSRS-6 flashcards". Completed.                          |
| `l6.rlib.searchOnlyNote`         | Last sentence cut off. Completed.                                                   |
| `l6.resurface.intro`             | Second clause cut off. Completed; also uses تظليلات.                                |
| `l6.rcopy.libLoaded`             | Hidden plural ("N مصدرًا" is wrong for 1 and 2). Restructured to a label plus count. |
| `l6.rcopy.libMoreAvailable`      | Same plural fix.                                                                    |
| `l6.rcopy.resBusy`               | Same plural fix (مراجعات); term تمييزات to تظليلات.                                 |
| `l6.rcopy.resNone`               | Term fix.                                                                           |
| `l6.rcopy.hlAddFail`             | Term fix.                                                                           |
| `l6.rcopy.hlLoadFail`            | Term fix.                                                                           |
| `l6.rtools.noInkHint`            | "مرّر التمييز" was a mistranslation of "highlight"; now ظلّل.                         |
| `l6.rcopy.hlKept`                | Term fix.                                                                           |
| `l6.rcopy.hlDiscarded`           | Term fix.                                                                           |
| `l6.rcopy.resLoadFail`           | Term fix.                                                                           |
| `l6.rcopy.resDiscardFail`        | Term fix.                                                                           |
| `l6.rcopy.resKept`               | "وسمه بأنه يستحق" was stiff. Reworded.                                              |
| `l6.rcopy.hlCopied`              | "تم نسخ {count}" had no noun after the number. Now labelled.                        |
| `l6.rcopy.hlSkippedLinked`       | Plural agreement with a bare number. Labelled form.                                 |
| `l6.rcopy.hlSkippedCap`          | Same, labelled form.                                                                |
| `l6.ink.highlighter`             | Pre-existing key, same term conflict. Now قلم تظليل.                                |
| `semantic.kind.highlight`        | Pre-existing key in l3, same term conflict. Now تظليلات.                            |
| `l6u.state.ready`                | Three counted nouns (قائمة/عرضًا/لسانًا) break for 1, 2 and 11+. Labelled list form.  |
| `s5.reading-callers.epub.losses` | Count before noun breaks agreement. Label first.                                    |
| `s5ink.layers.hiddenBanner`      | {kinds} is a joined list, singular "مخفي" disagrees. Reworded.                      |
| `s5ink.ink.heavy`                | "{count} خط" breaks for 1, 2 and 11+. Label first.                                  |
| `pen.tilt.title`                 | "تظليل" meant shading here but is the term for highlight elsewhere. Now تدرّج الميل. |

## Reviewed, no change needed

Every other key in these lanes read correctly on all four axes: `l6-learning-capture.ar.ts`, `l6u-reading-lists.ar.ts`, `l6v-ambient-prefs.ar.ts`, `s5-reading-callers.ar.ts`, `s5-reading-pen.ar.ts`, `s5-reading-welcome.ar.ts`, `s5ink-layers.ar.ts`, `l3-designer-settings.ar.ts`. Placeholders ({count}, {percent}, {band}, {date}, {time}, {title}, {kinds}, {pages}, {step}, {total}, {types}) are kept in every value. Keys reviewed are the ones added or changed by `git diff origin/main...780cb00` in those files; a per-key table for the unchanged ones was not written out.

## Left open

- **Register split, resolved.** `l6*` lanes are formal Arabic. `s5-reading-pen`, `s5-reading-welcome`, `s5ink-layers` and `s5-reading-callers` were Egyptian dialect by their own lane header. The decision was Modern Standard Arabic for the whole reading surface: RV5k rewrote those lanes and the failure strings followed, so the surface speaks one register. What is left is a native read, not a rewrite.
- `route.title.reading.highlights` in `a15-route-titles.ar.ts` still says تمييزات القراءة. That file is not mine to edit. Should be تظليلات القراءة.
- `l6.rpage.alreadyCard` / `turnIntoCard` and other English that is Title Case or calques ("Mine cards", "hooks") read acceptably but are English-shaped; a native reviewer should look at `l6.rpage.surveyHint` ("خطافات") and `l6.rpage.mineCards` ("استخرج بطاقات").
- `l6.rpage.coverageBand` `{percent}% ({band})`: percent sign before the Arabic band inside RTL can visually reorder in some renderers. Not rendered; needs a look in the live UI.
- Strings that are English fragments completed by components (e.g. `noEncounters`, `resurface.intro`) were fixed in the catalog only; no component was checked for concatenation.
