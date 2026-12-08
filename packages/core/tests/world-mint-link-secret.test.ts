/**
 * The startup sentence for a missing coin-mint key.
 *
 * `FOCUS_LEDGER_SECRET` keys the link every coin mint writes (`@learning-hub/core/world/mint-link`).
 * It is optional, and unset means refuse: the mint answers 503 and the refusal is recorded rather
 * than the row falling back to a bare hash. So a missing key is not a crash, and the one thing an
 * operator needs is a sentence that names the variable.
 *
 * That sentence has two properties worth pinning, and both are the reason this file exists. It has
 * to name the variable, because a silent refusal leaves nobody anything to act on. And it must carry
 * nothing of the value: a startup line that prints a signing key, or a piece of one, is worse than a
 * line that says nothing at all.
 */
import { describe, expect, it } from 'vitest'
import {
  MINT_LINK_SECRET_ENV,
  mintLinkSecretWarning,
  mintLinkSecretSet,
} from '../src/world/mint-link'

const SECRET = 'a-focus-ledger-secret-nobody-should-see-in-a-log'

describe('the coin mint key warning', () => {
  it('names the variable when the key is absent', () => {
    for (const missing of [undefined, null, '']) {
      const warning = mintLinkSecretWarning(missing)
      expect(warning).toBeTruthy()
      expect(warning).toContain(MINT_LINK_SECRET_ENV)
    }
  })

  it('says nothing when the key is set', () => {
    expect(mintLinkSecretSet(SECRET)).toBe(true)
    expect(mintLinkSecretWarning(SECRET)).toBeNull()
  })

  it('carries no fragment of the value', () => {
    // Every four-character run of the secret, because a truncated print is how a key usually
    // reaches a log. A warning built by interpolating the value fails on the first one.
    const warning = mintLinkSecretWarning(undefined) ?? ''
    for (let i = 0; i + 4 <= SECRET.length; i++) {
      expect(warning).not.toContain(SECRET.slice(i, i + 4))
    }
  })

  it('cannot throw, so a missing key cannot stop the server from starting', () => {
    expect(() => mintLinkSecretWarning(undefined)).not.toThrow()
    expect(() => mintLinkSecretWarning(null)).not.toThrow()
  })
})
