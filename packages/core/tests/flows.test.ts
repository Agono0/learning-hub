import { describe, expect, it } from 'vitest'
import {
  CORE_FLOWS,
  KEYBOARD_FLOWS,
  flowGaps,
  flowShortcuts,
  flowsComplete,
  type FlowDefinition,
} from '../src/keyfirst/flows'

describe('keyboard flows', () => {
  it('covers every core flow with no gap', () => {
    expect(flowsComplete()).toBe(true)
    expect(flowGaps()).toEqual([])
  })

  it('lists the five core flows in the checklist', () => {
    expect(KEYBOARD_FLOWS.map((f) => f.flow)).toEqual([...CORE_FLOWS])
  })

  it('reports a step that has no keys instead of hiding it', () => {
    const broken: FlowDefinition[] = [
      {
        flow: 'capture',
        steps: [
          { id: 'capture.open', labelKey: 'k', keys: ['Mod+N'] },
          { id: 'capture.save', labelKey: 'k', keys: [] },
        ],
      },
    ]
    expect(flowGaps(broken)).toEqual([{ flow: 'capture', stepId: 'capture.save' }])
    expect(flowsComplete(broken)).toBe(false)
  })

  it('reports a core flow that is missing entirely', () => {
    const partial = KEYBOARD_FLOWS.filter((f) => f.flow !== 'review')
    expect(flowsComplete(partial)).toBe(false)
  })

  it('gives the keys a flow needs, in step order', () => {
    expect(flowShortcuts('review')).toEqual(['Space', '1', '2', '3', '4', 'Mod+Z'])
    expect(flowShortcuts('capture')[0]).toBe('Mod+N')
  })
})
