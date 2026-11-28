> BOOKKEEPING: dependency map replacement (80 lines), navigation only, zero credit, not a build plan.

# Review and planning artifact: cross-chunk dependency map (not an idea chunk)

- Artifact type: review and planning. This file carries **zero new-feature credit** and is excluded from the original-idea total.
- This file is a map, not a chunk of ideas. It adds no entries and no lines to any idea count. It is a navigation aid for assembly and review.
- Lane: proposals for an Arabic-first study system. Nothing here is sourced product behavior, a verified implementation, or authority to build.
- No legal clearance and no authority to collect or use any content is given or implied. No-effects boundary: no accounts, no installs, no purchases, no content acquisition, no repository changes.
- Read the chunk files for the entries themselves. This file only says what depends on what, and which open questions block which work.

## Foundation layers

Three mechanisms sit under most of the lane. If they are wrong, many ideas fail in ways that look unrelated.

1. **Text layer with marks as data** (chunk 1, OI-T1 and OI-T4): base text plus a per-mark overlay with provenance. Everything that shows, hides, grades, edits, diffs or searches marks depends on this: OI-M1, OI-M3, OI-A1, OI-W1, OI-R2, OI-X2, OI-Q3, OI-D2.
2. **Grading ladder and parse comparison** (chunk 2, OI-M1 and OI-M2): normalization rungs plus analyzer-based comparison. Depends on: OI-M3, OI-M4, OI-M5, OI-P1, OI-P3, OI-V2, OI-Y2, OI-A4, OI-S2.
3. **Analyzer service with versioned output** (chunk 7, OI-D1): lemma, root, pattern, clitics, cached and stamped. Depends on: OI-M2, OI-P4, OI-V2, OI-V3, OI-Q1, OI-Q4, OI-A2.

## Dependency table (selected)

| Idea                        | Depends on                                | Note                                             |
| --------------------------- | ----------------------------------------- | ------------------------------------------------ |
| OI-T2 segments and isolates | platform capability probe OI-D4           | Isolate support varies by WebView                |
| OI-T3 joining drills        | Unicode joining data, version pin         | Data file, not a model                           |
| OI-T5 paste hygiene         | sanitizer shared with OI-R5               | One implementation, two surfaces                 |
| OI-M2 morph grading         | analyzer OI-D1                            | Author must confirm root and pattern             |
| OI-M3 minimal pairs         | mark overlay OI-T1                        | Authored sets first, suggested later             |
| OI-P2 i'rab drills          | fully vocalized item text                 | Unvocalized items are unfair                     |
| OI-P5 register drills       | per-learner dialect setting               | No dialect is a default                          |
| OI-H1 page anchors          | layout edition data and licensing         | Licensing OPEN                                   |
| OI-H2 similarity drills     | similarity index shared with OI-S3        | One index, two uses                              |
| OI-H3 recitation compare    | declared riwaya per deck                  | Wrong text marks correct recitation wrong        |
| OI-I1 plural messages       | message layer with plural and select      | Build blocks on missing categories               |
| OI-I2 glossary              | analyzer for inflected forms              | Lemma match for flags, root only for suggestions |
| OI-D3 typography            | font licensing and GPOS test              | Test per platform, not once                      |
| OI-D5 Anki import           | sanitizer OI-T5 and direction model OI-T2 | Import is where bad HTML enters                  |
| OI-A3 deck versions         | provenance OI-K2                          | Re-derivation vs version pinning must agree      |
| OI-A4 calibration           | attempts with cause data                  | Needs minimum sample sizes                       |
| OI-S1 dependencies          | item graph and caps                       | Depth cap keeps the scheduler fast               |
| OI-S3 interleaving          | similarity index                          | Records contrast, not scheduled review           |
| OI-Q1 search modes          | normalization policy shared with OI-M1    | Two policies confuse users if they differ        |
| OI-Q3 highlight spans       | position map from normalization           | Display offsets are a separate space             |
| OI-R1 halaqa mode           | per-user mark density OI-T1               | Real-time sync of display state                  |
| OI-W1 adaptive vocalization | mark overlay and reader word state        | Default generous, hiding marks is risky          |
| OI-W2 tap to analyze        | analyzer plus sense-mapped dictionary     | Dictionary senses are the gap                    |
| OI-X1 speech layer          | platform screen reader tests              | Real testing required, not inference             |
| OI-Y1 adaptive exam         | calibration OI-A4                         | Personal deck cannot support IRT ranking         |
| OI-Z1 assignments           | per-student selection from a scope        | Needs class roster model                         |
| OI-K3 derivative warnings   | license metadata OI-K1                    | Legal judgment, present as warning               |

## Conflicts to resolve before building

1. **Grading folding policy vs search folding policy.** If they differ, a learner will not understand why a folded query finds a card that grading marked wrong. Decide one definition with two applications.
2. **Deck versioning vs provenance re-derivation.** A parent change can silently alter graded content. Pick a rule: version pinning wins for published decks.
3. **Three load controls.** Ramadan and exam shaping (OI-C3), goal planning (OI-C2), and the time budget (OI-S5) can all change the same day's load. One must take precedence and say so.
4. **Offline-first vs server-side answer keys.** OI-Y5 wants server checks; OI-Z5 wants offline sessions. The deployment model has to choose or state the tradeoff per feature.
5. **Learner data in analytics vs privacy.** OI-A4 wants wrong-answer lists, OI-Z2 forbids rankings, OI-Z3 minimizes guardian data. One aggregation policy should cover all three.

## Rights and evidence gaps, and who would have to decide

All rows are unresolved. The app can record a decision; it cannot make one.

| Gap                                          | Blocks                     | Evidence needed                                                                      | Who would have to decide                                                  |
| -------------------------------------------- | -------------------------- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------- |
| Corpus for sentences and collocations        | OI-A2, OI-V4               | Corpus license text, redistribution terms, attribution wording                       | Corpus rights holder and product counsel                                  |
| Audio and video content                      | OI-L1, OI-L3, OI-L4, OI-H3 | Per-clip license or written permission, takedown contact                             | The recording's rights holder and counsel                                 |
| Page layout coordinates for a printed mushaf | OI-H1                      | Publisher terms for the edition, or a public-domain edition with a verifiable source | The mushaf publisher, or a scholarly body that can confirm edition status |
| Child data and children's voices             | OI-Z3, OI-K5, OI-L2        | Jurisdictional rules, parental-consent mechanism, retention limit                    | Counsel and the data-protection owner, per market                         |
| Dictionary and analyzer data                 | OI-M2, OI-W2, OI-V3        | Provider licenses and terms for derived output                                       | Each data provider and the product owner                                  |
| Fonts for vocalized text and large marks     | OI-D3, OI-X2               | Foundry embedding and subsetting terms                                               | The font foundry or licensor                                              |
| Arabic speech recognition accuracy           | OI-L5, OI-H3               | Measured accuracy by dialect, on real recordings                                     | The model provider, with the product owner accepting the measured result  |

## Suggested build order for review purposes only

1. Text layer and grading ladder, with a version stamp.
2. Authoring editor and license metadata, so content entering the system is clean.
3. Practice generators on top of the analyzer, then reading and capture.
4. Scheduling features (calendar, goals, load), then placement and re-onboarding.
5. Assessment, then rooms and classroom operations.
6. Accessibility and device modes throughout, not at the end.

This order is a proposal about dependencies, not a plan approved by anyone.
