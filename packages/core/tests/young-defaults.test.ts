import { describe, expect, it } from 'vitest'
import {
  YOUNG_MODE_DEFAULTS,
  changedDefaultsList,
  firstNameForDisplay,
  presenceVisible,
} from '../src/young/defaults'

describe('young members changed defaults (COL-901)', () => {
  it('sets the five defaults in the mode', () => {
    expect(YOUNG_MODE_DEFAULTS).toEqual({
      directMessages: false,
      guestAccess: false,
      publicLinks: false,
      nameDisplay: 'first_name',
      presence: 'shared_pages_only',
    })
  })

  it('lists each changed default for the owner', () => {
    const list = changedDefaultsList()
    expect(list).toHaveLength(5)
    expect(list.find((x) => x.key === 'nameDisplay')?.value).toBe('first_name')
    expect(list.find((x) => x.key === 'directMessages')?.value).toBe('false')
  })

  it('shows the first name in shared content', () => {
    expect(firstNameForDisplay('Fatima Al Zahra', 'given_first')).toBe('Fatima')
    expect(firstNameForDisplay('Fatima Al Zahra', 'family_first')).toBe('Zahra')
    expect(firstNameForDisplay('   ', 'given_first')).toBe('')
  })

  it('shows presence only on shared pages while the mode is on', () => {
    expect(presenceVisible('elsewhere', true)).toBe(false)
    expect(presenceVisible('shared_page', true)).toBe(true)
    expect(presenceVisible('elsewhere', false)).toBe(true)
  })
})
