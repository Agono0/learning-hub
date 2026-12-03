import { describe, expect, it } from 'vitest'
import {
  buildAnswerCloze,
  countSocraticAttempts,
  evaluateSocraticTurn,
  isHintRequestText,
  type SocraticCardContext,
} from '../src/socratic-ladder'

describe('Socratic Escalation Ladder', () => {
  const context: SocraticCardContext = {
    topic: 'Cell Biology',
    prompt: 'What organelle produces ATP via cellular respiration?',
    targetAnswer: 'Mitochondria',
    explanation: 'Known as the powerhouse of the cell',
  }

  it('buildAnswerCloze masks words with structural prefixes', () => {
    expect(buildAnswerCloze('Mitochondria')).toMatch(/^Mito―+/)
    expect(buildAnswerCloze('Cellular Respiration')).toMatch(/^Cellular Res―+/)
    expect(buildAnswerCloze('')).toBe('______')
  })

  it('returns initial opening question on empty transcript', () => {
    const turn = evaluateSocraticTurn({
      context,
      userTranscript: '',
      currentRung: 1,
      attemptCount: 0,
    })
    expect(turn.spokenReply).toContain('Cell Biology')
    expect(turn.spokenReply).toContain(context.prompt)
    expect(turn.nextRung).toBe(1)
    expect(turn.revealedAnswer).toBe(false)
  })

  it('enforces Generation Guard: never reveals answer on rung 4 if attempts === 0', () => {
    const turn = evaluateSocraticTurn({
      context,
      userTranscript: 'give me the answer please',
      currentRung: 3, // hint request would promote to 4
      attemptCount: 0, // no genuine attempts made yet!
    })
    expect(turn.revealedAnswer).toBe(false)
    expect(turn.spokenReply).toContain('active prediction')
    expect(turn.spokenReply).not.toContain('Mitochondria')
  })

  it('reveals answer with re-derivation inquiry on rung 4 after attempts >= 1', () => {
    const turn = evaluateSocraticTurn({
      context,
      userTranscript: 'I give up, tell me the answer',
      currentRung: 3,
      attemptCount: 1, // at least 1 attempt made
    })
    expect(turn.revealedAnswer).toBe(true)
    expect(turn.spokenReply).toContain('Mitochondria')
    expect(turn.spokenReply).toContain('what core concept makes "Mitochondria" the right solution')
  })

  it('escalates to structural hint on rung 2', () => {
    const turn = evaluateSocraticTurn({
      context,
      userTranscript: 'I am stuck, give me a clue',
      currentRung: 1,
      attemptCount: 1,
    })
    expect(turn.nextRung).toBe(2)
    expect(turn.spokenReply).toContain('starts with "M"')
    expect(turn.spokenReply).toContain('characters')
  })

  it('escalates to cloze framework on rung 3', () => {
    const turn = evaluateSocraticTurn({
      context,
      userTranscript: 'still need another hint',
      currentRung: 2,
      attemptCount: 1,
    })
    expect(turn.nextRung).toBe(3)
    expect(turn.spokenReply).toContain('Mito')
    expect(turn.spokenReply).toContain('partial framework')
  })
})

describe('counting attempts against the generation guard (spec 46.05 MTC-504)', () => {
  it('treats a help request as a help request', () => {
    expect(isHintRequestText('give me a hint')).toBe(true)
    expect(isHintRequestText("I don't know")).toBe(true)
    expect(isHintRequestText('just tell me the answer')).toBe(true)
  })

  it('treats a real attempt as an attempt', () => {
    expect(isHintRequestText('the organelle is the mitochondria')).toBe(false)
    expect(isHintRequestText('ATP comes from oxidative phosphorylation')).toBe(false)
  })

  it('does not count hint presses as attempts, so hints cannot unlock rung 4', () => {
    const turns = [
      { role: 'user' as const, text: 'give me a hint' },
      { role: 'assistant' as const, text: 'the answer starts with M' },
      { role: 'user' as const, text: 'I am stuck' },
      { role: 'assistant' as const, text: 'try the cloze' },
    ]
    expect(countSocraticAttempts(turns)).toBe(0)

    const guard = evaluateSocraticTurn({
      context: {
        topic: 'Cell Biology',
        prompt: 'What organelle produces ATP via cellular respiration?',
        targetAnswer: 'Mitochondria',
      },
      userTranscript: 'give me a hint',
      currentRung: 3,
      attemptCount: countSocraticAttempts(turns),
    })
    expect(guard.revealedAnswer).toBe(false)
    expect(guard.nextRung).toBe(2)
  })

  it('counts a genuine attempt once, whatever else is in the dialogue', () => {
    const turns = [
      { role: 'assistant' as const, text: 'What comes to mind first?' },
      { role: 'user' as const, text: 'give me a hint' },
      { role: 'user' as const, text: 'it is the mitochondria' },
      { role: 'assistant' as const, text: 'why is that right?' },
    ]
    expect(countSocraticAttempts(turns)).toBe(1)
  })
})
