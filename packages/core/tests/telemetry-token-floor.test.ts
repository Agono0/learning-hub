import { describe, expect, it } from 'vitest'
import { redactCrashText, redactTokenRuns } from '../src/logging/scrub'

describe('the token floor, in both directions', () => {
  it('redacts a real-shaped 16 character GitHub token', () => {
    expect(redactTokenRuns('ghp_0123456789abcdef')).toBe('[redacted:token]')
    expect(redactTokenRuns('github_pat_0123456789abcdef')).toBe('[redacted:token]')
  })

  it('redacts a random API key shape', () => {
    expect(redactTokenRuns('aB3kL9mN2pQ7rS1tU4vW5x')).toBe('[redacted:token]')
    expect(redactTokenRuns('sk-abcdefghijklmnopqrstuvwx')).toBe('[redacted:token]')
  })

  it('redacts a base32 authenticator secret', () => {
    expect(redactTokenRuns('JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP')).toBe('[redacted:token]')
  })

  it('redacts a PEM private key block whole', () => {
    const key = '-----BEGIN RSA PRIVATE KEY-----\nMIIEow\n-----END RSA PRIVATE KEY-----'
    expect(redactTokenRuns(key)).toBe('[redacted:private-key]')
  })

  it('leaves an identifier that is not a credential alone', () => {
    expect(redactTokenRuns('CardScheduleStudio2')).toBe('CardScheduleStudio2')
    expect(redactTokenRuns('useAppTranslator')).toBe('useAppTranslator')
    expect(redactTokenRuns('apps/web/src/components/cards/CardBrowser.tsx')).toBe(
      'apps/web/src/components/cards/CardBrowser.tsx',
    )
  })

  it('still labels a long run of one character as base64, not as a token', () => {
    expect(redactCrashText('A'.repeat(60))).toBe('[redacted:base64]')
  })
})
