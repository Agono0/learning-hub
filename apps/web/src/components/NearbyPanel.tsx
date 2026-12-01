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
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { createTranslator } from '@learning-hub/core'
import { KeyRound, Pencil, Radar, Trash2 } from 'lucide-react'
import { Badge, Button, Callout, EmptyState, PageHeader, Sheet, Skeleton, TextField } from '@/ui'
import { apiGet, apiSend, HubApiError } from '@/lib/transport'
import { useAppFormatters } from '@/lib/format'

export interface PeerRow {
  pairId: string
  deviceId: string
  displayName: string
  alias: string | null
  label: string
  active: boolean
  pairedAt: number
  lastSyncAt: number | null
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
 * The trusted device list, presentational so a render test can cover the states without a
 * network: an active pair with a last sync, one never synced, and a revoked pair.
 */
export function TrustedDevicesList({
  peers,
  t,
  formatTime,
  onRename,
  onRevoke,
}: {
  peers: PeerRow[]
  t: Translate
  formatTime: (at: number) => string
  onRename: (peer: PeerRow, alias: string) => void
  onRevoke: (peer: PeerRow) => void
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
                      : t('nearby.devices.lastSync', { time: formatTime(peer.lastSyncAt) })
                    : t('nearby.devices.revoked')}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {peer.active ? (
                  <>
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
          />
        )}
      </section>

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
