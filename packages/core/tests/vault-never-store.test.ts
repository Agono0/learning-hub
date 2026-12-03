import { describe, expect, it } from 'vitest'

import {
  BUNDLE_LITERAL_MIN_LENGTH,
  FORBIDDEN_PLAINTEXT_TARGETS,
  ITEM_KINDS,
  PLAINTEXT_DERIVED,
  VAULT_EXPORT_CONTENT_TYPE,
  breachCheckAllowed,
  bundleLiteralViolations,
  cacheAfterLock,
  clipboardHashPlacement,
  codeInNotification,
  csvReachableFromVault,
  decideWrite,
  derivedAllowed,
  exportDialog,
  exportException,
  exportFormats,
  exportWritesTempFile,
  findPlaintextColumns,
  fixedParameterAllowed,
  importSecurityQuestionColumns,
  keyBackupStatement,
  keyShapedColumns,
  notificationPayload,
  recoveryAnswerStorage,
  refusalsAreDated,
  reuseCheck,
  reuseCheckNetwork,
  reviewProposal,
  reviewWithMetadataList,
  saveActionIsExplicit,
  securityQuestionKind,
  shareRequest,
  staleAllowlist,
  vaultKeyPlaces,
  vaultPasteWarning,
} from '../src/private-vault/never-store'

describe('no plaintext copy anywhere', () => {
  it('refuses a plaintext write to every target', () => {
    expect(FORBIDDEN_PLAINTEXT_TARGETS).toHaveLength(10)
    for (const target of FORBIDDEN_PLAINTEXT_TARGETS) {
      const decision = decideWrite({ target, payload: 'plaintext' })
      expect(decision.allowed).toBe(false)
      expect(decision).toEqual({
        allowed: false,
        reason: 'plaintext',
        line: { key: 'vault.never.plaintextWrite' },
      })
    }
  })

  it('allows a ciphertext write to the same targets', () => {
    for (const target of FORBIDDEN_PLAINTEXT_TARGETS) {
      expect(decideWrite({ target, payload: 'ciphertext' })).toEqual({
        allowed: true,
        reason: 'ciphertext',
      })
    }
  })

  it('allows exactly one plaintext write: the explicit per-item save to a file', () => {
    expect(decideWrite({ target: 'file', payload: 'plaintext', explicitSave: true })).toEqual({
      allowed: true,
      reason: 'explicitSave',
    })
    expect(
      decideWrite({ target: 'clipboard', payload: 'plaintext', explicitSave: true }).allowed,
    ).toBe(false)
    expect(saveActionIsExplicit()).toBe(true)
  })

  it('drops the decrypted cache on lock', () => {
    expect(cacheAfterLock()).toEqual({ entries: 0, where: 'memory' })
  })
})

describe('no plaintext derived data', () => {
  it('lists six derived kinds as plaintext and refuses every placement', () => {
    expect(PLAINTEXT_DERIVED).toHaveLength(6)
    for (const kind of PLAINTEXT_DERIVED) {
      expect(derivedAllowed(kind, 'storedColumn').allowed).toBe(false)
      expect(derivedAllowed(kind, 'insidePayload').allowed).toBe(false)
      expect(derivedAllowed(kind, 'memory').allowed).toBe(false)
    }
  })

  it('allows a public key fingerprint and a search token only inside the payload or memory', () => {
    expect(derivedAllowed('publicKeyFingerprint', 'storedColumn')).toEqual({
      allowed: true,
      reason: 'publicKey',
    })
    expect(derivedAllowed('searchToken', 'insidePayload').allowed).toBe(true)
    expect(derivedAllowed('searchToken', 'memory').allowed).toBe(true)
    expect(derivedAllowed('searchToken', 'storedColumn')).toEqual({
      allowed: false,
      reason: 'storedColumn',
    })
  })

  it('keeps the clipboard hash in memory', () => {
    expect(clipboardHashPlacement()).toBe('memory')
  })

  it('catches a plaintext column name before a migration lands', () => {
    expect(
      findPlaintextColumns([
        'id',
        'vault_id',
        'payload_hash',
        'title',
        'kind',
        'value',
        'note_hash',
      ]),
    ).toEqual(['title', 'kind', 'value', 'note_hash'])
  })
})

describe('no unencrypted export', () => {
  it('offers one content type and no plain format', () => {
    expect(exportFormats()).toEqual({
      contentTypes: [VAULT_EXPORT_CONTENT_TYPE],
      offersPlain: false,
    })
    expect(VAULT_EXPORT_CONTENT_TYPE).toContain('vault')
  })

  it('names one exception, the per-item save that warns once', () => {
    expect(exportException()).toEqual({ kind: 'perItemSave', warnsOnce: true })
  })

  it('keeps CSV unreachable from the vault and never writes a decrypted temp file', () => {
    expect(csvReachableFromVault()).toBe(false)
    expect(exportWritesTempFile()).toBe(false)
  })

  it('states the passphrase requirement and the archive version', () => {
    const dialog = exportDialog(3)
    expect(dialog.statesPassphrase).toBe(true)
    expect(dialog.version).toBe(3)
    expect(dialog.line.params).toEqual({ version: 3 })
  })
})

describe('no security answers in the vault', () => {
  it('has no security question kind', () => {
    expect(ITEM_KINDS).not.toContain('securityQuestion')
    expect(securityQuestionKind()).toEqual({ exists: false, mapsTo: 'note' })
  })

  it('stores the recovery answer as a salted derivation in the unlock record', () => {
    expect(recoveryAnswerStorage()).toEqual({
      where: 'unlockRecord',
      form: 'saltedDerivation',
    })
  })

  it('maps an imported security question column to a note', () => {
    expect(importSecurityQuestionColumns()).toEqual({ createsKind: false, mapsTo: 'note' })
  })
})

describe('no password reuse checking against a server', () => {
  it('compares values locally while unlocked and counts duplicates', () => {
    expect(reuseCheck({ unlocked: true, values: ['a', 'b', 'a', 'a'] })).toEqual({
      duplicates: 2,
      performed: true,
    })
    expect(reuseCheck({ unlocked: false, values: ['a', 'a'] })).toEqual({
      duplicates: 0,
      performed: false,
    })
  })

  it('performs no network request and stores nothing', () => {
    expect(reuseCheckNetwork()).toEqual({
      requests: 0,
      stored: false,
      line: { key: 'vault.never.reuseLocal' },
    })
  })

  it('would need an entry, a non-revealing design and an opt-in before a breach check', () => {
    expect(breachCheckAllowed()).toEqual({
      allowed: false,
      needs: ['entry', 'nonRevealingDesign', 'optIn'],
    })
  })
})

describe('no secret in a notification', () => {
  it('carries the event and the count and nothing from the item', () => {
    const payload = notificationPayload({
      event: 'itemAdded',
      previewsEnabled: true,
      itemCount: 4,
    })
    expect(payload).toEqual({
      event: 'itemAdded',
      itemCount: 4,
      carriesTitle: false,
      carriesValue: false,
      carriesCode: false,
      carriesFileName: false,
    })
  })

  it('omits the count when previews are off', () => {
    expect(
      notificationPayload({ event: 'itemDeleted', previewsEnabled: false, itemCount: 9 }).itemCount,
    ).toBeNull()
  })

  it('never sends a one-time code', () => {
    expect(codeInNotification()).toBe(false)
  })
})

describe('no secret in a share or an invite', () => {
  it('refuses a vault item id and records the denied attempt', () => {
    expect(shareRequest({ vaultItemId: 'item-1' })).toEqual({
      refused: true,
      audit: { key: 'vault.never.shareRefused' },
    })
    expect(shareRequest({ vaultItemId: null })).toEqual({ refused: false, audit: null })
  })

  it('warns once when a paste comes from the vault and stays quiet otherwise', () => {
    expect(vaultPasteWarning({ fromVault: true, itemId: 'item-1' }).line?.params).toEqual({
      item: 'item-1',
    })
    expect(vaultPasteWarning({ fromVault: false, itemId: null })).toEqual({
      warn: false,
      line: null,
    })
  })
})

describe('no key material in the bundle or config', () => {
  it('fails on a long high-entropy literal and honours an allowlist', () => {
    expect(BUNDLE_LITERAL_MIN_LENGTH).toBe(32)
    const long = 'a'.repeat(33)
    expect(
      bundleLiteralViolations([
        { file: 'app.js', value: long },
        { file: 'app.js', value: long, allowlisted: true },
        { file: 'app.js', value: 'short' },
      ]),
    ).toEqual([{ file: 'app.js', value: long }])
  })

  it('fails on an allowlist entry whose source is gone', () => {
    expect(
      staleAllowlist(
        [
          { file: 'old.js', reason: 'vendored vector' },
          { file: 'app.js', reason: 'test vector' },
        ],
        ['app.js'],
      ),
    ).toEqual([{ file: 'old.js', reason: 'vendored vector' }])
  })

  it('allows a fixed parameter such as an iteration count', () => {
    expect(fixedParameterAllowed()).toBe(true)
  })
})

describe('no backup of the vault key outside the vault', () => {
  it('keeps the key in memory and in wrapped records only', () => {
    expect(vaultKeyPlaces()).toEqual(['memory', 'wrappedUnlockRecord', 'encryptedBackupWrapped'])
  })

  it('finds the key-shaped columns so only wrapped ones can exist', () => {
    expect(keyShapedColumns(['id', 'wrapped_key', 'salt', 'iv', 'title', 'seed_hex'])).toEqual([
      'wrapped_key',
      'salt',
      'iv',
      'seed_hex',
    ])
  })

  it('states the rule in the security note', () => {
    expect(keyBackupStatement()).toEqual({ key: 'vault.never.keyBackup' })
  })
})

describe('reviewing a new never store rule', () => {
  const proposal = { stores: 'item length', where: 'a column', why: 'sorting', leak: 'length' }

  it('records a refusal with its date and reason', () => {
    const result = reviewProposal(proposal, {
      outcome: 'refused',
      at: '2026-09-01',
      reason: 'length is derived plaintext',
    })
    expect(result.recorded).toEqual({
      at: '2026-09-01',
      reason: 'length is derived plaintext',
      rule: null,
    })
  })

  it('records an allowance with its rule and no refusal reason', () => {
    const result = reviewProposal(proposal, {
      outcome: 'allowedInsidePayload',
      at: '2026-09-01',
      reason: 'irrelevant here',
      rule: 'ENC-211 rule 3',
    })
    expect(result.recorded.reason).toBeNull()
    expect(result.recorded.rule).toBe('ENC-211 rule 3')
  })

  it('requires a date and a reason on every refusal', () => {
    expect(refusalsAreDated([{ stores: 'a', at: '2026-09-01', reason: 'r' }])).toEqual({
      complete: true,
      missing: [],
    })
    expect(refusalsAreDated([{ stores: 'b', at: '2026-09-01' }])).toEqual({
      complete: false,
      missing: ['b'],
    })
  })

  it('is reviewed with the metadata list', () => {
    expect(reviewWithMetadataList()).toBe(true)
  })
})
