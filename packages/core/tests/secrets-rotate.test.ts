import { describe, expect, it } from 'vitest'
import {
  REHEARSAL_MONTHS,
  ROTATION_STEPS,
  SIGNING_KEY_OVERLAP_HOURS,
  rehearsalDue,
  rotate,
  rotationRecord,
} from '../src/secrets/rotate'

describe('rotation', () => {
  it('follows the five steps and keeps the old key on a failed verification', () => {
    const failed = rotate({ verified: false, isASigningKey: true })
    expect(failed.steps).toEqual(ROTATION_STEPS)
    expect(failed.oldKeyKeptOnFailure).toBe(true)
    expect(failed.alertRaised).toBe(true)
    expect(failed.newKeyRemovedByTheNextRun).toBe(true)
    expect(failed.serviceKeepsRunning).toBe(true)
  })

  it('gives a signing key a twenty four hour overlap', () => {
    expect(rotate({ verified: true, isASigningKey: true }).overlapHours).toBe(
      SIGNING_KEY_OVERLAP_HOURS,
    )
    expect(rotate({ verified: true, isASigningKey: false }).overlapHours).toBe(0)
  })

  it('clears the failure flags once the rotation verifies', () => {
    const ok = rotate({ verified: true, isASigningKey: true })
    expect(ok.oldKeyKeptOnFailure).toBe(false)
    expect(ok.alertRaised).toBe(false)
  })
})

describe('rotation record', () => {
  it('holds the operator and the key name and no value', () => {
    const record = rotationRecord({ operator: 'op-1', keyName: 'sessionSigning' })
    expect(record.fields).toEqual(['operator', 'keyName', 'startedAt', 'finishedAt', 'result'])
    expect(record.holdsAValue).toBe(false)
    expect(record.operator).toBe('op-1')
    expect(record.keyName).toBe('sessionSigning')
  })
})

describe('rehearsal', () => {
  it('is due once a year', () => {
    expect(rehearsalDue({ monthsSinceLast: 11 }).due).toBe(false)
    expect(rehearsalDue({ monthsSinceLast: REHEARSAL_MONTHS }).due).toBe(true)
    expect(rehearsalDue({ monthsSinceLast: 13 }).resultRecorded).toBe(true)
  })
})
