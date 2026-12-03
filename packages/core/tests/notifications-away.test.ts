/** A session that ended while away (AMB-3202). */
import { describe, expect, it } from 'vitest'
import { afterDismissed, onReturn, wordingCheck } from '../src/notifications/away-notice'

const base = {
  endedWhileAway: true,
  endedByUser: false,
  discarded: false,
  sharedDevice: false,
  minutes: 25,
}

describe('AMB-3202 away notice', () => {
  it('shows one in app notice with the length and a restart, and no push', () => {
    const notice = onReturn(base)
    expect(notice.shown).toBe(true)
    expect(notice.text).toContain('25')
    expect(notice.actions).toEqual(['start-another'])
    expect(notice.push).toBe(false)
  })

  it('shows nothing when the user ended it or it was discarded', () => {
    expect(onReturn({ ...base, endedByUser: true }).shown).toBe(false)
    expect(onReturn({ ...base, discarded: true }).shown).toBe(false)
    expect(onReturn({ ...base, endedWhileAway: false }).shown).toBe(false)
  })

  it('carries no length on a shared device', () => {
    expect(onReturn({ ...base, sharedDevice: true }).text).not.toContain('25')
  })

  it('is gone after one dismissal', () => {
    expect(afterDismissed()).toEqual({ shownAgain: false })
  })

  it('uses no urgency wording', () => {
    expect(wordingCheck('Your session ended after 25 minutes.').clean).toBe(true)
    expect(wordingCheck('You missed your last chance.').clean).toBe(false)
  })
})
