/** Starting when the environment is not ready (spec 08 file 27, AMB-2704). */
import { describe, expect, it } from 'vitest'
import { decideStart, recordEntry, startOptions } from '../src/focus/start/degraded-start'

describe('a start never fails silently', () => {
  it('starts cleanly when nothing is wrong', () => {
    expect(decideStart([])).toEqual({
      start: true,
      note: null,
      retry: false,
      scene: 'chosen',
      recordNote: null,
    })
  })

  it('starts silently with a reason and a retry when sound fails', () => {
    const decision = decideStart(['audio-failed'])
    expect(decision.start).toBe(true)
    expect(decision.note).toMatch(/silently/)
    expect(decision.retry).toBe(true)
    expect(decision.recordNote).not.toBeNull()
  })

  it('starts from local state offline and says the session will sync later', () => {
    const decision = decideStart(['offline'])
    expect(decision.start).toBe(true)
    expect(decision.note).toMatch(/sync later/)
  })

  it('falls back to the default scene and says so', () => {
    const decision = decideStart(['scene-failed'])
    expect(decision.scene).toBe('default')
    expect(decision.note).toMatch(/default scene/)
  })

  it('does not repeat the same reason twice', () => {
    const decision = decideStart(['audio-failed', 'audio-failed'])
    expect(decision.note).toBe('Sound could not start. The session runs silently.')
  })
})

describe('what is still available', () => {
  it('disables only the block start while the plan loads', () => {
    expect(startOptions(['planner-loading'])).toEqual({ fromBlock: false, plain: true })
    expect(startOptions([])).toEqual({ fromBlock: true, plain: true })
  })

  it('records a degraded start as a note, never as an error', () => {
    const entry = recordEntry(decideStart(['offline']))
    expect(entry?.kind).toBe('note')
    expect(recordEntry(decideStart([]))).toBeNull()
  })
})
