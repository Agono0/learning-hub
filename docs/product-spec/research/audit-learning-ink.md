> BOOKKEEPING: audit of learning and ink coverage (55 lines). Zero feature credit.

# Coverage audit: 13 feature types vs chunks I hold and delivered

Built from the 34 chunk files in /downloads/learning-hub-research/ (headings + content). No new research. Evidence column = file + product + mechanic as written in that chunk. Gaps = not found in any chunk I hold (scoped, not global). No proposals here (design lives in each chunk's design section); unknowns marked [U]. No distinctness claims against chunks I do not hold.

## 1. Admin / billing

- Covered: plan tiers and limits — Anytype (gap9-01), Obsidian (gap9-01), Notion (gap9-01), Logseq Sync BETA + Anki + Wonderspace (gap9-02), Quizlet (quizlet-02), Duolingo (duolingo-01), Mochi (mochi-02). Workspace admin — Notion workspace administration (gap9-01); Anytype organization spaces/members/roles (anytype-03).
- Gaps: seat/license management at scale; SSO/SCIM; audit logs; invoicing, tax, refunds, downgrade flows; usage metering.

## 2. Accessibility

- Covered: Khan Academy, edX, Coursera accessibility settings and assistive-technology items (gap7-01).
- Gaps: screen-reader semantics and keyboard-nav audits; captions/transcripts for audio-video; contrast/reduced-motion; motor/alt-input; ink-family accessibility entirely [U].

## 3. Offline

- Covered: Anytype local-first sync modes (anytype-04); Mochi sync/account model (mochi-02); Anki AnkiWeb + self-hosted sync (anki-03); platform/offline deltas (gap7-01).
- Gaps: conflict-resolution semantics; offline write queues; offline search/OCR/ink behavior; storage eviction policy.

## 4. Security / privacy

- Covered: Anytype encryption and local key model (anytype-04); GoodNotes/Notability on-device processing and license positions (goodnotes-01, notability-01); OneNote license terms (onenote-01).
- Gaps: authentication model and MFA; data retention/deletion/GDPR; encryption at rest for cloud products; incident/compliance posture.

## 5. Integrations

- Covered: Logseq plugins/marketplace/themes (logseq-05); Anki add-ons (anki-03); Mochi HTTP API (mochi-02); Anytype API (anytype-04); Readwise ingestion breadth (readwise-02); Notion Web Clipper + share extensions (gap5-01); Notion Calendar sync (gap6-01); .apkg/.colpkg interchange (gap8-01).
- Gaps: LTI/xAPI education standards; third-party auth providers; automation platforms (Zapier/Shortcuts); webhook/event APIs; calendar beyond Notion.

## 6. Analytics

- Covered: Anki per-card stats + collection statistics (gap8-01); Brainscape Round stats + mastery (brainscape-01, gap8-01); Khan progress surfaces (khan-01); Quizlet Progress (quizlet-01).
- Gaps: teacher/admin/cohort dashboards; exportable event streams; learning-curve/retention analytics; privacy of analytics collection [U].

## 7. Gamification

- Covered: Duolingo streak, XP/leagues, hearts/energy (duolingo-01); Memrise Speed Review arcade mode (memrise-01).
- Gaps: badges/achievement systems; leaderboards beyond leagues; seasonal events/challenges; reward economies tied to content.

## 8. Social / collaboration

- Covered: Anytype sharing model, roles, spaces (anytype-03); Quizlet sharing and classes (quizlet-02); Logseq publishing (logseq-06).
- Gaps: real-time co-editing; comments/mentions/presence; group study modes; community content marketplaces/moderated sharing.

## 9. Content authoring

- Covered: Anki notes/cards, templates, cloze, image occlusion (anki-01, anki-03) + TTS in templates (gap8-01); Mochi cards/templates/markdown (mochi-01); Logseq outliner/blocks, flashcards/clozes, whiteboards (logseq-01, logseq-04); Quizlet set creation + AI practice tests (quizlet-01/02); ink authoring, math conversion, printout annotation (goodnotes-01, notability-01, onenote-01); templates/capture (gap5-01).
- Gaps: collaborative authoring and review; content version history; AI-generation limits/costs; bulk import authoring formats; media licensing.

## 10. Moderation

- Covered: nothing in any held chunk (scoped: not found in the 34 files listed).
- Gaps: reporting/flagging; review queues; shared-content takedown; abuse/spam controls; age gating.

## 11. Support

- Covered: nothing substantive (grep hits were vendor help-site hostnames, not product mechanics).
- Gaps: in-app help; ticketing/escalation; community forums; SLA/support tiers; status pages.

## 12. Onboarding

- Covered: nothing substantive in held chunks.
- Gaps: first-run flows; sample content; account setup checklists; migration/import onboarding; progressive feature disclosure.

## 13. Product bilingual / i18n (English source + Arabic translations)

- Covered: RTL/Arabic locale survey across 8 corpus products incl. Notion mirrored UI with block-direction auto-detection, and Hijri calendar support (gap3-01); per-product Arabic observations in gap3-01 and ink chunks ([U] for Arabic ink OCR in goodnotes-01/notability-01/onenote-01).
- Gaps: localization workflow, translation memory/glossaries (no product docs observed); locale fallback rules; Arabic search/tokenization/stemming; Arabic TTS; mixed-direction editing edge cases.
