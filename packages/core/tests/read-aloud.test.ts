import { describe, expect, it } from 'vitest'
import {
  SPEECH_CONTROLS,
  SPEECH_RATES,
  annotationsSpeech,
  sentenceAt,
  speechRate,
  speechText,
  spokenHighlight,
  splitSentences,
} from '../src/reading/speech'

describe('sentence splitting', () => {
  it('keeps each sentence with its offsets in the source text', () => {
    const text = 'First one. Second one! Third?'
    const sentences = splitSentences(text)
    expect(sentences.map((s) => s.text)).toEqual(['First one.', 'Second one!', 'Third?'])
    for (const s of sentences) expect(text.slice(s.start, s.end)).toBe(s.text)
  })

  it('does not split on an abbreviation or a decimal point', () => {
    const sentences = splitSentences('Dr. Haddad wrote 3.5 pages. Then she stopped.')
    expect(sentences.map((s) => s.text)).toEqual([
      'Dr. Haddad wrote 3.5 pages.',
      'Then she stopped.',
    ])
  })

  it('keeps a closing quote with the sentence it ends', () => {
    const sentences = splitSentences('She said "done." Then left.')
    expect(sentences[0]!.text).toBe('She said "done."')
  })

  it('splits Arabic on its own question mark', () => {
    const sentences = splitSentences('هل قرأت هذا؟ نعم قرأته.')
    expect(sentences).toHaveLength(2)
    expect(sentences[1]!.text).toBe('نعم قرأته.')
  })

  it('treats a line break as a break and drops empty runs', () => {
    const sentences = splitSentences('One\n\nTwo\n')
    expect(sentences.map((s) => s.text)).toEqual(['One', 'Two'])
  })
})

describe('mapping a spoken offset to its sentence', () => {
  const speech = speechText([
    { text: 'Alpha beta. Gamma delta.' },
    { text: 'Hidden answer.', hidden: true },
    { text: 'Closed section.', collapsed: true },
    { text: 'Epsilon zeta.' },
  ])

  it('reads only the visible blocks', () => {
    expect(speech.text).not.toContain('Hidden')
    expect(speech.text).not.toContain('Closed')
    expect(speech.text).toContain('Epsilon')
    expect(speech.blockOf).toEqual([0, 0, 3])
  })

  it('finds the sentence an offset falls in, including its first and last characters', () => {
    expect(sentenceAt(speech.sentences, 0)).toBe(0)
    expect(sentenceAt(speech.sentences, 3)).toBe(0)
    expect(sentenceAt(speech.sentences, speech.sentences[1]!.start)).toBe(1)
    expect(sentenceAt(speech.sentences, speech.sentences[1]!.end - 1)).toBe(1)
    expect(sentenceAt(speech.sentences, 10_000)).toBe(speech.sentences.length - 1)
  })

  it('names the block to mark as well as the sentence', () => {
    const hit = spokenHighlight(speech, speech.sentences[2]!.start)
    expect(hit).toEqual({ sentence: 2, block: 3, text: 'Epsilon zeta.' })
  })

  it('returns nothing to mark when there is nothing to read', () => {
    expect(spokenHighlight(speechText([{ text: '  ' }]), 0)).toBeNull()
    expect(sentenceAt([], 4)).toBe(-1)
  })
})

describe('read aloud controls', () => {
  it('offers named controls with space toggling play', () => {
    expect(SPEECH_CONTROLS.map((c) => c.id)).toEqual(['play', 'speed', 'voice', 'annotations'])
    expect(SPEECH_CONTROLS.find((c) => c.id === 'play')?.key).toBe('space')
    for (const c of SPEECH_CONTROLS) expect(c.labelKey).toMatch(/^l6\.reader\.tts\./)
  })

  it('clamps a stored rate to the offered range and falls back to normal speed', () => {
    expect(speechRate('1.5')).toBe(1.5)
    expect(speechRate(99)).toBe(SPEECH_RATES[SPEECH_RATES.length - 1])
    expect(speechRate(0.1)).toBe(SPEECH_RATES[0])
    expect(speechRate('fast')).toBe(1)
    expect(speechRate(undefined)).toBe(1)
  })

  it('reads a page of annotations as quote then note, and says nothing for an empty page', () => {
    expect(
      annotationsSpeech([
        { quote: 'First quote.', note: 'My note.' },
        { quote: 'Second quote.', note: null },
      ]),
    ).toBe('First quote. My note.\n\nSecond quote.')
    expect(annotationsSpeech([])).toBe('')
  })
})
