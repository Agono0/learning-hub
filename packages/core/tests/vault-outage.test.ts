import { describe, expect, it } from 'vitest'

import {
  CACHED_KEY_STATE_MAX_DAYS,
  HEALTH_CACHE_MS,
  LOCAL_ACTIONS,
  LONG_OUTAGE_MS,
  OFFLINE_BACKOFF_AFTER_MS,
  OUTAGE_LIMITS,
  SPINNER_MAX_MS,
  SUPPORT_BUNDLE_CAP_BYTES,
  WAITING_ACTIONS,
  WAITING_LIST_CAP,
  accessLostDuringOutage,
  cachedKeyState,
  ceremonyRegistrationRetry,
  ceremonyRestart,
  deviceStatusWhileOffline,
  failureCopy,
  firstUnlockNeedsService,
  itemFromUnknownEpoch,
  localActions,
  localWriteDuringOutage,
  outageBackoff,
  outageLimits,
  outageLog,
  reconnectionOrder,
  refusedIsNeverNetwork,
  remoteOnlyRow,
  resumeCompletion,
  resumeStepFailure,
  serviceErrorPersists,
  sharedItemOffline,
  shortCode,
  spinnerRule,
  supportBundle,
  waitingActions,
  waitingList,
  waitingOutcome,
  worksOffline,
} from '../src/private-vault/outage'

const MIN = 60 * 1000
const DAY = 24 * 60 * MIN

describe('the vault works with no service', () => {
  it('unlocks, opens a cached item, edits and searches locally', () => {
    const state = worksOffline()
    expect(state.unlock).toBe(true)
    expect(state.cachedItemOpens).toBe(true)
    expect(state.editQueues).toBe(true)
    expect(state.localSearch).toBe(true)
    expect(state.blocksTheList).toBe(false)
    expect(state.showsOfflineInOnePlace).toBe(true)
  })

  it('says a remote only item needs a connection rather than showing an error', () => {
    expect(remoteOnlyRow()).toEqual({ needsConnection: true, showsError: false })
  })

  it('cannot unlock offline on a device that never unlocked', () => {
    expect(firstUnlockNeedsService()).toEqual({
      offlineUnlock: false,
      reason: 'ceremonyNeedsService',
    })
  })
})

describe('when key state cannot be fetched', () => {
  it('uses the cached epoch and generation, and treats one older than thirty days as unknown', () => {
    expect(CACHED_KEY_STATE_MAX_DAYS).toBe(30)
    expect(cachedKeyState({ epoch: 3, generation: 2, ageDays: 5 })).toEqual({
      usable: true,
      treatedAsUnknown: false,
      epoch: 3,
      generation: 2,
    })
    expect(cachedKeyState({ epoch: 3, generation: 2, ageDays: 31 })).toEqual({
      usable: false,
      treatedAsUnknown: true,
      epoch: null,
      generation: null,
    })
  })

  it('opens items whose epoch it holds and refuses the rest with one message', () => {
    expect(itemFromUnknownEpoch({ itemEpoch: 3, heldEpochs: [3, 4] })).toEqual({
      opens: true,
      message: null,
    })
    expect(itemFromUnknownEpoch({ itemEpoch: 5, heldEpochs: [3, 4] })).toEqual({
      opens: false,
      message: 'vault.outage.needsConnection',
    })
  })

  it('never claims the device is active while offline', () => {
    expect(deviceStatusWhileOffline()).toEqual({
      claimsActive: false,
      status: 'unknown',
      oneLineOnly: true,
    })
  })

  it('records the epoch on a local write', () => {
    expect(localWriteDuringOutage({ epoch: 4 })).toEqual({
      allowed: true,
      envelopeRecordsEpoch: 4,
    })
  })
})

describe('what waits and what does not', () => {
  it('lists six local actions and five waiting ones', () => {
    expect(LOCAL_ACTIONS).toHaveLength(6)
    expect(WAITING_ACTIONS).toHaveLength(5)
    expect(localActions()).toEqual([...LOCAL_ACTIONS])
    expect(waitingActions()).toEqual([...WAITING_ACTIONS])
    expect(WAITING_ACTIONS).toContain('shareWithSomeoneNew')
  })

  it('caps the waiting list at two hundred and summarises the rest', () => {
    expect(WAITING_LIST_CAP).toBe(200)
    const entries = Array.from({ length: 205 }, (_, index) => ({
      action: 'sync',
      itemId: `i${index}`,
    }))
    const list = waitingList({ entries })
    expect(list.shown).toHaveLength(200)
    expect(list.summarised).toBe(5)
    expect(list.dropsSilently).toBe(false)
  })

  it('shows a waiting action as waiting, and keeps it on failure with a reason', () => {
    expect(waitingOutcome({ succeeded: false })).toEqual({
      cleared: false,
      keptWithReason: true,
      shownAsFailed: false,
    })
    expect(waitingOutcome({ succeeded: true }).cleared).toBe(true)
  })
})

describe('telling an outage from an error', () => {
  it('gives each kind its own copy and exactly one next step', () => {
    expect(failureCopy('network')).toEqual({ key: 'vault.outage.network', nextStep: 'wait' })
    expect(failureCopy('serviceError').nextStep).toBe('retry')
    expect(failureCopy('refused').nextStep).toBe('contactSupport')
  })

  it('shows a status line after three attempts, sourced from health and cached for a minute', () => {
    expect(HEALTH_CACHE_MS).toBe(MIN)
    expect(serviceErrorPersists({ attempts: 2 }).statusLine).toBe(false)
    const persists = serviceErrorPersists({ attempts: 3 })
    expect(persists.statusLine).toBe(true)
    expect(persists.sourcedFromHealth).toBe(true)
    expect(persists.cachedForMs).toBe(MIN)
  })

  it('never describes a refused request as a network problem', () => {
    expect(refusedIsNeverNetwork()).toEqual({
      describedAsNetwork: false,
      wouldHideSecurityEvent: true,
    })
  })

  it('never spins more than ten seconds without a message and a way out', () => {
    expect(SPINNER_MAX_MS).toBe(10 * 1000)
    expect(spinnerRule({ waitedMs: 12_000 })).toEqual({
      messageAfterMs: SPINNER_MAX_MS,
      wayOut: true,
      spinsForever: false,
    })
  })
})

describe('coming back after an outage', () => {
  it('fetches key state, replays the queue, then catches up', () => {
    expect(reconnectionOrder()).toEqual(['keyState', 'writeQueue', 'catchUp'])
  })

  it('restarts from the failed step rather than the beginning', () => {
    const failure = resumeStepFailure({ failedStep: 1, steps: 3 })
    expect(failure.stops).toBe(true)
    expect(failure.retriesWithBackoff).toBe(true)
    expect(failure.restartsFrom).toBe(1)
    expect(failure.restartsFromBeginning).toBe(false)
  })

  it('shows one notice, a summary only for a long resume, and no modal', () => {
    expect(resumeCompletion({ ranMs: 5_000 })).toEqual({
      oneNotice: true,
      showsCatchUpSummary: false,
      modalBlocks: false,
    })
    expect(resumeCompletion({ ranMs: 40_000 }).showsCatchUpSummary).toBe(true)
  })
})

describe('a long outage', () => {
  it('backs off to one attempt a minute after fifteen minutes', () => {
    expect(OFFLINE_BACKOFF_AFTER_MS).toBe(15 * MIN)
    expect(outageBackoff({ offlineMs: 10 * MIN }).intervalMs).toBe(5_000)
    expect(outageBackoff({ offlineMs: 20 * MIN }).intervalMs).toBe(MIN)
  })

  it('says the vault has not synced in a day after twenty four hours', () => {
    expect(LONG_OUTAGE_MS).toBe(DAY)
    expect(outageBackoff({ offlineMs: DAY + 1 }).saysNotSyncedInADay).toBe(true)
    expect(outageBackoff({ offlineMs: 2 * MIN }).saysNotSyncedInADay).toBe(false)
  })

  it('never deletes cached items and logs the outage without content', () => {
    expect(outageBackoff({ offlineMs: 3 * DAY }).deletesCachedItems).toBe(false)
    expect(outageLog({ startedAt: 10, endedAt: 20 })).toEqual({
      start: 10,
      end: 20,
      includesContent: false,
    })
  })
})

describe('an outage during the key ceremony', () => {
  it('deletes partial key material on a restart and allows no item before it finishes', () => {
    const restart = ceremonyRestart({ marker: { finished: false, serviceConfirmed: false } })
    expect(restart.deletesPartialKeyMaterial).toBe(true)
    expect(restart.canCreateItem).toBe(false)
    expect(restart.message).toEqual({ key: 'vault.outage.ceremonyUnfinished' })
  })

  it('retries the registration idempotently and clears the marker only after confirmation', () => {
    const retry = ceremonyRegistrationRetry({
      marker: { finished: true, serviceConfirmed: false },
      sameDeviceId: true,
    })
    expect(retry.retriesOnNextStart).toBe(true)
    expect(retry.devicesCreated).toBe(1)
    expect(retry.idempotent).toBe(true)
    expect(retry.clearsMarkerOnlyAfterConfirmation).toBe(true)
    expect(
      ceremonyRegistrationRetry({
        marker: { finished: true, serviceConfirmed: true },
        sameDeviceId: true,
      }).retriesOnNextStart,
    ).toBe(false)
  })
})

describe('outage and shared vaults', () => {
  it('marks every shared item with its last synced time and never claims it is current', () => {
    const shared = sharedItemOffline()
    expect(shared.showsLastSyncedTime).toBe(true)
    expect(shared.markerOnEverySharedItem).toBe(true)
    expect(shared.editingAllowed).toBe(true)
    expect(shared.claimsUpToDate).toBe(false)
  })

  it('learns about lost access at the resume and removes the item then', () => {
    expect(accessLostDuringOutage()).toEqual({ learnedAtResume: true, removedThen: true })
  })
})

describe('support during an outage', () => {
  it('produces the bundle locally with numbers and no content', () => {
    const bundle = supportBundle()
    expect(bundle.generatedLocally).toBe(true)
    expect(bundle.worksOffline).toBe(true)
    expect(bundle.capBytes).toBe(SUPPORT_BUNDLE_CAP_BYTES)
    expect(bundle.includesContent).toBe(false)
    expect(bundle.asksForPinOrKey).toBe(false)
    expect(bundle.listsExclusions).toBe(true)
    expect(bundle.includes).toContain('lastSyncTime')
  })

  it('offers a short code that maps to the same fields', () => {
    expect(shortCode()).toEqual({
      onScreen: true,
      mapsToSameFields: true,
      includesContent: false,
    })
  })
})

describe('what local first cannot promise during an outage', () => {
  it('states seven limits and lowers no encryption rule', () => {
    expect(OUTAGE_LIMITS).toHaveLength(7)
    expect(outageLimits()).toEqual([...OUTAGE_LIMITS])
    expect(OUTAGE_LIMITS).toContain('aNeverUnlockedDeviceCannotStart')
    expect(OUTAGE_LIMITS).toContain('noEncryptionRuleIsLowered')
  })
})
