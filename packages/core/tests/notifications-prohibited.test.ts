/** Notifications the app will not send (AMB-3204). */
import { describe, expect, it } from 'vitest'
import { NOTICE_KINDS } from '../src/notifications/catalogue'
import {
  PROHIBITED_KINDS,
  URGENCY_TERMS,
  catalogueIsClean,
  catalogueMatchesPolicy,
  prohibitedListText,
} from '../src/notifications/prohibited'

describe('AMB-3204 prohibited notices', () => {
  it('names the kinds that never exist', () => {
    expect(PROHIBITED_KINDS).toContain('streak')
    expect(PROHIBITED_KINDS).toContain('re-engagement')
    expect(PROHIBITED_KINDS).toContain('other-person-activity')
    expect(PROHIBITED_KINDS).toContain('note')
  })

  it('keeps the shipped catalogue to the four allowed kinds', () => {
    expect(catalogueMatchesPolicy(NOTICE_KINDS)).toBe(true)
    expect(catalogueMatchesPolicy([...NOTICE_KINDS, 'streak'])).toBe(false)
  })

  it('flags a prohibited kind in any list', () => {
    expect(catalogueIsClean(NOTICE_KINDS).clean).toBe(true)
    expect(catalogueIsClean(['session-end', 'digest'])).toEqual({
      clean: false,
      offending: ['digest'],
    })
  })

  it('uses no urgency wording in the help list', () => {
    expect(URGENCY_TERMS).toContain('countdown')
    expect(prohibitedListText().toLowerCase()).not.toMatch(/hurry|countdown|expires/)
  })
})
