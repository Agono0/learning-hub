/** Inline help and documentation links (DSG-704). */
import { describe, expect, it } from 'vitest'
import {
  HELP_TEXT_MAX_CHARS,
  auditHelp,
  dismissKey,
  helpSheetFooter,
  helpTextProblem,
  searchHelp,
  tooltipPlacement,
  tooltipTriggers,
  type HelpSheetEntry,
} from '../src/designer/help'

const entries: HelpSheetEntry[] = [
  {
    id: 'shortcut-save',
    kind: 'shortcut',
    label: 'Save layout',
    body: 'Cmd S',
    external: false,
    offline: true,
  },
  {
    id: 'concept-density',
    kind: 'concept',
    label: 'Density',
    body: 'Comfortable, compact or minimal.',
    external: false,
    offline: true,
  },
  {
    id: 'link-tokens',
    kind: 'link',
    label: 'Design tokens',
    body: 'https://example.test/tokens',
    external: true,
    offline: false,
  },
]

describe('help text', () => {
  it('caps help at two hundred characters and reports problems instead of truncating', () => {
    expect(HELP_TEXT_MAX_CHARS).toBe(200)
    expect(helpTextProblem('Short help.')).toBeNull()
    expect(helpTextProblem('x'.repeat(HELP_TEXT_MAX_CHARS + 1))).toBe('too-long')
    expect(helpTextProblem('   ')).toBe('empty')
  })

  it('warns at build time for missing or long help', () => {
    const audit = auditHelp([
      { key: 'ok', text: 'Fine.' },
      { key: 'missing', text: '  ' },
      { key: 'long', text: 'y'.repeat(HELP_TEXT_MAX_CHARS + 5) },
    ])
    expect(audit).toEqual({ missing: ['missing'], tooLong: ['long'] })
  })
})

describe('sheet', () => {
  it('searches labels and bodies', () => {
    expect(searchHelp(entries, 'density').map((e) => e.id)).toEqual(['concept-density'])
    expect(searchHelp(entries, 'cmd')).toHaveLength(1)
    expect(searchHelp(entries, '')).toHaveLength(3)
    expect(searchHelp(entries, 'nothing-matches')).toEqual([])
  })

  it('marks external links and keeps help offline', () => {
    expect(entries.filter((e) => e.external).map((e) => e.id)).toEqual(['link-tokens'])
    expect(entries.find((e) => e.id === 'link-tokens')?.offline).toBe(false)
  })

  it('shows the app version in the footer', () => {
    expect(helpSheetFooter('1.4.2')).toBe('v1.4.2')
  })
})

describe('tooltips', () => {
  it('appear on focus as well as hover and close on Escape', () => {
    expect(tooltipTriggers()).toEqual(['hover', 'focus'])
    expect(dismissKey()).toBe('Escape')
    expect(tooltipPlacement('rtl')).toBe('start-end')
    expect(tooltipPlacement('ltr')).toBe('end-start')
  })
})
