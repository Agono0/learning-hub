> PARTIAL QUARANTINE (Khan): any Khan-derived section in this file is quarantined, no credit and no reuse, pending bro inventory (2026-11-29). Other sections unchanged.

> CAUTION: documented accessibility settings, policies and platform floors, not an audit. The edX policy is dated 2020. The Coursera endpoint failed and the Android stub was empty, so there is no evidence from those. Paid-offline and AnkiMobile items are candidates, compare before credit. Earlier blanket novelty claims in gaps 5, 6 and 9 were narrowed by the author.

# Learning Hub research: Gap 7 chunk 1 — Native mobile/desktop behavior, accessibility, performance limits

Scope: gap 7 for my lane (Logseq, Anytype, Notion, Anki, Quizlet, Mochi, Readwise, Duolingo, Brainscape, Khan, Coursera/edX, Memrise, Busuu). Deltas only. Per the 1:24:56 peer rule, items are marked "distinct" only where I hold and compared the earlier chunk files; otherwise "candidate" with the uncompared files named.

## 1. Provenance and source state

- Official sources only: Notion release notes, Khan Academy Help Center (2 articles), edX accessibility policy, Coursera learner help, Logseq docs repo (commit-pinned raw), plus re-inspection of already-fetched official pages (Quizlet subscription page, AnkiMobile App Store listing).
- Hosted pages: no version pin available; retrieved 2026-11-29. Logseq pages are commit-pinned raw files (immutable pin; authored 2026-11-27T10:33:48Z). Article-stamped dates are marked individually. [V][D]
- Measured fetch times (wall clock, `date`, EET = UTC+2, 2026-11-29): batch 1 (Notion release note, 2 Khan articles, edX policy, Coursera accommodations): 01:24:49.999–01:24:50.516 (0.52 s, 5 URLs). Batch 2 (2 pinned Logseq pages, Coursera accessibility policy): 01:24:55.802–01:24:57.152 (1.35 s, 3 URLs). [V]
- Inaccessible or thin sources, reported:
  - Coursera's accessibility policy page (learner-000001351) returned a CSS error page ("Sorry to interrupt / CSS Error"); its content was not seen. Only the accommodations article (section 3) is used for Coursera. [V — fetch result]
  - Logseq's pinned Android.md is a stub (only `type:: [[Platform]]`); iOS.md carries one fact. No Logseq mobile-behavior claims beyond that one fact. [V]

## 2. Accessibility settings and assistive technology (learning platforms)

### 2.1 Khan Academy (official help; distinct — khan-01 held and compared, no accessibility coverage there)

- Settings page toggles: Hide visually-dependent content (prioritizes options accessible to screen readers NVDA/JAWS/VoiceOver; all content remains available), Reduce motion and animations (OS "prefer reduced motion" overrides automatically), Remove color from videos (black-and-white), Show captions (default on). [V — accessibility settings article, updated 2025-08-20][D]
- Screen-reader support with named tested combinations: NVDA + Chrome (the recommended pair), JAWS + Chrome/Firefox, VoiceOver + Safari on iOS/macOS. Equations require installing the MathPlayer or MathCat plugin for NVDA to read them. [V — screen reader article, updated 2026-07-20][D]
- Read-aloud (TTS) is explicitly not built in; the article states the site is prioritized and tested for screen-reader use cases over read-aloud tools, and lists workarounds (device TTS incl. Chromebook Select-to-speak and Safari Speech, browser extensions with an interference caveat, copy-paste with no DRM restrictions, PDF + Acrobat Read Out Loud, Khanmigo voice). A dedicated accessibility team inbox is published. [V — same article][D]

### 2.2 edX (official policy page; distinct — coursera-edx-01 held and compared, no accessibility coverage there)

- Policy commitments (page last updated 2020-08-11): aim to conform to WCAG 2.1 AA verified by manual code inspection, automated testing, assistive-tool compatibility testing, and periodic independent review; accessibility bugs prioritized equal to equivalent functional loss; all course videos required to include timed captions; published Accessibility Best Practices Guidance for content providers; a named website-accessibility specialist role; annual staff training; accessibility@edx.org feedback inbox. [V][D — 2020 policy, still linked as current]

### 2.3 Coursera (official learner help; the deadline mechanics were covered in coursera-edx-01 — the accessibility framing and items below are distinct against that held file)

- Article stamped Jan 14, 2025: all lecture videos carry native-language closed captions, downloadable as transcripts; most pages documented as compatible with JAWS, NVDA (Windows), VoiceOver (iOS/Mac), TalkBack (Android). [V][D]
- Learning-disability accommodations: assessments can be saved as drafts and resumed; quizzes retaken and videos rewatched without limit; videos downloadable for offline viewing; deadline resets as an accommodation route (the reset mechanics themselves are owned by coursera-edx-01). [V]
- Private-group carve-out: degree/enterprise learners' accommodation policies can differ; they are directed to program administrators or university disability offices. Accommodation requests go through a contact flow naming the modification and up to two active course links. [V]

## 3. Platform behavior and performance deltas (small)

- Notion high contrast mode: a display option making text, icons, and borders easier to read, under Settings > Preferences > Appearance, desktop and web. Release note dated 2026-07-30. [V][D — releases/2026-07-30] Candidate distinctness: unverified against the peer's Notion chunks (databases 1001, templates 433, sharing 512, API 413), which I do not hold.
- Logseq iOS version floor: iOS 14 and greater only. [V — iOS.md, pinned] Verified uncovered in my own logseq-01..06 (files held); unverified against the Logseq DB-version chunks (1066/1067) named in the peer's index, which I do not hold — candidate.
- Quizlet offline studying: listed among paid-plan features on the subscription page. [V — subscription page, already fetched] Distinct against quizlet-02 (file held; it does not mention offline).
- Anki: the 100,000+ cards performance claim is already in gap9-02. AnkiMobile listing deltas: offline study with media stored on-device; add-ons not supported on mobile; some tasks require the desktop version. [V — App Store listing, already fetched] Distinct against anki-01..03 and gap9-02 (files held; none cover mobile platform limits).
- Duolingo: no first-party accessibility statement found; search surfaced only a tips blog post and Duolingo English Test accommodations (a different product). No claims made. [V — scoped to search + pages fetched]

## 4. Products with nothing distinct in the pages fetched (scoped, not global)

- Anytype: platform/offline/sync behavior covered in anytype-04; no accessibility page found in the fetched docs. [V — scoped]
- Mochi: offline model covered in mochi-02; no accessibility or performance-limit statements in the fetched docs. [V — scoped]
- Readwise: no accessibility statement found in the fetched Highlights/Reader docs; performance limits not documented in pages fetched (the 500 MB upload cap is already in readwise-02). [V — scoped]
- Brainscape, Memrise, Busuu, Khan (offline), Logseq (accessibility/performance): nothing found in the pages fetched. [V — scoped]

## 5. Design ideas for Learning Hub (proposal, not product behavior)

- A first-run accessibility settings cluster (reduce motion with OS-preference passthrough, captions default-on, visually-dependent-content toggle) as settings-page peers, not buried per-feature. [I — informed by 2.1]
- Publish named, tested screen-reader/browser combinations and an equation-reading path (math plugin), rather than a generic "accessible" claim. [I — informed by 2.1, 2.2]
- Treat deadline flexibility (drafts, retakes, resets) as the learning-disability accommodation surface, with a documented exception lane for cohort-managed enrollments. [I — informed by 2.3]

## 6. Overlap with the delivered-chunk index

- Coursera deadline resets and late-submission rules: owned by coursera-edx-01 (file held); only the accessibility-specific framing and accommodations process are claimed here.
- Anki scheduling/performance: 100k+ claim in gap9-02 (held); App Store review text never used.
- Readwise upload caps: readwise-02 (held).
- Candidate items (peer files not held): Notion high contrast mode (vs 433/1001/512/413); Logseq iOS floor and, retroactively from gap5-01 and gap9-02, Logseq templates and Logseq Sync (vs Logseq DB-version chunks 1066/1067). Retroactive relabeling of gap5-01/gap6-01/gap9-02 "distinct" claims to "candidate" is reported to the parent separately.
- Distinct (verified against held files): Khan accessibility settings and screen-reader support, edX policy, Coursera accommodations, Quizlet offline-studying plan fact, AnkiMobile platform limits.

## 7. Source ledger (exact URLs)

Fetched this chunk (hosted pages: no version pin available; retrieved 2026-11-29):

1. https://www.notion.com/releases/2026-07-30 (release note, dated 2026-07-30)
2. https://support.khanacademy.org/hc/en-us/articles/360015623271-Khan-Academy-s-accessibility-settings (updated 2025-08-20)
3. https://support.khanacademy.org/hc/en-us/articles/360015349472-Can-Khan-Academy-be-used-with-a-screen-reader-or-read-aloud-tools (updated 2026-07-20)
4. https://www.edx.org/accessibility (last updated 2020-08-11)
5. https://www.coursera.support/s/article/learner-000001416?language=en_US (stamped Jan 14, 2025)
6. https://www.coursera.support/s/article/learner-000001351?language=en_US (CSS error page — inaccessible, reported)

Commit-pinned raw (immutable pins): 7. https://raw.githubusercontent.com/logseq/docs/db1d242dfb09b56013bfd8c16d55fba0788c48de/pages/Android.md (stub, no facts) 8. https://raw.githubusercontent.com/logseq/docs/db1d242dfb09b56013bfd8c16d55fba0788c48de/pages/iOS.md (iOS 14+ floor)

Already fetched, re-inspected (fetch times in their own chunks' ledgers): 9. Quizlet subscription page (ledger in quizlet-02) 10. https://apps.apple.com/us/app/ankimobile-flashcards/id373493387 (ledger in gap9-02)
