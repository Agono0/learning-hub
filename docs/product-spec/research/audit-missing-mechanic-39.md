> BOOKKEEPING: missing-mechanic audit (39 lines), zero credit, keyword sweep over 60 files, not a global gap list.

# Missing-mechanic audit over held files (review artifact, zero feature credit)

Corpus: 60 held files = 21 recovered originals (Notion 00–05b, Logseq 01–06, Obsidian 5 areas + corrections) + 39 of my delivered chunks. Method: keyword absence greps across all 60 (meta/audit files excluded from evidence), then context spot-checks on every hit. Evidence of absence is limited to these held files — "absent" means absent from the corpus, never from the product. No new research, no fetches: source availability not verified for any item; product-side reality is [U] until researched. Licenses: per-product license URLs and quotes live in the held chunks; nothing new was read. Arabic/RTL: locale mechanics are covered by gap3-01; per-item RTL is unknown here.

## A. Corrections to my earlier coverage-audit (audit class, no credit)

These gaps I reported in coverage-audit-feature-types.md are now CLOSED by the recovered originals: offline conflict resolution (obsidian-inventory-05 §5: diff-match-patch merge, last-modified-wins, conflict-file mode); version history (notion-inventory-02 §8.3: cadence, plan retention, restore); webhooks/rate limits/OAuth/versioning/Admin API (notion-inventory-05 + 05b); SCIM-synced group existence (notion-inventory-04); plugin/marketplace review mechanics (obsidian-inventory-03 scorecard, notion-inventory-03 Marketplace curation).

## B. Fully absent mechanics (no coverage in any held file), ranked by distinctness

1. **Speech/pronunciation assessment** — zero hits for pronunciation/speaking-exercise/speech-recognition across 57 evidence files. Core language-learning mechanic; no held file touches it. [V — absent in held corpus][U — product reality]
2. **Live multiplayer / synchronous group study** — quizlet-01 names "Classic Quizlet Live" in a mode list only; no session, lobby, scoring or sync mechanics anywhere. [V][U]
3. **Teacher/cohort analytics dashboards** — onboarding-01 covers Unit Missions surfacing progress to teachers; no dashboard mechanics (aggregations, alerts, exports) anywhere. [V][U]
4. **LTI / xAPI / SCORM education interoperability** — zero hits. Distinctive for institutional adoption; nothing held. [V][U]
5. **Real-time co-editing and presence** — hits were GoodNotes replay modes and Notion filter application; no live-cursor/concurrent-edit/presence mechanics in any file. [V][U]
6. **UGC moderation: flag/report/takedown/abuse queues** — zero hits (marketplace/plugin review is covered, section A; user-content moderation is not). [V][U]
7. **Community content discovery** (shared-deck catalogs, browsing/rating shared material) — gap8-01 covers .apkg re-import semantics only; no catalog/discovery mechanics. [V][U]
8. **App-migration importers** (Evernote/Notion/other-app import wizards) — zero Evernote/migration hits; adjacent import covered (.apkg, Mochi, Readwise ingestion). [V][U]
9. **Support surfaces** (in-app help, ticketing, escalation, status pages) — no mechanic coverage; grep hits were vendor help-site hostnames only. [V][U]
10. **AI tutor/assistant mechanics as a system** (Q&A over user content, tutoring loops, cost/limit model) — only context fragments exist (notion-01 AI formula writing and agent permissions, notion-05 MCP, Khanmigo named in gap7-01 and an onboarding-01 source). No dedicated treatment. [V][U]
11. **Parental controls / child-account depth** — onboarding-01 and quizlet-02 cover under-13 signup + guardian email only; no parental dashboard, consent management or content gating. [V][U]
12. **Arabic NLP depth** (Arabic search tokenization/stemming, Arabic TTS, mixed-script search) — gap3-01 covers locale/RTL display only. [V][U]
13. **Focus-session mechanics** (Pomodoro/focus timers as product mechanics) — one pricing-table row in gap9-02 (Wonderspace, another worker's product); no mechanic coverage. [V][U]
14. **SSO/SCIM/audit-log mechanics depth** — existence and plan-gating covered (gap9-01, anytype-03, notion-04), but notion-04 §deferred explicitly lists SCIM provisioning details and the audit log as not read. [V][U]
15. **Auth/MFA and account-security mechanics** — one Obsidian Sync account-prerequisite mention; no MFA flow, session or device management coverage. [V][U]
16. **Offline learning delivery** (lesson/deck download for offline study on mobile) — sync-layer offline is covered (obsidian-05, anytype-04); content-download-for-offline mechanics are not. [V][U]

## C. Partially covered (existence documented, mechanics thin)

- Proctoring/identity verification: coursera-edx-01 documents the requirement and verification levels; proctoring mechanics absent.
- Comments/discussions: notifications and mentions covered (gap6-01, notion-04); forum/discussion mechanics and the comment-object API are deferred in the originals.
- Accessibility: gap7-01 covers three platforms; screen-reader semantics beyond that and captions/transcripts remain thin.
- Data retention/deletion: obsidian-05 and anytype-04 cover sync retention/encryption; GDPR-style delete-my-data flows not covered.

## D. Proposed verification checks (unexecuted — not evidence; each needs assigned research before any external claim)

- [ ] For each B-item: fetch the official docs of the relevant held-corpus products and record whether the mechanic exists, with URL + retrieval date + license check first.
- [ ] For C-items: fetch the deferred pages named in notion-inventory-04 §deferred and the proctoring articles behind coursera-edx-01.
- [ ] Re-run this audit's greps after any new chunk lands; absence claims expire with the corpus.
