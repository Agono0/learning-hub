import { describe, expect, it } from 'vitest'
import {
  HEALTH_CACHE_MS,
  KEY_STATE_STALE_MS,
  LOCAL_FEATURES,
  OFFLINE_BACKOFF_AFTER_MS,
  OFFLINE_DAY_MS,
  OFFLINE_LIMITS,
  OFFLINE_RETRY_INTERVAL_MS,
  RESUME_STEPS,
  RESUME_SUMMARY_AFTER_MS,
  SERVICE_TROUBLE_AFTER_ATTEMPTS,
  SPINNER_MAX_MS,
  SUPPORT_BUNDLE_EXCLUDED,
  SUPPORT_BUNDLE_FIELDS,
  SUPPORT_BUNDLE_MAX_BYTES,
  SUPPORT_SCRIPT_FIRST_LINE,
  WAITING_FEATURES,
  WAITING_LIST_CAP,
  advisesStopEditing,
  afterAttempt,
  blocksEditor,
  blocksWithModal,
  buildSupportBundle,
  bundleFits,
  canOpenItem,
  capWaitingList,
  ceremonyFinished,
  claimsActive,
  claimsUpToDateOffline,
  clearsMarker,
  completionNotice,
  copyTable,
  dayLongOffline,
  deletesCachedItemsDuringOutage,
  deviceStatus,
  epochRefusalTemplate,
  errorCopy,
  featureState,
  healthCacheFresh,
  incompleteMessage,
  keyStateFetchedBeforeReplay,
  keyStateIsStale,
  lowersProtection,
  mayCreateItem,
  noticesOnCompletion,
  noticesWhileRunning,
  outageLogFields,
  outageMs,
  promisesRecoveryTime,
  refusalIsNetworkProblem,
  registrationKey,
  restartPlan,
  resumeOrder,
  retriesRegistration,
  retryDelayMs,
  retryIntervalMs,
  rotationBlockedRow,
  scriptFirstLine,
  sharedItemMarker,
  showsSummary,
  spinnerNeedsMessage,
  statusLine,
  supportSeesRegionHealth,
  unsentMarker,
  unknownStatusLine,
  vaultOfflineState,
  waitingIsFailure,
  writeAllowed,
  writeEpoch,
  type SupportBundleFacts,
  type WaitingAction,
} from '../src/private-vault'
import type { CachedKeyState } from '../src/private-vault/key-state'
import type { CeremonyMarker } from '../src/private-vault/ceremony'
// These four the barrel resolves to the modules that had the names on main first; this suite
// exercises this lane's own versions, so it imports them from the lane's modules directly.
import { remoteOnlyRow, firstUnlockNeedsService } from '../src/private-vault/offline-state'
import { resumeFrom } from '../src/private-vault/resume'
import { shortCode } from '../src/private-vault/support-bundle'

const T0 = 1_700_000_000_000
const MINUTE = 60_000
const HOUR = 60 * MINUTE

const offline = (now: number, outageStartedAt: number | null, lastSyncAt: number | null = T0) => ({
  now,
  outageStartedAt,
  lastSyncAt,
})

describe('offline state', () => {
  it('shows one state with the last sync time, and nothing while online', () => {
    expect(vaultOfflineState(offline(T0 + HOUR, null))).toBeNull()
    expect(vaultOfflineState(offline(T0 + HOUR, T0))).toEqual({
      template: 'privatevault.offline.state',
      lastSyncAt: T0,
    })
  })

  it('reports a null last sync for a device that never synced', () => {
    expect(vaultOfflineState(offline(T0, T0 - MINUTE, null))?.lastSyncAt).toBeNull()
  })

  it('says a day has passed only after a day, and keeps the last sync time', () => {
    expect(dayLongOffline(offline(T0 + OFFLINE_DAY_MS - 1, T0))).toBeNull()
    expect(dayLongOffline(offline(T0 + OFFLINE_DAY_MS, T0))).toEqual({
      template: 'privatevault.offline.dayLong',
      lastSyncAt: T0,
    })
    expect(dayLongOffline(offline(T0 + OFFLINE_DAY_MS, null))).toBeNull()
  })

  it('never blocks the editor or deletes a cached item', () => {
    expect(blocksEditor()).toBe(false)
    expect(deletesCachedItemsDuringOutage()).toBe(false)
  })

  it('marks a remote only row as needing a connection, not as an error', () => {
    expect(remoteOnlyRow(true)).toEqual({ needsConnection: true, error: false })
    expect(remoteOnlyRow(false)).toBeNull()
  })

  it('needs the service for a first unlock and not for a later one', () => {
    expect(firstUnlockNeedsService(false)).toBe(true)
    expect(firstUnlockNeedsService(true)).toBe(false)
  })

  it('backs the retry cadence off after fifteen minutes', () => {
    expect(retryIntervalMs(offline(T0 + 1, T0))).toBe(1_000)
    expect(retryIntervalMs(offline(T0 + OFFLINE_BACKOFF_AFTER_MS - 1, T0))).toBe(1_000)
    expect(retryIntervalMs(offline(T0 + OFFLINE_BACKOFF_AFTER_MS, T0))).toBe(
      OFFLINE_RETRY_INTERVAL_MS,
    )
    expect(retryIntervalMs(offline(T0, null))).toBe(1_000)
  })

  it('measures the outage from its own start and never goes negative', () => {
    expect(outageMs(offline(T0 + MINUTE, T0))).toBe(MINUTE)
    expect(outageMs(offline(T0 - MINUTE, T0))).toBe(0)
    expect(outageMs(offline(T0, null))).toBe(0)
  })
})

describe('shared items during an outage', () => {
  it('marks every shared item with its last synced time', () => {
    expect(sharedItemMarker(T0)).toEqual({
      template: 'privatevault.offline.mayHaveChanged',
      lastSyncedAt: T0,
    })
  })

  it('never claims an item is up to date while offline', () => {
    expect(claimsUpToDateOffline()).toBe(false)
  })

  it('names a rotation blocked item and never asks the person to stop editing', () => {
    expect(rotationBlockedRow()).toEqual({ template: 'privatevault.offline.rotationPending' })
    expect(advisesStopEditing()).toBe(false)
  })

  it('logs the outage window and nothing else', () => {
    expect(outageLogFields()).toEqual(['outageStartedAt', 'outageEndedAt'])
  })

  it('states the seven limits and never lowers protection or promises a recovery time', () => {
    expect(OFFLINE_LIMITS).toHaveLength(7)
    expect(new Set(OFFLINE_LIMITS).size).toBe(7)
    expect(lowersProtection()).toBe(false)
    expect(promisesRecoveryTime()).toBe(false)
  })
})

describe('what waits and what does not', () => {
  it('splits local features from waiting ones', () => {
    for (const feature of LOCAL_FEATURES) expect(featureState(feature)).toBe('local')
    for (const feature of WAITING_FEATURES) expect(featureState(feature)).toBe('waiting')
    expect(LOCAL_FEATURES.some((f) => (WAITING_FEATURES as readonly string[]).includes(f))).toBe(
      false,
    )
  })

  it('keeps editing and unlocking local', () => {
    expect(featureState('edit')).toBe('local')
    expect(featureState('unlock')).toBe('local')
    expect(featureState('sync')).toBe('waiting')
  })

  it('shows waiting as waiting, never as a failure', () => {
    expect(waitingIsFailure()).toBe(false)
    expect(unsentMarker()).toEqual({ template: 'privatevault.queue.unsent' })
  })

  it('keeps every row below the cap', () => {
    const rows: WaitingAction[] = Array.from({ length: 3 }, (_, i) => ({
      action: 'sync',
      itemId: `item-${i}`,
      reason: null,
    }))
    const list = capWaitingList(rows)
    expect(list.rows).toHaveLength(3)
    expect(list.summarised).toBe(0)
    expect(list.rows).not.toBe(rows)
  })

  it('summarises the oldest rows past the cap instead of dropping them silently', () => {
    const rows: WaitingAction[] = Array.from({ length: WAITING_LIST_CAP + 5 }, (_, i) => ({
      action: 'sync',
      itemId: `item-${i}`,
      reason: null,
    }))
    const list = capWaitingList(rows)
    expect(list.rows).toHaveLength(WAITING_LIST_CAP)
    expect(list.summarised).toBe(5)
    expect(list.rows[list.rows.length - 1]?.itemId).toBe(`item-${WAITING_LIST_CAP + 4}`)
  })

  it('clears an entry on success and keeps it with its reason on failure', () => {
    const action: WaitingAction = { action: 'sync', itemId: 'item-1', reason: null }
    expect(afterAttempt(action, true, null)).toBeNull()
    expect(afterAttempt(action, false, 'refused')).toEqual({ ...action, reason: 'refused' })
  })
})

describe('key state without the service', () => {
  const cached = (fetchedAt: number): CachedKeyState => ({ epoch: 7, generation: 2, fetchedAt })

  it('treats a month old cache as stale', () => {
    expect(keyStateIsStale(cached(T0), T0 + KEY_STATE_STALE_MS)).toBe(false)
    expect(keyStateIsStale(cached(T0), T0 + KEY_STATE_STALE_MS + 1)).toBe(true)
  })

  it('opens an item from a known epoch and refuses an unknown one', () => {
    expect(canOpenItem(cached(T0), 7)).toEqual({ ok: true, value: true })
    expect(canOpenItem(cached(T0), 6)).toEqual({ ok: true, value: true })
    expect(canOpenItem(cached(T0), 8)).toEqual({ ok: false, denial: 'epoch_unknown' })
  })

  it('names a connection as the next step for an unknown epoch', () => {
    expect(epochRefusalTemplate()).toBe('privatevault.offline.needsConnection')
  })

  it('never claims the device is active while it cannot reach the service', () => {
    expect(deviceStatus(true)).toBe('known')
    expect(deviceStatus(false)).toBe('unknown')
    expect(claimsActive()).toBe(false)
    expect(unknownStatusLine()).toEqual({
      template: 'privatevault.offline.deviceStatusUnknown',
      once: true,
    })
  })

  it('records the epoch a local write used', () => {
    expect(writeEpoch(cached(T0))).toBe(7)
  })

  it('fetches key state before the queue replays', () => {
    expect(keyStateFetchedBeforeReplay()).toBe(true)
  })

  it('blocks writes on a stale cache and allows them on a fresh one', () => {
    expect(writeAllowed(cached(T0), T0 + HOUR)).toEqual({ ok: true, value: true })
    expect(writeAllowed(cached(T0), T0 + KEY_STATE_STALE_MS + 1)).toEqual({
      ok: false,
      denial: 'stale_state',
    })
  })
})

describe('telling an outage from an error', () => {
  it('gives each case its own copy and exactly one next step', () => {
    const network = errorCopy('network')
    const service = errorCopy('service')
    const refused = errorCopy('refused')
    expect(network.nextStep).toBe('wait')
    expect(service.nextStep).toBe('retry')
    expect(refused.nextStep).toBe('contact-support')
    const templates = [network.template, service.template, refused.template]
    expect(new Set(templates).size).toBe(3)
  })

  it('never describes a refusal as a network problem', () => {
    expect(refusalIsNetworkProblem()).toBe(false)
  })

  it('shows the health state only when the service is in trouble', () => {
    expect(statusLine('ok')).toBeNull()
    expect(statusLine('unknown')).toBeNull()
    expect(statusLine('trouble')).toEqual({
      template: 'privatevault.status.serviceTrouble',
      source: 'health',
      state: 'trouble',
    })
  })

  it('caches the health state for a minute', () => {
    expect(healthCacheFresh(T0, T0 + HEALTH_CACHE_MS - 1)).toBe(true)
    expect(healthCacheFresh(T0, T0 + HEALTH_CACHE_MS)).toBe(false)
  })

  it('asks for a message once the spinner passes ten seconds', () => {
    expect(spinnerNeedsMessage(SPINNER_MAX_MS)).toBe(false)
    expect(spinnerNeedsMessage(SPINNER_MAX_MS + 1)).toBe(true)
  })

  it('keeps the three copies in one table', () => {
    expect(copyTable().map((c) => c.kind)).toEqual(['network', 'service', 'refused'])
    expect(SERVICE_TROUBLE_AFTER_ATTEMPTS).toBe(3)
  })
})

describe('coming back after an outage', () => {
  it('runs key state, then the person edits, then catch up', () => {
    expect(resumeOrder()).toEqual(['key-state', 'queue-replay', 'catch-up'])
    expect(RESUME_STEPS).toHaveLength(3)
  })

  it('resumes from the step that failed instead of from the beginning', () => {
    expect(resumeFrom('key-state')).toEqual(['key-state', 'queue-replay', 'catch-up'])
    expect(resumeFrom('queue-replay')).toEqual(['queue-replay', 'catch-up'])
    expect(resumeFrom('catch-up')).toEqual(['catch-up'])
  })

  it('never blocks the app with a modal', () => {
    expect(blocksWithModal()).toBe(false)
  })

  it('summarises only past thirty seconds', () => {
    expect(showsSummary(RESUME_SUMMARY_AFTER_MS - 1)).toBe(false)
    expect(showsSummary(RESUME_SUMMARY_AFTER_MS)).toBe(true)
  })

  it('sends one notice when it completes and none while it runs', () => {
    expect(noticesWhileRunning()).toBe(0)
    expect(noticesOnCompletion()).toBe(1)
    expect(completionNotice()).toEqual({ template: 'privatevault.resume.done' })
  })

  it('backs the retry off and caps it at a minute', () => {
    expect(retryDelayMs(0)).toBe(1_000)
    expect(retryDelayMs(1)).toBe(2_000)
    expect(retryDelayMs(3)).toBe(8_000)
    expect(retryDelayMs(20)).toBe(60_000)
    expect(retryDelayMs(-1)).toBe(1_000)
  })
})

describe('an outage during the key ceremony', () => {
  const marker = (step: CeremonyMarker['step']): CeremonyMarker => ({ step, deviceId: 'device-1' })

  it('treats only a confirmed marker as finished', () => {
    expect(ceremonyFinished(marker('confirmed'))).toBe(true)
    expect(ceremonyFinished(marker('registered'))).toBe(false)
    expect(ceremonyFinished(null)).toBe(false)
  })

  it('deletes partial key material before starting again', () => {
    expect(restartPlan(marker('key-made')).deletePartialKeyMaterial).toBe(true)
    expect(restartPlan(null).deletePartialKeyMaterial).toBe(true)
    expect(restartPlan(marker('confirmed')).deletePartialKeyMaterial).toBe(false)
  })

  it('never allows an item before the ceremony finishes', () => {
    expect(restartPlan(marker('started')).mayCreateItems).toBe(false)
    expect(mayCreateItem(marker('confirmed'))).toEqual({ ok: true, value: true })
    expect(mayCreateItem(marker('registered'))).toEqual({
      ok: false,
      denial: 'ceremony_incomplete',
    })
    expect(mayCreateItem(null)).toEqual({ ok: false, denial: 'ceremony_incomplete' })
  })

  it('keys registration by device id so a retry makes one device', () => {
    expect(registrationKey('device-1')).toBe('device:device-1')
    expect(registrationKey('device-1')).toBe(registrationKey('device-1'))
    expect(registrationKey('device-2')).not.toBe(registrationKey('device-1'))
  })

  it('retries registration for a ceremony that got its key out', () => {
    expect(retriesRegistration(marker('key-made'))).toBe(true)
    expect(retriesRegistration(marker('registered'))).toBe(true)
    expect(retriesRegistration(marker('started'))).toBe(false)
    expect(retriesRegistration(null)).toBe(false)
  })

  it('clears the marker only after the service confirms', () => {
    expect(clearsMarker(true)).toBe(true)
    expect(clearsMarker(false)).toBe(false)
  })

  it('shows one message that offers the retry', () => {
    expect(incompleteMessage()).toEqual({
      template: 'privatevault.ceremony.incomplete',
      retryAction: true,
    })
  })
})

describe('support during an outage', () => {
  const facts: SupportBundleFacts = {
    lastSyncAt: T0,
    queueCount: 4,
    offlineState: 'offline',
    outageLogLines: ['12:01 offline', '12:06 offline'],
  }

  it('builds a bundle from state fields only', () => {
    const bundle = buildSupportBundle(facts)
    expect(Object.keys(bundle.fields).sort()).toEqual([...SUPPORT_BUNDLE_FIELDS].sort())
    expect(bundle.fields.queueCount).toBe(4)
    expect(bundle.generatedLocally).toBe(true)
  })

  it('never carries content, a pin, a recovery code or a key', () => {
    const bundle = buildSupportBundle(facts)
    const serialised = JSON.stringify(bundle)
    for (const field of SUPPORT_BUNDLE_EXCLUDED) expect(serialised).not.toContain(`"${field}":`)
    expect(SUPPORT_BUNDLE_EXCLUDED).toContain('item-content')
    expect(SUPPORT_BUNDLE_EXCLUDED).toContain('vault-key')
  })

  it('copies the log lines instead of sharing the array', () => {
    const lines = ['a']
    const bundle = buildSupportBundle({ ...facts, outageLogLines: lines })
    lines.push('b')
    expect(bundle.fields.outageLogLines).toEqual(['a'])
  })

  it('normalises a negative queue count', () => {
    expect(buildSupportBundle({ ...facts, queueCount: -3 }).fields.queueCount).toBe(0)
  })

  it('checks the one megabyte cap before an export', () => {
    expect(bundleFits(SUPPORT_BUNDLE_MAX_BYTES)).toBe(true)
    expect(bundleFits(SUPPORT_BUNDLE_MAX_BYTES + 1)).toBe(false)
  })

  it('derives a stable short code that carries none of the fields', () => {
    const code = shortCode(facts)
    expect(code).toMatch(/^LH-[0-9A-F]{6}$/)
    expect(code).toBe(shortCode({ ...facts }))
    expect(code).not.toBe(shortCode({ ...facts, queueCount: 5 }))
    expect(code).not.toContain(String(facts.lastSyncAt))
    expect(code).not.toContain('offline')
  })

  it('gives support the region health and puts the no secrets rule first', () => {
    expect(supportSeesRegionHealth()).toBe(true)
    expect(scriptFirstLine()).toBe(SUPPORT_SCRIPT_FIRST_LINE)
    expect(SUPPORT_SCRIPT_FIRST_LINE).toBe('never-ask-for-secrets')
  })
})
