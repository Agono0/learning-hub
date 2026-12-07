import type { Metadata } from 'next'
/**
 * Document titles per route (spec 16.82 PGT-001, WCAG 2.4.2). Most pages are client components and
 * cannot export Next.js `metadata`, so one client leaf (`RouteTitle`) reads this table. Titles are
 * catalog keys, so they follow the interface language (EN and AR).
 *
 * A route that is not here must be in EXCLUDED_ROUTES with a reason, or export its own `metadata`.
 * The guard test fails on any page.tsx route that is in neither place.
 */

export const APP_TITLE = 'Learning HUB'

/** Longest document title the spec allows (PGT-001 rule 4). */
export const MAX_TITLE_LENGTH = 60

/** Route to catalog key. Existing `shell.nav.*` keys are reused so nav and tab title never drift. */
export const ROUTE_TITLE_KEYS: Readonly<Record<string, string>> = {
  '/anchored': 'route.title.anchored',
  '/argumentation': 'route.title.argumentation',
  '/courses/dependencies': 'route.title.courses.dependencies',
  '/inquiry': 'route.title.inquiry',
  '/reciprocal-teaching': 'route.title.reciprocal-teaching',
  '/review-ahead': 'route.title.review-ahead',
  '/settings/account': 'route.title.settings.account',
  '/': 'shell.nav.home',
  '/analogy': 'shell.nav.analogy',
  '/analytics': 'shell.nav.analytics',
  '/apprenticeship': 'shell.nav.apprenticeship',
  '/arena-3d': 'shell.nav.arena-3d',
  '/audio-commute': 'shell.nav.audio-commute',
  '/automations': 'shell.nav.automations',
  '/backup': 'shell.nav.backup',
  '/blueprints': 'route.title.blueprints',
  '/pages/designer': 'route.title.pages.designer',
  '/billing': 'route.title.billing',
  '/boards': 'shell.nav.boards',
  '/bookmarks': 'route.title.bookmarks',
  '/canvas': 'shell.nav.canvas',
  '/capture/share': 'l6c.title',
  '/categorization': 'route.title.categorization',
  '/causal': 'shell.nav.causal',
  '/cognitive-load': 'shell.nav.cognitive-load',
  '/collaborative': 'shell.nav.collaborative',
  '/comments': 'route.title.comments',
  '/collections': 'collections.title',
  '/complex-problem-solving': 'shell.nav.complex-problem-solving',
  '/conceptual-change': 'shell.nav.conceptual-change',
  '/constellation': 'shell.nav.constellation',
  '/context-variability': 'shell.nav.context-variability',
  '/contrasting': 'shell.nav.contrasting',
  '/course-authoring': 'route.title.course-authoring',
  '/course-authoring/hand-marks': 'route.title.course-authoring.hand-marks',
  '/course-path': 'route.title.course-path',
  '/courses': 'shell.nav.courses',
  '/courses/authoring/import': 'l9.outline.import.title',
  '/courses/authoring/outlines': 'l9.outline.health.title',
  '/courses/certificate': 'route.title.courses.certificate',
  '/courses/banks': 'l9.bank.listTitle',
  '/courses/bank': 'l9.bank.title',
  '/courses/certificates': 'l9.sheet.listTitle',
  '/courses/assignments': 'route.title.courses.assignments',
  '/courses/course': 'route.title.courses.course',
  '/courses/course/progress': 'l9.outline.progresspage.title',
  '/courses/course/syllabus': 'route.title.courses.syllabus',
  '/courses/exam': 'route.title.courses.exam',
  '/courses/gradebook': 'route.title.courses.gradebook',
  '/courses/lesson': 'route.title.courses.lesson',
  '/courses/moderation': 'route.title.courses.moderation',
  '/courses/new': 'route.title.courses.new',
  '/curiosity': 'shell.nav.curiosity',
  '/curriculum': 'shell.nav.curriculum',
  '/databases': 'route.title.databases',
  '/debate': 'shell.nav.debate',
  '/decks': 'shell.nav.decks',
  '/cards': 'route.title.cards',
  '/card-schedule': 'route.title.card-schedule',
  '/deliberate': 'shell.nav.deliberate',
  '/design': 'route.title.design',
  '/design/layouts': 'designerPanels.title',
  '/diagnostics': 'shell.nav.diagnostics',
  '/diagnostics/capacity': 'route.title.diagnostics.capacity',
  '/diagnostics/note-card-links': 'diagnostics.links.title',
  '/diagnostics/spec-honesty': 'route.title.diagnostics.spec-honesty',
  '/diagnostics/platform-edges': 'route.title.diagnostics.platformEdges',
  '/difficulty': 'shell.nav.difficulty',
  '/dual-coding': 'shell.nav.dual-coding',
  '/dual-process': 'shell.nav.dual-process',
  '/elaborative-interrogation': 'shell.nav.elaborative-interrogation',
  '/embodied-learning': 'shell.nav.embodied-learning',
  '/epistemic': 'shell.nav.epistemic',
  '/equilibrium': 'shell.nav.equilibrium',
  '/exam-prep': 'shell.nav.exam-prep',
  '/exam-profiles': 'route.title.exam-profiles',
  '/exam-sim': 'shell.nav.exam-sim',
  '/exam-sim/dates': 'route.title.exam-sim.dates',
  '/exam-sim/history': 'route.title.exam-sim.history',
  '/exam-sim/packs': 'route.title.exam-sim.packs',
  '/exam-sim/profiles': 'route.title.exam-sim.profiles',
  '/exam-sim/sitting': 'route.title.exam-sim.sitting',
  '/exam-sim/statistics': 'exam.statistics.title',
  '/exam-sim/board': 'exam.board.title',
  '/exam-sim/disputes': 'exam.dispute.title',
  '/exam-sim/result': 'exam.result.title',
  '/exports': 'shell.nav.exports',
  '/feedback-studio': 'shell.nav.feedback-studio',
  '/feynman': 'shell.nav.feynman',
  '/file-quarantine': 'shell.nav.file-quarantine',
  '/flexibility': 'shell.nav.flexibility',
  '/focus': 'shell.nav.focus',
  '/focus/goals': 'focusGoal.title',
  '/focus/review': 'focWeek.title',
  '/forms': 'route.title.forms',
  '/free-recall': 'shell.nav.free-recall',
  '/games': 'shell.nav.games',
  '/generation': 'shell.nav.generation',
  '/graph': 'shell.nav.graph',
  '/habits': 'shell.nav.habits',
  '/ideas': 'shell.nav.ideas',
  '/implementation-intentions': 'shell.nav.implementation-intentions',
  '/inbox': 'shell.nav.inbox',
  '/inbox/automation': 'l6.automation.title',
  '/inbox/rules': 'route.title.inbox.rules',
  '/inbox/organize': 'route.title.inbox.organize',
  '/inbox/digest': 'route.title.inbox.digest',
  '/practice': 'l6.practice.title',
  '/reading/book/[id]': 'route.title.reading.book',
  '/search/result': 'route.title.search.result',
  '/settings/performance': 'route.title.settings.performance',
  '/settings/text-display': 'route.title.settings.text-display',
  '/sources': 'route.title.sources',
  '/ingest': 'shell.nav.ingest',
  '/ink': 'shell.nav.ink',
  '/interactivity': 'shell.nav.interactivity',
  '/interference': 'shell.nav.interference',
  '/interleaving': 'shell.nav.interleaving',
  '/journal': 'shell.nav.journal',
  '/knowledge-space': 'shell.nav.knowledge-space',
  '/leagues': 'shell.nav.leagues',
  '/marketplace': 'route.title.marketplace',
  '/metacognition': 'shell.nav.metacognition',
  '/metrics': 'shell.nav.metrics',
  '/mindmap': 'shell.nav.mindmap',
  '/model-inquiry': 'shell.nav.model-inquiry',
  '/motivation': 'shell.nav.motivation',
  '/nearby': 'route.title.nearby',
  '/notes': 'shell.nav.notes',
  '/notes/graph': 'route.title.notes.graph',
  '/notes/paths': 'route.title.notes.paths',
  '/notes/graph/history': 'route.title.notes.graph.history',
  '/notifications': 'shell.nav.notifications',
  '/online': 'shell.nav.online',
  '/pair': 'route.title.pair',
  '/practice-studio': 'route.title.practice-studio',
  '/palace': 'shell.nav.palace',
  '/palace-3d': 'shell.nav.palace-3d',
  '/peer-instruction': 'shell.nav.peer-instruction',
  '/permissions': 'shell.nav.permissions',
  '/physiology': 'shell.nav.physiology',
  '/planner': 'shell.nav.planner',
  '/pretest': 'shell.nav.pretest',
  '/private-vault': 'shell.nav.private-vault',
  '/productive-failure': 'shell.nav.productive-failure',
  '/prototype-exemplar': 'shell.nav.prototype-exemplar',
  '/quotes': 'shell.nav.quotes',
  '/readiness': 'shell.nav.readiness',
  '/chunks': 'shell.nav.chunks',
  '/reading': 'shell.nav.reading',
  '/reading/highlights': 'route.title.reading.highlights',
  '/reading/lists': 'l6u.lists.pageTitle',
  '/reading/split': 'l6m.split.pageTitle',
  '/reading/studio': 'l6d.studio.title',
  '/reading/[id]': 'route.title.reading.source',
  '/representations': 'shell.nav.representations',
  '/resurface': 'shell.nav.resurface',
  '/retention-planner': 'shell.nav.retention-planner',
  '/retrieval-forgetting': 'shell.nav.retrieval-forgetting',
  '/review': 'shell.nav.review',
  '/scaffolding': 'shell.nav.scaffolding',
  '/scene': 'route.title.scene',
  '/schedule': 'shell.nav.schedule',
  '/search': 'shell.nav.search',
  '/self-explanation': 'shell.nav.self-explanation',
  '/session-regions': 'shell.nav.session-regions',
  '/sessions': 'shell.nav.sessions',
  '/settings': 'shell.nav.settings',
  '/settings/deletions': 'route.title.settings.deletions',
  '/settings/device': 'route.title.settings.device',
  '/settings/developer': 'route.title.settings.developer',
  '/settings/devices': 'route.title.settings.devices',
  '/settings/log-redaction': 'route.title.settings.log-redaction',
  '/settings/platform-intake': 'route.title.settings.platform-intake',
  '/settings/shortcuts': 'route.title.settings.shortcuts',
  '/settings/platform-runtime': 'route.title.settings.platform-runtime',
  '/settings/privacy': 'route.title.settings.privacy',
  '/settings/security': 'security.title',
  '/settings/admin': 'admin.title',
  '/settings/residency': 'route.title.settings.residency',
  '/settings/storage': 'route.title.settings.storage',
  '/settings/support': 'support.title',
  '/settings/telemetry': 'route.title.settings.telemetry',
  '/settings/vault-erasure': 'shell.nav.vault-erasure',
  '/settings/vault-metadata': 'route.title.settings.vault-metadata',
  '/settings/capture': 'route.title.settings.capture',
  '/settings/widgets': 'shell.nav.settings-widgets',
  '/settings/billing': 'route.title.settings.billing',
  '/shared': 'shell.nav.shared',
  '/shared/detail': 'route.title.shared.detail',
  '/shared/join': 'route.title.shared.join',
  '/sites': 'route.title.sites',
  '/skills': 'shell.nav.skills',
  '/sleep-tmr': 'shell.nav.sleep-tmr',
  '/spatial': 'shell.nav.spatial',
  '/srl': 'shell.nav.srl',
  '/step-up': 'shell.nav.step-up',
  '/study-session': 'shell.nav.study-session',
  '/study-session/timer': 'l6.studyTimer.title',
  '/successive-relearning': 'shell.nav.successive-relearning',
  '/system-dynamics': 'shell.nav.system-dynamics',
  '/pages/trash': 'route.title.pages.trash',
  '/tags': 'route.title.tags',
  '/tasks': 'shell.nav.tasks',
  '/tasks/finish-day': 'route.title.tasks.finish-day',
  '/tasks/projects': 'route.title.tasks.projects',
  '/tasks/projects/detail': 'route.title.tasks.projects.detail',
  '/tasks/tags': 'route.title.tasks.tags',
  '/tasks/tags/detail': 'route.title.tasks.tags.detail',
  '/templates': 'shell.nav.templates',
  '/templates/learn': 'route.title.templates.learn',
  '/threshold': 'shell.nav.threshold',
  '/triage': 'route.title.triage',
  '/tutor': 'shell.nav.tutor',
  '/vault-health': 'shell.nav.vault-health',
  '/voice-tutor': 'shell.nav.voice-tutor',
  '/weakness': 'shell.nav.weakness',
  '/weekly': 'shell.nav.weekly',
  '/verify': 'l9.verify.title.page',
  '/verify/exam-certificate': 'exam.verify.certificate-title',
  '/workload': 'shell.nav.workload',
  '/worklog': 'shell.nav.worklog',
  '/workspace-admin': 'l7.admin.page.title',
  '/workspace-audit': 'shell.nav.workspace-audit',
  '/workspace-members': 'route.title.workspace-members',
  '/workspace-roles': 'shell.nav.workspace-roles',
  '/world': 'shell.nav.world',
  '/world/coins': 'route.title.world.coins',
  '/zpd': 'shell.nav.zpd',
  '/consistency': 'consistency.title',
  '/courses/catalogue': 'route.title.courses.catalogue',
  '/diagnostics/data-integrity': 'diagnostics.integrity.title',
  '/diagnostics/duplicates': 'diagnostics.duplicates.title',
  '/diagnostics/outbound': 'outbound.title',
  '/settings/sub-processors': 'subprocessors.title',
  '/themes/harness': 'l9.harness.title',
  '/access': 'route.title.access',
  '/backup/legacy-scan': 'route.title.backup.legacy-scan',
  '/backup/safety': 'route.title.backup.safety',
  '/community/raid/detail': 'route.title.community.raid',
  '/courses/preview': 'route.title.courses.preview',
  '/courses/shared/detail': 'route.title.courses.shared',
  '/share/plan': 'planShare.title',
  '/share/plan/[token]': 'planShare.view.title',
  '/tasks/import': 'planShare.nav.import',
  '/diagnostics/platform-server': 'route.title.diagnostics.platform-server',
  '/diagnostics/verify': 'route.title.diagnostics.verify',
  '/notes/transfer': 'route.title.notes.transfer',
  '/settings/about': 'route.title.settings.about',
  '/settings/browser': 'route.title.settings.browser',
  '/settings/compliance': 'route.title.settings.compliance',
  '/settings/direction': 'route.title.settings.direction',
  '/settings/platform-failures': 'route.title.settings.platform-failures',
  '/settings/policy': 'route.title.settings.policy',
  '/settings/updates': 'route.title.settings.updates',
  '/settings/windows': 'route.title.settings.windows',
  '/terms': 'route.title.terms',
  '/themes/collections': 'route.title.themes.collections',
  '/audio-packs': 'shell.nav.audio-packs',
  '/share/bulk': 'bulkShare.title',
  '/access/grants': 'route.title.access.grants',
  '/course-authoring/changelog': 'route.title.course-authoring.changelog',
  '/course-authoring/report': 'route.title.course-authoring.report',
  '/courses/placement': 'route.title.courses.placement',
  '/diagnostics/direction': 'route.title.diagnostics.direction',
  '/diagnostics/flags': 'route.title.diagnostics.flags',
  '/diagnostics/quality': 'route.title.diagnostics.quality',
  '/diagnostics/reliability': 'route.title.diagnostics.reliability',
  '/diagnostics/translations': 'route.title.diagnostics.translations',
  '/pages/aliases': 'route.title.pages.aliases',
  '/reading/pen': 'route.title.reading.pen',
  '/reading/welcome': 'route.title.reading.welcome',
  '/settings/accessibility': 'route.title.settings.accessibility',
  '/settings/embeds': 'route.title.settings.embeds',
  '/settings/operator': 'route.title.settings.operator',
  '/share/plan/accept': 'route.title.share.plan.accept',
  '/shared/welcome': 'route.title.shared.welcome',
  '/skill-graph': 'route.title.skill-graph',
  '/courses/feedback': 'route.title.courses.feedback',
  '/reading/inbox': 'route.title.reading.inbox',
  '/reading/review': 'route.title.reading.review',
  '/settings/account-deletion': 'route.title.settings.account-deletion',
  '/templates/updates': 'route.title.templates.updates',
}

/** Routes whose title is owned elsewhere, with the reason. Never add a normal page here. */
export const EXCLUDED_ROUTES: Readonly<Record<string, string>> = {
  '/dev/accessibility-controls': 'developer-only fixture page',
  '/dev/accessibility-overlays': 'developer-only fixture page',
  '/f': 'public form, title is the form name',
  '/p': 'published page, title is the page name',
  '/pages/canvas': 'published canvas, title is the canvas name',
  '/print': 'print sheet, the document title is the deck name in the header line',
  '/pages/print': 'print view of a published page',
  '/s/[publicId]/[[...path]]': 'public share, title is the shared item name',
  '/invite/detail': "public invitation link, the title is the invitation's own",
  '/p/[token]': 'shared published page, title is the page name',
  '/share/[token]': 'public share link, title is the shared item name',
}

/**
 * Routes that export their own Next.js `metadata` and keep it.
 *
 * Empty: every route takes its document title from {@link ROUTE_TITLE_KEYS} now, and the seven that
 * used to keep their own - the four studios, review ahead, course dependencies and the account
 * screen - keep only their `description`, through {@link pageMetadata}. A static `title` in a page's
 * metadata is set before hydration, and `shouldWriteTitle` then refuses the translated one, so the
 * tab kept an English literal for a reader in any language.
 */
export const OWN_METADATA_ROUTES: readonly string[] = []

function normalize(pathname: string): string {
  const p = pathname.split('?')[0]!.split('#')[0]!
  return p.length > 1 ? p.replace(/\/+$/, '') : p
}

/** Catalog key for a pathname, or null when the route has no table entry. */
export function routeTitleKey(pathname: string): string | null {
  return ROUTE_TITLE_KEYS[normalize(pathname)] ?? null
}

/** "Page name | Learning HUB", page name first, cut so the whole title stays within the limit. */
export function formatDocumentTitle(name: string): string {
  const suffix = ` | ${APP_TITLE}`
  const trimmed = name.trim()
  if (trimmed === '') return APP_TITLE
  const room = MAX_TITLE_LENGTH - suffix.length
  const head = trimmed.length > room ? `${trimmed.slice(0, room - 1)}…` : trimmed
  return head + suffix
}

/**
 * Whether RouteTitle may write document.title now. `useTrackedTitle` owns the title while a task is
 * tracked, so a title that is neither the app default nor the one we wrote last belongs to someone
 * else and is left alone.
 */
export function shouldWriteTitle(current: string, lastWritten: string | null): boolean {
  return current === APP_TITLE || current === lastWritten || current === ''
}

/**
 * The metadata a page keeps when its title comes from the table.
 *
 * A page's own `title` is written before hydration, and `RouteTitle` only overwrites a title it
 * wrote, the app title or an empty one, so a literal `title` shadowed the translated one for good.
 * The description is the part that belongs to the page - the studios' read as their own copy - so
 * it stays and the title moves to {@link ROUTE_TITLE_KEYS}.
 */
export function pageMetadata(description?: string): Metadata {
  return description === undefined ? {} : { description }
}
