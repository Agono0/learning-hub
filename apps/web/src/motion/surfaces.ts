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
  'story.hero': {
    archetype: 'scrub-story',
    purpose: 'explain hierarchy',
    note: 'Hero storytelling: scroll-scrubbed, GPU-only, off under reduced motion and below the high tier.',
    tier: 'high-only',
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
} as const satisfies Record<string, MotionSurfaceSpec>

/** Every registered surface id. Using an unregistered id is a type error. */
export type MotionSurfaceId = keyof typeof MOTION_SURFACES

/** The spec for one surface. */
export function motionSurfaceSpec(id: MotionSurfaceId): MotionSurfaceSpec {
  return MOTION_SURFACES[id]
}
