# Page audits: archived briefs

The page audits filed during the 5 December sweep, moved out of the issue tracker and into the repo. Each section is one page as its lane audited it: what the page is for, the audit's headline findings, whether those findings still hold at the tip, and the redesign the audit feeds. The full text, with every measurement, citation and follow-up pass, stays on the issue and stays readable after it closes; the issue number is in each heading.

This is not a defect list. A concrete defect that was still present at the tip was taken out of its audit and filed as its own item, so it can be fixed and verified on its own. What is left here is design: what a page is for, what is wrong with how it presents itself, and which direction it should take. Where a direction is waiting on a decision, the section names the issue holding it.

Pages: 271. Compiled against origin/main 0cc73b81f and 2fd7e9267, 6 December 2026. The 88 sections from #2562 to #2924 were compiled by the 321-640 lane at 02:12 and appended here on 6 December. Three of that range do not archive: #2733 stays open because its findings are behaviour rather than design, and #2738 and #2893 are carried by #3103 and #2854. Eight more were written here on 6 December from their own issue bodies (#3467, #3480, #3494, #3543, #3554, #2892, #2584, #2936; the /pair section was code-read at `fc073e4db`). Headline findings are quoted from the audit, not rewritten. Four more were appended on 6 December from their own issue bodies and re-checked at `d5b0caa7` (#2775, #2896, #2902, #2894).

## /courses/course (issue #2303)

- **What the page is for:** Page audit for apps/web/app/courses/course/page.tsx (747 lines, 19 imported panels/components).
- **Headline findings:**
  - 19 panels in one undifferentiated column. Lines 32-52 import 19 components and the render body mounts them in a single vertical stack: 13 of them are staff and administration surfaces ( CourseAnnouncementsPanel , ExamAttemptsPanel ,...
  - The mind map canvas has a fixed width inside a fluid container. MindMapGraph passes width={860} height={410} to ForceGraph2D while its wrapper is w-full . On a phone the canvas overflows horizontally; on a wide screen it under-fills. Fix:...
- **Still open at the tip:** The body above still holds for 1-5. (last pass 2026-12-05)
- **Redesign it feeds:** none named in the audit
- **Full text:** #2303

## /courses/lesson (issue #2304)

- **What the page is for:** Audit of /courses/lesson , the lesson reader, against the five questions.
- **Headline findings:**
  - Yes. The lesson is one column of eight Panel s and three MotionSurface wrappers, all the same radius, padding and tint, in the order summary, theory, worked examples, key terms, practice, reflection, resources, complete. Nothing on the...
  - The breadcrumb wraps and orphans its separator. The <nav> is 358x44 (two lines); the course link starts at y=24, the aria-hidden / ends that line, and the module name sits at y=48. Filed as Lesson breadcrumb leaves its separator dangling...
- **Still open at the tip:** Second pass on Defect 1 (was #2305 , folded in above), checked against the tree at 925a9e95 : still present, unchanged in shape. (last pass 2026-12-05)
- **Redesign it feeds:** #2235
- **Full text:** #2304

## /focus (issue #2310)

- **What the page is for:** Full audit of /focus , grounded in the page as it renders (render harness, real app/focus/page.tsx at 390×844, dark + atelier, no session) and in the code that drives it.
- **Headline findings:**
  - Measured, not recalled: 4495px tall at 390 (5.3 phone screens), 17 sections with content, 8 .panel cards, 61 buttons, 21 inputs, 11 toggles, and the first control that starts anything 1133px down .
  - It is messy in one specific way: seventeen ideas and no declared point.
- **Still open at the tip:** Second pass on section 24 (was #2311 , folded in above), checked against the tree at 925a9e95 : still present. (last pass 2026-12-05)
- **Redesign it feeds:** #2263
- **Full text:** #2310

## /feedback-studio (issue #2316)

- **What the page is for:** Template anchor for the 13 technique pages in this lane.
- **Headline findings:**
  - Persist something. This page has zero API calls and zero persistence: every judgement, every draft, every score dies on refresh. A learner can do the whole exercise and the app remembers none of it.
  - Translate it. useAppTranslator is not imported and no key is used: every string on the page is an English literal, in an app that ships an Arabic UI.
- **Still open at the tip:** At 0be22812 : the top two items still stand, and they are a property of the lane rather than of this page Code reading at 0be22812dd7300854cfdb9140721eea292df4318 . (last pass 2026-12-05)
- **Redesign it feeds:** none named in the audit
- **Full text:** #2316

## /debate (issue #2319)

- **What the page is for:** Source read at 14ee12e7 : apps/web/app/debate/page.tsx (536 lines) and apps/web/src/components/SocraticDialecticStudio.tsx (898 lines).
- **Headline findings:**
  - Translate it. No useAppTranslator , no keys: every string is an English literal, including the six buttons and the verdict body.
  - Say what the studio view and the classic view are for. The page toggles between them with a button labelled from viewMode , and nothing explains the difference.
- **Still open at the tip:** At 0be22812 : everything above still stands, and two of the fixes are smaller than the comments imply Code reading at 0be22812dd7300854cfdb9140721eea292df4318 . (last pass 2026-12-05)
- **Redesign it feeds:** none named in the audit
- **Full text:** #2319

## /deliberate (issue #2321)

- **What the page is for:** Source read at 14ee12e7 : apps/web/app/deliberate/page.tsx (82 lines) and apps/web/src/components/DeliberatePracticeStudio.tsx (863 lines).
- **Headline findings:**
  - Say what the page is measuring. Deliberate practice means a specific task, immediate feedback, repetition with refinement and a coach. The studio has the loop; the page never states which of those four it can actually deliver.
  - Decide whether two motion owners are wanted. The shell runs useGsapReveal and the studio is wrapped in MotionSurface .
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2321

## /dual-coding (issue #2323)

- **What the page is for:** Source read at 14ee12e7 : apps/web/app/dual-coding/page.tsx (89 lines) and apps/web/src/components/DualCodingStudio.tsx (980 lines).
- **Headline findings:**
  - Say what dual coding is not. The page risks teaching "add a picture" as the technique. The evidence is about pairing verbal and visual representations that each carry meaning, not about decoration.
  - Decide the endpoint story. The page references /api/dual-coding/cards while the 980-line studio makes no API call of its own; confirm which of the two holds the data path.
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2323

## /dual-process (issue #2329)

- **What the page is for:** Source read at 14ee12e7 : apps/web/app/dual-process/page.tsx (19 lines) and apps/web/src/components/DualProcessStudio.tsx (1075 lines).
- **Headline findings:**
  - Translate it. No translator, no keys: the largest component in the family (1075 lines) is entirely English literals.
  - Give the page a header. The shell is a bare MotionSurface and the studio. Every sibling page states its technique and its sources above the studio; this one starts cold.
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2329

## /elaborative-interrogation (issue #2330)

- **What the page is for:** Source read at 14ee12e7 : apps/web/app/elaborative-interrogation/page.tsx (362 lines).
- **Headline findings:**
  - Translate it. No translator, no keys, and the page owns 362 lines of user-facing copy.
  - Say what makes a good "why" question. The technique is asking why and how questions that connect new material to what is known; the page does not show an example of a strong question against a weak one.
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2330

## /embodied-learning (issue #2331)

- **What the page is for:** Source read at 14ee12e7 : apps/web/app/embodied-learning/page.tsx (20 lines) and apps/web/src/components/EmbodiedLearningStudio.tsx (446 lines).
- **Headline findings:**
  - Translate it. No translator, no keys, on a page whose subject is language-adjacent (gesture, enactment). Arabic readers get an English exercise about how words and gestures pair.
  - Register motion. This is the only page in the family with no MotionSurface at all: a plain div and a PageHeader .
- **Still open at the tip:** That is the second of the two fixes below, done on the client; the audit correction above still stands for 925a9e9 , where the studio keeps nothing. (last pass 2026-12-05)
- **Redesign it feeds:** none named in the audit
- **Full text:** #2331

## /epistemic (issue #2332)

- **What the page is for:** Source read at 14ee12e7 : apps/web/app/epistemic/page.tsx (90 lines) and apps/web/src/components/EpistemicNetworkStudio.tsx (863 lines).
- **Headline findings:**
  - Say what the reader is building. An epistemic network is a claim-and-justification graph; the page never says whether the reader is drawing their own network or reading a fixed one.
  - Share the graph renderer. This page draws a network while /dual-coding draws a diagram with layoutNodes and /courses/course draws a mind map with react-force-graph-2d . Three renderers for one job.
- **Still open at the tip:** Section 13's durability line does not hold for this route. (last pass 2026-12-05)
- **Redesign it feeds:** none named in the audit
- **Full text:** #2332

## /equilibrium (issue #2333)

- **What the page is for:** Source read at 14ee12e7 : apps/web/app/equilibrium/page.tsx (83 lines) and apps/web/src/components/ReflectiveEquilibriumStudio.tsx (672 lines).
- **Headline findings:**
  - Persist something. Zero API calls, zero write paths: the reader can work through a whole reflective-equilibrium exercise and the app keeps none of it.
  - Say what "equilibrium" means here. The page assumes the reader knows the idea is balancing considered judgements against principles until they cohere; the header does not say it.
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2333

## /feynman (issue #2334)

- **What the page is for:** Source read at 14ee12e7 : apps/web/app/feynman/page.tsx (747 lines) and apps/web/src/components/FeynmanSocraticStudio.tsx (578 lines).
- **Headline findings:**
  - Translate it. No translator and no keys, on the page with the most user-facing copy in the lane.
  - Make the AI dependency explicit and safe. The page calls /api/ai/chat , /api/ai/feynman/grade and /api/cognitive/feynman-eval , shows useAiStatus and a PlanLimitNotice : a reader must be told when grading is local, when it is a model call,...
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2334

## /flexibility (issue #2335)

- **What the page is for:** Source read at 14ee12e7 : apps/web/app/flexibility/page.tsx (84 lines) and apps/web/src/components/CognitiveFlexibilityStudio.tsx (696 lines).
- **Headline findings:**
  - Persist something. Zero API calls, zero write paths: the exercise is computed and forgotten.
  - Say which kind of flexibility this is. Cognitive flexibility is switching between representations or strategies; the page's copy does not name which switch the exercise trains.
- **Still open at the tip:** Checked against 6657cf42 (current main); still present there. (last pass 2026-12-05)
- **Redesign it feeds:** none named in the audit
- **Full text:** #2335

## /free-recall (issue #2336)

- **What the page is for:** Source read at 14ee12e7 : apps/web/app/free-recall/page.tsx (221 lines).
- **Headline findings:**
  - Connect it to a session. This page is the only passage-level free-recall surface in the app, and nothing in the review pipeline reads it. In feat(teaching): a per-course teaching system that changes what a session does #2230 passage-level...
  - Translate it. No translator, no keys, 221 lines of page copy and exercise text.
- **Still open at the tip:** That is now refuted: readDraft / writeDraft ( lib/free-recall-draft.ts ), restored in the mount effect at :39 - :45 and written after every score ( :65 ) and on entering the study phase ( :131 ). (last pass 2026-12-05)
- **Redesign it feeds:** none named in the audit
- **Full text:** #2336

## /generation (issue #2337)

- **What the page is for:** Source read at 14ee12e7 : apps/web/app/generation/page.tsx (82 lines) and apps/web/src/components/DesirableDifficultyStudio.tsx (1089 lines).
- **Headline findings:**
  - Persist something. Zero API calls and zero write paths on the largest studio in the family (1089 lines).
  - Name the technique on screen. The route is /generation and the component is DesirableDifficultyStudio ; a reader is being taught two different ideas under one page.
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2337

## /print (issue #2342)

- **What the page is for:** Nothing in the app links to /print .
- **Headline findings:**
  - The route is a shell-free print surface: a switch row ( PrintSheetSwitch ) and then either the deck sheet or the page sheet. That shape is right. What is messy is the chrome around it: the switch and the deck sheet's toolbar are...
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2342

## /notes (issue #2346)

- **What the page is for:** The editor cannot be reached from the list by URL.
- **Headline findings:**
  - Yes, at the structure level. /notes is one 510-line client component that is simultaneously a list, an editor, a toolbar, a supertag picker, a backlinks panel, a bullet→card miner and a regions panel ( NoteRegionsPanel ). The improvement...
  - Second, the editor's chrome is a single toolbar of icon buttons ( Bold , Heading , List , Link2 , Save , Pickaxe are all imported from lucide-react in one block) with no grouping: markdown formatting, saving, and "mine this into cards" sit...
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2346

## /graph (issue #2347)

- **What the page is for:** The page draws its own form controls.
- **Headline findings:**
  - It is dense rather than messy. The improvement is hierarchy: one canvas with a mode switch (Web / Prerequisites) instead of both toolbars visible at once, and the dependency linker moved behind an edit mode so reading the graph is not the...
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2347

## /exports (issue #2350)

- **What the page is for:**
- **Headline findings:**
  - The Full export card and the schedule cannot work in the real app. admin/export-bundles and admin/export-schedule check the client's actorId with assertClaim (account actor id) but the page can only send a workspace member row id (...
  - The subtitle contradicts the page. l7.export.page.subtitle reads "Take the member list or the audit log out as a file. Nothing here runs on a schedule." while the same page ships a weekly/monthly schedule, a run history and a paused/on...
- **Still open at the tip:** Earlier comments here were checked at 925a9e95 and earlier; this one confirms the claim still holds at main, which they could not. (last pass 2026-12-05)
- **Redesign it feeds:** none named in the audit
- **Full text:** #2350

## /reading/pen (issue #2351)

- **What the page is for:** The route exists only to open a sheet.
- **Headline findings:**
  - The page is a wrapper: back link, PageHeader , then a component whose whole body is one sentence and one button. It is not crowded, it is empty. The improvement is structural: draw the settings on the page itself (the sheet is the right...
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2351

## /reading/[id] (issue #2352)

- **What the page is for:** Nothing links to this route.
- **Headline findings:**
  - The page is thin by design: a centred column, one MotionSurface , then PdfReader or EpubReader chosen from the source's kind. What is messy is that it has no frame at all - no title bar, no back link, no breadcrumb - so a reader who...
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2352

## /journal (issue #2354)

- **What the page is for:** Seventeen raw <button> s and four raw <textarea> s in one file ( apps/web/app/journal/page.tsx , buttons at 318, 331, 344, 356, 363, 433, 441, 451, 467, 516, 526, 534, 551, 559; textareas at 485, 496, 505, 633).
- **Headline findings:**
  - 658 lines of client component doing four jobs: today's entry, the week's review ( /api/journal/weekly ), the reflections editor ( PUT /api/journal/reflections ), and an AI insight plus a "turn this into cards" flow ( POST /api/journal ,...
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2354

## /reading/highlights (issue #2356)

- **What the page is for:** The highlights list is read in full, with no limit.
- **Headline findings:**
  - The frame is clean and translated (title, subtitle, palette names all through s5rv5y.* ). What is messy is the density below it: a palette of four meaning inputs, a resurface panel, an export panel and then a list with twelve buttons and...
- **Still open at the tip:** The register Nothing open: the subtitle and headings are accurate, the export button says Markdown because that is what it produces, and no count is claimed that the page does not hold. (last pass 2026-12-05)
- **Redesign it feeds:** none named in the audit
- **Full text:** #2356

## /reading/lists (issue #2357)

- **What the page is for:** The page's title is printed twice.
- **Headline findings:**
  - Four panels in a two-column grid with no hierarchy: the lists themselves, "next up", saved views and export all have the same weight, and the duplicate heading above them makes the page start twice. Group it: the active list as the page's...
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2357

## /reading/split (issue #2358)

- **What the page is for:** A failed document read looks exactly like an empty document.
- **Headline findings:**
  - The panes are the page; the three utilities are secondary. Today they are stacked with the same spacing and no grouping, and each utility is its own panel with its own heading ( المستندات المفتوحة , قارن نسختين , انسخ اقتباسًا ). Move the...
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2358

## /backup (issue #2360)

- **What the page is for:**
- **Headline findings:**
  - The deck count renders twice, as "0 0 DECKS". SectionHeader count={decks.data?.decks.length} and the action span <span ref={deckCountRef}>{decks.data?.decks.length ?? 0}</span> {t('s4.el.backup.export.count')} are both in the same header (...
  - The page's second action is invisible and redundant. "Save config" is a btn-ghost with no border, background or icon, sitting under a filled "Sync now" pill; at 390 in both themes it reads as a heading, not a control. It is also redundant:...
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2360

## /backup/safety (issue #2361)

- **What the page is for:**
- **Headline findings:**
  - Nothing in the app links to this page. A search of apps/web/src and apps/web/app for backup/safety finds only the route-title entry, the API handler and the handler registry. The Full Replace restore on /backup creates these safety copies...
  - Every copy's size is printed in KB. fill(s.size, Math.max(1, Math.round(snap.bytes / 1024))) with size: '{n} KB' ( SafetyCopiesPanel.tsx:65-66 , safety-strings.ts ) turns a 40 MB copy into "40960 KB".
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2361

## /backup/legacy-scan (issue #2362)

- **What the page is for:**
- **Headline findings:**
  - Nothing in the app links to this page. A search of apps/web/src and apps/web/app for backup/legacy-scan finds only the route-title entry, the API handler and the handler registry. No nav item, no link from /backup , nothing.
  - The file picker is a <label> styled as a button around an sr-only input ( LegacyScanPanel.tsx:37-52 ). A <label> is not focusable, so tabbing lands on an invisible <input type="file"> : the visible "Check a backup file" control never shows...
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2362

## /reading (issue #2367)

- **What the page is for:**
- **Headline findings:**
  - Fix the desktop grid: the reading pane renders in the 260px column and a guest notice takes the 844px one (#s1, filed separately).
  - Give the page one primary action. Today 75 controls compete; the first reading control sits at y=1528 of a 5352px page. Directions A/B/C are in the redesign PR.
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2367

## /resurface (issue #2368)

- **What the page is for:**
- **Headline findings:**
  - Stop printing strength 0.44 : it is the default a new row gets, presented as a measurement (filed separately).
  - Put the day's decision above the "Add an excerpt" form. Today the form is y=119 and the excerpt is y=272.
- **Still open at the tip:** That may be the intent (the new excerpt should be eligible today), but then the sentence in the comment and in section 6 is wrong, and the two-device agreement the comment reasons about does not hold across an add... (last pass 2026-12-05)
- **Redesign it feeds:** none named in the audit
- **Full text:** #2368

## /analytics (issue #2374)

- **What the page is for:** The page has no charts, it has divs.
- **Headline findings:**
  - It is one 593-line client component with nine stacked panels and no internal navigation: header, insights, today, retention + score, forecast, heatmap, calibration + trainer, time-of-day, hour accuracy, focus leak. Every panel is a...
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2374

## /private-vault (issue #2381)

- **What the page is for:**
- **Headline findings:**
  - The vault has no way out and no backup. It lives in window.localStorage through PrivateVaultController ( PrivateVaultStudio.tsx:78-92 ), there is no export control anywhere on the page (only VaultCsvImport , which is one-way), and /backup...
  - The limits panel is honest about five things and silent about the sixth. privatevault.limits.1-5 ( packages/core/src/i18n/catalogs/lanes/l5-security-vault.ts:91-100 ) covers at-rest protection, a forgotten passphrase, the device-local...
- **Still open at the tip:** The first finding still holds at main: the page has no export control. (last pass 2026-12-05)
- **Redesign it feeds:** none named in the audit
- **Full text:** #2381

## /reading/studio (issue #2382)

- **What the page is for:** The library is fetched five times per view, each response carrying every document's full text.
- **Headline findings:**
  - The panels are real and each does a job, but they are laid out as eight equal siblings. The reader's mental model has three groups: what is on the shelf (shelf, progress), what they left in the text (annotations, citations), and how the...
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2382

## /reading/tools (issue #2388)

- **What the page is for:** This route is a demo of core modules, not a tool.
- **Headline findings:**
  - The layout is tidy: three cards, consistent spacing, one accent quote. The mess is content, not composition: an English demo page inside an Arabic product, sitting in the reading sub-nav between "lists" and "side by side" as if it were a...
- **Still open at the tip:** The sub-nav finding still holds at this head /reading/tools is still a peer entry in src/components/reading/ReadingSubNav.tsx:28 ( { href: '/reading/tools', key: 'l6.nav.tools' } ), so a reader still reaches a page of... (last pass 2026-12-05)
- **Redesign it feeds:** none named in the audit
- **Full text:** #2388

## /vault-health (issue #2389)

- **What the page is for:**
- **Headline findings:**
  - The page holds raw secrets and does not clear them when the vault locks. VaultHealthStudio keeps the pasted list in text state and the report in report state ( src/components/VaultHealthStudio.tsx:58-60 ). There is no subscription to the...
  - Accepted reuse marks are keyed by line position, so they suppress unrelated groups. A group's key is bucket.map(i => i.id).sort().join('|') ( packages/core/src/vault/health.ts:196-202 ) and the page builds those ids as line-${index + 1} ....
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2389

## /s/[publicId]/[[...path]] (issue #2391)

- **What the page is for:** The page read has no rate limit.
- **Headline findings:**
  - The route file is 16 lines and delegates to PublicSitePage (372 lines), which is the right split. The visitor-facing surface is a reading page with navigation, a search box, a print path and a "save a copy" path, all in one component. The...
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2391

## /audio-commute (issue #2392)

- **What the page is for:** Evidence basis: read on main (clone of Agono0/learning-hub at 04:54 EET, 2026-12-05): apps/web/app/audio-commute/page.tsx (559 lines), apps/web/src/components/AudioCommuteStudio.tsx (470 lines), src/server/handlers/audio/circadian/commute/route.ts ,...
- **Headline findings:**
  - Two full implementations of the same session sit on one page. The classic view is a 200-line state machine in the page ( phase , currentIndex , inputs , the 100 ms pause timer, page.tsx:196-300 ); the studio is a separate component with...
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2392

## /share/[token] (issue #2395)

- **What the page is for:** The reader throws away everything the link granted.
- **Headline findings:**
  - The route file is 19 lines and delegates to ShareReader (132 lines), the cleanest split in the slice. The reader is a single panel: title, workspace name, flattened text, and a refusal state. It is not messy; it is thin. The visitor-facing...
- **Still open at the tip:** a capability bar states what the link lets the visitor do, and says "comment (sign in first)" for the comment access an anonymous visitor does not hold ( ShareReader.tsx:40 , :218 ) the route returns the page's blocks... (last pass 2026-12-05)
- **Redesign it feeds:** none named in the audit
- **Full text:** #2395

## /inbox (issue #2396)

- **What the page is for:** The triage list has no exit motion.
- **Headline findings:**
  - This is the healthiest page I have audited in this program, and the file says why in its own header: captures arrive from the HUD, the extension and the CLI, and each one is accepted into a note or a card (deck always chosen here, no...
- **Still open at the tip:** One claim in the body does not hold. (last pass 2026-12-05)
- **Redesign it feeds:** none named in the audit
- **Full text:** #2396

## /share/plan/[token] (issue #2397)

- **What the page is for:** "Today" is UTC, not the reader's day.
- **Headline findings:**
  - Not messy: 75 lines, one query, one mutation, three states. The mess is at the boundary: SharedPlanPage computes a date, classifies errors by string, and mounts a second panel ( CopiedPlansPanel ) inside the shared view's success branch,...
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2397

## /file-quarantine (issue #2398)

- **What the page is for:**
- **Headline findings:**
  - A scan verdict applied here cannot be told apart from a scanner's. The API takes an optional reason ( src/server/handlers/security/quarantine/route.ts , bodySchema ), and the page never sends one. All three verdicts are variant="ghost"...
  - The manual stand-in is disclosed in one hint and nowhere else. The file-id hint says "Uploads do this in the same transaction that writes the file; until uploads exist, name the file here" ( quarantine.queue.field.fileIdHint ), which is...
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2398

## /reading/welcome (issue #2400)

- **What the page is for:** "Keep a copy in my library" fails silently.
- **Headline findings:**
  - The route is well organised: a marked-up sample, one section for the three ways in, one for the reader's defaults, one accessibility screen with a live preview, and a tour at the end. The density is the only strain: on first run the sample...
- **Still open at the tip:** Re-read at 8ccecd9 : all three register items still hold there, and the new finding below is present at both refs. (last pass 2026-12-05)
- **Redesign it feeds:** none named in the audit
- **Full text:** #2400

## /analogy (issue #2403)

- **What the page is for:** Source read at 14ee12e7 : apps/web/app/analogy/page.tsx (97 lines) and apps/web/src/components/AnalogicalTransferStudio.tsx (895 lines).
- **Headline findings:**
  - Persist the mappings. Zero API calls: the reader builds source-to-target mappings and the app keeps none of them, so transfer (the whole point of analogy) is unmeasurable.
  - Name the two domains on screen. The exercise is mapping a source onto a target; the page never labels which is which once the exercise starts.
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2403

## /courses (issue #2404)

- **What the page is for:** Page audit of /courses , the catalog.
- **Headline findings:**
  - Course titles truncate: needs 222px, gets 204px (four of four courses). Course names are cut off in the courses catalog at 390 #2291
  - The starter-library rows collapse to a column of wrapped text: flex-1 ( flex: 1 1 0% ) inside a wrapping row. fix(courses): the starter-library rows collapse to a column of wrapped text at 390 #2246
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** #2235
- **Full text:** #2404

## /apprenticeship (issue #2405)

- **What the page is for:** Source read at 14ee12e7 : apps/web/app/apprenticeship/page.tsx (60 lines) and apps/web/src/components/CognitiveApprenticeshipStudio.tsx (1067 lines).
- **Headline findings:**
  - Name the six methods. Cognitive apprenticeship is modelling, coaching, scaffolding, articulation, reflection and exploration. The page never lists which of the six the studio actually delivers, and 1067 lines is enough room to deliver some...
  - Fade the scaffolding explicitly. The method's core is that support withdraws as competence grows; the page should show the fade rather than imply it.
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2405

## /argumentation (issue #2406)

- **What the page is for:** Source read at 14ee12e7 : apps/web/app/argumentation/page.tsx (22 lines) and apps/web/src/components/ArgumentationStudio.tsx (686 lines).
- **Headline findings:**
  - Translate it. No translator, no keys: the page and the studio are English only, including the claim-evidence-reasoning labels that are the technique's vocabulary.
  - Give the page a header. The 22-line shell is MotionSurface and the studio; every sibling states its technique above the exercise.
- **Still open at the tip:** What still holds from the audit: no translator and no keys in the page or the studio, no page header, and the CER structure is one editor rather than three labelled fields. (last pass 2026-12-05)
- **Redesign it feeds:** none named in the audit
- **Full text:** #2406

## /planner (issue #2407)

- **What the page is for:** Give the page one primary action.
- **Headline findings:**
  - panels controls page height first working control type voices above fold sideways scroll (en)
  - /planner today 29 75 9,432 px "Subscribe to the study calendar feed" @ y=224 7 68 px
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2407

## /reading/book/[id] (issue #2408)

- **What the page is for:** The book family has no authorizer.
- **Headline findings:**
  - The page is three files: a 21-line server page, a 14-line route wrapper, and a 1,465-line reader. The mess is entirely inside the reader: it owns the EPUB viewport, the toolbar, position persistence, preference persistence, highlight...
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2408

## /mindmap (issue #2409)

- **What the page is for:** The page has no translations at all.
- **Headline findings:**
  - It is two things at once: a radial SVG editor ( src/components/InteractiveMindmapStudio.tsx , 427 lines) and a markdown outline panel with flashcard extraction, side by side in a lg:col-span-3 split. The UI/UX improvement is making the...
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2409

## /categorization (issue #2411)

- **What the page is for:** Source read at 14ee12e7 : apps/web/app/categorization/page.tsx (28 lines) and apps/web/src/components/PrototypeExemplarStudio.tsx (1242 lines).
- **Headline findings:**
  - The best-wired page in the technique family has the thinnest shell. 10 API call sites to /api/prototype-exemplar ( PrototypeExemplarStudio.tsx:133, 196, 230, 251, 272, 291, 319, 332, 1085, 1101 ) and a 1242-line studio, behind a 28-line...
  - Say which theory the exercise tests. Prototype versus exemplar models make different predictions; the page never says which one the reader is being measured against.
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2411

## /cognitive-load (issue #2412)

- **What the page is for:** Source read at 14ee12e7 : apps/web/app/cognitive-load/page.tsx (106 lines) and apps/web/src/components/CognitiveLoadStudio.tsx (1025 lines).
- **Headline findings:**
  - A page about cognitive load that stores nothing and translates nothing is the sharpest irony in the family: 1025 lines, zero API calls, zero translator, zero keys.
  - Say which load model the page uses. Intrinsic, extraneous and germane load are the vocabulary; the page does not name them, so a reader cannot map the exercise to the idea.
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2412

## /complex-problem-solving (issue #2413)

- **What the page is for:** Source read at 14ee12e7 : apps/web/app/complex-problem-solving/page.tsx (27 lines) and apps/web/src/components/ComplexProblemSolvingStudio.tsx (511 lines).
- **Headline findings:**
  - Persist the solution path. Zero API calls on a page about solving multi-step problems; the path is the whole artefact and it is discarded.
  - Add the page header. 27-line shell with no PageHeader ; the technique is never named at page level.
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2413

## /pages/* (issue #2414)

- **What the page is for:** The bare /pages route is a 404.
- **Headline findings:**
  - /pages is not one page, it is a namespace with no door. Two of its four children are real editors, one is a print view, and one ( /pages/aliases , 238 lines) is a complete, translated, RTL-aware alias editor with real refusal handling —...
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2414

## /permissions (issue #2415)

- **What the page is for:**
- **Headline findings:**
  - A failed permission snapshot is a dead end. if (snapshot.isError) return <Callout tone="danger">…</Callout> ( src/components/PermissionCenter.tsx:158-165 ). There is no retry and no way back into the page short of a reload, on the one...
  - Status words fall back to hardcoded English. STATUS_PRESENTATION carries literal labels ( 'Granted' , 'Denied' , 'Not asked yet' , 'Check in OS settings' , 'Not on this platform' ) and pc.status(s, fallback) uses them whenever...
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2415

## /course-authoring (issue #2416)

- **What the page is for:** Page audit of /course-authoring .
- **Headline findings:**
  - The page is a workbench, not a reading surface, and its shape is honest: source on one side, panels for review, restructure, objectives, export and compare/merge. What is messy is the navigation: six equal-weight buttons switching content,...
  - Improvement: one line at the top stating the course's state (parsed / N problems / ready to publish), the tab row from the kit with the current step marked, and the publish check reduced to a verdict plus a count that opens the detail.
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2416

## /conceptual-change (issue #2417)

- **What the page is for:** Source read at 14ee12e7 : apps/web/app/conceptual-change/page.tsx (26 lines) and apps/web/src/components/OntologicalShiftStudio.tsx (1061 lines).
- **Headline findings:**
  - Translate it. No translator, no keys, on a 1061-line studio whose subject is conceptual change: the vocabulary the reader has to learn is exactly what is untranslated.
  - Add the header. 26-line shell, no PageHeader ; the technique is never named at page level.
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2417

## /consistency (issue #2418)

- **What the page is for:** Source read at 14ee12e7 : apps/web/app/consistency/page.tsx (74 lines), apps/web/src/components/consistency/ConsistencyView.tsx (397 lines), apps/web/src/components/consistency/copy.ts and consistency-lane-catalogs.ts .
- **Headline findings:**
  - It is the only page in the lane with its own copy module and lane catalogs , which is the right pattern and should be the template for the twelve technique pages that hardcode English.
  - Say what a day counts as. The rules live in packages/core/src/goals/streak-rules.ts and the page never states them, so a broken streak is unexplainable to the reader.
- **Still open at the tip:** So the consequence named above - one reader's streak report reachable by another - does not hold at this handler. (last pass 2026-12-05)
- **Redesign it feeds:** none named in the audit
- **Full text:** #2418

## /constellation (issue #2419)

- **What the page is for:** Source read at 14ee12e7 : apps/web/app/constellation/page.tsx (637 lines) and apps/web/src/components/ConstellationStudio.tsx (937 lines).
- **Headline findings:**
  - The page owns the API and the studio owns nothing : 6 API calls in the 637-line page, 0 in the 937-line studio. That is the opposite split from every other page in the family and it means the studio cannot be reused or tested alone.
  - No MotionSurface . This is one of the few pages with GSAP but no motion-system registration.
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2419

## /voice-tutor (issue #2422)

- **What the page is for:** Evidence basis: read on main (clone of Agono0/learning-hub at 04:54 EET, 2026-12-05): apps/web/app/voice-tutor/page.tsx (484 lines), src/lib/audio-engine.ts (the speech helpers it calls), src/server/handlers/tutor/voice-session/route.ts ,...
- **Headline findings:**
  - The shape is clean: a setup panel, then a session panel with a rung tracker, a mic, a transcript and a fallback input. What crowds it is the setup panel: a Callout explaining the generation effect ( :228-236 ), a deck select, a topic...
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2422

## /causal (issue #2423)

- **What the page is for:** Source read at 14ee12e7 : apps/web/app/causal/page.tsx (102 lines) and apps/web/src/components/CounterfactualStudio.tsx (710 lines).
- **Headline findings:**
  - Nothing is stored and there is a route test for a route the page never calls. The page has 0 API calls, the studio has 0, yet causal-route-actions.test.ts exists. Either the page lost its data path or the test covers a handler nothing on...
  - Translate it. No translator, no keys, 710 lines of English exercise copy.
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2423

## /context-variability (issue #2424)

- **What the page is for:** Source read at 14ee12e7 : apps/web/app/context-variability/page.tsx (332 lines).
- **Headline findings:**
  - Translate it. No translator, no keys, 332 lines of page copy and exercise text.
  - No motion registration. No MotionSurface and no GSAP: the page is static while every sibling animates through the system.
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2424

## /audio-packs (issue #2425)

- **What the page is for:** Evidence basis: read on main (clone of Agono0/learning-hub at 04:54 EET, 2026-12-05): apps/web/app/audio-packs/page.tsx (6 lines), src/components/audio-packs/AudioPacksScreen.tsx (272 lines), src/components/audio-packs/refusals.ts ,...
- **Headline findings:**
  - Three panels stacked in one column: listings, update check, submit. The first two are reader-facing, the third is publisher-facing, and they have equal weight on the page, so a reader looking for "what packs do I have" scrolls past a JSON...
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2425

## /contrasting (issue #2426)

- **What the page is for:** Source read at 14ee12e7 : apps/web/app/contrasting/page.tsx (31 lines) and apps/web/src/components/ContrastingCasesStudio.tsx (637 lines).
- **Headline findings:**
  - Persist the comparison. Zero API calls: contrasting cases is a comparison exercise and the comparison is discarded.
  - Add the header. 31-line shell with no PageHeader ; the technique is never named at page level.
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2426

## /diagnostics (issue #2427)

- **What the page is for:** Stop the hub from running a full integrity scan on mount: the data-integrity card calls the scan endpoint ( apps/web/app/diagnostics/page.tsx:82-85 ) just to print a summary line, so opening the hub costs a whole-database scan.
- **Headline findings:**
  - Not messy in structure, messy in repetition: eight near-identical <Link> cards with a duplicated class string, two different border treatments ( border-neutral-200 dark:border-(--hub-border) here, border-neutral-200 elsewhere in the app's...
  - Render not available: a full next build OOMs on this box and these pages need an owner session, so this section is code-grounded, not a render.
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2427

## /tutor (issue #2428)

- **What the page is for:** Evidence basis: read on main (clone of Agono0/learning-hub at 04:54 EET, 2026-12-05): apps/web/app/tutor/page.tsx (681 lines), src/components/TransportPanel.tsx (interface only), src/lib/query-keys.ts , src/components/nav.ts ,...
- **Headline findings:**
  - The page is one chat panel plus three panels that appear under it once a session exists (summary, sessions, hints), each wrapped in its own MotionSurface ( :419 , :509 , :618 , :655 ). The chat is the job; the three panels below it are all...
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2428

## /curiosity (issue #2429)

- **What the page is for:** Source read at 14ee12e7 : apps/web/app/curiosity/page.tsx (59 lines) and apps/web/src/components/InformationGapStudio.tsx (919 lines).
- **Headline findings:**
  - One translated key in a 919-line studio. The translator is wired and then barely used, which is worse than not wiring it: the page looks translated and is not.
  - Translate it properly. No keys on the page itself, one in the studio.
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2429

## /terms (issue #2430)

- **What the page is for:** Evidence basis: read on main (clone of Agono0/learning-hub at 04:54 EET, 2026-12-05): apps/web/app/terms/page.tsx (9 lines), src/components/TermsGlossary.tsx (633 lines), src/components/terms/terms-views.tsx , src/server/handlers/terms/route.ts ,...
- **Headline findings:**
  - Three tabs (terms, course, lookup) over one workspace's dictionary, with the filter row, the CSV round trip and the add form all inside the first tab ( :373-470 ). The add form sits between the filters and the list, so the reader scrolls...
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2430

## /course-authoring/changelog (issue #2431)

- **What the page is for:** Page audit of /course-authoring/changelog .
- **Headline findings:**
  - It is the tidiest of the authoring pages: kit Panel s, kit Tabs , EmptyState per tab (324), a retry control. The mess is at the edges: three free-standing inputs (course, edition, workspace) above the work, a load button that can be...
- **Still open at the tip:** The body's other claim, that nothing links from /course-authoring , is not addressed by it and stands unrefuted. (last pass 2026-12-05)
- **Redesign it feeds:** none named in the audit
- **Full text:** #2431

## /course-authoring/hand-marks (issue #2432)

- **What the page is for:** Page audit of /course-authoring/hand-marks .
- **Headline findings:**
  - Structurally it is careful: section aria-labelledby per block (259), role="status" aria-live="polite" on load (119), aria-pressed on the match toggles (381), a Skeleton while loading. It is a long form (707 lines) and its density at 390 is...
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2432

## /access (issue #2433)

- **What the page is for:**
- **Headline findings:**
  - File and line: src/components/AccessOverview.tsx:44-58 (the load callback and the useEffect ), src/components/AccessOverviewView.tsx:138-145 (the only loading branch).
  - Symptom: selected changes call load(selected) , and the response is written to data whenever it arrives. There is no loading flag, no request identity, and no abort, so the previous workspace's detail stays on screen while the next one...
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2433

## /course-authoring/report (issue #2434)

- **What the page is for:** Page audit of /course-authoring/report .
- **Headline findings:**
  - No: 167 lines, kit Panel , TextField , Badge , Button , Callout , EmptyState . It is the cleanest authoring page by size. Its problem is not layout but purpose - a standalone page whose single input a learner cannot fill.
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2434

## /diagnostics/direction (issue #2435)

- **What the page is for:** Move the panel's copy into the shared catalog.
- **Headline findings:**
  - The layout is calm and the flow is right (paste, verdict, list, rewritten output). What is messy is the styling contract: the panel sets dir itself ( :112 ) and prints its own ← / → glyph ( :132 ) rather than using @/ui 's Bidi , and it...
  - Render not available: next build OOMs on this box and the page needs an owner session, so this section is code-grounded.
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2435

## /interactivity (issue #2436)

- **What the page is for:** Source: apps/web/app/interactivity/page.tsx (93 lines) and apps/web/src/components/ElementInteractivityStudio.tsx (1056 lines) at 14ee12e7 .
- **Headline findings:**
  - Its own instance of the family defect, stated once: the studio discards the exercise. 1056 lines, zero API calls, and no translator either, so it is both unpersisted and untranslated, which puts it in the worst group of the batch.
  - Element interactivity needs a comparison. The technique is about how much a learner must hold in mind; the page shows one task at a time and never contrasts high- against low-interactivity versions.
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2436

## /interference (issue #2437)

- **What the page is for:** Source: apps/web/app/interference/page.tsx (302 lines) at 14ee12e7 .
- **Headline findings:**
  - Say which interference. Proactive (old learning blocks new) and retroactive (new blocks old) are opposite predictions; the page never says which one the exercise demonstrates.
  - The 302-line page holds everything : layout, exercise and copy. Split the exercise out so it can be tested alone.
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2437

## /quotes (issue #2438)

- **What the page is for:** Tags are typed as a comma-separated string while the app already has a chip picker and a tag vocabulary.
- **Headline findings:**
  - No. This is the most complete surface I have audited: a daily hero, an add form, filters (search, language chips, tag chips, favourites), a grid of cards with favourite/hide/edit/delete, an excerpts panel, translated through a lane catalog...
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2438

## /interleaving (issue #2439)

- **What the page is for:** Source: apps/web/app/interleaving/page.tsx (104 lines) and apps/web/src/components/InterleavingStudio.tsx (664 lines) at 14ee12e7 .
- **Headline findings:**
  - The page demonstrates interleaving while the app's real session already does it ( buildSession round-robins decks), and nothing connects the two. The studio shows the effect; the review pipeline already applies it; the reader cannot tell.
  - No translator, no keys : 664 lines of English exercise copy about a technique whose whole point is comparing conditions.
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2439

## /course-path (issue #2440)

- **What the page is for:** Page audit of /course-path .
- **Headline findings:**
  - Not in structure: seven Panel s in one column with a per-module <section aria-label> (109), two empty states (170, 377), an example loader. It is a single long form, and at 390 that is a lot of scrolling between "Your skill levels" and the...
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2440

## /diagnostics/flags (issue #2441)

- **What the page is for:** Fix the channel: apps/web/src/components/diagnostics/FeatureFlagsPanel.tsx:169 derives it from process.env.NODE_ENV === 'production' ? 'prod' : 'dev' .
- **Headline findings:**
  - Three stacked <ul> s with divide-y and no columns: flag key, kind, value, owner and expiry are inline <span> s that wrap into a sentence ( :194-216 ), so a list of more than a few flags is unreadable. A table (key | kind | value | reason |...
  - Render not available: next build OOMs on this box and the page needs an owner session.
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2441

## /metacognition (issue #2442)

- **What the page is for:** Source: apps/web/app/metacognition/page.tsx (101 lines) and apps/web/src/components/MetacognitionStudio.tsx (892 lines) at 14ee12e7 .
- **Headline findings:**
  - A translator is imported and used once in 892 lines. Partial i18n is worse than none: the page looks translated and is not.
  - It calls /api/cognitive/metacognition (2 call sites) but the reader's calibration is not shown back to them. Metacognition is measured by the gap between confidence and correctness, and the page does not display that gap.
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2442

## /model-inquiry (issue #2443)

- **What the page is for:** Source: apps/web/app/model-inquiry/page.tsx (18 lines) and apps/web/src/components/ModelInquiryStudio.tsx (826 lines) at 14ee12e7 .
- **Headline findings:**
  - 18-line shell, no PageHeader , no translator, 826-line studio with zero API calls : its own instance of the family defect, and the thinnest shell in the batch.
  - Say what the model is. Model-based inquiry means proposing, testing and revising a model; the page never states which model the reader is working with.
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2443

## /access/grants (issue #2444)

- **What the page is for:**
- **Headline findings:**
  - File and line: src/components/access/AccessGrantPanel.tsx:125-128 (the localStorage.getItem('pages-active-workspace') read) and :165-169 (the "no workspace" branch).
  - Symptom: the panel never asks which workspace. It reads pages-active-workspace from localStorage , a key another screen writes, and when that key is absent it renders an EmptyState saying there is no workspace, with no control to choose...
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2444

## /diagnostics/duplicates (issue #2445)

- **What the page is for:** Findings whose key is not one of the three in SET_COPY ( page.tsx:51-57 ) render the raw machine key as the title ( :141 copy ? t(copy.title) : finding.key ), so a new detector ships an untranslated slug onto an Arabic page.
- **Headline findings:**
  - Not messy. One card per finding, a badge, a mono group value, a collapsible detail, an unchecked section and a deferred callout. The weakness is that the group value ( :150 ) is inert text: the whole point of a duplicate report is to go...
  - Render not available: next build OOMs on this box and the page needs an owner session.
- **Still open at the tip:** The UI and UX items in the comment above are unaffected and still stand. (last pass 2026-12-05)
- **Redesign it feeds:** none named in the audit
- **Full text:** #2445

## /curriculum (issue #2446)

- **What the page is for:** Page audit of /curriculum .
- **Headline findings:**
  - By size, yes: one file holds the tree, the skill radar, recommendations, the exam plan, reading sources, a generation flow and a remedial panel - five screens of state in one route. It uses the system properly ( MotionSurface 24,...
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** #2235
- **Full text:** #2446

## /tags (issue #2447)

- **What the page is for:** The route has no navigation entry, and the code says someone else was going to add it.
- **Headline findings:**
  - Not messy; unfinished at the edges. The pane already does the hard parts: counts, a detail view per tag, rename, merge, delete, recent-colour memory, and forgiving suggestions ( suggestTagFix ) for near-miss names. The UI/UX improvement is...
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2447

## /bookmarks (issue #2448)

- **What the page is for:** No nav entry. src/components/nav.ts has no /bookmarks href (checked).
- **Headline findings:**
  - Two products on one route is the mess. Split them and the bookmarks surface becomes a list with filters and actions, which is what it already is underneath.
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2448

## /diagnostics/note-card-links (issue #2449)

- **What the page is for:** The repair runs on a single click with no confirmation.
- **Headline findings:**
  - Clean and short. Header, state badge, two summary cards, a "why" line, two buttons, then the result block. The mess is in the action row: Repair (writes) and Recheck (reads) are adjacent, equal-weight buttons. Move the write into its own...
  - Render not available: next build OOMs on this box and the page needs an owner session.
- **Still open at the tip:** The UI and UX items in the comment above are unaffected by this and still stand. (last pass 2026-12-05)
- **Redesign it feeds:** none named in the audit
- **Full text:** #2449

## /workspace-admin (issue #2450)

- **What the page is for:** File and line: src/components/workspace-admin/WorkspaceAdminConsole.tsx:186-200 ( const name = window.prompt(...) then a PATCH ), and src/components/workspace-admin/DangerZonePanel.tsx:185-193 (a second window.prompt for a confirmation string).
- **Headline findings:**
  - The console is well organised for its size: one workspace picker, an "acting as" line, the identity rename, an activity note, then eight tabs, and each panel runs the server's own rule before sending anything.
  - Eight tabs is a lot for one screen, and the last one is the danger zone; a person scrolling the tab strip can reach an irreversible surface in one click.
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2450

## /peer-instruction (issue #2451)

- **What the page is for:** Source: apps/web/app/peer-instruction/page.tsx (34 lines) and apps/web/src/components/PeerInstructionStudio.tsx (835 lines) at 14ee12e7 .
- **Headline findings:**
  - Peer instruction is a two-phase protocol and the page has no second phase. The technique is: answer alone, discuss, answer again, compare. The studio scores one pass, so the thing that makes peer instruction work (the change between...
  - The page is translated (2 call sites, 1 key) and the 835-line studio is not translated at all , so every word the reader actually reads is English.
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2451

## /productive-failure (issue #2452)

- **What the page is for:** Source: apps/web/app/productive-failure/page.tsx (34 lines) and apps/web/src/components/ProductiveFailureStudio.tsx (1252 lines) at 14ee12e7 .
- **Headline findings:**
  - 1252 lines, zero API calls, zero translated keys : the largest untranslated studio in the family and the second largest overall. Every defect below is downstream of that.
  - The page has no failure phase. Productive failure is: attempt before instruction, fail, then consolidate. The studio runs an attempt and then shows the answer, with no separation between the failure and the consolidation, so the technique...
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2452

## /prototype-exemplar (issue #2453)

- **What the page is for:** Source: apps/web/app/prototype-exemplar/page.tsx (19 lines) at 14ee12e7 .
- **Headline findings:**
  - This route renders the same component as /categorization. app/categorization/page.tsx and app/prototype-exemplar/page.tsx both render PrototypeExemplarStudio with no props. Two routes, one page. Everything a reader does on one is a second...
  - It is the only page in the batch with a hardcoded English title and subtitle and no translator. /categorization localizes the same strings through t('s4.page.categorization.title') ; this route writes them as literals, so the same page is...
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2453

## /reciprocal-teaching (issue #2454)

- **What the page is for:** Source: apps/web/app/reciprocal-teaching/page.tsx (22 lines) and apps/web/src/components/ReciprocalTeachingStudio.tsx (743 lines) at 925a9e95 .
- **Headline findings:**
  - No PageHeader . The page opens straight into the studio, the only one of those in that state with API calls behind it.
  - The studio calls /api/reciprocal-teaching (3 call sites) and the page is untranslated , so the best-instrumented part of the page has the worst presentation.
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2454

## /representations (issue #2455)

- **What the page is for:** Source: apps/web/app/representations/page.tsx (25 lines) and apps/web/src/components/RepresentationalFluencyStudio.tsx (819 lines) at 925a9e95 .
- **Headline findings:**
  - The best-translated studio in the family (48 keys) and the page above it has no PageHeader and no translator , so the page's own framing is English above a translated exercise.
  - 2 API calls and no stored fluency record. Translation between representations is scored per attempt and then dropped, so the "fluency" in the name is not tracked over time.
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2455

## /diagnostics/outbound (issue #2456)

- **What the page is for:** Almost everything on this page is English even in Arabic.
- **Headline findings:**
  - Three plain lists, one screen, max-w-3xl . It reads like a test log, which it nearly is. The design would carry more weight if the URL rows showed the decision first (allowed / blocked) and the reason as secondary text, and if the address...
  - Render not available: next build OOMs on this box and the page needs an owner session.
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2456

## /anchored (issue #2458)

- **What the page is for:** 630 lines with zero translation calls.
- **Headline findings:**
  - It is a research instrument presented as a product page: theory in the metadata, a HUD, tabs, and forms. The UI/UX improvement is order: the task first, the theory second, and progress visible while calibration runs.
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2458

## /scaffolding (issue #2459)

- **What the page is for:** Source: apps/web/app/scaffolding/page.tsx (105 lines) and apps/web/src/components/WorkedExampleStudio.tsx (1473 lines) at 14ee12e7 .
- **Headline findings:**
  - The largest component in the repo, the most API calls in the family (13), and not one translated key. WorkedExampleStudio.tsx is 1473 lines against 13 call sites on /api/scaffolding , and the 105-line page above it has no translator...
  - 1473 lines in one component. Fading scaffolds, worked examples, self-explanation prompts and a mastery estimate all live in one file, so every one of them is untestable alone and any change risks the rest.
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2459

## /knowledge-space (issue #2460)

- **What the page is for:** 657 lines with zero translation calls , and the route file hard-codes its own PageHeader title and subtitle in English ("Knowledge Space Theory & Adaptive Prerequisite Studio", citing Doignon & Falmagne).
- **Headline findings:**
  - It is the most theory-dense screen in the batch: knowledge structures, surmise relations, well-graded spaces, Markovian assessment, cited in the header. The UI/UX improvement is a single visible sequence (load structure, diagnose, generate...
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2460

## /self-explanation (issue #2461)

- **What the page is for:** Source: apps/web/app/self-explanation/page.tsx (100 lines) and apps/web/src/components/SelfExplanationStudio.tsx (781 lines) at 14ee12e7 .
- **Headline findings:**
  - Its own instance of the family defect: the reader writes an explanation in their own words, the most personal artefact in the whole technique family, and 781 lines of studio store none of it. Zero API calls.
  - No translator, no keys , so the prompts that are supposed to elicit the reader's own words are fixed English.
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2461

## /spatial (issue #2462)

- **What the page is for:** Source: apps/web/app/spatial/page.tsx (30 lines) and apps/web/src/components/SpatialCognitionStudio.tsx (1167 lines) at 14ee12e7 .
- **Headline findings:**
  - No PageHeader on a 1167-line studio that stores attempts on /api/spatial/attempts (3 call sites, 43 translated keys). The best-translated large studio in the batch has no page title above it.
  - A spatial task with no spatial rendering. The studio presents the task in text and form controls; mental rotation and spatial visualisation need the figure, and there is no canvas or SVG scene in the page or the studio shell.
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2462

## /successive-relearning (issue #2464)

- **What the page is for:** Source: apps/web/app/successive-relearning/page.tsx (98 lines) and apps/web/src/components/SuccessiveRelearningStudio.tsx (580 lines) at 14ee12e7 .
- **Headline findings:**
  - Six API call sites on /api/practice/successive-relearning and zero translated keys , so the most procedural page in the batch, the one a reader returns to across days, is English only.
  - The schedule is the technique and the page does not show it. Successive relearning means short spaced retrievals to a criterion; the studio runs today's round and never shows the rounds ahead or how many the reader has reached criterion on.
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2464

## /system-dynamics (issue #2465)

- **What the page is for:** Source: apps/web/app/system-dynamics/page.tsx (24 lines) and apps/web/src/components/SystemDynamicsStudio.tsx (717 lines) at 14ee12e7 .
- **Headline findings:**
  - A systems page with no simulation. System dynamics means stocks, flows, feedback loops and their behaviour over time; the studio collects responses about a described system and never runs the loop, so the reader cannot see the behaviour...
  - No time axis anywhere. Every claim the technique makes is about behaviour over time; a page with no chart of a variable against time cannot show it.
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2465

## /workspace-audit (issue #2466)

- **What the page is for:**
- **Headline findings:**
  - File and line: src/components/WorkspaceAuditStudio.tsx:105-124 (the members fetch, its .catch(() => alive && setMembers([])) , and the viewerId default), :288-306 (the picker).
  - Symptom: the viewer select is what the audit is read as , and the server decides what that person may see. If the members request fails, members becomes [] , viewerId keeps its previous value or stays empty, the picker renders with no...
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2466

## /exam-sim (issue #2467)

- **What the page is for:** Evidence basis: read on main (clone of Agono0/learning-hub at 04:54 EET, 2026-12-05): apps/web/app/exam-sim/page.tsx (994 lines), src/components/AdaptiveExamStudio.tsx (756 lines), src/components/exam-profiles/ExamResumeBanner.tsx , src/lib/exam-pace.ts ,...
- **Headline findings:**
  - Two views in one file: a studio/classic toggle ( :389 ) swaps AdaptiveExamStudio for a 500-line classic flow, and both are rendered from the same 994-line component. The classic flow is three screens (setup, exam, results) selected by...
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2467

## /pretest (issue #2468)

- **What the page is for:** Evidence basis: read on main (clone of Agono0/learning-hub at 04:54 EET, 2026-12-05): apps/web/app/pretest/page.tsx (70 lines), src/components/PretestingLab.tsx (363 lines), src/components/nav.ts , src/components/CommandPalette.tsx .
- **Headline findings:**
  - The page is one column and reads well: protocol banner, active loop, telemetry, hypercorrection list. What crowds it is that the protocol banner explains the science in four lines at the top of every session ( :133-141 ), above the card...
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2468

## /retrieval-forgetting (issue #2469)

- **What the page is for:** Evidence basis: read on main (clone of Agono0/learning-hub at 04:54 EET, 2026-12-05): apps/web/app/retrieval-forgetting/page.tsx (306 lines), src/components/nav.ts , src/components/CommandPalette.tsx .
- **Headline findings:**
  - Three panels stacked (report, rescue queue, competing groups) plus a fourth for history, with a filter row above them. The page's job is "show me what I am about to forget and let me rescue it", and the report panel spends its first two...
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2469

## /diagnostics/spec-honesty (issue #2471)

- **What the page is for:** Every citation links to the branch head , not the measured commit.
- **Headline findings:**
  - The cleanest screen in the family. Three count cards, then three lists, each row a real link with the id and path:line in mono. The dashed border on the unpinned card ( :114 ) is a deliberate, correct signal that it is a different kind of...
  - Render not available: next build OOMs on this box and the page needs an owner session.
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2471

## /comments (issue #2473)

- **What the page is for:** Eleven translation calls across 278 lines, and one across 146.
- **Headline findings:**
  - Two surfaces with different quality levels stapled together: a kit-built inbox and a bare repair tool above it. The UI/UX improvement is making the repair section a first-class panel with a count ("4 threads lost their anchor") rather than...
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2473

## /collections (issue #2474)

- **What the page is for:** The route is a query-string switch, not two pages.
- **Headline findings:**
  - Not messy. It is two well-built surfaces behind a switch that shows nothing while it resolves (L1) and animates nothing when it switches (L2). Both are small fixes with visible effect.
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2474

## /threshold (issue #2475)

- **What the page is for:** Source: apps/web/app/threshold/page.tsx (101 lines) and apps/web/src/components/ThresholdStudio.tsx (602 lines) at 14ee12e7 .
- **Headline findings:**
  - A threshold is a boundary, and the page never asks the reader to find one. Threshold concepts are the points where understanding changes kind, not degree; the studio asks for definitions and grades them, so it tests recall of a boundary...
  - No translator and no keys in the 602-line studio, and the page shell does not translate either.
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2475

## /ideas (issue #2476)

- **What the page is for:** Six translation calls in 736 lines.
- **Headline findings:**
  - It is a whole workshop on one route: inbox board, evolve, council, brainwriting, incubator, promote. The UI/UX improvement is not decoration, it is that a card's movement between stages becomes visible (Motion), and that each AI action...
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2476

## /zpd (issue #2477)

- **What the page is for:** Source: apps/web/app/zpd/page.tsx (31 lines) and apps/web/src/components/DynamicAssessmentStudio.tsx (1383 lines) at 14ee12e7 .
- **Headline findings:**
  - The best-translated studio in the repo (80 keys) has no data path at all. Dynamic assessment is test, teach, retest, with the difference between the two tests as the measure. A 1383-line component computes that difference and stores none...
  - A dynamic assessment that cannot remember the first test cannot compute a gain. The measure is a change over time; the page is a single session with no record, so the number it shows is a within-session artefact.
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2477

## /physiology (issue #2478)

- **What the page is for:** Source: apps/web/app/physiology/page.tsx (461 lines) at 14ee12e7 .
- **Headline findings:**
  - The history request ignores the paging control. apiGet<PhysioResponse>('/api/physio?history=' + Math.max(shown + 1, 120)) always asks for at least 120 rows, while PAGE_ROWS = 14 is what is rendered and "show older" only ever steps past 120...
  - The insights are claims about the user's body computed from n. The response carries nShort and nRest alongside deltaPct and an insight string, and the page's honesty depends on showing those counts whenever they are small. A percentage...
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2478

## /inquiry (issue #2480)

- **What the page is for:** Source: apps/web/app/inquiry/page.tsx (22 lines) and apps/web/src/components/InquiryStudio.tsx (684 lines) at 14ee12e7 .
- **Headline findings:**
  - "Export to Spaced Repetition" exports nothing. The button at InquiryStudio.tsx:641 calls setIsExported(true) and then reads "Deck Synchronized". generateInquiryFSRSCards produces the cards, they render, and no request is made: the studio...
  - No PageHeader and no translator , on a page whose whole subject is evidence and claims, above a 684-line studio of English scientific prose.
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2480

## /implementation-intentions (issue #2481)

- **What the page is for:** Source: apps/web/app/implementation-intentions/page.tsx (34 lines) and apps/web/src/components/ImplementationIntentionsStudio.tsx (426 lines) at 14ee12e7 .
- **Headline findings:**
  - An if-then plan that is never stored cannot fire. Implementation intentions work by attaching a cue to a future occasion; the studio collects the plan, shows it back, and keeps nothing (zero API calls), so the one thing the technique is...
  - The cue is free text and never checked. The method's evidence depends on a concrete cue ("when X happens, I will Y"), and the page accepts anything, including a plan with no cue at all.
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2481

## /diagnostics/platform-edges (issue #2482)

- **What the page is for:** Find does not scroll.
- **Headline findings:**
  - The structure is right: search + prev/next + a live count, then fact badges, then sections of label/value rows with the row id in mono. It reads like a well-built inspector. What is messy is the row itself: label, value, tone and id all...
  - Render not available: next build OOMs on this box and the page needs an owner session.
- **Still open at the tip:** Top three re-checked at 8ccecd9 : all three still standing. (last pass 2026-12-05)
- **Redesign it feeds:** none named in the audit
- **Full text:** #2482

## / (issue #2483)

- **What the page is for:**
- **Headline findings:**
  - Cut the 12-request fan-out on mount down to one dashboard read (or prefetch it server-side). This is the most-read page in the app and it fires twelve GETs before it is usable.
  - Give the quick-review strip an empty state with a path: when there is no card to review, the strip should offer "add a deck" or "import cards", not a prompt that cannot be acted on.
- **Still open at the tip:** The 09:53 re-check on this issue already refuted item 1; I confirm it at this ref and add what is left. (last pass 2026-12-05)
- **Redesign it feeds:** none named in the audit
- **Full text:** #2483

## /blueprints (issue #2484)

- **What the page is for:** Route file: apps/web/app/blueprints/page.tsx (7 lines) rendering BlueprintStudio from apps/web/src/components/blueprints/BlueprintStudio.tsx (651 lines).
- **Headline findings:**
  - Make the page reachable. Nothing links to /blueprints — no nav.ts entry, no nav.ts entry (still true), but the palette does carry a runtime-contributed action: packages/core/src/blueprint/plugin.ts:63-68 pushes Study method: <name> with...
  - Give the data a home that outlives the browser. Installed blueprints, in-progress sessions and score history live only in two localStorage keys. There is no export, no import of history, no server record. Clearing site data, switching...
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2484

## /notes/paths (issue #2485)

- **What the page is for:**
- **Headline findings:**
  - Stop the page rendering an error state when there is no workspace. It asks for pages with no workspace to scope to, gets a correct 400, and shows the failure as if the page were broken. A new user's first visit should say "no notes yet"...
  - Make the "By title" control do something. In the empty-database drive it was the control pressed and nothing changed, with no request.
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2485

## /templates/learn (issue #2486)

- **What the page is for:**
- **Headline findings:**
  - Put an install path on the page. The page's purpose is your installed learning templates, and with nothing installed its only control is "Back to the studio", which leaves the page. A user cannot get from here to a template.
  - Show what is installable. There is no list of available templates, no import, and no link that carries the studio to the right template.
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2486

## /diagnostics/quality (issue #2488)

- **What the page is for:** This is not an accessibility audit, and the page does not say so.
- **Headline findings:**
  - Three sections inside one Panel : page checks, contrast, catalog coverage, plus an Arabic-fixtures section. Nothing is wrong with the layout, but the order is backwards for a first-time reader: the coverage and fixtures sections are the...
  - Render not available: next build OOMs on this box and the page needs an owner session.
- **Still open at the tip:** Top three re-checked at 8ccecd9 : items 1 and 2 still standing, item 3's mechanism is wrong. (last pass 2026-12-05)
- **Redesign it feeds:** none named in the audit
- **Full text:** #2488

## /community/raid/detail (issue #2491)

- **What the page is for:** Short route: this is a detail view that only renders when a raid id is present and valid.
- **Headline findings:**
  - Make the not-found state a path, not a wall. It reads "The raid That raid is not here. It may have been closed." with nothing to press.
  - Say what the user can do instead: open the raids list, or start one.
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2491

## /diagnostics/reliability (issue #2492)

- **What the page is for:** The "Add target" form is configuration-shaped and stores nothing.
- **Headline findings:**
  - Four sections in one Panel : budget, outage verdict, failure classification, nightly runs, targets. That is five, actually, and only the budget section is visible without scrolling on a phone. The inputs at the top (requests, failed,...
  - Render not available: next build OOMs on this box and the page needs an owner session.
- **Still open at the tip:** Item 3: both constructed keys are still there ( :130 refusal, :213 reason) and the cast does hide them from the compiler, but a missing key does not render undefined here. (last pass 2026-12-05)
- **Redesign it feeds:** none named in the audit
- **Full text:** #2492

## /diagnostics/translations (issue #2496)

- **What the page is for:** This page is the family's only translation check, and it cannot see the copy that actually escapes.
- **Headline findings:**
  - One screen, a summary strip, a findings list and a lane-coverage table. The structure is fine. The mess is that three numbers (errors, warnings, lanes) have different units and different reliability, and they sit in one row with no labels...
  - Render not available: next build OOMs on this box and the page needs an owner session.
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2496

## /workspace-roles (issue #2497)

- **What the page is for:** Route file: apps/web/app/workspace-roles/page.tsx (8 lines) rendering apps/web/src/components/WorkspaceRolesStudio.tsx (369 lines).
- **Headline findings:**
  - WorkspaceRolesStudio.tsx:86-91 , :118-140 , with src/server/handlers/admin/roles/route.ts:37 and src/lib/auth.ts:210-221 .
  - setActorId((cur) => list.some((m) => m.id === cur) ? cur : (list.find((m) => m.role === 'owner')?.id ?? ''))
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2497

## /inbox/automation (issue #2499)

- **What the page is for:** Both handlers behind this page authenticate without naming a capability.
- **Headline findings:**
  - No. It is a settings surface with one job per section. The improvement is authorization legibility, not layout.
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2499

## /inbox/digest (issue #2500)

- **What the page is for:** One endpoint, one capability, and a page that is 209 lines with 16 translation calls and no raw controls.
- **Headline findings:**
  - No. Its risk is not layout, it is that a preview and a delivery may share a control.
- **Still open at the tip:** So register item 2 ("Preview and send on one contract") does not hold: the contract is read-only, and the page has no action that cannot be undone. (last pass 2026-12-05)
- **Redesign it feeds:** none named in the audit
- **Full text:** #2500

## /inbox/rules (issue #2501)

- **What the page is for:** One endpoint declares a capability and its undo sibling does not.
- **Headline findings:**
  - No. The improvement is consequence: a rule should say what it will do to what already exists.
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2501

## /inbox/organize (issue #2502)

- **What the page is for:** The working set has no exit motion.
- **Headline findings:**
  - No. It is a console with a working set, a tool row, and a result area, and its safety model is explicit. The UI/UX improvement is motion: the set is the object of every action and it should visibly change.
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2502

## /srl (issue #2503)

- **What the page is for:** The page opens with a bibliography and no instruction.
- **Headline findings:**
  - Four tabs (forethought, performance, reflection, deck), a header of five theory badges, two h1s on one page, 14 buttons and 2 inputs inside 3313px at 390. The reader meets a model of a model before meeting a task. The improvement is one...
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** #2263
- **Full text:** #2503

## /sources (issue #2504)

- **What the page is for:** Delete is one tap with no confirmation and no undo.
- **Headline findings:**
  - The page is one column and orderly: header, one toolbar, the list, the bibliography. The strain is the row: three same-weight ghost buttons sit beside the title, and the destructive one is the third in the row, so حذف is one 44 px target...
- **Still open at the tip:** Top three re-checked at 8ccecd9 : all three still standing. (last pass 2026-12-05)
- **Redesign it feeds:** none named in the audit
- **Full text:** #2504

## /sleep-tmr (issue #2505)

- **What the page is for:** The page's only action is at 1914px, on a 2877px page, and it starts audio in the room where someone is trying to sleep.
- **Headline findings:**
  - Five panels, five headings, 7 buttons, 7 inputs and two nested studios ( SleepConsolidationStudio , TonightConsolidationPanel ) inside 2877px at 390. Two of the headings are the same idea twice ("Tonight's consolidation plan" and...
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** #2263
- **Full text:** #2505

## /exam-sim/board (issue #2506)

- **What the page is for:** Evidence basis: read on main (clone of Agono0/learning-hub at 04:54 EET, 2026-12-05): apps/web/app/exam-sim/board/page.tsx (7 lines), app/exam-sim/board/ExamBoardStudio.tsx (279 lines), src/components/nav.ts .
- **Headline findings:**
  - One tile per exam, each a Panel with a name button, an archived badge, and a line of three figures ( :96-140 ). That shape is right and it is the cleanest exam surface in the family. What crowds it is that the per-question table appears in...
- **Still open at the tip:** openId opens a detail surface over the board, so a presence transition on that surface is what tells the person the board is still there underneath rather than the page having navigated. (last pass 2026-12-05)
- **Redesign it feeds:** none named in the audit
- **Full text:** #2506

## /exam-sim/dates (issue #2508)

- **What the page is for:** Evidence basis: read on main (clone of Agono0/learning-hub at 04:54 EET, 2026-12-05): apps/web/app/exam-sim/dates/page.tsx (7 lines), src/components/exam-profiles/ExamDatesStudio.tsx (984 lines, read in the regions named below),...
- **Headline findings:**
  - One page doing three jobs: exam dates (with a per-date reminder settings panel), academic calendars with periods, and a profiles lookup for naming. The date list is the main job and it comes first, which is right, but each date row carries...
- **Still open at the tip:** Item 1 re-checked at 8ccecd9 : still standing. (last pass 2026-12-05)
- **Redesign it feeds:** none named in the audit
- **Full text:** #2508

## /diagnostics/verify (issue #2509)

- **What the page is for:** "No report yet" and "the request failed" show the same sentence.
- **Headline findings:**
  - The cleanest rendering in the family: a header, a verification badge, a summary sentence, the table, then the tests-not-run, union, limits and skipped sections. The one structural problem is that the page leads with a badge and a sentence,...
  - Render not available: next build OOMs on this box and the page needs an owner session.
- **Still open at the tip:** Items 2 and 3 still standing. (last pass 2026-12-05)
- **Redesign it feeds:** none named in the audit
- **Full text:** #2509

## /exam-sim/disputes (issue #2510)

- **What the page is for:** Evidence basis: read on main (clone of Agono0/learning-hub at 04:54 EET, 2026-12-05): apps/web/app/exam-sim/disputes/page.tsx (11 lines), src/components/exam-profiles/ExamDisputeQueue.tsx (196 lines).
- **Headline findings:**
  - Each row is a full decision form: header line, learner's reason, opened date, first decision, then outcome select, credit field, claim button, reason textarea and decide button ( :113-183 ). Every row is identical and expanded, so a queue...
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2510

## /exam-sim/history (issue #2511)

- **What the page is for:** Evidence basis: read on main (clone of Agono0/learning-hub at 04:54 EET, 2026-12-05): apps/web/app/exam-sim/history/page.tsx (7 lines), src/components/exam-profiles/ExamHistoryStudio.tsx (305 lines).
- **Headline findings:**
  - One column: heatmap panel, then a month-by-month timeline. The shape is right. What crowds it is that every month panel carries a heading, and every event row carries a kind label, an attempt number, a day, a percentage and a "make paper"...
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2511

## /diagnostics/capacity (issue #2515)

- **What the page is for:** A constructed translation key can print a key.
- **Headline findings:**
  - The content is right and the layout is reasonable: badges, stat cards, contract section, flags, tables, limits, then space/vacuum/backup. The mess is depth: nine sections in one file, four of them nested in data.space && ( :351-424 ), with...
  - Render not available: next build OOMs on this box and the page needs an owner session.
- **Still open at the tip:** Item 1 re-checked at 8ccecd9 : still standing, at a moved line. (last pass 2026-12-05)
- **Redesign it feeds:** none named in the audit
- **Full text:** #2515

## /forms (issue #2516)

- **What the page is for:** Route file: apps/web/app/forms/page.tsx (4 lines) rendering FormsWorkspace from apps/web/src/components/forms/FormsWorkspace.tsx (265 lines), which composes ten panels: FormAbusePanel , FormListSearch , FormPublishBar , FormFieldsEditor , FormOpeningPanel ,...
- **Headline findings:**
  - The page cannot be found. No nav.ts entry, no palette command, no inbound link from any page: the only reference is src/lib/route-titles.ts:103 . A database's forms are the natural place to link from, and nothing does.
  - ?tab=embed is silently dropped. The tab gate at :73-74 validates against TABS ( :46 ), which omits 'embed' even though 'embed' is in the Tab union ( :45 ) and offered in the tab list ( :212 ). Anyone deep-linking to the embed tab lands on...
- **Still open at the tip:** What still stands, both re-checked here: the component has no mutation at all ( FormsWorkspace.tsx imports apiGet only, at :11 , and makes two reads at :75 and :101 ), and nav.ts has no href: '/forms' entry (count 0 at... (last pass 2026-12-05)
- **Redesign it feeds:** none named in the audit
- **Full text:** #2516

## /notes/graph (issue #2517)

- **What the page is for:** This is a second graph implementation.
- **Headline findings:**
  - The route is clean; the problem is duplication with /graph . The UI/UX improvement is one graph, scoped, with one set of controls.
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2517

## /games (issue #2518)

- **What the page is for:** Route file: apps/web/app/games/page.tsx (1131 lines) with src/components/games/MatchingBoard.tsx (238 lines) loaded through next/dynamic ( :170 ).
- **Headline findings:**
  - The page has no translator. No useAppTranslator anywhere in the 1131 lines; every label is an English literal ( :198 "Choose a deck to play its cards", :741 "Add a Friend via Gist", :858 "Keep friend"). In an app with Arabic and RTL, the...
  - The matching game is pointer-only. MatchingBoard.tsx:65 registers useSensor(PointerSensor, ...) and nothing else, so a keyboard user cannot play the page's primary game.
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2518

## /study-session/timer (issue #2519)

- **What the page is for:** Two different products share one route family.
- **Headline findings:**
  - This is the tidiest page in the family: it fits one 390x844 screen (844px), the action "Start session" is at 299px, and there are 2 inputs and 2 buttons. What it lacks is a declared relationship to /study-session : one page makes cards,...
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** #2263
- **Full text:** #2519

## /diagnostics/data-integrity (issue #2520)

- **What the page is for:** Every repair runs on a single click with no confirmation.
- **Headline findings:**
  - Well structured: header, state badge, four stat cards, two buttons, then one <li> per check with its reasons and its own Fix button, then the receipt. The problem is that Fix-all and Recheck sit side by side above the list ( :174-194 )...
  - Render not available: next build OOMs on this box and the page needs an owner session.
- **Still open at the tip:** The UI and UX items in the comment above are unaffected by this and still stand. (last pass 2026-12-05)
- **Redesign it feeds:** none named in the audit
- **Full text:** #2520

## /weekly (issue #2521)

- **What the page is for:** A review page with no action at all.
- **Headline findings:**
  - One heading ("Weekly Review"), 10 panels, no buttons, 1256px at 390. The page reads as a dump of every weekly metric with equal weight. The improvement: one headline number with its change, three exceptions worth acting on, and the rest...
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** #2263
- **Full text:** #2521

## /pages/designer (issue #2522)

- **What the page is for:** The designer is the largest interactive surface in the app and it has real coverage.
- **Headline findings:**
  - It is one large, functional file. The improvement is structural: a 737-line editor should be a composition of blocks, palette and find, and that composition is also what would let /pages/print share the block renderer.
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2522

## /pages/print (issue #2523)

- **What the page is for:** A 4-line route over a 156-line print view that reads pages through pagesRequest and blocks through fetchPageBlocks , and resolves print numbering per locale ( resolveNumberingSystem , SheetNumerals ).
- **Headline findings:**
  - No. It is a print view. The improvement is an explicit empty state (P2), not styling.
- **Still open at the tip:** "Nothing tests PrintView ": refuted at 09:54, and I am not repeating it. (last pass 2026-12-05)
- **Redesign it feeds:** none named in the audit
- **Full text:** #2523

## /review (issue #2524)

- **What the page is for:** The review page is the FSRS session surface: setup, a card, reveal, grading, the end of a session.
- **Headline findings:**
  - Give the session a durable record: the page keeps the session in component state, so a refresh mid-session loses it ( Review summary: a finished session is a ~2100 px wall of telemetry after the one line the learner came for #2275 's...
  - Replace the five-dot energy indicator with something a learner can read and act on ( Review: session energy is five unlabelled dots and a battery glyph in the page header #2283 ).
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2524

## /retention-planner (issue #2526)

- **What the page is for:** Source: apps/web/app/retention-planner/page.tsx (16 lines) and apps/web/src/components/retention-planner/RetentionPlannerStudio.tsx (173 lines) at 14ee12e7 .
- **Headline findings:**
  - No translator anywhere. The page writes its title and subtitle as literals and the studio has no translator either, so this page has zero localized text while its siblings carry 20 to 150 keys.
  - The subtitle is the most honest sentence on any page in the app ("It is an estimate, not a learning-optimal answer") and nothing in the body repeats it. The number the page produces is a cost projection; the caveat belongs next to the...
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2526

## /schedule (issue #2527)

- **What the page is for:** Source: apps/web/app/schedule/page.tsx (530 lines) and apps/web/src/components/schedule/NextSessionCard.tsx (134 lines) at 14ee12e7 .
- **Headline findings:**
  - 530 lines and zero translated keys. No translator at page level and none in NextSessionCard . In an app whose largest pages carry 150 keys, the scheduling page is entirely English.
  - Two data sources for one view. All 8 page call sites hit /api/tasks , while the card beside it reads /api/schedule/next . The page draws a schedule from the task list and the card asks the scheduler, so the two can disagree about what is...
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2527

## /diagnostics/platform-server (issue #2532)

- **What the page is for:** Every keystroke in the probe path field is a request to the full report endpoint.
- **Headline findings:**
  - Structurally the strongest page in the family: a SectionBoundary around the report and another around the probe ( page.tsx:211-223 ), so a throw in one costs only that section, and the header always paints. Sections are titled with a note...
  - Render not available: next build OOMs on this box and the page needs an owner session. The DOM test ( tests/dom/platform-server-diagnostics-page.test.tsx ) is the closest thing to a render I could rely on, and it asserts structure, not...
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2532

## /exam-prep (issue #2534)

- **What the page is for:** Source: apps/web/app/exam-prep/page.tsx (24 lines) and apps/web/src/components/exam-prep/ExamPrepStudio.tsx (298 lines) at 14ee12e7 .
- **Headline findings:**
  - No translator in the page or the studio , so exam preparation, the highest-stakes surface in the app, is English only.
  - The studio reads two endpoints that answer different questions ( /api/exam and /api/readiness , 3 call sites) and the page says nothing about which one drives the plan it shows.
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2534

## /exam-profiles (issue #2535)

- **What the page is for:** Source: apps/web/app/exam-profiles/page.tsx (206 lines) at 14ee12e7 .
- **Headline findings:**
  - 206 lines with zero translated keys and no translator , on the page that defines what an exam is and how it is scored.
  - Four call sites on one endpoint ( /api/exam ) and no error surface of its own : the page does not import LocalizedLoadFailure or the app's write-failure helper, so a failed save on a scoring profile has no defined presentation.
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2535

## /online (issue #2537)

- **What the page is for:** Page audit of /online ( apps/web/app/online/page.tsx ), written from the code and the catalog, not from a render: this page was not driven in the harness in this run, so anything that needs a rendered measurement says so.
- **Headline findings:**
  - The online page ( apps/web/app/online/page.tsx , components SharedTimerChip.tsx , shared-timer-view.ts ), the shared-session surface for timers and deck sharing.
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2537

## /settings (issue #2538)

- **What the page is for:** Page audit of /settings ( apps/web/app/settings/page.tsx ), written from the code and the catalog, not from a render: this page was not driven in the harness in this run, so anything that needs a rendered measurement says so.
- **Headline findings:**
  - The settings page ( apps/web/app/settings/page.tsx , with ThemeSync.tsx , reminders.ts , use-permissions.ts and the section components it mounts), the app's settings surface.
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2538

## /courses/bank (issue #2539)

- **What the page is for:** Source: apps/web/app/courses/bank/page.tsx (40 lines) at 14ee12e7 .
- **Headline findings:**
  - Two translated keys on a question bank. The page has a header and a title, and the entire editing surface behind it is QuestionBankEditor , whose copy the route cannot see and the audit could not verify.
  - A bank and a bank editor are different jobs on one route. The page name says bank; the component name says editor. Nothing on the route distinguishes browsing an existing bank from editing one.
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2539

## /chunks (issue #2540)

- **What the page is for:** "Today" is hardcoded to Africa/Cairo.
- **Headline findings:**
  - The page is orderly and the panels are consistent ( panel rounded-xl p-3 with a heading per section). What it lacks is priority: the cut form is first and stays first even when the document is already cut, and the five panels have equal...
- **Still open at the tip:** Item 1 re-checked at 8ccecd9 : still standing. (last pass 2026-12-05)
- **Redesign it feeds:** none named in the audit
- **Full text:** #2540

## /courses/catalogue (issue #2541)

- **What the page is for:** Source: apps/web/app/courses/catalogue/page.tsx (217 lines) at 14ee12e7 .
- **Headline findings:**
  - No PageHeader on the app's course catalogue. 217 lines with 24 translated keys and MotionSurface , and no route-level heading, so the catalogue has no title, no subtitle and no actions.
  - 2 call sites on /api/curriculum/courses/catalogue and no failure surface. A failed catalogue load leaves the page's own empty state to speak for a network error.
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2541

## /courses/gradebook (issue #2542)

- **What the page is for:** Source: apps/web/app/courses/gradebook/page.tsx (57 lines) at 14ee12e7 .
- **Headline findings:**
  - No route header on the gradebook. Four panels are composed with no PageHeader , so the most consequential staff page in the app has no title and no context line saying whose grades these are.
  - Two translated keys at route level for a page that shows grades, accommodations and results. The panels own their copy; the route owns nothing but the composition.
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2542

## /courses/exam (issue #2543)

- **What the page is for:** Source: apps/web/app/courses/exam/page.tsx (268 lines) at 14ee12e7 .
- **Headline findings:**
  - No translator in 268 lines of exam sitting. One key, no translator import, seven MotionSurface uses. The surface where a reader answers graded questions is English only, which is the worst place in the app to be untranslated.
  - Zero API calls at route level. The exam page renders and scores from what it was given, with no call of its own, so a refresh mid-exam has no server state to return to and the answers held in local state are the only copy.
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2543

## /courses/placement (issue #2544)

- **What the page is for:** Source: apps/web/app/courses/placement/page.tsx (33 lines) at 14ee12e7 .
- **Headline findings:**
  - A placement check with no stated outcome. The page renders PlacementCheck and says nothing about what a result means: whether it places the reader into a course, sets a level, or is advisory.
  - Two translated keys at route level , so the shell is localized and the check's own copy is the component's.
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2544

## /metrics (issue #2546)

- **What the page is for:** The page has no translator.
- **Headline findings:**
  - Dense and considered: two line charts, an activity heatmap, a stats block, the daily evaluation section and a link to consistency, all inside a MotionSurface . The hand-rolled SVG charts are a deliberate choice and the file documents it (...
  - Render not available: next build OOMs on this box and the page needs an owner session.
- **Still open at the tip:** Item 1 re-checked at 8ccecd9 : still standing. (last pass 2026-12-05)
- **Redesign it feeds:** none named in the audit
- **Full text:** #2546

## /skill-graph (issue #2547)

- **What the page is for:** Source: apps/web/app/skill-graph/page.tsx (9 lines) renders apps/web/src/components/SkillGraphEditor.tsx (468 lines).
- **Headline findings:**
  - Make the page reachable. /skill-graph has a route title (src/lib/route-titles.ts:284) but no entry in src/components/nav.ts and no hit in CommandPalette.tsx. Only a typed URL gets there.
  - Add a test for the editor and the route. Only the copy and arrow helpers have tests (tests/skill-graph-copy.test.ts, tests/skill-graph-arrow.test.ts). The nine-action POST handler and the delete-with-choice flow have none that I found.
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2547

## /skills (issue #2548)

- **What the page is for:** Source: apps/web/app/skills/page.tsx (106 lines) renders apps/web/src/components/SkillsStudio.tsx (686 lines).
- **Headline findings:**
  - Copy honesty on "execute". executeSkillSimulation (skills-engine.ts:722) builds its output from fixed sentences, for example "Pinpointed target users and execution latency constraints." and "Assumed offline-first OPFS database persistence...
  - Card save is not atomic. SkillsStudio.tsx:122-145 posts cards one at a time in a loop to /api/cards. A failure on card 4 of 6 leaves 3 saved, and the success message only runs when all finish. It also picks decks[0] silently (:127-131)...
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2548

## /weakness (issue #2549)

- **What the page is for:** Source: apps/web/app/weakness/page.tsx (537 lines, the page and its components in one file).
- **Headline findings:**
  - Check data scoping. The GET calls requirePrincipal(req) and discards the result (handler :65), then selects every deck and every unsuspended card with no owner filter (:66-80). The POST does the same (:154). If the app is single-user by...
  - Split apply is destructive with no undo. apply_decomposition suspends the original card (handler :238-240) and inserts the new ones. The page shows "applied" state only in memory ( appliedCards , page.tsx about :88), so a reload offers the...
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2549

## /sessions (issue #2550)

- **What the page is for:** /sessions is not the study-session list.
- **Headline findings:**
  - apps/web/app/sessions/page.tsx is 5 lines and hands everything to SessionsStudio (385 lines). The studio opens with workspaceId , actorId , currentId empty and loading / failed false, so the first screen is three empty controls and no...
- **Still open at the tip:** Item 1 re-checked at 8ccecd9 : still standing, and it is the item worth keeping. (last pass 2026-12-05)
- **Redesign it feeds:** #2263
- **Full text:** #2550

## /readiness (issue #2553)

- **What the page is for:** The honesty here is done right, and it should be the model for the rest of the family.
- **Headline findings:**
  - readiness/page.tsx (24 lines) wraps ReadinessStudio (223 lines). One heading, one badge, one panel, four inputs, no action. It is the least messy page in the family. The improvement is an action: the estimate names the best cards to...
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2553

## /verify (issue #2753)

- **What the page is for:** A public certificate check with no account: one code field, one answer, and a plain statement of what a valid code does not prove.
- **Headline findings:**
  - Three of the audit's top items are fixed on main: the page reads `?code=` and checks it on load (`apps/web/app/verify/page.tsx:16`, `src/components/CertificateVerify.tsx:89-95`), `nav.ts:162` links it, and a 429 renders the catalog key `l9.cert.err.rate_limited` (`CertificateVerify.tsx:124`) instead of the server's English sentence.
  - The per-address limit no longer rests on an unenforced proxy assumption, and not by the fix the audit proposed. `TRUSTED_PROXY_HOPS = 1` is gone; `clientHashOf` (`src/server/handlers/forms/guard.ts:103`) delegates to `clientAddress` in `src/server/public-limits.ts`, which honours `X-Forwarded-For` only when `LH_TRUSTED_PROXIES` names a proxy and otherwise puts every caller in one stricter `direct` bucket. Read `public-limits.ts`, not `TRUSTED_PROXY_HOPS`, for this one.
- **Still open at the tip:** Two items at `79e1217a4`. (1) A printed certificate still carries a code and no address to check it at: `CertificateSheet.tsx:81-85` prints `facts.code`, and no certificate view or core certificate module mentions the verify route, so the "print the URL on the certificate" half of the audit's item 1 is unbuilt even though the nav entry and the prefill landed. (2) The API sends `disclaimer` on every hit (`src/server/handlers/verify/certificate/route.ts:34`) and neither the page nor the component reads it, so the page prints its own `l9.verify.notIdentity` line and the server's copy is dead. (last pass 2026-12-07)
- **Redesign it feeds:** none named in the audit
- **Full text:** #2753

## /verify/exam-certificate (issue #2555)

- **What the page is for:** The valid branch is a fallthrough, not a case.
- **Headline findings:**
  - Clean and small: one panel with a code field and a Check button, then one panel with the answer. max-w-xl is right for a single-column verification. The Row helper ( :121-128 ) is a flex label/value pair rather than a dl grid, so the value...
  - Render not available: next build OOMs on this box and the page needs an owner session.
- **Still open at the tip:** Item 1 re-checked at 8ccecd9 : still standing. (last pass 2026-12-05)
- **Redesign it feeds:** none named in the audit
- **Full text:** #2555

## /dev/accessibility-controls (issue #2556)

- **What the page is for:** The guard stops the render, not the bundle.
- **Headline findings:**
  - Eight lines. Nothing to tidy visually; the mess is structural (items 1-3). The fixture itself is ControlAccessibilityFixture in src/components/accessibility , which is where a reviewer will spend their time, not here.
  - Render not available: the route 404s outside development, and next build OOMs on this box; the page needs a dev server and an owner session.
- **Still open at the tip:** The body's top item still stands, and there is one thing to settle before this page is wired. (last pass 2026-12-05)
- **Redesign it feeds:** none named in the audit
- **Full text:** #2556

## /dev/accessibility-overlays (issue #2557)

- **What the page is for:** Same bundle leak as its sibling: OverlayAccessibilityFixture is imported statically ( page.tsx:2 ) and the route only 404s at render time ( :5 ), so the fixture ships in the production graph.
- **Headline findings:**
  - Seven lines; nothing to tidy visually. The structural issues are the same three as /dev/accessibility-controls , and they should be fixed once for both routes rather than twice.
  - Render not available: the route 404s outside development, and next build OOMs on this box.
- **Still open at the tip:** The body's items still stand, and this file is the cleaner half of the pair. (last pass 2026-12-05)
- **Redesign it feeds:** none named in the audit
- **Full text:** #2557

## /courses/preview (issue #2558)

- **What the page is for:** Source: apps/web/app/courses/preview/page.tsx (158 lines) at 14ee12e7 .
- **Headline findings:**
  - No PageHeader on a 158-line page with 20 translated keys. The preview has a full layout and no title, so a reader cannot tell whether they are looking at a draft, a published course, or their own copy.
  - The course is fetched by slug through a template literal ( /api/courses/${encodeURIComponent(slug)}/preview ) with no failure surface, so an unpublished or deleted course has no defined presentation.
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2558

## /share/plan (issue #2559)

- **What the page is for:** Withdrawing a share link has no confirmation.
- **Headline findings:**
  - The page is 23 lines: a PageHeader and one panel. The panel is 374 lines and is two jobs in one column: "make a link" (scope radios, two include toggles, visibility, create, the one-time link) and "manage the links you made" (rows with...
- **Still open at the tip:** not re-checked after the last pass of 2026-12-05; the findings stand as the audit left them.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2559

## /courses/course/syllabus (issue #2560)

- **What the page is for:** Source: apps/web/app/courses/course/syllabus/page.tsx (118 lines) and CourseOutlinePanel at 14ee12e7 .
- **Headline findings:**
  - No route header on the syllabus , the page a student reads first in a course.
  - Eight translated keys and 2 call sites , so the page is wired and localized, and the only thing missing at the top is the heading that says which course this syllabus belongs to.
- **Still open at the tip:** Correction to the body Its top item, "no route header", does not hold at this ref: the ready state has an <h1> carrying the outline title ( :92-95 ) and a module/lesson/minute counts line ( :96-102 ). (last pass 2026-12-05)
- **Redesign it feeds:** none named in the audit
- **Full text:** #2560

## /courses/course/progress (issue #2562)


- **What the page is for:** page audit of `apps/web/app/courses/course/progress/page.tsx`.
- **Headline findings:**
  - **No route header**, so the progress view does not name the course it is progress through.
  - **Six translated keys and 2 call sites**: the page is wired and localized and simply lacks the frame.
  - **A progress page that does not say what counts as progress.** The view renders the outline's completion and the page never states the rule (lessons finished, marks passed, time spent).
- **Basis:** No render. The route was measured; `OutlineProgressView` was not opened.
- **Still open at the tip:** not re-checked after the audit's own read at `14ee12e7`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2562

## /exam-sim/sitting (issue #2565)


- **What the page is for:** page audit of `apps/web/app/exam-sim/sitting/page.tsx`.
- **Headline findings:**
  - **1,772 lines behind a 27-line page with no header.** The sitting studio is the second largest component in the app (#2513), carries 93 translated keys and 12 call sites, and the route above it has no `PageHeader`, no motion and no translator.
  - **A timed exam sitting is the one surface where losing state is unacceptable**, and the whole sitting lives in one component's state. Nothing at route level persists or resumes.
  - **93 translated keys and a 27-line English shell**, so the sitting is localized inside and unlabelled outside.
- **Basis:** No render. The route was read in full; the 1,772-line studio was measured, not read.
- **Still open at the tip:** not re-checked after the audit's own read at `14ee12e7`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2565

## /exam-sim/result (issue #2567)


- **What the page is for:** page audit of `apps/web/app/exam-sim/result/page.tsx`.
- **Headline findings:**
  - **No route header on the page a reader sees after an exam.** The result is the moment the app's credibility is decided, and the route above it has no `PageHeader`, no motion and no translator.
  - **23 translated keys in the view and an English shell around them**, so the result is localized and its frame is not.
  - **4 call sites on `/api/exam` with no failure surface at route level**, so a failed result fetch has no defined presentation at the moment the reader most needs one.
- **Basis:** No render. The route was read in full; the view was measured, not read.
- **Still open at the tip:** not re-checked after the audit's own read at `14ee12e7`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2567

## /step-up (issue #2568)


- **What the page is for:** the step-up studio - six actions with their decision badges, the attempts note, the lock card, the method picker and the code field - `apps/web/src/components/StepUpStudio.tsx`, 217 lines.
- **Headline findings, and what happened to each:**
  - The client told the server whether the proof succeeded, and passkey could only ever record a failure. **Gone**: the studio has no write path at all at the tip - `grep -n "apiSend\|POST"` returns nothing in the file - the route refuses with 501 before writing, and `:75` carries the reason. The refused-proof half of the error-copy finding went with it.
  - **Still open: the session id is a free-text box and every keystroke fires six requests.** `:35` `useState('')`, `:65-71` `useEffect` on `[sessionId, load]`, and `load` is a `Promise.all` over `STEP_UP_ACTIONS` at `:49`. No debounce, no shape check, and no way to pick your own current session without knowing its id.
  - **Still open: hand-rolled theme pairs.** 16 occurrences of the set the audit named at the tip - `text-black/55` and `dark:text-white/55` three times each, plus `border-black/10`, `bg-white/70`, `dark:bg-white/5`, `dark:border-white/15`, `focus-visible:ring-sky-400`, `text-amber-600` and the `text-black/4x` pair. The audit counted "20+"; the number came down but the shape is the same: a dark-mode decision at every call site, bypassing the token layer.
  - **Still open: six identical primary buttons.** `:178-186` still renders one `Button` per action row with the same label, `t('stepup.submit')`, and `variant={open ? 'secondary' : 'primary'}`. Rows already allowed or locked are now `disabled`, so fewer are live, but the label still does not name the action being proved.
  - The load-failure copy is one string for one failure now (`:119-124`), which is correct; the audit's "one string for two failures" was about the empty box and a refused proof, and the refused proof no longer exists.
- **Basis:** code read of the studio, the route and the store; no render described in the audit.
- **Still open at the tip:** the free-text session id, the theme pairs and the unnamed primary buttons, all above. The proof half is fixed in e46ea2171.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2568

## /share/plan/accept (issue #2569)


- **What the page is for:** page audit of `/share/plan/accept`.
- **Headline findings:**
  - **Every refusal that is not 403 or 404 is shown as "expired".** The handler answers 409 with a stable code for each refusal (`handlers/share/plan/invite/accept/route.ts:20-25`: `not-found` 404, `wrong-account` 403, everything else 409 with `result.refusal` as the code), and the screen branches on status only: `403` wrong account, `404` missing, *everything else* "expired" (`PlanInviteAccept.tsx:27-31`). A withdrawn share, an already-accepted invite, a 500 or a dropped connection all tell the reader the invite has expired.
  - **The screen asks the reader to accept something it never describes.** The body copy says accepting adds you to "the plan this link shows" (`planShare.accept.body`), but the page shows no plan name, no owner handle, no scope and no expiry before the accept button. The one thing an invite should prove - who invited you, to what - is missing, and it is the screen's only decision.
  - **The invite id comes from the query string and is never validated client-side.** `useSearchParams().get('invite') ?? ''` (`:16`) is sent as-is; an empty string short-circuits to "not found", but any other value is posted and the reader learns what it was only from the refusal state.
- **Basis:** No render: no running app in this sandbox, so the layout is from source.
- **Still open at the tip:** not re-checked after the audit's own read at `the audit base`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2569

## /palace (issue #2570)


- **What the page is for:** page audit of `apps/web/app/palace/page.tsx`.
- **Headline findings:**
  - **The load-failure branch prints the raw error message to the reader.** `app/palace/page.tsx` renders `{(list.error as Error).message}` inside a `Callout`. The transport builds that message from the response body, so a non-JSON 5xx prints a fragment of the server's error page as page text. `/interference` already fixed exactly this by keeping the error object and rendering `LoadFailure`, which classifies without echoing.
  - **Two `PageHeader` renders that disagree.** The error branch renders `title="Memory palace"` with a plain header; the normal branch renders `title="Memory Palace"` with an icon and a `3D Palace Studio` action. So a failure changes the page's title casing and drops its action.
  - **498 lines, zero translated keys, zero translator**, and 8 call sites across `/api/cards` and `/api/palace`.
- **Basis:** No render. The failure branch and the header block were read; the other 440 lines were measured, not read.
- **Still open at the tip:** not re-checked after the audit's own read at `14ee12e7`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2570

## /triage (issue #2571)


- **What the page is for:** page audit of `apps/web/app/triage/page.tsx`.
- **Headline findings:**
  - **Zero translated keys in 195 lines**, on the page whose whole design is a keyboard loop a reader repeats fifty times. Untranslated keyboard hints are the worst case for i18n because the hints are the interface.
  - **The bulk endpoint is called once per decision** by design (the header says so: a failed request costs one decision rather than the sitting). That is the right trade, and it means a fifty-item triage is fifty writes; there is no batching and no queue, so a dropped connection mid-sitting loses nothing but also cannot resume the position.
  - **The rules live in `@learning-hub/core/reading/triage-queue` and the page only moves an index.** Good separation, and it means the page has no test of its own keyboard path.
- **Basis:** No render. The first 40 lines were read in full; the rest was measured.
- **Still open at the tip:** not re-checked after the audit's own read at `14ee12e7`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2571

## /ink (issue #2572)


- **What the page is for:** page audit of `/ink`.
- **Headline findings:**
  - **The route renders nothing at all: it throws while rendering the regions panel.** Rendering the page's own bundle throws `TypeError: regions is not iterable` at `countRegionsByKind`, called from `RegionsPanel` (`src/components/ink/InkRegions.tsx:813-816`). `RegionsPanel` destructures `const { regions, mode, filter, draft, selectedId } = state` with no default and then iterates `regions`, so any state without an array takes the whole page down instead of showing an empty panel. The rest of the page - the ink pad, the pen settings, the handwriting search - never renders.
  - **`مسح` wipes every stroke on the page with no confirmation and no undo.** `clearAll` (`app/ink/page.tsx:246-253`) empties `latest.current`, clears the pad and immediately flushes the removals, so the server rows are deleted in the same pass. The only guard is `disabled={!strokes || strokes.length === 0}`.
  - **A failed first load leaves an empty pad that looks like a blank page.** On a load error other than 404 the page sets an error callout and `setStrokes([])`, so the reader sees a warning above an empty canvas and cannot tell whether the page had ink that failed to arrive or never had any.
- **Still open at the tip:** not re-checked after the audit's own read at `the audit base`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2572

## /notes/transfer (issue #2574)


- **What the page is for:** page audit of `apps/web/app/notes/transfer/page.tsx`.
- **Headline findings:**
  - **No route header, no translator, no motion** on a 21-line shell over a 601-line import panel. The page that brings a reader's notes in from elsewhere has no frame at all.
  - **601 lines for an import surface with 33 translated keys and 5 call sites on `/api/notes/import`**, and the route says nothing about what an import will do to existing notes.
  - **An import is the most consequential action in the notes area and the page does not preview it.** There is no statement of count, duplicates, or merge behaviour before it runs.
- **Basis:** No render. The route was read in full; the panel was measured, not read.
- **Still open at the tip:** not re-checked after the audit's own read at `14ee12e7`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2574

## /exam-sim/profiles (issue #2575)


- **What the page is for:** page audit of `apps/web/app/exam-sim/profiles/page.tsx`.
- **Headline findings:**
  - **15-line route, 900-line studio, 13 call sites, 73 translated keys, no header.** The exam profile page carries the most wiring in the exam family and has no page frame: no `PageHeader`, no motion, no translator at route level.
  - **The resume banner lives here, not on the sitting.** `ExamResumeBanner` (3 call sites on `/api/exam`) appears on the profile list, so a reader resumes an interrupted sitting from a page about profiles rather than from the sitting it belongs to.
  - **The studio reads `/api/decks` as well as `/api/exam`**, so the profile surface is where exam papers get bound to decks, and nothing on the page says a profile is what connects a deck to an exam.
- **Basis:** No render. The route was read in full; both components were measured, not read.
- **Still open at the tip:** not re-checked after the audit's own read at `14ee12e7`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2575

## /exam-sim/packs (issue #2578)


- **What the page is for:** page audit of `apps/web/app/exam-sim/packs/page.tsx`.
- **Headline findings:**
  - **No header, no translator at route level**, 12 lines over a 197-line studio: the smallest page in the exam family and the one with no frame.
  - **5 call sites on `/api/exam` and 15 translated keys**, so the studio is properly localized while the page above it is not.
  - **A pack is a set of papers and the page never says how a pack differs from a profile.** Two adjacent routes in the same family with overlapping names and no cross-reference.
- **Basis:** No render. The route was read in full; the studio was measured, not read.
- **Still open at the tip:** not re-checked after the audit's own read at `14ee12e7`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2578

## /habits (issue #2579)


- **What the page is for:** page audit of `apps/web/app/habits/page.tsx`.
- **Headline findings:**
  - **Two deep `src/` imports in a client component.** `:6` `import { DOPAMINE_MENU, type DopamineType } from '@learning-hub/core/src/habits'` and `:7` `from '@learning-hub/core/src/streaks'`. `/decks` documents in its own header why this is forbidden (the barrel drags `ai.ts`/`better-sqlite3` into the browser); reaching into `src/` skips the export map entirely and pulls whatever that file imports.
  - **The check-in has no test.** The only habits test in `tests/` is `metrics-streak-route.test.ts`. The page's primary action (mark a habit done, which posts to `/api/habits/checkin`) is untested.
  - **No palette command.** The route is in the nav but not in `src/lib/palette-commands.ts`.
- **Still open at the tip:** not re-checked after the audit's own read at `the audit base`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2579

## /marketplace (issue #2582)


- **What the page is for:** the marketplace - previews, reports waiting for a decision, results with a sort, and the theme and update notices - `apps/web/app/marketplace/page.tsx` and its nine components.
- **Headline findings:**
  - `marketplace.preview.body` cannot say "one card": it reads "{n} cards are due today.", so a single card renders "1 cards are due today" in the page's first sentence.
  - `marketplace.results.count` cannot say "one result": it reads "{count} results, sorted by {sort}", so one match renders "1 results".
  - The two carried-over classes are clean here: the sweep for `setOffset` / `PAGE_SIZE` / `nextOffset` found none in the page or its nine components.
- **Basis:** written from the code and the catalog; the page was not driven in the render harness in that run.
- **Still open at the tip:** `marketplace.preview.body` is still `'{n} cards are due today.'` in `packages/core/src/i18n/catalogs/lanes/l3-design-marketplace.ts:78`; the plural class is tracked in #2566.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2582

## /shared/join (issue #2585)


- **What the page is for:** page audit of `/shared/join`.
- **Headline findings:**
  - **The page asks the server to fetch a host the visitor controls.** `h= ` from the query string becomes `hostBaseUrl` in a `fetch-manifest` action (`components/share/JoinFlow.tsx:53-62`, `server/handlers/share-channels/route.ts:197-201`), and the server performs the fetch. The defence is real and centralised (`server/bounded-fetch.ts`: literal loopback, private, link-local, CGNAT and unique-local blocked; connect-time address pinning; fail closed when the pinned transport is not registered), but the file states its own gap: it does not resolve DNS, so a public hostname that resolves to a private address is not covered. This page is the reachable entry point to that code path.
  - **The header is hardcoded English.** `app/shared/join/page.tsx:31-34` passes literal "Join a shared channel" and "Preview what you would get, then join. Nothing is copied until you press Join." while the flow inside is fully translated. Same defect as `/share/plan` (#2559) in the same lane.
  - **The invite token travels in the fragment and then leaves the browser as a header.** That is the right design and it is worth protecting: the page must never log it, put it in a query, or send it to a third party. I found no code that violates this, but nothing in the page enforces it either.
- **Basis:** No render: no running app, so layout claims are from source.
- **Still open at the tip:** not re-checked after the audit's own read at `the audit base`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2585

## /tasks (issue #2592)


- **What the page is for:** the task surface - capture, list, grouping, multi-select, detail sheet, archive, trash, view customizer and shortcuts, all in `apps/web/app/tasks/page.tsx`.
- **Headline findings:**
  - `apps/web/app/tasks/page.tsx:394` is hardcoded English and the page imports no translator, so the most-used surface is English-only in an app with an Arabic catalog.
  - `apps/web/app/tasks/page.tsx:427` is a raw `.btn-ghost` with hand-written 44px sizing instead of the kit `Button`.
  - One 744-line component owns eight endpoints and 22 controls at first paint, so every task feature lands in one file.
- **Basis:** code read of the page; the audit describes no render.
- **Still open at the tip:** `useAppTranslator` still appears zero times in `apps/web/app/tasks/page.tsx`. The palette, the per-header count and the loading and notice states were fixed in `11396b89c` (#2611); the i18n and split items stand, and the i18n class is tracked in #2884.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2592

## /tasks/finish-day (issue #2593)


- **What the page is for:** the evening close-out - summary, archive line, plan tomorrow - `apps/web/app/tasks/finish-day/page.tsx`, 229 lines.
- **Headline findings:**
  - `:99-101` renders `PageHeader title="Finish the day"` and its subtitle as hardcoded English, so the page's own chrome never translates.
  - `:136` is a raw `.btn-ghost` with hand-written 44px sizing instead of the kit `Button`.
  - The three sections at `:165`, `:184` and `:213` share one uppercase tertiary heading style, so summary, archive result and plan read as equals and the flow has no order.
- **Basis:** code read; no render described.
- **Still open at the tip:** `useAppTranslator` still appears zero times in the file; the i18n class is tracked in #2884.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2593

## /arena-3d (issue #2594)


- **What the page is for:** page audit of `apps/web/app/arena-3d/page.tsx`.
- **Headline findings:**
  - Decide whether a 3D arena is the right front door for review at all, then make the DOM HUD the complete experience it claims to be. 2. Translate the arena copy that bypasses the translator. 3. Give the page a header that says what it is, instead of relying on in-canvas chrome.
- **Basis:** No render.
- **Still open at the tip:** not re-checked after the audit's own read at `the audit base`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2594

## /collaborative (issue #2596)


- **What the page is for:** page audit of `apps/web/app/collaborative/page.tsx`.
- **Headline findings:**
  - Nothing on the shell: this is the template the rest of the family should copy. 2. Audit the studio for state durability. 3. Check the GSAP reveal against reduced-motion in the studio, not just the page.
- **Basis:** No render.
- **Still open at the tip:** not re-checked after the audit's own read at `the audit base`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2596

## /courses/assignments (issue #2597)


- **What the page is for:** page audit of `apps/web/app/courses/assignments/page.tsx`.
- **Headline findings:**
  - Confirm the four panels do not repeat the same course/assignment picker four times. 2. Check the desk is reachable from the course page, not only by URL. 3. Verify the grading panel's writes are confirmed.
- **Basis:** No render.
- **Still open at the tip:** not re-checked after the audit's own read at `the audit base`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2597

## /courses/banks (issue #2598)


- **What the page is for:** page audit of `apps/web/app/courses/banks/page.tsx`.
- **Headline findings:**
  - Replace the hand-rolled back-link with a kit control so it matches every other back affordance. 2. Confirm the list has an empty state. 3. Check bank creation is reachable from here.
- **Basis:** No render.
- **Still open at the tip:** not re-checked after the audit's own read at `the audit base`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2598

## /courses/certificate (issue #2599)


- **What the page is for:** page audit of `apps/web/app/courses/certificate/page.tsx`.
- **Headline findings:**
  - Confirm the print path hides chrome in every theme. 2. Make the claim action state its consequence (what is recorded, whether it can be undone). 3. Check the empty state before the rules are met.
- **Basis:** No render.
- **Still open at the tip:** not re-checked after the audit's own read at `the audit base`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2599

## /courses/dependencies (issue #2600)


- **What the page is for:** page audit of `apps/web/app/courses/dependencies/page.tsx`.
- **Headline findings:**
  - Replace the hand-written ` ` with a translated PageHeader. 2. Give the route a way to pick a deck or track without hand-editing the query string. 3. Say on screen what the page is for.
- **Basis:** No render.
- **Still open at the tip:** not re-checked after the audit's own read at `the audit base`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2600

## /courses/moderation (issue #2601)


- **What the page is for:** page audit of `apps/web/app/courses/moderation/page.tsx`.
- **Headline findings:**
  - Same as assignments: check the panels do not repeat the picker. 2. Confirm the adjudication step is irreversible only with a confirm. 3. Check the desk is reachable from the course page.
- **Basis:** No render.
- **Still open at the tip:** not re-checked after the audit's own read at `the audit base`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2601

## /courses/new (issue #2602)


- **What the page is for:** page audit of `apps/web/app/courses/new/page.tsx`.
- **Headline findings:**
  - Translate the create-or-import flow; 483 lines of English in an Arabic app is the single biggest copy gap in this batch. 2. Make the four steps state where the reader is. 3. Confirm a failed import keeps the pasted text.
- **Basis:** No render.
- **Still open at the tip:** not re-checked after the audit's own read at `the audit base`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2602

## /design (issue #2603)


- **What the page is for:** page audit of `apps/web/app/design/page.tsx`.
- **Headline findings:**
  - Confirm the editor's own header does not duplicate the page header. 2. Check the marketplace link is the only cross-link and whether that is enough. 3. Verify unsaved-changes behaviour.
- **Basis:** No render.
- **Still open at the tip:** not re-checked after the audit's own read at `the audit base`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2603

## /design/layouts (issue #2604)


- **What the page is for:** page audit of `apps/web/app/design/layouts/page.tsx`.
- **Headline findings:**
  - Read the layout id on the server or during render rather than in an effect, so the first paint is not an empty designer. 2. Confirm the empty state when no id is present. 3. Check the print plan is honest about what it prints.
- **Basis:** No render.
- **Still open at the tip:** not re-checked after the audit's own read at `the audit base`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2604

## /difficulty (issue #2605)


- **What the page is for:** page audit of `apps/web/app/difficulty/page.tsx`.
- **Headline findings:**
  - Verify the HUD banner actually labels measured versus self-reported data on screen. 2. Confirm the self-report write is confirmed and undoable. 3. Check the page states what the audit will change.
- **Basis:** No render.
- **Still open at the tip:** not re-checked after the audit's own read at `the audit base`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2605

## /exam-sim/statistics (issue #2606)


- **What the page is for:** page audit of `apps/web/app/exam-sim/statistics/page.tsx`.
- **Headline findings:**
  - Give the route a header or confirm the studio has one. 2. Add metadata. 3. Check the page is reachable from the exam simulator rather than only by URL.
- **Basis:** No render.
- **Still open at the tip:** not re-checked after the audit's own read at `the audit base`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2606

## /leagues (issue #2607)


- **What the page is for:** page audit of `apps/web/app/leagues/page.tsx`.
- **Headline findings:**
  - Translate it: 2045 lines, zero translator calls, in an Arabic-first app. 2. Check the duel and tournament actions are confirmed. 3. Give the page a state for a season that has not started.
- **Basis:** No render.
- **Still open at the tip:** not re-checked after the audit's own read at `the audit base`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2607

## /share/bulk (issue #2610)


- **What the page is for:** page audit of `/share/bulk`.
- **Headline findings:**
  - **The private-vault rule is hardcoded off.** `hasPrivateVaultItem: false` is passed for every page with the comment "No page in this tree carries a private vault item yet, so the rule is ready and does not fire" (`server/handlers/share/bulk/route.ts:56-59`). The plan can refuse a page that holds a private vault item, and today it never can, because the flag is a literal. If a page ever holds one, the refusal depends on someone remembering to change this line.
  - **The page list is unbounded.** The panel loads every page in the workspace and the handler re-reads them all (`listStoredPages(workspaceId, true)`, `route.ts:48`); the checkbox list has no paging, no search and no virtualisation, so a workspace with a thousand pages renders a thousand rows before the reader can select anything.
  - **"Anyone with the link" is one checkbox away from a workspace-wide change.** The confirm gate is real and correctly enforced server-side (409 with code `confirm` until `confirmAnyone: true`, `route.ts:62-64`), and the panel mirrors it with a second step, but the copy on the button counts pages and not readers: nothing on the screen says that "anyone" means no sign-in at all.
- **Basis:** No render: no running app, so layout claims are from source.
- **Still open at the tip:** not re-checked after the audit's own read at `the audit base`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2610

## /settings/capture (issue #2654)


- **What the page is for:** page audit of `apps/web/app/settings/capture/page.tsx`.
- **Headline findings:**
  - Audit `src/components/capture/CaptureSettingsPanel.tsx` (756 lines). This audit did not read it.
  - Check the heading: the route page is only ` ` (5 lines), so the page title, the wiring and the states all live in the panel.
  - Confirm what `confirming` (CaptureSettingsPanel.tsx:227, used near line 620) protects.
- **Still open at the tip:** not re-checked after the audit's own read at `2a727d84`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2654

## /settings/device (issue #2656)


- **What the page is for:** page audit of `/settings/device`.
- **Headline findings:**
  - Fix the visit counter: `bumpVisits()` (PlatformDevicePanel.tsx:44) runs inside `readDevice()` (line 80, called at 106), and the effect that calls it depends on `[locale]` (lines 153-158), so every open and every language change adds a visit. The install rule consumes that number.
  - Translate the link verdict: ` {verdict} ` prints the raw enum from `navigationDecision`.
  - Make the language reactive: `readStoredSetting` (line 142) is a one-time read, so a language change elsewhere does not re-render this page.
- **Basis:** No render.
- **Still open at the tip:** not re-checked after the audit's own read at `2a727d84`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2656

## /settings/log-redaction (issue #2658)


- **What the page is for:** page audit of `apps/web/app/settings/log-redaction/page.tsx`.
- **Headline findings:**
  - Language: `locale = 'en'` default in the component signature: `useAppTranslator(locale)` computes `const active = locale ?? storedLocale` (apps/web/src/lib/use-app-translator.ts), so a default of 'en' always beats the stored language and the page cannot follow the user's language. The route page passes no locale prop. The same applies on /settings/telemetry, /settings/residency and the top panel of /settings/vault-erasure.
  - The handler's header comment is false in both of its claims. `src/server/handlers/vault/log-policy/route.ts` lines 9-11 say PUBLIC_BY_DESIGN and 'declared in the core PUBLIC_ROUTES table with this reason'. Read: `api/vault/log-policy` is not in `PUBLIC_ROUTES` (packages/core/src/permissions/guard.ts:50, 53 entries, none of them this route), and the handler calls `requirePrincipal(req)` (line 16), which throws 401 for no credentials and 403 `not_owner` for a non-owner session. So the route is owner-only and unreachable before sign-in, the opposite of what its own comment and the screen's premise say. Either add it to `PUBLIC_ROUTES` and drop the guard, or drop the claim and declare it in `GUARDED_ROUTES`, which guard.ts says is only written when the handler's own code makes the refusal. The repo's own test agrees with the guard, not the comment: `apps/web/tests/vault-family-principal.test.ts` has a case under 'the two policy reads are not public' asserting the route is absent from the core public table and needs a principal like the rest, and it passes.
  - Stop rendering an empty string when a key is missing: `t(row.descriptionKey ?? '')` and `t(row.reasonKey ?? '')` in LogRedactionAudit.tsx.
- **Still open at the tip:** not re-checked after the audit's own read at `2a727d84`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2658

## /settings/operator (issue #2659)


- **What the page is for:** page audit of `apps/web/app/settings/operator/page.tsx`.
- **Headline findings:**
  - Switching workspace keeps `selected`, `reason` and `confirmed`: the workspace `onChange` in OperatorConsole.tsx resets only `outcome`. A ticked 'confirm permanent' and a typed reason therefore carry into the other workspace's same-named action, and `run()` sends `confirmPermanent` from that state. Reset all three on workspace change.
  - Replace the raw HTML controls (select, radio table, input, checkbox, and a button with `border-current/20`) with the kit: `PageHeader`, `SelectField`, `Button`, `TextField`, and `ConfirmDialog` for actions whose undo is none.
  - Localise the three hard-coded English errors and the raw ISO dates (`new Date(...).toISOString()` for both the outcome and the audit log).
- **Still open at the tip:** not re-checked after the audit's own read at `2a727d84`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2659

## /settings/performance (issue #2660)


- **What the page is for:** page audit of `apps/web/app/globals.css:405`.
- **Headline findings:**
  - `METHOD` (performance/page.tsx, the const near the top) is an English string passed to the model as `method`; move it to the catalog.
  - The live measurement can only describe this route: it reads Resource Timing for the current `pathname`, which is always /settings/performance. Say so on the page or let the user pick a route to measure; other routes appear only through the committed `perf-report.json` snapshot.
  - Add an entry point: the only link in app code is the card at the top of /settings/developer, and the file's own comment says the settings index row is not there yet.
- **Still open at the tip:** not re-checked after the audit's own read at `2a727d84`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2660

## /settings/platform-intake (issue #2662)


- **What the page is for:** page audit of `apps/web/app/settings/platform-intake/page.tsx`.
- **Headline findings:**
  - Make 'Clear log' confirm: PlatformIntakePanel's clear button wipes the visible log at once, while Discard of an entry goes through `ConfirmDialog`. Use the same dialog.
  - Do not borrow the dialog's cancel label for the clear action: the clear button is labelled `t('focus.confirm.cancel')`, a string from another feature.
  - Give the route an entry point: it is in no nav or settings index (the page.tsx comment says the index row belongs to the settings-shape lane) and no component links to it.
- **Still open at the tip:** not re-checked after the audit's own read at `2a727d84`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2662

## /settings/platform-runtime (issue #2663)


- **What the page is for:** page audit of `apps/web/app/settings/platform-runtime/page.tsx`.
- **Headline findings:**
  - Read and audit the three dynamic panels (PlatformLinksPanel, PlatformMetricsPanel, PlatformRuntimePanel). None was opened for this audit; the shell only says they load with `ssr:false` and a Skeleton.
  - Add an error boundary or a failure state: a panel whose import rejects leaves its Skeleton up with nothing said.
  - Not rendered, so the page's spacing and its dark and RTL parity are unverified.
- **Still open at the tip:** not re-checked after the audit's own read at `2a727d84`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2663

## /settings/storage (issue #2666)


- **What the page is for:** page audit of `apps/web/app/settings/storage/page.tsx`.
- **Headline findings:**
  - The remove flow can silently drop scenes: `scenes` is a query with `enabled: confirmRemove !== null`, but the Remove button is live as soon as the row renders. Removing before that query resolves, or after it errors, sends `affectedScenes: []` and skips the scene fallback, so packs are deleted without the scene warning the dialog exists to give.
  - `onZipChosen` and `onFilesChosen` have no try/catch, so a rejected upload leaves `importing` true and the import UI stuck.
  - Unpacked imports match by basename only, so two files with the same name in different folders silently overwrite each other with nothing said.
- **Still open at the tip:** not re-checked after the audit's own read at `2a727d84`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2666

## /settings/sub-processors (issue #2667)


- **What the page is for:** page audit of `apps/web/app/settings/sub-processors/page.tsx`.
- **Headline findings:**
  - The four-column table has no horizontal overflow wrapper, so at 390 the last column is cut or the page scrolls sideways. Wrap it in `overflow-x-auto` (or restack to cards under `sm`).
  - `readableBy` and `noticeDays` are fetched and never rendered. Either show them or stop fetching them.
  - `updatedOn` is printed raw, and `dpaLink` goes straight into `href` without checking its scheme.
- **Still open at the tip:** not re-checked after the audit's own read at `2a727d84`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2667

## /settings/support (issue #2668)


- **What the page is for:** page audit of `apps/web/app/settings/support/page.tsx`.
- **Headline findings:**
  - Five of the seven self-check items are hard-coded `'unknown'`, so the panel reports that it does not know about most of what it checks. Wire them or drop them.
  - One `failed` flag covers four different actions, so a single failure marks the whole panel failed. Split it per action.
  - `copied` never resets, so the copy button stays in its copied state after the first use.
- **Still open at the tip:** not re-checked after the audit's own read at `2a727d84`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2668

## /settings/telemetry (issue #2669)


- **What the page is for:** page audit of `apps/web/app/settings/telemetry/page.tsx`.
- **Headline findings:**
  - Language: `locale = 'en'` default in the component signature: `useAppTranslator(locale)` computes `const active = locale ?? storedLocale` (apps/web/src/lib/use-app-translator.ts), so a default of 'en' always beats the stored language and the page cannot follow the user's language. The route page passes no locale prop.
  - `.replace()` is called on a translated string to fill a placeholder, which replaces only the first occurrence and only if the catalog keeps the exact token. Use the translator's parameter form.
  - The three cards repeat the same long class string that log-redaction, residency and vault-erasure also repeat. Extract one `Panel`.
- **Still open at the tip:** not re-checked after the audit's own read at `2a727d84`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2669

## /settings/vault-erasure (issue #2670)


- **What the page is for:** page audit of `apps/web/app/settings/vault-erasure/page.tsx`.
- **Headline findings:**
  - The page is half English and half the stored language: VaultErasurePanel declares `locale = 'en'`, so the shred half always renders English, while the epoch section renders in the stored language. Fix the default.
  - The most destructive action on the page is styled as `variant="secondary"` and gated only by a typed word. Make it the danger variant and add a `ConfirmDialog` that states what is destroyed.
  - `entry.at` is printed raw (an ISO string) in the epoch list, and the epoch section silently drops limits it does not know.
- **Basis:** No render.
- **Still open at the tip:** not re-checked after the audit's own read at `2a727d84`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2670

## /themes/collections (issue #2676)


- **What the page is for:** page audit of `apps/web/app/themes/collections/page.tsx`.
- **Headline findings:**
  - **A collection can be created and never deleted.** The page offers create (`:67`) and install (`:51`) and a list; there is no delete, rename or remove-theme action anywhere in it. A user who makes a collection by mistake keeps it forever, and there is no way to empty one. `type/bug`.
  - **The create button is hardcoded black.** ` ` (`:130`). This is the page that manages themes, and its own primary button ignores the active theme's tokens; on a dark theme it is a black button on a dark surface. `type/bug`.
  - **No entry point.** Not in `src/components/nav.ts` and no JSX link anywhere in `src/` or `app/` (both checked): reachable only by typing the URL. `/themes` itself has no page, so this is the only door into collections and it is not signposted.
- **Still open at the tip:** not re-checked after the audit's own read at `the audit base`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2676

## /themes/harness (issue #2677)


- **What the page is for:** page audit of `apps/web/app/themes/harness/page.tsx`.
- **Headline findings:**
  - **The harness can only ever test the offline path.** The request hardcodes `offline: true` (`:52`) and nothing in the page can change it. Half of the matrix a theme harness exists to check — the online path — is unreachable from the only UI that runs it. `type/bug`.
  - **A developer tool sits in the product surface with no gate.** The page is a raw JSON ` ` seeded with `EXAMPLE`, posting straight to a run endpoint. Either it is a dev tool and belongs behind a flag or a dev route, or it is a user feature and needs a real form. Today it is neither, and no page links to it.
  - **The report cannot leave the page.** `HarnessReportPanel` renders the result; there is no copy, export or permalink, so a harness run cannot be attached to a bug report — which is the only thing a harness result is for.
- **Still open at the tip:** not re-checked after the audit's own read at `the audit base`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2677

## /world (issue #2704)


- **What the page is for:** the 3D study world - scene, timers, scholar, coin spending - `apps/web/app/world/page.tsx`, 998 lines, the largest page in its batch.
- **Headline findings:**
  - The page is English-only: `grep -c "useAppTranslator"` returns 0, and the two apparent `t('` hits at :53 and :63 are `dynamic()` imports, not translation calls.
  - The chrome is literal English, including `:56` "Loading world...", `:537` the subtitle, and `:853` "Nothing in this aisle".
  - The failure path is right and should not be changed: `:553` renders a danger callout when the world read fails, so this page does not have the failed-read-looks-empty defect.
- **Basis:** read at `925a9e955`; not rendered (no `node_modules` in the worktree), so there is no pixel claim in the audit.
- **Still open at the tip:** `useAppTranslator` still appears zero times in `apps/web/app/world/page.tsx`; the i18n class is tracked in #2884.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2704

## /world/coins (issue #2705)


- **What the page is for:** the study-coin ledger - every signed movement, newest first - `apps/web/app/world/coins/page.tsx`, 203 lines.
- **Headline findings:**
  - English-only: zero matches for `useAppTranslator` and zero for `t('`, so every string is a literal, from `:107` "Coin history" to `:142` "No coin movements yet".
  - The read has a real failure path at `:130` with a sentence naming the cause, and a separate empty state at `:142`, so a 500 and an empty ledger do not look alike. The audit holds this up as the pattern for the lane.
- **Basis:** read at `925a9e955`; not rendered.
- **Still open at the tip:** zero `useAppTranslator` in the file; the i18n class is tracked in #2884.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2705

## /settings/privacy (issue #2714)


- **What the page is for:** page audit of `apps/web/app/settings/privacy/page.tsx`.
- **Headline findings:**
  - **The profile lock does not exist.** `ProfileSwitcherPanel.tsx:81-84` builds the shared-device state with a hardcoded lock list:
  - **Removing a profile is one click with no confirmation, no undo and no mention of what happens to its data.** `:172-178` deletes on click. If the removed profile was active, `activeAfterRemoval` (`:66-74`) silently moves the active pointer to the first remaining profile, so the next reader of the device becomes the active one without anyone being told. The button does not name the profile it will delete; only the `aria-label` does.
  - **Add and rename go through `window.prompt`.** `:165` and `:187`. The browser prompt is unstyled, cannot follow the page's `dir` (the section sets `dir={dir}` at `:122`, the prompt is always LTR browser chrome), blocks the page, and is not available at all in some embedded shells. It is also the only input on the page that ignores the app's own dialog and form patterns.
- **Basis:** No render.
- **Still open at the tip:** not re-checked after the audit's own read at `2a727d84`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2714

## /pages/aliases (issue #2718)


- **What the page is for:** the page-alias editor - add and remove alternate names for pages, `apps/web/app/pages/aliases/page.tsx`, 238 lines.
- **Headline findings:**
  - A complete alias editor that nothing links to: no `/pages` href in `src/components/nav.ts`, and `/pages/aliases` appears only in `route-titles.ts`. A finished feature reachable only by typing the URL.
  - Authorization is correct, and the audit corrected its own earlier draft: `requirePrincipal(req, { allowMember: true })` at 26/36/54 is followed by `pageScope(req)` for the read and `pageScope(req, 'content.edit')` for both writes.
  - No test for the surface: `apps/web/tests/alias-deck.test.ts` covers deck aliases, not page aliases, and nothing exercises add, remove or the refusal path.
- **Basis:** code read of the route and its handlers; no render described.
- **Still open at the tip:** no `/pages/aliases` entry in `apps/web/src/components/nav.ts` (count 0). The rest is design and test coverage; no class issue covers it.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2718

## /settings/deletions (issue #2719)


- **What the page is for:** page audit of `apps/web/app/settings/deletions/page.tsx`.
- **Headline findings:**
  - **Nobody can reach the page.** It has no nav entry (`apps/web/src/components/nav.ts` lists fourteen settings routes and this is not one of them) and no in-app link anywhere: a search for `/settings/deletions` across `apps/web/app` and `apps/web/src` outside its own directory and `route-titles.ts` returns nothing. What a user does today that they think is protected: they believe there is a deletion log they can open, because the app logs deletions for them, and there is no route in the product that leads here. Either add it to the settings nav or state in the app where the log lives.
  - **A row badged "Restorable", with a countdown, offers no way to restore it.** `page.tsx:129-140` prints a success badge `deletions.restorable` and a `deletions.daysLeft` badge for every non-permanent row. Nothing on the row is clickable. The page header (`:7-8`) says "A restorable row points at its trash entry", and `trashEntryId` is in the row type at `:28` and read nowhere else in the file. There is also nothing to point at: no trash page exists (`find apps/web/app -ipath "*trash*"` returns `api/reading/trash/route.ts` and `api/tasks/trash/restore/route.ts` only, no page), and pages have no restore path at all (`apps/web/src/server/handlers/pages/[id]/route.ts:81` moves a page to trash with `changeStoredPageTree(id, workspaceId, { kind: 'trash' })` and nothing turns it back).
  - **The log is not scoped to a workspace, and a row cannot say which workspace it came from.** The table has no workspace column: `packages/db/src/deletion-log.ts:62-74` inserts `(id, item_type, item_id, title, deleted_at, trash_entry_id, permanent)` and nothing else, and all five call sites pass no workspace (`canvas/[id]/route.ts:65`, `decks/[id]/route.ts:201`, `notes/[id]/route.ts:62`, `pages/[id]/route.ts:84`, `packages/db/src/repos/card-browser.ts:191`). The read is equally unscoped: `listDeletions` (`deletion-log.ts:91-104`) selects `FROM deletion_log WHERE deleted_at >= ?` with no tenant predicate, and the handler passes only `{ q }` (`apps/web/src/server/handlers/recovery/deletions/route.ts:16`).
- **Basis:** No render.
- **Still open at the tip:** not re-checked after the audit's own read at `2a727d84`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2719

## /courses/certificates (issue #2721)


- **What the page is for:** the issued-certificates list, `apps/web/app/courses/certificates/page.tsx` (29 lines) over `MyCertificatesPanel` (88 lines).
- **Headline findings:**
  - The same heading renders twice from the same key: `l9.sheet.listTitle` at page.tsx:23 and at MyCertificatesPanel.tsx:72, so the reader gets "My certificates" as the page header and again immediately under it.
  - The list is reachable from exactly one page and not from nav.
  - The page is translated (one `useAppTranslator` in the route, one in the panel), so the "no translator" shape does not apply here.
- **Basis:** read at `925a9e955`, route and panel in full; not rendered.
- **Still open at the tip:** `l9.sheet.listTitle` still appears once in each of the two files, so the duplicate heading stands.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2721

## /courses/authoring/outlines (issue #2723)


- **What the page is for:** the course-outline authoring screen - structure findings, severity labels, totals - `apps/web/app/courses/authoring/outlines/page.tsx`, 156 lines.
- **Headline findings:**
  - Every finding's sentence is English prose built in core and printed raw inside a translated page: `{finding.message}` at page.tsx:135, with seven English `message:` strings in `packages/core/src/courses/outline.ts`.
  - The page translates its own chrome, so an Arabic author gets an Arabic title, totals and severity labels with an English sentence under each - a mixed state that reads as a bug rather than an omission.
  - The codes to fix it already exist: `finding.code` is used as the list key at `:131`.
- **Basis:** read at `925a9e955`, route in full plus the two places the text is built; not rendered.
- **Still open at the tip:** `grep -c "message:" packages/core/src/courses/outline.ts` still returns 7; the server-reported-string class is tracked in #2588.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2723

## /courses/authoring/import (issue #2724)


- **What the page is for:** the outline import preview - the findings and the change list an import would make, `apps/web/app/courses/authoring/import/page.tsx`, 201 lines.
- **Headline findings:**
  - The finding sentence and the change detail are English prose built in core and printed inside a translated page: `{finding.message}` at :147, and `{change.detail}` at :177 with five English `detail:` strings in `packages/core/src/courses/outline-import.ts`.
  - The page writes nothing by design - the endpoint applies nothing and there is no save button - which the audit records as right, not as a defect.
- **Basis:** read at `925a9e955`, route in full plus the two places the text is built; not rendered.
- **Still open at the tip:** `grep -c "detail:" packages/core/src/courses/outline-import.ts` still returns 5; carried by #2588.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2724

## /invite/detail (issue #2727)


- **What the page is for:** page audit of `/invite/detail`.
- **Headline findings:**
  - **The address-binding check never runs, because the client always sends `signedInEmail: null`.** The core refuses an acceptance when the session's address differs from the invite's: `this invite is for ${maskAddress(invite.email)}; sign in with that address to accept it` (`packages/core/src/workspace/accept.ts:105-111`), and it distinguishes `joined-existing-account` from `joined-new-account` by whether that field is present (`:114`). The only client posts `signedInEmail: null` as a literal (`components/InviteAcceptance.tsx:57`), so on the web the mismatch branch is dead code and every acceptance is recorded as `joined-new-account` with the member's email set to the *invite's* address (`accept.ts:118-121`). Any signed-in account holding the link joins as whoever the invite named.
  - **The Accept button fails silently for a visitor with no session.** `GET /api/invites/[token]` deliberately serves an anonymous caller ("the token is the credential ... this route serves a person who has no session yet"), but `POST /api/invites/accept` requires a principal ("a route that mints a member session must not be reachable without one", `handlers/invites/accept/route.ts:35-38`). The component catches only `terms_required` and rethrows everything else (`:65-77`), and nothing above it catches, so an anonymous accept is an unhandled rejection: the button stops spinning and the card does not change.
  - **Three of the four state cards have a button that does nothing.** `expired`, `revoked` and `accepted` each render ` {t(...)} ` with no `onClick` (`:38`, `:45`, `:51`). The expired and revoked cards are exactly where the reader needs a way forward, and the accepted card's action is the one the flow was for.
- **Basis:** No render: no running app, so the claim about the anonymous Accept click is from the component's catch block and the route's `requirePrincipal`, not from a click.
- **Still open at the tip:** not re-checked after the audit's own read at `925a9e95`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2727

## /tasks/projects (issue #2728)


- **What the page is for:** the task-project list and create form, `apps/web/app/tasks/projects/page.tsx`, 335 lines.
- **Headline findings:**
  - One translated string on a page of literals: the page has `useAppTranslator` and uses it exactly once, at :226 for the failure text, while the form labels ("Title", "Thesis", "Create") are literals.
  - The section rows share one header component, so the two lists read as one undifferentiated page.
- **Basis:** read at `925a9e955`, route in full plus the `SectionHeader` it uses; not rendered.
- **Still open at the tip:** `useAppTranslator` still appears twice in the file (the import and the one call); carried by #2884.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2728

## /tasks/tags (issue #2729)


- **What the page is for:** the task-tag list, colour coding and delete, `apps/web/app/tasks/tags/page.tsx`, 310 lines.
- **Headline findings:**
  - No translator and no copy module: the page is English throughout, from :142 "Tags" and :145 the subtitle to :151 the failure line.
  - The one destructive control's DELETE handler was read as part of the audit.
- **Basis:** read at `925a9e955`, route in full plus the DELETE handler; not rendered.
- **Still open at the tip:** `useAppTranslator` still appears zero times in the file; carried by #2884.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2729

## /courses/shared/detail (issue #2731)


- **What the page is for:** page audit of `apps/web/app/courses/shared/detail/page.tsx:62-64`.
- **Headline findings:**
  - **"Enrolled" is reported and nothing is written.** `POST /api/courses/shared/[token]/enrol` calls `enrolThroughShareLink`, which reads the link row and returns `enrolFromSharedLink`'s result (`packages/db/src/repos/course-share-links.ts:87-104`). That core function builds `{ enrolment: { courseId, learnerId }, event: { name: 'course.enrolled', source: 'share' } }` and returns it (`packages/core/src/course-path/shared.ts:90-106`). I found no insert into an enrolment table and no event emitted on this path. I also searched for a subscriber: the literal `course.enrolled` appears in exactly three places in the whole repo, the result type and the two pure builders (`shared.ts:82,104,118`), with no emitter and no listener anywhere in `apps` or `packages`. `enrolFromCatalogue` has no non-test caller either, and the real `enrollments` table (`schema.ts:8060`) is not touched by anything on the share path. The handler then answers `{ enrolled: true }` (`handlers/courses/shared/[token]/enrol/route.ts:40-45`), and the page shows `l9.shared.enrolled`. As read, the learner sees a success that is not recorded; the one remaining way I could be wrong is a database trigger or an out-of-tree consumer, which I cannot see from the repo.
  - **Invite-only is enforced by a value the caller sends.** For `visibility: 'invite'` the check is `!input.inviteAccepted` (`shared.ts:96`), and `inviteAccepted` comes from the request: `?invite=1` on the GET (`handlers/courses/shared/[token]/route.ts:25`) and `inviteAccepted: true` in the POST body (`enrol/route.ts:36,40`). `course_share_links` has no invite column or invite table (`schema.ts:7924-7935`), so there is nothing server-side to check it against. Anyone with the token and an account can post `{"inviteAccepted": true}` and pass. The GET has the same shape for `account=1`.
  - **The page never sends either flag, so invite-only links are unusable and "needs an account" is wrong.** `load` calls `/api/courses/shared/${token}` with no query (`app/courses/shared/detail/page.tsx:41-43`) and the enrol call posts `{}` (`:57`). So an invite-only link always answers `invite_required` and shows `l9.shared.needsInvite`, even to a visitor who holds a valid invite; and `hasAccount` is always false, so a signed-in learner sees the access state meant for a visitor with no account.
- **Basis:** No render and no running server, so nothing was executed.
- **Still open at the tip:** not re-checked after the audit's own read at `925a9e95`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2731

## /settings/compliance (issue #2734)


- **What the page is for:** page audit of `apps/web/app/settings/compliance/page.tsx`.
- **Headline findings:**
  - **With no workspace, the page shows a loading skeleton forever.** `workspaceId` starts `null` (`:57`), the first effect sets it from `workspaces[0]` (`:59-63`), the second effect returns early while it is null (`:65-70`), and the render shows ` ` whenever `!body && !failed` (`:99-100`). An empty workspace list, which is the honest state of a fresh instance, therefore produces a spinner that never resolves, with no message and no error. What a user sees today: a page that is permanently loading and no way to tell whether it is broken or empty.
  - **The page is always English.** `ComplianceChecklistPanel.tsx:53` defaults `locale = 'en'` and the server page passes nothing, so `useAppTranslator` never sees the stored locale. Tracked once for all six affected routes in #2732, with the fix and the test that would have caught it. Fixing it here is dropping the default parameter.
  - **The per-item action the API computes is never rendered.** The row type carries `action: string` (`:24`), core builds it as `open ${copy.screen}` (`packages/core/src/admin/compliance.ts:133`), and the module's own header says an off item carries "the cost and the action in the same breath" (CPL-002 rule 1, `compliance.ts:17`). The panel renders the title, the detail, the cost for off and partial rows, and a link, and drops the action sentence.
- **Still open at the tip:** not re-checked after the audit's own read at `2a727d84`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2734

## /settings/billing (issue #2740)


- **What the page is for:** page audit of `apps/web/app/settings/billing/page.tsx`.
- **Headline findings:**
  - **With no workspace, every save silently does nothing.** The workspace comes from `localStorage['pages-active-workspace']` (`:28`, `:88`). When it is missing, `load` returns early (`:92-95`) and sets `loading` false, so the page renders the full form with no data behind it. The timezone field is `disabled={busy}` (`:231`), so it is live; its Save button enables as soon as three characters are typed (`:235`); and `save` then returns at its first line because `workspaceId` is null (`:125`). Nothing is sent, no notice appears, no error appears, and the field keeps the typed value. The same for the seller block: four editable fields, a Save button that enables on the first keystroke (`:275`), and `saveSeller` returning immediately (`:152`).
  - **Every save failure is reported as a rejected value.** `:137-139` catches everything and shows `billing.settings.invalid`: "That value was refused. A currency is a three-letter code; a timezone is a named zone like Africa/Cairo." A 500, an expired session or an offline device therefore tells the reader their input was wrong. This is the same defect class as the account handle fix in #2701 ("a failed save stops saying taken"): the catch-all names one cause and it is usually not the cause.
  - **The seller block saves as four independent requests with no rollback.** `:157-163` loops the changed fields and awaits one `PATCH /api/admin/settings` per field. If the third fails, the first two are already written, `savedSeller` is never updated (it is set only after the loop, `:164`), and the screen still shows all four as changed. The user sees "could not be saved" for a change that half landed, and the retry re-sends everything (idempotent per key, so the retry itself is safe).
- **Still open at the tip:** not re-checked after the audit's own read at `2a727d84`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2740

## /settings/embeds (issue #2742)


- **What the page is for:** page audit of `apps/web/app/settings/embeds/page.tsx`.
- **Headline findings:**
  - **A site the user adds can never become a frame, and the screen says it can.** `decideEmbed` returns a frame only for a host that matches a built-in provider. For a host that is only on the user's own list it returns `{ kind: 'bookmark', reason: 'no-id' }` (`packages/core/src/embeds/hosts.ts:157-161`), because there is no provider template to build a `src` from. The panel's empty state promises the opposite: "A site you add here can be shown in a frame too" (`EmbedHostsPanel.tsx:55-56`, Arabic `:85`). After adding a site the Check box answers "the link has nothing to embed", which reads as a problem with the link, not with the feature.
  - **The renderer does not read this list at all.** `decideEmbed` has no caller outside its own test and this panel: `rg -n "decideEmbed" apps packages | grep -v test | grep -v EmbedHostsPanel` returns only its definition in `packages/core/src/embeds/hosts.ts:143`. The key `lh-embed-workspace-hosts` is read and written only inside `EmbedHostsPanel.tsx`. The docblock says "the decisions come from the core embed rules, so this screen and the renderer cannot disagree" (`:11-12`); today they cannot disagree because only one of them exists. Whatever a page does with an embedded link, it is not driven by what this screen decides.
  - **The list lives in one browser's localStorage under a "workspace" name.** The core parameter is called `workspaceHosts` and the key says `workspace`, but the copy says "on this device" and the store is `window.localStorage`. A workspace owner cannot set it for members, and the list is lost with the browser profile. The save-failed warning is honest about the device case (`words.saveFailed`), but the naming promises more than the storage gives.
- **Basis:** No render: no running app, so layout is from source.
- **Still open at the tip:** not re-checked after the audit's own read at `the audit base`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2742

## /settings/browser (issue #2744)


- **What the page is for:** page audit of `apps/web/app/settings/browser/page.tsx`.
- **Headline findings:**
  - **The page is English only.** No translator, no stored locale, no Arabic copy: the panel title, the three checkboxes, the two number fields, the copy button and both callouts are English literals in the JSX (`:22`, `:49`, `:61`, `:77`, `:112-118`). Tracked for all five affected routes in #2743, with the fix and the test. Nothing page-specific to add.
  - **The answer goes nowhere.** The panel answers what the install and the extension do, and the page has no link to the screen where either is set up: the extension pairing flow, the device list, or `/settings/devices`. A reader who learns from the panel that the extension is unpaired has to find the pairing screen themselves. Fix: link each fact that names a state to the screen that changes it, or add one line under the panel saying where the install and the pairing live.
  - **The inputs bypass the kit.** Five controls are raw elements: two number inputs with `className="rounded border px-2 py-1"` (`:63-70`, `:79-86`) and three bare checkboxes (`:97-104`) where the app's `TextField`/`Field` carry the border token, the focus ring, the hint and the error slot. On a dark page the bare `border` class falls back to a default colour rather than `--hub-border`, which is why this panel looks unlike its neighbours. Fix: use the kit fields, as the rest of settings does.
- **Still open at the tip:** not re-checked after the audit's own read at `2a727d84`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2744

## /settings/direction (issue #2745)


- **What the page is for:** page audit of `apps/web/app/settings/direction/page.tsx`.
- **Headline findings:**
  - **The page about a right-to-left interface is left-to-right and English.** No translator, no stored locale, no Arabic copy: the panel title ("A right-to-left interface"), the three field labels, the four context options, the copy button and both callouts are English literals (`:24-26`, `:46`, `:61`, `:80`, `:90`, `:111-117`). Tracked with the other four in #2743. On this route it is more than an omission: the page's subject is direction and language, and it demonstrates neither.
  - **The two text fields have no format and no example.** "Interface numerals" (`:79`) and "A number, as typed" (`:90`) accept any string, and the answers are computed from whatever was typed. A reader who types `arabic` instead of `arab` gets answers that look authoritative and are about a context that does not exist. Fix: make the numerals field a select over the values the app supports, and give the number field an example in its hint, the way the billing timezone hint does.
  - **The inputs bypass the kit**, as on the other four platform what-if panels: raw ` ` and ` ` (`:63-70`, `:79-86`, `:89-97`) instead of `TextField`/`Field`, so no border token, no focus ring, no hint slot. Fix: use the kit fields.
- **Still open at the tip:** not re-checked after the audit's own read at `2a727d84`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2745

## /settings/platform-failures (issue #2747)


- **What the page is for:** page audit of `apps/web/app/settings/platform-failures/page.tsx`.
- **Headline findings:**
  - **The page is English only.** No translator, no stored locale, no Arabic copy: the panel title ("When something fails"), the four group headings, five platform options, six numeric field labels and the checkbox are English literals (`:27-32` the group headings, `:34-40` the platform options, `:86` the title, and the field labels at `:101`, `:120`, `:130`, `:141`, `:152`, `:163`, with the checkbox sentence at `:186`). Tracked with the other four routes in #2743.
  - **Six numeric inputs the reader has to invent.** "Bluetooth refusals this session", "Crashes in five minutes", "Crashes within a minute of launch", "Background failures in a row" (`:130-175`): each expects a count from the reader's own recent history, and none says where that number comes from or what a typical value is. A reader who does not know answers with a guess and reads a confident rule back. Fix: a hint per field naming where the number is found (the diagnostics screen, the crash log), or a stated default with "typical" in the label.
  - **The banner checkbox answers about a date the panel captured when it loaded.** The checkbox's `checked` compares `input.iosBannerLastShownDay === input.today` (the input just above the sentence at `:186`) and `today` comes from `defaultFailureCase()`. Leave the page open past midnight and the answer is about yesterday while the label still says "already showed today". Fix: compute "today" at render, or show the date beside the checkbox so the reader can see which day it means.
- **Still open at the tip:** not re-checked after the audit's own read at `2a727d84`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2747

## /settings/policy (issue #2748)


- **What the page is for:** page audit of `apps/web/app/settings/policy/page.tsx`.
- **Headline findings:**
  - **The page that says what this install refuses is English only.** No translator, no stored locale, no Arabic copy (`:24-29` the group headings, `:32-37` the checkboxes, `:39-41` the switches, `:76` the title). Tracked with the other four routes in #2743. Of the five affected routes this is the one where being unreadable matters most: the copy *is* the product, and a reader who cannot read it cannot know what the install will refuse.
  - **Internal state names are rendered as the visible choices.** The five selects print their enum values directly: ` unset `, `on`, `off` (`:114-116`), `stable` and `beta` for the channel (`:132-133`), and `web`, `iOS`, `Android`, `desktop` for where you sign in (`:148-151`). "unset" is a database value, not a sentence a person says. Fix: a label per option, through the catalog once #2743 is fixed, with the stored value kept as the option's `value`.
  - **The inputs bypass the kit**, as on the other four platform panels: raw ` ` and ` `, one per label in the case editor, so no border token, no focus ring, no hint slot.
- **Still open at the tip:** not re-checked after the audit's own read at `2a727d84`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2748

## /settings/windows (issue #2754)


- **What the page is for:** page audit of `apps/web/app/settings/windows/page.tsx`.
- **Headline findings:**
  - **Fourteen ungrouped switches.** The case editor is a single grid of fourteen checkboxes (`:48-63`) with labels like "The saved window position is off every display", "The webview is over its memory budget", "Lock-task mode is permitted" and "Real data exists", with no headings between them. A reader has to read all fourteen to find the two that matter to their situation. Fix: group the switches the way the facts are already grouped (saved window, background, webview, device, data), which is a change to the label arrays and the grid, not to the rules.
  - **The page is English only.** No translator, no stored locale, no Arabic copy: the title, the four platform options, four numeric labels and all fourteen switch labels are English literals. Tracked with the other four routes in #2743.
  - **The inputs bypass the kit**: raw ` `, ` ` and bare checkboxes, so no border token, no focus ring, no hint slot.
- **Basis:** No render, no test and no build were run for this comment; every line above is a source read at `0be22812`.
- **Still open at the tip:** not re-checked after the audit's own read at `2a727d84`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2754

## /settings/updates (issue #2755)


- **What the page is for:** page audit of `apps/web/app/settings/updates/page.tsx`.
- **Headline findings:**
  - **Two i18n systems side by side on one page.** `PlatformUpdatePanel` carries its copy inside the component as 29 inline `{ en: '…', ar: '…' }` pairs (`:31-63` and onward) and reads the stored locale itself; `ReleaseReadinessPanel` uses the lane catalogs and 33 `t()` keys. Both work, and the page therefore has two places to fix a string and no way for the lane tests to see the first one. Tracked with the five English-only routes in #2743, which covers this panel's move to the lanes.
  - **The two panels do not say how they differ.** One answers "what will this update do to me", the other lists "what a release has to satisfy". A reader arriving from a release note sees two long panels with no sentence separating them, and both use the same Panel chrome and the same fact-list shape. Fix: one line above each panel stating the question it answers, or a single panel with two sections.
  - **`PlatformUpdatePanel`'s inputs bypass the kit**, as on the other four platform panels: raw ` ` and ` `.
- **Basis:** No render, no test and no build were run for this comment; every line above is a source read at `0be22812`.
- **Still open at the tip:** not re-checked after the audit's own read at `2a727d84`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2755

## /settings/account (issue #2756)


- **What the page is for:** page audit of `apps/web/app/settings/account/page.tsx`.
- **Headline findings:**
  - **The page never reads the current handle or address, so both fields start empty.** There is no read of `/api/me` anywhere in the component: `handle` and `email` are both initialised to `''` (`:41-42`), and the only two GETs are `/api/admin/workspaces` and `/api/me/handle-available`. What a person sees today: two empty boxes on the page that is supposed to show them their handle and their address. They cannot see what their handle currently is, they cannot tell whether the address on file is the one they think, and anyone who types their existing handle to confirm it gets whatever verdict the availability route gives for a handle that is already theirs.
  - **The availability check can land out of order.** `check` clears the pending timer and starts a new one (`:50-63`), but nothing cancels a request already in flight and nothing tags the response: a slow answer for `ali` can arrive after a fast answer for `alice` and set the state to `available` for the wrong value. On a slow connection the hint and the Save button's `disabled` then reflect a handle the person is no longer typing. Fix named: keep a request counter (or an `AbortController`) and drop a response whose value is not the current field value.
  - **The address's success message claims a verification state the page cannot know.** `:146` renders `principal.email.unverified` in a `role="status"` span as soon as the PATCH resolves. The page never reads the row, so the sentence is a constant rather than a fact about the address; and #2701 records that the address is live for invites immediately while the server marks it unverified. Fix: state what the server actually did (the address is saved and will be used for invites; verification is pending), or read the row back and render its real state.
- **Basis:** No render of my own.
- **Still open at the tip:** not re-checked after the audit's own read at `2a727d84`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2756

## /p (issue #2757)


- **What the page is for:** page audit of `/p`.
- **Headline findings:**
  - **Leaving this screen through the app's own navigation throws away unsaved edits without asking.** The route `/p` is four lines wrapping `PageWorkspace` (`app/p/page.tsx:1-4`), so the screen is the component, and the component is 1,831 lines. Its unsaved-changes guard covers `popstate`, `beforeunload`, switching page, closing a tab and switching workspace (`PageWorkspace.tsx:220-241,501-508,577-599,741-749`). It does not cover an ordinary link click to another route: there is no router blocker anywhere in `apps/web` (no `useBlocker`, no route-leave hook), so clicking the app's nav while the title box is dirty unmounts the screen and the edit is gone, with no prompt. Block bodies survive that (the block surface persists per block on a debounce, `blocks/BlockEditor.tsx:1049-1060`); the title, the icon and any markdown-only edit do not.
  - **Saving is a whole-value PATCH with no version check.** The save sends `{title, icon, markdown}` to `/api/pages/:id` (`:1418-1440`) with no `If-Match`, no revision and no base version. Two devices editing the same page therefore overwrite each other silently, last write wins, and the losing edit leaves no trace. The offline path makes the same trade deliberately ("it is a whole-value PATCH, so a later retry writes the same body", `:1421-1423`), which is right for a retry and wrong for a second device: a queued save that lands after someone else's edit writes the old body over the new one.
  - **Thirty-five panels fetch on mount, on every page open.** `PageWorkspace` imports 80 components from its own directory and mounts most of them around the editor. Of those, 35 have a `useEffect` that calls `apiGet`, `apiSend` or `pagesRequest`, so the request fires when a page is opened rather than when the section is looked at: links, related, workflow, approvals, discussion, suggestions, threads, access requests, guests, backup plan, graph insights, graph metrics, path finder, common context, synthesis, slug, workspace home, dead ends, embeds, external links, heading anchors, human ids, home customisation, audit log and the rest. Checked directly in `GraphMetricsPanel.tsx:330-341` (`/api/pages/graph/metrics` on mount, then `if (data === null) return null`, so the panel renders nothing until asked) and `LearningPathPanel.tsx:278-281`. Nothing on the screen says which of them is still loading or which failed.
- **Basis:** No render and no running server; nothing was clicked.
- **Still open at the tip:** not re-checked after the audit's own read at `0be22812`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2757

## /settings/devices (issue #2767)


- **What the page is for:** page audit of `apps/web/app/settings/devices/page.tsx`.
- **Headline findings:**
  - **The only place a paired device is revoked cannot be found.** This is the page that revokes a sync peer, and it has no nav entry and no inbound link (#2751). What a person does today: a device they no longer own stays paired, because the screen that would unpair it is reachable only by typing its URL.
  - **A failed revoke is reported away from the row that failed.** `revoke` sets one `revokeError` boolean (`:53-60`) and the callout renders above the whole list (`:78`), while the row returns to its normal state. With several devices paired, a reader who revokes two and sees one failure cannot tell which device is still paired. Fix named: keep the failure on the row (`revokeError` keyed by `deviceId`), and re-read the list after a failure so the row shows the server's real state.
  - **A failed read has no retry.** `failed` renders an `EmptyState` with error copy (`:80-81`) and the only recovery is a page reload, even though `load` is already a stable callback (`:42-51`). Fix: a retry button in the empty state, which is what the deletion log's load failure does.
- **Still open at the tip:** not re-checked after the audit's own read at `2a727d84`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2767

## /practice-studio (issue #2772)


- **What the page is for:** retrieval-practice sittings under load and scaffolding controls - a 7-line route over `PracticeStudio.tsx`, 405 lines: a setup form, a running session, a stored evaluation.
- **Headline findings:**
  - The handler gate is owner-only and the page has no matching gate: `handlers/practice-studio/sessions/route.ts:99` and `:114` call `requirePrincipal` with no `allowMember`, while `app/practice-studio/page.tsx` is a 7-line client page with no server check, so a member gets a working form and a 403 on the first request.
  - One banner for every failure: `PracticeStudio.tsx:87` `const [failed, setFailed] = useState(false)`, four `catch` blocks set it, and `:193` renders one `Callout` above the setup area - so a failed attempt record and a failed initial load read identically, at the top of the page.
  - A typed number is sent as typed: `toInt` at `:58-61` falls back only for non-numbers, so `99` in a `min={1} max={9}` field is sent and the refusal names no field.
  - A session cannot be abandoned, only finished: `grep -cE "discard|cancel|abandon"` is 0, and the only actions after start are record and complete.
- **Basis:** read of the route file, the component and the handler; no render.
- **Still open at the tip:** all four. `requirePrincipal` at `:99` and `:114` still without `allowMember`; `failed` still one boolean at `:87` and one `Callout` at `:193`; `toInt` unchanged at `:58`; abandon count still 0.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2772

## /review-ahead (issue #2773)


- **What the page is for:** the ahead-session offer - whether one is on offer, the price of borrowing, the days, and a link into review on exactly those cards - a 9-line route over `ReviewAheadOffer.tsx`, 234 lines.
- **Headline findings:**
  - The day list prints raw ISO dates: `ReviewAheadOffer.tsx:69-71` `function dayLabel(day: string): string { return day }`, rendered at `:144`, so the list reads `2026-12-06`.
  - A failed load is a dead end: `:90-92` prints the same sentence twice, `:103` hides the window select in exactly the error state, and `grep -c "refetch\|retry"` over the component is 0.
  - The loading state is not announced: `:87` is a bare `<p>` with no `role="status"`, `aria-live` or `aria-busy`.
  - The security section's finding - `readAhead` takes no principal and `cards` has no owner column - is the install-global shape #2869 settled: by schema, not a defect.
- **Basis:** read of the page, the component, the handler and the store; not checked: `planAheadSession`, `aheadPriceValues`, `dueQueueSelector`, `reviewHref` and `MAX_LIST`, so the price arithmetic is unverified.
- **Still open at the tip:** `dayLabel` still returns its argument at `:70`; still no retry control and still no live region in `ReviewAheadOffer.tsx`.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2773

## /graph/history (issue #2774)


- **What the page is for:** graph history over `GraphHistory.tsx`, a canvas of page nodes next to a growth table, with a CSV export.
- **Fixed since the audit:** a failed stats load was recorded as a success. The catch at `GraphHistory.tsx:116` is now `.catch(() => setFailed(true))`, matching the graph loader at :136, so the growth half can no longer fail silently.
- **Still open at the tip:**
  - Export does nothing and says nothing when no workspace is resolved: `GraphHistory.tsx:264-270` still opens the CSV URL only `if (workspaceId)` with no else and no `disabled` on the control, and `GrowthStats` still takes only `{ t, points, onExportCsv }`.
  - The two halves still disagree about empty: the graph has an explained empty state at :239-241 and the growth table still renders nothing at all under `stats.length > 0 &&` at :259.
  - Node labels are still drawn untruncated into a fixed viewBox at :230-232.
- **Basis:** read at its own base; every finding re-checked at `3abac8d6e` by reading the export block, both catches and the empty-state conditions.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2774

## /tasks/tags/detail (issue #2776)


- **What the page is for:** one tag's name and colour, the tasks carrying it, and the work time recorded against them - `apps/web/app/tasks/tags/detail/page.tsx`, 255 lines.
- **Headline findings:**
  - The write handlers are gated by a principal check and nothing else, and the id in the path is the only thing that selects a row: `handlers/tasks-tags/[id]/route.ts:21` and `:36` call `requirePrincipal(req)`, `updateTaskTag(id, body)` and `deleteTaskTag(id)` take no actor, and `task_tags` has no owner, workspace or user column - `name` is `.unique()` on the whole table.
  - Delete is one click, with no confirmation and no undo: `grep -c "confirm("` is 0, the success handler navigates away, and `pushTaskUndo` has a single caller in the app (the task list).
  - The one failure this form can produce is reported in the wrong place: a name clash answers 409 and becomes `writeFailureText(e, 'failure.what.change')` at the foot of the page, while the name field keeps the rejected value with no marker on it.
  - Save is enabled when nothing has changed: `:222` disables only on an empty name.
- **Basis:** read of the page, the two handlers and the schema; no render.
- **Still open at the tip:** all four. Confirm count still 0, `:222` still `disabled={draft.name.trim().length === 0}`, `writeFailureText` still at `:119` and `:128` with `pageError` rendered at `:267`. The id-as-selector security shape is #2750's class; the UI findings are not owned by any class.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2776

## /tasks/projects/detail (issue #2779)


- **What the page is for:** one project's title, notes, colour, backlog flag, tasks, bookmarks and five actions - `apps/web/app/tasks/projects/detail/page.tsx`, 471 lines.
- **Headline findings:**
  - Every handler is a principal check followed by a call that takes only the id: `handlers/tasks-projects/[id]/route.ts:17`, `:34` and `:49`, plus the three sub-routes, none of which passes an actor; `task_projects` has no owner, workspace or user column, so `DELETE /api/tasks-projects/<id>` removes any project on the install for any session that passes the owner gate.
  - Three state-changing actions, none confirmed: `grep -c "confirm("` is 0, and delete navigates away with no undo and no soft-delete state to restore from.
  - Five different failures produce one sentence: `writeFailureText(e, 'failure.what.change')` at `:152`, `:158`, `:164`, `:170` and `:179`, rendered once.
- **Basis:** read of the page, the four handlers and the schema; no render.
- **Still open at the tip:** all three. `requirePrincipal` at `:17` and `:34` still without an actor, confirm count still 0, the same five `writeFailureText` call sites.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2779

## /palace-3d (issue #2781)


- **What the page is for:** the 3D memory palace - a studio mode over `MemoryPalace3DStudio` and a classic walker, two scenes on one route - `apps/web/app/palace-3d/page.tsx`, 490 lines.
- **Headline findings:**
  - Save in Studio mode persists the previous room style: the studio calls `onSaveScene(archetype, loci, palaceId)` with its own state, and the page discards all three arguments - `:309` `onSaveScene={() => { saveLayout.mutate() }}` - then posts the page's `archetype`, which in studio mode is `scene?.environmentArchetype ?? 'roman_villa'` (`:150`). The reader changes the room style, presses Save, sees the new room, and the server keeps the old archetype.
  - Grading a locus from the studio can fail silently: `:314-320` posts to `/api/review` with `.catch(() => {})`, so a failed grade leaves the card's FSRS state unmoved while the screen showed it landing.
  - A failed WebGL load renders as an empty black box: `:208-211` is `.catch(() => { sceneHandleRef.current = null })` with no message.
- **Basis:** the audit's own note: "Render not available: `next build` OOMs on this box and the route needs an owner session with palaces in it."
- **Still open at the tip:** all three, at the same line numbers; the file is still 490 lines.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2781

## /boards (issue #2793)


- **What the page is for:** page audit of `apps/web/app/boards/page.tsx`.
- **Headline findings:**
  - **The page is English-only.** No translator, no lane catalog, no `t(...)` anywhere in the file. On
  - **A failed read renders "No tasks yet".** The empty state is gated on `tasks.length === 0 &&
  - **Engine vocabulary and raw ISO dates reach the reader.** Every column prints `chip: {label}` (line
- **Still open at the tip:** not re-checked after the audit's own read at `925a9e95`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2793

## /sites (issue #2794)

- **What the page is for:** One site's settings inside a single sheet: who can see it, what is published, what it loads, and the delete at the bottom.
- **Headline findings:**
  - Every defect the audit named is fixed on main, and the code says so: delete, rotate and unpublish ask first through `askConfirm` and a `ConfirmDialog` that stays open until the request settles (`SitesWorkspace.tsx:84`, `:635`, `:799`, `:883`); the duplicated editors block is gone (`l7.sites.editors.label` appears once); the sticky banner is cleared on load (`setError(false)` at `:126`, and `setError(true)` is down from fourteen call sites to three); the copy button copies the absolute address and says it copied (`:305-315`); the asset file input has a label (`:897-903`).
  - The sheet is still a settings page inside a sheet, and it grew from 622 to 932 lines while those fixes landed. Grouping it into who can see it, what is published and what it loads is the audit's live finding.
- **Still open at the tip:** The shape, not a bug: the grouping in section 1. No defect the audit listed still reproduces at `79e1217a4`, and the issue stays open for the design item. (last pass 2026-12-07)
- **Redesign it feeds:** none named in the audit
- **Full text:** #2794

## /decks (issue #2803)


- **What the page is for:** page audit of `apps/web/app/decks/page.tsx`.
- **Headline findings:**
  - **`DeckResetSettings` is rendered twice in the same settings row.** Line 706 and line 718 mount the
  - **English is hardcoded through the page while the catalogs exist.** The page uses `t('l7.decks.*')`
  - **Raw stored values reach the reader in the card rows.** `card.due.slice(0, 10)` prints
- **Basis:** No render this run, under a policy of no local runs.
- **Still open at the tip:** not re-checked after the audit's own read at `the audit base`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2803

## /capture/share (issue #2805)


- **What the page is for:** page audit of `apps/web/app/capture/share/page.tsx`.
- **Headline findings:**
  - **The drain runs every 30 seconds whether or not anyone is looking, and nothing pauses it in a
  - **The docblock says nothing is followed, and the page offers an Open button for the scanned URL.**
  - **Two silent failures.** `copyScan` and `copyHeld` catch a clipboard rejection and only clear their
- **Basis:** No render this run, under a policy of no local runs.
- **Still open at the tip:** not re-checked after the audit's own read at `the audit base`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2805

## /automations (issue #2810)


- **What the page is for:** page audit of `apps/web/app/automations/page.tsx`.
- **Headline findings:**
  - **The shell has no failure branch, so a rejected workspace read is "loading" forever.** The effect is
  - **Every panel pins its read to the workspace id it mounted with, while every write uses the live
  - **The error banner in every panel is sticky.** `setError(true)` appears in every failure path and
- **Basis:** No render this run, under a policy of no local runs, so there is no height, no control count at a width and no type census.
- **Still open at the tip:** not re-checked after the audit's own read at `925a9e95`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2810

## /ingest (issue #2813)

- **What the page is for:** Source in, cards out: one panel to take text or a file, a curation preview with per-card selection, then a save to a deck.
- **Headline findings:**
  - The English-inside-an-Arabic-shell finding is fixed. Neither `UniversalIngestStudio` nor `capture/ScanToCards` has an English `label="..."` prop left, both call `useAppTranslator`, and the studio makes 28 `t()` calls where the audit counted four.
  - The save flow has a second act: changing the target deck resets the save mutation (`UniversalIngestStudio.tsx:261`), so a reader can save the rest without re-extracting the whole text.
- **Still open at the tip:** One item at `79e1217a4`: the Extract button is still disabled under ten characters with nothing on the panel saying why (`UniversalIngestStudio.tsx:385`, `disabled={rawText.trim().length < 10}`), and the only copy beside it is the character and line count (`:376-379`). Fixing it needs one hint string in both locales, so it is a copy decision before it is a code one. (last pass 2026-12-07)
- **Redesign it feeds:** none named in the audit
- **Full text:** #2813

## /card-schedule (issue #2815)

- **What the page is for:** Set or forget a due date across cards, with a server preview before anything runs and a server-held undo after.
- **Headline findings:**
  - Two of the audit's top three are fixed: a successful undo retires the strip (`setUndo(null)` at `CardScheduleStudio.tsx:339`, so a second press cannot post the same record again), and the failed-deck callout has a way out - a retry button on the `decksReload` counter (`:375-390`).
  - The component is the best-built in this family: both actions ask the server for a preview first, the preview says what changes and what stays, and every date goes through `Intl` with the reader's offset.
- **Still open at the tip:** One item at `79e1217a4`, and it needs copy before code: the forget panel's preview button still carries the set-due label, because both branches render `t('l6c.cs.setDue.preview')` (`CardScheduleStudio.tsx:430` and `:435`) and no `l6c.cs.forget.preview` key exists in any catalog. A reader who chose Forget reads a button about setting a date. (last pass 2026-12-07)
- **Redesign it feeds:** none named in the audit
- **Full text:** #2815

## /databases (issue #2821)


- **What the page is for:** page audit of `apps/web/app/databases/page.tsx`.
- **Headline findings:**
  - **Nine `window.prompt` calls carry every create and rename flow on the page.** Creating a workspace,
  - **There is no first-run state for a workspace with no collections.** The file does have an empty state: its main branch is `{database && view ? (` at `DatabaseWorkspace.tsx:415`, with the else at `:1118-1121` rendering `database.workspace.empty`, whose Arabic copy is at `l1-editor-databases.ar.ts:114`. A view with no rows is covered separately by `database.presentation.empty` at `DatabaseTable.tsx:798-803`, `DatabaseList.tsx:66` and `DatabaseBoard.tsx:166`. What is missing is the state before any of that: the existing empty state only appears once a database and a view are both selected, so a genuinely empty workspace falls through to whatever renders when neither exists, and that is the gap.
  - **The timeline and calendar confirm dialogs name a date range in stored format.** Both build the
- **Still open at the tip:** not re-checked after the audit's own read at `0be22812`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2821
## /f (PublishedForm) (issue #2838)

- **What the page is for:** page audit of `apps/web/app/f/page.tsx`.
- **Headline findings:**
  - **Nothing the respondent types survives a refresh or a back tap.** Every answer lives in React
  - **A filled honeypot is a dead end a person can fall into.** The field is off screen by
  - **Every load failure is drawn as "this form is not available".** Line 135:
- **Basis:** No render, no run, no test.
- **Still open at the tip:** not re-checked after the audit's own read at `0be22812`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2838

## /p (PageWorkspace) (issue #2841)

- **What the page is for:** page audit of `apps/web/app/p/page.tsx`.
- **Headline findings:**
  - **Every page open flashes "nothing is open" before the page appears.** `detail` is the only thing
  - **Creating a workspace, the first thing a new person does here, is a `window.prompt`.** Line 764:
  - **The starter picker takes its language from the browser, not from the app.** Line 797:
- **Still open at the tip:** not re-checked after the audit's own read at `0be22812`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2841

## /pages/canvas (issue #2868)


- **What the page is for:** two unrelated canvases on one URL - `PageCanvas` (968 lines) and `CanvasWorkspace` (799 lines) - mounted from a 19-line wrapper at `apps/web/app/pages/canvas/page.tsx:12-16`, joined by a horizontal rule.
- **Headline findings:**
  - The route title is an English note, not a message key: `route-titles.ts` maps `'/pages/canvas'` to `'published canvas, title is the canvas name'` while every other entry in the same map is a key.
  - Two independent loads, two error surfaces, no page-level state: `PageCanvas` builds its own error text at :127 and `CanvasWorkspace` keeps its own message state and catch at :77 and :92.
  - One panel announces its state changes (`role="status"` at PageCanvas.tsx:476) and the other does not: `CanvasWorkspace` has no `aria-live`, `role="status"` or `aria-busy`.
- **Basis:** the wrapper in full, the route-title map and its consumer, and a grep of both components for formatting, hardcoded strings, live regions and catch blocks. The two large components were not read in depth.
- **Still open at the tip:** the title map still holds the English note at `route-titles.ts:294`.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2868

## /settings/admin (issue #2885)


- **What the page is for:** the admin console, 19 lines of route over `AdminConsolePanel.tsx` (756) and `AdminRuntimePanel.tsx` (98), which between them render eight more panels.
- **Fixed since the audit:** the console no longer acts on `workspaces[0]`. `apps/web/src/lib/console-workspace.ts:24` is rewritten (a864d605d, #2914): one shared selection starting from the workspace the app remembers, a picker that names the workspace, and one store so the picker and the panels cannot disagree. The audit's headline finding, "the console acted on whichever row the store returned first and no panel said which workspace it was", is gone.
- **Still open at the tip:** the nav offers the console to everyone. `apps/web/src/components/nav.ts:611` adds `{ href: '/settings/admin', ... }` with no capability or owner condition, and the console's workspace list still comes from `/api/workspaces`, which is owner-scoped - so a non-owner who follows the nav entry reaches a console whose every panel is empty or refusing.
- **Basis:** read at `925a9e95`; the selection rewrite and the nav entry were re-checked at `3abac8d6e`.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2885

## /canvas (issue #2888)


- **What the page is for:** page audit of `apps/web/app/canvas/page.tsx`.
- **Headline findings:**
  - **The list is the install's canvases, and the handler's own comment says it is the caller's.** `handlers/canvas/route.ts:20-24`:
  - **Unsaved work is destroyed by switching canvas, silently.** The canvas picker is one `select`:
  - **There is no keyboard path to move a card.** The item drag is pointer-only (`:190` `onPointerDown`, `:199` `onPointerMove`, `:215` `onPointerUp`, wired at `:419`). `grep -c "onKeyDown"` over the page returns **2**, and both are fields: `:310` (the zoom percent input) and `:363` (the find input). Nothing on a card responds to a key, so a keyboard user can create a card, cannot place it, and cannot connect it.
- **Still open at the tip:** not re-checked after the audit's own read at `925a9e95`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2888

## /courses/exam (issue #2898)


- **What the page is for:** five routes that render page-local English strings with no translator and no copy module, filed once so the fix is one pass.
- **Headline findings:**
  - `/courses/exam` (268 lines): `title="No course selected"`, `"That exam is not on this page"`, `"Final exam"`, and a failure path printing the transport's own `error.message`.
  - `/courses/lesson` (497 lines): `title="Answer"`, `aria-label="Practice"`, `"No lesson selected"`, `"In a nutshell"`, and the same raw-message failure path.
  - `/courses/new` (483 lines): the whole create-a-course form - six field labels, `"New course"`, the subtitle - in English, the worst of the five.
  - `/shared/detail` (238 lines): `"Channel not found"` and `"Loading channel"`.
  - `/shared/join` (60 lines): `"Join a shared channel"`, the subtitle, and `"This link is incomplete"`.
- **Basis:** the audit's own "Not checked": "The components these pages render. Their copy was not audited here; this issue is the strings written in the five route files. Not run here: no test suite, no server."
- **Still open at the tip:** four of the five. `/courses/exam` is now translated - `useAppTranslator` is imported at `:31` and called at `:75`, and neither literal above survives (that came with 277d5c4d3). `useAppTranslator` is still 0 in `courses/lesson`, `courses/new`, `shared/detail` and `shared/join`, and `shared/join:33` still reads `title="Join a shared channel"`. The English-only class is tracked in #2884.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2898

## /tasks/import (issue #2900)


- **What the page is for:** a 112-line route that pastes a CSV, previews what every row would do, commits the batch and can undo it, rendered through `PlanImportPanel` from the plan-sharing lane.
- **Headline findings, and what happened to each:**
  - No first paint: `Suspense fallback={null}`. **Fixed** - `:123-132` now has a skeleton fallback.
  - No visible heading: no `PageHeader` is imported or rendered. **Still open.** The audit corrected its own earlier claim here - the tab title was never missing, `route-titles.ts:250` and `RouteTitle` cover it - so what is missing is the visible heading above the panel, not the document title.
  - The notice was one low-opacity sentence for a refusal, a commit and a failed read. **Fixed** - `:102` is a `Callout` with a success/danger tone.
  - The reader's language came only from `?lang=`. **Fixed** - `:24-30` falls back to `useStoredSetting('language.locale')`.
  - **Still open: a failure is not told apart from a refusal.** `:39-44` catches everything in `loadBatches` and sets `planShare.import.refused`, the same key a refused import uses, and offers no retry.
  - **Still open, and owned elsewhere: a tasks route worded by the plan-sharing lane.** `:12-16` imports `PlanImportPanel` from `@/components/plan-sharing/` and borrows `planShare.import.*` keys. That is #2937.
- **Basis:** the audit's own register, read of the route and the four handlers; no render.
- **Still open at the tip:** the missing `PageHeader`, the one key for a failure and a refusal, and the borrowed lane. The other three landed in 11396b89c.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2900

## /focus/review (issue #2903)


- **What the page is for:** the weekly review - a saved page per week, a skip, the week's three numbers and planned-versus-done - `apps/web/app/focus/review/page.tsx`, 25 lines, over `WeeklyReviewCard` and `PlannedVersusDone`.
- **Headline findings:**
  - The saved review and the skip are not scoped to the account: `WEEKLY_REVIEW_STORAGE_KEY = 'focus.review.state'` (`WeeklyReviewCard.tsx:46`) is one localStorage key holding every week's page and skip, and nothing in the key or the payload names the user, so on a shared browser the next account inherits the previous one's skips.
  - A saved review can never be read back or corrected: `savedPage` is used only to choose which Callout to show (`:143`, `:279`), `savedPage.question` is never rendered, and once saved the week is in `completedWeeks` so the question box disappears for good.
  - Dates are printed as raw ISO keys: `focWeek.weekOf` is given `week.week` at `:189` and the planner rows print `row.day` directly (`PlannedVersusDone.tsx:117`), so a phone reads "Most focus on 2026-12-03".
  - The 500-session cap is silent: both cards ask for `limit: 500` (`:117`, `PlannedVersusDone.tsx:69`) and the handler caps, sorts and slices with nothing on screen saying so.
  - The page fetches `/api/sessions` twice for the same week, under two query keys.
- **Basis:** read of the route, both cards and both handlers; no render.
- **Still open at the tip:** all five. Same key at `:46`, `savedPage` still only at `:143` and `:279`, `:189` still passes `week.week`, `:117` still 500, `PlannedVersusDone.tsx:117` still prints `row.day`.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2903

## /practice (issue #2924)


- **What the page is for:** the practice queue - one card, a reveal, six grade buttons and a "make it count" link - `apps/web/app/practice/page.tsx`, 256 lines, over one read-only handler.
- **Headline findings:**
  - A malformed link reads as "you have nothing to practice": `parseIds` at `:59` returns an empty list for anything that is not a clean positive-integer list, and the page renders the empty state instead of saying the link was bad.
  - The interval labels are hardcoded English with Latin digits: `formatInterval` (`packages/core/src/fsrs.ts:140-155`) returns `<1m`, `12d`, `2.5mo`, and those strings are what the grade buttons print. Shared with `/review`; the class is #3222.
  - Nothing announces that the card changed: `next()` clears the reveal and advances the index with no live region and no focus move.
  - The loading skeleton is outside the direction wrapper, so an Arabic session gets a left-to-right skeleton before hydration.
  - A grade cannot be changed or cleared: `grade()` only sets a value and `aria-pressed` at `:225` shows the choice, but tapping again does not clear it.
  - The grade buttons carry no coarse-pointer minimum: `:219` is `grid grid-cols-2 gap-2 sm:grid-cols-4` with `p-2 text-sm` and no `[@media(pointer:coarse)]:min-h-11`.
- **Basis:** the audit's own "What is not complete": "No render. Nothing here was driven at 390 in light or dark, so the tap-target item is read from the class list, not measured... No live account."
- **Still open at the tip:** all six. `parseIds` at `:59`, no live region, `dir={dir}` only at `:116` and `:141` with the fallback before it, `grid-cols-2` at `:219`, `aria-pressed` at `:225`, `formatInterval` unchanged. Security is clean: the handler is read-only, gated at `route.ts:28`, and `realHref` is built from the row id.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2924

## /focus (issue #3467)

- **What the page is for:** the focus session page, `apps/web/app/focus/page.tsx` (1,738 lines), with the session, the distraction panel and the session history in one component.
- **Headline findings:**
  - **Translated at the top and English in the history.** `useAppTranslator` is imported at `:106` and `tShared` is called throughout (`:850`, `:911`, `:1049`, `:1070`, `:1086`), while the session history and the distraction panel never went through it: `:300` "Distraction apps", `:301-302` "These are logged when a focus session catches you switching to them.", `:325` "Nothing logged yet.", `:1561` `title="Session history"`, `:1571` `<Callout tone="danger" title="Couldn't load session history">`, `:1575` `<EmptyState title="No sessions yet">`. An Arabic reader gets an Arabic page whose bottom third is English, and the one failure sentence on the page is English too.
  - **The catalog home for this page is nearly empty.** `packages/core/src/i18n/catalogs/lanes/a15-route-focus.ts` holds one key (`shell.skipNav`) and its Arabic side mirrors that one key, so a reader looking for this page's own copy has no file to find it in. The focus strings that are translated live in the `c4*` and `focPhone.*` lanes.
  - **What is right and should be kept:** the history failure is not drawn as an empty list.
- **Basis:** code read at `30e2428079`; nothing was rendered.
- **Still open at the tip:** not re-checked after the audit's own read at `30e2428079`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #3467

## /motivation (issue #3480)

- **What the page is for:** the motivation page, `apps/web/app/motivation/page.tsx` (894 lines): WOOP goals, streaks, quests and season XP.
- **Headline findings:**
  - **The page has a translator and uses it seven times, all of them failure sentences or one badge.** `useAppTranslator` is taken at `:114`; every call is a `LocalizedLoadFailure` sentence (`:363`, `:515`, `:548`, `:610`, `:665`, `:827`) or the season XP badge (`:807`). Every other visible word is an English literal written inline, so in an Arabic session the page reads as English inside an Arabic shell.
  - **The merged PR that says otherwise only localized one string.** `757ba4f07` (#1929) covers "planner/ingest/motivation copy in both locales", and its own description of the motivation part is "the Season XP badge is `l6.motivation.seasonXp`". Nothing here is a regression from it; the page was never localized past that one line.
  - **The literals by region:** header `:229-230`; the WOOP form section title `:244`, the hint `:247`, the six labels `:254-:337`, the placeholders `:259-:330`, the button `:352` and the research sentence `:318-321`; then the goal cards.
- **Basis:** code read at `30e2428079`; nothing was rendered and no test was written.
- **Still open at the tip:** not re-checked after the audit's own read at `30e2428079`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #3480

## /exam-sim (issue #3494)

- **What the page is for:** the exam simulation entry, `apps/web/app/exam-sim/page.tsx` (994 lines), four views in one file: setup, active sitting, score and remediation.
- **Headline findings:**
  - **The submission confirmation is English-only.** `:623-648`: the sheet title ("Submit with unanswered questions?"), both buttons ("Keep working", "Submit exam") and the body stating the consequence ("You still have N unanswered question(s). Unanswered questions are graded as incorrect.") are literals. A candidate working in Arabic meets the one screen that decides whether their paper is submitted, in English, and the count is pluralised in English by hand (`confirmUnanswered === 1 ? '' : 's'`), which cannot work for Arabic at all.
  - **The sitting's status labels are English-only.** `role="timer" aria-label="Remaining time"` at `:528`, "Exam Mode" at `:521`, "Question {n} of {total}".
  - **A half-translated surface.** `t('exam.profiles.title')`, `t('exam.dates.title')`, `t('exam.packs.title')` and `t('exam.history.title')` at `:373-385` are translated while 24 user-visible strings around them are English literals, so the split lands on the strings that matter most.
- **Basis:** code read at `30e2428079`; `next dev` OOM-kills `next-server` on this box, so nothing was driven.
- **Still open at the tip:** not re-checked after the audit's own read at `30e2428079`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #3494

## /inbox/organize (issue #3543)

- **What the page is for:** the capture-organize page, `apps/web/app/inbox/organize/page.tsx` (835 lines) in one component, through `/api/capture/organize/*`.
- **Headline findings:**
  - **Translation is clean on both scans, and that is worth saying precisely.** The markup scan found 0 English literals and the state scan found 0; the page translates through `t(...)` throughout, sets its write-failure copy from `t('caporg.error')` with a comment saying why it is never `e.message` (`:124-127`), and uses `dir="auto"` on user text.
  - **Bulk apply is enabled with nothing to apply, and reports success.** `:520` disables the button only when nothing is selected. With items selected and all three fields empty, the click POSTs `{ ids, addTags: [], removeTags: [] }` to `/api/capture/organize/bulk`, changes nothing, and the toast at `:223` says `t('caporg.bulkDone', { n: r.changed })` with `n: 0`. A reader takes "0 changed" as a bug in the app rather than as "you did not ask for anything". The same section already does it right for the folder field.
- **Basis:** code read at `30e2428079`; `next dev` OOM-kills `next-server` on this box, so nothing was driven.
- **Still open at the tip:** not re-checked after the audit's own read at `30e2428079`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #3543

## /settings (issue #3554)

- **What the page is for:** the settings index, `apps/web/app/settings/page.tsx` (211 `t()` calls), which mounts one section that has no translator at all: `apps/web/app/settings/sections/OfflineQueueSection.tsx`, mounted at `page.tsx:919`.
- **Headline findings:**
  - **The mounted section is English end to end, in markup and in state.** The section is 153 lines with zero `t()` calls. `:71` `setNote('Discarded one waiting change.')` and `:76` `setNote('Discarded every waiting change. Nothing was sent.')` both render as the section's note after a discard; `:60-64` chooses the outcome sentence from `'The server refused that change, so it was dropped.'` and `'Still no answer from the server. It is still waiting.'`; `:86` `SectionHeader title="Waiting to be sent"`, `:87-90` the paragraph explaining that changes made while the server was unreachable are held in order, and `:93` `Nothing is waiting.`
  - **In an Arabic session the whole block reads as English inside an Arabic settings page**, including the sentence that tells the person what happened to a change they made.
  - **Why it was missed, which is the part worth keeping:** a scan for JSX text and for `title`/`label`/`placeholder`/`aria-label`/`description`/`hint` props finds nothing here. Every string is a literal passed to a state setter or a fragment assembled inside a callback, and a markup scan cannot see either.
- **Basis:** code read at `30e2428079`; nothing rendered, no test written.
- **Still open at the tip:** not re-checked after the audit's own read at `30e2428079`; the findings stand as the audit left them.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #3554

## /search (issue #2892)

- **What the page is for:** the global search page, `apps/web/app/search/page.tsx` (680 lines at `3241ab834`): header, query box, Ask panel, scope chips, results. Every result is a link out; the page itself writes nothing.
- **Headline findings:**
  - **Every result is drawn twice in the default `All` scope, and the two copies behave differently.** The grouped overview renders at `:495-540` (`GROUP_ORDER` through `ResultList`, then a Tasks group), and the flat list then renders the same hits again at `:541-573` (`shown.map` at `:546`). The copies are not the same row: the grouped one goes through `SearchResultRow`, whose link is `resultHref(hit.href, query)` (`:131-135`, `:142`), which appends `?q=`, and which shows the engine's match count (`:139`); the flat copy links to `hit.href` with no query and shows no count. Which copy a person clicks decides whether the page they land on knows what they were looking for.
  - **The query never reaches the URL.** `?q=` is read once, into initial state (`:183`, `:186-187`), and never written back: the file has no `router.replace`, no `history.replaceState` and no `history.pushState`. A search cannot be linked, reloaded or shared, and a reload returns the empty page.
  - **The page is half translated.** The chrome goes through `t()` (`:248`, `:259`, `:270`, `:581`, `:593`), but the result furniture does not: `(untitled)` at `:147` and `:556`, the count line at `:484-487`, the capped-overview callout at `:491-492`, the `Tasks` group heading at `:531`, the `done` badge at `:148`/`:557`, and the browsing-limit line at `:576`. Kind labels come from `SEARCH_KIND_LABELS`, an English constant at `packages/core/src/platform-search-kinds/index.ts:58`.
- **Basis:** code read at `3241ab834`: `apps/web/app/search/page.tsx` in full (680 lines), `packages/core/src/platform-search-kinds/index.ts:58`, `apps/web/src/lib/scoped-search.ts:81`, `:100`, `:102`. Not checked, because nothing was run: the page was never rendered at any width, in either theme or in Arabic, so the double render is read from the JSX branches and the two row components rather than seen; no search was executed against an index, so what the pages that open do with `?q=` is read from `resultHref` only; no test was written. The audit itself was code-read at `925a9e95`, labelled `code-reading`.
- **Still open at the tip:** all three hold at `3241ab834`. The double list has an unmerged fix, branch `fix/lh-search-double-list` (`c4910ecd8`), which is not on main. Since the audit was written the chrome's literals were replaced with `t()` calls, which narrows the third finding to the lines named above; the remaining strings are catalog work.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2892

## /templates (issue #2584)

- **What the page is for:** The template studio. `apps/web/app/templates/page.tsx` (7 lines) opens `TemplateStudio.tsx`, whose editor alone is `TemplateEditor.tsx` (1,444 lines, one of the thirteen over 1,100 in #2513). This is the surface that defines how the whole workspace looks.
- **Headline findings:**
  - **The page does not say what scope a template has.** The subtitle now says drafts and installs "save to your workspace and are kept on this device too" (`template.studio.subtitle`), which reads as workspace-wide, while installs actually sync per reader through `/api/templates/installs` (`apps/web/src/lib/templates-api.ts:73-111`) and drafts stay on the device and are mirrored. A scope statement is still worth writing, and it should say drafts are device-local and mirrored and installs follow the reader.
  - **No preview before applying.** The editor is the app's most powerful customisation surface and its least explained. A reader who can see a live preview of a template on a real page will use it; one who cannot will not.
  - **The editor is a split candidate.** 1,444 lines is the largest surface in the family and one of the thirteen over 1,100 in #2513.
- **Withdrawn by the audit's own comments:** "no header" (`TemplateStudio.tsx:391` renders a `PageHeader`) and "no API calls at the route or studio level" (the studio's transport is `@/lib/templates-api`, called on mount).
- **Still open at the tip:** the design findings above were not re-checked after the last pass of 2026-12-05 and stand as the audit left them. The defect the audit found in its second pass, a release that fails to re-sync on load being lost with no message (the release re-save in the mount sync, whose `catch` was empty), is filed as its own item on #2584.
- **Redesign it feeds:** none named in the audit
- **Full text:** #2584

## /pair (issue #2936)

- **What the page is for:** the one-time pairing screen, `apps/web/app/pair/page.tsx` (92 lines at `fc073e4db`): a secret field, a device label, and a submit that sets the session cookie and hard-navigates to `/`. No code, no session: the page never creates an owner by itself.
- **Headline findings:**
  - **The page never asks whether the install already has an owner.** `GET /api/auth/pair` answers exactly that (`apps/web/src/server/handlers/auth/pair/route.ts:21-23`, `ownerInitialized`), and the page imports only `apiSend` (`page.tsx:9`), so on a claimed install a reader fills in the form and learns on submit, when the POST answers 409 (`route.ts:43`). The probe exists with no consumer on this surface.
  - **The code field does not stop the phone from capitalising it.** `autoComplete="off"`, `spellCheck={false}`, `dir="ltr"`, and no `autoCapitalize`, `autoCorrect` or `inputMode` (`page.tsx:62-70`). The secret is case-sensitive, so iOS capitalising the first character turns a correct code into "That pairing code did not work", and nothing on screen suggests the phone changed anything. The field also has no `maxLength`, though the schema caps the secret at 200 (`route.ts:17`).
  - **The submit gate is invisible.** The button is disabled while `secret.trim().length < 10` (`page.tsx:84`) with nothing on screen saying why. The schema uses the same minimum (`route.ts:17`), so the number is right and only the explanation is missing.
  - **The error line is a raw palette step, and the help is not tied to the field.** `text-rose-600` at `page.tsx:79` where the kit's own error text is `text-danger-text` (`apps/web/src/ui/Field.tsx:75`); the `TextField` it mounts already takes an `error` prop (`Field.tsx:15`) and a `hint` prop (`:14`), which would wire the two loose help paragraphs at `page.tsx:88-89` through `aria-describedby`.
  - **Two findings from the audit are fixed at the tip, and are recorded here as fixed.** The success line paints: `setDone(true)` at `page.tsx:46` holds `PAIR_DONE_HOLD_MS` (900 ms, `:24`) before `window.location.assign('/')` at `:48`, so `l5auth.done` (`:83`) is readable. The lockout wait is read: `pairFailureMessage` branches on 429 and uses `retryAfterMs` (`apps/web/src/lib/pair-failure.ts:32-36`), so a refusal says how long to wait instead of "try again later".
- **Basis:** code read at `fc073e4db`: `apps/web/app/pair/page.tsx` in full (92 lines), `apps/web/src/server/handlers/auth/pair/route.ts` in full (58 lines), `apps/web/src/lib/pair-failure.ts` (40 lines), `apps/web/src/ui/Field.tsx` (`:14`, `:15`, `:75`). Not checked, because nothing was run: no pairing secret was issued or redeemed, so the lockout, single-use and expiry paths were not exercised - `route.ts` shows only that a refusal maps to 429, 409 or 400 and that a lockout carries `retry-after` (`:43`, `:52`); nothing was rendered at phone width, in either theme or in Arabic, so the capitalisation item is read from the attribute list and not observed on a phone; no test was written. The audit itself was code-read at `925a9e95`, labelled `code-reading`.
- **Still open at the tip:** the uncalled GET, the secret field's missing attributes, the invisible submit gate and the error styling hold at `fc073e4db`. The dead success line and the dropped lockout wait do not: both are fixed, cited above.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2936


## /scene (issue #2775)

- **What the page is for:** the scene player, `apps/web/app/scene/page.tsx` (277 lines at `d5b0caa7`, 246 at the audit base): it restores the last scene from device storage, falls back to the first installed one, and then either shows a choose-a-scene state or runs the scene full screen behind four floating controls (switch, share, background, settings). It carries its own retry policy, its own privacy gate for online scenes, and its own empty and error copy.
- **Headline findings:**
  - **The scene library is install-wide, and an id is the only selector.** `src/server/handlers/scenes/route.ts` is 43 lines with no `actorId` and no `workspaceId`: `GET` calls `listScenes()` with no argument (`:16`), `POST` calls `saveScene(body)` (`:30`), `DELETE` calls `deleteScene(id)` with the id taken from the query string (`:40`). Any session past the owner gate can read, replace or delete any scene on the install by id alone. The 409 on a delete is English prose and covers two different outcomes, "no such scene" and "this one is built in and will not go" (`:41`).
  - **A read that writes.** `GET` calls `ensureBuiltinScenes()` (`:15`), so a prefetch or a retry installs rows.
  - **The third failed load leaves nothing to click.** The retry is offered only while `retryOffer(failures) === 'retry'` (`:171`), and both the open-list button and the switcher are suppressed while `list.isError`, so a persistent failure is recoverable only by reloading the app.
  - **A screen reader is told the list is closed while it is open.** The control that opens it carries `aria-expanded={false}` as a literal (`:186`), and nothing sets it back; the floating switch control that opens the same panel has no `aria-expanded` at all.
  - **Six raw `<button>` elements** in a page otherwise built from the kit, which is where the 44px target, the token colours and the focus ring stop being guaranteed.
  - **The page has no way in.** `/scene` is not in `src/components/nav.ts`, and nothing in `app/` or `src/` links to it.
  - **What is right here is worth recording**, because most of this audit is not this careful: the four floating controls are `min-h-11`, the empty state carries exactly one action, the retry is capped deliberately rather than looping, network backgrounds load only behind a stored setting, and the message uses `role={list.isError ? 'alert' : 'status'}`.
- **Basis:** code read at `925a9e95`, with later passes at `0be22812` and `5e5615487`; `app/scene/page.tsx` and `handlers/scenes/route.ts` read in full (246 and 43 lines). Nothing rendered, no test written. Not checked: the six scene components the page imports, and the `@learning-hub/db` scene store behind the handler.
- **Still open at the tip:** all of it at `d5b0caa7`. `aria-expanded={false}` is still at `:186`, the retry is still gated at `:171`, the six raw buttons and the missing nav entry are unchanged, and the handler is still 43 lines with no identity past the door. Draft PR #4064 did not take the install-wide scoping, because that one is an owner decision rather than a page fix.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2775

## /tasks (issue #2896)

- **What the page is for:** the task screen, `apps/web/app/tasks/page.tsx` (790 lines at `d5b0caa7`, 744 at the audit base), which composes the list, the add bar, the row, the detail panel, the archive and trash views and the view customiser. It is the surface where a reader writes, reorders and completes.
- **Headline findings:**
  - **A failed read said two contradictory things at once.** The page builds `loadError` from four queries and renders a failure callout, and the empty branch under it was not gated, so one screen said "Tasks could not be loaded" and, directly below, "Your list is empty ... Add the first task above", with a live add bar between them. The audit's first version of this finding ("the page never reads the query's error state") was wrong and corrected twice in the issue's own comments: `grep -c isError` returns 0 because the page reads `.error`, not `.isError`. A search for the identifier you expect is not a search for the behaviour.
  - **The keyboard-shortcuts switch is ignored on the page that needs it most.** `taskKeyAction(event, loadShortcutOverrides())` passes two arguments (`:368`), and the third, `enabled`, defaults to true, so turning shortcuts off changes nothing here.
  - **`pageError` is never cleared.** Twelve call sites set it and none sets it back to null, and the callout has no dismiss, so one failed write leaves a red panel for the rest of the session.
  - **Reordering uses the fetch order, not the order on screen.** `ids` is `tasks.map((t) => t.id)` while the list renders `displayTasks`, so with a section present a move lands past a task that is not between them on screen.
  - **The cheat sheet lists five of the seven bindings the page honours**, and **the section header is a `role="button"` that swallows Enter and Space and does nothing**.
  - **The page was monolingual**: no translator and every string a literal, including the two undo labels and the bulk skip sentence, which are announced rather than only displayed.
  - **The largest unread surface in this audit**: fourteen endpoints and no handler read, so the audit makes no claim about their gates, their scoping, or what `bulk` accepts in `op`.
- **Basis:** code read at `925a9e95`, with correction passes at `30e2428079`, `5fb753b2` and `6657cf42`; `app/tasks/page.tsx` and `lib/task-keys.ts` read in full. Not read: the ten imported components and all fourteen route handlers. Nothing run.
- **Still open at the tip:** the contradiction is fixed - `loadError` at `:402`, a failure component with a retry at `:452-455`, and the empty branch gated by `loadError === null` at `:469` and again through `readState` at `:489`. Still open at `d5b0caa7`: the empty state's own copy is literal English at `:493` and `:500`, and `taskKeyAction` still passes two arguments at `:368`.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2896

## /worklog (issue #2902)

- **What the page is for:** the reader's tracked time for a range - a total, a per-day rollup, the session list and a CSV export, with a correction (delete) per session. `apps/web/app/worklog/page.tsx` is 359 lines at `d5b0caa7`, 282 at the audit base.
- **Headline findings:**
  - **No route here is gated only in the UI.** Four endpoints, all the one-argument `requirePrincipal` form. The audit's own warning is worth keeping: a grep for that form misses the capability form (`requirePrincipal(req, { capability: 'content.read' })`, as `/api/decks` uses), so quote whichever form the handler calls.
  - **The CSV export is a formula-execution surface.** `csvField` quotes on `/[",\n]/` only (`handlers/tasks-worklog/export/route.ts:21-23`), so a task title starting with `=`, `+`, `-` or `@` lands in the file as a live formula for Excel, Sheets and LibreOffice, and quoting would not stop it. A lone CR is not quoted either, although the docblock two lines above claims RFC 4180 quoting on the title.
  - **A failed rollup read said "No tracked time yet".** Both queries were bound as whole objects, the file read no error state on either, and the render took the empty branch because both sides of `hasActivity` were 0. A person with logged time whose read failed was told they had none.
  - **Times and days were string slices.** `startedAt.slice(11, 16)` showed the time in whatever zone the string carried, and the day labels printed the raw ISO day in both locales.
  - **The rest is presentation:** English only, `.panel` used directly instead of the kit `Panel`, a faint paragraph where a loading state belongs, and three `MotionSurface` wrappers sharing `id="worklog.page"`.
- **Basis:** code read at `925a9e95` and `ac335f30` (line numbers identical at both), with later passes at `0be22812` and `02520e002e42`. `app/worklog/page.tsx` read in full and `handlers/tasks-worklog/export/route.ts` read; nothing rendered, no export run, no export file opened.
- **Still open at the tip:** most of the register is fixed at `d5b0caa7` - the page translates, times and days go through the formatters, there is one `MotionSurface`, `Panel` and `Skeleton` are imported and used, and the read has its own failure branch (`rollup.isError || sessions.isError` at `:209`) rendered through `LoadFailure` (`:212`). Still open: `csvField` is unchanged at `:22`, so the formula and lone-CR gaps stand.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2902

## /nearby (issue #2894)

- **What the page is for:** `app/nearby/page.tsx` is a 5-line route that mounts `NearbyPanel` (`src/components/NearbyPanel.tsx`, 1,789 lines at `d5b0caa7`): pairing, the trusted-device list, sync health, sync history and the conflict list. Every nearby route goes through one owner-only seam, `nearby/access.ts`.
- **Headline findings:** four instances of the #2854 class on one page - a failed or absent read drawn as a confident statement.
  - **A failed sync-health read was drawn as an empty device list.** The catch set the rows to `[]`, the value a successful read with no rows returns, and the panel printed the sentence for "no session has finished yet" over it. Fixed on main: the section carries its own `failure` state and renders `LocalizedLoadFailure` with a retry.
  - **A failed conflicts read hid the section**, which is exactly what "no conflicts" looks like, on the one list where a person looks for a disagreement they need to settle. Fixed on main: the catch sets `failure` and the render answers with the load-failure panel.
  - **A failed history-storage read removed the section and left its siblings stale.** The catch reset `storage` only, so `gaps`, `attention` and `recent` kept the previous load's values, and `if (!storage) return null` drew the whole section as a device with no history storage. Fix in #5118.
  - **A failed rename or revoke was reported as a failed load.** Both set the same `failed` flag the peers read uses, so a write that never reached the server rendered as "Nearby devices did not load" with a retry that reloaded the list, while the pairing stayed live and nothing on screen said so. Fix in #5118, through the `setSessionNotice` path `setSyncMode` already used.
- **Basis:** code read at `925a9e95`, with later passes at `5fb753b2` and `13188e5e4`; `NearbyPanel.tsx` read in sections (the sync-health, history-storage, conflicts and peers paths) and the rest inventoried at its 21 catch sites. Nothing rendered, and no test was written at the time of the audit.
- **Still open at the tip:** the health and conflicts instances are fixed on main; the history-storage and write-failure instances are fixed in #5118, unmerged at `d5b0caa7`.
- **Redesign it feeds:** not stated in the audit
- **Full text:** #2894
