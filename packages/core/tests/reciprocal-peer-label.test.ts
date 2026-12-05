/**
 * @file reciprocal-peer-label.test.ts
 * @description The simulated-peer label and the empty-list guards on the peer turn (spec 20.48: LMS-377).
 */

import { describe, expect, it } from 'vitest'
import {
  SIMULATED_PEER_LABEL,
  generatePeerDialogicTurn,
  simulatedPeerNotice,
} from '../src/reciprocal-teaching/reciprocal-engine'
import type { TextPassage } from '../src/reciprocal-teaching/reciprocal-engine'

const passage = {
  id: 'p1',
  title: 'Passage',
  coreThesis: 'Memory is reconstructive.',
  keyMechanisms: ['encoding', 'retrieval'],
  commonMisconceptions: [
    { misconception: 'memory is a recording', evidence: 'the study', clarification: 'it rebuilds' },
  ],
  stems: [{ id: 's1', role: 'questioner', stem: 'Why does it rebuild?' }],
  predictivePrompts: [{ prompt: 'What follows?', falsificationScenario: 'a perfect recording' }],
} as unknown as TextPassage

const empty = {
  id: 'p2',
  title: 'Empty',
  coreThesis: 'Nothing here.',
  keyMechanisms: [],
  commonMisconceptions: [],
  stems: [],
  predictivePrompts: [],
} as unknown as TextPassage

describe('simulated peer label', () => {
  it('names the peer as simulated and says it is not a person', () => {
    const notice = simulatedPeerNotice()
    expect(notice.label).toBe(SIMULATED_PEER_LABEL)
    expect(notice.explanation).toContain('not a person')
    expect(notice.explanation).toContain('not a model call')
  })

  it('is the same line every time it is asked for', () => {
    expect(simulatedPeerNotice()).toEqual(simulatedPeerNotice())
  })
})

describe('peer turn with empty lists', () => {
  it.each(['questioner', 'clarifier', 'summarizer', 'predictor'] as const)(
    'still answers as %s when the passage has no content lists',
    (role) => {
      const turn = generatePeerDialogicTurn(empty, [], role)
      expect(turn.role).toBe(role)
      expect(turn.text.length).toBeGreaterThan(10)
      expect(turn.text).not.toContain('undefined')
      expect(turn.stemId).toBeUndefined()
    },
  )

  it('keeps the stem id when a stem exists', () => {
    const turn = generatePeerDialogicTurn(passage, [], 'questioner')
    expect(turn.stemId).toBe('s1')
  })

  it('drops the mechanism clause when there are no mechanisms', () => {
    const turn = generatePeerDialogicTurn(empty, [], 'summarizer')
    expect(turn.text).not.toContain('key mechanisms')
  })
})
