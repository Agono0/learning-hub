/**
 * #6445 class 1: the server's English refusal must not beat the translated one.
 *
 * The old shape was `data.error ?? t(key)`, which reads the server's sentence whenever the server
 * has one - so an Arabic reader gets English exactly when the message matters most. These cases pin
 * the replacement: the code is the contract, the message is never consulted, and an unmapped code
 * falls back to the page's own sentence instead of the server's text.
 */
import { describe, expect, it } from 'vitest'
import { refusalCode, refusalKey, refusalKeyForCode } from '../src/lib/server-refusal'

const KEYS = { backup_decrypt_failed: 's4.el.backup.restore.wrongPassphrase' }

describe('refusalKey', () => {
  it('maps a named refusal to its catalog key', () => {
    const err = Object.assign(new Error('Decryption failed'), {
      status: 400,
      code: 'backup_decrypt_failed',
    })
    expect(refusalKey(err, KEYS)).toBe('s4.el.backup.restore.wrongPassphrase')
  })

  it('returns nothing for an unmapped code, so the caller keeps its own sentence', () => {
    const err = Object.assign(new Error('nope'), { status: 400, code: 'something_new' })
    expect(refusalKey(err, KEYS)).toBeUndefined()
  })

  it('returns nothing for an error with no code at all', () => {
    expect(refusalKey(new Error('Decryption failed'), KEYS)).toBeUndefined()
    expect(refusalKey('a string', KEYS)).toBeUndefined()
    expect(refusalKey(null, KEYS)).toBeUndefined()
  })

  it('never returns the error message, only keys', () => {
    const err = Object.assign(new Error('Decryption failed — wrong passphrase'), { code: 'x' })
    for (const code of [err, new Error('plain')]) {
      const key = refusalKey(code, KEYS)
      expect(key === undefined || key.startsWith('s4.')).toBe(true)
    }
  })
})

describe('refusalCode', () => {
  it('reads a code off a rebuilt error, not only a HubApiError instance', () => {
    expect(refusalCode({ code: 'backup_decrypt_failed' })).toBe('backup_decrypt_failed')
    expect(refusalCode({ code: '' })).toBeUndefined()
    expect(refusalCode({ code: 42 })).toBeUndefined()
  })
})

describe('refusalKeyForCode', () => {
  it('maps a body code and ignores an absent or unknown one', () => {
    expect(refusalKeyForCode('backup_decrypt_failed', KEYS)).toBe(
      's4.el.backup.restore.wrongPassphrase',
    )
    expect(refusalKeyForCode(undefined, KEYS)).toBeUndefined()
    expect(refusalKeyForCode('other', KEYS)).toBeUndefined()
  })
})
