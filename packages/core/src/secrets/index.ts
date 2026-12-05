/**
 * Service keys (spec 27.18, ENC-170, ENC-171, ENC-176).
 *
 * The service's own keys are listed with what each one protects, and none of them
 * can decrypt a user vault item. Service keys are read from the deployment secret
 * store at process start and held in memory; user key material lives in product
 * tables. No code path reads both.
 */

export const SERVICE_KEY_KINDS = [
  'tlsCertificate',
  'databaseCredential',
  'objectStoreCredential',
  'sessionSigning',
  'webhookSigning',
  'pushCredential',
] as const

export interface ServiceKeyRow {
  kind: (typeof SERVICE_KEY_KINDS)[number]
  where: string
  /** Roles that may read it, never people. */
  readableBy: readonly string[]
  rotationDays: number
  ifItLeaks: string
  /** A webhook key is per workspace and the workspace rotates its own. */
  hybrid: boolean
}

/** ENC-170: the list a review reads instead of the code. */
export const SERVICE_KEYS: readonly ServiceKeyRow[] = [
  {
    kind: 'tlsCertificate',
    where: 'the deployment secret store',
    readableBy: ['edge'],
    rotationDays: 90,
    ifItLeaks: 'a confirmed incident with notice',
    hybrid: false,
  },
  {
    kind: 'databaseCredential',
    where: 'the deployment secret store',
    readableBy: ['app', 'migrate'],
    rotationDays: 90,
    ifItLeaks: 'a confirmed incident with notice',
    hybrid: false,
  },
  {
    kind: 'objectStoreCredential',
    where: 'the deployment secret store',
    readableBy: ['app'],
    rotationDays: 90,
    ifItLeaks: 'a confirmed incident with notice',
    hybrid: false,
  },
  {
    kind: 'sessionSigning',
    where: 'the deployment secret store',
    readableBy: ['app'],
    rotationDays: 90,
    ifItLeaks: 'a confirmed incident with notice and a session revocation',
    hybrid: false,
  },
  {
    kind: 'webhookSigning',
    where: 'the product database, per workspace',
    readableBy: ['app', 'workspace_owner'],
    rotationDays: 90,
    ifItLeaks: 'a workspace event the workspace rotates itself',
    hybrid: true,
  },
  {
    kind: 'pushCredential',
    where: 'the deployment secret store',
    readableBy: ['push_worker'],
    rotationDays: 90,
    ifItLeaks: 'an incident that can send but cannot read',
    hybrid: false,
  },
]

/** ENC-170 rule 2: the line at the top of the list. */
export function serviceKeySummary(): {
  lineKey: string
  noneCanDecryptAVaultItem: true
  reviewedQuarterly: true
  aNewKeyNeedsARowInTheSamePullRequest: true
} {
  return {
    lineKey: 'secrets.summary.noVaultAccess',
    noneCanDecryptAVaultItem: true,
    reviewedQuarterly: true,
    aNewKeyNeedsARowInTheSamePullRequest: true,
  }
}

/** ENC-170: every kind has a row, and the webhook row says it is a hybrid. */
export function serviceKeyCoverage(rows: readonly ServiceKeyRow[] = SERVICE_KEYS): {
  kindsWithoutARow: string[]
  hybridRows: string[]
  rowsMissingAFact: string[]
} {
  const byKind = new Map(rows.map((r) => [r.kind, r]))
  return {
    kindsWithoutARow: SERVICE_KEY_KINDS.filter((k) => !byKind.has(k)),
    hybridRows: rows.filter((r) => r.hybrid).map((r) => r.kind),
    rowsMissingAFact: rows
      .filter((r) => r.where.length === 0 || r.readableBy.length === 0 || r.rotationDays <= 0)
      .map((r) => r.kind),
  }
}

/** ENC-171: the secret store is read at process start only. */
export function secretStoreRead(input: { atStartup: boolean }): {
  allowed: boolean
  valueHeldInMemoryOnly: true
  writtenToTheDatabase: false
  warnsAfterStartup: boolean
  warningFields: readonly string[]
} {
  return {
    allowed: input.atStartup,
    valueHeldInMemoryOnly: true,
    writtenToTheDatabase: false,
    warnsAfterStartup: !input.atStartup,
    warningFields: ['keyName', 'callerModule'],
  }
}

/** ENC-171 rule 4 and ENC-176 rule 6: which modules may import the secrets module. */
export function mayImportSecrets(modulePath: string): { allowed: boolean; reason: string } {
  const routeHandler = /(^|\/)app\/.*(route|page)\.ts$/.test(modulePath)
  if (routeHandler) return { allowed: false, reason: 'route_handlers_never_read_a_service_key' }
  const vault = /packages\/core\/src\/(vault|private-vault)\//.test(modulePath)
  if (vault) return { allowed: false, reason: 'vault_modules_never_import_secrets' }
  return { allowed: true, reason: 'allowed' }
}

/** ENC-176: a quarterly review of the access lists against actual usage. */
export function accessReview(input: {
  rows: readonly ServiceKeyRow[]
  usedRoles: Readonly<Record<string, readonly string[]>>
}): { removed: { kind: string; role: string }[]; reviewedQuarterly: true } {
  const removed: { kind: string; role: string }[] = []
  for (const row of input.rows) {
    const used = input.usedRoles[row.kind] ?? []
    for (const role of row.readableBy) {
      if (!used.includes(role)) removed.push({ kind: row.kind, role })
    }
  }
  return { removed, reviewedQuarterly: true }
}
