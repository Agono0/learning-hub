/**
 * The surface registry — the answer to "what motion does this surface use, and why".
 *
 * Every new UI surface registers one entry here and renders through `<MotionSurface
 * id="…">`. `MotionSurfaceId` is a key of this object, so an unregistered id is a TypeScript
 * error rather than a silent bypass. See `docs/motion-blueprint.md` §7 and
 * `docs/motion-summary.md` for the how-to.
 *
 * Picking an archetype is the whole design decision; the numbers come from
 * `./tokens`, the fallbacks from `./capability`.
 */

/** How a surface moves. */
export type MotionArchetype =
  /** Rises and fades in once, on mount or on first view. */
  | 'entrance'
  /** A group whose children land in sequence, once. */
  | 'list-stagger'
  /** A clip-path reveal (the "Turn" motif): content is uncovered, never moved far. */
  | 'masked-reveal'
  /** Marks a surface whose children share a `layoutId` and morph between states. */
  | 'shared-layout'
  /** No entrance; the surface only carries tactile press feedback. */
  | 'press'
  /** Scroll-scrubbed storytelling. Story surfaces only — see `docs/ui-design-signature.md` §5.8. */
  | 'scrub-story'
  /** Intentionally still. Dense text, forms, tables, in-progress assessment. */
  | 'static'

/** Why the surface moves at all. `static` surfaces say so explicitly. */
export type MotionPurpose =
  'guide attention' | 'explain hierarchy' | 'confirm interaction' | 'reward' | 'static'

export interface MotionSurfaceSpec {
  archetype: MotionArchetype
  purpose: MotionPurpose
  /** One line a reviewer can check the decision against. Required, so nobody animates "because". */
  note: string
  /**
   * What `off` means for this surface: an instant swap (`instant`, the default) or a short
   * opacity-only fade (`fade`) where an instant swap would read as a glitch.
   */
  reduced?: 'instant' | 'fade'
  /** `high-only` surfaces are dropped on `std`/`low`/`off` as well. */
  tier?: 'all' | 'high-only'
  /**
   * Where the motion actually lives, when it is not a `MotionSurface` call: a kit component
   * that owns its own choreography, or a CSS class on a server component. Every registry entry
   * is either referenced by code or declares this, and `tests/motion-audit.test.ts` enforces
   * it, so the registry cannot drift back into documenting decisions nothing implements.
   */
  implementedIn?: string
}

export const MOTION_SURFACES = {
  'pages.canvas': {
    archetype: 'static',
    purpose: 'static',
    note: 'The page canvas is a dense reading and editing surface (blocks at their page width, an outline, a menu); blocks that slide in while a person is placing a cursor read as lag.',
  },
  'pages.designer': {
    archetype: 'static',
    purpose: 'static',
    note: 'The page designer is a block editor with selection and drag; nothing moves except what the person moves.',
  },
  'public.guest-banner': {
    archetype: 'entrance',
    purpose: 'guide attention',
    note: 'The guest banner settles in once on arrival so a reader sees what the session is before reading; opacity and a short rise only, instant under reduced motion.',
    reduced: 'fade',
  },
  'shell.route': {
    archetype: 'entrance',
    purpose: 'guide attention',
    note: 'The route transition: one short opacity-only settle per navigation (app/template.tsx), never a slide or a transform, which would make every page a containing block.',
    reduced: 'fade',
    implementedIn: 'app/template.tsx (.page-enter)',
  },
  'dashboard.today': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'The dashboard lands in slots (header, queue, banners, rows) so the eye reads the order once.',
  },
  'dashboard.widget-row': {
    archetype: 'list-stagger',
    purpose: 'explain hierarchy',
    note: 'Widget rows stagger once on first paint; reordering never replays the entrance.',
  },
  'review.card-reveal': {
    archetype: 'masked-reveal',
    purpose: 'guide attention',
    note: 'The signature Turn: the answer is uncovered along one axis at duration.base / ease.enter; instant under reduced motion.',
  },
  'review.grade-commit': {
    archetype: 'press',
    purpose: 'confirm interaction',
    note: 'The chosen grade confirms on the control that caused it; one haptic, no travel.',
    implementedIn: 'app/review/page.tsx (grade buttons, CSS active state)',
  },
  'review.session-complete': {
    archetype: 'entrance',
    purpose: 'reward',
    note: 'The one celebration: composed once, 1.5s ceiling, never replayed on re-render.',
    implementedIn: 'app/review/page.tsx (ClayPop + .celebrate)',
  },
  'chunks.reader': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'The reader lands once as one block (document, progress, parts, plan); typing, marking a part done and moving through parts never replay it.',
  },
  'resurface.queue': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: "The day's queue lands once on open; keeping or discarding an item changes the text in place and never replays the entrance.",
  },
  'studysync.status': {
    archetype: 'entrance',
    purpose: 'confirm interaction',
    note: 'The saved-or-not line settles in once each time its state changes (saving, saved, offline), so a change from saved to offline is seen, not just read; the live region around it never remounts.',
    reduced: 'fade',
  },
  'sites.publicSearch': {
    archetype: 'static',
    purpose: 'static',
    note: 'A visitor search box and its results. A result list that animates reads as slow.',
  },
  'sites.publicNotFound': {
    archetype: 'static',
    purpose: 'static',
    note: 'The site not-found page. It is a dead end, so nothing moves.',
  },
  'sites.nav': {
    archetype: 'static',
    purpose: 'static',
    note: 'The menu, redirect and not-found editor. Editing a list should not be animated.',
  },
  'cards.note': {
    archetype: 'static',
    purpose: 'static',
    note: 'A note is text the learner is writing about a card; moving it would pull the eye off the words, so it does not move.',
  },
  'decks.color': {
    archetype: 'static',
    purpose: 'static',
    note: 'A palette row; a mark that animates draws the eye away from the deck names.',
  },
  'selections.saved': {
    archetype: 'static',
    purpose: 'static',
    note: 'A list of saved queries beside the builder; it should read as a shelf, not a feed.',
  },
  'cards.versions': {
    archetype: 'static',
    purpose: 'static',
    note: 'A record of what the card said. Reading history should not be animated.',
  },
  'decks.export': {
    archetype: 'static',
    purpose: 'static',
    note: 'A permission with consequences outside the app; it states itself plainly and does not celebrate.',
  },
  'cards.history': {
    archetype: 'static',
    purpose: 'static',
    note: 'The reviews a card has had. A record to read, and animating it would make it look live.',
  },
  'decks.presets': {
    archetype: 'static',
    purpose: 'static',
    note: 'Scheduling options and a reset preview must be read before a change is confirmed.',
  },
  'decks.weeklyPattern': {
    archetype: 'static',
    purpose: 'static',
    note: 'A week of marks and the two-week preview must be read before a change is saved; motion would rush a schedule decision.',
  },
  'decks.reset': {
    archetype: 'static',
    purpose: 'static',
    note: 'A destructive settings change shows the diff and waits for a confirm; motion here would rush a decision that should be read.',
  },
  'decks.notifyRoute': {
    archetype: 'static',
    purpose: 'static',
    note: 'A three-way choice for how this deck notifies; the answer is stored on press and nothing should move or reward it.',
  },
  'decks.dailyGoal': {
    archetype: 'static',
    purpose: 'static',
    note: 'A number the learner sets and reads back; nothing here should move or reward.',
  },
  'cards.replace': {
    archetype: 'static',
    purpose: 'static',
    note: 'A destructive text operation shows a count and waits for a confirm; motion here would rush a decision that should be read.',
  },
  'decks.list': {
    archetype: 'list-stagger',
    purpose: 'explain hierarchy',
    note: 'Deck cards land once on first paint; re-sorts do not replay it.',
  },
  'notes.reader': {
    archetype: 'static',
    purpose: 'static',
    note: 'Long-form reading. No reveals, no stagger, no kinetic type.',
    implementedIn: 'app/notes/page.tsx (static by law)',
  },
  'settings.form': {
    archetype: 'static',
    purpose: 'static',
    note: 'A form must not move while it is being filled.',
  },
  'settings.shortcuts': {
    archetype: 'static',
    purpose: 'static',
    note: 'A key table is read row by row; a reveal would move the combo the user is comparing.',
  },
  'settings.device': {
    archetype: 'static',
    purpose: 'static',
    note: 'A dense rule table a person reads row by row; motion would only delay the answer.',
    reduced: 'instant',
  },
  'databases.table': {
    archetype: 'static',
    purpose: 'static',
    note: 'Dense data grid. Only a removed row may collapse.',
  },
  'account.principal': {
    archetype: 'static',
    purpose: 'static',
    note: 'Two fields on a settings page: no entrance, no motion on a typing check. The availability line swaps text only.',
  },
  'principals.table': {
    archetype: 'static',
    purpose: 'static',
    note: 'The members list: rows never animate. A state chip swaps colour in place; the Show removed toggle changes which rows exist, not how they move.',
  },
  'forms.timed-countdown': {
    archetype: 'static',
    purpose: 'static',
    note: 'A countdown is read at a glance and must never move: the number updates in place with no pulse, no sweep and no colour until the final minute, when a single static warning appears.',
  },
  'exam.in-progress': {
    archetype: 'static',
    purpose: 'static',
    note: 'Assessment in progress: nothing moves while the timer runs.',
  },
  'forms.pre-open': {
    archetype: 'entrance',
    purpose: 'guide attention',
    note: 'The pre-opening answer (SOP-002) settles once: one title, one moment, nothing to fill in yet.',
    reduced: 'fade',
  },
  'forms.opening-schedule': {
    archetype: 'static',
    purpose: 'static',
    note: 'Owner settings with a live countdown. Dense controls and a ticking number: no entrance, no motion.',
  },
  'platform.intake': {
    archetype: 'static',
    purpose: 'static',
    note: 'Intake totals and reason codes are read as a table; rows and counts must not move.',
  },
  'reading.reader': {
    archetype: 'static',
    purpose: 'static',
    note: 'Long-form reading: the text, the outline and the marks never move; only a layer toggle swaps.',
  },
  'ink.canvas': {
    archetype: 'press',
    purpose: 'confirm interaction',
    note: 'The drawing page carries press feedback on its controls only; a stroke never moves once drawn.',
  },
  'invite.accept': {
    archetype: 'entrance',
    purpose: 'guide attention',
    note: 'The invite state card lands once and settles; the single primary action is the focus.',
    reduced: 'fade',
  },
  'inbox.automation': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'Inbox automation settles once so the three sections read top to bottom; forms stay still.',
  },
  'nav.sidebar': {
    archetype: 'press',
    purpose: 'confirm interaction',
    note: 'The desktop main menu: no entrance, no height animation on expand. Its only motion is the accent reach stroke (stroke-dashoffset) and press feedback on the row.',
  },
  'nav.sheet': {
    archetype: 'press',
    purpose: 'confirm interaction',
    note: 'The phone "All sections" sheet list: rows are already inside a drawer transition, so the list itself stays still and only confirms a tap.',
  },
  'study.timer': {
    archetype: 'static',
    purpose: 'static',
    note: 'The study timer counts down while you work: nothing around it moves.',
  },
  'forms.publish-bar': {
    archetype: 'press',
    purpose: 'confirm interaction',
    note: 'Publish, close and reopen: one button per state, no entrance. The confirmation dialog carries the only motion.',
  },
  'practice.session': {
    archetype: 'static',
    purpose: 'static',
    note: 'A retrieval attempt in progress: the card must not move, and practice is deliberately not a reward surface.',
  },
  'search.sessionSheet': {
    archetype: 'static',
    purpose: 'static',
    note: 'A short sheet of study decisions (mode, size, order); motion here would rush a choice the learner should read.',
  },
  'pages.share-reader': {
    archetype: 'static',
    purpose: 'static',
    note: 'A share link opens on a page of text a stranger is reading: nothing enters, moves or reorders. Only the sign-in control confirms a press.',
  },
  'import.rejections': {
    archetype: 'static',
    purpose: 'static',
    note: 'A list of refusals to read and act on. Animating it would dress up an error as a reveal.',
  },
  'import.preview': {
    archetype: 'static',
    purpose: 'static',
    note: 'The import preview: a step to read before committing, so it appears with the panel and does not perform.',
  },
  'highlight.palette': {
    archetype: 'static',
    purpose: 'static',
    note: 'The highlight legend: a thing to read and edit in place, so it appears with the panel and does not perform.',
  },
  'reading.resurface': {
    archetype: 'static',
    purpose: 'static',
    note: 'The highlights to revisit today: a card to read and decide on, so it appears without performing.',
  },
  // Practice studios and tool panels: dense, form-heavy surfaces stay still (blueprint §6).
  'studio.adaptive-exam': {
    archetype: 'static',
    purpose: 'static',
    note: 'Adaptive Exam: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.analogical-transfer': {
    archetype: 'static',
    purpose: 'static',
    note: 'Analogical Transfer: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.anchored-instruction': {
    archetype: 'static',
    purpose: 'static',
    note: 'Anchored Instruction: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.argumentation': {
    archetype: 'static',
    purpose: 'static',
    note: 'Argumentation: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.audio-commute': {
    archetype: 'static',
    purpose: 'static',
    note: 'Audio Commute: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.breathing-coherence': {
    archetype: 'static',
    purpose: 'static',
    note: 'Breathing Coherence: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.circadian-alertness': {
    archetype: 'static',
    purpose: 'static',
    note: 'Circadian Alertness: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.cognitive-apprenticeship': {
    archetype: 'static',
    purpose: 'static',
    note: 'Cognitive Apprenticeship: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.cognitive-flexibility': {
    archetype: 'static',
    purpose: 'static',
    note: 'Cognitive Flexibility: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.collaborative-scripts': {
    archetype: 'static',
    purpose: 'static',
    note: 'Collaborative Scripts: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.complex-problem-solving': {
    archetype: 'static',
    purpose: 'static',
    note: 'Complex Problem Solving: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.constellation': {
    archetype: 'static',
    purpose: 'static',
    note: 'Constellation: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.contrasting-cases': {
    archetype: 'static',
    purpose: 'static',
    note: 'Contrasting Cases: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.counterfactual': {
    archetype: 'static',
    purpose: 'static',
    note: 'Counterfactual: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.deliberate-practice': {
    archetype: 'static',
    purpose: 'static',
    note: 'Deliberate Practice: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.desirable-difficulty': {
    archetype: 'static',
    purpose: 'static',
    note: 'Desirable Difficulty: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.dual-coding': {
    archetype: 'static',
    purpose: 'static',
    note: 'Dual Coding: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.dual-process': {
    archetype: 'static',
    purpose: 'static',
    note: 'Dual Process: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.dynamic-assessment': {
    archetype: 'static',
    purpose: 'static',
    note: 'Dynamic Assessment: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.element-interactivity': {
    archetype: 'static',
    purpose: 'static',
    note: 'Element Interactivity: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.flow-state': {
    archetype: 'static',
    purpose: 'static',
    note: 'Flow State: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.generation-practice': {
    archetype: 'static',
    purpose: 'static',
    note: 'Generation Practice: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.implementation-intentions': {
    archetype: 'static',
    purpose: 'static',
    note: 'Implementation Intentions: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.information-gap': {
    archetype: 'static',
    purpose: 'static',
    note: 'Information Gap: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.inquiry': {
    archetype: 'static',
    purpose: 'static',
    note: 'Inquiry: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.interactive-mindmap': {
    archetype: 'static',
    purpose: 'static',
    note: 'Interactive Mindmap: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.knowledge-space': {
    archetype: 'static',
    purpose: 'static',
    note: 'Knowledge Space: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.memory-palace3-d': {
    archetype: 'static',
    purpose: 'static',
    note: 'Memory Palace3 D: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.metacognitive-journal': {
    archetype: 'static',
    purpose: 'static',
    note: 'Metacognitive Journal: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.model-inquiry': {
    archetype: 'static',
    purpose: 'static',
    note: 'Model Inquiry: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.ontological-shift': {
    archetype: 'static',
    purpose: 'static',
    note: 'Ontological Shift: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.peer-instruction': {
    archetype: 'static',
    purpose: 'static',
    note: 'Peer Instruction: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.private-vault': {
    archetype: 'static',
    purpose: 'static',
    note: 'Private Vault: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.productive-failure': {
    archetype: 'static',
    purpose: 'static',
    note: 'Productive Failure: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.reciprocal-teaching': {
    archetype: 'static',
    purpose: 'static',
    note: 'Reciprocal Teaching: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.reflective-equilibrium': {
    archetype: 'static',
    purpose: 'static',
    note: 'Reflective Equilibrium: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.representational-fluency': {
    archetype: 'static',
    purpose: 'static',
    note: 'Representational Fluency: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.schema-distillation': {
    archetype: 'static',
    purpose: 'static',
    note: 'Schema Distillation: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.self-explanation': {
    archetype: 'static',
    purpose: 'static',
    note: 'Self Explanation: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.skills': {
    archetype: 'static',
    purpose: 'static',
    note: 'Skills: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.sleep-consolidation': {
    archetype: 'static',
    purpose: 'static',
    note: 'Sleep Consolidation: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.socratic-dialectic': {
    archetype: 'static',
    purpose: 'static',
    note: 'Socratic Dialectic: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.spatial-cognition': {
    archetype: 'static',
    purpose: 'static',
    note: 'Spatial Cognition: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.study-buddies': {
    archetype: 'static',
    purpose: 'static',
    note: 'Study Buddies: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.study-planner-matrix': {
    archetype: 'static',
    purpose: 'static',
    note: 'Study Planner Matrix: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.successive-relearning': {
    archetype: 'static',
    purpose: 'static',
    note: 'Successive Relearning: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.system-dynamics': {
    archetype: 'static',
    purpose: 'static',
    note: 'System Dynamics: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.threshold': {
    archetype: 'static',
    purpose: 'static',
    note: 'Threshold: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.worked-example': {
    archetype: 'static',
    purpose: 'static',
    note: 'Worked Example: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.workload-balancer': {
    archetype: 'static',
    purpose: 'static',
    note: 'Workload Balancer: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.workload': {
    archetype: 'static',
    purpose: 'static',
    note: 'Workload: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'sites.publish-sheet': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'The publish sheet settles once with its sections (pages, databases, embeds, assets) so the owner reads the order.',
  },
  'sites.public-table': {
    archetype: 'static',
    purpose: 'static',
    note: 'A public database table is dense data for a reader; it stays still like every table surface.',
  },
  'collab.presence-panel': {
    archetype: 'static',
    purpose: 'static',
    note: 'Presence is polled; a panel that twitches on every beat would read as a glitch.',
  },
  'collab.live-switch': {
    archetype: 'static',
    purpose: 'static',
    note: 'A settings switch: nothing moves while it is being flipped.',
  },
  'collab.row-cursors': {
    archetype: 'static',
    purpose: 'static',
    note: 'Caret marks update as people type; motion would fight the text.',
  },
  'webhooks.inbound-list': {
    archetype: 'list-stagger',
    purpose: 'explain hierarchy',
    note: 'The inbound endpoint rows land in sequence once, so the failing one at the top is read first.',
  },
  'webhooks.manage-list': {
    archetype: 'list-stagger',
    purpose: 'explain hierarchy',
    note: 'Subscription cards stagger once on first paint so the failing-first order reads as ranking, not layout noise.',
  },
  'webhooks.delivery-log': {
    archetype: 'static',
    purpose: 'static',
    note: 'A dense per-endpoint delivery log: rows, payloads and replay controls stay still like any ops table.',
  },
  'comments.inbox': {
    archetype: 'list-stagger',
    purpose: 'explain hierarchy',
    note: 'Inbox rows land once on first paint; a re-filter or a new reply does not replay it.',
  },
  'related.panel': {
    archetype: 'entrance',
    purpose: 'guide attention',
    note: 'The related panel settles in once after the page body, so it never competes with the text being read.',
    reduced: 'fade',
  },
  'collections.index': {
    archetype: 'entrance',
    purpose: 'guide attention',
    note: 'The collection list settles in once as a block; rows are draggable, so they never animate individually.',
  },
  'collections.detail': {
    archetype: 'static',
    purpose: 'static',
    note: 'An ordered list the user reorders by hand: it stays still so a drop target never moves under the pointer.',
  },
  'workflow.bar': {
    archetype: 'entrance',
    purpose: 'guide attention',
    note: 'The workflow bar settles in once beside the title, so status and review state read before the body.',
    reduced: 'fade',
  },

  // Kit surfaces. The kit manages its own choreography through the motion tokens (each
  // entry names the file and the physics); MotionSurface wraps app surfaces, not primitives.
  'kit.tabs': {
    archetype: 'shared-layout',
    purpose: 'confirm interaction',
    note: 'Tabs.tsx: the active pill is one shared-layout element morphing on one axis, duration.micro / ease.move; instant under reduced motion.',
    implementedIn: 'src/ui/Tabs.tsx',
  },
  'kit.sheet': {
    archetype: 'static',
    purpose: 'static',
    note: 'The sheet has no motion of its own: it appears and disappears, and the animated overlays are the components/ui/* primitives. Registered static so nobody animates it to match a neighbour.',
    implementedIn: 'src/ui/Sheet.tsx (no motion of its own)',
  },
  'kit.modal': {
    archetype: 'entrance',
    purpose: 'guide attention',
    note: 'Modal.tsx: centered dialog scales 0.96 to 1 and fades; the exit is faster than the entrance.',
    implementedIn: 'src/ui/Modal.tsx (.animate-scale-in)',
  },
  'kit.dialog': {
    archetype: 'entrance',
    purpose: 'guide attention',
    note: 'components/ui/dialog.tsx: overlay fades at duration.base / ease.enter, content scales 0.96 to 1 on the settle transition; exits run duration.press / ease.exit.',
    implementedIn: 'src/components/ui/dialog.tsx',
  },
  'kit.alert-dialog': {
    archetype: 'entrance',
    purpose: 'guide attention',
    note: 'components/ui/alert-dialog.tsx: same Turn as the dialog, one step more urgent; tokens only.',
    implementedIn: 'src/components/ui/alert-dialog.tsx',
  },
  'kit.popover': {
    archetype: 'entrance',
    purpose: 'confirm interaction',
    note: 'components/ui/popover.tsx: ephemeral panel fades in at duration.press on the settle curve, scale 0.96 to 1.',
    implementedIn: 'src/components/ui/popover.tsx',
  },
  'kit.dropdown-menu': {
    archetype: 'entrance',
    purpose: 'confirm interaction',
    note: 'components/ui/dropdown-menu.tsx: menu panel fades at duration.press, scale 0.97 to 1; closes without travel.',
    implementedIn: 'src/components/ui/dropdown-menu.tsx',
  },
  'kit.tooltip': {
    archetype: 'entrance',
    purpose: 'confirm interaction',
    note: 'components/ui/tooltip.tsx: a 4px rise plus fade at duration.press; instant under reduced motion.',
    implementedIn: 'src/components/ui/tooltip.tsx',
  },
  'kit.accordion': {
    archetype: 'masked-reveal',
    purpose: 'explain hierarchy',
    note: 'components/ui/accordion.tsx: an opened item fades and settles its content at duration.base; closed items unmount.',
    implementedIn: 'src/components/ui/accordion.tsx',
  },
  'kit.chip-picker': {
    archetype: 'press',
    purpose: 'confirm interaction',
    note: 'components/ui/chip-picker.tsx: selection confirms on the chip itself; no entrance motion.',
    implementedIn: 'src/components/ui/chip-picker.tsx',
  },
  'kit.toast': {
    archetype: 'entrance',
    purpose: 'confirm interaction',
    note: 'Toast.tsx: fade plus 12px rise on entry, a faster collapse on exit (duration.fast / ease.exit).',
    implementedIn: 'src/ui/Feedback.tsx (.animate-*)',
  },
  'kit.button': {
    archetype: 'press',
    purpose: 'confirm interaction',
    note: 'Button.tsx: colour and press feedback only; no entrance motion.',
    implementedIn: 'src/ui/Button.tsx (CSS transitions)',
  },
  'kit.stat-card': {
    archetype: 'press',
    purpose: 'confirm interaction',
    note: 'StatCard.tsx: the value fill transitions width at duration.slow; the card itself stays still.',
    implementedIn: 'src/ui/StatCard.tsx (CSS transitions)',
  },
  'copy.bar': {
    archetype: 'entrance',
    purpose: 'guide attention',
    note: 'The copy bar settles in once beside the title; the duplicate panel opens in place with no extra motion.',
    reduced: 'fade',
  },
  'insights.panel': {
    archetype: 'entrance',
    purpose: 'guide attention',
    note: 'The counts panel settles in once beside the title; counts change in place with no animation.',
    reduced: 'fade',
  },

  // Telemetry HUDs and readout panels: dense data surfaces stay still (blueprint §6).
  'hud.adaptive-exam': {
    archetype: 'static',
    purpose: 'static',
    note: 'Adaptive Exam: a dense telemetry/readout panel; stays still (blueprint section 6).',
  },
  'hud.analogical-transfer': {
    archetype: 'static',
    purpose: 'static',
    note: 'Analogical Transfer: a dense telemetry/readout panel; stays still (blueprint section 6).',
  },
  'hud.argumentation': {
    archetype: 'static',
    purpose: 'static',
    note: 'Argumentation: a dense telemetry/readout panel; stays still (blueprint section 6).',
  },
  'hud.cardiac-coherence': {
    archetype: 'static',
    purpose: 'static',
    note: 'Cardiac Coherence: a dense telemetry/readout panel; stays still (blueprint section 6).',
  },
  'hud.cognitive-flexibility': {
    archetype: 'static',
    purpose: 'static',
    note: 'Cognitive Flexibility: a dense telemetry/readout panel; stays still (blueprint section 6).',
  },
  'hud.cognitive-load': {
    archetype: 'static',
    purpose: 'static',
    note: 'Cognitive Load: a dense telemetry/readout panel; stays still (blueprint section 6).',
  },
  'hud.concept-inspector': {
    archetype: 'static',
    purpose: 'static',
    note: 'Concept Inspector: a dense telemetry/readout panel; stays still (blueprint section 6).',
  },
  'hud.concept-schema': {
    archetype: 'static',
    purpose: 'static',
    note: 'Concept Schema: a dense telemetry/readout panel; stays still (blueprint section 6).',
  },
  'hud.counterfactual': {
    archetype: 'static',
    purpose: 'static',
    note: 'Counterfactual: a dense telemetry/readout panel; stays still (blueprint section 6).',
  },
  'hud.deliberate-practice': {
    archetype: 'static',
    purpose: 'static',
    note: 'Deliberate Practice: a dense telemetry/readout panel; stays still (blueprint section 6).',
  },
  'hud.desirable-difficulty': {
    archetype: 'static',
    purpose: 'static',
    note: 'Desirable Difficulty: a dense telemetry/readout panel; stays still (blueprint section 6).',
  },
  'hud.dual-coding': {
    archetype: 'static',
    purpose: 'static',
    note: 'Dual Coding: a dense telemetry/readout panel; stays still (blueprint section 6).',
  },
  'hud.dual-process': {
    archetype: 'static',
    purpose: 'static',
    note: 'Dual Process: a dense telemetry/readout panel; stays still (blueprint section 6).',
  },
  'hud.element-interactivity': {
    archetype: 'static',
    purpose: 'static',
    note: 'Element Interactivity: a dense telemetry/readout panel; stays still (blueprint section 6).',
  },
  'hud.epistemic-network': {
    archetype: 'static',
    purpose: 'static',
    note: 'Epistemic Network: a dense telemetry/readout panel; stays still (blueprint section 6).',
  },
  'hud.faded-scaffolding': {
    archetype: 'static',
    purpose: 'static',
    note: 'Faded Scaffolding: a dense telemetry/readout panel; stays still (blueprint section 6).',
  },
  'hud.feedback-studio': {
    archetype: 'static',
    purpose: 'static',
    note: 'Feedback Studio: a dense telemetry/readout panel; stays still (blueprint section 6).',
  },
  'hud.feynman-explanation': {
    archetype: 'static',
    purpose: 'static',
    note: 'Feynman Explanation: a dense telemetry/readout panel; stays still (blueprint section 6).',
  },
  'hud.generation-matrix': {
    archetype: 'static',
    purpose: 'static',
    note: 'Generation Matrix: a dense telemetry/readout panel; stays still (blueprint section 6).',
  },
  'hud.leitner': {
    archetype: 'static',
    purpose: 'static',
    note: 'Leitner: a dense telemetry/readout panel; stays still (blueprint section 6).',
  },
  'hud.reflective-equilibrium': {
    archetype: 'static',
    purpose: 'static',
    note: 'Reflective Equilibrium: a dense telemetry/readout panel; stays still (blueprint section 6).',
  },
  'hud.representational-fluency': {
    archetype: 'static',
    purpose: 'static',
    note: 'Representational Fluency: a dense telemetry/readout panel; stays still (blueprint section 6).',
  },
  'hud.self-regulated-learning': {
    archetype: 'static',
    purpose: 'static',
    note: 'Self Regulated Learning: a dense telemetry/readout panel; stays still (blueprint section 6).',
  },
  'hud.spatial-locus': {
    archetype: 'static',
    purpose: 'static',
    note: 'Spatial Locus: a dense telemetry/readout panel; stays still (blueprint section 6).',
  },
  'hud.technique-audit': {
    archetype: 'static',
    purpose: 'static',
    note: 'Technique Audit: a dense telemetry/readout panel; stays still (blueprint section 6).',
  },
  'hud.threshold-liminal': {
    archetype: 'static',
    purpose: 'static',
    note: 'Threshold Liminal: a dense telemetry/readout panel; stays still (blueprint section 6).',
  },
  'hud.toulmin-argument': {
    archetype: 'static',
    purpose: 'static',
    note: 'Toulmin Argument: a dense telemetry/readout panel; stays still (blueprint section 6).',
  },

  // Route-level and marketplace surfaces registered during the adoption sweep.
  'curriculum.overview': {
    archetype: 'static',
    purpose: 'static',
    note: 'Course overview: its ClayIn entrance choreography is hand-rolled until batch 2 replaces the call sites; the root registers as still.',
  },
  'exam.sim': {
    archetype: 'static',
    purpose: 'static',
    note: 'Exam simulator: a multi-view assessment surface; nothing moves while a timer can run. Wraps when the view roots are rebuilt in batch 3.',
  },
  'marketplace.card': {
    archetype: 'static',
    purpose: 'static',
    note: 'Listing card: the hover lift is tactile press feedback on the control itself; no entrance motion.',
  },
  'approvals.bar': {
    archetype: 'static',
    purpose: 'static',
    note: 'The review bar on a page: approve, reject and the comment box. A decision control, so nothing moves.',
  },
  'analytics.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'The page body settles in once on arrival, with staggered children where the page has a list. Still runs on the legacy foundation: it uses a per-block delay the registry component does not offer yet.',
  },
  'arena-3d.page': {
    archetype: 'static',
    purpose: 'static',
    note: 'This page file carries no entrance of its own. The audit matched it only through shared kit imports (chip-picker, alert-dialog), which register separately. Dense working surface, so it stays still by decision.',
    implementedIn: 'app/arena-3d/page.tsx (no entrance)',
  },
  'automations.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'The page body settles in once on arrival so the header and first block read in order; opacity and a short rise only, instant under reduced motion.',
  },
  'backup.legacy-scan.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'The page body settles in once on arrival so the header and first block read in order; opacity and a short rise only, instant under reduced motion.',
  },
  'backup.safety.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'The page body settles in once on arrival so the header and first block read in order; opacity and a short rise only, instant under reduced motion.',
  },
  'boards.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'The page body settles in once on arrival so the header and first block read in order; opacity and a short rise only, instant under reduced motion.',
  },
  'canvas.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'The page reveals through the GSAP reveal hook (useGsapReveal), which cleans up with gsap.context().revert(); it is not on the framer foundation. Opacity and transform only.',
    implementedIn: 'src/lib/useGsapReveal.ts (useGsapReveal)',
  },
  'categorization.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'The page body settles in once on arrival so the header and first block read in order; opacity and a short rise only, instant under reduced motion.',
  },
  'cognitive-load.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'The page body settles in once on arrival so the header and first block read in order; opacity and a short rise only, instant under reduced motion.',
  },
  'consistency.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'The page body settles in once on arrival so the header and first block read in order; opacity and a short rise only, instant under reduced motion.',
  },
  'courses.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'The page body settles in once on arrival, with staggered children where the page has a list. Still runs on the legacy foundation: it uses a per-block delay the registry component does not offer yet.',
  },
  'courses.certificate.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'The page body settles in once on arrival, with staggered children where the page has a list. Still runs on the legacy foundation: it uses a per-block delay the registry component does not offer yet.',
  },
  'courses.course.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'The page body settles in once on arrival, with staggered children where the page has a list. Still runs on the legacy foundation: it uses a per-block delay the registry component does not offer yet.',
  },
  'courses.exam.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'The page body settles in once on arrival, with staggered children where the page has a list. Still runs on the legacy foundation: it uses a per-block delay the registry component does not offer yet.',
  },
  'courses.lesson.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'The page body settles in once on arrival, with staggered children where the page has a list. Still runs on the legacy foundation: it uses a per-block delay the registry component does not offer yet.',
  },
  'courses.new.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'The page body settles in once on arrival, with staggered children where the page has a list. Still runs on the legacy foundation: it uses a per-block delay the registry component does not offer yet.',
  },
  'epistemic.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'The page body settles in once on arrival so the header and first block read in order; opacity and a short rise only, instant under reduced motion.',
  },
  'exports.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'The page body settles in once on arrival so the header and first block read in order; opacity and a short rise only, instant under reduced motion.',
  },
  'feedback-studio.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'The page body settles in once on arrival so the header and first block read in order; opacity and a short rise only, instant under reduced motion.',
  },
  'feynman.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'The page body settles in once on arrival, with staggered children where the page has a list. Still runs on the legacy foundation: it uses a per-block delay the registry component does not offer yet.',
  },
  'games.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'The page reveals through the GSAP reveal hook (useGsapReveal), which cleans up with gsap.context().revert(); it is not on the framer foundation. Opacity and transform only.',
    implementedIn: 'src/lib/useGsapReveal.ts (useGsapReveal)',
  },
  'habits.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'The page body settles in once on arrival so the header and first block read in order; opacity and a short rise only, instant under reduced motion.',
  },
  'ideas.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'The page body settles in once on arrival so the header and first block read in order; opacity and a short rise only, instant under reduced motion.',
  },
  'ingest.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'The page reveals through the GSAP reveal hook (useGsapReveal), which cleans up with gsap.context().revert(); it is not on the framer foundation. Opacity and transform only.',
    implementedIn: 'src/lib/useGsapReveal.ts (useGsapReveal)',
  },
  'interleaving.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'The page body settles in once on arrival so the header and first block read in order; opacity and a short rise only, instant under reduced motion.',
  },
  'metacognition.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'The page body settles in once on arrival so the header and first block read in order; opacity and a short rise only, instant under reduced motion.',
  },
  'metrics.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'The page body settles in once on arrival so the header and first block read in order; opacity and a short rise only, instant under reduced motion.',
  },
  'motivation.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'The page body settles in once on arrival so the header and first block read in order; opacity and a short rise only, instant under reduced motion.',
  },
  'notes.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'The page body settles in once on arrival, with staggered children where the page has a list. Still runs on the legacy foundation: it uses a per-block delay the registry component does not offer yet.',
  },
  'notes.transfer.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'The page body settles in once on arrival so the header and first block read in order; opacity and a short rise only, instant under reduced motion.',
  },
  'notifications.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'The page body settles in once on arrival so the header and first block read in order; opacity and a short rise only, instant under reduced motion.',
  },
  'palace.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'The page reveals through the GSAP reveal hook (useGsapReveal), which cleans up with gsap.context().revert(); it is not on the framer foundation. Opacity and transform only.',
    implementedIn: 'src/lib/useGsapReveal.ts (useGsapReveal)',
  },
  'palace-3d.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'The page reveals through the GSAP reveal hook (useGsapReveal), which cleans up with gsap.context().revert(); it is not on the framer foundation. Opacity and transform only.',
    implementedIn: 'src/lib/useGsapReveal.ts (useGsapReveal)',
  },
  'permissions.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'The page body settles in once on arrival so the header and first block read in order; opacity and a short rise only, instant under reduced motion.',
  },
  'pretest.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'The page reveals through the GSAP reveal hook (useGsapReveal), which cleans up with gsap.context().revert(); it is not on the framer foundation. Opacity and transform only.',
    implementedIn: 'src/lib/useGsapReveal.ts (useGsapReveal)',
  },
  'prototype-exemplar.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'The page body settles in once on arrival so the header and first block read in order; opacity and a short rise only, instant under reduced motion.',
  },
  'quotes.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'The page body settles in once on arrival, with staggered children where the page has a list. Still runs on the legacy foundation: it uses a per-block delay the registry component does not offer yet.',
  },
  'search.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'The page body settles in once on arrival, with staggered children where the page has a list. Still runs on the legacy foundation: it uses a per-block delay the registry component does not offer yet.',
  },
  'srl.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'The page body settles in once on arrival so the header and first block read in order; opacity and a short rise only, instant under reduced motion.',
  },
  'tasks.page': {
    archetype: 'static',
    purpose: 'static',
    note: 'This page file carries no entrance of its own. The audit matched it only through shared kit imports (chip-picker, alert-dialog), which register separately. Dense working surface, so it stays still by decision.',
    implementedIn: 'app/tasks/page.tsx (no entrance)',
  },
  'tasks.tags.page': {
    archetype: 'static',
    purpose: 'static',
    note: 'This page file carries no entrance of its own. The audit matched it only through shared kit imports (chip-picker, alert-dialog), which register separately. Dense working surface, so it stays still by decision.',
    implementedIn: 'app/tasks/tags/page.tsx (no entrance)',
  },
  'tutor.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'The page body settles in once on arrival, with staggered children where the page has a list. Still runs on the legacy foundation: it uses a per-block delay the registry component does not offer yet.',
  },
  'voice-tutor.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'The page body settles in once on arrival, with staggered children where the page has a list. Still runs on the legacy foundation: it uses a per-block delay the registry component does not offer yet.',
  },
  'weekly.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'The page body settles in once on arrival so the header and first block read in order; opacity and a short rise only, instant under reduced motion.',
  },
  'worklog.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'The page body settles in once on arrival so the header and first block read in order; opacity and a short rise only, instant under reduced motion.',
  },
  'workspace-admin.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'The page body settles in once on arrival so the header and first block read in order; opacity and a short rise only, instant under reduced motion.',
  },
  'world.page': {
    archetype: 'static',
    purpose: 'static',
    note: 'This page file carries no entrance of its own. The audit matched it only through shared kit imports (chip-picker, alert-dialog), which register separately. Dense working surface, so it stays still by decision.',
    implementedIn: 'app/world/page.tsx (no entrance)',
  },
  'analogy.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'Entrance for app/analogy/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'anchored.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'Entrance for app/anchored/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'apprenticeship.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'Entrance for app/apprenticeship/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'argumentation.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'Entrance for app/argumentation/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'audio-commute.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'Entrance for app/audio-commute/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'backup.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'Entrance for app/backup/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'causal.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'Entrance for app/causal/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'collaborative.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'Entrance for app/collaborative/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'complex-problem-solving.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'Entrance for app/complex-problem-solving/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'conceptual-change.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'Entrance for app/conceptual-change/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'contrasting.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'Entrance for app/contrasting/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'courses.page.list': {
    archetype: 'list-stagger',
    purpose: 'explain hierarchy',
    note: 'List in app/courses/page.tsx, moved off the legacy Stagger: children land in sequence once, capped at the stagger ceiling; the container itself stays still.',
  },
  'curiosity.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'Entrance for app/curiosity/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'curriculum.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'Entrance for app/curriculum/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'decks.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'Entrance for app/decks/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'decks.page.list': {
    archetype: 'list-stagger',
    purpose: 'explain hierarchy',
    note: 'List in app/decks/page.tsx, moved off the legacy Stagger: children land in sequence once, capped at the stagger ceiling; the container itself stays still.',
  },
  'deliberate.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'Entrance for app/deliberate/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'difficulty.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'Entrance for app/difficulty/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'dual-coding.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'Entrance for app/dual-coding/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'dual-process.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'Entrance for app/dual-process/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'equilibrium.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'Entrance for app/equilibrium/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'app.error': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'Entrance for app/error.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'exam-sim.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'Entrance for app/exam-sim/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'exam-sim.page.list': {
    archetype: 'list-stagger',
    purpose: 'explain hierarchy',
    note: 'List in app/exam-sim/page.tsx, moved off the legacy Stagger: children land in sequence once, capped at the stagger ceiling; the container itself stays still.',
  },
  'flexibility.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'Entrance for app/flexibility/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'focus.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'Entrance for app/focus/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'generation.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'Entrance for app/generation/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'implementation-intentions.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'Entrance for app/implementation-intentions/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'inbox.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'Entrance for app/inbox/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'inquiry.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'Entrance for app/inquiry/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'interactivity.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'Entrance for app/interactivity/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'knowledge-space.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'Entrance for app/knowledge-space/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'mindmap.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'Entrance for app/mindmap/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'model-inquiry.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'Entrance for app/model-inquiry/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'app.not-found': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'Entrance for app/not-found.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'notes.page.list': {
    archetype: 'list-stagger',
    purpose: 'explain hierarchy',
    note: 'List in app/notes/page.tsx, moved off the legacy Stagger: children land in sequence once, capped at the stagger ceiling; the container itself stays still.',
  },
  'peer-instruction.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'Entrance for app/peer-instruction/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'physiology.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'Entrance for app/physiology/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'planner.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'Entrance for app/planner/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'productive-failure.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'Entrance for app/productive-failure/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'quotes.page.list': {
    archetype: 'list-stagger',
    purpose: 'explain hierarchy',
    note: 'List in app/quotes/page.tsx, moved off the legacy Stagger: children land in sequence once, capped at the stagger ceiling; the container itself stays still.',
  },
  'reading.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'Entrance for app/reading/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'reciprocal-teaching.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'Entrance for app/reciprocal-teaching/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'representations.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'Entrance for app/representations/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'scaffolding.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'Entrance for app/scaffolding/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'search.page.list': {
    archetype: 'list-stagger',
    purpose: 'explain hierarchy',
    note: 'List in app/search/page.tsx, moved off the legacy Stagger: children land in sequence once, capped at the stagger ceiling; the container itself stays still.',
  },
  'self-explanation.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'Entrance for app/self-explanation/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'settings.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'Entrance for app/settings/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'sites.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'Entrance for app/sites/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'skills.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'Entrance for app/skills/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'sleep-tmr.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'Entrance for app/sleep-tmr/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'spatial.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'Entrance for app/spatial/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'successive-relearning.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'Entrance for app/successive-relearning/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'system-dynamics.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'Entrance for app/system-dynamics/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'threshold.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'Entrance for app/threshold/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'weakness.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'Entrance for app/weakness/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'weakness.page.list': {
    archetype: 'list-stagger',
    purpose: 'explain hierarchy',
    note: 'List in app/weakness/page.tsx, moved off the legacy Stagger: children land in sequence once, capped at the stagger ceiling; the container itself stays still.',
  },
  'workload.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'Entrance for app/workload/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'zpd.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'Entrance for app/zpd/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'dashboard.analytics-glimpse-widget.list': {
    archetype: 'list-stagger',
    purpose: 'explain hierarchy',
    note: 'List in src/components/dashboard/AnalyticsGlimpseWidget.tsx, moved off the legacy Stagger: children land in sequence once, capped at the stagger ceiling; the container itself stays still.',
  },
  'dashboard.daily-loop-widget.list': {
    archetype: 'list-stagger',
    purpose: 'explain hierarchy',
    note: 'List in src/components/dashboard/DailyLoopWidget.tsx, moved off the legacy Stagger: children land in sequence once, capped at the stagger ceiling; the container itself stays still.',
  },
  'dashboard.timer-widget.list': {
    archetype: 'list-stagger',
    purpose: 'explain hierarchy',
    note: 'List in src/components/dashboard/TimerWidget.tsx, moved off the legacy Stagger: children land in sequence once, capped at the stagger ceiling; the container itself stays still.',
  },
  'exam-sim.score-banner': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'The graded report appears after the person submits; it settles in once (opacity and a short rise), instant under reduced motion. Moved off the local ClayPop scale pop.',
  },
  'curriculum.client-state': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'Content that appears from a client action settles in once (opacity and a short rise), instant under reduced motion. Moved off the local ClayPop scale pop.',
  },
  'bookmarks.page': {
    archetype: 'entrance',
    purpose: 'guide attention',
    note: 'Bookmarks and the resume panel settle in once on arrival, the first thing a reader sees on this route.',
    reduced: 'fade',
  },
  'exam-sim.packs': {
    archetype: 'entrance',
    purpose: 'guide attention',
    note: 'The offline exam packs list settles in once on arrival.',
    reduced: 'fade',
  },
  'notes.paths': {
    archetype: 'entrance',
    purpose: 'guide attention',
    note: 'The note paths studio settles in once on arrival.',
    reduced: 'fade',
  },
  'reading.book': {
    archetype: 'entrance',
    purpose: 'guide attention',
    note: 'An opened book settles in once, so the first page does not pop in. Opacity and a short rise; instant under reduced motion.',
    reduced: 'fade',
  },
  'search.result': {
    archetype: 'entrance',
    purpose: 'guide attention',
    note: 'The result-link notice settles in once after the lookup answers. Redirect answers render nothing, so only a message ever animates.',
    reduced: 'fade',
  },
  'courses.catalogue': {
    archetype: 'entrance',
    purpose: 'guide attention',
    note: 'The catalogue settles in once on arrival, after the Suspense boundary resolves.',
    reduced: 'fade',
  },
  'journal.page': {
    archetype: 'entrance',
    purpose: 'explain hierarchy',
    note: 'The journal page settles in once on arrival, moved off the legacy ClayIn; opacity and a short rise, instant under reduced motion.',
  },
} as const satisfies Record<string, MotionSurfaceSpec>

/** Every registered surface id. Using an unregistered id is a type error. */
export type MotionSurfaceId = keyof typeof MOTION_SURFACES

/** The spec for one surface. */
export function motionSurfaceSpec(id: MotionSurfaceId): MotionSurfaceSpec {
  return MOTION_SURFACES[id]
}
