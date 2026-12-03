import { describe, expect, it } from 'vitest'
import {
  derivationIsPure,
  deriveUserId,
  derivesFromRequestAlias,
  legacyUserId,
  P256_SPKI_HEADER,
  USER_ID_HEX_CHARS,
  USER_ID_PREFIX,
} from '../src/platform-worker-identity-id'

const digestA = 'a'.repeat(64)
const digestB = 'b'.repeat(64)

describe('PLAT-1002 worker user id derivation', () => {
  it('rule 2: the id is the prefix plus 32 hex characters of the digest', () => {
    const id = deriveUserId(digestA)
    expect(id).toBe(`${USER_ID_PREFIX}${'a'.repeat(USER_ID_HEX_CHARS)}`)
    expect(id).toHaveLength(4 + 32)
  })

  it('acceptance 1: two different keys derive two different ids', () => {
    expect(deriveUserId(digestA)).not.toBe(deriveUserId(digestB))
  })

  it('acceptance 2: the same key derives the same id', () => {
    expect(deriveUserId(digestA)).toBe(deriveUserId(digestA))
    expect(deriveUserId(digestA.toUpperCase())).toBe(deriveUserId(digestA))
  })

  it('acceptance 3: the legacy SPKI-prefix derivation collapses distinct keys', () => {
    const keyOne = `${P256_SPKI_HEADER}AAAABBBBCCCCDDDD`
    const keyTwo = `${P256_SPKI_HEADER}EEEEFFFFGGGGHHHH`
    expect(legacyUserId(keyOne)).toBe(legacyUserId(keyTwo))
    expect(legacyUserId(keyOne)).toBe(`${USER_ID_PREFIX}${P256_SPKI_HEADER}`)
    expect(deriveUserId(digestA)).not.toBe(deriveUserId(digestB))
  })

  it('rules 3-4: derivation is pure and never reads a request alias', () => {
    expect(derivationIsPure()).toBe(true)
    expect(derivesFromRequestAlias()).toBe(false)
  })
})
