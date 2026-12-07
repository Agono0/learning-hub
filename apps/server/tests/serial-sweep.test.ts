/**
 * The sweep guard: a tick that lands while the previous sweep is still running returns at once.
 *
 * Both retry sweeps await work that can outlast the 30-second interval, so without this a slow
 * sweep and the next tick are in flight together. The repository claim makes that harmless; this
 * is what keeps it from happening.
 */
import { describe, expect, it } from 'vitest'
import { serialSweep } from '../src/automation-runtime'

describe('serialSweep', () => {
  it('skips a call that lands while one is still running, and takes the next one after', async () => {
    let runs = 0
    let release!: () => void
    const held = new Promise<void>((resolve) => (release = resolve))
    const sweep = serialSweep(async () => {
      runs += 1
      await held
    })

    const first = sweep()
    const overlapping = sweep() // lands mid-flight
    expect(runs).toBe(1)
    release()
    await Promise.all([first, overlapping])
    expect(runs).toBe(1)

    await sweep() // the previous one finished, so this one runs
    expect(runs).toBe(2)
  })

  it('clears the guard when a sweep throws', async () => {
    let runs = 0
    const sweep = serialSweep(async () => {
      runs += 1
      throw new Error('tick failed')
    })
    await expect(sweep()).rejects.toThrow('tick failed')
    // A failed sweep must not leave the guard closed, or the timer would never sweep again.
    await expect(sweep()).rejects.toThrow('tick failed')
    expect(runs).toBe(2)
  })
})
