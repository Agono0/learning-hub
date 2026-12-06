/**
 * @file report.ts
 * @description The platform runtime report (spec 25, unit T4): what this device's capability layer will
 * do right now, stated by the rule modules that decide it.
 *
 * Settings > Platform runtime had no way to answer "what will this device actually do": the rules
 * lived in twenty modules and nothing put them side by side. This module asks each rule the question
 * a person would ask it - may the screen stay awake, does the widget show a stale snapshot, does a
 * dropped file get refused, does a failed request retry, what happens to a write with no connection -
 * and returns the answers in sections a screen can render.
 *
 * Nothing here decides anything of its own: every statement is the return value of a rule module, so
 * the screen cannot drift from behaviour. Nothing here writes, sends or stores: it is a report over
 * the caller's own inputs, and the caller supplies the device readings (battery, thermal, connection)
 * because only the device has them.
 */

import {
  ALWAYS_WORKS,
  batteryRule,
  clampThreshold,
  keepsWorkingWhileLow,
  type BatteryRule,
} from '../device/battery'
import {
  needsSimplifiedRender,
  thermalRule,
  type ThermalRule,
  type ThermalState,
} from '../device/thermal'
import {
  awakeDimLevel,
  idlePrompt,
  idleUsesSensors,
  keepAwakeDecision,
  type KeepAwakeDecision,
} from '../shell/keep-awake'
import {
  miniWindowSize,
  quitNeedsConfirm,
  timerOwnership,
  trayModel,
  type TrayModel,
} from '../shell/tray'
import {
  cacheEntryAllowed,
  installHint,
  offlineStart,
  updateDecision,
  type UpdateDecision,
} from '../shell/install-shell'
import {
  lockSurfaceModel,
  surfaceSurvivesSession,
  type LockSurfaceModel,
} from '../shell/lock-surface'
import {
  ambientTargetMonitor,
  placementIsLocal,
  resolveBounds,
  saveBounds,
  type BoundsMap,
  type Monitor,
} from '../shell/window-bounds'
import {
  refreshDue,
  widgetModel,
  widgetStartTarget,
  type WidgetModel,
  type WidgetSnapshot,
} from '../shell/home-widget'
import {
  QUICK_ACTIONS,
  WIDGET_FAILURE_PAUSE_THRESHOLD,
  hapticIntensity,
  planWidgetBody,
  routeQuickAction,
  shouldFireHaptic,
  shouldPlaySound,
  widgetRenderFallback,
  widgetShowsAge,
  type QuickActionRoute,
  type WidgetBody,
} from '../platform-widgets'
import {
  FLAP_LIMIT,
  RETRY_POLICIES,
  applyConnectivity,
  classifyFailure,
  connectivityFrom,
  decideRetry,
  type ConnectivityState,
  type FailureInput,
  type NetworkFailureKind,
  type RetryDecision,
} from '../platform-network/network'
import {
  OFFLINE_INDICATOR_DELAY_MS,
  READ_TIMEOUT_MS,
  UPLOAD_TIMEOUT_MS,
  certificatePinningInScope,
  cleartextAllowed,
  meteredTransferMultiplier,
} from '../platform-network'
import {
  DEFAULT_DROP_LIMITS,
  nextPickerFallback,
  parseJsonSafely,
  validateDrop,
  type DroppedItem,
  type PickerMethod,
} from '../platform-files'
import {
  auditCapabilities,
  offlineCapability,
  retriesOnReconnect,
  worksOffline,
} from '../offline/capabilities'
import {
  OFFLINE_TABLE_VERSION,
  everyLimitHasReason,
  helpRows,
  levelLabelKey,
} from '../offlineuse/table'
import { needsRefresh, offlineLabel, staleness, stalenessLabel } from '../offlineuse/stale'
import {
  canIndex,
  indexStateLabel,
  matchesTerms,
  needsRebuild,
  queryTerms,
  type IndexState,
} from '../offlineuse/search'
import {
  canDownloadNow,
  downloadTotals,
  rowActions,
  sortDownloads,
  type DownloadedItem,
} from '../offlineuse/downloads'
import { decideOffline, outboxLabel, shouldAnnounceFailure } from '../offlineuse/errors'
import {
  canSyncNow,
  reconnectOrder,
  reconnectSummary,
  shouldShowSummary,
  type QueuedWork,
} from '../offlineuse/reconnect'
import {
  createOfflineTracker,
  offlineWriteOutcome,
  staleNotice,
  transitionEvent,
} from '../platform/offline-notice'
import { pendingWrites, staleWrites, writeCounts, type QueuedWrite } from '../offline/queue'
import {
  canStartDrain,
  drainProgressText,
  drainSummary,
  IDLE_DRAIN,
  nextBatch,
  type DrainState,
} from '../offline/drain'
import { createTranslator, type Translator } from '../i18n'

/** One statement on the screen: what the rule said, and the fact behind it. */
export interface RuntimeItem {
  /** Stable id, so a screen can key a row and a test can find it. */
  id: string
  title: string
  /** The rule's own answer, in one line. */
  statement: string
  /** The value the answer was computed from, when that helps a person check it. */
  detail?: string
}

export interface RuntimeSection {
  id: string
  title: string
  summary: string
  items: RuntimeItem[]
}

/** What the device reports about itself. Only the device can know these; everything else is derived. */
/** The drain's two lines are catalog copy, so the report hands them a translator, not a locale. */
function drainTranslator(locale: string): Translator {
  // The drain's counts are quantities, so its translator asks for grouping; a reader with no
  // numerals preference would otherwise get them written as String() writes them.
  return createTranslator(locale, undefined, { grouping: true })
}

export interface RuntimeReportInput {
  /** Milliseconds since epoch; the report never reads a clock of its own. */
  nowMs: number
  locale: string
  /** The battery reading, or nulls when the platform will not say. */
  batteryLevel: number | null
  batteryCharging: boolean | null
  batteryThreshold: number
  thermal: ThermalState
  /** The three signals the connectivity rule needs. */
  platformOnline: boolean
  probeReachable: boolean
  apiReachable: boolean
  /** The last failure the client saw, so the report can classify it. */
  lastFailure: FailureInput
  /** The person's settings that the shell rules read. */
  keepAwakeRequested: boolean
  sessionRunning: boolean
  sessionRemainingMs: number
  taskTitle: string | null
  appLocked: boolean
  signedIn: boolean
  installed: boolean
  installHintDismissed: boolean
  /** The home-screen widget snapshot, if one was ever written. */
  widgetSnapshot: WidgetSnapshot | null
  widgetFailures: number
  /** Window placement and the monitors this device reports. */
  windowBounds: BoundsMap
  monitors: readonly Monitor[]
  activeWindowId: string | null
  /** The offline queue this browser holds, so the report states its real counts. */
  queue: readonly QueuedWrite[]
  /** One dropped file the person just handed the app, for the drop rule to answer on. */
  dropped: readonly DroppedItem[]
  /** Which pickers have already failed on this device. */
  failedPickers: readonly PickerMethod[]
  /** A search query typed on the offline screen. */
  offlineQuery: string
  /** The downloaded items the offline screen lists. */
  downloads: readonly DownloadedItem[]
  /** The reconnect work the queue represents. */
  reconnectWork: readonly QueuedWork[]
  queuedBytes: number
  onWifi: boolean
  wifiOnly: boolean
}

const EMPTY_INPUT: Omit<RuntimeReportInput, 'nowMs'> = {
  locale: 'en',
  batteryLevel: null,
  batteryCharging: null,
  batteryThreshold: 15,
  thermal: 'unknown',
  platformOnline: true,
  probeReachable: true,
  apiReachable: true,
  lastFailure: {},
  keepAwakeRequested: false,
  sessionRunning: false,
  sessionRemainingMs: 0,
  taskTitle: null,
  appLocked: false,
  signedIn: true,
  installed: false,
  installHintDismissed: false,
  widgetSnapshot: null,
  widgetFailures: 0,
  windowBounds: {},
  monitors: [{ id: 'primary', primary: true }],
  activeWindowId: 'main',
  queue: [],
  dropped: [],
  failedPickers: [],
  offlineQuery: '',
  downloads: [],
  reconnectWork: [],
  queuedBytes: 0,
  onWifi: true,
  wifiOnly: false,
}

/** The report for a device, with every unstated input defaulted rather than guessed at. */
export function buildRuntimeReport(input: Partial<RuntimeReportInput> = {}): {
  sections: RuntimeSection[]
  connection: ConnectivityState
  input: RuntimeReportInput
} {
  const full: RuntimeReportInput = { ...EMPTY_INPUT, nowMs: Date.now(), ...input }
  const connection = connectivityFrom({
    platformOnline: full.platformOnline,
    probeReachable: full.probeReachable,
    apiReachable: full.apiReachable,
  })
  const sections = [
    deviceSection(full),
    shellSection(full),
    widgetsSection(full),
    filesSection(full),
    networkSection(full, connection),
    offlineSection(full, connection),
    noticesSection(full, connection),
  ]
  return { sections, connection, input: full }
}

function deviceSection(input: RuntimeReportInput): RuntimeSection {
  const battery: BatteryRule = batteryRule(
    { level: input.batteryLevel, charging: input.batteryCharging },
    clampThreshold(input.batteryThreshold),
  )
  const thermal: ThermalRule = thermalRule(input.thermal)
  const keepAwake: KeepAwakeDecision = keepAwakeDecision({
    requested: input.keepAwakeRequested,
    batteryPercent: input.batteryLevel,
    charging: input.batteryCharging ?? false,
  })
  const dim = awakeDimLevel(0, keepAwake.allowed)
  const idle = idlePrompt({
    idleMs: 0,
    focusLock: false,
    snoozedUntilMs: null,
    nowMs: input.nowMs,
  })
  const sensors = idleUsesSensors()

  return {
    id: 'device',
    title: 'Device pressure',
    summary: 'What the app holds back when the battery or the temperature says so.',
    items: [
      {
        id: 'battery',
        title: 'Background work under a low battery',
        statement: battery.reduced
          ? `Paused: ${battery.paused.join(', ')}`
          : `Running: nothing is held back (${battery.reason})`,
        detail: `level ${input.batteryLevel ?? 'unknown'}%, charging ${String(input.batteryCharging)}, threshold ${clampThreshold(input.batteryThreshold)}%`,
      },
      {
        id: 'battery-keeps-working',
        title: 'What keeps working while the battery is low',
        statement: ALWAYS_WORKS.join(', '),
        detail: `reading keeps working: ${String(keepsWorkingWhileLow('reading'))}; a paused job resumes when the charger arrives: ${String(battery.resumable)}`,
      },
      {
        id: 'thermal',
        title: 'Drawing under thermal pressure',
        statement: thermal.simplified
          ? `Simplified rendering${thermal.paused.length > 0 ? `, paused: ${thermal.paused.join(', ')}` : ''}`
          : 'Full rendering',
        detail: `state ${input.thermal}; the reader is told: ${String(thermal.saysSo)}; simplified is required: ${String(needsSimplifiedRender(input.thermal))}`,
      },
      {
        id: 'keep-awake',
        title: 'Keeping the screen awake',
        statement: keepAwake.allowed
          ? 'Allowed'
          : `Refused: ${keepAwake.reason}${keepAwake.messageKey ? ` (${keepAwake.messageKey})` : ''}`,
        detail: `requested ${String(input.keepAwakeRequested)}; dim after a minute of no input: ${dim}`,
      },
      {
        id: 'idle',
        title: 'Offering a pause after idling',
        statement: idle.show ? 'Shown' : 'Not shown',
        detail: `sensors used for idle detection: camera ${String(sensors.camera)}, microphone ${String(sensors.microphone)}`,
      },
    ],
  }
}

function shellSection(input: RuntimeReportInput): RuntimeSection {
  const hint = installHint({
    dismissed: input.installHintDismissed,
    alreadyInstalled: input.installed,
  })
  const update: UpdateDecision = updateDecision({ sessionRunning: input.sessionRunning })
  const tray: TrayModel = trayModel({
    remainingMs: input.sessionRemainingMs,
    taskTitle: input.taskTitle,
    paused: false,
    finishedUnacknowledged: false,
    locale: input.locale,
  })
  const lock: LockSurfaceModel = lockSurfaceModel({
    remainingMs: input.sessionRemainingMs,
    state: input.sessionRunning ? 'running' : 'ended',
    focusLock: false,
    showTask: true,
    taskTitle: input.taskTitle,
    platformAvailable: true,
  })
  const bounds = saveBounds(input.windowBounds, { monitorId: 'primary', width: 800, height: 500 })
  const resolved = resolveBounds(bounds, 'primary', input.monitors)
  const ambient = ambientTargetMonitor(null, input.monitors)
  const owners = timerOwnership(input.activeWindowId ? [input.activeWindowId] : [])
  const mini = miniWindowSize(null)
  const offline = offlineStart({ snapshotAgeMs: input.sessionRunning ? 0 : null })

  return {
    id: 'shell',
    title: 'Shell and windows',
    summary: 'Install, updates, the tray, the lock surface and where a window reopens.',
    items: [
      {
        id: 'install-hint',
        title: 'Install hint',
        statement: hint.show ? 'Shown once, dismissible permanently' : 'Not shown',
        detail: `installed ${String(input.installed)}; dismissed before ${String(input.installHintDismissed)}`,
      },
      {
        id: 'update',
        title: 'A fetched update',
        statement:
          update.apply === 'after-session'
            ? `Applied after the session (${update.messageKey})`
            : `Applied ${update.apply}`,
        detail: `a session is running: ${String(input.sessionRunning)}`,
      },
      {
        id: 'cache',
        title: 'What the shell may cache',
        statement: `app-code cached: ${String(cacheEntryAllowed('app-code'))}; personal content cached: ${String(cacheEntryAllowed('personal-content'))}`,
        detail: 'documents, notes, messages and personal content are never cached',
      },
      {
        id: 'tray',
        title: 'The tray entry',
        statement: `${tray.label}${tray.taskTitle ? ` - ${tray.taskTitle}` : ''}`,
        detail: `actions ${tray.actions.join(', ')}; badge ${String(tray.badge)}`,
      },
      {
        id: 'lock-surface',
        title: 'The lock screen surface',
        statement: lock.visible ? `Visible: ${lock.remainingMs} ms left` : 'Not visible',
        detail: `actions ${lock.actions.join(', ') || 'none'}; outlives the session: ${String(surfaceSurvivesSession())}`,
      },
      {
        id: 'windows',
        title: 'Window placement',
        statement: `Reopens at ${resolved.width}x${resolved.height} on ${resolved.monitorId}`,
        detail: `placement is local only: ${String(placementIsLocal())}; ambient asks which monitor: ${String(ambient.ask)}; mini window floor ${mini.width}x${mini.height}; timer owner ${owners.owner ?? 'none'}`,
      },
      {
        id: 'quit',
        title: 'Quitting mid-session',
        statement: quitNeedsConfirm(input.sessionRunning) ? 'Asks once' : 'Quits without asking',
        detail: `offline start screen: ${offline.screen}, disabled: ${offline.disabledActions.join(', ')}`,
      },
    ],
  }
}

function widgetsSection(input: RuntimeReportInput): RuntimeSection {
  const body: WidgetBody = planWidgetBody(input.signedIn, ['a', 'b', 'c', 'd', 'e'], 'medium')
  const model: WidgetModel = widgetModel(input.widgetSnapshot, 'medium', input.nowMs)
  const snapshotAt = input.widgetSnapshot?.writtenAt ?? input.nowMs
  const fallback = widgetRenderFallback(input.widgetFailures, true)
  const target = widgetStartTarget()
  const routes = QUICK_ACTIONS.map((action) =>
    routeQuickAction(action, {
      signedIn: input.signedIn,
      appLocked: input.appLocked,
      featureAvailable: true,
    }),
  )
  const describe = (route: QuickActionRoute): string =>
    route.kind === 'flow'
      ? `${route.action} opens its flow`
      : route.kind === 'hidden'
        ? 'hidden'
        : `${route.action} goes through ${route.kind}`

  return {
    id: 'widgets',
    title: 'Home screen widgets and haptics',
    summary: 'What the widget would draw, and what a quick action does from outside the app.',
    items: [
      {
        id: 'widget-body',
        title: 'Widget body (medium)',
        statement:
          body.kind === 'due-list'
            ? `${body.itemIds.length} items${body.truncated ? ', truncated' : ''}`
            : body.kind === 'single-item'
              ? 'One item'
              : 'Sign-in prompt',
        detail: `signed in: ${String(input.signedIn)}`,
      },
      {
        id: 'widget-stale',
        title: 'The snapshot the widget shows',
        statement: model.muted
          ? 'Stale: numbers hidden, age shown'
          : `Fresh: ${model.minutes} minutes, ${model.streak} day streak`,
        detail: `stale by the widget rule: ${String(widgetShowsAge(snapshotAt, input.nowMs))}; refresh due on app open: ${String(refreshDue(snapshotAt, input.nowMs, 'app-open'))}; tap opens ${target.screen}`,
      },
      {
        id: 'widget-failure',
        title: 'After repeated widget failures',
        statement: fallback,
        detail: `pauses at ${WIDGET_FAILURE_PAUSE_THRESHOLD} failures in a row; this device has ${input.widgetFailures}`,
      },
      {
        id: 'quick-actions',
        title: 'Quick actions',
        statement: routes.map(describe).join('; '),
        detail: `app locked: ${String(input.appLocked)}`,
      },
      {
        id: 'haptics',
        title: 'Haptics and sound',
        statement: `Fires on a toggle: ${String(shouldFireHaptic('toggle', true))}; intensity ${hapticIntensity()}`,
        detail: `sound plays while the device is muted: ${String(shouldPlaySound(true))}`,
      },
    ],
  }
}

function filesSection(input: RuntimeReportInput): RuntimeSection {
  const verdict = validateDrop(input.dropped, { locked: input.appLocked, readOnly: false })
  const parsed = parseJsonSafely('{"a":1}')
  const nextPicker = nextPickerFallback(input.failedPickers, 'web')

  return {
    id: 'files',
    title: 'Files and drops',
    summary: 'What a drop accepts, and what the app offers when a file picker fails.',
    items: [
      {
        id: 'drop',
        title: 'A dropped file',
        statement: verdict.blocked
          ? `The whole drop is refused: ${verdict.blocked}`
          : `${verdict.accepted.length} accepted, ${verdict.refused.length} refused`,
        detail:
          verdict.refused.length > 0
            ? verdict.refused.map((r) => `${r.name}: ${r.reason}`).join(', ')
            : `limits ${DEFAULT_DROP_LIMITS.maxFiles} files, ${DEFAULT_DROP_LIMITS.maxFileBytes} bytes each`,
      },
      {
        id: 'parse',
        title: 'A JSON file read from disk',
        statement: parsed.ok ? 'Parsed within the bounds' : `Refused: ${parsed.reason}`,
        detail: 'size is checked before parsing, depth and key count after, prototype keys dropped',
      },
      {
        id: 'picker',
        title: 'The file picker',
        statement: nextPicker ? `Next method: ${nextPicker}` : 'No method left',
        detail: `already failed: ${input.failedPickers.join(', ') || 'none'}`,
      },
    ],
  }
}

function networkSection(input: RuntimeReportInput, connection: ConnectivityState): RuntimeSection {
  const kind: NetworkFailureKind = classifyFailure(input.lastFailure)
  const retry: RetryDecision = decideRetry({
    cls: 'read',
    attempt: 0,
    status: input.lastFailure.status,
    failure: kind,
    hasIdempotencyKey: false,
  })
  const flap = applyConnectivity({ stable: 'online', transitions: [] }, connection, input.nowMs)
  const meter = meteredTransferMultiplier(true)

  return {
    id: 'network',
    title: 'Network',
    summary: 'The connection the app believes in, and what it does with a failure.',
    items: [
      {
        id: 'connection',
        title: 'Connection',
        statement: connection,
        detail: `platform says online ${String(input.platformOnline)}; probe reachable ${String(input.probeReachable)}; API reachable ${String(input.apiReachable)}; state held while flapping: ${String(!flap.changed)} (${FLAP_LIMIT} changes a minute)`,
      },
      {
        id: 'last-failure',
        title: 'The last failure',
        statement: `Classified as ${kind}`,
        detail: `from status ${input.lastFailure.status ?? 'none'} and code ${input.lastFailure.code ?? 'none'}`,
      },
      {
        id: 'retry',
        title: 'Retrying a read',
        statement: retry.retry
          ? `Retried after ${retry.delayMs} ms`
          : `Not retried: ${retry.reason}`,
        detail: `budgets: read ${RETRY_POLICIES.read.maxAttempts} attempts, upload ${RETRY_POLICIES.upload.maxAttempts}, background ${RETRY_POLICIES.background.maxAttempts}`,
      },
      {
        id: 'limits',
        title: 'Timeouts and transport',
        statement: `Read ${READ_TIMEOUT_MS} ms, upload ${UPLOAD_TIMEOUT_MS} ms, offline indicator after ${OFFLINE_INDICATOR_DELAY_MS} ms`,
        detail: `cleartext allowed: ${String(cleartextAllowed())}; certificate pinning in scope: ${String(certificatePinningInScope())}; metered transfer multiplier ${meter}`,
      },
    ],
  }
}

function offlineSection(input: RuntimeReportInput, connection: ConnectivityState): RuntimeSection {
  const counts = writeCounts(input.queue)
  const pending = pendingWrites(input.queue)
  const stale = staleWrites(input.queue, input.nowMs)
  const state: DrainState = IDLE_DRAIN
  const drainable = canStartDrain(state, connection, input.queue, true)
  const running: DrainState = {
    running: true,
    paused: false,
    total: pending.length,
    saved: 0,
    failed: 0,
  }
  const batch = nextBatch(input.queue, running, 3)
  const summary = drainSummary({ ...running, running: false }, drainTranslator(input.locale))
  const captureDecision = decideOffline('create')
  const readDecision = decideOffline('read')
  const label = outboxLabel(counts.pending)
  const oldest = staleness(input.queue[0]?.createdAtMs ?? null, input.nowMs)
  const reconnect = reconnectSummary({ sent: pending.length, failed: counts.failed, conflicts: [] })
  const sync = canSyncNow({
    batteryPercent: input.batteryLevel,
    charging: input.batteryCharging ?? false,
    queuedBytes: input.queuedBytes,
  })
  const ordered = reconnectOrder(input.reconnectWork)
  const totals = downloadTotals(input.downloads)
  const sorted = sortDownloads(input.downloads, 'size')
  const download = canDownloadNow({ onWifi: input.onWifi, wifiOnly: input.wifiOnly })
  const terms = queryTerms(input.offlineQuery, (value) => value.toLowerCase())
  const matches = input.queue.filter((write) =>
    matchesTerms(`${write.kind} ${write.itemId} ${write.field ?? ''}`, terms, (value) =>
      value.toLowerCase(),
    ),
  )
  const indexState: IndexState = input.queue.length > 0 ? 'stale' : 'missing'
  const capabilityRows = helpRows()
  const missingReasons = auditCapabilities()

  return {
    id: 'offline',
    title: 'Offline queue and local use',
    summary:
      'What waits on the device, what drains when the connection returns, and what is readable offline.',
    items: [
      {
        id: 'queue',
        title: 'Queued writes',
        statement: `${counts.pending} pending, ${counts.failed} failed`,
        detail: `${label.key} (${label.params.count}); a write with no connection is ${captureDecision.outcome}, a read is ${readDecision.outcome}`,
      },
      {
        id: 'drain',
        title: 'Draining the queue',
        statement: drainable
          ? `Ready: ${batch.length} in the first batch`
          : `Waiting: the connection is ${connection}`,
        detail: `${summary ? summary.text : 'nothing to report yet'}; progress reads ${drainProgressText(running, drainTranslator(input.locale)) || '0 of 0'}`,
      },
      {
        id: 'stale',
        title: 'A write that has waited',
        statement:
          stale.length > 0
            ? `${stale.length} older than a month, kept and reported once`
            : `Oldest write is ${stalenessLabel(oldest).key}`,
        detail: `needs a refresh: ${String(needsRefresh(oldest))}; offline label: ${offlineLabel(connection === 'online')?.key ?? 'none'}`,
      },
      {
        id: 'reconnect',
        title: 'When the connection returns',
        statement: `${ordered.length} items in order: ${ordered.map((work) => work.kind).join(', ') || 'nothing queued'}`,
        detail: `${reconnect.key} (${reconnect.params.sent} sent, ${reconnect.params.failed} failed); shown: ${String(shouldShowSummary(reconnect))}; a large sync may run now: ${String(sync.allowed)}${sync.reasonKey ? ` (${sync.reasonKey})` : ''}`,
      },
      {
        id: 'downloads',
        title: 'Downloaded items',
        statement: `${sorted.length} items, ${totals.bytes} bytes`,
        detail: `a download may start now: ${String(download.allowed)}${download.reasonKey ? ` (${download.reasonKey})` : ''}; row actions: ${rowActions()
          .map((action) => action.id)
          .join(', ')}`,
      },
      {
        id: 'search',
        title: 'Searching what is on the device',
        statement: terms.length === 0 ? 'Type a query' : `${matches.length} queued writes match`,
        detail: `${indexStateLabel(indexState, null).key}; rebuild needed: ${String(needsRebuild(indexState))}; room for one more entry: ${String(canIndex(49_999))}`,
      },
      {
        id: 'capabilities',
        title: 'Offline capability table',
        statement: `${capabilityRows.length} features stated, version ${OFFLINE_TABLE_VERSION}`,
        detail: `${capabilityRows.map((row) => `${row.feature}: ${levelLabelKey(row.level)}`).join(', ')}; every limit states a reason: ${String(everyLimitHasReason())}; capability audit: ${missingReasons.length === 0 ? 'clean' : missingReasons.join(', ')}; library search offline: ${worksOffline('library.search') ? 'usable' : 'blocked'}; import retries on reconnect: ${String(retriesOnReconnect('library.import'))}; unknown feature defaults to ${offlineCapability('nobody.listed.this').level}`,
      },
    ],
  }
}

function noticesSection(input: RuntimeReportInput, connection: ConnectivityState): RuntimeSection {
  const tracker = createOfflineTracker()
  const first = tracker.record(input.nowMs)
  const second = tracker.record(input.nowMs + 10)
  const captureWrite = offlineWriteOutcome('capture')
  const otherWrite = offlineWriteOutcome('other')
  const notice = staleNotice(new Date(input.nowMs).toISOString())
  const event = transitionEvent(false, connection === 'offline')

  return {
    id: 'notices',
    title: 'Notices',
    summary: 'One notice per failure, never a saved write reported as saved.',
    items: [
      {
        id: 'dedupe',
        title: 'A burst of failures',
        statement: `First shows (${first.key}), the next is silent: ${String(!second.show)}`,
        detail: `announced: ${String(first.announce)}; a later failure announces again: ${String(shouldAnnounceFailure(false))}`,
      },
      {
        id: 'write-outcome',
        title: 'A write with no connection',
        statement: `capture queued: ${String(captureWrite.queued)} (${captureWrite.key}); other write saved: ${String(otherWrite.saved)}`,
        detail: `the plain failure key is ${otherWrite.key}`,
      },
      {
        id: 'stale-notice',
        title: 'Cached content',
        statement: `${notice.key}${notice.at ? ` at ${notice.at}` : ''}`,
        detail: `going offline emits ${event ?? 'no event'}`,
      },
    ],
  }
}
