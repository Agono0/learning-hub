/** Semantics for widget groups (DSG-301). */
import { describe, expect, it } from 'vitest'
import {
  emptyWidgetSentence,
  isDecorative,
  liveRegionSetting,
  progressSemantics,
  spokenValue,
  tableFallback,
  timerAnnouncementIntervalMs,
  timerText,
  widgetSemantics,
} from '../src/designer/widget-a11y'

describe('labels and regions', () => {
  it('labels a widget from its title key and exposes it as a level two section', () => {
    const semantics = widgetSemantics({ labelKey: 'widget.dueToday' }, { liveEnabled: false })
    expect(semantics).toMatchObject({
      role: 'section',
      headingLevel: 2,
      labelKey: 'widget.dueToday',
      live: 'off',
      hidesDecorations: true,
    })
  })

  it('announces only when the user turned it on', () => {
    expect(widgetSemantics({ labelKey: 'k' }, { liveEnabled: true }).live).toBe('polite')
    expect(liveRegionSetting({ liveDefault: true })).toBe('polite')
    expect(liveRegionSetting({ liveDefault: true, userChoice: false })).toBe('off')
    expect(liveRegionSetting({})).toBe('off')
  })
})

describe('values', () => {
  it('exposes progress with min, max and value', () => {
    expect(progressSemantics(30, 60)).toMatchObject({
      role: 'progressbar',
      min: 0,
      max: 60,
      value: 30,
    })
    expect(progressSemantics(120).value).toBe(100)
    expect(progressSemantics(-5).value).toBe(0)
  })

  it('keeps a timer to one update per second and reads the remainder as words', () => {
    expect(timerAnnouncementIntervalMs()).toBe(1000)
    expect(timerText(95)).toBe('1 min 35 s')
    expect(timerText(9)).toBe('9 s')
    expect(timerText(-3)).toBe('0 s')
  })

  it('reads numbers with their unit', () => {
    expect(spokenValue('12', 'cards due')).toBe('12 cards due')
    expect(spokenValue('12', null)).toBe('12')
  })
})

describe('charts, decorations and empty state', () => {
  it('offers a table alternative for a chart that has one', () => {
    expect(tableFallback('chart', { labelKey: 'widget.cards', tableFallback: true })).toEqual({
      available: true,
      showControl: true,
      captionKey: 'widget.cards.caption',
    })
    expect(tableFallback('chart', { labelKey: 'k' }).available).toBe(false)
    expect(tableFallback('text', { labelKey: 'k', tableFallback: true }).showControl).toBe(false)
  })

  it('hides decorative children and keeps data visible', () => {
    expect(isDecorative('sparkline')).toBe(true)
    expect(isDecorative('icon')).toBe(true)
    expect(isDecorative('data')).toBe(false)
  })

  it('reads an empty widget as a sentence, not a blank region', () => {
    expect(emptyWidgetSentence()).toEqual({ sentenceKey: 'widget.empty', exposesRegion: false })
  })
})
