/**
 * Document version migration chain (spec MKT-001.4).
 *
 * A design system can outlive the app that wrote it: an exported file is opened
 * a year later, or a marketplace entry was published by an older client. Every
 * version bump adds one step here and nothing else changes. Each step is pure
 * and total: it either returns a document of the next version or throws, so a
 * half-migrated document is never stored.
 *
 * v1 is the first version, so the chain is empty today. The machinery exists
 * now because adding it later means adding it under pressure, with files in the
 * wild.
 */
import { DESIGN_DOC_VERSION } from './schema'

/** One upgrade step: takes the previous version, returns the next one. */
export interface DesignMigration {
  from: number
  to: number
  /** Why the step exists, shown in the import dialog when it runs. */
  note: string
  apply(doc: Record<string, unknown>): Record<string, unknown>
}

/** Ordered steps. Append only; never edit or renumber a shipped step. */
export const DESIGN_MIGRATIONS: readonly DesignMigration[] = []

export type MigrationResult =
  | { ok: true; doc: Record<string, unknown>; applied: DesignMigration[] }
  | { ok: false; message: string }

/**
 * Bring a parsed document up to `DESIGN_DOC_VERSION`. A document from a *newer*
 * version is refused with a clear message: silently dropping fields a newer
 * client wrote would lose the author's work.
 */
export function migrateDesignDocument(input: unknown): MigrationResult {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) {
    return { ok: false, message: 'document must be a JSON object' }
  }
  let doc = input as Record<string, unknown>
  const rawVersion = doc['v']
  if (typeof rawVersion !== 'number' || !Number.isInteger(rawVersion) || rawVersion < 1) {
    return { ok: false, message: 'document has no valid version field' }
  }
  if (rawVersion > DESIGN_DOC_VERSION) {
    return {
      ok: false,
      message: `document version ${rawVersion} is newer than this app supports (${DESIGN_DOC_VERSION})`,
    }
  }
  const applied: DesignMigration[] = []
  let version = rawVersion
  while (version < DESIGN_DOC_VERSION) {
    const step = DESIGN_MIGRATIONS.find((migration) => migration.from === version)
    if (!step) {
      return { ok: false, message: `no migration from version ${version}` }
    }
    try {
      doc = step.apply(doc)
    } catch (error) {
      return {
        ok: false,
        message: `migration ${step.from}->${step.to} failed: ${(error as Error).message}`,
      }
    }
    doc['v'] = step.to
    applied.push(step)
    version = step.to
  }
  return { ok: true, doc, applied }
}
