/** PRM-020 rule 5: every audience kind has catalog wording in both locales. */
import { describe, expect, it } from 'vitest'
import { AUDIENCE_KINDS } from '../src/workspace'
import { en } from '../src/i18n/catalogs/lanes/l5d-invites'
import { ar } from '../src/i18n/catalogs/lanes/l5d-invites.ar'

describe('audience wording catalog (PRM-020)', () => {
  it('has an en and an ar string for every audience kind', () => {
    for (const kind of AUDIENCE_KINDS) {
      expect(en[`audience.${kind}`], `en audience.${kind}`).toBeTruthy()
      expect(ar[`audience.${kind}`], `ar audience.${kind}`).toBeTruthy()
    }
    // Rule 3: the word "private" belongs to "only you" alone.
    for (const kind of AUDIENCE_KINDS) {
      if (kind === 'only_you') continue
      expect(en[`audience.${kind}`].toLowerCase()).not.toContain('private')
    }
    // Rule 4: a guest reads "shared with you", never the workspace audience.
    expect(en['audience.guest']).toBe('shared with you')
  })
})
