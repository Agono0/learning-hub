import { describe, expect, it } from 'vitest'
import {
  CLIENT_CAPABILITIES,
  CLIENT_LOCAL_STATE_ALLOWED,
  CLIENT_LOCAL_STATE_FORBIDDEN,
  CLIENT_SECURITY_MATRIX,
  CLIENT_VERSION_REFUSED_STATUS,
  CLI_CHAIN_REFUSED_EXIT,
  CLI_NEVER_PERSISTS,
  EXTENSION_CAPTURE_PATH,
  MAX_VERSIONS_BEHIND,
  MIN_CLIENT_VERSIONS,
  PARITY_LIMITS,
  SECURITY_FEATURES,
  VAULT_CLIENTS,
  absentFeatures,
  canReadEnvelope,
  captureNoticeDue,
  clientTable,
  clientsWith,
  cliVerification,
  compareVersions,
  exportWarningRequired,
  extensionMayReadKey,
  extensionMayUnlock,
  extraStateDeclared,
  featureIsClaim,
  matrixRows,
  mayKeepLocally,
  mayPerform,
  meetsMinimumVersion,
  plaintextFileAllowed,
  refusalFor,
  securityCell,
  showsVerifiedBadge,
  skewWithinBound,
  writesCurrentEnvelope,
} from '../src/private-vault/clients'

describe('the client table (ENC-330)', () => {
  it('lists four clients and derives the table from the constant', () => {
    expect(VAULT_CLIENTS).toEqual(['browser', 'native', 'cli', 'extension'])
    const rows = clientTable()
    expect(rows).toHaveLength(4)
    for (const row of rows) expect(row).toEqual(CLIENT_CAPABILITIES[row.client])
  })

  it('declares the three columns for every client', () => {
    for (const row of clientTable()) {
      expect(row.client).toBeTruthy()
      expect(['memory', 'command', 'activated-tab']).toContain(row.holdsKey)
      expect(typeof row.showsContent).toBe('boolean')
      expect(row.operations.length).toBeGreaterThan(0)
    }
  })

  it('lets the browser and the native app hold a key and show content', () => {
    for (const client of ['browser', 'native'] as const) {
      expect(CLIENT_CAPABILITIES[client].holdsKey).toBe('memory')
      expect(CLIENT_CAPABILITIES[client].showsContent).toBe(true)
    }
  })

  it('keeps the CLI key for one command and no rich content', () => {
    expect(CLIENT_CAPABILITIES.cli.holdsKey).toBe('command')
    expect(CLIENT_CAPABILITIES.cli.showsContent).toBe(false)
  })

  it('gives the extension the key only for an activated tab, never in the background', () => {
    expect(CLIENT_CAPABILITIES.extension.holdsKey).toBe('activated-tab')
    expect(CLIENT_CAPABILITIES.extension.operations).toEqual(['capture'])
  })

  it('refuses an operation a client does not declare', () => {
    expect(mayPerform('browser', 'share')).toEqual({ ok: true, value: true })
    expect(mayPerform('extension', 'read')).toEqual({
      ok: false,
      denial: 'operation_unsupported',
    })
    expect(mayPerform('cli', 'share')).toEqual({ ok: false, denial: 'operation_unsupported' })
  })
})

describe('security features are not per client (ENC-332)', () => {
  it('covers the five features on every client', () => {
    expect(SECURITY_FEATURES).toHaveLength(5)
    expect(matrixRows()).toHaveLength(VAULT_CLIENTS.length * SECURITY_FEATURES.length)
  })

  it('has a present or absent cell for every pair, and no empty row', () => {
    for (const row of matrixRows()) {
      const cell = row.cell
      if (cell.present) continue
      expect(typeof cell.reason).toBe('string')
      expect(cell.reason.length).toBeGreaterThan(0)
    }
  })

  it('gives an absent feature a reason the person can read', () => {
    expect(securityCell('browser', 'screenshot_blocking')).toEqual({
      present: false,
      reason: 'no_screenshot_control',
    })
    expect(absentFeatures('cli')).toEqual([
      { feature: 'app_lock', reason: 'no_session_to_lock' },
      { feature: 'screenshot_blocking', reason: 'no_screenshot_control' },
      { feature: 'clipboard_notice', reason: 'no_clipboard_control' },
    ])
  })

  it('shows the native app with every feature present', () => {
    expect(absentFeatures('native')).toEqual([])
  })

  it('never allows a partial state: every cell is fully present or absent', () => {
    for (const client of VAULT_CLIENTS)
      for (const feature of SECURITY_FEATURES) {
        const cell = CLIENT_SECURITY_MATRIX[client][feature]
        expect(Object.keys(cell).sort()).toEqual(cell.present ? ['present'] : ['present', 'reason'])
      }
  })
})

describe('what a degraded client refuses (ENC-333)', () => {
  it('names the missing capability and the clients that have it', () => {
    const refusal = refusalFor('no_secure_storage', 'cli')
    expect(refusal.missing).toBe('secureStorage')
    expect(refusal.alternatives).toEqual(['browser', 'native', 'extension'])
    expect(refusal.needsUpdate).toBe(false)
  })

  it('offers no alternative when the only fix is an update', () => {
    expect(refusalFor('envelope_too_new', 'browser')).toEqual({
      code: 'envelope_too_new',
      missing: null,
      alternatives: [],
      needsUpdate: true,
    })
  })

  it('withholds the verified badge where the chain cannot be verified', () => {
    expect(showsVerifiedBadge('extension')).toBe(false)
    expect(showsVerifiedBadge('cli')).toBe(true)
    expect(refusalFor('verification_unavailable', 'extension').alternatives).toEqual([
      'browser',
      'native',
      'cli',
    ])
  })

  it('shows the capture notice once per session', () => {
    expect(captureNoticeDue('browser', false)).toBe(true)
    expect(captureNoticeDue('browser', true)).toBe(false)
    expect(captureNoticeDue('native', false)).toBe(false)
  })

  it('finds every client that has a capability', () => {
    expect(clientsWith('secondClock')).toEqual(['native'])
    expect(clientsWith('controlsCapture')).toEqual(['native'])
  })
})

describe('version skew (ENC-334, ENC-337)', () => {
  it('refuses a newer envelope by name instead of guessing', () => {
    expect(canReadEnvelope(2, 2)).toEqual({ ok: true, value: true })
    expect(canReadEnvelope(1, 2)).toEqual({ ok: false, denial: 'envelope_too_new' })
  })

  it('never downgrades a write for an older peer', () => {
    expect(writesCurrentEnvelope(2, 2)).toBe(true)
    expect(writesCurrentEnvelope(1, 2)).toBe(false)
  })

  it('refuses a client below the minimum, at sign-in and on the next request', () => {
    expect(meetsMinimumVersion('browser', '1.0.0')).toEqual({ ok: true, value: true })
    expect(meetsMinimumVersion('browser', '0.9.9')).toEqual({
      ok: false,
      denial: 'client_version_refused',
    })
    expect(MIN_CLIENT_VERSIONS.cli).toBe('1.0.0')
    expect(CLIENT_VERSION_REFUSED_STATUS).toBe(426)
  })

  it('bounds skew at two versions behind', () => {
    expect(MAX_VERSIONS_BEHIND).toBe(2)
    expect(skewWithinBound('1.1.0', '1.2.0')).toEqual({ ok: true, value: true })
    expect(skewWithinBound('1.0.0', '1.2.0')).toEqual({
      ok: false,
      denial: 'client_version_refused',
    })
    expect(skewWithinBound('1.5.0', '1.2.0')).toEqual({ ok: true, value: true })
  })

  it('sorts versions and refuses one it cannot parse', () => {
    expect(compareVersions('1.2.3', '1.2.3')).toBe(0)
    expect(compareVersions('1.2.3', '1.10.0')).toBe(-1)
    expect(compareVersions('2.0.0', '1.9.9')).toBe(1)
    expect(compareVersions('nightly', '1.0.0')).toBe(-1)
    expect(meetsMinimumVersion('native', 'nightly')).toEqual({
      ok: false,
      denial: 'client_version_refused',
    })
  })
})

describe('the CLI (ENC-335)', () => {
  it('stops on a failed verification and exits non-zero', () => {
    expect(cliVerification(false, false)).toEqual({
      exitCode: CLI_CHAIN_REFUSED_EXIT,
      audit: null,
      proceeds: false,
    })
    expect(CLI_CHAIN_REFUSED_EXIT).not.toBe(0)
  })

  it('records an explicit override', () => {
    expect(cliVerification(false, true)).toEqual({
      exitCode: 0,
      audit: 'cli.chain_override',
      proceeds: true,
    })
  })

  it('carries on silently when the chain verifies', () => {
    expect(cliVerification(true, false)).toEqual({ exitCode: 0, audit: null, proceeds: true })
  })

  it('names the things it never persists', () => {
    expect([...CLI_NEVER_PERSISTS]).toEqual(['vault-key', 'passphrase', 'recovery-key'])
  })
})

describe('the browser extension (ENC-336)', () => {
  it('gives the key only during a person-initiated action on an activated tab', () => {
    expect(
      extensionMayReadKey({ personInitiated: true, tabActivated: true, backgroundWorker: false }),
    ).toEqual({ ok: true, value: true })
  })

  it('refuses the background worker and any action the person did not start', () => {
    expect(
      extensionMayReadKey({ personInitiated: true, tabActivated: true, backgroundWorker: true }),
    ).toEqual({ ok: false, denial: 'extension_key_out_of_scope' })
    expect(
      extensionMayReadKey({ personInitiated: false, tabActivated: true, backgroundWorker: false }),
    ).toEqual({ ok: false, denial: 'extension_key_out_of_scope' })
    expect(
      extensionMayReadKey({ personInitiated: true, tabActivated: false, backgroundWorker: false }),
    ).toEqual({ ok: false, denial: 'extension_key_out_of_scope' })
  })

  it('cannot unlock on its own and captures through the app path', () => {
    expect(extensionMayUnlock()).toBe(false)
    expect(EXTENSION_CAPTURE_PATH).toBe('app-encryption-path')
  })
})

describe('what a client may keep locally (ENC-338)', () => {
  it('lists six allowed kinds and four forbidden ones', () => {
    expect(CLIENT_LOCAL_STATE_ALLOWED).toHaveLength(6)
    expect(CLIENT_LOCAL_STATE_FORBIDDEN).toHaveLength(4)
  })

  it('refuses anything not on the allowed list', () => {
    for (const kind of CLIENT_LOCAL_STATE_ALLOWED)
      expect(mayKeepLocally(kind)).toEqual({ ok: true, value: true })
    for (const kind of CLIENT_LOCAL_STATE_FORBIDDEN)
      expect(mayKeepLocally(kind)).toEqual({ ok: false, denial: 'local_state_forbidden' })
    expect(mayKeepLocally('plaintext-index')).toEqual({
      ok: false,
      denial: 'local_state_forbidden',
    })
  })

  it('allows a plaintext file only for an export the person asked for, with a warning', () => {
    expect(plaintextFileAllowed(true)).toEqual({ ok: true, value: true })
    expect(plaintextFileAllowed(false)).toEqual({ ok: false, denial: 'local_state_forbidden' })
    expect(exportWarningRequired(true)).toBe(true)
    expect(exportWarningRequired(false)).toBe(false)
  })

  it('needs a reason for any extra state', () => {
    expect(extraStateDeclared('keeps a thumbnail cache under the device key')).toEqual({
      ok: true,
      value: true,
    })
    expect(extraStateDeclared('   ')).toEqual({ ok: false, denial: 'local_state_forbidden' })
    expect(extraStateDeclared(null)).toEqual({ ok: false, denial: 'local_state_forbidden' })
  })
})

describe('what parity cannot promise (ENC-339)', () => {
  it('states the five limits', () => {
    expect(PARITY_LIMITS).toEqual([
      'intent-not-build',
      'platform-drift',
      'device-compromise',
      'parity-is-not-strength',
      'untested-is-a-claim',
    ])
  })

  it('treats an untested feature as a claim', () => {
    expect(featureIsClaim(false)).toBe(true)
    expect(featureIsClaim(true)).toBe(false)
  })
})
