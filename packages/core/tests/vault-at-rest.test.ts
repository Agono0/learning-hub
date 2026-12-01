import { describe, expect, it } from 'vitest'
import {
  AT_REST_KEY_BYTES,
  AT_REST_LIMITS,
  AtRestError,
  IDLE_JOB,
  canDisable,
  deriveAtRestKey,
  effectiveMode,
  nextJobState,
  openAtRestKey,
} from '../src/private-vault'

const FAST = { iterations: 10_000 }
const PASS = 'a long enough passphrase'

describe('at-rest key (ENC-055)', () => {
  it('derives a 32 byte key and the same key opens again from the stored parameters', async () => {
    const d = await deriveAtRestKey(PASS, FAST)
    expect(d.key).toHaveLength(AT_REST_KEY_BYTES)
    const again = await openAtRestKey(PASS, d.params)
    expect(Array.from(again)).toEqual(Array.from(d.key))
    expect(JSON.stringify(d.params)).not.toContain(Array.from(d.key).join(','))
  })

  it('says wrong passphrase before the database is touched', async () => {
    const d = await deriveAtRestKey(PASS, FAST)
    await expect(openAtRestKey('some other passphrase', d.params)).rejects.toMatchObject({
      code: 'wrong_passphrase',
    })
  })

  it('uses a fresh salt each time and rejects a weak passphrase', async () => {
    const a = await deriveAtRestKey(PASS, FAST)
    const b = await deriveAtRestKey(PASS, FAST)
    expect(a.params.salt).not.toBe(b.params.salt)
    await expect(deriveAtRestKey('short', FAST)).rejects.toBeInstanceOf(AtRestError)
  })

  it('refuses parameters above the maximum and an unknown KDF', async () => {
    const d = await deriveAtRestKey(PASS, FAST)
    await expect(openAtRestKey(PASS, { ...d.params, iterations: 9_000_000 })).rejects.toMatchObject(
      { code: 'bad_params' },
    )
    await expect(openAtRestKey(PASS, { ...d.params, kdf: 'x' as never })).rejects.toMatchObject({
      code: 'bad_params',
    })
  })
})

describe('rewrite job (ENC-055 rule 5, ENC-062)', () => {
  it('moves idle, running, done and resumes after a failure at the saved cursor', () => {
    let j = nextJobState(IDLE_JOB, { type: 'start', kind: 'enable', total: 10 })
    j = nextJobState(j, { type: 'progress', cursor: 4 })
    j = nextJobState(j, { type: 'fail' })
    expect(effectiveMode('off', j)).toBe('converting')
    j = nextJobState(j, { type: 'resume' })
    expect(j.cursor).toBe(4)
    j = nextJobState(j, { type: 'progress', cursor: 10 })
    j = nextJobState(j, { type: 'finish' })
    expect(j.state).toBe('done')
    expect(effectiveMode('on', j)).toBe('on')
    expect(nextJobState(j, { type: 'reset' })).toEqual(IDLE_JOB)
  })

  it('refuses illegal moves', () => {
    const running = nextJobState(IDLE_JOB, { type: 'start', kind: 'disable', total: 3 })
    expect(() => nextJobState(running, { type: 'start', kind: 'enable', total: 3 })).toThrow(
      AtRestError,
    )
    expect(() => nextJobState(running, { type: 'finish' })).toThrow(AtRestError)
    expect(() => nextJobState(running, { type: 'progress', cursor: 9 })).toThrow(AtRestError)
    const p = nextJobState(running, { type: 'progress', cursor: 2 })
    expect(() => nextJobState(p, { type: 'progress', cursor: 1 })).toThrow(AtRestError)
    expect(() => nextJobState(running, { type: 'reset' })).toThrow(AtRestError)
    expect(() => nextJobState(IDLE_JOB, { type: 'resume' })).toThrow(AtRestError)
  })

  it('turning off needs the typed word and both limits are present', () => {
    expect(canDisable('unencrypted')).toBe(true)
    expect(canDisable('yes')).toBe(false)
    expect(AT_REST_LIMITS).toHaveLength(2)
  })
})
