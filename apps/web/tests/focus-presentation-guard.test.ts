import { describe, expect, it, vi } from 'vitest'
import { holdPresentationWhile } from '../src/lib/focus-presentation-guard'

describe('holdPresentationWhile', () => {
  it('asks for the presentation first and keeps it when the start works', async () => {
    const order: string[] = []
    const result = await holdPresentationWhile(
      () => void order.push('request'),
      () => void order.push('release'),
      async () => {
        order.push('run')
        return 'ok'
      },
    )
    expect(result).toBe('ok')
    expect(order).toEqual(['request', 'run'])
  })

  it('gives the presentation back and rethrows when the start fails', async () => {
    const release = vi.fn()
    const boom = new Error('refused')
    await expect(
      holdPresentationWhile(
        () => {},
        release,
        async () => {
          throw boom
        },
      ),
    ).rejects.toBe(boom)
    expect(release).toHaveBeenCalledTimes(1)
  })

  it('reports the start error even when the release itself throws', async () => {
    const boom = new Error('refused')
    await expect(
      holdPresentationWhile(
        () => {},
        () => {
          throw new Error('no fullscreen to leave')
        },
        async () => {
          throw boom
        },
      ),
    ).rejects.toBe(boom)
  })
})
