import { describe, expect, it } from 'vitest'
import {
  CUSTOM_TEXT_MAX,
  DEFAULT_DISPLAY_MODE,
  DISPLAY_MODES,
  afterRename,
  cardParts,
  defaultDisplay,
  displayModeLabelKey,
  displayModeLabelKeys,
  displayText,
  isDisplayMode,
  setCustomText,
  setMode,
  toMarkdown,
  type LinkTarget,
} from '../src/knowledge/link-display'

const target = (over: Partial<LinkTarget> = {}): LinkTarget => ({
  targetId: 'note-1',
  title: 'Project plan',
  summary: 'The plan for the quarter',
  icon: 'doc',
  ...over,
})

describe('link display modes', () => {
  it('keeps the mode list closed and defaults to title', () => {
    expect([...DISPLAY_MODES]).toEqual(['title', 'alias', 'custom', 'card'])
    expect(DEFAULT_DISPLAY_MODE).toBe('title')
    expect(defaultDisplay().mode).toBe('title')
    expect(isDisplayMode('card')).toBe(true)
    expect(isDisplayMode('banner')).toBe(false)
  })

  it('reads the target title in title mode', () => {
    expect(displayText(defaultDisplay(), target())).toBe('Project plan')
  })

  it('reads the alias in alias mode and falls back to the title', () => {
    const alias = { ...defaultDisplay(), mode: 'alias' as const, alias: 'Plan' }
    expect(displayText(alias, target())).toBe('Plan')
    expect(displayText({ ...alias, alias: '' }, target())).toBe('Project plan')
  })

  it('reads the custom text in custom mode', () => {
    const custom = { ...defaultDisplay(), mode: 'custom' as const, customText: 'Read this first' }
    expect(displayText(custom, target())).toBe('Read this first')
  })

  it('refuses custom text over 120 characters instead of cutting it', () => {
    const long = 'x'.repeat(CUSTOM_TEXT_MAX + 1)
    const result = setCustomText(defaultDisplay(), long)
    expect(result.ok).toBe(false)
    expect(result.reason).toBe('too-long')
    expect(result.display.customText).toBe('')
    const ok = setCustomText(defaultDisplay(), 'x'.repeat(CUSTOM_TEXT_MAX))
    expect(ok.ok).toBe(true)
    expect(ok.display.mode).toBe('custom')
  })

  it('refuses custom text that is only spaces', () => {
    const result = setCustomText(defaultDisplay(), '   ')
    expect(result.ok).toBe(false)
    expect(result.reason).toBe('empty')
  })

  it('counts characters, not code units, at the cap', () => {
    const emoji = '😀'.repeat(CUSTOM_TEXT_MAX)
    expect(setCustomText(defaultDisplay(), emoji).ok).toBe(true)
    expect(setCustomText(defaultDisplay(), emoji + '😀').ok).toBe(false)
  })

  it('keeps the target when the mode switches', () => {
    const display = setMode(defaultDisplay(), 'card')
    expect(display.mode).toBe('card')
    expect(target().targetId).toBe('note-1')
    expect(toMarkdown(display, target())).toBe('[[Project plan]]')
  })

  it('updates title mode links on a rename and leaves the others alone', () => {
    const oldTarget = target()
    const newTarget = target({ title: 'Quarterly plan' })
    expect(afterRename(defaultDisplay(), oldTarget, newTarget)).toBe('Quarterly plan')
    expect(
      afterRename(
        { ...defaultDisplay(), mode: 'custom', customText: 'Read me' },
        oldTarget,
        newTarget,
      ),
    ).toBe('Read me')
    expect(
      afterRename({ ...defaultDisplay(), mode: 'alias', alias: 'Plan' }, oldTarget, newTarget),
    ).toBe('Plan')
  })

  it('draws a card with icon, title and one line', () => {
    expect(cardParts(defaultDisplay(), target())).toEqual({
      icon: 'doc',
      title: 'Project plan',
      line: 'The plan for the quarter',
    })
    expect(cardParts({ ...defaultDisplay(), mode: 'card', icon: 'star' }, target()).icon).toBe(
      'star',
    )
  })

  it('exports custom text in the pipe form', () => {
    expect(
      toMarkdown({ ...defaultDisplay(), mode: 'custom', customText: 'Read me' }, target()),
    ).toBe('[[Project plan|Read me]]')
    expect(toMarkdown({ ...defaultDisplay(), mode: 'alias', alias: 'Plan' }, target())).toBe(
      '[[Project plan|Plan]]',
    )
  })

  it('names a label key for every mode', () => {
    expect(displayModeLabelKey('card')).toBe('link.display.card')
    expect(displayModeLabelKeys()).toEqual([
      'link.display.title',
      'link.display.alias',
      'link.display.custom',
      'link.display.card',
    ])
  })
})
