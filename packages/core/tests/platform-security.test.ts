import { describe, expect, it } from 'vitest'
import {
  CLIPBOARD_SECRET_CLEAR_MS,
  CSP_DIRECTIVES,
  auditCsp,
  auditCspDirective,
  commandShippable,
  cspViolationDestination,
  dataDestructionAllowedOnDetection,
  debuggerResponse,
  decideNavigation,
  ipcPathAllowed,
  looksSecretShaped,
  mustScrubOn,
} from '../src/platform-security'
import {
  presentationModeIncludes,
  redactSecrets,
  requestsCaptureProtection,
  resolveCaptureAccessibilityConflict,
  rootedDevicePolicy,
  sdkMayReceiveVaultContent,
  secretAllowedIn,
  secretStoreFor,
  secretStoreLossFlow,
  universalClipboardTreatsSecrets,
  unprotectedSensitiveScreen,
  validateStringArg,
} from '../src/platform-security'

describe('csp', () => {
  it('covers the five directives (PLAT-260 rule 1)', () => {
    expect(CSP_DIRECTIVES).toEqual([
      'script-src',
      'style-src',
      'img-src',
      'font-src',
      'connect-src',
    ])
  })

  it('flags inline scripts, eval and wildcards (PLAT-260 rules 1 and 2)', () => {
    expect(auditCspDirective('script-src', ["'self'", "'unsafe-inline'"])).toEqual([
      { directive: 'script-src', problem: 'unsafe-inline' },
    ])
    expect(auditCspDirective('script-src', ["'unsafe-eval'"])).toEqual([
      { directive: 'script-src', problem: 'unsafe-eval' },
    ])
    expect(auditCspDirective('img-src', ['*'])).toEqual([
      { directive: 'img-src', problem: 'wildcard' },
    ])
    expect(auditCspDirective('style-src', ["'self'", "'unsafe-inline'"])).toEqual([])
  })

  it('flags missing directives in a whole policy', () => {
    const findings = auditCsp({ 'script-src': ["'self'"] })
    expect(findings).toHaveLength(4)
    expect(findings.every((f) => f.problem === 'missing-directive')).toBe(true)
    expect(
      auditCsp({
        'script-src': ["'self'"],
        'style-src': ["'self'"],
        'img-src': ["'self'"],
        'font-src': ["'self'"],
        'connect-src': ["'self'"],
      }),
    ).toEqual([])
  })

  it('routes navigation to app, system browser or block (PLAT-260 rule 3)', () => {
    expect(decideNavigation('https://app.local/deck/1', 'https://app.local', [])).toBe(
      'navigate-in-app',
    )
    expect(
      decideNavigation('https://docs.example.com/x', 'https://app.local', ['docs.example.com']),
    ).toBe('open-system-browser')
    expect(
      decideNavigation('https://evil.example/x', 'https://app.local', ['docs.example.com']),
    ).toBe('block')
    expect(decideNavigation('not a url', 'https://app.local', [])).toBe('block')
  })

  it('reports violations locally only (PLAT-260 rule 4)', () => {
    expect(cspViolationDestination()).toBe('local-diagnostics')
  })
})

describe('ipc', () => {
  it('requires justification and a worst-case review note (PLAT-261 rules 1 and 4)', () => {
    expect(commandShippable({ name: 'x', justification: 'sync', reviewNote: 'reads files' })).toBe(
      true,
    )
    expect(commandShippable({ name: 'x', justification: null, reviewNote: 'reads files' })).toBe(
      false,
    )
    expect(commandShippable({ name: 'x', justification: 'sync', reviewNote: '  ' })).toBe(false)
  })

  it('scopes file commands to app roots (PLAT-261 rule 3)', () => {
    const roots = ['/data/app', '/data/app-shared']
    expect(ipcPathAllowed('/data/app/files/a.txt', roots)).toBe(true)
    expect(ipcPathAllowed('/data/app', roots)).toBe(true)
    expect(ipcPathAllowed('/data/app/../../etc/passwd', roots)).toBe(false)
    expect(ipcPathAllowed('/etc/passwd', roots)).toBe(false)
    expect(ipcPathAllowed('/data/app2/x', roots)).toBe(false)
    expect(ipcPathAllowed('', roots)).toBe(false)
    expect(ipcPathAllowed('/data/app/\0evil', roots)).toBe(false)
  })

  it('validates string arguments as untrusted (PLAT-261 rule 2)', () => {
    expect(validateStringArg('hello', 100)).toEqual({ ok: true })
    expect(validateStringArg('', 100)).toEqual({ ok: false, reason: 'malformed' })
    expect(validateStringArg('x'.repeat(101), 100)).toEqual({ ok: false, reason: 'malformed' })
    expect(validateStringArg(42, 100)).toEqual({ ok: false, reason: 'malformed' })
    expect(validateStringArg('a\0b', 100)).toEqual({ ok: false, reason: 'malformed' })
  })
})

describe('secrets', () => {
  it('maps each platform to its store (PLAT-263 rule 1)', () => {
    expect(secretStoreFor('ios')).toBe('keychain')
    expect(secretStoreFor('android')).toBe('keystore')
    expect(secretStoreFor('macos')).toBe('credential-store')
    expect(secretStoreFor('windows')).toBe('credential-store')
    expect(secretStoreFor('web')).toBe('memory-only')
    expect(secretStoreLossFlow()).toBe('named-reauth')
  })

  it('never lets secrets ride any outbound channel (PLAT-263 rules 2 and 3)', () => {
    for (const channel of [
      'url',
      'deep-link',
      'log',
      'diagnostics',
      'analytics',
      'crash-report',
      'pairing-payload',
    ] as const) {
      expect(secretAllowedIn(channel)).toBe(false)
    }
  })

  it('detects and redacts secret-shaped strings (PLAT-263 rule 2)', () => {
    expect(looksSecretShaped('sk_abcdefghijklmnop')).toBe(true)
    expect(looksSecretShaped('ABCD-EFGH-IJKL-MNOP')).toBe(true)
    expect(looksSecretShaped('ordinary sentence')).toBe(false)
    expect(redactSecrets('token sk_abcdefghijklmnop here')).toBe('token [redacted] here')
  })

  it('offers clipboard auto-clear and universal marking for secrets (PLAT-660)', () => {
    expect(CLIPBOARD_SECRET_CLEAR_MS).toBe(60_000)
    expect(universalClipboardTreatsSecrets()).toBe('same-marking')
  })

  it('scrubs on lock, free and blur (PLAT-663)', () => {
    expect(mustScrubOn('lock')).toBe(true)
    expect(mustScrubOn('free')).toBe(true)
    expect(mustScrubOn('field-blur')).toBe(true)
  })
})

describe('protection', () => {
  it('protects sensitive screens only (PLAT-658 rules 1 and 3)', () => {
    expect(requestsCaptureProtection('recovery-codes')).toBe(true)
    expect(requestsCaptureProtection('pairing')).toBe(true)
    expect(requestsCaptureProtection('ordinary')).toBe(false)
    expect(unprotectedSensitiveScreen()).toBe('warn-before-secrets')
  })

  it('resolves accessibility conflicts in favor of access (PLAT-665 rule 1)', () => {
    expect(resolveCaptureAccessibilityConflict()).toBe('accessibility-wins-inform-user')
  })

  it('filters sensitive surfaces out of presentation mode (PLAT-659 rule 3)', () => {
    expect(presentationModeIncludes('ordinary')).toBe(true)
    expect(presentationModeIncludes('vault-secret')).toBe(false)
  })

  it('responds to debuggers without destroying data (PLAT-662 rules 2 and 4)', () => {
    expect(debuggerResponse(true)).toBe('hide-secrets')
    expect(debuggerResponse(false)).toBe('none')
    expect(dataDestructionAllowedOnDetection()).toBe(false)
  })

  it('warns on rooted devices unless enterprise mandates blocking (PLAT-661)', () => {
    expect(rootedDevicePolicy(false)).toBe('warn')
    expect(rootedDevicePolicy(true)).toBe('block')
  })

  it('lets only the editor SDK receive vault content (PLAT-664 rule 2)', () => {
    expect(sdkMayReceiveVaultContent({ isEditor: true })).toBe(true)
    expect(sdkMayReceiveVaultContent({ isEditor: false })).toBe(false)
  })
})
