import { describe, expect, it } from 'vitest'
import {
  SERVICE_KEYS,
  SERVICE_KEY_KINDS,
  accessReview,
  mayImportSecrets,
  secretStoreRead,
  serviceKeyCoverage,
  serviceKeySummary,
} from '../src/secrets'

describe('service keys', () => {
  it('lists every kind with a row that carries the four facts', () => {
    const coverage = serviceKeyCoverage()
    expect(coverage.kindsWithoutARow).toEqual([])
    expect(coverage.rowsMissingAFact).toEqual([])
    expect(SERVICE_KEYS.length).toBe(SERVICE_KEY_KINDS.length)
  })

  it('marks the webhook key as the hybrid row', () => {
    expect(serviceKeyCoverage().hybridRows).toEqual(['webhookSigning'])
  })

  it('says no service key can decrypt a vault item', () => {
    const summary = serviceKeySummary()
    expect(summary.noneCanDecryptAVaultItem).toBe(true)
    expect(summary.reviewedQuarterly).toBe(true)
    expect(summary.aNewKeyNeedsARowInTheSamePullRequest).toBe(true)
  })

  it('reports a kind with no row', () => {
    const partial = SERVICE_KEYS.filter((r) => r.kind !== 'pushCredential')
    expect(serviceKeyCoverage(partial).kindsWithoutARow).toEqual(['pushCredential'])
  })
})

describe('secret store reads', () => {
  it('allows a read at startup and warns after it', () => {
    const startup = secretStoreRead({ atStartup: true })
    expect(startup.allowed).toBe(true)
    expect(startup.warnsAfterStartup).toBe(false)
    expect(startup.valueHeldInMemoryOnly).toBe(true)
    expect(startup.writtenToTheDatabase).toBe(false)
    const late = secretStoreRead({ atStartup: false })
    expect(late.allowed).toBe(false)
    expect(late.warnsAfterStartup).toBe(true)
    expect(late.warningFields).toEqual(['keyName', 'callerModule'])
  })
})

describe('who may import the secrets module', () => {
  it('refuses a vault module and a route handler', () => {
    expect(mayImportSecrets('packages/core/src/vault/files.ts').allowed).toBe(false)
    expect(mayImportSecrets('packages/core/src/private-vault/relock.ts').reason).toBe(
      'vault_modules_never_import_secrets',
    )
    expect(mayImportSecrets('apps/web/src/app/api/vault/route.ts').allowed).toBe(false)
    expect(mayImportSecrets('apps/web/src/app/api/vault/route.ts').reason).toBe(
      'route_handlers_never_read_a_service_key',
    )
  })

  it('allows a worker module', () => {
    expect(mayImportSecrets('apps/web/src/server/workers/push.ts').allowed).toBe(true)
  })
})

describe('access review', () => {
  it('removes a role that no longer reads the key', () => {
    const review = accessReview({
      rows: SERVICE_KEYS,
      usedRoles: { tlsCertificate: ['edge'], databaseCredential: ['app'] },
    })
    expect(review.reviewedQuarterly).toBe(true)
    expect(review.removed).toContainEqual({ kind: 'databaseCredential', role: 'migrate' })
    expect(review.removed).not.toContainEqual({ kind: 'tlsCertificate', role: 'edge' })
  })
})
