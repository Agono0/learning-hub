/**
 * The reviewer-facing half of every surface entry: why it moves (`purpose`, `note`) and where
 * the motion lives when it is not a `MotionSurface` call (`implementedIn`).
 *
 * Read only by tests and by `scripts/motion-report.mjs`. NEVER import this from app code, a
 * component or `./index.ts`: it is about 55 KB of prose, and anything the app imports ships
 * to every page that renders a motion surface (this split exists because the combined
 * registry pushed seven routes over their byte ceilings).
 *
 * Adding a surface is two entries with the same id: archetype/reduced/tier in `./surfaces.ts`,
 * purpose/note in this file. `SURFACE_NOTES` is typed `Record<MotionSurfaceId, ...>`, so a
 * missing or extra note is a type error, and `tests/motion-tokens.test.ts` checks the rest.
 */
import type { MotionSurfaceId } from './surfaces'

/** Why the surface moves at all. `static` surfaces say so explicitly. */
export type MotionPurpose =
  'guide attention' | 'explain hierarchy' | 'confirm interaction' | 'reward' | 'static'

/**
 * The cue that is not motion (`packages/core/src/motion/cues.ts`, rule 1: every meaningful
 * motion is paired with a cue that is not motion). It names what a person still has when the
 * motion is off or unseen:
 *  - `content-in-place`: the content is in the DOM at its final position and size from the
 *    first frame; the motion only eases the arrival.
 *  - `pressed-state`: the control carries a pressed/selected shape (border, fill, `aria-pressed`),
 *    not just the squash.
 *  - `position-change`: the element ends in a new place the person can see and read.
 */
export type MotionSurfaceCue = 'content-in-place' | 'pressed-state' | 'position-change'

interface MotionSurfaceNoteBase {
  purpose: MotionPurpose
  /** One line a reviewer can check the decision against. Required, so nobody animates "because". */
  note: string
  /**
   * Where the motion actually lives, when it is not a `MotionSurface` call: a kit component
   * that owns its own choreography, or a CSS class on a server component. Every registry entry
   * is either referenced by code or declares this, and `tests/motion-audit.test.ts` enforces
   * it, so the registry cannot drift back into documenting decisions nothing implements.
   */
  implementedIn?: string
}

/**
 * A `static` surface moves nothing, so it has no cue. Every other purpose is a moving surface
 * and must carry one; `tests/motion-audit.test.ts` also checks the cue against the archetype
 * in `./surfaces.ts` through `./cue-gate.ts`.
 */
export type MotionSurfaceNote =
  | (MotionSurfaceNoteBase & { purpose: 'static'; cue?: undefined })
  | (MotionSurfaceNoteBase & { purpose: Exclude<MotionPurpose, 'static'>; cue: MotionSurfaceCue })

export const SURFACE_NOTES = {
  'pages.canvas': {
    purpose: 'static',
    note: 'The page canvas is a dense reading and editing surface (blocks at their page width, an outline, a menu); blocks that slide in while a person is placing a cursor read as lag.',
  },
  'pages.designer': {
    purpose: 'static',
    note: 'The page designer is a block editor with selection and drag; nothing moves except what the person moves.',
  },
  'billing.invoices': {
    purpose: 'static',
    note: 'The billing invoice list: dense records read across rows, so a filter or a page change swaps the table in place instead of animating money.',
  },
  'public.guest-banner': {
    purpose: 'guide attention',
    cue: 'content-in-place',
    note: 'The guest banner settles in once on arrival so a reader sees what the session is before reading; opacity and a short rise only, instant under reduced motion.',
  },
  'shell.route': {
    purpose: 'guide attention',
    cue: 'content-in-place',
    note: 'The route transition: one short opacity-only settle per navigation (app/template.tsx), never a slide or a transform, which would make every page a containing block.',
    implementedIn: 'app/template.tsx (.page-enter)',
  },
  'dashboard.today': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'The dashboard lands in slots (header, queue, banners, rows) so the eye reads the order once.',
  },
  'dashboard.widget-row': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'Widget rows stagger once on first paint; reordering never replays the entrance.',
  },
  'review.card-reveal': {
    purpose: 'guide attention',
    cue: 'content-in-place',
    note: 'The signature Turn: the answer is uncovered along one axis at duration.base / ease.enter; instant under reduced motion.',
  },
  'review.grade-commit': {
    purpose: 'confirm interaction',
    cue: 'pressed-state',
    note: 'The chosen grade confirms on the control that caused it; one haptic, no travel.',
    implementedIn: 'app/review/page.tsx (grade buttons, CSS active state)',
  },
  'review.session-complete': {
    purpose: 'reward',
    cue: 'content-in-place',
    note: 'The one celebration: composed once, 1.5s ceiling, never replayed on re-render.',
    implementedIn: 'app/review/page.tsx (ClayPop + .celebrate)',
  },
  'review.panel': {
    purpose: 'guide attention',
    cue: 'content-in-place',
    note: "The review screen's panels settle in once per mode (queue, summary, exam, results), moved off the legacy ClayIn; opacity and a short rise, instant under reduced motion.",
  },
  'review.grades': {
    purpose: 'confirm interaction',
    cue: 'content-in-place',
    note: 'The grade buttons land in sequence each time the answer is revealed, so the choice appears after the answer rather than with it; commit logic is untouched.',
  },
  'chunks.reader': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'The reader lands once as one block (document, progress, parts, plan); typing, marking a part done and moving through parts never replay it.',
  },
  'resurface.queue': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: "The day's queue lands once on open; keeping or discarding an item changes the text in place and never replays the entrance.",
  },
  'studysync.status': {
    purpose: 'confirm interaction',
    cue: 'content-in-place',
    note: 'The saved-or-not line settles in once each time its state changes (saving, saved, offline), so a change from saved to offline is seen, not just read; the live region around it never remounts.',
  },
  'sites.publicSearch': {
    purpose: 'static',
    note: 'A visitor search box and its results. A result list that animates reads as slow.',
  },
  'sites.publicNotFound': {
    purpose: 'static',
    note: 'The site not-found page. It is a dead end, so nothing moves.',
  },
  'sites.nav': {
    purpose: 'static',
    note: 'The menu, redirect and not-found editor. Editing a list should not be animated.',
  },
  'cards.bulk-bar': {
    purpose: 'confirm interaction',
    cue: 'content-in-place',
    note: 'The bar lands when a card is selected, so the selection is visibly answered by the controls it unlocked; it rises 12px on the settle curve and is instant under reduced motion.',
  },
  'cards.note': {
    purpose: 'static',
    note: 'A note is text the learner is writing about a card; moving it would pull the eye off the words, so it does not move.',
  },
  'decks.color': {
    purpose: 'static',
    note: 'A palette row; a mark that animates draws the eye away from the deck names.',
  },
  'selections.saved': {
    purpose: 'static',
    note: 'A list of saved queries beside the builder; it should read as a shelf, not a feed.',
  },
  'cards.versions': {
    purpose: 'static',
    note: 'A record of what the card said. Reading history should not be animated.',
  },
  'decks.export': {
    purpose: 'static',
    note: 'A permission with consequences outside the app; it states itself plainly and does not celebrate.',
  },
  'cards.history': {
    purpose: 'static',
    note: 'The reviews a card has had. A record to read, and animating it would make it look live.',
  },
  'decks.presets': {
    purpose: 'static',
    note: 'Scheduling options and a reset preview must be read before a change is confirmed.',
  },
  'decks.weeklyPattern': {
    purpose: 'static',
    note: 'A week of marks and the two-week preview must be read before a change is saved; motion would rush a schedule decision.',
  },
  'decks.reset': {
    purpose: 'static',
    note: 'A destructive settings change shows the diff and waits for a confirm; motion here would rush a decision that should be read.',
  },
  'decks.notifyRoute': {
    purpose: 'static',
    note: 'A three-way choice for how this deck notifies; the answer is stored on press and nothing should move or reward it.',
  },
  'decks.dailyGoal': {
    purpose: 'static',
    note: 'A number the learner sets and reads back; nothing here should move or reward.',
  },
  'cards.replace': {
    purpose: 'static',
    note: 'A destructive text operation shows a count and waits for a confirm; motion here would rush a decision that should be read.',
  },
  'decks.list': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'Deck cards land once on first paint; re-sorts do not replay it.',
  },
  'notes.reader': {
    purpose: 'static',
    note: 'Long-form reading. No reveals, no stagger, no kinetic type.',
    implementedIn: 'app/notes/page.tsx (static by law)',
  },
  'settings.form': {
    purpose: 'static',
    note: 'A form must not move while it is being filled.',
  },
  'reading.sample': {
    purpose: 'static',
    note: 'The reading-text sample. It is text under the reader\'s own typesetting; any entrance would move the thing the settings are being judged on.',
  },
  'access.header': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'AccessOverviewView.tsx: the page heading and its subtitle rise once on arrival, so the screen reads as opening rather than appearing; the text is in the DOM at its final position from the first frame.',
  },
  'access.overview': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'AccessOverviewView.tsx: the workspace rows land in sequence, once, so the eye takes them in order; each row is complete and in place when it lands, and under off the whole list is simply present.',
  },
  'access.powers': {
    purpose: 'guide attention',
    cue: 'content-in-place',
    note: 'AccessOverviewView.tsx: the two panels below the rows arrive when they are scrolled into view, once, so nothing animates unseen above the fold.',
  },
  'settings.readingSegmentStar': {
    purpose: 'confirm interaction',
    cue: 'pressed-state',
    note: 'toggle-group.tsx (SegmentedPill): one light travels round the chosen segment only, as a masked conic ring so no segment box changes; it holds a fixed angle under reduced motion.',
    implementedIn: 'src/components/ui/toggle-group.tsx',
  },
  'settings.resetMagnet': {
    purpose: 'confirm interaction',
    cue: 'pressed-state',
    note: 'Magnet.tsx: the section Reset button leans a few pixels toward a pointer that comes close and springs back; the wrapper is inline-flex so the header does not reflow, and it does not lean at all under reduced motion.',
    implementedIn: 'src/components/reactbits/Magnet/Magnet.tsx',
  },
  'settings.readingTypography': {
    purpose: 'confirm interaction',
    cue: 'position-change',
    note: 'ReadingTypographyStudio.tsx: the sample card arrives once (Magic UI BlurFade), its heading rises word by word once (React Bits SplitText), the chosen pill morphs between the choices of one control (layoutId, duration.micro), the hint line crossfades under the control under the pointer or focus, and the sample settles once per change rather than on every render. No pointer-following light: the sample is the thing being read.',
    implementedIn: 'src/components/settings/ReadingTypographyStudio.tsx',
  },
  'settings.readingSizeStepper': {
    purpose: 'confirm interaction',
    cue: 'content-in-place',
    note: 'ReadingTypographyStudio.tsx: the text-size percentage rolls from one step to the next (Motion Primitives SlidingNumber, adapted), and the two step buttons take the kit press treatment; under reduced motion the number swaps instantly.',
    implementedIn: 'src/components/motion-primitives/sliding-number.tsx',
  },
  'settings.shortcuts': {
    purpose: 'static',
    note: 'A key table is read row by row; a reveal would move the combo the user is comparing.',
  },
  'settings.device': {
    purpose: 'static',
    note: 'A dense rule table a person reads row by row; motion would only delay the answer.',
  },
  'databases.table': {
    purpose: 'static',
    note: 'Dense data grid. Only a removed row may collapse.',
  },
  'account.principal': {
    purpose: 'static',
    note: 'Two fields on a settings page: no entrance, no motion on a typing check. The availability line swaps text only.',
  },
  'principals.table': {
    purpose: 'static',
    note: 'The members list: rows never animate. A state chip swaps colour in place; the Show removed toggle changes which rows exist, not how they move.',
  },
  'forms.timed-countdown': {
    purpose: 'static',
    note: 'A countdown is read at a glance and must never move: the number updates in place with no pulse, no sweep and no colour until the final minute, when a single static warning appears.',
  },
  'exam.in-progress': {
    purpose: 'static',
    note: 'Assessment in progress: nothing moves while the timer runs.',
  },
  'forms.pre-open': {
    purpose: 'guide attention',
    cue: 'content-in-place',
    note: 'The pre-opening answer (SOP-002) settles once: one title, one moment, nothing to fill in yet.',
  },
  'forms.opening-schedule': {
    purpose: 'static',
    note: 'Owner settings with a live countdown. Dense controls and a ticking number: no entrance, no motion.',
  },
  'platform.intake': {
    purpose: 'static',
    note: 'Intake totals and reason codes are read as a table; rows and counts must not move.',
  },
  'reading.reader': {
    purpose: 'static',
    note: 'Long-form reading: the text, the outline and the marks never move; only a layer toggle swaps.',
  },
  'ink.canvas': {
    purpose: 'confirm interaction',
    cue: 'pressed-state',
    note: 'The drawing page carries press feedback on its controls only; a stroke never moves once drawn.',
  },
  'invite.accept': {
    purpose: 'guide attention',
    cue: 'content-in-place',
    note: 'The invite state card lands once and settles; the single primary action is the focus.',
  },
  'inbox.automation': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'Inbox automation settles once so the three sections read top to bottom; forms stay still.',
  },
  'nav.sidebar': {
    purpose: 'confirm interaction',
    cue: 'pressed-state',
    note: 'The desktop main menu: no entrance, no height animation on expand. Its only motion is the accent reach stroke (stroke-dashoffset) and press feedback on the row.',
  },
  'nav.sheet': {
    purpose: 'confirm interaction',
    cue: 'pressed-state',
    note: 'The phone "All sections" sheet list: rows are already inside a drawer transition, so the list itself stays still and only confirms a tap.',
  },
  'study.timer': {
    purpose: 'static',
    note: 'The study timer counts down while you work: nothing around it moves.',
  },
  'forms.publish-bar': {
    purpose: 'confirm interaction',
    cue: 'pressed-state',
    note: 'Publish, close and reopen: one button per state, no entrance. The confirmation dialog carries the only motion.',
  },
  'practice.session': {
    purpose: 'static',
    note: 'A retrieval attempt in progress: the card must not move, and practice is deliberately not a reward surface.',
  },
  'search.sessionSheet': {
    purpose: 'static',
    note: 'A short sheet of study decisions (mode, size, order); motion here would rush a choice the learner should read.',
  },
  'pages.share-reader': {
    purpose: 'static',
    note: 'A share link opens on a page of text a stranger is reading: nothing enters, moves or reorders. Only the sign-in control confirms a press.',
  },
  'import.rejections': {
    purpose: 'static',
    note: 'A list of refusals to read and act on. Animating it would dress up an error as a reveal.',
  },
  'import.preview': {
    purpose: 'static',
    note: 'The import preview: a step to read before committing, so it appears with the panel and does not perform.',
  },
  'highlight.palette': {
    purpose: 'static',
    note: 'The highlight legend: a thing to read and edit in place, so it appears with the panel and does not perform.',
  },
  'reading.resurface': {
    purpose: 'static',
    note: 'The highlights to revisit today: a card to read and decide on, so it appears without performing.',
  },
  // Practice studios and tool panels: dense, form-heavy surfaces stay still (blueprint §6).
  'studio.adaptive-exam': {
    purpose: 'static',
    note: 'Adaptive Exam: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.analogical-transfer': {
    purpose: 'static',
    note: 'Analogical Transfer: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.anchored-instruction': {
    purpose: 'static',
    note: 'Anchored Instruction: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.argumentation': {
    purpose: 'static',
    note: 'Argumentation: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.audio-commute': {
    purpose: 'static',
    note: 'Audio Commute: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.breathing-coherence': {
    purpose: 'static',
    note: 'Breathing Coherence: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.circadian-alertness': {
    purpose: 'static',
    note: 'Circadian Alertness: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.cognitive-apprenticeship': {
    purpose: 'static',
    note: 'Cognitive Apprenticeship: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.cognitive-flexibility': {
    purpose: 'static',
    note: 'Cognitive Flexibility: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.collaborative-scripts': {
    purpose: 'static',
    note: 'Collaborative Scripts: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.complex-problem-solving': {
    purpose: 'static',
    note: 'Complex Problem Solving: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.constellation': {
    purpose: 'static',
    note: 'Constellation: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.contrasting-cases': {
    purpose: 'static',
    note: 'Contrasting Cases: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.counterfactual': {
    purpose: 'static',
    note: 'Counterfactual: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.deliberate-practice': {
    purpose: 'static',
    note: 'Deliberate Practice: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.desirable-difficulty': {
    purpose: 'static',
    note: 'Desirable Difficulty: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.dual-coding': {
    purpose: 'static',
    note: 'Dual Coding: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.dual-process': {
    purpose: 'static',
    note: 'Dual Process: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.dynamic-assessment': {
    purpose: 'static',
    note: 'Dynamic Assessment: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.element-interactivity': {
    purpose: 'static',
    note: 'Element Interactivity: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.flow-state': {
    purpose: 'static',
    note: 'Flow State: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.generation-practice': {
    purpose: 'static',
    note: 'Generation Practice: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.implementation-intentions': {
    purpose: 'static',
    note: 'Implementation Intentions: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.information-gap': {
    purpose: 'static',
    note: 'Information Gap: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.inquiry': {
    purpose: 'static',
    note: 'Inquiry: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.interactive-mindmap': {
    purpose: 'static',
    note: 'Interactive Mindmap: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.knowledge-space': {
    purpose: 'static',
    note: 'Knowledge Space: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.memory-palace3-d': {
    purpose: 'static',
    note: 'Memory Palace3 D: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.metacognitive-journal': {
    purpose: 'static',
    note: 'Metacognitive Journal: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.model-inquiry': {
    purpose: 'static',
    note: 'Model Inquiry: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.ontological-shift': {
    purpose: 'static',
    note: 'Ontological Shift: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.peer-instruction': {
    purpose: 'static',
    note: 'Peer Instruction: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.private-vault': {
    purpose: 'static',
    note: 'Private Vault: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.productive-failure': {
    purpose: 'static',
    note: 'Productive Failure: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.reciprocal-teaching': {
    purpose: 'static',
    note: 'Reciprocal Teaching: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.reflective-equilibrium': {
    purpose: 'static',
    note: 'Reflective Equilibrium: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.representational-fluency': {
    purpose: 'static',
    note: 'Representational Fluency: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.schema-distillation': {
    purpose: 'static',
    note: 'Schema Distillation: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.self-explanation': {
    purpose: 'static',
    note: 'Self Explanation: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.skills': {
    purpose: 'static',
    note: 'Skills: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.sleep-consolidation': {
    purpose: 'static',
    note: 'Sleep Consolidation: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.socratic-dialectic': {
    purpose: 'static',
    note: 'Socratic Dialectic: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.spatial-cognition': {
    purpose: 'static',
    note: 'Spatial Cognition: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.study-buddies': {
    purpose: 'static',
    note: 'Study Buddies: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.study-planner-matrix': {
    purpose: 'static',
    note: 'Study Planner Matrix: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.successive-relearning': {
    purpose: 'static',
    note: 'Successive Relearning: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.system-dynamics': {
    purpose: 'static',
    note: 'System Dynamics: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.threshold': {
    purpose: 'static',
    note: 'Threshold: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.worked-example': {
    purpose: 'static',
    note: 'Worked Example: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.workload-balancer': {
    purpose: 'static',
    note: 'Workload Balancer: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'studio.workload': {
    purpose: 'static',
    note: 'Workload: a dense interactive tool surface; forms, tables and in-progress practice stay still.',
  },
  'sites.publish-sheet': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'The publish sheet settles once with its sections (pages, databases, embeds, assets) so the owner reads the order.',
  },
  'sites.public-table': {
    purpose: 'static',
    note: 'A public database table is dense data for a reader; it stays still like every table surface.',
  },
  'collab.presence-panel': {
    purpose: 'static',
    note: 'Presence is polled; a panel that twitches on every beat would read as a glitch.',
  },
  'collab.live-switch': {
    purpose: 'static',
    note: 'A settings switch: nothing moves while it is being flipped.',
  },
  'collab.row-cursors': {
    purpose: 'static',
    note: 'Caret marks update as people type; motion would fight the text.',
  },
  'webhooks.inbound-list': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'The inbound endpoint rows land in sequence once, so the failing one at the top is read first.',
  },
  'webhooks.manage-list': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'Subscription cards stagger once on first paint so the failing-first order reads as ranking, not layout noise.',
  },
  'webhooks.delivery-log': {
    purpose: 'static',
    note: 'A dense per-endpoint delivery log: rows, payloads and replay controls stay still like any ops table.',
  },
  'comments.inbox': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'Inbox rows land once on first paint; a re-filter or a new reply does not replay it.',
  },
  'related.panel': {
    purpose: 'guide attention',
    cue: 'content-in-place',
    note: 'The related panel settles in once after the page body, so it never competes with the text being read.',
  },
  'collections.index': {
    purpose: 'guide attention',
    cue: 'content-in-place',
    note: 'The collection list settles in once as a block; rows are draggable, so they never animate individually.',
  },
  'collections.detail': {
    purpose: 'static',
    note: 'An ordered list the user reorders by hand: it stays still so a drop target never moves under the pointer.',
  },
  'workflow.bar': {
    purpose: 'guide attention',
    cue: 'content-in-place',
    note: 'The workflow bar settles in once beside the title, so status and review state read before the body.',
  },

  // Kit surfaces. The kit manages its own choreography through the motion tokens (each
  // entry names the file and the physics); MotionSurface wraps app surfaces, not primitives.
  'kit.tabs': {
    purpose: 'confirm interaction',
    cue: 'position-change',
    note: 'Tabs.tsx: the active pill is one shared-layout element morphing on one axis, duration.micro / ease.move; instant under reduced motion.',
    implementedIn: 'src/ui/Tabs.tsx',
  },
  'kit.sheet': {
    purpose: 'static',
    note: 'The sheet has no motion of its own: it appears and disappears, and the animated overlays are the components/ui/* primitives. Registered static so nobody animates it to match a neighbour.',
    implementedIn: 'src/ui/Sheet.tsx (no motion of its own)',
  },
  'kit.modal': {
    purpose: 'guide attention',
    cue: 'content-in-place',
    note: 'Modal.tsx: centered dialog scales 0.96 to 1 and fades; the exit is faster than the entrance.',
    implementedIn: 'src/ui/Modal.tsx (.animate-scale-in)',
  },
  'kit.dialog': {
    purpose: 'guide attention',
    cue: 'content-in-place',
    note: 'components/ui/dialog.tsx: overlay fades at duration.base / ease.enter, content scales 0.96 to 1 on the settle transition; exits run duration.press / ease.exit.',
    implementedIn: 'src/components/ui/dialog.tsx',
  },
  'kit.alert-dialog': {
    purpose: 'guide attention',
    cue: 'content-in-place',
    note: 'components/ui/alert-dialog.tsx: same Turn as the dialog, one step more urgent; tokens only.',
    implementedIn: 'src/components/ui/alert-dialog.tsx',
  },
  'kit.popover': {
    purpose: 'confirm interaction',
    cue: 'content-in-place',
    note: 'components/ui/popover.tsx: ephemeral panel fades in at duration.press on the settle curve, scale 0.96 to 1.',
    implementedIn: 'src/components/ui/popover.tsx',
  },
  'kit.dropdown-menu': {
    purpose: 'confirm interaction',
    cue: 'content-in-place',
    note: 'components/ui/dropdown-menu.tsx: menu panel fades at duration.press, scale 0.97 to 1; closes without travel.',
    implementedIn: 'src/components/ui/dropdown-menu.tsx',
  },
  'kit.tooltip': {
    purpose: 'confirm interaction',
    cue: 'content-in-place',
    note: 'components/ui/tooltip.tsx: a 4px rise plus fade at duration.press; instant under reduced motion.',
    implementedIn: 'src/components/ui/tooltip.tsx',
  },
  'kit.accordion': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'components/ui/accordion.tsx: an opened item fades and settles its content at duration.base; closed items unmount.',
    implementedIn: 'src/components/ui/accordion.tsx',
  },
  'kit.chip-picker': {
    purpose: 'confirm interaction',
    cue: 'pressed-state',
    note: 'components/ui/chip-picker.tsx: no entrance and no choreography; a 0.97 press scale on tap (motion.button whileTap, gated by motionAllowed) and a colour change on selection.',
    implementedIn: 'src/components/ui/chip-picker.tsx',
  },
  'kit.toast': {
    purpose: 'confirm interaction',
    cue: 'content-in-place',
    note: 'Toast.tsx: fade plus 12px rise on entry, a faster collapse on exit (duration.fast / ease.exit).',
    implementedIn: 'src/ui/Feedback.tsx (.animate-*)',
  },
  'kit.button': {
    purpose: 'confirm interaction',
    cue: 'pressed-state',
    note: 'Button.tsx: colour and press feedback only; no entrance motion.',
    implementedIn: 'src/ui/Button.tsx (CSS transitions)',
  },
  'kit.stat-card': {
    purpose: 'static',
    note: 'StatCard.tsx: the card itself stays still; only the progress fill transitions its width.',
    implementedIn: 'src/ui/StatCard.tsx (CSS transitions)',
  },
  'copy.bar': {
    purpose: 'guide attention',
    cue: 'content-in-place',
    note: 'The copy bar settles in once beside the title; the duplicate panel opens in place with no extra motion.',
  },
  'insights.panel': {
    purpose: 'guide attention',
    cue: 'content-in-place',
    note: 'The counts panel settles in once beside the title; counts change in place with no animation.',
  },

  // Telemetry HUDs and readout panels: dense data surfaces stay still (blueprint §6).
  'hud.adaptive-exam': {
    purpose: 'static',
    note: 'Adaptive Exam: a dense telemetry/readout panel; stays still (blueprint section 6).',
  },
  'hud.analogical-transfer': {
    purpose: 'static',
    note: 'Analogical Transfer: a dense telemetry/readout panel; stays still (blueprint section 6).',
  },
  'hud.argumentation': {
    purpose: 'static',
    note: 'Argumentation: a dense telemetry/readout panel; stays still (blueprint section 6).',
  },
  'hud.cardiac-coherence': {
    purpose: 'static',
    note: 'Cardiac Coherence: a dense telemetry/readout panel; stays still (blueprint section 6).',
  },
  'hud.cognitive-flexibility': {
    purpose: 'static',
    note: 'Cognitive Flexibility: a dense telemetry/readout panel; stays still (blueprint section 6).',
  },
  'hud.cognitive-load': {
    purpose: 'static',
    note: 'Cognitive Load: a dense telemetry/readout panel; stays still (blueprint section 6).',
  },
  'hud.concept-inspector': {
    purpose: 'static',
    note: 'Concept Inspector: a dense telemetry/readout panel; stays still (blueprint section 6).',
  },
  'hud.concept-schema': {
    purpose: 'static',
    note: 'Concept Schema: a dense telemetry/readout panel; stays still (blueprint section 6).',
  },
  'hud.counterfactual': {
    purpose: 'static',
    note: 'Counterfactual: a dense telemetry/readout panel; stays still (blueprint section 6).',
  },
  'hud.deliberate-practice': {
    purpose: 'static',
    note: 'Deliberate Practice: a dense telemetry/readout panel; stays still (blueprint section 6).',
  },
  'hud.desirable-difficulty': {
    purpose: 'static',
    note: 'Desirable Difficulty: a dense telemetry/readout panel; stays still (blueprint section 6).',
  },
  'hud.dual-coding': {
    purpose: 'static',
    note: 'Dual Coding: a dense telemetry/readout panel; stays still (blueprint section 6).',
  },
  'hud.dual-process': {
    purpose: 'static',
    note: 'Dual Process: a dense telemetry/readout panel; stays still (blueprint section 6).',
  },
  'hud.element-interactivity': {
    purpose: 'static',
    note: 'Element Interactivity: a dense telemetry/readout panel; stays still (blueprint section 6).',
  },
  'hud.epistemic-network': {
    purpose: 'static',
    note: 'Epistemic Network: a dense telemetry/readout panel; stays still (blueprint section 6).',
  },
  'hud.faded-scaffolding': {
    purpose: 'static',
    note: 'Faded Scaffolding: a dense telemetry/readout panel; stays still (blueprint section 6).',
  },
  'hud.feedback-studio': {
    purpose: 'static',
    note: 'Feedback Studio: a dense telemetry/readout panel; stays still (blueprint section 6).',
  },
  'hud.feynman-explanation': {
    purpose: 'static',
    note: 'Feynman Explanation: a dense telemetry/readout panel; stays still (blueprint section 6).',
  },
  'hud.generation-matrix': {
    purpose: 'static',
    note: 'Generation Matrix: a dense telemetry/readout panel; stays still (blueprint section 6).',
  },
  'hud.leitner': {
    purpose: 'static',
    note: 'Leitner: a dense telemetry/readout panel; stays still (blueprint section 6).',
  },
  'hud.reflective-equilibrium': {
    purpose: 'static',
    note: 'Reflective Equilibrium: a dense telemetry/readout panel; stays still (blueprint section 6).',
  },
  'hud.representational-fluency': {
    purpose: 'static',
    note: 'Representational Fluency: a dense telemetry/readout panel; stays still (blueprint section 6).',
  },
  'hud.self-regulated-learning': {
    purpose: 'static',
    note: 'Self Regulated Learning: a dense telemetry/readout panel; stays still (blueprint section 6).',
  },
  'hud.spatial-locus': {
    purpose: 'static',
    note: 'Spatial Locus: a dense telemetry/readout panel; stays still (blueprint section 6).',
  },
  'hud.technique-audit': {
    purpose: 'static',
    note: 'Technique Audit: a dense telemetry/readout panel; stays still (blueprint section 6).',
  },
  'hud.threshold-liminal': {
    purpose: 'static',
    note: 'Threshold Liminal: a dense telemetry/readout panel; stays still (blueprint section 6).',
  },
  'hud.toulmin-argument': {
    purpose: 'static',
    note: 'Toulmin Argument: a dense telemetry/readout panel; stays still (blueprint section 6).',
  },

  // Route-level and marketplace surfaces registered during the adoption sweep.
  'curriculum.overview': {
    purpose: 'static',
    note: 'Course overview: its ClayIn entrance choreography is hand-rolled until batch 2 replaces the call sites; the root registers as still.',
  },
  'exam.sim': {
    purpose: 'static',
    note: 'Exam simulator: a multi-view assessment surface; nothing moves while a timer can run. Wraps when the view roots are rebuilt in batch 3.',
  },
  'marketplace.card': {
    purpose: 'static',
    note: 'Listing card: the hover lift is tactile press feedback on the control itself; no entrance motion.',
  },
  'approvals.bar': {
    purpose: 'static',
    note: 'The review bar on a page: approve, reject and the comment box. A decision control, so nothing moves.',
  },
  'analytics.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'The page body settles in once on arrival, with staggered children where the page has a list. Still runs on the legacy foundation: it uses a per-block delay the registry component does not offer yet.',
  },
  'arena-3d.page': {
    purpose: 'static',
    note: 'This page file carries no entrance of its own. The audit matched it only through shared kit imports (chip-picker, alert-dialog), which register separately. Dense working surface, so it stays still by decision.',
    implementedIn: 'app/arena-3d/page.tsx (no entrance)',
  },
  'automations.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'The page body settles in once on arrival so the header and first block read in order; opacity and a short rise only, instant under reduced motion.',
  },
  'backup.legacy-scan.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'The page body settles in once on arrival so the header and first block read in order; opacity and a short rise only, instant under reduced motion.',
  },
  'backup.safety.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'The page body settles in once on arrival so the header and first block read in order; opacity and a short rise only, instant under reduced motion.',
  },
  'boards.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'The page body settles in once on arrival so the header and first block read in order; opacity and a short rise only, instant under reduced motion.',
  },
  'categorization.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'The page body settles in once on arrival so the header and first block read in order; opacity and a short rise only, instant under reduced motion.',
  },
  'cognitive-load.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'The page body settles in once on arrival so the header and first block read in order; opacity and a short rise only, instant under reduced motion.',
  },
  'consistency.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'The page body settles in once on arrival so the header and first block read in order; opacity and a short rise only, instant under reduced motion.',
  },
  'courses.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'The page body settles in once on arrival, with staggered children where the page has a list. Still runs on the legacy foundation: it uses a per-block delay the registry component does not offer yet.',
  },
  'courses.certificate.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'The page body settles in once on arrival, with staggered children where the page has a list. Still runs on the legacy foundation: it uses a per-block delay the registry component does not offer yet.',
  },
  'courses.course.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'The page body settles in once on arrival, with staggered children where the page has a list. Still runs on the legacy foundation: it uses a per-block delay the registry component does not offer yet.',
  },
  'courses.exam.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'The page body settles in once on arrival, with staggered children where the page has a list. Still runs on the legacy foundation: it uses a per-block delay the registry component does not offer yet.',
  },
  'courses.lesson.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'The page body settles in once on arrival, with staggered children where the page has a list. Still runs on the legacy foundation: it uses a per-block delay the registry component does not offer yet.',
  },
  'courses.new.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'The page body settles in once on arrival, with staggered children where the page has a list. Still runs on the legacy foundation: it uses a per-block delay the registry component does not offer yet.',
  },
  'epistemic.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'The page body settles in once on arrival so the header and first block read in order; opacity and a short rise only, instant under reduced motion.',
  },
  'exports.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'The page body settles in once on arrival so the header and first block read in order; opacity and a short rise only, instant under reduced motion.',
  },
  'feedback-studio.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'The page body settles in once on arrival so the header and first block read in order; opacity and a short rise only, instant under reduced motion.',
  },
  'feynman.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'The page body settles in once on arrival, with staggered children where the page has a list. Still runs on the legacy foundation: it uses a per-block delay the registry component does not offer yet.',
  },
  'gsap.reveal': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'Shared by /canvas, /games and /palace: their pages reveal through the GSAP hook (useGsapReveal), not the framer foundation, and clean up with gsap.context().revert(). Opacity and transform only; the stagger is capped at min(index*0.04,0.26) seconds and every run is gated by motionOK(), so reduced motion and e-ink keep the static layout (instant).',
    implementedIn: 'src/lib/useGsapReveal.ts (useGsapReveal)',
  },
  'habits.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'The page body settles in once on arrival so the header and first block read in order; opacity and a short rise only, instant under reduced motion.',
  },
  'ideas.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'The page body settles in once on arrival so the header and first block read in order; opacity and a short rise only, instant under reduced motion.',
  },
  'ingest.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'The page body settles in once on arrival so the header and first block read in order; opacity and a short rise only, instant under reduced motion.',
  },
  'interleaving.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'The page body settles in once on arrival so the header and first block read in order; opacity and a short rise only, instant under reduced motion.',
  },
  'metacognition.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'The page body settles in once on arrival so the header and first block read in order; opacity and a short rise only, instant under reduced motion.',
  },
  'metrics.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'The page body settles in once on arrival so the header and first block read in order; opacity and a short rise only, instant under reduced motion.',
  },
  'motivation.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'The page body settles in once on arrival so the header and first block read in order; opacity and a short rise only, instant under reduced motion.',
  },
  'notes.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'The page body settles in once on arrival, with staggered children where the page has a list. Still runs on the legacy foundation: it uses a per-block delay the registry component does not offer yet.',
  },
  'notes.transfer.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'The page body settles in once on arrival so the header and first block read in order; opacity and a short rise only, instant under reduced motion.',
  },
  'notifications.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'The page body settles in once on arrival so the header and first block read in order; opacity and a short rise only, instant under reduced motion.',
  },
  'palace-3d.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'The page settles in once on arrival, moved off the GSAP reveal hook; opacity and a short rise, instant under reduced motion. The 3D scene inside is loaded on demand and moves only as the person walks it.',
  },
  'permissions.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'The page body settles in once on arrival so the header and first block read in order; opacity and a short rise only, instant under reduced motion.',
  },
  'pretest.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'The page body settles in once on arrival so the header and first block read in order; opacity and a short rise only, instant under reduced motion.',
  },
  'prototype-exemplar.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'The page body settles in once on arrival so the header and first block read in order; opacity and a short rise only, instant under reduced motion.',
  },
  'quotes.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'The page body settles in once on arrival, with staggered children where the page has a list. Still runs on the legacy foundation: it uses a per-block delay the registry component does not offer yet.',
  },
  'search.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'The page body settles in once on arrival, with staggered children where the page has a list. Still runs on the legacy foundation: it uses a per-block delay the registry component does not offer yet.',
  },
  'srl.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'The page body settles in once on arrival so the header and first block read in order; opacity and a short rise only, instant under reduced motion.',
  },
  'tasks.page': {
    purpose: 'static',
    note: 'This page file carries no entrance of its own. The audit matched it only through shared kit imports (chip-picker, alert-dialog), which register separately. Dense working surface, so it stays still by decision.',
    implementedIn: 'app/tasks/page.tsx (no entrance)',
  },
  'tasks.tags.page': {
    purpose: 'static',
    note: 'This page file carries no entrance of its own. The audit matched it only through shared kit imports (chip-picker, alert-dialog), which register separately. Dense working surface, so it stays still by decision.',
    implementedIn: 'app/tasks/tags/page.tsx (no entrance)',
  },
  'templates.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'Entrance for app/templates/page.tsx: the studio settles in once on arrival, the same shape the other studio routes use. Opacity and a short rise only, instant under reduced motion.',
    implementedIn: 'app/templates/page.tsx',
  },
  'tutor.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'The page body settles in once on arrival, with staggered children where the page has a list. Still runs on the legacy foundation: it uses a per-block delay the registry component does not offer yet.',
  },
  'voice-tutor.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'The page body settles in once on arrival, with staggered children where the page has a list. Still runs on the legacy foundation: it uses a per-block delay the registry component does not offer yet.',
  },
  'weekly.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'The page body settles in once on arrival so the header and first block read in order; opacity and a short rise only, instant under reduced motion.',
  },
  'worklog.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'The page body settles in once on arrival so the header and first block read in order; opacity and a short rise only, instant under reduced motion.',
  },
  'workspace-admin.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'The page body settles in once on arrival so the header and first block read in order; opacity and a short rise only, instant under reduced motion.',
  },
  'world.page': {
    purpose: 'static',
    note: 'This page file carries no entrance of its own. The audit matched it only through shared kit imports (chip-picker, alert-dialog), which register separately. Dense working surface, so it stays still by decision.',
    implementedIn: 'app/world/page.tsx (no entrance)',
  },
  'analogy.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'Entrance for app/analogy/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'anchored.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'Entrance for app/anchored/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'apprenticeship.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'Entrance for app/apprenticeship/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'argumentation.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'Entrance for app/argumentation/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'audio-commute.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'Entrance for app/audio-commute/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'backup.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'Entrance for app/backup/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'causal.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'Entrance for app/causal/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'collaborative.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'Entrance for app/collaborative/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'complex-problem-solving.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'Entrance for app/complex-problem-solving/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'conceptual-change.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'Entrance for app/conceptual-change/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'contrasting.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'Entrance for app/contrasting/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'courses.page.list': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'List in app/courses/page.tsx, moved off the legacy Stagger: children land in sequence once, capped at the stagger ceiling; the container itself stays still.',
  },
  'curiosity.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'Entrance for app/curiosity/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'curriculum.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'Entrance for app/curriculum/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'decks.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'Entrance for app/decks/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'decks.page.list': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'List in app/decks/page.tsx, moved off the legacy Stagger: children land in sequence once, capped at the stagger ceiling; the container itself stays still.',
  },
  'deliberate.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'Entrance for app/deliberate/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'difficulty.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'Entrance for app/difficulty/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'dual-coding.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'Entrance for app/dual-coding/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'dual-process.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'Entrance for app/dual-process/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'equilibrium.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'Entrance for app/equilibrium/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'app.error': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'Entrance for app/error.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'exam-sim.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'Entrance for app/exam-sim/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'exam-sim.page.list': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'List in app/exam-sim/page.tsx, moved off the legacy Stagger: children land in sequence once, capped at the stagger ceiling; the container itself stays still.',
  },
  'flexibility.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'Entrance for app/flexibility/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'focus.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'Entrance for app/focus/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'generation.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'Entrance for app/generation/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'implementation-intentions.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'Entrance for app/implementation-intentions/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'inbox.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'Entrance for app/inbox/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'inquiry.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'Entrance for app/inquiry/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'interactivity.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'Entrance for app/interactivity/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'knowledge-space.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'Entrance for app/knowledge-space/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'mindmap.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'Entrance for app/mindmap/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'model-inquiry.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'Entrance for app/model-inquiry/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'app.not-found': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'Entrance for app/not-found.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'notes.page.list': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'List in app/notes/page.tsx, moved off the legacy Stagger: children land in sequence once, capped at the stagger ceiling; the container itself stays still.',
  },
  'peer-instruction.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'Entrance for app/peer-instruction/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'physiology.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'Entrance for app/physiology/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'planner.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'Entrance for app/planner/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'productive-failure.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'Entrance for app/productive-failure/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'quotes.page.list': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'List in app/quotes/page.tsx, moved off the legacy Stagger: children land in sequence once, capped at the stagger ceiling; the container itself stays still.',
  },
  'reading.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'Entrance for app/reading/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'reciprocal-teaching.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'Entrance for app/reciprocal-teaching/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'representations.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'Entrance for app/representations/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'scaffolding.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'Entrance for app/scaffolding/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'search.page.list': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'List in app/search/page.tsx, moved off the legacy Stagger: children land in sequence once, capped at the stagger ceiling; the container itself stays still.',
  },
  'self-explanation.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'Entrance for app/self-explanation/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'settings.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'Entrance for app/settings/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'sites.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'Entrance for app/sites/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'skills.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'Entrance for app/skills/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'sleep-tmr.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'Entrance for app/sleep-tmr/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'spatial.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'Entrance for app/spatial/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'successive-relearning.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'Entrance for app/successive-relearning/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'system-dynamics.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'Entrance for app/system-dynamics/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'threshold.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'Entrance for app/threshold/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'weakness.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'Entrance for app/weakness/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'weakness.page.list': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'List in app/weakness/page.tsx, moved off the legacy Stagger: children land in sequence once, capped at the stagger ceiling; the container itself stays still.',
  },
  'workload.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'Entrance for app/workload/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'workload.page.foundations': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'Foundations panel in app/workload/page.tsx: settles in once on arrival, after the studio; opacity and a short rise only, instant under reduced motion.',
  },
  'workload.page.header': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'Page header in app/workload/page.tsx: settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'zpd.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'Entrance for app/zpd/page.tsx, moved off the legacy ClayIn: the block settles in once on arrival; opacity and a short rise only, instant under reduced motion.',
  },
  'dashboard.analytics-glimpse-widget.list': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'List in src/components/dashboard/AnalyticsGlimpseWidget.tsx, moved off the legacy Stagger: children land in sequence once, capped at the stagger ceiling; the container itself stays still.',
  },
  'dashboard.daily-loop-widget.list': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'List in src/components/dashboard/DailyLoopWidget.tsx, moved off the legacy Stagger: children land in sequence once, capped at the stagger ceiling; the container itself stays still.',
  },
  'dashboard.timer-widget.list': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'List in src/components/dashboard/TimerWidget.tsx, moved off the legacy Stagger: children land in sequence once, capped at the stagger ceiling; the container itself stays still.',
  },
  'exam-sim.score-banner': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'The graded report appears after the person submits; it settles in once (opacity and a short rise), instant under reduced motion. Moved off the local ClayPop scale pop.',
  },
  'curriculum.client-state': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'Content that appears from a client action settles in once (opacity and a short rise), instant under reduced motion. Moved off the local ClayPop scale pop.',
  },
  'bookmarks.page': {
    purpose: 'guide attention',
    cue: 'content-in-place',
    note: 'Bookmarks and the resume panel settle in once on arrival, the first thing a reader sees on this route.',
  },
  'exam-sim.packs': {
    purpose: 'guide attention',
    cue: 'content-in-place',
    note: 'The offline exam packs list settles in once on arrival.',
  },
  'notes.paths': {
    purpose: 'guide attention',
    cue: 'content-in-place',
    note: 'The note paths studio settles in once on arrival.',
  },
  'reading.book': {
    purpose: 'guide attention',
    cue: 'content-in-place',
    note: 'An opened book settles in once, so the first page does not pop in. Opacity and a short rise; instant under reduced motion.',
  },
  'search.result': {
    purpose: 'guide attention',
    cue: 'content-in-place',
    note: 'The result-link notice settles in once after the lookup answers. Redirect answers render nothing, so only a message ever animates.',
  },
  'courses.catalogue': {
    purpose: 'guide attention',
    cue: 'content-in-place',
    note: 'The catalogue settles in once on arrival, after the Suspense boundary resolves.',
  },
  'journal.page': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'The journal page settles in once on arrival, moved off the legacy ClayIn; opacity and a short rise, instant under reduced motion.',
  },
  'ui.reveal.section': {
    purpose: 'explain hierarchy',
    cue: 'content-in-place',
    note: 'The one entrance: Magic UI BlurFade (unmodified) behind a thin Reveal that renders plain children under stillness. Used on the access overview cards, staggered 70ms, never on body copy.',
    implementedIn: 'src/components/ui/reveal.tsx',
  },
  'settings.unsaved-mark': {
    purpose: 'static',
    note: 'React Bits Status Mark beside the unsaved-changes sentence: the ring carries saved/pending state so the sentence is not the only signal. Static surface; the glyph morphs in place and rests on its final frame under reduced motion.',
    implementedIn: 'src/components/settings/UnsavedChanges.tsx',
  },
  'notifications.arriving-row': {
    purpose: 'confirm interaction',
    cue: 'content-in-place',
    note: 'A row in the notification history that arrived while the panel was open: Magic UI BlurFade through Reveal, once, on that row only. Rows already on screen when the panel first painted render plain (useArrivals), so a refetch never re-animates the list; instant under reduced motion.',
    implementedIn: 'src/components/NotificationCenter.tsx',
  },
} as const satisfies Record<MotionSurfaceId, MotionSurfaceNote>
