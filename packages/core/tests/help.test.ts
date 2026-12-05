/**
 * Help in context (spec 16.67 OBS-007): a setting gets one line and a page, a tooltip alone is not
 * help, search finds a topic by its English or Arabic words, and every topic explains itself in both
 * shipped locales.
 */
import { describe, expect, it } from 'vitest'
import {
  HELP_TOPICS,
  helpForSetting,
  isTooltipOnly,
  missingHelpTranslations,
  searchHelp,
} from '../src/cognitive/help'

describe('help beside a setting', () => {
  it('gives the sentence key and the page for a known setting', () => {
    expect(helpForSetting('focus-mode')).toEqual({
      settingId: 'focus-mode',
      lineKey: 'cognitive.help.focusMode.line',
      href: '/help/focus-mode',
    })
    expect(helpForSetting('not-a-setting')).toBeNull()
  })

  it('rejects a tooltip with no page and a page with no sentence', () => {
    expect(isTooltipOnly({ lineKey: 'cognitive.help.focusMode.line' })).toBe(true)
    expect(isTooltipOnly({ href: '/help/focus-mode' })).toBe(true)
    expect(
      isTooltipOnly({ lineKey: 'cognitive.help.focusMode.line', href: '/help/focus-mode' }),
    ).toBe(false)
  })
})

describe('help search', () => {
  it('finds a topic by its English keyword', () => {
    expect(searchHelp('undo').map((topic) => topic.id)).toEqual(['undo-window'])
  })

  it('finds the same topic from an Arabic word while the UI is Arabic', () => {
    expect(searchHelp('تراجع', HELP_TOPICS, 'ar').map((topic) => topic.id)).toEqual(['undo-window'])
  })

  it('returns every topic for an empty query', () => {
    expect(searchHelp('  ')).toHaveLength(HELP_TOPICS.length)
  })
})

describe('both languages', () => {
  it('has the line in English and Arabic for every topic', () => {
    expect(missingHelpTranslations()).toEqual([])
  })
})
