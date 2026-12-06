import { describe, expect, it } from 'vitest'
import { ACCESS_LOG_KEY, CLIPBOARD_CLEAR_MS, SecretClipboard } from '@learning-hub/core/private-vault/clipboard'
import { appendAccessRow, type AccessRow } from '@learning-hub/core/private-vault/access-log'

function env(over: { marker?: boolean; unreadable?: boolean } = {}) {
  let clip = ''
  let now = 1000
  const logs: AccessRow[] = []
  let fn: (() => void) | null = null
  let ms = 0
  let cleared = 0
  return {
    logs,
    set: (v: string) => (clip = v),
    get clip() {
      return clip
    },
    get ms() {
      return ms
    },
    get cleared() {
      return cleared
    },
    run: () => fn?.(),
    e: {
      write: async (t: string) => void (clip = t),
      read: async () => (over.unreadable ? null : clip),
      sensitiveMarker: over.marker ?? false,
      setTimer: (f: () => void, m: number) => {
        fn = f
        ms = m
        return 1
      },
      clearTimer: () => {
        cleared++
        fn = null
      },
      now: () => now++,
      log: (r: AccessRow) => void logs.push(r),
    },
  }
}

describe('SecretClipboard (ENC-094)', () => {
  it('arms a 30 second clear and clears when the hash matches', async () => {
    const h = env()
    const c = new SecretClipboard(h.e)
    const r = await c.copy('item-1', 'hunter2')
    expect(r).toEqual({ ok: true, marked: false, showNote: true })
    expect(h.ms).toBe(CLIPBOARD_CLEAR_MS)
    expect(await c.fire()).toBe('cleared')
    expect(h.clip).toBe('')
    expect(h.logs.map((l) => l.action)).toEqual(['copy', 'clipboard_clear'])
  })
  it('leaves the clipboard alone when it holds something else', async () => {
    const h = env()
    const c = new SecretClipboard(h.e)
    await c.copy('item-1', 'hunter2')
    h.set('something I copied later')
    expect(await c.fire()).toBe('changed')
    expect(h.clip).toBe('something I copied later')
    expect(h.logs.map((l) => l.action)).toEqual(['copy'])
  })
  it('does not clear when the clipboard cannot be read', async () => {
    const h = env({ unreadable: true })
    const c = new SecretClipboard(h.e)
    await c.copy('item-1', 'hunter2')
    expect(await c.fire()).toBe('unreadable')
    expect(h.clip).toBe('hunter2')
  })
  it('re-arms on a second copy and tracks only the latest value', async () => {
    const h = env()
    const c = new SecretClipboard(h.e)
    await c.copy('a', 'first')
    await c.copy('b', 'second')
    expect(h.cleared).toBe(1)
    expect(await c.fire()).toBe('cleared')
    expect(h.logs.at(-1)?.itemId).toBe('b')
  })
  it('shows no note where a sensitive marker exists', async () => {
    const h = env({ marker: true })
    const r = await new SecretClipboard(h.e).copy('a', 'x')
    expect(r).toEqual({ ok: true, marked: true, showNote: false })
  })
  it('never writes the value to the log', async () => {
    const h = env()
    const c = new SecretClipboard(h.e)
    await c.copy('a', 'hunter2')
    await c.fire()
    expect(JSON.stringify(h.logs)).not.toContain('hunter2')
  })
  it('cancel drops the pending clear', async () => {
    const h = env()
    const c = new SecretClipboard(h.e)
    await c.copy('a', 'x')
    c.cancel()
    expect(c.armed).toBe(false)
    expect(await c.fire()).toBe('changed')
  })
  it('keeps the device log to 90 days', () => {
    const m = new Map<string, string>()
    const s = {
      getItem: (k: string) => m.get(k) ?? null,
      setItem: (k: string, v: string) => void m.set(k, v),
      removeItem: (k: string) => void m.delete(k),
    }
    const day = 24 * 3600 * 1000
    appendAccessRow(s, ACCESS_LOG_KEY, { action: 'copy', itemId: 'old', field: 'body', at: 0 })
    const rows = appendAccessRow(s, ACCESS_LOG_KEY, {
      action: 'copy',
      itemId: 'new',
      field: 'body',
      at: 91 * day,
    })
    expect(rows.map((r) => r.itemId)).toEqual(['new'])
    expect(m.has(ACCESS_LOG_KEY)).toBe(true)
  })
})
