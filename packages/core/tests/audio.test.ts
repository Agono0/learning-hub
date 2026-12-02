import { describe, expect, it } from 'vitest'
import {
  evaluateSpokenAnswer,
  generateAudioDigestScript,
  levenshteinDistance,
  normalizeSpeechText,
  phoneticSimplify,
  resampleTo16k,
} from '../src/audio/index'

describe('Audio & Speech Spaced Repetition Domain', () => {
  it('normalizes speech text accurately', () => {
    expect(normalizeSpeechText('  Paris, France!  ')).toBe('paris france')
    expect(normalizeSpeechText("It's... a test?")).toBe('it s a test')
  })

  it('calculates standard Levenshtein distance', () => {
    expect(levenshteinDistance('kitten', 'sitting')).toBe(3)
    expect(levenshteinDistance('paris', 'paris')).toBe(0)
    expect(levenshteinDistance('cat', 'hat')).toBe(1)
  })

  it('applies phonetic sound-alike simplifications', () => {
    expect(phoneticSimplify('phone')).toBe('fan')
    expect(phoneticSimplify('knight')).toBe('nat')
  })

  it('grades exact and substring speech matches with high confidence', () => {
    const exact = evaluateSpokenAnswer('Paris', 'Paris')
    expect(exact.isMatch).toBe(true)
    expect(exact.confidence).toBe(1.0)
    expect(exact.grade).toBe(4)

    const substring = evaluateSpokenAnswer('The answer is Paris France', 'Paris')
    expect(substring.isMatch).toBe(true)
    expect(substring.confidence).toBeGreaterThanOrEqual(0.85)
    expect([3, 4]).toContain(substring.grade)
  })

  it('evaluates phonetically similar spoken answers with tolerance', () => {
    // "fotons" vs "photons"
    const result = evaluateSpokenAnswer('fotons', 'photons')
    expect(result.isMatch).toBe(true)
    expect(result.confidence).toBeGreaterThan(0.7)
    expect(result.grade).toBeGreaterThanOrEqual(3)
  })

  it('rejects completely incorrect spoken answers', () => {
    const wrong = evaluateSpokenAnswer('London', 'Tokyo')
    expect(wrong.isMatch).toBe(false)
    expect(wrong.grade).toBe(1)
    expect(wrong.confidence).toBeLessThan(0.5)
  })

  it('generates a structured audio digest podcast script from cards', () => {
    const cards = [
      { id: 1, front: 'What is the capital of Japan?', back: 'Tokyo' },
      { id: 2, front: 'What is the powerhouse of the cell?', back: 'Mitochondria' },
    ]

    const script = generateAudioDigestScript(cards, 5)
    expect(script.cardCount).toBe(2)
    expect(script.totalEstimatedSeconds).toBeGreaterThan(15)
    expect(script.cues[0]!.phase).toBe('intro')
    expect(script.cues[1]!.phase).toBe('prompt')
    expect(script.cues[1]!.text).toBe('What is the capital of Japan?')
    expect(script.cues[2]!.phase).toBe('pause')
    expect(script.cues[3]!.phase).toBe('answer')
    expect(script.cues[3]!.text).toBe('Tokyo')
    expect(script.cues.at(-1)!.phase).toBe('outro')
  })

  it('resampleTo16k resamples arbitrary sample rates to 16 kHz accurately', () => {
    // 48 kHz sine wave input (1 second = 48,000 samples)
    const inRate = 48000
    const inSamples = 48000
    const input = new Float32Array(inSamples)
    for (let i = 0; i < inSamples; i++) {
      input[i] = Math.sin((2 * Math.PI * 440 * i) / inRate)
    }

    const resampled = resampleTo16k(input, inRate)
    expect(resampled.length).toBe(16000) // Exactly 16k samples for 1 second!
    expect(resampled[0]).toBeCloseTo(0, 1)

    // Identity when input rate is already 16k
    const same = resampleTo16k(input.subarray(0, 100), 16000)
    expect(same.length).toBe(100)

    // Empty input returns empty Float32Array
    expect(resampleTo16k(new Float32Array(0), 44100).length).toBe(0)
  })
})

describe('ADC-001 digest script', () => {
  const many = (n: number) =>
    Array.from({ length: n }, (_, i) => ({
      id: i + 1,
      front: 'a prompt of about fifteen words so the estimate is not the floor value here at all',
      back: 'an answer of about fifteen words so the estimate is not the floor value here at all',
    }))

  it('intro_uses_included_count', () => {
    // Ten cards fetched, only some fit; the intro used to name the fetched count.
    const script = generateAudioDigestScript(many(10), 1)
    expect(script.cardCount).toBeLessThan(10)
    expect(script.cues[0]!.text).toContain(`You have ${script.cardCount} cards scheduled`)
    expect(script.cues[0]!.text).not.toContain('You have 10 cards')
  })

  it('first_card_always_included', () => {
    const script = generateAudioDigestScript(
      [{ id: 1, front: 'x '.repeat(400).trim(), back: 'y '.repeat(400).trim() }],
      1,
    )
    expect(script.cardCount).toBe(1)
    expect(script.cues.some((c) => c.phase === 'prompt')).toBe(true)
  })

  it('budget_stops_before_overflow', () => {
    const script = generateAudioDigestScript(many(20), 1)
    expect(script.cardCount).toBeGreaterThan(0)
    expect(script.cardCount).toBeLessThan(20)
    expect(script.totalEstimatedSeconds).toBeLessThanOrEqual(60)
  })

  it('entities_decoded_before_speech', () => {
    const script = generateAudioDigestScript(
      [{ id: 1, front: 'Tom &amp; Jerry', back: 'a &amp; b' }],
      5,
    )
    const answer = script.cues.find((c) => c.phase === 'answer')!
    const prompt = script.cues.find((c) => c.phase === 'prompt')!
    expect(answer.text).toBe('a & b')
    expect(prompt.text).toBe('Tom & Jerry')
  })

  it('empty_back_skipped_counted', () => {
    const script = generateAudioDigestScript(
      [
        { id: 1, front: 'real', back: 'real answer' },
        { id: 2, front: 'no back', back: '<p>  </p>' },
      ],
      5,
    )
    expect(script.cardCount).toBe(1)
    expect(script.skipped).toBe(1)
    expect(script.cues.some((c) => c.cardId === 2)).toBe(false)
  })

  it('html_tags_stripped', () => {
    const script = generateAudioDigestScript(
      [{ id: 1, front: '<b>bold</b> prompt', back: '<i>quiet</i> answer' }],
      5,
    )
    expect(script.cues.find((c) => c.phase === 'prompt')!.text).toBe('bold prompt')
    expect(script.cues.find((c) => c.phase === 'answer')!.text).toBe('quiet answer')
  })

  it('estimate_matches_2_5_words_per_second', () => {
    // 25 words is 10 seconds at 2.5 words a second, plus the 4 second recall pause
    // and the 2 second floor allowance.
    const words = (n: number) => Array.from({ length: n }, (_, i) => `w${i}`).join(' ')
    const script = generateAudioDigestScript([{ id: 1, front: words(25), back: words(25) }], 5)
    expect(script.totalEstimatedSeconds).toBe(8 + 10 + 4 + 10 + 2)
  })

  it('minutes_clamped_1_to_60', () => {
    expect(generateAudioDigestScript(many(2), 61).totalEstimatedSeconds).toBe(
      generateAudioDigestScript(many(2), 60).totalEstimatedSeconds,
    )
    expect(generateAudioDigestScript(many(1), 0).cardCount).toBe(1)
  })

  it('intro_does_not_ask_for_a_spoken_answer', () => {
    // ADC-003 rule 3: nothing listens, so the digest must not ask the listener to
    // speak and then silently ignore them.
    const script = generateAudioDigestScript([{ id: 1, front: 'f', back: 'b' }], 5)
    expect(script.cues[0]!.text).not.toContain('Speak your answer')
    expect(script.cues[0]!.text).toContain('answer in your head')
  })
})
