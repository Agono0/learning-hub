/**
 * One line for a card's front, whatever format it is in (#7584).
 *
 * The arena and the ahead store each carried a four-key fallback (`front ?? text ?? prompt ??
 * question`), which reads basic, cloze, mcq and typein and returns nothing for the rest: an
 * occlusion, proof_step, grammar, matching or exercise card was drawn as a blank prompt. These
 * cases pin the format each one belongs to, so a format that loses its line fails here instead of
 * going blank on the arena screen.
 *
 * Written with the change and not run by the lane that wrote it: `npx vitest run
 * packages/core/tests/card-front-text.test.ts` is the proof.
 */
import { describe, expect, it } from 'vitest'
import { cardFormatLabel, cardFrontText } from '../src/cards-text'

describe('cardFrontText', () => {
  it('reads the front of a basic card', () => {
    expect(cardFrontText({ basic: { front: 'What is 2+2?', back: '4' } })).toBe('What is 2+2?')
  })

  it('reads the text of a cloze card, markers and all', () => {
    expect(cardFrontText({ cloze: { text: 'The {{c1::mitochondrion}} is the powerhouse.' } })).toBe(
      'The {{c1::mitochondrion}} is the powerhouse.',
    )
  })

  it('reads the question of an mcq card', () => {
    expect(
      cardFrontText({
        mcq: { question: 'Which is a prime?', options: ['4', '7'], correctIndex: 1 },
      }),
    ).toBe('Which is a prime?')
  })

  it('reads the question of a typein card', () => {
    expect(
      cardFrontText({ typein: { question: 'Capital of Egypt?', acceptedAnswers: ['Cairo'] } }),
    ).toBe('Capital of Egypt?')
  })

  it('reads the prompt of a sketch card', () => {
    expect(cardFrontText({ sketch: { prompt: 'Draw the water cycle.' } })).toBe(
      'Draw the water cycle.',
    )
  })

  it('reads the theorem of a proof_step card, which the old fallbacks missed', () => {
    expect(
      cardFrontText({
        proof_step: {
          theorem: 'The angles of a triangle sum to 180 degrees.',
          proofSteps: ['Draw a parallel line.'],
          stepIndex: 0,
          justification: 'Alternate interior angles.',
        },
      }),
    ).toBe('The angles of a triangle sum to 180 degrees.')
  })

  it('reads the sentence of a grammar card', () => {
    expect(
      cardFrontText({
        grammar: { sentence: 'Ich gehe nach Hause.', pattern: 'nach + Dativ', target: 'nach Hause' },
      }),
    ).toBe('Ich gehe nach Hause.')
  })

  it('reads the left column of a matching card, which the old fallbacks missed', () => {
    expect(
      cardFrontText({
        matching: {
          pairs: [
            { left: 'dog', right: 'Hund' },
            { left: 'cat', right: 'Katze' },
          ],
        },
      }),
    ).toBe('dog / cat')
  })

  it('reads the prompt of an exercise card', () => {
    expect(
      cardFrontText({ exercise: { type: 'free-text', prompt: 'Explain diffusion.' } }),
    ).toBe('Explain diffusion.')
  })

  it('returns null for an occlusion card, which is an image and regions and has no text front', () => {
    expect(
      cardFrontText({
        occlusion: {
          imageId: 4,
          rects: [{ id: 'r1', x: 0.1, y: 0.1, w: 0.2, h: 0.2, label: 'mitochondrion' }],
        },
      }),
    ).toBeNull()
  })

  it('collapses whitespace and trims', () => {
    expect(cardFrontText({ basic: { front: '  two\n\n  lines  ', back: 'x' } })).toBe('two lines')
  })

  it('falls back to the four keys for content that is not wrapped in a format', () => {
    expect(cardFrontText({ front: 'plain' })).toBe('plain')
    expect(cardFrontText({ question: 'plain question' })).toBe('plain question')
  })

  it('returns null for content it cannot read', () => {
    expect(cardFrontText(null)).toBeNull()
    expect(cardFrontText(42)).toBeNull()
    expect(cardFrontText({})).toBeNull()
  })
})

describe('cardFormatLabel', () => {
  it('names the formats whose front is not text (#7694)', () => {
    expect(cardFormatLabel('occlusion')).toBe('Image occlusion')
    expect(cardFormatLabel('matching')).toBe('Matching')
  })

  it('has a name for every format, and one for a format this build does not know', () => {
    const formats = [
      'basic',
      'cloze',
      'mcq',
      'typein',
      'occlusion',
      'sketch',
      'proof_step',
      'grammar',
      'matching',
      'exercise',
      'a-format-from-a-newer-build',
    ]
    for (const type of formats) expect(cardFormatLabel(type).length).toBeGreaterThan(0)
    expect(cardFormatLabel('a-format-from-a-newer-build')).toBe('Card')
  })
})
