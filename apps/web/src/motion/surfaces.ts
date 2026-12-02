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
}

export const MOTION_SURFACES = {
  'shell.route': {
    archetype: 'entrance',
    purpose: 'guide attention',
    note: 'The route transition: one short settle per navigation, opacity + 8px, never a slide.',
    reduced: 'fade',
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
    note: 'The signature Turn: the answer is uncovered along one axis in 200ms.',
  },
  'review.grade-commit': {
    archetype: 'press',
    purpose: 'confirm interaction',
    note: 'The chosen grade confirms on the control that caused it; one haptic, no travel.',
  },
  'review.session-complete': {
    archetype: 'entrance',
    purpose: 'reward',
    note: 'The one celebration: composed once, 1.5s ceiling, never replayed on re-render.',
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
  'cards.history': {
    archetype: 'static',
    purpose: 'static',
    note: 'The reviews a card has had. A record to read, and animating it would make it look live.',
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
  },
  'settings.form': {
    archetype: 'static',
    purpose: 'static',
    note: 'A form must not move while it is being filled.',
  },
  'databases.table': {
    archetype: 'static',
    purpose: 'static',
    note: 'Dense data grid. Only a removed row may collapse.',
  },
  'exam.in-progress': {
    archetype: 'static',
    purpose: 'static',
    note: 'Assessment in progress: nothing moves while the timer runs.',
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
  'story.hero': {
    archetype: 'scrub-story',
    purpose: 'explain hierarchy',
    note: 'Hero storytelling: scroll-scrubbed, GPU-only, off under reduced motion and below the high tier.',
    tier: 'high-only',
  },
} as const satisfies Record<string, MotionSurfaceSpec>

/** Every registered surface id. Using an unregistered id is a type error. */
export type MotionSurfaceId = keyof typeof MOTION_SURFACES

/** The spec for one surface. */
export function motionSurfaceSpec(id: MotionSurfaceId): MotionSurfaceSpec {
  return MOTION_SURFACES[id]
}
