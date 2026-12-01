import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  ALLOWED_SOURCES,
  FORBIDDEN_SOURCES,
  NONCE_BYTES,
  SECURITY_RANDOM_PATHS,
  TOKEN_BYTES,
  findForbiddenRandomUses,
  mintNonce,
  mintToken,
  randomBytes,
  type RandomSource,
} from '../src/crypto-random'

const counterSource = (): RandomSource => {
  let next = 0
  return {
    getRandomValues: (array: Uint8Array) => {
      for (let index = 0; index < array.byteLength; index += 1) array[index] = next++ % 256
      return array
    },
  }
}

describe('ENC-016 random source policy', () => {
  it('rules 1 and 2: the allowed and forbidden sources are named', () => {
    expect(ALLOWED_SOURCES).toEqual(['crypto.getRandomValues', 'crypto.randomUUID'])
    expect(FORBIDDEN_SOURCES).toContain('Math.random')
    expect(FORBIDDEN_SOURCES).toContain('a counter')
  })

  it('rule 4: a token carries 32 bytes of CSPRNG output as base64url', () => {
    expect(TOKEN_BYTES).toBe(32)
    const token = mintToken(counterSource())
    expect(token).toMatch(/^[A-Za-z0-9_-]+$/)
    expect(token).toHaveLength(43)
  })

  it('rule 5: a nonce carries 16 bytes', () => {
    expect(NONCE_BYTES).toBe(16)
    const nonce = mintNonce(counterSource())
    expect(nonce).toHaveLength(22)
  })

  it('rule 6: a runtime with no CSPRNG refuses to mint', () => {
    expect(() => mintToken(null)).toThrow('no CSPRNG available')
    expect(() => randomBytes(8, null)).toThrow('no CSPRNG available')
  })

  it('rule 3: the security paths carry no Math.random, checked against the real files', () => {
    const root = join(__dirname, '..', '..', '..')
    const files = SECURITY_RANDOM_PATHS.map((path) => ({
      path,
      text: readFileSync(join(root, path), 'utf8'),
    }))
    expect(findForbiddenRandomUses(files)).toEqual([])
  })

  it('rule 3: a planted Math.random in a security path is caught', () => {
    const planted = findForbiddenRandomUses([
      { path: 'packages/core/src/crypto-sync.ts', text: 'const salt = Math.random()' },
      { path: 'packages/core/src/a11y/wcag.ts', text: 'const id = Math.random()' },
    ])
    expect(planted).toHaveLength(1)
    expect(planted[0].path).toBe('packages/core/src/crypto-sync.ts')
    expect(planted[0].line).toBe(1)
  })
})
