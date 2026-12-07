import { describe, expect, it, vi } from 'vitest'

const params = vi.hoisted(() => ({ current: new URLSearchParams() }))
vi.mock('next/navigation', () => ({ useSearchParams: () => params.current }))

import { useIdParam } from '@/lib/use-id-param'

const idFor = (qs: string, name?: string) => {
  params.current = new URLSearchParams(qs)
  // biome-ignore lint/correctness/useHookAtTopLevel: useIdParam only reads the mocked useSearchParams, there is no React render here
  return useIdParam(name)
}

describe('useIdParam (static-export pages read ?id= instead of [id])', () => {
  it('returns a positive integer id', () => {
    expect(idFor('id=42')).toBe(42)
  })
  it('is null when the param is absent', () => {
    expect(idFor('')).toBeNull()
  })
  it('rejects zero, negatives, fractions and non-numbers', () => {
    for (const bad of ['0', '-3', '1.5', 'abc', '', '1e2x']) expect(idFor(`id=${bad}`)).toBeNull()
  })
  it('reads a custom param name and ignores the default one', () => {
    expect(idFor('id=1&lesson=9', 'lesson')).toBe(9)
    expect(idFor('lesson=9')).toBeNull()
  })
})
