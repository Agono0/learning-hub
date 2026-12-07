'use client'

/**
 * Pairing flow (spec 26): start a pairing and show a code, or enter a code from another device, then compare
 * key fingerprints on both screens. The fingerprint comparison is the trust step; the code only finds the
 * other device. A confirmed pairing is saved as a device record for sync. It grants no sign-in and no owner
 * right. The mediator address is the server both devices can reach, kept on this device only.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { formatPairingCode, type DevicePlatform } from '@learning-hub/core/device-discovery'
import { Button, Callout, TextField } from '@/ui'
import { apiSend, HubApiError } from '@/lib/transport'
import { getDeviceIdentity } from '@/lib/device'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l12-device-discovery'

const MEDIATOR_KEY = 'lh-pairing-mediator'
const POLL_MS = 2000

interface Peer {
  deviceId: string
  name: string
  platform: string
  appVersion: string
}

type Step =
  | { kind: 'idle' }
  | {
      kind: 'waiting'
      sessionId: string
      code: string
      selfFingerprint: string
      expiresAtMs: number
    }
  | {
      kind: 'compare'
      sessionId: string
      role: 'initiator' | 'claimer'
      selfFingerprint: string
      peer: Peer
      peerFingerprint: string
    }
  | { kind: 'confirmed'; sessionId: string; peer: Peer; peerFingerprint: string }
  | { kind: 'done'; name: string }

type ErrorKey =
  | 'devices.pair.error.noKey'
  | 'devices.pair.error.unreachable'
  | 'devices.pair.error.code'
  | 'devices.pair.error.limited'
  | 'devices.pair.error.expired'
  | 'devices.pair.error.mismatch'
  | 'devices.pair.error.generic'

function errorKeyFor(err: unknown): ErrorKey {
  if (err instanceof HubApiError) {
    if (err.status === 409 && /device key/i.test(err.message)) return 'devices.pair.error.noKey'
    if (err.status === 429) return 'devices.pair.error.limited'
    if (err.status === 404) return 'devices.pair.error.code'
    if (err.status === 410) return 'devices.pair.error.expired'
    if (err.status === 409) return 'devices.pair.error.mismatch'
    if (err.status === 502) return 'devices.pair.error.unreachable'
  }
  return 'devices.pair.error.generic'
}

function localDevice() {
  const identity = getDeviceIdentity()
  const platform: DevicePlatform = identity.platform === 'other' ? 'web' : identity.platform
  return { deviceId: identity.deviceId, name: identity.name, platform, appVersion: '0.1.0' }
}

export function PairingFlow({ locale, onPaired }: { locale?: string; onPaired: () => void }) {
  const { t } = useAppTranslator(locale)
  const [mediator, setMediator] = useState('')
  const [code, setCode] = useState('')
  const [step, setStep] = useState<Step>({ kind: 'idle' })
  const [error, setError] = useState<ErrorKey | null>(null)
  const [busy, setBusy] = useState(false)
  const stepRef = useRef(step)
  stepRef.current = step

  useEffect(() => {
    try {
      setMediator(window.localStorage.getItem(MEDIATOR_KEY) ?? '')
    } catch {
      // storage restricted: the field just starts empty
    }
  }, [])

  const relay = useCallback(
    <T,>(body: Record<string, unknown>) =>
      apiSend<T>('/api/devices/pairing/relay', 'POST', { mediatorUrl: mediator.trim(), ...body }),
    [mediator],
  )

  const reset = useCallback(() => {
    setStep({ kind: 'idle' })
    setCode('')
    setBusy(false)
  }, [])

  async function savePairing(peer: Peer, fingerprint: string) {
    await apiSend('/api/devices/pairing', 'POST', {
      action: 'pair',
      device: { ...peer, protocolVersion: 1, minProtocolVersion: 1, capabilities: [] },
      fingerprint,
    })
    setStep({ kind: 'done', name: peer.name })
    onPaired()
  }

  // Poll while waiting for the other device, and after confirming until both sides have confirmed.
  useEffect(() => {
    if (step.kind !== 'waiting' && step.kind !== 'confirmed') return
    const deviceId = getDeviceIdentity().deviceId
    const timer = window.setInterval(() => {
      const current = stepRef.current
      if (current.kind !== 'waiting' && current.kind !== 'confirmed') return
      relay<{
        state: string
        peer: Peer | null
        peerFingerprint: string | null
        result: { peer: Peer; peerConfirmedFingerprint: string } | null
      }>({ action: 'status', sessionId: current.sessionId, deviceId })
        .then(async (status) => {
          if (current.kind === 'waiting' && status.peer && status.peerFingerprint) {
            setStep({
              kind: 'compare',
              sessionId: current.sessionId,
              role: 'initiator',
              selfFingerprint: current.selfFingerprint,
              peer: status.peer,
              peerFingerprint: status.peerFingerprint,
            })
          } else if (current.kind === 'confirmed' && status.result) {
            await savePairing(status.result.peer, status.result.peerConfirmedFingerprint)
          } else if (status.state === 'cancelled') {
            setError('devices.pair.error.expired')
            reset()
          }
        })
        .catch((err) => {
          setError(errorKeyFor(err))
          reset()
        })
    }, POLL_MS)
    return () => window.clearInterval(timer)
  }, [step.kind, relay, reset])

  function remember() {
    try {
      window.localStorage.setItem(MEDIATOR_KEY, mediator.trim())
    } catch {
      // ignore
    }
  }

  async function start() {
    setError(null)
    setBusy(true)
    remember()
    try {
      const made = await relay<{
        sessionId: string
        code: string
        expiresAtMs: number
        selfFingerprint: string
      }>({ action: 'create', device: localDevice() })
      setStep({ kind: 'waiting', ...made })
    } catch (err) {
      setError(errorKeyFor(err))
    } finally {
      setBusy(false)
    }
  }

  async function enter() {
    setError(null)
    setBusy(true)
    remember()
    try {
      const claimed = await relay<{
        sessionId: string
        peer: Peer
        peerFingerprint: string
        selfFingerprint: string
      }>({ action: 'claim', device: localDevice(), code })
      setStep({
        kind: 'compare',
        sessionId: claimed.sessionId,
        role: 'claimer',
        selfFingerprint: claimed.selfFingerprint,
        peer: claimed.peer,
        peerFingerprint: claimed.peerFingerprint,
      })
    } catch (err) {
      setError(errorKeyFor(err))
    } finally {
      setBusy(false)
    }
  }

  async function confirmMatch(current: Extract<Step, { kind: 'compare' }>) {
    setError(null)
    setBusy(true)
    const deviceId = getDeviceIdentity().deviceId
    try {
      const done = await relay<{
        state: string
        result: { peer: Peer; peerConfirmedFingerprint: string } | null
      }>({
        action: 'confirm',
        sessionId: current.sessionId,
        deviceId,
        fingerprint: current.peerFingerprint,
      })
      if (done.result) await savePairing(done.result.peer, done.result.peerConfirmedFingerprint)
      else
        setStep({
          kind: 'confirmed',
          sessionId: current.sessionId,
          peer: current.peer,
          peerFingerprint: current.peerFingerprint,
        })
    } catch (err) {
      setError(errorKeyFor(err))
      reset()
    } finally {
      setBusy(false)
    }
  }

  async function reject(current: Extract<Step, { kind: 'compare' }>) {
    const deviceId = getDeviceIdentity().deviceId
    try {
      await relay({ action: 'cancel', sessionId: current.sessionId, deviceId })
    } catch {
      // the pairing expires on its own
    }
    reset()
  }

  const ready = mediator.trim().length > 0

  return (
    <section
      aria-labelledby="pair-heading"
      className="flex flex-col gap-4 rounded-2xl border border-neutral-200 dark:border-(--hub-border) bg-neutral-50/60 dark:bg-(--hub-panel)/40 p-5 backdrop-blur"
    >
      <h2 id="pair-heading" className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
        {t('devices.pair.title')}
      </h2>
      {error ? (
        <div role="alert">
          <Callout tone="danger">{t(error)}</Callout>
        </div>
      ) : null}

      {step.kind === 'idle' ? (
        <>
          <TextField
            label={t('devices.pair.mediator')}
            hint={t('devices.pair.mediator.hint')}
            value={mediator}
            dir="ltr"
            inputMode="url"
            placeholder="https://"
            onChange={(e) => setMediator(e.target.value)}
          />
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <Button disabled={!ready || busy} onClick={() => void start()}>
              {t('devices.pair.start')}
            </Button>
            <TextField
              label={t('devices.pair.enter.label')}
              value={code}
              dir="ltr"
              autoComplete="off"
              autoCapitalize="characters"
              onChange={(e) => setCode(e.target.value)}
            />
            <Button
              variant="secondary"
              disabled={!ready || busy || code.trim().length === 0}
              onClick={() => void enter()}
            >
              {t('devices.pair.enter')}
            </Button>
          </div>
        </>
      ) : null}

      {step.kind === 'waiting' ? (
        <div className="flex flex-col gap-3">
          <p className="text-sm text-secondary">{t('devices.pair.waiting')}</p>
          <p
            className="text-center font-mono text-3xl tracking-widest text-neutral-900 dark:text-neutral-100"
            dir="ltr"
            aria-live="polite"
          >
            {formatPairingCode(step.code)}
          </p>
          <div className="flex">
            <Button
              variant="secondary"
              onClick={() => {
                void relay({
                  action: 'cancel',
                  sessionId: step.sessionId,
                  deviceId: getDeviceIdentity().deviceId,
                }).catch(() => undefined)
                reset()
              }}
            >
              {t('devices.pair.cancel')}
            </Button>
          </div>
        </div>
      ) : null}

      {step.kind === 'compare' ? (
        <div className="flex flex-col gap-3">
          <p className="text-sm text-secondary">
            {t('devices.pair.compare.intro')} <bdi dir="auto">{step.peer.name}</bdi>
          </p>
          <dl className="flex flex-col gap-2 text-sm">
            <div>
              <dt className="text-tertiary">{t('devices.pair.compare.theirs')}</dt>
              <dd className="font-mono text-neutral-900 dark:text-neutral-100" dir="ltr">
                {step.peerFingerprint}
              </dd>
            </div>
            <div>
              <dt className="text-tertiary">{t('devices.pair.compare.yours')}</dt>
              <dd className="font-mono text-neutral-900 dark:text-neutral-100" dir="ltr">
                {step.selfFingerprint}
              </dd>
            </div>
          </dl>
          <p className="text-sm text-secondary">{t('devices.pair.compare.instruction')}</p>
          <div className="flex gap-3">
            <Button disabled={busy} onClick={() => void confirmMatch(step)}>
              {t('devices.pair.match')}
            </Button>
            <Button variant="secondary" disabled={busy} onClick={() => void reject(step)}>
              {t('devices.pair.nomatch')}
            </Button>
          </div>
        </div>
      ) : null}

      {step.kind === 'confirmed' ? (
        <p className="text-sm text-secondary" aria-live="polite">
          {t('devices.pair.confirmed')}
        </p>
      ) : null}

      {step.kind === 'done' ? (
        <div className="flex flex-col gap-3" aria-live="polite">
          <Callout tone="success">
            {t('devices.pair.done')} <bdi dir="auto">{step.name}</bdi>
          </Callout>
          <div className="flex">
            <Button variant="secondary" onClick={reset}>
              {t('devices.pair.again')}
            </Button>
          </div>
        </div>
      ) : null}
    </section>
  )
}
