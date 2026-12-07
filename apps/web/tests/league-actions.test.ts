import { describe, expect, it, vi } from 'vitest'
import { parseWholeCount, performAction, pointsAwarded } from '../src/lib/league-actions'

describe('performAction', () => {
  it('reports ok and refreshes after a landed write', async () => {
    const refresh = vi.fn(async () => {})
    const r = await performAction({ write: async () => ({ ok: true }), refresh })
    expect(r.ok).toBe(true)
    expect(r.written).toBe(true)
    expect(r.refreshFailed).toBe(false)
    expect(refresh).toHaveBeenCalledTimes(1)
  })

  it('does not refresh and is not ok when the write throws', async () => {
    const refresh = vi.fn(async () => {})
    const boom = new Error('offline')
    const r = await performAction({
      write: async () => {
        throw boom
      },
      refresh,
    })
    expect(r.ok).toBe(false)
    expect(r.written).toBe(false)
    expect(r.error).toBe(boom)
    expect(refresh).not.toHaveBeenCalled()
  })

  it('keeps a landed write ok when the refresh throws', async () => {
    const r = await performAction({
      write: async () => 1,
      refresh: async () => {
        throw new Error('list failed')
      },
    })
    expect(r.ok).toBe(true)
    expect(r.written).toBe(true)
    expect(r.refreshFailed).toBe(true)
    expect(r.error).toBeNull()
  })

  it('is not ok when the server answered but recorded nothing', async () => {
    const refresh = vi.fn(async () => {})
    const r = await performAction({
      write: async () => ({ awarded: false }),
      refresh,
      check: (res) => (pointsAwarded(res) ? null : 'nobody credited'),
    })
    expect(r.ok).toBe(false)
    expect(r.written).toBe(true)
    expect(r.refusal).toBe('nobody credited')
    expect(refresh).not.toHaveBeenCalled()
  })
})

describe('parseWholeCount', () => {
  it('treats empty text as not given', () => {
    expect(parseWholeCount('')).toEqual({ ok: true, value: null })
    expect(parseWholeCount('   ')).toEqual({ ok: true, value: null })
  })
  it('reads plain whole numbers', () => {
    expect(parseWholeCount('0')).toEqual({ ok: true, value: 0 })
    expect(parseWholeCount(' 42 ')).toEqual({ ok: true, value: 42 })
  })
  it.each(['abc', '-5', '1.5', '1e3', '12 3', '1234567890'])('refuses %s', (text) => {
    expect(parseWholeCount(text)).toEqual({ ok: false })
  })
})

describe('pointsAwarded', () => {
  it('is true only for an explicit awarded true', () => {
    expect(pointsAwarded({ ok: true, awarded: true })).toBe(true)
    expect(pointsAwarded({ ok: true, awarded: false })).toBe(false)
    expect(pointsAwarded(null)).toBe(false)
    expect(pointsAwarded(undefined)).toBe(false)
    expect(pointsAwarded('awarded')).toBe(false)
  })
})
