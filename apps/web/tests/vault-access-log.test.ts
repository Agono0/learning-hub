import { describe, expect, it } from 'vitest'
import { ACCESS_LOG_ACTIONS, ACCESS_LOG_RETENTION_DAYS, acceptsFailedRow, appendAccessRow, readAccessLog, sanitizeRow } from '@learning-hub/core/private-vault/access-log'
import { ACCESS_LOG_KEY } from '@learning-hub/core/private-vault/clipboard'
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

const DAY = 24 * 3600 * 1000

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
  return {
    c,
    storage,
    advance(ms: number) {
      wall += ms
    },
  }
}

describe('local vault access log (ENC-038)', () => {
  it('has the nine spec actions plus the two later rules need', () => {
    expect(ACCESS_LOG_ACTIONS.slice(0, 9)).toEqual([
      'unlock',
      'unlock_failed',
      'lock',
      'copy',
      'item_created',
      'item_updated',
      'item_deleted',
      'export',
      'import',
    ])
    expect(ACCESS_LOG_ACTIONS).toContain('clipboard_clear')
    expect(ACCESS_LOG_ACTIONS).toContain('reveal')
  })

  it('drops anything that is not action, time, item id or field', () => {
    const row = sanitizeRow({
      action: 'copy',
      at: 5,
      itemId: 'a',
      field: 'body',
      value: 'hunter2',
      body: 'hunter2',
    })
    expect(row).toEqual({ action: 'copy', at: 5, itemId: 'a', field: 'body' })
    expect(sanitizeRow({ action: 'nope', at: 1 })).toBeNull()
  })

  it('keeps 90 days and drops older rows', () => {
    expect(ACCESS_LOG_RETENTION_DAYS).toBe(90)
    const s = new MemStorage()
    appendAccessRow(s, ACCESS_LOG_KEY, { action: 'unlock', at: 0 })
    appendAccessRow(s, ACCESS_LOG_KEY, { action: 'lock', at: 89 * DAY })
    const rows = readAccessLog(s, ACCESS_LOG_KEY, 91 * DAY)
    expect(rows.map((r) => r.action)).toEqual(['lock'])
  })

  it('caps failed unlock rows to one a minute', () => {
    const rows = [{ action: 'unlock_failed' as const, at: 10_000 }]
    expect(acceptsFailedRow(rows, 40_000)).toBe(false)
    expect(acceptsFailedRow(rows, 70_000)).toBe(true)
  })

  it('records unlock, item changes and lock on the controller', async () => {
    const { c, advance } = make()
    await c.create('correct horse battery', 'correct horse battery')
    c.lock('manual')
    await c.unlock('correct horse battery')
    const saved = await c.save({ title: 'Card', body: '4111 1111 1111 1111' })
    expect(saved.ok).toBe(true)
    if (saved.ok) {
      advance(1000)
      await c.save({ id: saved.item.id, title: 'Card', body: 'changed' })
      advance(1000)
      c.remove(saved.item.id)
    }
    const actions = c.activity().map((r) => r.action)
    expect(actions).toEqual(['lock', 'unlock', 'item_created', 'item_updated', 'item_deleted'])
  })

  it('never stores a value in the log', async () => {
    const { c, storage } = make()
    await c.create('correct horse battery', 'correct horse battery')
    await c.save({ title: 'Card', body: 'secret-value-here' })
    expect(storage.getItem(ACCESS_LOG_KEY) ?? '').not.toContain('secret-value-here')
  })

  it('answers with nothing while locked', async () => {
    const { c } = make()
    await c.create('correct horse battery', 'correct horse battery')
    await c.save({ title: 'A', body: 'b' })
    expect(c.activity().length).toBe(1)
    c.lock('manual')
    expect(c.activity()).toEqual([])
  })

  it('wipes the log with the vault', async () => {
    const { c, storage } = make()
    await c.create('correct horse battery', 'correct horse battery')
    await c.save({ title: 'A', body: 'b' })
    c.destroy()
    expect(storage.getItem(ACCESS_LOG_KEY)).toBeNull()
  })
})
