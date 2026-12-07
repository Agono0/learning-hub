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
 *
 * THIS FILE SHIPS TO THE BROWSER (MotionSurface imports it), so it holds only what runtime
 * reads: `archetype`, `tier`, `reduced`. The reviewer-facing half of an entry (`purpose`,
 * `note`, `implementedIn`) lives in `./surface-notes.ts`, which only tests and scripts import.
 * Never import `surface-notes` from app code: every byte in it would ship on every surface page.
 * Authoring rules: `docs/motion-summary.md` ("Adding a surface").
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

export interface MotionSurfaceSpec {
  archetype: MotionArchetype
  /**
   * What `off` means for this surface: an instant swap (`instant`, the default) or a short
   * opacity-only fade (`fade`) where an instant swap would read as a glitch.
   */
  reduced?: 'instant' | 'fade'
  /** `high-only` surfaces are dropped on `std`/`low`/`off` as well. */
  tier?: 'all' | 'high-only'
}

export const MOTION_SURFACES = {
  'pages.canvas': {
    archetype: 'static',
  },
  'pages.designer': {
    archetype: 'static',
  },
  'public.guest-banner': {
    archetype: 'entrance',
    reduced: 'fade',
  },
  'shell.route': {
    archetype: 'entrance',
    reduced: 'fade',
  },
  'dashboard.today': {
    archetype: 'entrance',
  },
  'dashboard.widget-row': {
    archetype: 'list-stagger',
  },
  // A money table: dense records read across rows, so it stays still (§6).
  'billing.invoices': {
    archetype: 'static',
  },
  'review.card-reveal': {
    archetype: 'masked-reveal',
  },
  'review.grade-commit': {
    archetype: 'press',
  },
  'review.session-complete': {
    archetype: 'entrance',
  },
  'review.panel': {
    archetype: 'entrance',
  },
  'review.grades': {
    archetype: 'list-stagger',
  },
  'chunks.reader': {
    archetype: 'entrance',
  },
  'resurface.queue': {
    archetype: 'entrance',
  },
  'studysync.status': {
    archetype: 'entrance',
    reduced: 'fade',
  },
  'sites.publicSearch': {
    archetype: 'static',
  },
  'sites.publicNotFound': {
    archetype: 'static',
  },
  'sites.nav': {
    archetype: 'static',
  },
  'cards.bulk-bar': {
    archetype: 'entrance',
    reduced: 'fade',
  },
  'cards.note': {
    archetype: 'static',
  },
  'decks.color': {
    archetype: 'static',
  },
  'selections.saved': {
    archetype: 'static',
  },
  'cards.versions': {
    archetype: 'static',
  },
  'decks.export': {
    archetype: 'static',
  },
  'cards.history': {
    archetype: 'static',
  },
  'decks.presets': {
    archetype: 'static',
  },
  'decks.weeklyPattern': {
    archetype: 'static',
  },
  'decks.reset': {
    archetype: 'static',
  },
  'decks.notifyRoute': {
    archetype: 'static',
  },
  'decks.dailyGoal': {
    archetype: 'static',
  },
  'cards.replace': {
    archetype: 'static',
  },
  'decks.list': {
    archetype: 'list-stagger',
  },
  'notes.reader': {
    archetype: 'static',
  },
  'settings.form': {
    archetype: 'static',
  },
  'settings.readingTypography': {
    archetype: 'shared-layout',
  },
  'reading.sample': {
    archetype: 'static',
  },
  'access.header': {
    archetype: 'entrance',
    reduced: 'fade',
  },
  'access.overview': {
    archetype: 'list-stagger',
  },
  'access.powers': {
    archetype: 'entrance',
    reduced: 'fade',
  },
  'settings.readingSegmentStar': {
    archetype: 'press',
  },
  'settings.readingSizeStepper': {
    archetype: 'press',
  },
  'settings.resetMagnet': {
    archetype: 'press',
  },
  'settings.shortcuts': {
    archetype: 'static',
  },
  'settings.device': {
    archetype: 'static',
    reduced: 'instant',
  },
  'databases.table': {
    archetype: 'static',
  },
  'account.principal': {
    archetype: 'static',
  },
  'principals.table': {
    archetype: 'static',
  },
  'forms.timed-countdown': {
    archetype: 'static',
  },
  'exam.in-progress': {
    archetype: 'static',
  },
  'forms.pre-open': {
    archetype: 'entrance',
    reduced: 'fade',
  },
  'forms.opening-schedule': {
    archetype: 'static',
  },
  'platform.intake': {
    archetype: 'static',
  },
  'reading.reader': {
    archetype: 'static',
  },
  'ink.canvas': {
    archetype: 'press',
  },
  'invite.accept': {
    archetype: 'entrance',
    reduced: 'fade',
  },
  'inbox.automation': {
    archetype: 'entrance',
  },
  'nav.sidebar': {
    archetype: 'press',
  },
  'nav.sheet': {
    archetype: 'press',
  },
  'study.timer': {
    archetype: 'static',
  },
  'forms.publish-bar': {
    archetype: 'press',
  },
  'practice.session': {
    archetype: 'static',
  },
  'search.sessionSheet': {
    archetype: 'static',
  },
  'pages.share-reader': {
    archetype: 'static',
  },
  'import.rejections': {
    archetype: 'static',
  },
  'import.preview': {
    archetype: 'static',
  },
  'highlight.palette': {
    archetype: 'static',
  },
  'reading.resurface': {
    archetype: 'static',
  },
  // Practice studios and tool panels: dense, form-heavy surfaces stay still (blueprint §6).
  'studio.adaptive-exam': {
    archetype: 'static',
  },
  'studio.analogical-transfer': {
    archetype: 'static',
  },
  'studio.anchored-instruction': {
    archetype: 'static',
  },
  'studio.argumentation': {
    archetype: 'static',
  },
  'studio.audio-commute': {
    archetype: 'static',
  },
  'studio.breathing-coherence': {
    archetype: 'static',
  },
  'studio.circadian-alertness': {
    archetype: 'static',
  },
  'studio.cognitive-apprenticeship': {
    archetype: 'static',
  },
  'studio.cognitive-flexibility': {
    archetype: 'static',
  },
  'studio.collaborative-scripts': {
    archetype: 'static',
  },
  'studio.complex-problem-solving': {
    archetype: 'static',
  },
  'studio.constellation': {
    archetype: 'static',
  },
  'studio.contrasting-cases': {
    archetype: 'static',
  },
  'studio.counterfactual': {
    archetype: 'static',
  },
  'studio.deliberate-practice': {
    archetype: 'static',
  },
  'studio.desirable-difficulty': {
    archetype: 'static',
  },
  'studio.dual-coding': {
    archetype: 'static',
  },
  'studio.dual-process': {
    archetype: 'static',
  },
  'studio.dynamic-assessment': {
    archetype: 'static',
  },
  'studio.element-interactivity': {
    archetype: 'static',
  },
  'studio.flow-state': {
    archetype: 'static',
  },
  'studio.generation-practice': {
    archetype: 'static',
  },
  'studio.implementation-intentions': {
    archetype: 'static',
  },
  'studio.information-gap': {
    archetype: 'static',
  },
  'studio.inquiry': {
    archetype: 'static',
  },
  'studio.interactive-mindmap': {
    archetype: 'static',
  },
  'studio.knowledge-space': {
    archetype: 'static',
  },
  'studio.memory-palace3-d': {
    archetype: 'static',
  },
  'studio.metacognitive-journal': {
    archetype: 'static',
  },
  'studio.model-inquiry': {
    archetype: 'static',
  },
  'studio.ontological-shift': {
    archetype: 'static',
  },
  'studio.peer-instruction': {
    archetype: 'static',
  },
  'studio.private-vault': {
    archetype: 'static',
  },
  'studio.productive-failure': {
    archetype: 'static',
  },
  'studio.reciprocal-teaching': {
    archetype: 'static',
  },
  'studio.reflective-equilibrium': {
    archetype: 'static',
  },
  'studio.representational-fluency': {
    archetype: 'static',
  },
  'studio.schema-distillation': {
    archetype: 'static',
  },
  'studio.self-explanation': {
    archetype: 'static',
  },
  'studio.skills': {
    archetype: 'static',
  },
  'studio.sleep-consolidation': {
    archetype: 'static',
  },
  'studio.socratic-dialectic': {
    archetype: 'static',
  },
  'studio.spatial-cognition': {
    archetype: 'static',
  },
  'studio.study-buddies': {
    archetype: 'static',
  },
  'studio.study-planner-matrix': {
    archetype: 'static',
  },
  'studio.successive-relearning': {
    archetype: 'static',
  },
  'studio.system-dynamics': {
    archetype: 'static',
  },
  'studio.threshold': {
    archetype: 'static',
  },
  'studio.worked-example': {
    archetype: 'static',
  },
  'studio.workload-balancer': {
    archetype: 'static',
  },
  'studio.workload': {
    archetype: 'static',
  },
  'sites.publish-sheet': {
    archetype: 'entrance',
  },
  'sites.public-table': {
    archetype: 'static',
  },
  'collab.presence-panel': {
    archetype: 'static',
  },
  'collab.live-switch': {
    archetype: 'static',
  },
  'collab.row-cursors': {
    archetype: 'static',
  },
  'webhooks.inbound-list': {
    archetype: 'list-stagger',
  },
  'webhooks.manage-list': {
    archetype: 'list-stagger',
  },
  'webhooks.delivery-log': {
    archetype: 'static',
  },
  'comments.inbox': {
    archetype: 'list-stagger',
  },
  'related.panel': {
    archetype: 'entrance',
    reduced: 'fade',
  },
  'collections.index': {
    archetype: 'entrance',
  },
  'collections.detail': {
    archetype: 'static',
  },
  'workflow.bar': {
    archetype: 'entrance',
    reduced: 'fade',
  },

  // Kit surfaces. The kit manages its own choreography through the motion tokens (each
  // entry names the file and the physics); MotionSurface wraps app surfaces, not primitives.
  'kit.tabs': {
    archetype: 'shared-layout',
  },
  'kit.sheet': {
    archetype: 'static',
  },
  'kit.modal': {
    archetype: 'entrance',
  },
  'kit.dialog': {
    archetype: 'entrance',
  },
  'kit.alert-dialog': {
    archetype: 'entrance',
  },
  'kit.popover': {
    archetype: 'entrance',
  },
  'kit.dropdown-menu': {
    archetype: 'entrance',
  },
  'kit.tooltip': {
    archetype: 'entrance',
  },
  'kit.accordion': {
    archetype: 'masked-reveal',
  },
  'kit.chip-picker': {
    archetype: 'press',
  },
  'kit.toast': {
    archetype: 'entrance',
  },
  'kit.button': {
    archetype: 'press',
  },
  'kit.stat-card': {
    archetype: 'static',
  },
  'copy.bar': {
    archetype: 'entrance',
    reduced: 'fade',
  },
  'insights.panel': {
    archetype: 'entrance',
    reduced: 'fade',
  },

  // Telemetry HUDs and readout panels: dense data surfaces stay still (blueprint §6).
  'hud.adaptive-exam': {
    archetype: 'static',
  },
  'hud.analogical-transfer': {
    archetype: 'static',
  },
  'hud.argumentation': {
    archetype: 'static',
  },
  'hud.cardiac-coherence': {
    archetype: 'static',
  },
  'hud.cognitive-flexibility': {
    archetype: 'static',
  },
  'hud.cognitive-load': {
    archetype: 'static',
  },
  'hud.concept-inspector': {
    archetype: 'static',
  },
  'hud.concept-schema': {
    archetype: 'static',
  },
  'hud.counterfactual': {
    archetype: 'static',
  },
  'hud.deliberate-practice': {
    archetype: 'static',
  },
  'hud.desirable-difficulty': {
    archetype: 'static',
  },
  'hud.dual-coding': {
    archetype: 'static',
  },
  'hud.dual-process': {
    archetype: 'static',
  },
  'hud.element-interactivity': {
    archetype: 'static',
  },
  'hud.epistemic-network': {
    archetype: 'static',
  },
  'hud.faded-scaffolding': {
    archetype: 'static',
  },
  'hud.feedback-studio': {
    archetype: 'static',
  },
  'hud.feynman-explanation': {
    archetype: 'static',
  },
  'hud.generation-matrix': {
    archetype: 'static',
  },
  'hud.leitner': {
    archetype: 'static',
  },
  'hud.reflective-equilibrium': {
    archetype: 'static',
  },
  'hud.representational-fluency': {
    archetype: 'static',
  },
  'hud.self-regulated-learning': {
    archetype: 'static',
  },
  'hud.spatial-locus': {
    archetype: 'static',
  },
  'hud.technique-audit': {
    archetype: 'static',
  },
  'hud.threshold-liminal': {
    archetype: 'static',
  },
  'hud.toulmin-argument': {
    archetype: 'static',
  },

  // Route-level and marketplace surfaces registered during the adoption sweep.
  'curriculum.overview': {
    archetype: 'static',
  },
  'exam.sim': {
    archetype: 'static',
  },
  'marketplace.card': {
    archetype: 'static',
  },
  'approvals.bar': {
    archetype: 'static',
  },
  'analytics.page': {
    archetype: 'entrance',
  },
  'arena-3d.page': {
    archetype: 'static',
  },
  'automations.page': {
    archetype: 'entrance',
  },
  'backup.legacy-scan.page': {
    archetype: 'entrance',
  },
  'backup.safety.page': {
    archetype: 'entrance',
  },
  'boards.page': {
    archetype: 'entrance',
  },
  'categorization.page': {
    archetype: 'entrance',
  },
  'cognitive-load.page': {
    archetype: 'entrance',
  },
  'consistency.page': {
    archetype: 'entrance',
  },
  'courses.page': {
    archetype: 'entrance',
  },
  'courses.certificate.page': {
    archetype: 'entrance',
  },
  'courses.course.page': {
    archetype: 'entrance',
  },
  'courses.exam.page': {
    archetype: 'entrance',
  },
  'courses.lesson.page': {
    archetype: 'entrance',
  },
  'courses.new.page': {
    archetype: 'entrance',
  },
  'epistemic.page': {
    archetype: 'entrance',
  },
  'exports.page': {
    archetype: 'entrance',
  },
  'feedback-studio.page': {
    archetype: 'entrance',
  },
  'feynman.page': {
    archetype: 'entrance',
  },
  'gsap.reveal': {
    archetype: 'entrance',
    reduced: 'instant',
  },
  'habits.page': {
    archetype: 'entrance',
  },
  'ideas.page': {
    archetype: 'entrance',
  },
  'ingest.page': {
    archetype: 'entrance',
  },
  'interleaving.page': {
    archetype: 'entrance',
  },
  'metacognition.page': {
    archetype: 'entrance',
  },
  'metrics.page': {
    archetype: 'entrance',
  },
  'motivation.page': {
    archetype: 'entrance',
  },
  'notes.page': {
    archetype: 'entrance',
  },
  'notes.transfer.page': {
    archetype: 'entrance',
  },
  'notifications.page': {
    archetype: 'entrance',
  },
  'permissions.page': {
    archetype: 'entrance',
  },
  'pretest.page': {
    archetype: 'entrance',
  },
  'prototype-exemplar.page': {
    archetype: 'entrance',
  },
  'quotes.page': {
    archetype: 'entrance',
  },
  'search.page': {
    archetype: 'entrance',
  },
  'srl.page': {
    archetype: 'entrance',
  },
  'tasks.page': {
    archetype: 'static',
  },
  'tasks.tags.page': {
    archetype: 'static',
  },
  'templates.page': {
    archetype: 'entrance',
  },
  'tutor.page': {
    archetype: 'entrance',
  },
  'voice-tutor.page': {
    archetype: 'entrance',
  },
  'weekly.page': {
    archetype: 'entrance',
  },
  'worklog.page': {
    archetype: 'entrance',
  },
  'workspace-admin.page': {
    archetype: 'entrance',
  },
  'world.page': {
    archetype: 'static',
  },
  'analogy.page': {
    archetype: 'entrance',
  },
  'anchored.page': {
    archetype: 'entrance',
  },
  'apprenticeship.page': {
    archetype: 'entrance',
  },
  'argumentation.page': {
    archetype: 'entrance',
  },
  'audio-commute.page': {
    archetype: 'entrance',
  },
  'backup.page': {
    archetype: 'entrance',
  },
  'causal.page': {
    archetype: 'entrance',
  },
  'collaborative.page': {
    archetype: 'entrance',
  },
  'complex-problem-solving.page': {
    archetype: 'entrance',
  },
  'conceptual-change.page': {
    archetype: 'entrance',
  },
  'contrasting.page': {
    archetype: 'entrance',
  },
  'courses.page.list': {
    archetype: 'list-stagger',
  },
  'curiosity.page': {
    archetype: 'entrance',
  },
  'curriculum.page': {
    archetype: 'entrance',
  },
  'decks.page': {
    archetype: 'entrance',
  },
  'decks.page.list': {
    archetype: 'list-stagger',
  },
  'deliberate.page': {
    archetype: 'entrance',
  },
  'difficulty.page': {
    archetype: 'entrance',
  },
  'dual-coding.page': {
    archetype: 'entrance',
  },
  'dual-process.page': {
    archetype: 'entrance',
  },
  'equilibrium.page': {
    archetype: 'entrance',
  },
  'app.error': {
    archetype: 'entrance',
  },
  'exam-sim.page': {
    archetype: 'entrance',
  },
  'exam-sim.page.list': {
    archetype: 'list-stagger',
  },
  'flexibility.page': {
    archetype: 'entrance',
  },
  'focus.page': {
    archetype: 'entrance',
  },
  'generation.page': {
    archetype: 'entrance',
  },
  'implementation-intentions.page': {
    archetype: 'entrance',
  },
  'inbox.page': {
    archetype: 'entrance',
  },
  'inquiry.page': {
    archetype: 'entrance',
  },
  'interactivity.page': {
    archetype: 'entrance',
  },
  'knowledge-space.page': {
    archetype: 'entrance',
  },
  'mindmap.page': {
    archetype: 'entrance',
  },
  'model-inquiry.page': {
    archetype: 'entrance',
  },
  'app.not-found': {
    archetype: 'entrance',
  },
  'notes.page.list': {
    archetype: 'list-stagger',
  },
  'palace-3d.page': {
    archetype: 'entrance',
  },
  'peer-instruction.page': {
    archetype: 'entrance',
  },
  'physiology.page': {
    archetype: 'entrance',
  },
  'planner.page': {
    archetype: 'entrance',
  },
  'productive-failure.page': {
    archetype: 'entrance',
  },
  'quotes.page.list': {
    archetype: 'list-stagger',
  },
  'reading.page': {
    archetype: 'entrance',
  },
  'reciprocal-teaching.page': {
    archetype: 'entrance',
  },
  'representations.page': {
    archetype: 'entrance',
  },
  'scaffolding.page': {
    archetype: 'entrance',
  },
  'search.page.list': {
    archetype: 'list-stagger',
  },
  'self-explanation.page': {
    archetype: 'entrance',
  },
  'settings.page': {
    archetype: 'entrance',
  },
  'sites.page': {
    archetype: 'entrance',
  },
  'skills.page': {
    archetype: 'entrance',
  },
  'sleep-tmr.page': {
    archetype: 'entrance',
  },
  'spatial.page': {
    archetype: 'entrance',
  },
  'successive-relearning.page': {
    archetype: 'entrance',
  },
  'system-dynamics.page': {
    archetype: 'entrance',
  },
  'threshold.page': {
    archetype: 'entrance',
  },
  'weakness.page': {
    archetype: 'entrance',
  },
  'weakness.page.list': {
    archetype: 'list-stagger',
  },
  'workload.page': {
    archetype: 'entrance',
  },
  'workload.page.foundations': {
    archetype: 'entrance',
  },
  'workload.page.header': {
    archetype: 'entrance',
  },
  'zpd.page': {
    archetype: 'entrance',
  },
  'dashboard.analytics-glimpse-widget.list': {
    archetype: 'list-stagger',
  },
  'dashboard.daily-loop-widget.list': {
    archetype: 'list-stagger',
  },
  'dashboard.timer-widget.list': {
    archetype: 'list-stagger',
  },
  'exam-sim.score-banner': {
    archetype: 'entrance',
  },
  'curriculum.client-state': {
    archetype: 'entrance',
  },
  'bookmarks.page': {
    archetype: 'entrance',
    reduced: 'fade',
  },
  'exam-sim.packs': {
    archetype: 'entrance',
    reduced: 'fade',
  },
  'notes.paths': {
    archetype: 'entrance',
    reduced: 'fade',
  },
  'reading.book': {
    archetype: 'entrance',
    reduced: 'fade',
  },
  'search.result': {
    archetype: 'entrance',
    reduced: 'fade',
  },
  'courses.catalogue': {
    archetype: 'entrance',
    reduced: 'fade',
  },
  'journal.page': {
    archetype: 'entrance',
  },
  'ui.reveal.section': {
    archetype: 'entrance',
    reduced: 'instant',
  },
  'settings.unsaved-mark': {
    archetype: 'static',
  },
  'notifications.arriving-row': {
    archetype: 'entrance',
    reduced: 'instant',
  },
} as const satisfies Record<string, MotionSurfaceSpec>

/** Every registered surface id. Using an unregistered id is a type error. */
export type MotionSurfaceId = keyof typeof MOTION_SURFACES

/** The spec for one surface. */
export function motionSurfaceSpec(id: MotionSurfaceId): MotionSurfaceSpec {
  return MOTION_SURFACES[id]
}
