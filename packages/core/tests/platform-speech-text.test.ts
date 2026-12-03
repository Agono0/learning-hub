import { describe, expect, it } from 'vitest'
import {
  SPEECH_FALLBACK_LANG,
  SPEECH_SCRIPT_RANGES,
  SPEECH_SCRIPT_TAGS,
  countScripts,
  detectSpeechLang,
  languageForCard,
  scriptOf,
} from '../src/platform-speech-text'

describe('script-aware speech language (PLAT-966)', () => {
  it('detects Arabic and Japanese tags (rule 2, acceptance 1)', () => {
    expect(detectSpeechLang('مرحبا بالعالم')).toBe('ar')
    expect(detectSpeechLang('こんにちは')).toBe('ja-JP')
    expect(detectSpeechLang('שלום')).toBe('he-IL')
    expect(detectSpeechLang('你好')).toBe('zh-CN')
    expect(detectSpeechLang('안녕하세요')).toBe('ko-KR')
  })

  it('returns the caller fallback for empty and Latin-only text (rule 2, acceptance 2)', () => {
    expect(SPEECH_FALLBACK_LANG).toBe('en-US')
    expect(detectSpeechLang('')).toBe('en-US')
    expect(detectSpeechLang('hello world')).toBe('en-US')
    expect(detectSpeechLang('', 'ar')).toBe('ar')
  })

  it('votes by majority over the whole text (rule 3, acceptance 3)', () => {
    expect(detectSpeechLang('مرحبا بالعاab')).toBe('ar')
    const counts = countScripts('مرحبا بالعاab')
    expect(counts.ar).toBeGreaterThan(counts.latin)
  })

  it('keeps ranges in one table and maps every script to a tag (rules 1, 4)', () => {
    const scripts = new Set(SPEECH_SCRIPT_RANGES.map((range) => range.script))
    expect(scripts).toEqual(new Set(['ar', 'he', 'ja', 'zh', 'ko', 'ru', 'hi', 'latin']))
    for (const key of Object.keys(SPEECH_SCRIPT_TAGS)) {
      expect(SPEECH_SCRIPT_RANGES.some((range) => range.script === key)).toBe(true)
    }
    expect(scriptOf(0x41)).toBe('latin')
    expect(scriptOf(0x0627)).toBe('ar')
    expect(scriptOf(0x20)).toBeNull()
  })

  it('gives synthesis and scoring the same tag for one card (rule 5)', () => {
    const card = 'مرحبا hello'
    expect(languageForCard(card)).toBe(detectSpeechLang(card))
  })
})
