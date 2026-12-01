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
} as const satisfies Record<string, MotionSurfaceSpec>

/** Every registered surface id. Using an unregistered id is a type error. */
export type MotionSurfaceId = keyof typeof MOTION_SURFACES

/** The spec for one surface. */
export function motionSurfaceSpec(id: MotionSurfaceId): MotionSurfaceSpec {
  return MOTION_SURFACES[id]
}
