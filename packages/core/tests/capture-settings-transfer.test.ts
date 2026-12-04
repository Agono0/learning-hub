/**
 * The capture settings file (spec 17.07 CST-010; CAP-33).
 *
 * The file is small and separate from the whole backup, and it never carries the capture address,
 * the sender lists, a token or the sync passphrase: the builder is handed a snapshot that really
 * holds them and drops them itself, which is what these tests check. The rest is the byte limit, the
 * local-date file name, the two import modes with no default, the version rule and the unknown keys.
 */
import { describe, expect, it } from 'vitest'
import {
  CAPTURE_SETTINGS_MAX_BYTES,
  CAPTURE_SETTINGS_VERSION,
  TRANSFER_FORBIDDEN_KEYS,
  buildTransferFile,
  forbiddenKeysIn,
  importMode,
  parseTransferFile,
  applyPreferences,
  previewPreferences,
  unknownPreferenceKeys,
  transferFileName,
} from '../src/capture/settings-transfer'

const snapshot = {
  preferences: { notifications: 'true', 'defaults.share.mode': 'bookmark' },
  templates: [{ id: 't1', body: 'Hello {title}' }],
  destinationDefaults: { Main: '3' },
  shortcuts: { singleKeyShortcuts: 'true' },
  captureAddress: 'secret-local@in.learninghub.app',
  aliases: ['alias-one'],
  senderLists: ['someone@example.com'],
  pairingToken: 'pair-token-value',
  syncPassphrase: 'the-passphrase',
  tokens: ['a-token'],
}

describe('the export', () => {
  it('carries the four groups and drops every secret', () => {
    const built = buildTransferFile(snapshot, '2026-12-04')
    expect(built.fileName).toBe('learning-hub-capture-settings-2026-12-04.json')
    expect(built.file.version).toBe(CAPTURE_SETTINGS_VERSION)
    expect(Object.keys(built.file).sort()).toEqual(
      [
        'destinationDefaults',
        'exportedAt',
        'preferences',
        'shortcuts',
        'templates',
        'version',
      ].sort(),
    )
    expect(built.file.preferences).toEqual(snapshot.preferences)
    expect(built.file.templates).toHaveLength(1)
    expect(forbiddenKeysIn(built.file)).toEqual([])
    for (const secret of [
      'secret-local@in.learninghub.app',
      'alias-one',
      'someone@example.com',
      'pair-token-value',
      'the-passphrase',
      'a-token',
    ]) {
      expect(built.json).not.toContain(secret)
    }
    expect(built.dropped.sort()).toEqual(
      [
        'aliases',
        'captureAddress',
        'pairingToken',
        'senderLists',
        'syncPassphrase',
        'tokens',
      ].sort(),
    )
  })

  it('names the file after the local date, not UTC', () => {
    expect(transferFileName('2026-01-02')).toBe('learning-hub-capture-settings-2026-01-02.json')
  })

  it('writes an empty group rather than dropping it', () => {
    const built = buildTransferFile({ preferences: {} }, '2026-12-04')
    expect(built.file.templates).toEqual([])
    expect(built.file.destinationDefaults).toEqual({})
    expect(built.dropped).toEqual([])
  })

  it('refuses a file over 256 KB and names the limit', () => {
    const big = { preferences: { huge: 'x'.repeat(CAPTURE_SETTINGS_MAX_BYTES) } }
    const built = buildTransferFile(big, '2026-12-04')
    expect(built.byteSize).toBeGreaterThan(CAPTURE_SETTINGS_MAX_BYTES)
    expect(built.tooLarge.refused).toBe(true)
    expect(built.tooLarge.message).toContain('256 KB')
  })

  it('finds a forbidden name at any depth', () => {
    expect(forbiddenKeysIn({ a: { b: [{ captureAddress: 'x' }] } })).toEqual(['captureAddress'])
    expect(forbiddenKeysIn({ preferences: { captureAddress: 'x' } })).toEqual(['captureAddress'])
    expect(TRANSFER_FORBIDDEN_KEYS).toContain('syncPassphrase')
  })
})

describe('the import', () => {
  it('has two modes and no default', () => {
    expect(importMode('preview').mode).toBe('preview')
    expect(importMode('apply').mode).toBe('apply')
    expect(importMode(null)).toEqual({ mode: null, refused: true })
    expect(importMode('merge').refused).toBe(true)
  })

  it('previews a change and changes nothing', () => {
    const plan = previewPreferences(
      { notifications: 'false' },
      { notifications: 'true', retention: '90' },
    )
    expect(plan.applied).toBe(false)
    expect(plan.changes).toEqual([
      { key: 'notifications', from: 'false', to: 'true' },
      { key: 'retention', from: '', to: '90' },
    ])
  })

  it('lists the keys this build has no vocabulary for', () => {
    expect(
      unknownPreferenceKeys({ notifications: 'true', 'defaults.share.mode': 'bookmark' }, [
        'notifications',
      ]),
    ).toEqual(['defaults.share.mode'])
  })

  it('applies only the keys the person accepted', () => {
    const applied = applyPreferences(
      { notifications: 'false', retention: '30' },
      { notifications: 'true', retention: '90' },
      ['retention'],
    )
    expect(applied.replaced).toEqual(['retention'])
    expect(applied.values).toEqual({ notifications: 'false', retention: '90' })
  })

  it('reads a file back with its version, and lists the keys it does not know', () => {
    const built = buildTransferFile(snapshot, '2026-12-04')
    const parsed = parseTransferFile(
      JSON.stringify({ ...built.file, fromTheFuture: 'x', preferences: { notifications: 'true' } }),
    )
    expect(parsed.ok).toBe(true)
    expect(parsed.migrate).toBe(false)
    expect(parsed.unknown).toEqual(['fromTheFuture'])
    expect(parsed.file?.preferences).toEqual({ notifications: 'true' })
  })

  it('refuses a newer file by name and migrates an older one', () => {
    const newer = parseTransferFile(
      JSON.stringify({ version: CAPTURE_SETTINGS_VERSION + 1, preferences: {} }),
    )
    expect(newer.ok).toBe(false)
    expect(newer.refusal).toContain('newer version')
    const older = parseTransferFile(JSON.stringify({ version: 1, preferences: {} }))
    expect(older.ok).toBe(true)
    expect(older.migrate).toBe(true)
  })

  it('refuses a file that is not an object, is not JSON, or is too large', () => {
    expect(parseTransferFile('not json').refusal).toContain('not valid JSON')
    expect(parseTransferFile('[]').refusal).toContain('not an object')
    const huge = JSON.stringify({
      version: CAPTURE_SETTINGS_VERSION,
      preferences: { a: 'x'.repeat(CAPTURE_SETTINGS_MAX_BYTES) },
    })
    expect(parseTransferFile(huge).refusal).toContain('256 KB')
  })
})
