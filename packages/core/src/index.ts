/**
 * Learning HUB — core barrel. One export line per module, grouped by domain.
 */
export * from './types'
export * from './elo'
export * from './bkt'
export * from './xp'
export * from './streaks'

// ── Learning core ──
export * from './fsrs'
export * from './fsrs-optimizer'
export * from './cards'
export * from './cards/collation'
export * from './practice'
export * from './arena'
// practice/text.ts also declares a richer (diacritics-stripping)
// normalizeAnswer; the root barrel keeps the pre-existing `./cards` binding
// and the `@learning-hub/core/practice` subpath keeps its own.
export { normalizeAnswer } from './cards'
export * from './linter'
export * from './doctor'
export * from './review'
export * from './math'
export * from './language'
export * from './memory'
export * from './games'
export * from './boss'
export * from './share'
export * from './anki'
export * from './anki-export'
export * from './visual'

// ── Human systems ──
export * from './motivation'
export * from './freshStart'
export * from './habits'
export * from './focus/index'
export * from './focus-lock'
export * from './tasks'
export * from './commands'
export * from './time-prefs'
export * from './boards'
export * from './metrics'
export * from './journal'
export * from './quotes'
export * from './physio'
export * from './insights'
export * from './analytics'

// ── Ideas / AI / agents ──
export * from './ideas'
export * from './notes'
export * from './export'
export * from './import'
export * from './reading'
export * from './reading-session'
export * from './ai'
export * from './curriculum'
export * from './media'

// ── Plugin system (event bus, contract, loader) ──
export * from './events'
export * from './plugin'
export * from './plugin-loader'

// ── Weekly review report ──
export * from './weekly'

// ── Study companions (M4) ──
export * from './agenda'
export * from './study-plan'
export * from './ics'
export * from './weakness'
export * from './notifications'
export * from './reminders'
export * from './sentence-mining'
// reading.ts and sentence-mining.ts both define splitSentences; the explicit exports settle the clash.
export { splitSentences } from './sentence-mining'
export * from './sync-crypto'
export * from './identity-crypto'
export * from './ingest'
export * from './online'
export * from './audio'
export * from './ambient/content-names'
export * from './ambient/power'
export * from './ambient/session-title'
export * from './ambient/scene'
export * from './ambient/scene-tasks'
export * from './ambient/scene-engine'
export * from './ambient/scene-catalog'
export * from './ambient/scene-hidden'
export * from './ambient/builtin-scenes'
export * from './ambient/breathing'
export * from './ambient/scene-codec'
export * from './ambient/import-review'
export * from './settings/registry'
export * from './settings/reset'
export * from './i18n/index'
export * from './i18n/normalize'
export * from './i18n/settings-search'
export * from './embeddings'
export * from './knowledge-graph'
export * from './anki-connect'
export * from './guilds'
export * from './world'

// ── Retrieval coverage (fluency-illusion guard) ──
export * from './retrieval'

// ── Ultimate Cognitive Expansion (Phases 1–5) ──
export * from './circadian'
export * from './cognitive-load'
export * from './gkt'
export * from './spatial'
export * from './dialectic'
export * from './multimodal'
export * from './socratic-ladder'
export * from './workload'
export * from './readiness'
export * from './exam-prep'
export * from './study-session'
export * from './exposure'
export * from './dualcoding'
export * from './flow'
export * from './interleaving'
export * from './metacognition'
export * from './tmr'
export * from './feynman'
export * from './generation'
export * from './coherence'
export * from './scaffolding'
export * from './explanation'
export * from './difficulty-audit'
export * from './pretesting'
export * from './analogy'
export * from './flexibility'
export * from './equilibrium'
export * from './interactivity'
export * from './deliberate'
export * from './skills'
export * from './successive-relearning'
export * from './apprenticeship'
export * from './curiosity'
export * from './srl'
export * from './dualprocess'
export * from './representation'
export * from './epistemic'
export * from './causal'
export * from './threshold'
export * from './conceptual-change'
export * from './dynamic-assessment'
export * from './productive-failure'
export * from './embodied-learning'
export * from './implementation-intentions'
export * from './feedback-studio'
export * from './share-channels'
export * from './peer-instruction'
export * from './inquiry'
export * from './reciprocal-teaching'
export * from './argumentation'
export * from './anchored'
export * from './contrasting'
export * from './collaborative'
export * from './knowledge-space'
export * from './system-dynamics'
export * from './permissions'
export * from './model-inquiry'
export * from './notification-center'
export * from './notification-center/gate'
export * from './focus-timer'
export * from './errors'
export * from './prototype-exemplar'
export * from './categorization'
export * from './complex-problem-solving'
export * from './learner-profile'

// ── Design system (ui-signature §3.1 contrast lock) ──
export * from './design-tokens'

// ── Accessibility & WCAG 2.2 AAA Engine ──
export * from './a11y'

// ── OTA update contracts (manifest, pointer, channels) ──
export * from './update'
export * from './leagues'
export * from './retention-planner'
export * from './habits/index'
export * from './annotations'
export * from './practices/prayer'
export * from './planner'
// The planner defines names that other modules already export through this index. The explicit
// exports below settle each clash: the existing owner keeps the package-level name (nothing imports
// the planner's version from here), and PlanBlock is the planner's because every consumer of the
// package-level PlanBlock uses the id/startMinute/endMinute shape. The planner's own versions stay
// reachable as '@learning-hub/core/planner'.
export { addDays } from './boards'
export { formatClock } from './focus-timer'
export { weekdayOf, type Adherence } from './habits/index'
export { type MergeResult } from './share-channels'
export { detectConflicts } from './tasks'
export { type PlanBlock } from './planner'

// The private-vault lane wrote its own copies of names other modules already own (its inbox and form
// response carry the same vocabulary as the retention, league, task and knowledge-graph modules). The
// existing owner keeps the package-level name and the vault's own versions stay reachable as
// '@learning-hub/core/private-vault'.
export { type MembershipChange } from './auth'
export { type ExportPlan, planExport } from './knowledge-graph'
export { enqueue } from './leagues'
export { type SearchHit, restoreFromTrash } from './tasks'
export { type RetentionPlan, planRetention } from './retention/schedule'
export { type EnqueueResult } from './local-sync/session-queue'

// The co-editing lane wrote its own copies of seven names core already owns, and a star for its
// barrel made this file ambiguous: seven TS2308 the moment the unit branch merges, six reported at
// this line and one at the later `export *` that reaches the same registry module. The star stays,
// because a star is how a new export under collaborative/ reaches this barrel without anyone
// remembering to add it here, and a collision that does occur is a loud compile error rather than a
// silent miss. The pins below are the loud error's answer, and the next one is answered the same way.
// Each owner is the module that had the name before the co-editing work and whose callers already
// reach for it; collaborative/'s own copies stay reachable as '@learning-hub/core/collaborative',
// which is where the co-editing surfaces import them from.
export { type SessionPhase } from './focus/session'
export { type SessionMode } from './review'
export { type SessionRecord } from './successive-relearning/successive-relearning-engine'
export { type UndoEntry } from './tasks/undo'
export { type JoinResult } from './knowledge-graph/compute-cache'
export { SessionRegistry } from './local-sync/session'
// The signed-request window has one home, and the co-editing session imports it from there rather
// than declaring a second copy: a signed-request window is not a display string.
export { SIGNED_REQUEST_WINDOW_MS } from './identity-crypto'
// How this was verified, and what was not. TS2308 is zero on the pinned shape and seven on the
// control at 7fa47e10. The error sets of the two trees differ by those seven lines and nothing else
// of any code. The run was src-only with tests excluded, because the full program does not fit on
// the verifying box: `tsc -p packages/core/tsconfig.json --noEmit` is SIGKILLed there at 1612 MB
// with the tests in the program. The same run reports 1096 further errors, and they are identical on
// both trees by code and by file, so this change caused and fixed none of them.
// The seven are five types with inline `type` modifiers and two values, SessionRegistry and
// SIGNED_REQUEST_WINDOW_MS, which is what `isolatedModules` requires of a type-only re-export.
// Shas, exactly: control 7fa47e10, measured 7ec352e0, pushed 6fcf46ee.
// No whole-package typecheck was possible on either side tonight. Four attempts were made with the
// V8 heap capped. At 1400 and 1200 MB the run was SIGKILLed after 8 to 9 seconds at about 1619 MB peak
// RSS; at 900 and 700 MB it was killed at a 100 second timeout. The peak at a 1200 MB cap (1619 MB)
// is the same as with no cap at all (1612 MB), so the cap never binds: the memory the compiler grows
// is not V8 old space, and the container kills the process first. The box was 1 vCPU with 1993 MB
// total. So there is no whole-package verdict here, not a pass and not a fail. What stands is the
// src-only run of the same command on both trees with the full error sets diffed. What would close it
// is a machine with about 2 GB free, which is a hardware fact and not a task anybody can do on this
// fleet tonight.
// The rejected alternative is recorded so nobody re-derives it: replacing this star with an explicit
// list of all 178 names measured 67 TS1205 under `isolatedModules` and was never adopted. Its size is
// moot; do not reconcile 178 against 158, the shape was rejected on evidence rather than on length.
export * from './exam-sim'
export * from './settings/appearance'
export * from './settings/font-assets'
export * from './settings/calendar-prefs'
export * from './settings/l3-definitions'
export * from './access'
export * from './auth'
export * from './security'
export * from './private-vault'
// The vault's conflict module repeats names other modules already own. The existing owner keeps the
// package-level name; the vault's versions stay reachable as '@learning-hub/core/private-vault'.
export { type Conflict } from './planner'
export { type ConflictLogEntry, conflictLogEntry } from './local-sync/conflicts'
export { findPlaintextColumns } from './vault/metadata'
export * from './regions'
export * from './vault/logs'
export * from './vault/metadata'
export * from './vault/padding'
export * from './vault/ids'
export * from './vault/sync'
export * from './logging/scrub'
export * from './ambient/shared-timer'
export * from './settings/study-defaults'
export * from './settings/local-sync-defaults'
export * from './diagnostics'
export * from './retention/schedule'
export * from './local-sync/pairing'
export * from './local-sync/pairing-qr'
export * from './local-sync/pairing-failures'
export * from './local-sync/trust'
export * from './local-sync/chunks'
export * from './local-sync/protocol'
export * from './local-sync/protocol-version'
export * from './local-sync/session'
export * from './local-sync/session-proof'
export * from './local-sync/manifest-adapter'
export * from './local-sync/errors'
export * from './local-sync/lan-transport'
export * from './local-sync/merge-adapter'
export * from './local-sync/merge-preview'
export * from './local-sync/attachments'
export * from './local-sync/held-events'
export * from './local-sync/session-queue'
export * from './local-sync/rate-limits'
export * from './local-sync/allowlist'
export * from './discovery/browse'
export * from './local-sync/payload'
export * from './local-sync/conflicts'
export * from './tutor-practice'
export * as release from './release'
export * as flags from './flags'
export * as health from './health'
export * as testHealth from './test-health'
export * as integrity from './integrity'
export * as capacity from './capacity'
export * as reliability from './reliability'
export * as dataLifecycle from './data-lifecycle'
export * as incidentResponse from './incident-response'
export * as searchPolicy from './search-policy'
export * as deps from './deps'
export * as crashClient from './crash-client'
export * as qualitySuites from './quality-suites'
export * from './local-sync/power'
export * from './local-sync/settings'
export * as arabicText from './i18n/arabic-text'
export * as directionRules from './i18n/direction-rules'
export * as streakPause from './settings/streak-pause'
export * as calendarFeed from './settings/calendar-feed'
export * as shortcutBindings from './settings/shortcut-bindings'
export * as reminderSchedule from './reminders/schedule'
export * as localeNegotiation from './i18n/locale-negotiation'
export * as messageLint from './i18n/message-lint'
export * as deletionRegistry from './deletion/registry'
export * as deletionRequest from './deletion/request'
export * as deletionShared from './deletion/shared'

export * as reliabilityTargets from './reliability/targets'
export * as reliabilityOutages from './reliability/outages'
export * as reliabilityNightly from './reliability/nightly'

export * as determinismScan from './tests/determinism'
export * as suiteDurations from './tests/durations'
export * as fixtureLedger from './tests/fixtures'
export * as integrityOrphans from './integrity/orphans'
export * as integrityCounts from './integrity/counts'
export * as integrityDuplicates from './integrity/duplicates'
export * as integrityRepair from './integrity/repair'
export * as integrityBackfill from './integrity/backfill-check'
// The reader surface (P4 Reading): a book's spine, its direction, page turns, bidi lines, type, settings and position.
export * from './reading/reader-book'
export * from './reading/reader-direction'
export * from './reading/reader-paging'
export * from './reading/reader-line'
export * from './reading/reader-settings'
export * from './reading/reader-typography'
export * from './reading/reader-position'
export * from './reading/reader-fixed'
// epub-fixed was the one reading module the barrel did not carry: ReaderBook imports imageOnlyNotice
// from '@learning-hub/core' (since #1669), and without this line that import names a member the barrel
// does not export, which is a compile error in apps/web that nothing on main could see.
export * from './reading/epub-fixed'
export * from './reading/reader-zoom'
export * from './reading/book-search'
export * as observabilityEvents from './observability/events'
export * as observabilityCounts from './observability/counts'
export * as observabilityReasons from './observability/reasons'
export * as perfBudgets from './perf/budgets'
export * as perfRoutes from './perf/routes'
export * as perfHeavy from './perf/heavy'
export * as perfReport from './perf/report'
export * as perfRecord from './perf/record'
export * as studyPlanRules from './study-plan-rules'

export * from './discovery'
export * from './local-sync/lan-server'
export * from './local-sync/lan-session-host'
export * from './local-sync/session-runner'
export * from './local-sync/pair-keys'
export * from './local-sync/session-admission'
// Both the study-session module and the local-sync admission module name a StartRequest
// and a StartRefusal. The study-session pair keeps the plain names in the barrel and the
// admission pair is namespaced, so neither module loses a symbol to the star exports.
export type { StartRequest, StartRefusal } from './study-session'
export type {
  StartRequest as SessionStartRequest,
  StartRefusal as SessionStartRefusal,
} from './local-sync/session-admission'
