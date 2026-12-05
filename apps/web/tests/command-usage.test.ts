import { describe, expect, it } from 'vitest'
import { USAGE_KEY, bumpUsage, loadUsage } from '../src/lib/command-usage'

const mem = (seed: Record<string, string> = {}) => {
  const data = { ...seed }
  return {
    data,
    getItem: (k: string) => data[k] ?? null,
    setItem: (k: string, v: string) => {
      data[k] = v
    },
  }
}

describe('command usage storage', () => {
  it('starts empty and accumulates', () => {
    const s = mem()
    expect(loadUsage(s)).toEqual({})
    bumpUsage('notes.create', 10, s)
    const next = bumpUsage('notes.create', 20, s)
    expect(next['notes.create']).toEqual({ count: 2, last: 20 })
    expect(loadUsage(s)['notes.create']).toEqual({ count: 2, last: 20 })
  })
  it('survives corrupt storage and write failures', () => {
    expect(loadUsage(mem({ [USAGE_KEY]: '{{' }))).toEqual({})
    const bad = {
      getItem: () => null,
      setItem: () => {
        throw new Error('quota')
      },
    }
    expect(bumpUsage('a.b', 1, bad)['a.b']).toEqual({ count: 1, last: 1 })
    expect(loadUsage(null)).toEqual({})
  })
})
