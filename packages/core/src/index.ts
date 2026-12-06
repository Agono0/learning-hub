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
export * from './commands/fuzzy'
export * from './commands/hotkeys'
export * from './commands/registry'
export * from './commands/keymap'
export * from './commands/catalog'
export * from './commands/switcher'
export * from './commands/frecency'
export * from './commands/presets'
export * from './commands/cheatsheet'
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
// Spec 23 original ideas: the brainstorm layer's foundational engines (OI-T1, OI-M1, OI-T3,
// OI-P1, OI-C1, OI-C5, OI-D4, OI-X2, OI-AU1, OI-OC4) with their acceptance checks executed.
export * from './original-ideas'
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
export * from './ambient/image-rules'
export * from './ambient/import-review'
export * from './ambient/storage-budget'
export * from './settings/registry'
export * from './settings/reset'
export * from './i18n/index'
export * from './i18n/normalize'
export * from './i18n/settings-search'
export * from './embeddings'
export * from './anki-connect'
export * from './guilds'
export * from './world'

// ── Retrieval coverage (fluency-illusion guard) ──
export * from './retrieval'

// ── Ultimate Cognitive Expansion (Phases 1–5) ──
export * from './circadian'
export * from './cognitive-load'
export * from './gkt'
export * from './multimodal'
export * from './socratic-ladder'
export * from './workload'
export * from './readiness'
export * from './exam-prep'
export * from './study-session'
export * from './exposure'
export * from './dualcoding'
export * from './flow'
export * from './tmr'
export * from './feynman'
export * from './generation'
export * from './coherence'
export * from './difficulty-audit'
export * from './pretesting'
export * from './successive-relearning'
export * from './srl'
export * from './epistemic'
export * from './causal'
export * from './threshold'
export * from './embodied-learning'
export * from './share-channels'
export * from './knowledge-space'
export * from './permissions'
export * from './notification-center'
export * from './notifications/catchup'
export * from './notification-center/gate'
export * from './focus-timer'
export * from './errors'
export * from './learner-profile'
export * from './teaching-systems'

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
// reachable as '@learning-hub/core/planner'. The planner renamed its block type to PlannerBlock so
// the two modules stop colliding; the package-level name stays PlanBlock for the consumers above.
export { addDays } from './boards'
export { formatClock } from './focus-timer'
export { weekdayOf, type Adherence } from './habits/index'
export { type MergeResult } from './share-channels'
export { detectConflicts } from './tasks'
export { type PlannerBlock as PlanBlock } from './planner'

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

// The co-editing modules under ./collaborative declare seven names this barrel already owns, so the
// star above would make each of them an ambiguous export (TS2308) the moment they land. The star
// stays, because a star is how a new module under collaborative/ reaches this barrel without anyone
// remembering to add it here, and a collision that does occur is then a loud compile error rather
// than a silent miss. The pins below are that error's answer: the name keeps the owner it had before,
// and collaborative/'s own copy stays reachable as '@learning-hub/core/collaborative', which is where
// the co-editing surfaces import it from.
export { type SessionPhase } from './focus/session'
export { type SessionMode } from './review'
export { type SessionRecord } from './successive-relearning/successive-relearning-engine'
export { type UndoEntry } from './tasks/undo'

/**
 * TD-02: a host reaches the /cognitive/* input schemas from the package root, which is what the
 * contract promises it. #3012 and #4476 took the domain barrels off the root so six engines stop
 * reaching every client graph, and these schemas went with them without moving anywhere a host
 * imports. Named re-exports put back exactly the schemas, not `export *` of the engines beside
 * them, so the bundle keeps the saving the split was for.
 */
export {
  crissCrossStepAttemptSchema,
  flexibilityEvaluateInputSchema,
} from './flexibility/cognitive-flexibility-engine'
export {
  interactivityAnalysisInputSchema,
  PaasMentalEffortInputSchema,
} from './interactivity/element-interactivity-engine'
export {
  equilibriumSessionStateSchema,
  equilibriumEvaluateInputSchema,
} from './equilibrium/reflective-equilibrium-engine'
export { relearningSavingsInputSchema } from './successive-relearning/successive-relearning-engine.schema'
export {
  collaborativePartnerInputSchema,
  collaborativeDeckInputSchema,
} from './collaborative/collaborative-engine'
export {
  invarianceAttemptSchema,
  invariancePlanQuerySchema,
} from './interleaving/structural-invariance-engine'
export { judgmentOfLearningSchema } from './metacognition/metacognition.schema'
export { type JoinResult } from './knowledge-graph/compute-cache'
export { SessionRegistry } from './local-sync/session'
// A signed-request window has one home, and the co-editing session imports it from there rather than
// declaring a second copy: a signed-request window is not a display string.
export { SIGNED_REQUEST_WINDOW_MS } from './identity-crypto'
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
// The co-editing presence fan-out names the same helper `deviceLabel` as the vault's own device
// notice does. The vault's one keeps the package-level name, because it had it first and its callers
// already reach for it; the co-editing copy stays reachable as '@learning-hub/core/collaborative'.
export { deviceLabel } from './private-vault/notifications'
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
export * from './diagnostics/bundle'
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
export * from './local-sync/settings'
export * from './local-sync/scope'
export * from './local-sync/wifi-direct'
export * from './local-sync/pair-key'
export * from './discovery/nsd-bridge'
export * from './discovery/apple-gating'
export * from './local-sync/ble-gatt'
export * from './local-sync/first-sync'
export * from './discovery/radio-state'
export * from './discovery/address-family'
export * from './discovery/network-state'
export * from './local-sync/session-queue'
export * from './local-sync/tombstone-retention'
export * from './local-sync/order-keys'
export * from './discovery/android-errors'
export * from './discovery/apple-errors'
export * from './discovery/desktop-errors'
export * from './local-sync/merge-preview'
export * from './local-sync/attachments'
export * from './local-sync/held-events'
export * from './local-sync/rate-limits'
export * from './local-sync/allowlist'
export * from './discovery/browse'
export * from './local-sync/payload'
export * from './local-sync/conflicts'
export * from './discovery/responder'
export * from './discovery/querier'
export * from './discovery/announce-rate'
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

export * as linkIntegrity from './links/integrity'
export * as citationGrammar from './links/citation-grammar'
export * as entityLinks from './knowledge-graph/entity-links'
export * as linkAliases from './links/aliases'
export * as submissionStates from './assignments/states'
export * as lessonRevisions from './authoring/revisions'
export * as publishCheck from './authoring/publish-check'
export * as authoringLinkCheck from './authoring/link-check'
export * as bridgeRoutes from './bridge/routes'
export * as mediaCaptions from './media/captions'
export * as lessonContent from './content'
export * as flakeReport from './test-support/flake-report'
export * as testQuarantine from './test-support/quarantine'
export * as flakeSignals from './test-support/flake-signals'
export * as embedHosts from './embeds/hosts'
export * as skillGraph from './knowledge-space/skill-graph'
export * as historyRules from './history-rules'
export * as examRules from './exam-rules'
export * as diagnosticsSize from './diagnostics/size'
export * as diagnosticsSpace from './diagnostics/space'
export * as deletionRegistry from './deletion/registry'
export * as deletionRequest from './deletion/request'
export * as deletionShared from './deletion/shared'
export * as deletionRun from './deletion/run'
export * as deletionConfirm from './deletion/confirm'
export * as deletionPauses from './deletion/pauses'
export * as deletionRestore from './deletion/restore'
export * as deletionNotify from './deletion/notify'
export * as deletionSweep from './deletion/sweep'
export * as a11ySettings from './a11y/settings'
export * as reliabilityTargets from './reliability/targets'
export * as reliabilityOutages from './reliability/outages'
export * as reliabilityNightly from './reliability/nightly'
export * as determinismScan from './test-support/determinism'
export * as suiteDurations from './test-support/durations'
export * as fixtureLedger from './test-support/fixtures'
export * as integrityOrphans from './integrity/orphans'
export * as integrityCounts from './integrity/counts'
export * as integrityDuplicates from './integrity/duplicates'
export * as integrityRepair from './integrity/repair'
export * as integrityBackfill from './integrity/backfill-check'
export * as integrityBackfillRun from './integrity/backfill-run'
// The reader surface (P4 Reading): a book's spine, its direction, page turns, bidi lines, type, settings and position.
export * from './reading/reader-book'
export * from './reading/book-structure'
export * from './reading/epub-nav'
export * from './reading/reader-direction'
export * from './reading/reader-paging'
export * from './reading/reader-line'
export * from './reading/reader-settings'
export * from './reading/reader-typography'
export * from './reading/reader-position'
export * as collabPresence from './collab-presence'

export * from './reading/reader-fixed'
// epub-fixed was the one reading module the barrel did not carry: ReaderBook imports imageOnlyNotice
// from the package root (since #1669), and without this line that import names a member the barrel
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
// Names that more than one module exports. Each is named here from the module that had it on main
// first, so the star exports above cannot settle it between themselves; the other module's version
// stays reachable through its own module path. `AdherenceDay` is the one case where the barrel's only
// consumer decides it: the CLI's implementation-intentions command builds the `{ date, performed }`
// record, so the barrel names the implementation-intentions type rather than the exam-prep one.
// Names the private-vault barrel picked up alongside modules that already had them; the modules that
// had them first keep the name here.
// The access overview re-declares PageRole; the collaborative type keeps the name.
export type { PageRole } from './collaborative'
export type { GrantState } from './access'
export { endGrant, grantState } from './access'
export { inQuietHours } from './habits/index'
export { compareVersions } from './update'
export type { AdherenceDay } from './implementation-intentions'
export type { PlanInputs } from './exam-prep'
export { DEFAULT_HORIZON_DAYS } from './retention-planner'
export { resolveLink } from './access'
export { uploadPlan } from './private-vault'
export type { PairingRecord } from './auth'
export { applyBatch } from './collaborative'
export type { ChecklistRow } from './focus/index'
export type { CapCheck } from './knowledge-graph'
export { buildDeepLink } from './notification-center/gate'
export { LOG_RETENTION_DAYS } from './vault/logs'
export { crashReport } from './vault/logs'
export type { PairingStatus } from './local-sync/pairing'
export type { SessionSnapshot } from './local-sync/session'

// GRANT_LEVELS is declared by access/temporary and private-vault/script-grant; access had it first.
export { GRANT_LEVELS } from './access'

// readPayload is declared by more than one module; the barrel names the module that had it first.
export { readPayload } from './private-vault'
export * from './settings/theme-schedule'
export * from './settings/theme-compliance'
export * from './settings/accent-choice'
export * as discussion from './discussion'
