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
import { createTranslator } from '@learning-hub/core'
import { KeyRound, Pencil, Radar, RefreshCw, Trash2 } from 'lucide-react'
import { Badge, Button, Callout, EmptyState, PageHeader, Sheet, Skeleton, TextField } from '@/ui'
import { apiGet, apiSend, HubApiError } from '@/lib/transport'
import { useAppFormatters } from '@/lib/format'
import { readStoredSetting } from '@/lib/settings-store'

/** One device that answered on this network (spec 26 DISC-001, DISC-004). */
export interface FoundRow {
  instanceName: string
  deviceId?: string
  state: string
  /** The address its SRV record carried; present once the peer is resolved. */
  host?: string
  port?: number
}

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

/**
 * The stage a failure belongs to, in plain words (LSYN-037 rule 2): raw error codes stay out
 * of the UI. Merge-stage failures never suggest a retry (rule 3).
 */
function failureStage(code: string): 'connect' | 'authenticate' | 'transfer' | 'merge' {
  if (code === 'unauthorized' || code === 'bad_auth') return 'authenticate'
  if (code === 'network' || code === 'timeout' || code === 'http' || code === 'host-refused') {
    return 'connect'
  }
  return 'transfer'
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
      <h2 className="text-sm font-medium text-white">{t('nearby.hosting.title')}</h2>
      {hosting.map((entry) => (
        <div
          key={entry.sessionId}
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-cyan-400/20 bg-cyan-400/5 p-4"
        >
          <p className="text-sm text-white/80">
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
      <h2 className="text-sm font-medium text-white">{t('nearby.history.title')}</h2>
      <ul className="flex flex-col gap-2">
        {shown.map((record) => {
          const changes = record.summary
            ? record.summary.inserted + record.summary.updated + record.summary.tombstoned
            : 0
          return (
            <li
              key={record.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/10 bg-white/5 p-3 text-sm"
            >
              <span className="text-white/80">{record.peerLabel}</span>
              <span className="text-xs text-white/60">
                {record.state === 'done'
                  ? t('nearby.history.done', { count: String(changes) })
                  : t('nearby.history.failed')}
                {' · '}
                {formatTime(record.endedAt)}
              </span>
            </li>
          )
        })}
      </ul>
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
 */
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
  const [conflicts, setConflicts] = useState<
    {
      id: string
      subjectTable: string
      field: string
      winner: string
      createdAt: number
      peerId: string
    }[]
  >([])
  const [busy, setBusy] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      const res = await apiGet<{ conflicts: typeof conflicts }>('/api/nearby/conflicts')
      setConflicts(res.conflicts)
    } catch {
      setConflicts([])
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

  if (conflicts.length === 0) return null

  return (
    <section className="flex flex-col gap-2" aria-label={t('nearby.conflicts.title')}>
      <h2 className="text-sm font-medium text-white">{t('nearby.conflicts.title')}</h2>
      <ul className="flex flex-col gap-2">
        {conflicts.slice(0, 5).map((conflict) => (
          <li
            key={conflict.id}
            className="rounded-2xl border border-white/10 bg-white/5 p-3 text-xs text-white/70"
          >
            <p>
              {t('nearby.conflicts.line', {
                table: conflict.subjectTable,
                field: conflict.field,
                time: formatTime(conflict.createdAt),
              })}
            </p>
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
      </ul>
    </section>
  )
}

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
  const [query, setQuery] = useState('')
  const [found, setFound] = useState<number | null>(null)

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
    } catch {
      setFound(null)
    }
  }, [])

  const load = useCallback(async () => {
    try {
      const res = await apiGet<{
        storage: { events: { count: number }; sessions: { count: number } }
        gaps?: { listener: string }[]
        peerHealth?: { attention: string }[]
        activity?: { events: number; sessions: number }[]
      }>('/api/nearby/history')
      setStorage(res.storage)
      setGaps(res.gaps ?? [])
      setAttention((res.peerHealth ?? []).filter((peer) => peer.attention !== 'none').length)
      setRecent((res.activity ?? []).reduce((sum, day) => sum + day.events + day.sessions, 0))
    } catch {
      setStorage(null)
    }
    try {
      const res = await apiGet<{ local: { totals: { tables: number; rows: number } } }>(
        '/api/nearby/preview',
      )
      setPreview(res.local.totals)
    } catch {
      setPreview(null)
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
    }
  }, [load])

  if (storage === null) return null

  return (
    <section className="flex flex-col gap-2" aria-label={t('nearby.historyStorage.title')}>
      <h2 className="text-sm font-medium text-white">{t('nearby.historyStorage.title')}</h2>
      <p className="text-xs text-white/60">
        {t('nearby.historyStorage.line', {
          events: String(storage.events.count),
          sessions: String(storage.sessions.count),
        })}
      </p>
      <p className="text-xs text-white/50">
        {t('nearby.historyStorage.recent', { count: String(recent) })}
      </p>
      {preview ? (
        <p className="text-xs text-white/50">
          {t('nearby.preview.line', {
            rows: String(preview.rows),
            tables: String(preview.tables),
          })}
        </p>
      ) : null}
      {attention > 0 ? (
        <p className="text-xs text-white/60">
          {t('nearby.historyStorage.attention', { count: String(attention) })}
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
        <Button variant="ghost" onClick={() => void clear()} disabled={busy}>
          {t('nearby.historyStorage.clear')}
        </Button>
      </div>
      {found !== null ? (
        <p className="text-xs text-white/60">
          {t('nearby.historyStorage.search.found', { count: String(found) })}
        </p>
      ) : null}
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
}: {
  peers: PeerRow[]
  t: Translate
  formatTime: (at: number) => string
  onRename: (peer: PeerRow, alias: string) => void
  onRevoke: (peer: PeerRow) => void
  onSync: (peer: PeerRow) => void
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
            className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="flex items-center gap-2 text-sm font-medium text-white">
                  <Radar className="h-4 w-4 text-white/60" aria-hidden />
                  <span className="truncate">{peer.label}</span>
                  {peer.active ? null : <Badge>{t('nearby.devices.revoked')}</Badge>}
                </p>
                <p className="mt-1 text-xs text-white/60">
                  {peer.active
                    ? peer.lastSyncAt === null
                      ? t('nearby.devices.neverSynced')
                      : `${t('nearby.devices.lastSync', { time: formatTime(peer.lastSyncAt) })}${
                          peer.lastSession && peer.lastSession.state === 'done'
                            ? ` · ${t('nearby.devices.lastResult', {
                                count: String(
                                  peer.lastSession.inserted +
                                    peer.lastSession.updated +
                                    peer.lastSession.tombstoned,
                                ),
                              })}`
                            : ''
                        }`
                    : t('nearby.devices.revoked')}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {peer.active ? (
                  <>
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
  return (
    <div
      className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur"
      aria-live="polite"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-sm font-medium text-white">
            <RefreshCw className="h-4 w-4 animate-spin text-white/60" aria-hidden />
            <span className="truncate">{session.peerLabel}</span>
          </p>
          <p className="mt-1 text-xs text-white/60">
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
    </div>
  )
}

export function NearbyPanel({ locale }: { locale?: string }) {
  const formatters = useAppFormatters()
  const activeLocale = locale ?? formatters.locale
  const { t } = useMemo(() => createTranslator(activeLocale), [activeLocale])

  const [peers, setPeers] = useState<PeerRow[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [sheet, setSheet] = useState<'closed' | 'choose' | 'show' | 'enter'>('closed')
  const [session, setSession] = useState<PairingSnapshot | null>(null)
  const [pairError, setPairError] = useState<string | null>(null)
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
  const [found, setFound] = useState<FoundRow[] | null>(null)
  const [scanning, setScanning] = useState(false)
  const [scanUnavailable, setScanUnavailable] = useState(false)
  // The name other devices see is a device setting; until that id is registered the scan simply
  // introduces this device as "this device".
  const [instanceName, setInstanceName] = useState('')
  useEffect(() => {
    try {
      setInstanceName(readStoredSetting<string>('discovery.instance-name'))
    } catch {
      setInstanceName('')
    }
  }, [])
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
  useEffect(() => {
    loadSessions()
    const timer = setInterval(loadSessions, 2000)
    return () => clearInterval(timer)
  }, [loadSessions])

  const startScan = useCallback(async () => {
    setScanUnavailable(false)
    try {
      await apiSend('/api/nearby/discovery', 'POST', {
        action: 'start',
        instanceName: instanceName.trim() === '' ? 'this device' : instanceName,
      })
      setScanning(true)
    } catch {
      // No multicast on this machine, or the port is taken: say so, do not retry in a loop.
      setScanning(false)
      setScanUnavailable(true)
    }
  }, [instanceName])

  const stopScan = useCallback(() => {
    setScanning(false)
    void apiSend('/api/nearby/discovery', 'POST', { action: 'stop' }).catch(() => undefined)
  }, [])

  // While a scan runs, the list is polled; closing the sheet stops the scan and the socket.
  useEffect(() => {
    if (!scanning) return
    let cancelled = false
    const load = async () => {
      try {
        const res = await apiGet<{ discovery: { peers: FoundRow[] } }>('/api/nearby/discovery')
        if (!cancelled) setFound(res.discovery.peers)
      } catch {
        if (!cancelled) setScanning(false)
      }
    }
    void load()
    const timer = setInterval(load, 2000)
    return () => {
      cancelled = true
      clearInterval(timer)
    }
  }, [scanning])

  useEffect(() => {
    if (sheet === 'closed' && scanning) stopScan()
  }, [sheet, scanning, stopScan])

  /**
   * Starts a real exchange with a device that is already paired and advertising a listener
   * (LSYN-006). The session id and proof are derived on both sides from the pair key, so nothing
   * secret travels in this request.
   */
  const runSync = useCallback(
    async (peer: PeerRow, host?: string, port?: number) => {
      setSyncBusy(true)
      setSessionNotice(null)
      try {
        const result = await apiSend<{
          ok: boolean
          counts?: { inserted: number; updated: number }
          resumedChunks?: number
          error?: { code: string } | null
        }>(
          '/api/nearby/session',
          'POST',
          host && port
            ? { action: 'run', pairId: peer.pairId, host, port }
            : { action: 'run', pairId: peer.pairId },
        )
        if (result.ok) {
          const resumed = result.resumedChunks ?? 0
          setSessionNotice({
            tone: 'success',
            text:
              resumed > 0
                ? t('nearby.sync.resumed', {
                    count: String(resumed),
                    inserted: String(result.counts?.inserted ?? 0),
                    updated: String(result.counts?.updated ?? 0),
                  })
                : t('nearby.sync.done', {
                    inserted: String(result.counts?.inserted ?? 0),
                    updated: String(result.counts?.updated ?? 0),
                  }),
          })
        } else if (result.error?.code === 'network' || result.error?.code === 'http') {
          // The address answered nothing: the device is off, moved, or not hosting right now.
          setSessionNotice({ tone: 'danger', text: t('nearby.sync.unreachable') })
        } else {
          setSessionNotice({ tone: 'danger', text: t('nearby.sync.failed') })
        }
        loadSessions()
      } catch (err) {
        const code = err instanceof HubApiError ? err.code : null
        if (code === 'already_active') {
          setSessionNotice({
            tone: 'cyan',
            text: t('nearby.session.alreadyActive', { name: peer.label }),
          })
        } else {
          setSessionNotice({
            tone: 'danger',
            text:
              code === 'pair_key_unavailable'
                ? t('nearby.sync.noKey')
                : code === 'peer_address_unknown'
                  ? t('nearby.sync.noAddress')
                  : t('nearby.sync.failed'),
          })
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
        await apiSend('/api/nearby/session', 'POST', { action: 'stop', sessionId })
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
    if (session) {
      await apiSend('/api/nearby/pairing', 'POST', {
        action: 'cancel',
        sessionId: session.sessionId,
      }).catch(() => undefined)
    }
    setSession(null)
    setPairError(null)
    setSheet('closed')
  }, [session])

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
      if (detail?.reason === 'mismatch') {
        setPairError(t('nearby.pair.mismatch', { n: detail.session?.attemptsRemaining ?? 0 }))
      } else if (detail?.reason === 'locked') {
        setPairError(t('nearby.pair.locked'))
      } else if (detail?.reason === 'expired') {
        setPairError(t('nearby.pair.expired'))
      } else {
        setPairError(t('nearby.pair.error'))
      }
    } finally {
      setBusy(false)
    }
  }, [session, code, peerDeviceId, peerName, t, loadPeers])

  const rename = useCallback(async (peer: PeerRow, alias: string) => {
    try {
      const res = await apiSend<{ peers: PeerRow[] }>('/api/nearby/peers', 'PATCH', {
        pairId: peer.pairId,
        alias: alias.trim().length === 0 ? null : alias,
      })
      setPeers(res.peers)
    } catch {
      setFailed(true)
    }
  }, [])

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
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }, [revoking])

  const secondsLeft = session ? formatCountdown(session.expiresAt - now) : 0
  const expired = session !== null && secondsLeft === 0

  return (
    <main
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

      <HostingList
        hosting={hosting}
        t={t}
        onStop={(sessionId) => void stopHosting(sessionId)}
        busy={syncBusy}
      />

      {activeSessions.length > 0 ? (
        <section className="flex flex-col gap-3" aria-label={t('nearby.session.active.title')}>
          <h2 className="text-sm font-medium text-white">{t('nearby.session.active.title')}</h2>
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
        <h2 className="text-sm font-medium text-white">{t('nearby.devices.title')}</h2>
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
            onSync={(peer) => void runSync(peer)}
          />
        )}
      </section>

      <RecentSyncsList records={records} t={t} formatTime={(at) => formatters.time(new Date(at))} />

      <SyncHistorySection t={t} />

      <ConflictsSection t={t} formatTime={(at) => formatters.time(new Date(at))} />

      <Sheet
        open={sheet !== 'closed'}
        onClose={() => {
          if (sheet === 'show') void cancelSession()
          else setSheet('closed')
        }}
        title={t('nearby.pair.title')}
        closeLabel={t('nearby.pair.cancel')}
        dir={activeLocale === 'ar' ? 'rtl' : 'ltr'}
      >
        {sheet === 'choose' ? (
          <div className="flex flex-col gap-3">
            <p className="text-sm text-white/70">{t('nearby.pair.choose')}</p>
            <Button onClick={() => void startShowing()} disabled={busy}>
              {t('nearby.pair.show')}
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                setPairError(null)
                setSheet('enter')
              }}
            >
              {t('nearby.pair.enter')}
            </Button>

            <div className="flex flex-col gap-2 border-t border-white/10 pt-3">
              {!scanning ? (
                <Button variant="ghost" onClick={() => void startScan()}>
                  {t('nearby.discovery.scan')}
                </Button>
              ) : (
                <>
                  <p className="text-sm text-white/70" aria-live="polite">
                    {t('nearby.discovery.scanning')}
                  </p>
                  {found === null ? null : found.length === 0 ? (
                    <p className="text-sm text-white/50">{t('nearby.discovery.none')}</p>
                  ) : (
                    <ul className="flex flex-col gap-2">
                      {found.map((device) => {
                        // A found device that is already paired can be synced from here; the pair
                        // key is what proves the session, so the button needs no code.
                        const paired = (peers ?? []).find(
                          (peer) =>
                            peer.revokedAt === null &&
                            device.deviceId !== undefined &&
                            peer.deviceId === device.deviceId,
                        )
                        return (
                          <li
                            key={`${device.instanceName}-${device.deviceId ?? ''}`}
                            className="flex items-center justify-between gap-2"
                          >
                            <span className="text-sm text-white/80">{device.instanceName}</span>
                            <span className="flex items-center gap-2">
                              {paired && device.host && device.port ? (
                                <Button
                                  disabled={syncBusy}
                                  onClick={() => void runSync(paired, device.host!, device.port!)}
                                >
                                  {t('nearby.sync.run')}
                                </Button>
                              ) : null}
                              <Button
                                variant="ghost"
                                onClick={() => {
                                  setPeerName(device.instanceName)
                                  setPeerDeviceId(device.deviceId ?? '')
                                  setPairError(null)
                                  setSheet('enter')
                                }}
                              >
                                {t('nearby.discovery.pair')}
                              </Button>
                            </span>
                          </li>
                        )
                      })}
                    </ul>
                  )}
                </>
              )}
              {scanUnavailable ? (
                <p className="text-sm text-white/50">{t('nearby.discovery.unavailable')}</p>
              ) : null}
            </div>
          </div>
        ) : null}

        {sheet === 'show' && session ? (
          <div className="flex flex-col gap-4">
            <p className="text-sm text-white/70">{t('nearby.pair.show.title')}</p>
            <p
              className="rounded-2xl border border-white/10 bg-white/5 px-4 py-6 text-center font-mono text-3xl tracking-[0.2em] text-white"
              aria-live="polite"
              dir="ltr"
            >
              {session.code ?? '----'}
            </p>
            <p className="text-center text-sm text-white/60">
              {expired
                ? t('nearby.pair.expired')
                : t('nearby.pair.expiresIn', { seconds: secondsLeft })}
            </p>
            <p className="text-xs text-white/50">{t('nearby.pair.show.hint')}</p>
            <Button variant="ghost" onClick={() => void cancelSession()}>
              {t('nearby.pair.cancel')}
            </Button>
          </div>
        ) : null}

        {sheet === 'enter' ? (
          <div className="flex flex-col gap-3">
            <p className="text-sm text-white/70">{t('nearby.pair.enter.title')}</p>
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
        <p className="text-sm text-white/70">{t('nearby.devices.revoke.body')}</p>
      </Sheet>
    </main>
  )
}
