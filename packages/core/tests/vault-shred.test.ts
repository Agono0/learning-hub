import { describe, expect, it } from 'vitest'
import {
  ShredError,
  assertKeysFirst,
  runShred,
  shredNotice,
  type ShredStep,
  type ShredStore,
} from '../src/private-vault'

function store(steps: ShredStep[]): ShredStore & { log: unknown[] } {
  const log: unknown[] = []
  return { log, stepsFor: () => steps, logAction: (e) => void log.push(e) }
}

describe('crypto-shredding (ENC-067)', () => {
  it('runs every key step before the first ciphertext step and logs once', async () => {
    const order: string[] = []
    const s = store([
      { kind: 'key', name: 'wrapped passphrase', run: () => void order.push('k1') },
      { kind: 'key', name: 'wrapped recovery', run: () => void order.push('k2') },
      { kind: 'ciphertext', name: 'items', run: () => void order.push('c1') },
    ])
    const r = await runShred(s, 'vault_reset', 'delete', () => 'T')
    expect(order).toEqual(['k1', 'k2', 'c1'])
    expect(r.keysDestroyed).toEqual(['wrapped passphrase', 'wrapped recovery'])
    expect(r.ciphertextRemoved).toEqual(['items'])
    expect(s.log).toEqual([{ scope: 'vault_reset', at: 'T', result: 'done' }])
  })

  it('refuses a plan with a key step after a ciphertext step', () => {
    expect(() =>
      assertKeysFirst([
        { kind: 'ciphertext', name: 'items', run: () => {} },
        { kind: 'key', name: 'late key', run: () => {} },
      ]),
    ).toThrow(ShredError)
  })

  it('stops at a failed key step and removes no ciphertext', async () => {
    const ran: string[] = []
    const s = store([
      {
        kind: 'key',
        name: 'wrapped passphrase',
        run: () => {
          throw new Error('disk')
        },
      },
      { kind: 'ciphertext', name: 'items', run: () => void ran.push('items') },
    ])
    await expect(runShred(s, 'device_wipe', 'delete', () => 'T')).rejects.toMatchObject({
      code: 'step_failed',
      step: 'wrapped passphrase',
    })
    expect(ran).toEqual([])
    expect(s.log).toEqual([
      { scope: 'device_wipe', at: 'T', result: 'failed', failedStep: 'wrapped passphrase' },
    ])
  })

  it('needs the typed word and a non-empty plan', async () => {
    await expect(
      runShred(store([{ kind: 'key', name: 'k', run: () => {} }]), 'vault_reset', 'yes'),
    ).rejects.toMatchObject({
      code: 'confirm_required',
    })
    await expect(runShred(store([]), 'vault_reset', 'delete')).rejects.toMatchObject({
      code: 'nothing_to_do',
    })
  })

  it('names the backup case and the medium limit in every notice', () => {
    for (const scope of ['vault_reset', 'device_wipe', 'account_delete'] as const) {
      const n = shredNotice(scope)
      expect(n.remainsReadable.join(' ')).toMatch(/backup/i)
      expect(n.mediumLimit).toMatch(/not erased/)
    }
  })
})
