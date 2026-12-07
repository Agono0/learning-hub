'use client'

/**
 * Nearby devices (spec 26-local-sync DISC-031..035): pairing and the trusted device list.
 *
 * Pairing is a two-minute, single-use code. This sheet can show a code for the other device to
 * enter, or take the code the other device shows. The server owns the expiry, the attempt
 * count and the lockout, so the countdown and the remaining-tries text here are display only.
 *
 * The device list carries each pair's local label, its last sync, and revocation. Revoking
 * stops sync and says plainly that already-synced content stays on both devices.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  FailureStreak,
  PAIRING_FAILURE_CODES,
  guidanceFor,
  type PairingFailureCode,
} from '@learning-hub/core/local-sync/pairing-failures'
import {
  failureStageFor,
  isLocalSessionErrorCode,
  type SessionFailureStage,
} from '@learning-hub/core/local-sync/errors'
import type { DailyDeviceRow } from '@learning-hub/core/local-sync/metrics'
import { outcomeForFailure, outcomeForSuccess } from '@learning-hub/core/local-sync/outcome'
import { SyncProgressTracker, type ProgressView } from '@learning-hub/core/local-sync/progress'
import {
  conflictCount,
  conflictExpiresAt,
  listResolvedConflicts,
  restoreConflictSide,
  type ResolvedConflict,
} from '@learning-hub/core/history/conflict'
import { KeyRound, Pencil, Radar, RefreshCw, Trash2 } from 'lucide-react'
import {
  Badge,
  Button,
  Callout,
  EmptyState,
  PageHeader,
  ProgressBar,
  Sheet,
  Skeleton,
  TextField,
} from '@/ui'
import {
  announceServedPort,
  openNativeDiscovery,
  type NativeDiscovery,
} from '@/lib/discovery-bridge'
import { getDeviceIdentity } from '@/lib/device'
import { apiGet, apiSend, HubApiError } from '@/lib/transport'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { useAppFormatters } from '@/lib/format'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l12-device-discovery'
import '@/ui/lane-catalogs/subsets/src-components--l4-sync-collab'
import '@/ui/lane-catalogs/subsets/src-components--l6-ink-S6-H'

export interface PeerRow {
  pairId: string
  deviceId: string
  displayName: string
  alias: string | null
  label: string
  active: boolean
  pairedAt: number
  lastSyncAt: number | null
  /** What the newest exchange with this device did, when one has run (LSYN-037 rule 1). */
  lastSession?: {
    state: 'done' | 'failed'
    endedAt: number
    inserted: number
    updated: number
    tombstoned: number
  } | null
  revokedAt: number | null
  /** How this pair syncs (LSYN-026). */
  syncMode?: 'manual' | 'on_meeting' | 'scheduled'
}

interface PairingSnapshot {
  sessionId: string
  status: 'awaiting_confirm' | 'confirmed' | 'failed'
  code: string | null
  expiresAt: number
  attemptsRemaining: number
  failure: 'expired' | 'locked' | 'mismatch' | null
}

type Translate = (key: string, params?: Record<string, string | number>) => string

/** An active sync session as the session route presents it (LSYN-002 snapshot + peer label). */
export interface SessionView {
  id: string
  pairId: string
  peerLabel: string
  role: 'host' | 'guest'
  transport: string
  state: 'connecting' | 'connected' | 'exchanging' | 'merging' | 'done' | 'failed'
  bytesIn: number
  bytesOut: number
  /** Total bytes for the exchange when the other device has said, so a bar can show a percentage. */
  bytesTotal?: number | null
  startedAt: number
  endedAt: number | null
}

/** A terminal session record; `summary` is present on completed sessions (LSYN-037 rule 1). */
export interface SessionRecordView {
  id: string
  pairId: string
  peerLabel: string
  state: 'done' | 'failed'
  startedAt: number
  endedAt: number
  lastError: { code: string } | null
  summary?: { inserted: number; updated: number; tombstoned: number }
}

/** The poll cadence the two live lists share: fast enough for a live bar, quiet when nothing runs. */
const POLL_INTERVAL_MS = 2000

/**
 * Poll while the document is visible. A hidden tab draws nothing, so the interval stops instead of
 * spending requests on a screen nobody is looking at, and it starts again, with one immediate read,
 * when the tab comes back. That first read sits inside the same guard, so a panel that mounts in a
 * hidden tab waits for the first visible moment rather than polling from behind it.
 */
function useVisiblePoll(poll: () => void | Promise<void>): void {
  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | null = null
    const stop = () => {
      if (timer === null) return
      clearInterval(timer)
      timer = null
    }
    const start = () => {
      if (timer !== null) return
      void poll()
      timer = setInterval(() => void poll(), POLL_INTERVAL_MS)
    }
    const sync = () => {
      if (document.visibilityState === 'hidden') stop()
      else start()
    }
    sync()
    document.addEventListener('visibilitychange', sync)
    return () => {
      document.removeEventListener('visibilitychange', sync)
      stop()
    }
  }, [poll])
}

/**
 * The stage a failure belongs to, in plain words (LSYN-037 rule 2): raw error codes stay out of the
 * UI. The rule itself lives in core (`failureStageFor`), so this sheet and the server cannot drift.
 * A code the module does not know is treated as a transfer failure, which is the default it uses.
 */
function failureStage(code: string): SessionFailureStage {
  return isLocalSessionErrorCode(code) ? failureStageFor(code) : 'transfer'
}

function formatCountdown(msLeft: number): number {
  return Math.max(0, Math.ceil(msLeft / 1000))
}

/** Groups a typed code as XXXX-XXXX while the user types; the server normalizes anyway. */
function formatCodeInput(raw: string): string {
  const cleaned = raw
    .toUpperCase()
    .replace(/[^0-9A-Z]/g, '')
    .slice(0, 8)
  return cleaned.length > 4 ? `${cleaned.slice(0, 4)}-${cleaned.slice(4)}` : cleaned
}

/**
 * A device this one is hosting for (LSYN-019 rule 4): which device and on what port, with the one
 * action that matters, stopping it. Presentational so a render test needs no network.
 */
export function HostingList({
  hosting,
  t,
  onStop,
  busy,
}: {
  hosting: { sessionId: string; peerLabel: string; port: number }[]
  t: Translate
  onStop: (sessionId: string) => void
  busy: boolean
}) {
  if (hosting.length === 0) return null
  return (
    <section className="flex flex-col gap-3" aria-label={t('nearby.hosting.title')}>
      <h2 className="text-sm font-medium text-(--ac-text)">{t('nearby.hosting.title')}</h2>
      {hosting.map((entry) => (
        <div
          key={entry.sessionId}
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-cyan-400/20 bg-cyan-400/5 p-4"
        >
          <p className="text-sm text-(--ac-text)">
            {t('nearby.hosting.line', {
              name: entry.peerLabel,
              port: String(entry.port),
            })}
          </p>
          <Button variant="ghost" disabled={busy} onClick={() => onStop(entry.sessionId)}>
            {t('nearby.hosting.stop')}
          </Button>
        </div>
      ))}
    </section>
  )
}

/**
 * What a finished session says it did, from the same module the server answers with (LSYN-037):
 * a set of message keys and plain counts, so the sheet cannot leak an address or a raw error code.
 */
function outcomeOf(record: SessionRecordView) {
  if (record.state === 'done') {
    return outcomeForSuccess({
      inserted: record.summary?.inserted ?? 0,
      updated: record.summary?.updated ?? 0,
      tombstoned: record.summary?.tombstoned ?? 0,
      cardsToReplay: 0,
      bytesIn: 0,
      bytesOut: 0,
    })
  }
  const code = record.lastError?.code
  return outcomeForFailure(isLocalSessionErrorCode(code) ? code : 'abandoned')
}

/**
 * What the last few exchanges did, read from the stored records (LSYN-002 rule 2). A user who was
 * not watching when a sync finished still sees the outcome here.
 */
export function RecentSyncsList({
  records,
  t,
  formatTime,
}: {
  records: SessionRecordView[]
  t: Translate
  formatTime: (at: number) => string
}) {
  const shown = records.slice(0, 5)
  if (shown.length === 0) return null
  return (
    <section className="flex flex-col gap-3" aria-label={t('nearby.history.title')}>
      <h2 className="text-sm font-medium text-(--ac-text)">{t('nearby.history.title')}</h2>
      <ul className="flex flex-col gap-2">
        {shown.map((record) => {
          const outcome = outcomeOf(record)
          const changes = record.summary
            ? record.summary.inserted + record.summary.updated + record.summary.tombstoned
            : 0
          return (
            <li
              key={record.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-neutral-200 dark:border-(--hub-border) bg-white dark:bg-(--hub-panel) p-3 text-sm"
            >
              <span className="text-(--ac-text)">{record.peerLabel}</span>
              <span className="text-xs text-secondary">
                {record.state === 'done'
                  ? t('nearby.history.done', { count: changes })
                  : `${t('nearby.history.failed')} · ${'stageKey' in outcome ? t(outcome.stageKey) : ''}`}
                {' · '}
                {formatTime(record.endedAt)}
              </span>
              {outcome.kind === 'failure' ? (
                <span className="w-full text-xs text-tertiary">
                  {t(`sync.outcome.retry.${outcome.retry}`)} {t('sync.outcome.retry.manual')}
                </span>
              ) : null}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/**
 * Sync health (LSYN-041): how the exchanges with each device have gone over the last 30 days.
 *
 * A device appears as a slot, never as a name or an address, and the failures are counted by the
 * stage they failed at, which is the difference between "the network is bad" and "the pairing is
 * wrong". The rows come from the session route, which builds them from the sessions that actually
 * finished on this machine.
 */
export function SyncHealthSection({ t }: { t: Translate }) {
  const [rows, setRows] = useState<DailyDeviceRow[] | null>(null)
  const [failure, setFailure] = useState<unknown>(null)

  // The effect reads the loader and nothing else: a retry is a second call to `load`, not a counter
  // the dependency list has to carry. The counter (`attempt`) was a value the effect's body never
  // read, which is exactly what the hook rule reports - the list is what the body reads, not what
  // the component wants to happen.
  const load = useCallback(async () => {
    setFailure(null)
    try {
      const res = await apiGet<{ health?: DailyDeviceRow[] }>('/api/nearby/session')
      setRows(res.health ?? [])
    } catch (err) {
      // A failed read is its own state. `[]` is what a successful read with no rows returns, and
      // the empty sentence would tell the person their devices have never synced when the truth
      // is that this device could not ask.
      setFailure(err)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  return (
    <section className="flex flex-col gap-2" aria-label={t('nearby.health.title')}>
      <h2 className="text-sm font-medium text-(--ac-text)">{t('nearby.health.title')}</h2>
      <p className="text-xs text-tertiary">{t('nearby.health.subtitle')}</p>
      {failure !== null ? (
        <LocalizedLoadFailure
          error={failure}
          what="the sync health for this device"
          onRetry={() => void load()}
        />
      ) : rows === null ? (
        <Skeleton className="h-16 w-full rounded-2xl" />
      ) : rows.length === 0 ? (
        <p className="text-sm text-secondary">{t('nearby.health.empty')}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {rows
            .slice(-7)
            .reverse()
            .map((row) => (
              <li
                key={`${row.day}|${row.device}`}
                className="rounded-2xl border border-neutral-200 dark:border-(--hub-border) bg-white dark:bg-(--hub-panel) p-3 text-xs text-secondary"
              >
                <p>
                  {t('nearby.health.row', {
                    device: row.device,
                    day: row.day,
                    sessions: row.sessions,
                    failed: row.failed,
                  })}
                </p>
                <p className="mt-1 text-tertiary">
                  {t('nearby.health.bytes', { received: row.bytesIn, sent: row.bytesOut })}
                </p>
                {row.failed > 0 ? (
                  <p className="mt-1 text-tertiary">
                    {(['connect', 'authenticate', 'transfer', 'merge'] as const)
                      .filter((stage) => row.failuresByStage[stage] > 0)
                      .map((stage) =>
                        t('nearby.health.stage', {
                          stage: t(`sync.outcome.stage.${stage}`),
                          count: row.failuresByStage[stage],
                        }),
                      )
                      .join(' ')}
                  </p>
                ) : null}
              </li>
            ))}
        </ul>
      )}
    </section>
  )
}

/**
 * The trusted device list, presentational so a render test can cover the states without a
 * network: an active pair with a last sync, one never synced, and a revoked pair.
 */
/**
 * What the sync history costs on this device, and the two things a person can do about it
 * (LSYN-030 retention, folder 41 storage pressure rule 3).
 *
 * It also surfaces a listener that lost its place: trimming can move the stream past a stored
 * cursor, and that is a fact about this device's history the person should see rather than discover
 * at the next sync.
 *
 * Clearing is destructive and looks like a storage setting, so it asks first and says what it will
 * forget: the counts are on screen before anything is deleted, and the confirm is a second,
 * deliberate press.
 */
export function SyncHistorySection({ t }: { t: Translate }) {
  const [storage, setStorage] = useState<{
    events: { count: number }
    sessions: { count: number }
  } | null>(null)
  const [gaps, setGaps] = useState<{ listener: string }[]>([])
  const [attention, setAttention] = useState(0)
  const [preview, setPreview] = useState<{ tables: number; rows: number } | null>(null)
  const [recent, setRecent] = useState(0)
  const [busy, setBusy] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [query, setQuery] = useState('')
  const [found, setFound] = useState<number | null>(null)
  const [failure, setFailure] = useState<{ error: unknown; source: 'search' | 'load'; text?: string } | null>(null)

  const search = useCallback(async (text: string) => {
    const trimmed = text.trim()
    if (trimmed.length === 0) {
      setFound(null)
      return
    }
    try {
      const res = await apiGet<{ matches: unknown[] }>(
        `/api/nearby/history/search?q=${encodeURIComponent(trimmed)}`,
      )
      setFound(res.matches.length)
      // A search that answered clears a search failure. It says nothing about a failed load.
      setFailure((current) => (current?.source === 'search' ? null : current))
    } catch (err) {
      setFound(null)
      setFailure({ error: err, source: 'search', text: trimmed })
    }
  }, [])

  const load = useCallback(async () => {
    setFailure(null)
    try {
      const res = await apiGet<{
        storage: { events: { count: number }; sessions: { count: number } }
        gaps?: { listener: string }[]
        peerHealth?: { attention: string }[]
        activity?: { events: number; sessions: number }[]
      }>('/api/nearby/history')
      setStorage(res.storage ?? null)
      setGaps(res.gaps ?? [])
      setAttention((res.peerHealth ?? []).filter((peer) => peer.attention !== 'none').length)
      setRecent((res.activity ?? []).reduce((sum, day) => sum + day.events + day.sessions, 0))
    } catch (err) {
      setFailure({ error: err, source: 'load' })
    }
    try {
      const res = await apiGet<{ local: { totals: { tables: number; rows: number } } }>(
        '/api/nearby/preview',
      )
      setPreview(res.local.totals)
    } catch (err) {
      setFailure({ error: err, source: 'load' })
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const clear = useCallback(async () => {
    setBusy(true)
    try {
      await apiSend('/api/nearby/history', 'POST', { action: 'clear' })
      await load()
    } catch {
      // The section is informational: a failed clear leaves the numbers as they were.
    } finally {
      setBusy(false)
      setConfirming(false)
    }
  }, [load])

  if (failure?.source === 'load') {
    return (
      <section className="flex flex-col gap-2" aria-label={t('nearby.historyStorage.title')}>
        <h2 className="text-sm font-medium text-(--ac-text)">{t('nearby.historyStorage.title')}</h2>
        <LocalizedLoadFailure
          error={failure.error}
          what="the sync history for this device"
          onRetry={() => void load()}
        />
      </section>
    )
  }
  if (!storage) return null

  return (
    <section className="flex flex-col gap-2" aria-label={t('nearby.historyStorage.title')}>
      <h2 className="text-sm font-medium text-(--ac-text)">{t('nearby.historyStorage.title')}</h2>
      <p className="text-xs text-secondary">
        {t('nearby.historyStorage.line', {
          events: storage.events.count,
          sessions: storage.sessions.count,
        })}
      </p>
      <p className="text-xs text-tertiary">
        {t('nearby.historyStorage.recent', { count: recent, days: 14 })}
      </p>
      {preview ? (
        <p className="text-xs text-tertiary">
          {t('nearby.preview.line', {
            rows: preview.rows,
            tables: preview.tables,
          })}
        </p>
      ) : null}
      {attention > 0 ? (
        <p className="text-xs text-secondary">
          {t('nearby.historyStorage.attention', { count: attention })}
        </p>
      ) : null}
      {gaps.length > 0 ? <Callout tone="warning">{t('nearby.historyStorage.gap')}</Callout> : null}
      <div className="flex flex-wrap items-end gap-2">
        <TextField
          label={t('nearby.historyStorage.search.label')}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') void search(query)
          }}
        />
        <Button variant="ghost" onClick={() => void search(query)}>
          {t('nearby.historyStorage.search.action')}
        </Button>
      </div>
      {failure?.source === 'search' ? (
        <LocalizedLoadFailure
          error={failure.error}
          what="the history search"
          onRetry={() => void search(failure.text ?? query)}
        />
      ) : found !== null ? (
        <p className="text-xs text-secondary">
          {t('nearby.historyStorage.search.found', { count: found })}
        </p>
      ) : null}
      {confirming ? (
        <div className="flex flex-col gap-2 rounded-2xl border border-amber-400/30 bg-amber-400/5 p-3">
          <p className="text-sm font-medium text-(--ac-text)">
            {t('nearby.historyStorage.clear.title')}
          </p>
          <p className="text-xs text-secondary">
            {t('nearby.historyStorage.clear.body', {
              events: storage.events.count,
              sessions: storage.sessions.count,
            })}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button variant="danger" onClick={() => void clear()} disabled={busy}>
              {t('nearby.historyStorage.clear.confirm')}
            </Button>
            <Button variant="ghost" onClick={() => setConfirming(false)} disabled={busy}>
              {t('nearby.historyStorage.clear.cancel')}
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          <Button variant="ghost" onClick={() => setConfirming(true)} disabled={busy}>
            {t('nearby.historyStorage.clear')}
          </Button>
        </div>
      )}
    </section>
  )
}

/** One row of /api/nearby/conflicts: what disagreed, both values, and how it ended. */
interface ConflictRow {
  id: string
  subjectTable: string
  field: string
  winner: string
  localValue: string | null
  remoteValue: string | null
  createdAt: number
  resolvedAt: number | null
  resolution: string | null
}

/**
 * Conflicts a merge surfaced, and how to settle one (LSYN-033).
 *
 * The record is the point: a toast told whoever happened to be looking, and the losing value was
 * gone with it. Here the person can see which table and fields disagreed, which side the merge took,
 * and choose which side to keep.
 */
export function ConflictsSection({
  t,
  formatTime,
}: {
  t: Translate
  formatTime: (at: number) => string
}) {
  const [rows, setRows] = useState<ConflictRow[]>([])
  const [busy, setBusy] = useState<string | null>(null)
  // A refused or broken read is not the same state as a successful empty one (#2995).
  const [failure, setFailure] = useState<unknown>(null)

  const load = useCallback(async () => {
    try {
      const res = await apiGet<{ conflicts: ConflictRow[] }>('/api/nearby/conflicts?all=1')
      setRows(res.conflicts ?? [])
      setFailure(null)
    } catch (e) {
      setRows([])
      setFailure(e)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const resolve = useCallback(
    async (id: string, resolution: 'keep_local' | 'keep_remote' | 'kept_both') => {
      setBusy(id)
      try {
        await apiSend('/api/nearby/conflicts', 'POST', { id, resolution })
        await load()
      } catch {
        // Leaving the row in place is the honest outcome: it is still unsettled.
      } finally {
        setBusy(null)
      }
    },
    [load],
  )

  if (failure !== null) {
    return (
      <LocalizedLoadFailure
        error={failure}
        what="the nearby conflict list"
        onRetry={() => void load()}
      />
    )
  }

  if (rows.length === 0) return null

  const now = Date.now()
  const unsettled = rows.filter((row) => row.resolvedAt === null)
  const settled = rows
    .filter((row) => row.resolvedAt !== null)
    .map((row): ResolvedConflict<{ value: string | null }> => ({
      id: row.id,
      recordKey: `${row.subjectTable}:${row.field}`,
      resolvedAt: row.resolvedAt ?? row.createdAt,
      local: { value: row.localValue },
      remote: { value: row.remoteValue },
      winner: row.winner === 'remote' ? 'remote' : 'local',
    }))
  // The 14-day rule is core's (VRS-005): a settled conflict keeps both sides for fourteen days and
  // is listed newest first, so what this sheet shows and what a restore can reach are one rule.
  const kept = listResolvedConflicts(settled, now)

  return (
    <section className="flex flex-col gap-2" aria-label={t('nearby.conflicts.title')}>
      <h2 className="text-sm font-medium text-(--ac-text)">{t('nearby.conflicts.title')}</h2>
      <p className="text-xs text-tertiary">
        {t('nearby.conflicts.count', { count: conflictCount(settled, now) })}
      </p>
      <ul className="flex flex-col gap-2">
        {unsettled.slice(0, 5).map((conflict) => (
          <li
            key={conflict.id}
            className="rounded-2xl border border-neutral-200 dark:border-(--hub-border) bg-white dark:bg-(--hub-panel) p-3 text-xs text-secondary"
          >
            <p>
              {t('nearby.conflicts.line', {
                table: conflict.subjectTable,
                field: conflict.field,
                time: formatTime(conflict.createdAt),
              })}
            </p>
            <div className="mt-2 grid gap-1">
              <p>
                <span className="text-tertiary">{t('nearby.conflicts.local')}: </span>
                <bdi dir="auto">{conflict.localValue ?? '—'}</bdi>
              </p>
              <p>
                <span className="text-tertiary">{t('nearby.conflicts.remote')}: </span>
                <bdi dir="auto">{conflict.remoteValue ?? '—'}</bdi>
              </p>
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              <Button
                variant="ghost"
                disabled={busy === conflict.id}
                onClick={() => void resolve(conflict.id, 'keep_local')}
              >
                {t('nearby.conflicts.keepLocal')}
              </Button>
              <Button
                variant="ghost"
                disabled={busy === conflict.id}
                onClick={() => void resolve(conflict.id, 'keep_remote')}
              >
                {t('nearby.conflicts.keepRemote')}
              </Button>
              <Button
                variant="ghost"
                disabled={busy === conflict.id}
                onClick={() => void resolve(conflict.id, 'kept_both')}
              >
                {t('nearby.conflicts.keepBoth')}
              </Button>
            </div>
          </li>
        ))}
        {kept.map((conflict) => {
          const localSide = restoreConflictSide(settled, conflict.id, 'local', now)
          const remoteSide = restoreConflictSide(settled, conflict.id, 'remote', now)
          return (
            <li
              key={conflict.id}
              className="rounded-2xl border border-neutral-200 dark:border-(--hub-border) bg-white dark:bg-(--hub-panel) p-3 text-xs text-secondary"
            >
              <p>{conflict.recordKey}</p>
              <p className="mt-1">
                {conflict.winner === 'local'
                  ? t('nearby.conflicts.winner.local')
                  : t('nearby.conflicts.winner.remote')}
              </p>
              <div className="mt-2 grid gap-1">
                <p>
                  <span className="text-tertiary">{t('nearby.conflicts.local')}: </span>
                  <bdi dir="auto">{conflict.local.value ?? '—'}</bdi>
                </p>
                <p>
                  <span className="text-tertiary">{t('nearby.conflicts.remote')}: </span>
                  <bdi dir="auto">{conflict.remote.value ?? '—'}</bdi>
                </p>
              </div>
              <p className="mt-2 text-tertiary">
                {t('nearby.conflicts.bothSides', { date: formatTime(conflictExpiresAt(conflict)) })}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Button
                  variant="ghost"
                  disabled={busy === conflict.id || !localSide.ok}
                  onClick={() => void resolve(conflict.id, 'keep_local')}
                >
                  {t('nearby.conflicts.restore.local')}
                </Button>
                <Button
                  variant="ghost"
                  disabled={busy === conflict.id || !remoteSide.ok}
                  onClick={() => void resolve(conflict.id, 'keep_remote')}
                >
                  {t('nearby.conflicts.restore.remote')}
                </Button>
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export function TrustedDevicesList({
  peers,
  t,
  formatTime,
  onRename,
  onRevoke,
  onSync,
  onSetSyncMode,
  hostedPairIds,
  onJoin,
}: {
  peers: PeerRow[]
  t: Translate
  formatTime: (at: number) => string
  onRename: (peer: PeerRow, alias: string) => void
  onRevoke: (peer: PeerRow) => void
  onSync: (peer: PeerRow) => void
  onSetSyncMode?: (peer: PeerRow, mode: NonNullable<PeerRow['syncMode']>) => void
  /** Paired devices that are announcing a hosted session on this network right now. */
  hostedPairIds?: ReadonlySet<string>
  onJoin?: (peer: PeerRow) => void
}) {
  const [editing, setEditing] = useState<string | null>(null)
  const [draft, setDraft] = useState('')

  if (peers.length === 0) {
    return (
      <EmptyState title={t('nearby.devices.empty.title')}>
        {t('nearby.devices.empty.body')}
      </EmptyState>
    )
  }

  return (
    <ul className="flex flex-col gap-2">
      {peers.map((peer) => {
        const isEditing = editing === peer.pairId
        return (
          <li
            key={peer.pairId}
            className="rounded-2xl border border-neutral-200 dark:border-(--hub-border) bg-white dark:bg-(--hub-panel) p-4 backdrop-blur"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="flex items-center gap-2 text-sm font-medium text-(--ac-text)">
                  <Radar className="h-4 w-4 text-secondary" aria-hidden />
                  <span className="truncate">{peer.label}</span>
                  {peer.active ? null : <Badge>{t('nearby.devices.revoked')}</Badge>}
                </p>
                <p className="mt-1 text-xs text-secondary">
                  {peer.active
                    ? peer.lastSyncAt === null
                      ? t('nearby.devices.neverSynced')
                      : `${t('nearby.devices.lastSync', { time: formatTime(peer.lastSyncAt) })}${
                          peer.lastSession && peer.lastSession.state === 'done'
                            ? ` · ${t('nearby.devices.lastResult', {
                                count:
                                  peer.lastSession.inserted +
                                  peer.lastSession.updated +
                                  peer.lastSession.tombstoned,
                              })}`
                            : ''
                        }`
                    : t('nearby.devices.revoked')}
                </p>
                {peer.active ? (
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <span className="text-xs text-tertiary">
                      {t('nearby.devices.syncMode', {
                        mode: t(`nearby.devices.mode.${peer.syncMode ?? 'manual'}`),
                      })}
                    </span>
                    {onSetSyncMode
                      ? (['manual', 'on_meeting', 'scheduled'] as const)
                          .filter((mode) => mode !== (peer.syncMode ?? 'manual'))
                          .map((mode) => (
                            <button
                              key={mode}
                              type="button"
                              onClick={() => onSetSyncMode(peer, mode)}
                              className="rounded-full border border-neutral-200 dark:border-(--hub-border) px-2 py-0.5 text-xs text-secondary hover:bg-(--ac-soft)"
                            >
                              {t(`nearby.devices.mode.${mode}`)}
                            </button>
                          ))
                      : null}
                  </div>
                ) : null}
              </div>
              <div className="flex items-center gap-2">
                {peer.active ? (
                  <>
                    {onJoin && hostedPairIds?.has(peer.pairId) ? (
                      <Button onClick={() => onJoin(peer)}>{t('nearby.session.join')}</Button>
                    ) : null}
                    <Button variant="ghost" onClick={() => onSync(peer)}>
                      <RefreshCw className="h-4 w-4" aria-hidden />
                      <span className="sr-only">{t('nearby.session.start')}</span>
                    </Button>
                    <Button
                      variant="ghost"
                      onClick={() => {
                        setEditing(isEditing ? null : peer.pairId)
                        setDraft(peer.alias ?? '')
                      }}
                    >
                      <Pencil className="h-4 w-4" aria-hidden />
                      <span className="sr-only">{t('nearby.devices.rename')}</span>
                    </Button>
                    <Button variant="ghost" onClick={() => onRevoke(peer)}>
                      <Trash2 className="h-4 w-4" aria-hidden />
                      <span className="sr-only">{t('nearby.devices.revoke')}</span>
                    </Button>
                  </>
                ) : null}
              </div>
            </div>

            {isEditing ? (
              <div className="mt-3 flex flex-wrap items-end gap-2">
                <TextField
                  label={t('nearby.devices.rename.label')}
                  value={draft}
                  maxLength={80}
                  onChange={(event) => setDraft(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      onRename(peer, draft)
                      setEditing(null)
                    }
                    if (event.key === 'Escape') setEditing(null)
                  }}
                />
                <Button
                  onClick={() => {
                    onRename(peer, draft)
                    setEditing(null)
                  }}
                >
                  {t('nearby.devices.rename.save')}
                </Button>
                <Button variant="ghost" onClick={() => setEditing(null)}>
                  {t('nearby.devices.rename.cancel')}
                </Button>
              </div>
            ) : null}
          </li>
        )
      })}
    </ul>
  )
}

/**
 * One running session (LSYN-036): the peer, its state and the transferred bytes, with a
 * cancel that is always available. Presentational so a render test covers every state.
 */
export function SyncSessionCard({
  session,
  t,
  formatNumber,
  onCancel,
  busy,
}: {
  session: SessionView
  t: Translate
  formatNumber: (value: number) => string
  onCancel: () => void
  busy: boolean
}) {
  // The indicator is a small state machine in core (LSYN-036): a percentage when the other device
  // has said how much is coming, "working" when it has not, and a stall warning after 30 seconds
  // without a byte. The card only feeds it the clock and the bytes.
  const tracker = useRef<SyncProgressTracker | null>(null)
  if (tracker.current === null) tracker.current = new SyncProgressTracker()
  const progress = tracker.current
  const startedFor = useRef<string | null>(null)

  useEffect(() => {
    if (startedFor.current === session.id) return
    startedFor.current = session.id
    progress.start(session.startedAt)
  }, [progress, session.id, session.startedAt])

  useEffect(() => {
    progress.sample({
      at: Date.now(),
      bytesIn: session.bytesIn,
      bytesOut: session.bytesOut,
      bytesTotal: session.bytesTotal ?? null,
    })
  }, [progress, session.bytesIn, session.bytesOut, session.bytesTotal])

  useEffect(() => {
    if (session.state === 'done' || session.state === 'failed') {
      progress.finish(session.endedAt ?? Date.now(), session.state)
    }
  }, [progress, session.endedAt, session.state])

  const view: ProgressView = progress.view(Date.now())

  return (
    <div
      className="rounded-2xl border border-neutral-200 dark:border-(--hub-border) bg-white dark:bg-(--hub-panel) p-4 backdrop-blur"
      aria-live="polite"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-sm font-medium text-(--ac-text)">
            <RefreshCw className="h-4 w-4 animate-spin text-secondary" aria-hidden />
            <span className="truncate">{session.peerLabel}</span>
          </p>
          <p className="mt-1 text-xs text-secondary">
            {t(`nearby.session.state.${session.state}`)}
            {' · '}
            {t('nearby.session.received', { bytes: formatNumber(session.bytesIn) })}
            {' · '}
            {t('nearby.session.sent', { bytes: formatNumber(session.bytesOut) })}
          </p>
        </div>
        <Button variant="ghost" onClick={onCancel} disabled={busy}>
          {t('nearby.session.cancel')}
        </Button>
      </div>
      {view.percent !== null ? (
        <div className="mt-3">
          <ProgressBar percent={view.percent} label={t('nearby.session.active.title')} />
          <p className="mt-1 text-xs text-secondary">
            {t('nearby.sync.percent', {
              percent: formatNumber(view.percent),
              size: formatNumber(
                Math.max(session.bytesIn + session.bytesOut, session.bytesTotal ?? 0),
              ),
            })}
          </p>
        </div>
      ) : (
        <p className="mt-3 text-xs text-secondary">{t('nearby.sync.working')}</p>
      )}
      {view.stalled ? (
        <p className="mt-1 text-xs text-amber-300" role="status">
          {t('nearby.sync.stalled')}
        </p>
      ) : null}
    </div>
  )
}

/**
 * A pairing failure, said the way the catalogue says it (DISC-036).
 *
 * The copy comes from the failure code, the next action from its guidance, and the third
 * failure in a row adds the troubleshooting line instead of a bare retry. Nothing here invents
 * a hint: a failure whose guidance withholds one (a crypto failure) shows the copy alone, and
 * only a failure that has a fallback suggests one.
 */
export function PairingFailureNotice({
  failure,
  attemptsRemaining,
  showHelp,
  t,
}: {
  failure: PairingFailureCode
  attemptsRemaining: number
  showHelp: boolean
  t: Translate
}) {
  const guidance = guidanceFor(failure)
  return (
    <div className="space-y-1">
      <Callout tone="danger">
        {failure === 'mismatch'
          ? `${t(guidance.copyKey)} ${t('nearby.pair.mismatch', { n: attemptsRemaining })}`
          : t(guidance.copyKey)}
      </Callout>
      {guidance.offerRetryHint && guidance.retry !== 'none' ? (
        <p className="text-sm text-tertiary">
          {t(guidance.retry === 'same_code' ? 'pairing.retry.sameCode' : 'pairing.retry.newCode')}
        </p>
      ) : null}
      {guidance.fallback === 'qr' ? (
        <p className="text-sm text-tertiary">{t('pairing.fallback.qr')}</p>
      ) : null}
      {showHelp ? <p className="text-sm text-secondary">{t('pairing.failed.help')}</p> : null}
    </div>
  )
}

export function NearbyPanel({ locale }: { locale?: string }) {
  const formatters = useAppFormatters()
  const activeLocale = locale ?? formatters.locale
  const { t } = useAppTranslator(activeLocale)

  const [peers, setPeers] = useState<PeerRow[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [sheet, setSheet] = useState<'closed' | 'choose' | 'show' | 'enter'>('closed')
  const [session, setSession] = useState<PairingSnapshot | null>(null)
  const [pairError, setPairError] = useState<string | null>(null)
  const [pairFailure, setPairFailure] = useState<{
    reason: PairingFailureCode
    attemptsRemaining: number
    showHelp: boolean
  } | null>(null)
  /** Consecutive pairing failures, so the third one offers help instead of another retry. */
  const failureStreak = useRef(new FailureStreak())
  // The failure card and the streak behind it belong to the attempt that made them, so every way
  // out of an attempt drops both: a cancel that left them behind made the next attempt open on a
  // verdict it never earned.
  const clearPairFailure = useCallback(() => {
    failureStreak.current.reset()
    setPairFailure(null)
  }, [])
  const [pairNotice, setPairNotice] = useState<string | null>(null)
  const [now, setNow] = useState(() => Date.now())
  const [code, setCode] = useState('')
  const [peerName, setPeerName] = useState('')
  const [peerDeviceId, setPeerDeviceId] = useState('')
  const [busy, setBusy] = useState(false)
  const [revoking, setRevoking] = useState<PeerRow | null>(null)
  const [activeSessions, setActiveSessions] = useState<SessionView[]>([])
  const [sessionNotice, setSessionNotice] = useState<{
    tone: 'success' | 'danger' | 'cyan'
    text: string
  } | null>(null)
  const [syncBusy, setSyncBusy] = useState(false)
  const [records, setRecords] = useState<SessionRecordView[]>([])
  const [hosting, setHosting] = useState<{ sessionId: string; peerLabel: string; port: number }[]>(
    [],
  )
  // Records already known to the UI, so a finished session notifies exactly once. The first
  // poll seeds the set silently: history from before this page loaded is not news.
  const seenRecords = useRef<Set<string> | null>(null)

  const loadPeers = useCallback(() => {
    apiGet<{ peers: PeerRow[] }>('/api/nearby/peers')
      .then((res) => {
        setPeers(res.peers)
        setFailed(false)
      })
      .catch(() => setFailed(true))
  }, [])

  useEffect(() => {
    loadPeers()
  }, [loadPeers])

  // A device that fell behind the nearby stream has missed changes from another device, and
  // nothing else on this screen would say so. The route reports the gap; the panel says it in the
  // reader's language rather than naming cursors.
  //
  // The same answer says how much history is still waiting: a listener that is behind but not lost
  // has nothing to warn about, and it must not look like a listener with nothing to do either.
  const [heldStream, setHeldStream] = useState<{
    gap: string | null
    stillHeld: number
  } | null>(null)
  const [heldBusy, setHeldBusy] = useState(false)
  const loadHeld = useCallback(() => {
    setHeldBusy(true)
    return (
      apiGet<{ heldStream?: { gap: string | null; stillHeld: number } }>(
        '/api/nearby/events?limit=1',
      )
        .then((res) => {
          setHeldStream({
            gap: res.heldStream?.gap ?? null,
            stillHeld: res.heldStream?.stillHeld ?? 0,
          })
        })
        // A failed poll keeps the last view: what was last known stays on screen rather than
        // flickering away because one request did not land.
        .catch(() => undefined)
        .finally(() => setHeldBusy(false))
    )
  }, [])
  useVisiblePoll(loadHeld)

  const loadSessions = useCallback(() => {
    apiGet<{
      sessions: SessionView[]
      records: SessionRecordView[]
      hosting?: { sessionId: string; peerLabel: string; port: number }[]
    }>('/api/nearby/session')
      .then((res) => {
        setActiveSessions(res.sessions)
        setRecords(res.records)
        setHosting(res.hosting ?? [])
        const seen = seenRecords.current
        if (seen === null) {
          seenRecords.current = new Set(res.records.map((record) => record.id))
          return
        }
        for (const record of res.records) {
          if (seen.has(record.id)) continue
          seen.add(record.id)
          const name = record.peerLabel
          if (record.state === 'done') {
            const merged = record.summary
              ? record.summary.inserted + record.summary.updated + record.summary.tombstoned
              : 0
            // LSYN-037 rule 1: a zero-change session stays silent.
            if (merged === 0) continue
            const seconds = Math.max(1, Math.round((record.endedAt - record.startedAt) / 1000))
            setSessionNotice({
              tone: 'success',
              text: t('nearby.session.done', {
                name,
                duration: t('nearby.session.duration', {
                  seconds: formatters.number(seconds),
                }),
                changes: formatters.number(merged),
              }),
            })
          } else if (record.lastError?.code === 'cancelled') {
            setSessionNotice({ tone: 'cyan', text: t('nearby.session.cancelled', { name }) })
          } else {
            const stage = failureStage(record.lastError?.code ?? '')
            setSessionNotice({
              tone: 'danger',
              text: t(
                stage === 'merge' ? 'nearby.session.failedNoRetry' : 'nearby.session.failedRetry',
                { name, stage: t(`nearby.session.stage.${stage}`) },
              ),
            })
          }
        }
      })
      .catch(() => undefined)
  }, [t, formatters])

  // Session progress is poll-based: fast enough for a live bar, quiet when nothing runs.
  useVisiblePoll(loadSessions)

  // Read-only discovery: which paired devices are announcing a hosted session right now. The
  // shell owns the socket; off the desktop build there is no bridge and no Join button appears.
  const [hostedAddresses, setHostedAddresses] = useState<
    Record<string, { host: string; port: number }>
  >({})
  useEffect(() => {
    let opened: NativeDiscovery | null = null
    let cancelled = false
    let timer: ReturnType<typeof setInterval> | null = null
    const identity = getDeviceIdentity()
    openNativeDiscovery(
      {
        instanceName: identity.name,
        port: 0,
        hostName: `${identity.name}.local.`,
        addresses: [],
        txt: { version: 1, capabilities: ['lan'], deviceId: identity.deviceId },
      },
      identity.deviceId,
    )
      .then((bridge) => {
        if (!bridge) return
        if (cancelled) {
          void bridge.close()
          return
        }
        opened = bridge
        const live = bridge.controller
        const refresh = () => {
          const next: Record<string, { host: string; port: number }> = {}
          for (const found of live.peers) {
            if (found.state === 'lost' || !found.deviceId || !found.port) continue
            // An announcement has no A record, so the host is the datagram's source address.
            const host = bridge.sourceOf(found.instanceName)
            if (!host) continue
            next[found.deviceId] = { host, port: found.port }
          }
          setHostedAddresses(next)
        }
        live.onEvent(() => refresh())
        live.start('continuous')
        timer = setInterval(() => live.pump(), 1000)
        refresh()
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
      if (timer) clearInterval(timer)
      if (opened) void opened.close()
    }
  }, [])

  const hostedPairIds = useMemo(() => {
    const ids = new Set<string>()
    for (const peer of peers ?? []) {
      if (peer.active && hostedAddresses[peer.deviceId]) ids.add(peer.pairId)
    }
    return ids
  }, [peers, hostedAddresses])

  /** The guest side: dial the session a paired device is hosting, with the address discovery gave. */
  const joinSession = useCallback(
    async (peer: PeerRow) => {
      const address = hostedAddresses[peer.deviceId]
      if (!address) return
      setSyncBusy(true)
      setSessionNotice(null)
      try {
        const started = await apiSend<{
          queued?: boolean
          position?: number | null
          session?: { id: string } | null
        }>('/api/nearby/session', 'POST', {
          action: 'start',
          pairId: peer.pairId,
          role: 'guest',
          manual: true,
        })
        if (started.queued || !started.session) {
          setSessionNotice({
            tone: 'cyan',
            text: t('nearby.session.queued', { name: peer.label, n: started.position ?? 1 }),
          })
          return
        }
        const result = await apiSend<{
          ok: boolean
          counts?: { inserted: number; updated: number }
          resumedChunks?: number
          error?: { code: string } | null
        }>('/api/nearby/session', 'POST', {
          action: 'run',
          sessionId: started.session.id,
          host: address.host,
          port: address.port,
        })
        if (result.ok) {
          const resumed = result.resumedChunks ?? 0
          const counts = {
            inserted: String(result.counts?.inserted ?? 0),
            updated: String(result.counts?.updated ?? 0),
          }
          setSessionNotice({
            tone: 'success',
            text:
              resumed > 0
                ? t('nearby.sync.resumed', { count: resumed, ...counts })
                : t('nearby.sync.done', counts),
          })
        } else {
          setSessionNotice({ tone: 'danger', text: t('nearby.sync.failed') })
        }
      } catch (err) {
        if (err instanceof HubApiError && err.code === 'pair_key_unavailable') {
          setSessionNotice({ tone: 'danger', text: t('nearby.sync.noKey') })
        } else if (err instanceof HubApiError && err.code === 'version_mismatch') {
          setSessionNotice({ tone: 'danger', text: t('nearby.sync.versionMismatch') })
        } else if (err instanceof HubApiError && err.code === 'peer_address_unknown') {
          setSessionNotice({ tone: 'danger', text: t('nearby.sync.noAddress') })
        } else if (err instanceof HubApiError && err.status === 409) {
          setSessionNotice({
            tone: 'cyan',
            text: t('nearby.session.alreadyActive', { name: peer.label }),
          })
        } else {
          setSessionNotice({ tone: 'danger', text: t('nearby.sync.unreachable') })
        }
      } finally {
        setSyncBusy(false)
        loadSessions()
        loadPeers()
      }
    },
    [hostedAddresses, t, loadSessions, loadPeers],
  )

  const startSync = useCallback(
    async (peer: PeerRow) => {
      setSyncBusy(true)
      setSessionNotice(null)
      try {
        const res = await apiSend<{
          queued?: boolean
          position?: number | null
          session?: { id: string; role: 'host' | 'guest' } | null
        }>('/api/nearby/session', 'POST', { action: 'start', pairId: peer.pairId, manual: true })
        if (res.queued) {
          // A slot is busy: the server took a place in the queue and starts it when one frees.
          setSessionNotice({
            tone: 'cyan',
            text: t('nearby.session.queued', { name: peer.label, n: res.position ?? 1 }),
          })
        } else if (res.session && res.session.role === 'host') {
          // The presser hosts and waits: bind a listener for the admitted session, then tell the
          // network which port it is on so the other device can dial it as the guest.
          const served = await apiSend<{ port: number }>('/api/nearby/session', 'POST', {
            action: 'serve',
            sessionId: res.session.id,
          })
          const announced = await announceServedPort(served.port)
          setSessionNotice({
            tone: 'cyan',
            text: t(announced ? 'nearby.session.hosting' : 'nearby.session.hostingNoAnnounce', {
              name: peer.label,
            }),
          })
        }
        loadSessions()
      } catch (err) {
        if (err instanceof HubApiError && err.status === 409) {
          setSessionNotice({
            tone: 'cyan',
            text: t('nearby.session.alreadyActive', { name: peer.label }),
          })
        } else if (err instanceof HubApiError && err.status === 429) {
          setSessionNotice({
            tone: 'danger',
            text: t('nearby.session.limited', { name: peer.label }),
          })
        } else {
          setSessionNotice({ tone: 'danger', text: t('nearby.session.startError') })
        }
      } finally {
        setSyncBusy(false)
      }
    },
    [t, loadSessions],
  )

  const stopHosting = useCallback(
    async (sessionId: string) => {
      setSyncBusy(true)
      try {
        await apiSend('/api/nearby/session', 'POST', { action: 'cancel', sessionId })
        loadSessions()
      } catch {
        setSessionNotice({ tone: 'danger', text: t('nearby.session.error') })
      } finally {
        setSyncBusy(false)
      }
    },
    [t, loadSessions],
  )

  const cancelSync = useCallback(
    async (session: SessionView) => {
      setSyncBusy(true)
      try {
        await apiSend('/api/nearby/session', 'POST', {
          action: 'cancel',
          sessionId: session.id,
        })
        loadSessions()
      } catch {
        setSessionNotice({ tone: 'danger', text: t('nearby.session.error') })
      } finally {
        setSyncBusy(false)
      }
    },
    [t, loadSessions],
  )

  // Countdown ticks only while a code is on screen.
  useEffect(() => {
    if (sheet !== 'show') return
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [sheet])

  const startShowing = useCallback(async () => {
    setBusy(true)
    setPairError(null)
    try {
      const res = await apiSend<{ session: PairingSnapshot }>('/api/nearby/pairing', 'POST', {
        action: 'start',
      })
      setSession(res.session)
      setNow(Date.now())
      setSheet('show')
    } catch {
      setPairError(t('nearby.pair.error'))
    } finally {
      setBusy(false)
    }
  }, [t])

  const cancelSession = useCallback(async () => {
    // Closing the sheet is how a person cancels, so a cancel that never reached the server must not
    // be drawn as done: the session stays on screen, the failure is reported, and they can try
    // again. `confirmCode` below handles the same endpoint the same way.
    if (!session) {
      setPairError(null)
      clearPairFailure()
      setSheet('closed')
      return
    }
    try {
      await apiSend('/api/nearby/pairing', 'POST', {
        action: 'cancel',
        sessionId: session.sessionId,
      })
    } catch (err) {
      const detail =
        err instanceof HubApiError && err.detail && typeof err.detail === 'object'
          ? (err.detail as { session?: PairingSnapshot })
          : null
      // The server hands back the session it kept, so the countdown keeps running on the truth.
      if (detail?.session) setSession(detail.session)
      setPairError(t('nearby.pair.error'))
      return
    }
    setSession(null)
    setPairError(null)
    clearPairFailure()
    setSheet('closed')
  }, [session, t, clearPairFailure])

  const confirmCode = useCallback(async () => {
    if (!session) return
    setBusy(true)
    setPairError(null)
    try {
      await apiSend('/api/nearby/pairing', 'POST', {
        action: 'confirm',
        sessionId: session.sessionId,
        code,
        peerDeviceId,
        peerName,
      })
      failureStreak.current.reset()
      setPairFailure(null)
      setPairNotice(t('nearby.pair.confirmed', { name: peerName }))
      setSession(null)
      setCode('')
      setPeerName('')
      setPeerDeviceId('')
      setSheet('closed')
      loadPeers()
    } catch (err) {
      const detail =
        err instanceof HubApiError && err.detail && typeof err.detail === 'object'
          ? (err.detail as { reason?: string; session?: PairingSnapshot })
          : null
      if (detail?.session) setSession(detail.session)
      const reason = detail?.reason
      if (reason && (PAIRING_FAILURE_CODES as readonly string[]).includes(reason)) {
        const streak = failureStreak.current.record()
        setPairFailure({
          reason: reason as PairingFailureCode,
          attemptsRemaining: detail?.session?.attemptsRemaining ?? 0,
          showHelp: streak.showHelp,
        })
        setPairError(null)
      } else {
        setPairFailure(null)
        setPairError(t('nearby.pair.error'))
      }
    } finally {
      setBusy(false)
    }
  }, [session, code, peerDeviceId, peerName, t, loadPeers])

  const setSyncMode = useCallback(
    async (peer: PeerRow, mode: NonNullable<PeerRow['syncMode']>) => {
      try {
        const res = await apiSend<{ peers: PeerRow[] }>('/api/nearby/peers', 'PATCH', {
          pairId: peer.pairId,
          syncMode: mode,
        })
        setPeers(res.peers)
      } catch {
        setSessionNotice({ tone: 'danger', text: t('nearby.session.error') })
      }
    },
    [t],
  )

  const rename = useCallback(async (peer: PeerRow, alias: string) => {
    try {
      const res = await apiSend<{ peers: PeerRow[] }>('/api/nearby/peers', 'PATCH', {
        pairId: peer.pairId,
        alias: alias.trim().length === 0 ? null : alias,
      })
      setPeers(res.peers)
    } catch {
      // A refused rename is not a list that failed to load: the list is on screen and current, so
      // the refusal is reported where the action was taken and the row stays put.
      setSessionNotice({ tone: 'danger', text: t('nearby.rename.error') })
    }
  }, [t])

  const revoke = useCallback(async () => {
    if (!revoking) return
    setBusy(true)
    try {
      const res = await apiSend<{ peers: PeerRow[] }>(
        `/api/nearby/peers?pairId=${encodeURIComponent(revoking.pairId)}`,
        'DELETE',
      )
      setPeers(res.peers)
      setRevoking(null)
    } catch {
      // Same for a refused revoke: the pairing is still live, and saying the list did not load
      // would send the person to reload a list that is fine. The dialog stays open for a retry.
      setSessionNotice({ tone: 'danger', text: t('nearby.revoke.error') })
    } finally {
      setBusy(false)
    }
  }, [revoking, t])

  const secondsLeft = session ? formatCountdown(session.expiresAt - now) : 0
  const expired = session !== null && secondsLeft === 0

  return (
    <div
      className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6"
      dir={activeLocale === 'ar' ? 'rtl' : 'ltr'}
    >
      <PageHeader
        title={t('nearby.title')}
        subtitle={t('nearby.subtitle')}
        icon={<Radar className="h-5 w-5" />}
        actions={
          <Button onClick={() => setSheet('choose')} disabled={busy}>
            <KeyRound className="h-4 w-4" aria-hidden />
            {t('nearby.pair.open')}
          </Button>
        }
      />

      {pairNotice ? <Callout tone="success">{pairNotice}</Callout> : null}
      {sessionNotice ? <Callout tone={sessionNotice.tone}>{sessionNotice.text}</Callout> : null}
      {heldStream ? (
        <section className="flex flex-col gap-2" aria-label={t('nearby.held.title')}>
          <h2 className="text-sm font-medium text-(--ac-text)">{t('nearby.held.title')}</h2>
          {heldStream.gap ? (
            <Callout tone="warning">
              <span>{t('nearby.held.gap')}</span>{' '}
              <span className="text-xs text-secondary">
                {t('nearby.held.reason', { reason: heldStream.gap })}
              </span>
            </Callout>
          ) : null}
          {heldStream.stillHeld > 0 ? (
            <p className="text-xs text-secondary">
              {t('nearby.held.waiting', { count: heldStream.stillHeld })}
            </p>
          ) : heldStream.gap ? null : (
            <p className="text-xs text-tertiary">{t('nearby.held.none')}</p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button variant="ghost" onClick={() => void loadHeld()} disabled={heldBusy}>
              {t('nearby.held.check')}
            </Button>
          </div>
        </section>
      ) : null}

      <HostingList
        hosting={hosting}
        t={t}
        onStop={(sessionId) => void stopHosting(sessionId)}
        busy={syncBusy}
      />

      {activeSessions.length > 0 ? (
        <section className="flex flex-col gap-3" aria-label={t('nearby.session.active.title')}>
          <h2 className="text-sm font-medium text-(--ac-text)">
            {t('nearby.session.active.title')}
          </h2>
          {activeSessions.map((active) => (
            <SyncSessionCard
              key={active.id}
              session={active}
              t={t}
              formatNumber={formatters.number}
              onCancel={() => void cancelSync(active)}
              busy={syncBusy}
            />
          ))}
        </section>
      ) : null}

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-medium text-(--ac-text)">{t('nearby.devices.title')}</h2>
        {failed ? (
          <EmptyState
            title={t('nearby.error.title')}
            action={
              <Button
                onClick={() => {
                  setFailed(false)
                  loadPeers()
                }}
              >
                {t('nearby.retry')}
              </Button>
            }
          >
            {t('nearby.error.body')}
          </EmptyState>
        ) : peers === null ? (
          <div className="flex flex-col gap-2">
            <Skeleton className="h-24 w-full rounded-2xl" />
            <span className="sr-only">{t('nearby.loading')}</span>
          </div>
        ) : (
          <TrustedDevicesList
            peers={peers}
            t={t}
            formatTime={(at) => formatters.time(new Date(at))}
            onRename={rename}
            onRevoke={(peer) => setRevoking(peer)}
            onSync={(peer) => void startSync(peer)}
            onSetSyncMode={(peer, mode) => void setSyncMode(peer, mode)}
            hostedPairIds={hostedPairIds}
            onJoin={(peer) => void joinSession(peer)}
          />
        )}
      </section>

      <RecentSyncsList records={records} t={t} formatTime={(at) => formatters.time(new Date(at))} />

      <SyncHistorySection t={t} />

      <SyncHealthSection t={t} />

      <ConflictsSection t={t} formatTime={(at) => formatters.time(new Date(at))} />

      <Sheet
        open={sheet !== 'closed'}
        onClose={() => {
          if (sheet === 'show') void cancelSession()
          else {
            clearPairFailure()
            setSheet('closed')
          }
        }}
        title={t('nearby.pair.title')}
        closeLabel={t('nearby.pair.cancel')}
        dir={activeLocale === 'ar' ? 'rtl' : 'ltr'}
      >
        {sheet === 'choose' ? (
          <div className="flex flex-col gap-3">
            <p className="text-sm text-secondary">{t('nearby.pair.choose')}</p>
            <Button onClick={() => void startShowing()} disabled={busy}>
              {t('nearby.pair.show')}
            </Button>
          </div>
        ) : null}

        {sheet === 'show' && session ? (
          <div className="flex flex-col gap-4">
            <p className="text-sm text-secondary">{t('nearby.pair.show.title')}</p>
            <p
              className="rounded-2xl border border-neutral-200 dark:border-(--hub-border) bg-white dark:bg-(--hub-panel) px-4 py-6 text-center font-mono text-3xl tracking-[0.2em] text-(--ac-text)"
              aria-live="polite"
              dir="ltr"
            >
              {session.code ?? '----'}
            </p>
            <p className="text-center text-sm text-secondary">
              {expired
                ? t('nearby.pair.expired')
                : t('nearby.pair.expiresIn', { seconds: secondsLeft })}
            </p>
            <p className="text-xs text-tertiary">{t('nearby.pair.show.hint')}</p>
            {/* The confirm step lives here, behind a code this device is already hosting, so the
                sheet it opens always has a session to confirm against. Entering a peer's code to
                join their session is a different feature and has no route yet. */}
            <Button
              onClick={() => {
                setPairError(null)
                setSheet('enter')
              }}
              disabled={busy}
            >
              {t('nearby.pair.enter')}
            </Button>
            <Button variant="ghost" onClick={() => void cancelSession()}>
              {t('nearby.pair.cancel')}
            </Button>
          </div>
        ) : null}

        {sheet === 'enter' ? (
          <div className="flex flex-col gap-3">
            <p className="text-sm text-secondary">{t('nearby.pair.enter.title')}</p>
            <TextField
              label={t('nearby.pair.enter.code')}
              value={code}
              inputMode="text"
              autoComplete="off"
              spellCheck={false}
              placeholder="XXXX-XXXX"
              onChange={(event) => setCode(formatCodeInput(event.target.value))}
            />
            <TextField
              label={t('nearby.pair.enter.name')}
              hint={t('nearby.pair.enter.nameHint')}
              value={peerName}
              maxLength={80}
              onChange={(event) => setPeerName(event.target.value)}
            />
            <TextField
              label={t('nearby.pair.enter.deviceId')}
              hint={t('nearby.pair.enter.deviceIdHint')}
              value={peerDeviceId}
              maxLength={128}
              onChange={(event) => setPeerDeviceId(event.target.value)}
            />
            {pairFailure ? (
              <PairingFailureNotice
                failure={pairFailure.reason}
                attemptsRemaining={pairFailure.attemptsRemaining}
                showHelp={pairFailure.showHelp}
                t={t}
              />
            ) : null}
            {pairError ? <Callout tone="danger">{pairError}</Callout> : null}
            <div className="flex flex-wrap gap-2">
              <Button
                onClick={() => void confirmCode()}
                disabled={
                  busy || code.length < 8 || peerName.trim() === '' || peerDeviceId.trim() === ''
                }
              >
                {t('nearby.pair.enter.action')}
              </Button>
              <Button
                variant="ghost"
                onClick={() => {
                  setPairError(null)
                  clearPairFailure()
                  setSheet('choose')
                }}
              >
                {t('nearby.pair.cancel')}
              </Button>
            </div>
          </div>
        ) : null}

        {sheet === 'show' && pairError ? <Callout tone="danger">{pairError}</Callout> : null}
      </Sheet>

      <Sheet
        open={revoking !== null}
        onClose={() => setRevoking(null)}
        title={revoking ? t('nearby.devices.revoke.title', { name: revoking.label }) : ''}
        dir={activeLocale === 'ar' ? 'rtl' : 'ltr'}
        footer={
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="ghost" onClick={() => setRevoking(null)}>
              {t('nearby.devices.revoke.cancel')}
            </Button>
            <Button variant="danger" onClick={() => void revoke()} disabled={busy}>
              {t('nearby.devices.revoke.confirm')}
            </Button>
          </div>
        }
      >
        <p className="text-sm text-secondary">{t('nearby.devices.revoke.body')}</p>
      </Sheet>
    </div>
  )
}
