/**
 * AS-BUILT (MKT-903..906): offline update queue, offline integrity checks, offline
 * error states and cache size controls.
 *
 * Owner modules reused, not forked: marketplace/offline.ts owns the browse cache,
 * the install queue and package eviction, so the update queue here schedules in the
 * same shape as installs and the reinstall action queues through enqueueInstall.
 * marketplace/install.ts owns install records and version history. No hashing is
 * re-implemented: hashes arrive already computed from the cached files.
 */
import {
  OFFLINE_CACHE_MAX_BYTES,
  enqueueInstall,
  type EnqueueResult,
  type QueuedInstall,
} from './offline'

/* ------------------------------------------------------------------ *
 * MKT-903 update queue offline
 * ------------------------------------------------------------------ */

export const MAX_QUEUED_UPDATES = 20
/** Rule 2: at most three applies per app open, so a first launch is not slow. */
export const MAX_APPLIES_PER_OPEN = 3

export interface QueuedUpdate {
  themeId: string
  fromVersion: string
  toVersion: string
  /** Rule 3: a major never applies on its own. */
  major: boolean
  queuedAt: string
}

/** The major a listing was published under when the catalog says nothing; 1, as a row defaults to. */
export const FIRST_MAJOR = 1

/**
 * Rule 3: a major version change is the person's decision, so the queue has to be able to see one.
 * `Listing.version` is a counter and says nothing about compatibility, so the comparison is between
 * the listing's own major and the major this device installed.
 */
export function isMajorUpdate(installedMajor: number, targetMajor: number): boolean {
  return targetMajor !== installedMajor
}

/**
 * Build a queue entry with its `major` flag derived, never passed in. Callers hand over the two majors
 * the catalog reports and cannot accidentally mark a major as ordinary (or the reverse).
 */
export function queuedUpdate(input: {
  themeId: string
  fromVersion: string
  toVersion: string
  installedMajor?: number
  targetMajor?: number
  queuedAt: string
}): QueuedUpdate {
  return {
    themeId: input.themeId,
    fromVersion: input.fromVersion,
    toVersion: input.toVersion,
    major: isMajorUpdate(input.installedMajor ?? FIRST_MAJOR, input.targetMajor ?? FIRST_MAJOR),
    queuedAt: input.queuedAt,
  }
}

export interface UpdateQueueResult {
  queue: QueuedUpdate[]
  /** Entries dropped to honour the cap, oldest non-major first (rule 7). */
  dropped: QueuedUpdate[]
}

/** Rules 1 and 7: cap at 20, dropping the oldest non-major entry first. */
export function enqueueUpdate(
  queue: readonly QueuedUpdate[],
  next: QueuedUpdate,
): UpdateQueueResult {
  const sameTarget = queue.filter(
    (item) => !(item.themeId === next.themeId && item.toVersion === next.toVersion),
  )
  const combined = [...sameTarget, next]
  if (combined.length <= MAX_QUEUED_UPDATES) return { queue: combined, dropped: [] }

  const dropped: QueuedUpdate[] = []
  const remaining = [...combined]
  while (remaining.length > MAX_QUEUED_UPDATES) {
    const index = oldestNonMajorIndex(remaining)
    if (index < 0) break
    dropped.push(...remaining.splice(index, 1))
  }
  return { queue: remaining, dropped }
}

function oldestNonMajorIndex(queue: QueuedUpdate[]): number {
  let best = -1
  let bestAt = Number.POSITIVE_INFINITY
  queue.forEach((item, index) => {
    if (item.major) return
    const at = Date.parse(item.queuedAt)
    if (at < bestAt) {
      best = index
      bestAt = at
    }
  })
  return best
}

export interface ApplyPlan {
  /** Rule 2: applied in queue order, at most three per open. */
  apply: QueuedUpdate[]
  /** Rule 3: majors wait for the user. */
  waitingForUser: QueuedUpdate[]
  /** Rule 8: held until the person chooses between their version and the incoming one. */
  waitingForEdits: QueuedUpdate[]
  /** Beyond the per-open budget, or waiting for connectivity. */
  deferred: QueuedUpdate[]
  /** Rule 5: nothing can apply offline, because the package is not fetched. */
  needsConnection: boolean
}

export function updateApplyPlan(
  queue: readonly QueuedUpdate[],
  options: { online: boolean; editedThemeIds?: readonly string[] },
): ApplyPlan {
  const { waitingForPerson, automatic: unedited } = updatesOverEdits(
    queue,
    options.editedThemeIds ?? [],
  )
  const waitingForUser = unedited.filter((item) => item.major)
  const automatic = unedited.filter((item) => !item.major)
  if (!options.online) {
    return {
      apply: [],
      waitingForUser,
      waitingForEdits: waitingForPerson,
      deferred: automatic,
      needsConnection: true,
    }
  }
  return {
    apply: automatic.slice(0, MAX_APPLIES_PER_OPEN),
    waitingForUser,
    waitingForEdits: waitingForPerson,
    deferred: automatic.slice(MAX_APPLIES_PER_OPEN),
    needsConnection: false,
  }
}

/** Rule 4: an update whose target was removed is dropped with a notice. */
export function dropRemovedTargets(
  queue: readonly QueuedUpdate[],
  removedVersions: ReadonlyArray<{ themeId: string; version: string }>,
): { queue: QueuedUpdate[]; notices: string[] } {
  const removed = new Set(removedVersions.map((item) => `${item.themeId}@${item.version}`))
  const kept: QueuedUpdate[] = []
  const notices: string[] = []
  for (const item of queue) {
    if (removed.has(`${item.themeId}@${item.toVersion}`)) {
      notices.push(
        `The update to ${item.toVersion} was dropped because that version is no longer available.`,
      )
      continue
    }
    kept.push(item)
  }
  return { queue: kept, notices }
}

/** Rule 6: a rollback clears any queued update for that theme. */
export function rollbackClearsUpdate(
  queue: readonly QueuedUpdate[],
  themeId: string,
): QueuedUpdate[] {
  return queue.filter((item) => item.themeId !== themeId)
}

/**
 * Rule 8: an update that would land on the person's own edits is never applied for them.
 * They see their version and the incoming one and choose, keeping both is a real choice,
 * and an update they leave alone waits instead of expiring into an overwrite.
 */
export type EditedThemeChoice = 'keep-mine' | 'take-update' | 'keep-both'

/** Rule 8: all three are offered, and none of them is applied without the person. */
export const EDITED_THEME_CHOICES: readonly EditedThemeChoice[] = [
  'keep-mine',
  'take-update',
  'keep-both',
]

export interface EditedUpdateView {
  update: QueuedUpdate
  /** What is installed here now, the person's edits included. */
  localVersion: string
  choices: readonly EditedThemeChoice[]
}

/** Rule 8: the two versions the person is shown, and what they can do with them. */
export function editedUpdateView(update: QueuedUpdate, localVersion: string): EditedUpdateView {
  return { update, localVersion, choices: EDITED_THEME_CHOICES }
}

/** Rule 8: the themes carrying local edits leave the automatic path, whatever their age. */
export function updatesOverEdits(
  queue: readonly QueuedUpdate[],
  editedThemeIds: readonly string[],
): { waitingForPerson: QueuedUpdate[]; automatic: QueuedUpdate[] } {
  const edited = new Set(editedThemeIds)
  return {
    waitingForPerson: queue.filter((item) => edited.has(item.themeId)),
    automatic: queue.filter((item) => !edited.has(item.themeId)),
  }
}

/* ------------------------------------------------------------------ *
 * MKT-904 offline integrity checks
 * ------------------------------------------------------------------ */

export interface FileHash {
  path: string
  hash: string
}

export type IntegrityResult =
  { ok: true } | { ok: false; failedFile: string; expected: string; actual: string }

/**
 * Rule 1: compare the cached files with the install record. Hashes arrive already
 * computed, so this needs no network and no hashing library.
 */
export function verifyIntegrity(
  files: readonly FileHash[],
  record: readonly FileHash[],
): IntegrityResult {
  for (const expected of record) {
    const actual = files.find((file) => file.path === expected.path)
    if (!actual)
      return { ok: false, failedFile: expected.path, expected: expected.hash, actual: 'missing' }
    if (actual.hash !== expected.hash) {
      return { ok: false, failedFile: expected.path, expected: expected.hash, actual: actual.hash }
    }
  }
  return { ok: true }
}

export interface Verifier {
  /** Rule 6: once per session per theme, not on every render. */
  verify(themeId: string, files: readonly FileHash[], record: readonly FileHash[]): IntegrityResult
  /** Rule 2: the active theme at start, any other theme on use. */
  verifiedThisSession(themeId: string): boolean
}

export function createVerifier(): Verifier {
  const results = new Map<string, IntegrityResult>()
  return {
    verify(themeId, files, record) {
      const cached = results.get(themeId)
      if (cached) return cached
      const result = verifyIntegrity(files, record)
      results.set(themeId, result)
      return result
    },
    verifiedThisSession(themeId) {
      return results.has(themeId)
    },
  }
}

export interface ThemeRenderState {
  themeId: string
  renderDisabled: boolean
  recordKept: true
  status: 'ok' | 'needs-reinstall'
  /** Rule 7: the failing file is named locally. */
  failedFile?: string
}

/** Rule 3: a failed check disables rendering, keeps the record, marks needs reinstall. */
export function themeRenderState(themeId: string, result: IntegrityResult): ThemeRenderState {
  if (result.ok) {
    return { themeId, renderDisabled: false, recordKept: true, status: 'ok' }
  }
  return {
    themeId,
    renderDisabled: true,
    recordKept: true,
    status: 'needs-reinstall',
    failedFile: result.failedFile,
  }
}

/**
 * Rule 5: a failed theme never blocks start; the default theme renders instead.
 * Rule 4: reinstall is one action that queues like an install.
 */
export function appStartThemes(input: {
  activeThemeId: string
  activeState: ThemeRenderState
  defaultThemeId: string
}): { renderThemeId: string; fellBack: boolean } {
  if (input.activeState.renderDisabled) {
    return { renderThemeId: input.defaultThemeId, fellBack: true }
  }
  return { renderThemeId: input.activeThemeId, fellBack: false }
}

export function queueReinstall(
  queue: readonly QueuedInstall[],
  input: { themeId: string; version: string; queuedAt: string },
): EnqueueResult {
  return enqueueInstall(queue, input)
}

/* ------------------------------------------------------------------ *
 * MKT-905 offline error states
 * ------------------------------------------------------------------ */

export type OfflineSurface = 'browse' | 'detail' | 'install' | 'search'

export interface OfflineState {
  surface: OfflineSurface
  kind:
    | 'browse-cached'
    | 'browse-empty'
    | 'detail-cached'
    | 'detail-uncached'
    | 'install-queued'
    | 'search-saved'
  headline: string
  /** Rule 6 and 7: what the user can do, and what is never said offline. */
  action: 'retry' | 'queue' | 'none'
  actionEnabled: boolean
}

/** Rule 7: offline is not the same as missing, so this word never appears. */
export const OFFLINE_FORBIDDEN_PHRASE = 'not found'

export function offlineState(input: {
  surface: OfflineSurface
  online: boolean
  hasCache: boolean
  cacheAgeLabel?: string
  themeName?: string
  installPending?: boolean
}): OfflineState {
  if (input.online) {
    return {
      surface: input.surface,
      kind: 'detail-cached',
      headline: '',
      action: 'none',
      actionEnabled: false,
    }
  }
  if (input.surface === 'browse') {
    return input.hasCache
      ? {
          surface: 'browse',
          kind: 'browse-cached',
          headline: `You are offline. Showing saved pages from ${input.cacheAgeLabel ?? 'earlier'}.`,
          action: 'none',
          actionEnabled: false,
        }
      : {
          surface: 'browse',
          kind: 'browse-empty',
          headline: 'You are offline and nothing is saved yet. Retry when you have a connection.',
          action: 'retry',
          actionEnabled: false,
        }
  }
  if (input.surface === 'detail') {
    return input.hasCache
      ? {
          surface: 'detail',
          kind: 'detail-cached',
          headline: 'You are offline. Install needs a connection.',
          action: 'none',
          actionEnabled: false,
        }
      : {
          surface: 'detail',
          kind: 'detail-uncached',
          headline: `${input.themeName ?? 'This theme'}: details need a connection.`,
          action: 'retry',
          actionEnabled: false,
        }
  }
  if (input.surface === 'install') {
    return {
      surface: 'install',
      kind: 'install-queued',
      headline: input.installPending
        ? 'Queued. It will install when you are back online.'
        : 'Installs wait for a connection, so this one was queued.',
      action: 'queue',
      actionEnabled: true,
    }
  }
  return {
    surface: 'search',
    kind: 'search-saved',
    headline: 'Showing saved search results. New results need a connection.',
    action: 'retry',
    actionEnabled: false,
  }
}

/** Rule 7: a guard the UI can run over any offline copy before it ships. */
export function offlineCopyIsSafe(text: string): boolean {
  return !text.toLowerCase().includes(OFFLINE_FORBIDDEN_PHRASE)
}

/* ------------------------------------------------------------------ *
 * MKT-906 cache size controls
 * ------------------------------------------------------------------ */

export type CacheCategory = 'listings' | 'thumbnails' | 'packages' | 'queued-installs'

/** Rule 5: user documents and pages are never counted here. */
export const CACHE_CATEGORIES: readonly CacheCategory[] = [
  'listings',
  'thumbnails',
  'packages',
  'queued-installs',
]

export interface CacheBreakdown {
  category: CacheCategory
  bytes: number
  label: string
}

export function cacheBreakdown(bytes: Partial<Record<CacheCategory, number>>): CacheBreakdown[] {
  return CACHE_CATEGORIES.map((category) => {
    const value = bytes[category] ?? 0
    return { category, bytes: value, label: `${Math.round(value / (1024 * 1024))} MB` }
  })
}

export interface ClearAction {
  category: CacheCategory | 'all'
  explanation: string
  /** Rule 3: clearing packages never uninstalls a theme. */
  uninstallsThemes: boolean
  /** Rule 4: clearing the queue cancels installs, so the count is confirmed first. */
  requiresCountConfirmation: boolean
}

export function clearAction(
  category: CacheCategory | 'all',
  counts: { queuedInstalls: number },
): ClearAction {
  const explanations: Record<CacheCategory | 'all', string> = {
    listings: 'Removes saved listing pages. They download again when you browse online.',
    thumbnails: 'Removes saved preview images. They download again when you browse online.',
    packages: 'Removes the offline copies of theme packages. Your themes stay installed.',
    'queued-installs': `Cancels ${counts.queuedInstalls} queued install${counts.queuedInstalls === 1 ? '' : 's'}.`,
    all: 'Removes every cached copy and cancels queued installs. Installed themes stay installed.',
  }
  return {
    category,
    explanation: explanations[category],
    uninstallsThemes: false,
    requiresCountConfirmation: category === 'queued-installs' || category === 'all',
  }
}

/** Rule 7: storage pressure offers a one click clear of the largest category. */
export function storagePressureNotice(
  breakdown: readonly CacheBreakdown[],
  options: { underPressure: boolean },
): { notice: string; largest: CacheCategory; bytes: number } | null {
  if (!options.underPressure) return null
  const largest = [...breakdown].sort((a, b) => b.bytes - a.bytes)[0]
  if (!largest || largest.bytes === 0) return null
  return {
    notice: `Your device is low on space. Clearing ${largest.category.replace('-', ' ')} frees ${largest.label}.`,
    largest: largest.category,
    bytes: largest.bytes,
  }
}

/** Rule 6: clearing is immediate, so the display is recomputed from the same input. */
export function afterClear(
  bytes: Partial<Record<CacheCategory, number>>,
  category: CacheCategory | 'all',
): Partial<Record<CacheCategory, number>> {
  if (category === 'all') return {}
  const next = { ...bytes }
  delete next[category]
  return next
}

/** Rule 1 and 2: the cap the display is measured against. */
export const CACHE_DISPLAY_CAP_BYTES = OFFLINE_CACHE_MAX_BYTES
