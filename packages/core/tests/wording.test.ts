/** @file packages/core/tests/wording.test.ts — a toggle states what it is set to (BIN-001). */
import { describe, expect, it } from 'vitest'
import { EN_STATE_WORDS, lintWording, toggleWording } from '../src/state/wording'

describe('toggleWording', () => {
  it('names the feature and then its state', () => {
    expect(toggleWording('Notifications', 'on')).toEqual({
      label: 'Notifications',
      stateWord: 'On',
      text: 'Notifications: On',
    })
    expect(toggleWording('Dark mode', 'off').text).toBe('Dark mode: Off')
  })

  it('takes the state words from one place', () => {
    expect(toggleWording('Notifications', 'on', { on: 'مفعّل', off: 'متوقف' }).text).toBe(
      'Notifications: مفعّل',
    )
    expect(EN_STATE_WORDS.off).toBe('Off')
  })

  it('trims a label with stray spaces', () => {
    expect(toggleWording('  Notifications  ', 'on').text).toBe('Notifications: On')
  })
})

describe('lintWording', () => {
  it('passes a label that carries its state', () => {
    expect(lintWording({ label: 'Notifications: On', stateWord: 'On' })).toEqual([])
    expect(lintWording({ label: 'Dark mode off', stateWord: 'off' })).toEqual([])
  })

  it('fails a bare label with no state word', () => {
    expect(lintWording({ label: 'Notifications', stateWord: null })).toEqual([
      { code: 'state_missing', label: 'Notifications' },
    ])
  })

  it('fails a state shown only by colour, with its own code', () => {
    expect(lintWording({ label: 'Notifications', stateWord: null, colorOnly: true })).toEqual([
      { code: 'state_color_only', label: 'Notifications' },
    ])
  })

  it('fails a double negative', () => {
    expect(lintWording({ label: 'Disable notifications', stateWord: 'Off' })).toEqual([
      { code: 'double_negative', label: 'Disable notifications' },
    ])
  })
})
