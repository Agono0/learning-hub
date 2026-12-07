/**
 * Two guards on the core barrel, both added after #6305 took main down.
 *
 * #6305 deleted `sharedTimerSchema` from `src/ambient/shared-timer.ts` and its
 * `import { z } from 'zod'`, while `src/online/index.ts` still composed the
 * schema at module scope (`timer: sharedTimerSchema.default(IDLE_TIMER)`).
 * Importing the barrel then threw a ReferenceError, so every test that reached
 * `@learning-hub/core` - directly, or through any handler that imports it -
 * failed to collect. The suite reported no tests rather than red ones, which is
 * why the first check below imports the barrel itself.
 */

import { describe, expect, it } from 'vitest'

import { IDLE_TIMER } from '../src/ambient/shared-timer'

describe('the core barrel', () => {
  it('loads, with every name it re-exports defined', async () => {
    const barrel = await import('../src/index')

    const names = Object.keys(barrel)
    expect(names.length).toBeGreaterThan(0)

    // A module that throws while evaluating fails the import above. This part
    // catches the quieter version: an export deleted from a module the barrel
    // still re-exports, which turns into `undefined` instead of an error.
    const undefinedNames = names.filter(
      (name) => (barrel as Record<string, unknown>)[name] === undefined,
    )
    expect(undefinedNames).toEqual([])
  })

  it('parses a room through studyRoomStateSchema, timer at its idle default', async () => {
    const { studyRoomStateSchema } = await import('../src/online/index')

    const room = studyRoomStateSchema.parse({ code: 'ABC234', title: 'A study room' })

    expect(room.timer).toEqual(IDLE_TIMER)
    expect(room.timer.status).toBe('idle')
  })
})
