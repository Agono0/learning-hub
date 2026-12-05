import { describe, expect, it } from 'vitest'
import { SELF_CHECK_ITEMS, selfCheck, selfCheckText } from '../src/support/selfcheck'

describe('self check', () => {
  it('reports one line per item and defaults to unknown', () => {
    const check = selfCheck({ states: { vault_exists: 'pass', last_error_code: 'fail' } })
    expect(check.items.length).toBe(SELF_CHECK_ITEMS.length)
    expect(check.items.find((i) => i.item === 'vault_exists')?.state).toBe('pass')
    expect(check.items.find((i) => i.item === 'app_version')?.state).toBe('unknown')
    expect(check.fails).toEqual(['last_error_code'])
  })

  it('makes no network call, asks for no passphrase and never touches ciphertext', () => {
    const check = selfCheck({ states: {} })
    expect(check.networkCalls).toBe(0)
    expect(check.asksForAPassphrase).toBe(false)
    expect(check.touchesCiphertext).toBe(false)
    expect(check.copyable).toBe(true)
  })

  it('renders as copyable text', () => {
    const text = selfCheckText({ states: { vault_exists: 'pass' } })
    expect(text.split('\n').length).toBe(SELF_CHECK_ITEMS.length)
    expect(text).toContain('vault_exists: pass')
  })
})
