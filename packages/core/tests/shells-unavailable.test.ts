/** When a shell cannot do something (AMB-3605). */
import { describe, expect, it } from 'vitest'
import {
  FEATURE_TABLE,
  blocksSession,
  shown,
  shortcutEntryFor,
  tableCovers,
  wordingCheck,
} from '../src/shells/unavailable'

describe('AMB-3605 unavailable features', () => {
  it('disables with the shell named, or leaves the control out with a help line', () => {
    expect(shown('background-audio', 'tab').state).toBe('disabled')
    expect(shown('background-audio', 'tab').reason).toEqual({
      code: 'only-in',
      feature: 'background-audio',
      shells: ['desktop'],
    })
    expect(shown('widget', 'desktop').state).toBe('absent')
    expect(shown('background-audio', 'desktop').state).toBe('enabled')
    expect(shown('global-capture', 'tab').state).toBe('disabled')
    expect(shown('global-capture', 'tab').reason?.shells).toEqual(['desktop'])
    expect(shown('global-capture', 'desktop').reason).toBeNull()
    expect('help' in shown('global-capture', 'tab')).toBe(false)
    expect(shown('global-capture', 'phone').state).toBe('disabled')
    expect(shown('global-capture', 'desktop').state).toBe('enabled')
  })

  it('never says coming soon', () => {
    expect(wordingCheck('Coming soon on desktop.').clean).toBe(false)
    expect(wordingCheck('Available on desktop.').clean).toBe(true)
  })

  it('blocks nothing else in the session', () => {
    expect(blocksSession()).toBe(false)
  })

  it('keeps a missing feature out of that shell shortcut map', () => {
    expect(shortcutEntryFor('background-audio', 'tab')).toBeNull()
  })

  it('has an entry for every unavailable feature', () => {
    expect(tableCovers(Object.keys(FEATURE_TABLE)).ok).toBe(true)
    expect(tableCovers(['teleport'])).toEqual({ ok: false, missing: ['teleport'] })
  })
})
