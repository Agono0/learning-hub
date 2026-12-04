import { describe, expect, it } from 'vitest'
import { chooseA11y, cleanA11y, previewStyle, skipA11y } from '../src/firstread/a11y'
import {
  ADJUST_PROMPT_AFTER_MS,
  shouldPromptAdjust,
  systemDefaults,
} from '../src/firstread/defaults'
import { emptyStateFor } from '../src/firstread/empty'
import {
  HINT_IDS,
  MAX_HINTS,
  dismissHint,
  hintFor,
  resetHints,
  turnHintsOff,
} from '../src/firstread/hints'
import { ACCEPT_ATTRIBUTE, OPEN_PATHS, checkFile, checkLink } from '../src/firstread/open'
import {
  SAMPLE_ANNOTATION_TYPES,
  sampleAnnotationTypes,
  sampleDocument,
} from '../src/firstread/sample'
import { emptyFirstRead, parseFirstRead, serializeFirstRead } from '../src/firstread/state'
import {
  TOUR_STEPS,
  nextStep,
  previousStep,
  skipTour,
  startTour,
  tourKey,
} from '../src/firstread/tour'

describe('first reading (WLC-001 to WLC-007)', () => {
  it('ships a sample in both languages that shows every annotation type', () => {
    for (const lang of ['en', 'ar']) {
      const doc = sampleDocument(lang)
      expect(doc.locale).toBe(lang)
      expect(sampleAnnotationTypes(doc)).toEqual([...SAMPLE_ANNOTATION_TYPES])
      expect(doc.markdown.startsWith('# ')).toBe(true)
    }
    expect(/[\u0600-\u06FF]/.test(sampleDocument('ar-EG').title)).toBe(true)
  })

  it('shows each hint once, stops on never again, and comes back on reset', () => {
    expect(HINT_IDS.length).toBeLessThanOrEqual(MAX_HINTS)
    let s = emptyFirstRead().hints
    expect(hintFor(s, 'select', false)).toBe('select')
    s = dismissHint(s, 'select')
    expect(hintFor(s, 'select', false)).toBeNull()
    expect(hintFor(s, 'note', false)).toBe('note')
    expect(hintFor(s, 'note', true)).toBeNull()
    s = turnHintsOff(s)
    expect(hintFor(s, 'note', false)).toBeNull()
    expect(hintFor(resetHints(), 'select', false)).toBe('select')
  })

  it('reads system values and prompts to adjust once after three minutes', () => {
    expect(systemDefaults({ prefersDark: true, rootFontPx: 20, language: 'ar-EG' })).toEqual({
      theme: 'dark',
      textScale: 1.25,
      language: 'ar',
    })
    expect(systemDefaults({ prefersDark: false, rootFontPx: NaN, language: 'fr' })).toMatchObject({
      textScale: 1,
      language: 'en',
    })
    expect(shouldPromptAdjust(1000, 1000 + ADJUST_PROMPT_AFTER_MS - 1, false)).toBe(false)
    expect(shouldPromptAdjust(1000, 1000 + ADJUST_PROMPT_AFTER_MS, false)).toBe(true)
    expect(shouldPromptAdjust(1000, 1000 + ADJUST_PROMPT_AFTER_MS, true)).toBe(false)
    expect(shouldPromptAdjust(null, 9e9, false)).toBe(false)
  })

  it('offers three paths and explains a refused file', () => {
    expect(OPEN_PATHS.map((p) => p.id)).toEqual(['picker', 'share', 'capture'])
    expect(ACCEPT_ATTRIBUTE).toContain('.epub')
    expect(checkFile('Book.PDF', 10)).toEqual({ ok: true })
    expect(checkFile('movie.mp4', 10)).toEqual({ ok: false, error: 'type' })
    expect(checkFile('a.txt', 0)).toEqual({ ok: false, error: 'empty' })
    expect(checkLink('https://example.org/a')).toEqual({ ok: true })
    expect(checkLink('javascript:alert(1)')).toEqual({ ok: false, error: 'url' })
    expect(checkLink('not a link')).toEqual({ ok: false, error: 'url' })
  })

  it('skips the accessibility screen without changing the defaults, and stores a choice', () => {
    const skipped = skipA11y()
    expect(skipped).toMatchObject({ contrast: 'normal', textScale: 1, seen: true })
    const chosen = chooseA11y(skipped, { contrast: 'high', textScale: 1.5, motion: 'reduced' })
    expect(previewStyle(chosen)).toMatchObject({ fontSize: '1.5em', transition: 'none' })
    expect(cleanA11y({ textScale: 7 }).textScale).toBe(1)
  })

  it('gives each empty state exactly one action', () => {
    for (const kind of ['library', 'notes'] as const) {
      const e = emptyStateFor(kind)
      expect(e.actionKey).toMatch(/^wlc\.empty\./)
      expect(e.href.startsWith('/')).toBe(true)
    }
  })

  it('walks the tour, skips it, replays it and flips arrows for right to left', () => {
    expect(TOUR_STEPS.length).toBeGreaterThanOrEqual(5)
    expect(TOUR_STEPS.length).toBeLessThanOrEqual(7)
    let t = startTour()
    for (let i = 0; i < TOUR_STEPS.length - 1; i++) t = nextStep(t)
    expect(t.step).toBe(TOUR_STEPS.length - 1)
    expect(nextStep(t)).toEqual({ step: null, finished: true })
    expect(previousStep(startTour()).step).toBe(0)
    expect(skipTour().finished).toBe(true)
    expect(startTour()).toEqual({ step: 0, finished: false })
    expect(tourKey(startTour(), 'ArrowRight', false)?.step).toBe(1)
    expect(tourKey(startTour(), 'ArrowLeft', true)?.step).toBe(1)
    expect(tourKey(startTour(), 'Escape', false)?.finished).toBe(true)
    expect(tourKey(startTour(), 'x', false)).toBeNull()
  })

  it('round trips the stored state and survives a broken blob', () => {
    const s = { ...emptyFirstRead(), adjustPrompted: true, startedAt: 5 }
    expect(parseFirstRead(serializeFirstRead(s))).toEqual(s)
    expect(parseFirstRead('{bad')).toEqual(emptyFirstRead())
    expect(parseFirstRead(null)).toEqual(emptyFirstRead())
  })
})
