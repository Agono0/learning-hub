'use client'

/**
 * Nearby discovery and the local session (spec 26 DISC-001, DISC-004, DISC-005, DISC-010, DISC-073,
 * LSYN-017, LSYN-019).
 *
 * The panel is a view over two objects it does not own: the discovery controller, which scans and
 * advertises, and the session host, which binds the listener and publishes the port it was granted.
 * Both need sockets, and sockets stay behind the platform bridge, so the shell hands them in. When
 * it does not, the panel says so instead of showing switches that cannot do anything.
 *
 * A discovered row is a candidate and nothing more: discovery never proves identity and never
 * authorizes a session (DISC-073 rule 3), so there is no connect action here. Pairing does that, and
 * the note above the list says so.
 */
import { useCallback, useEffect, useState } from 'react'
import { type DiscoveredPeer } from '@learning-hub/core/discovery/peers'
import { type DiscoveryController, type DiscoveryState } from '@learning-hub/core/discovery/controller'
import { type LanSessionHost, type StartedSession } from '@learning-hub/core/local-sync/lan-session-host'
import { Radar } from 'lucide-react'
import { Badge, Button, Callout, EmptyState, Toggle } from '@/ui'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { useStoredSetting } from '@/lib/settings-store'
import { getDeviceIdentity } from '@/lib/device'
import { openNativeDiscovery, type NativeDiscovery } from '@/lib/discovery-bridge'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l12-device-discovery'

/**
 * How often the controller's own schedule is advanced: it owns the timings (query backoff, probes,
 * re-announcements) and asks to be pumped, so this only decides how finely they land. Four times a
 * second is well under the shortest interval it schedules and costs nothing while idle.
 */
const PUMP_INTERVAL_MS = 250

/** Where a peer answers, once an SRV has resolved; never a guess from a name (DISC-005). */
export function peerAddress(peer: DiscoveredPeer): string | null {
  if (!peer.host) return null
  // The SRV target is a fully qualified name; the trailing dot is DNS syntax, not something to show.
  const host = peer.host.endsWith('.') ? peer.host.slice(0, -1) : peer.host
  return peer.port ? `${host}:${peer.port}` : host
}

/**
 * What a paired device uses to reach this session: the advertised name under `.local` and the port
 * the listener was granted (DISC-009 rule 5). It is shown to be read out and compared, never as a
 * link.
 */
export function sessionAddress(session: StartedSession): string {
  return `${session.instanceName}.local:${session.port}`
}

function formatWhen(ms: number, locale: string): string {
  const date = new Date(ms)
  if (Number.isNaN(date.getTime())) return String(ms)
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

function statusKey(state: DiscoveryState): string {
  switch (state) {
    case 'scanning':
      return 'devices.discovery.status.scanning'
    case 'found':
      return 'devices.discovery.status.found'
    case 'empty':
      return 'devices.discovery.status.empty'
    case 'error':
      return 'devices.discovery.status.error'
    case 'denied':
      return 'devices.discovery.status.denied'
    default:
      return 'devices.discovery.status.idle'
  }
}

export function DiscoveryPanel({
  discovery,
  session,
  locale: localeProp,
}: {
  /** The live discovery controller. Absent when this build has no packet bridge. */
  discovery?: DiscoveryController
  /** The host for the LAN listener. Absent when this build cannot bind one. */
  session?: LanSessionHost
  locale?: string
}) {
  const stored = useStoredSetting<string>('language.locale')
  const locale = localeProp ?? stored ?? 'en'
  const { t } = useAppTranslator(locale)
  const [on, setOn] = useState(() => discovery?.isRunning ?? false)
  const [peers, setPeers] = useState<DiscoveredPeer[]>(() => discovery?.peers ?? [])
  const [state, setState] = useState<DiscoveryState>(() => discovery?.currentState ?? 'idle')
  const [serving, setServing] = useState<StartedSession | null>(() => session?.session ?? null)
  const [sessionFailed, setSessionFailed] = useState(false)
  const [native, setNative] = useState<DiscoveryController | null>(null)
  const [bridgeError, setBridgeError] = useState<unknown>(null)
  const [bridgeAttempt, setBridgeAttempt] = useState(0)

  // The shell owns the socket; when it is there, this panel is its surface. Off the desktop build
  // there is no bridge, and the notice below is the whole truth about that.
  useEffect(() => {
    // retry counter: bumping it re-runs this effect
    void bridgeAttempt
    if (discovery) return
    setBridgeError(null)
    let opened: NativeDiscovery | null = null
    let cancelled = false
    const identity = getDeviceIdentity()
    const name = identity.name
    openNativeDiscovery(
      {
        instanceName: name,
        port: 0,
        hostName: `${name}.local.`,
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
        setNative(bridge.controller)
      })
      .catch((e) => {
        setBridgeError(e)
        setNative(null)
      })
    return () => {
      cancelled = true
      if (opened) void opened.close()
    }
  }, [discovery, bridgeAttempt])

  const live = discovery ?? native ?? undefined

  const refresh = useCallback(() => {
    if (!live) return
    setPeers(live.peers)
    setState(live.currentState)
    setOn(live.isRunning)
  }, [live])

  useEffect(() => {
    if (!live) return
    refresh()
    return live.onEvent(() => refresh())
  }, [live, refresh])

  useEffect(() => {
    setServing(session?.session ?? null)
  }, [session])

  // The controller schedules its questions, probes and announcements but runs no timer of its own.
  // Without this, one query goes out and the list never fills, and an advertising device never
  // answers a second question.
  useEffect(() => {
    if (!live) return
    if (!on && !serving) return
    const timer = setInterval(() => live.pump(), PUMP_INTERVAL_MS)
    return () => clearInterval(timer)
  }, [live, on, serving])

  function toggleDiscovery(next: boolean) {
    if (!live) return
    if (next) {
      // Scanning only: advertising belongs to a session, and the session host turns it on when it
      // binds (LSYN-017 rule 1). A switch that also broadcast this device would claim a session that
      // is not open.
      live.start('continuous')
    } else {
      // stop() sends the goodbye, drops advertising and closes the socket (DISC-004 rule 2).
      live.stop()
    }
    setOn(next)
    refresh()
  }

  function startSession() {
    if (!session) return
    setSessionFailed(false)
    try {
      setServing(session.start())
    } catch {
      setServing(null)
      setSessionFailed(true)
    }
  }

  function stopSession() {
    if (!session) return
    session.stop()
    setServing(null)
  }

  return (
    <section id="settings-nearby-discovery" className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="flex items-center gap-2 text-sm font-medium text-neutral-900 dark:text-neutral-100">
          <Radar className="h-4 w-4" aria-hidden />
          {t('devices.discovery.title')}
        </h2>
        <p className="text-sm text-tertiary">{t('devices.discovery.note')}</p>
      </div>

      {!live ? (
        bridgeError ? (
          <LocalizedLoadFailure
            error={bridgeError}
            what={t('devices.discovery.title')}
            onRetry={() => setBridgeAttempt((n) => n + 1)}
          />
        ) : (
          <Callout tone="neutral">{t('devices.discovery.unavailable')}</Callout>
        )
      ) : (
        <>
          <div className="rounded-2xl border border-neutral-200 bg-neutral-50/60 p-5 backdrop-blur dark:border-(--hub-border) dark:bg-(--hub-panel)/40">
            <Toggle
              checked={on}
              onChange={toggleDiscovery}
              label={t('devices.discovery.toggle.label')}
              description={t('devices.discovery.toggle.description')}
            />
            <p role="status" className="mt-2 text-sm text-secondary">
              {t(statusKey(state))}
            </p>
          </div>

          <div className="rounded-2xl border border-neutral-200 bg-neutral-50/60 p-5 backdrop-blur dark:border-(--hub-border) dark:bg-(--hub-panel)/40">
            <h3 className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
              {t('devices.discovery.peers.title')}
            </h3>
            {peers.length === 0 ? (
              <div className="mt-3">
                <EmptyState title={t('devices.discovery.peers.empty.title')}>
                  {on
                    ? session
                      ? t('devices.discovery.peers.empty.scanning')
                      : t('devices.discovery.peers.empty.unanswered')
                    : t('devices.discovery.peers.empty.body')}
                </EmptyState>
              </div>
            ) : (
              <ul className="mt-3 flex flex-col gap-3">
                {peers.map((peer) => (
                  <li
                    key={peer.fqdn}
                    className="flex flex-col gap-1 rounded-xl border border-neutral-200 p-4 text-sm dark:border-(--hub-border)"
                  >
                    <span className="flex items-center gap-2 font-medium text-neutral-900 dark:text-neutral-100">
                      <span className="truncate" dir="auto">
                        {peer.instanceName}
                      </span>
                      {peer.ambiguous ? (
                        <Badge tone="danger">{t('devices.discovery.peer.ambiguous')}</Badge>
                      ) : null}
                    </span>
                    <span className="text-tertiary">
                      {t('devices.discovery.peer.address')}:{' '}
                      <bdi className="font-mono text-secondary">
                        {peerAddress(peer) ?? t('devices.discovery.peer.unresolved')}
                      </bdi>
                    </span>
                    <span className="text-tertiary">
                      {t('devices.discovery.peer.lastSeen')}:{' '}
                      <bdi className="text-secondary">{formatWhen(peer.lastSeenMs, locale)}</bdi>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}

      {session ? (
        <div className="rounded-2xl border border-neutral-200 bg-neutral-50/60 p-5 backdrop-blur dark:border-(--hub-border) dark:bg-(--hub-panel)/40">
          <h3 className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
            {t('devices.discovery.session.title')}
          </h3>
          <p className="mt-1 text-sm text-tertiary">{t('devices.discovery.session.body')}</p>
          {sessionFailed ? (
            <div className="mt-3">
              <Callout tone="danger">{t('devices.discovery.session.failed')}</Callout>
            </div>
          ) : null}
          {serving ? (
            <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <span className="text-sm text-secondary">
                {t('devices.discovery.session.address')}:{' '}
                <bdi className="font-mono text-secondary">{sessionAddress(serving)}</bdi>
              </span>
              <Button variant="secondary" onClick={stopSession}>
                {t('devices.discovery.session.stop')}
              </Button>
            </div>
          ) : (
            <div className="mt-3">
              <Button onClick={startSession}>{t('devices.discovery.session.start')}</Button>
            </div>
          )}
        </div>
      ) : null}
    </section>
  )
}
