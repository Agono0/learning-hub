import { describe, expect, it } from 'vitest'
import { ACCESS_LOG_KEY } from '@learning-hub/core/private-vault/clipboard'
import { canReveal, nextRevealState, revealOutcome } from '@learning-hub/core/private-vault/reveal'
import { PrivateVaultController, type StorageLike } from '../src/lib/private-vault-controller'

class MemStorage implements StorageLike {
  data = new Map<string, string>()
  getItem(k: string) {
    return this.data.get(k) ?? null
  }
  setItem(k: string, v: string) {
    this.data.set(k, v)
  }
  removeItem(k: string) {
    this.data.delete(k)
  }
}

function make() {
  const storage = new MemStorage()
  let wall = 1_700_000_000_000
  let n = 0
  const c = new PrivateVaultController({
    storage,
    now: () => wall,
    mono: () => wall,
    bootId: 'boot-1',
    newId: () => `id-${++n}`,
    iterations: 10_000,
  })
  return { c, storage, advance: (ms: number) => (wall += ms) }
}

describe('reveal requires an unlocked vault (ENC-098)', () => {
  it('refuses a reveal while locked, with the locked sentence', async () => {
    const { c } = make()
    await c.create('correct horse battery', 'correct horse battery')
    const saved = await c.save({ title: 'Card', body: '4111' })
    c.lock('manual')
    expect(canReveal('locked')).toBe(false)
    const r = await c.reveal(saved.ok ? saved.item.id : 'x')
    expect(r).toEqual({ ok: false, error: 'locked' })
  })

  it('serves a reveal while unlocked and logs it once', async () => {
    const { c } = make()
    await c.create('correct horse battery', 'correct horse battery')
    const saved = await c.save({ title: 'Card', body: '4111' })
    const id = saved.ok ? saved.item.id : 'x'
    const r = await c.reveal(id)
    expect(r.ok && r.item.body).toBe('4111')
    expect(c.activity().filter((row) => row.action === 'reveal')).toHaveLength(1)
  })

  it('drops a reveal that finishes after a lock', async () => {
    const { c } = make()
    await c.create('correct horse battery', 'correct horse battery')
    const saved = await c.save({ title: 'Card', body: '4111' })
    const id = saved.ok ? saved.item.id : 'x'
    const pending = c.reveal(id)
    c.lock('manual') // the lock lands while the reveal is still opening
    const r = await pending
    expect(r).toEqual({ ok: false, error: 'locked' })
    expect(c.activity()).toEqual([])
  })

  it('writes no row for a refused reveal', async () => {
    const { c, storage } = make()
    await c.create('correct horse battery', 'correct horse battery')
    c.lock('manual')
    await c.reveal('missing')
    expect(storage.getItem(ACCESS_LOG_KEY) ?? '').not.toContain('reveal')
  })

  it('reads the state at the call, not at render', () => {
    expect(revealOutcome({ stateAtCall: 'locked', unlockedAtFinish: true })).toBe('refuse')
    expect(revealOutcome({ stateAtCall: 'unlocked', unlockedAtFinish: false })).toBe('refuse')
    expect(revealOutcome({ stateAtCall: 'unlocked', unlockedAtFinish: true })).toBe('serve')
  })

  it('masks the previous item when another is selected', () => {
    expect(nextRevealState({ revealedItemId: 'a' }, { type: 'select', itemId: 'b' })).toEqual({
      revealedItemId: 'b',
    })
    for (const type of ['close', 'lock', 'blur'] as const) {
      expect(nextRevealState({ revealedItemId: 'a' }, { type })).toEqual({ revealedItemId: null })
    }
  })
})
