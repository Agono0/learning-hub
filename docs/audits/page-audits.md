# Page audits: archived briefs

The page audits filed during the 5 December sweep, moved out of the issue tracker and into the repo. Each section is one page as its lane audited it: what the page is for, the audit's headline findings, whether those findings still hold at the tip, and the redesign the audit feeds. The full text, with every measurement, citation and follow-up pass, stays on the issue and stays readable after it closes; the issue number is in each heading.

This is not a defect list. A concrete defect that was still present at the tip was taken out of its audit and filed as its own item, so it can be fixed and verified on its own. What is left here is design: what a page is for, what is wrong with how it presents itself, and which direction it should take. Where a direction is waiting on a decision, the section names the issue holding it.

Pages: 171. Compiled against origin/main 0cc73b81f, 6 December 2026. Headline findings are quoted from the audit, not rewritten.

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
