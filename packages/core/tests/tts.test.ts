import { describe, expect, it } from 'vitest'
import {
  SPEED_MAX,
  SPEED_MIN,
  clampSpeed,
  languageFor,
  onBackground,
  pause,
  resume,
  setSpeed,
  skipSentence,
  spokenText,
  splitSentences,
  start,
  voiceAvailable,
} from '../src/reading/tts'

const blocks = [
  { text: 'First sentence. Second sentence!' },
  { text: 'A note I wrote', annotation: true },
  { text: 'Third one?' },
]

describe('read aloud (CIT-005)', () => {
  it('speed stays inside 0.75 to 2', () => {
    expect(clampSpeed(3)).toBe(SPEED_MAX)
    expect(clampSpeed(0.1)).toBe(SPEED_MIN)
    expect(clampSpeed(Number.NaN)).toBe(1)
    expect(setSpeed(start(blocks), 1.5).speed).toBe(1.5)
  })

  it('splits Latin and Arabic sentences', () => {
    expect(splitSentences('One. Two! Three?')).toEqual(['One.', 'Two!', 'Three?'])
    expect(splitSentences('واحد۔ اثنان؟')).toEqual(['واحد۔', 'اثنان؟'])
    expect(splitSentences('   ')).toEqual([])
  })

  it('skips annotations by default and reads them when asked', () => {
    expect(spokenText(blocks)).not.toContain('A note I wrote')
    expect(spokenText(blocks, { includeAnnotations: true })).toContain('A note I wrote')
    const state = start(blocks)
    expect(state.sentences).toHaveLength(3)
    expect(state.sentences.join(' ')).not.toContain('note')
  })

  it('skip moves one sentence and stops at the end instead of wrapping', () => {
    const state = start(blocks)
    expect(skipSentence(state).index).toBe(1)
    const last = { ...state, index: state.sentences.length - 1 }
    expect(skipSentence(last).status).toBe('idle')
  })

  it('leaving the foreground pauses unless audio mode is on', () => {
    const playing = start(blocks)
    expect(onBackground(playing).status).toBe('paused')
    expect(onBackground({ ...playing, audioMode: true }).status).toBe('playing')
    expect(pause(playing).status).toBe('paused')
    expect(resume(pause(playing)).status).toBe('playing')
  })

  it('language comes from the text, and an override wins', () => {
    expect(languageFor('هذا نص عربي طويل بما يكفي')).toBe('ar')
    expect(languageFor('This is English text.')).toBe('en')
    expect(languageFor('هذا نص عربي', 'en-GB')).toBe('en-GB')
    expect(languageFor('12345')).toBe('en')
  })

  it('a missing OS voice is reported, not left as silence', () => {
    expect(voiceAvailable('ar', ['ar-EG-hoda', 'en-US'])).toBe(true)
    expect(voiceAvailable('ar', ['en-US'])).toBe(false)
  })
})
