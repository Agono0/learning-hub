/**
 * A template that no longer matches its destination schema (spec 17.04, TPL-007).
 *
 * A schema change marks the affected templates within a second. A broken template names the missing
 * property and offers a one-click fix that removes the reference, applying it is blocked rather than
 * partially done, the previous version is kept for 30 days, and a renamed option is remapped instead
 * of counted as missing.
 */

export const SCHEMA_MARK_WITHIN_MS = 1000
export const PREVIOUS_VERSION_DAYS = 30

export interface SchemaShape {
  properties: string[]
  /** Old name to current name, for properties and options that were renamed. */
  renames: Record<string, string>
}

/** Which properties a template references that the schema no longer has, after remapping renames. */
export function schemaBreakage(
  referenced: string[],
  schema: SchemaShape,
): { missing: string[]; remapped: { from: string; to: string }[] } {
  const missing: string[] = []
  const remapped: { from: string; to: string }[] = []
  for (const name of referenced) {
    if (schema.properties.includes(name)) continue
    const renamed = schema.renames[name]
    if (renamed !== undefined && schema.properties.includes(renamed)) {
      remapped.push({ from: name, to: renamed })
      continue
    }
    missing.push(name)
  }
  return { missing, remapped }
}

/** A broken template is blocked with the reason, never applied partially (rule 3). */
export function applyBlocked(breakage: { missing: string[] }): {
  blocked: boolean
  missing: string[]
  template: string | null
} {
  if (breakage.missing.length === 0) return { blocked: false, missing: [], template: null }
  return { blocked: true, missing: breakage.missing, template: 'capture.template.schemaBroken' }
}

/** The one-click fix removes the reference to the missing property (rule 2). */
export function oneClickFix(body: string, property: string): { body: string; keptPrevious: true } {
  const cleaned = body
    .split('\n')
    .filter((line) => !line.includes(`{{${property}}}`) && !line.includes(`{{${property}:`))
    .join('\n')
  return { body: cleaned, keptPrevious: true }
}

/** The previous version is kept for thirty days so the fix can be undone (rule 4). */
export function keepPreviousVersion(
  changedAt: number,
  now: number,
): { kept: boolean; expiresAt: number } {
  const expiresAt = changedAt + PREVIOUS_VERSION_DAYS * 24 * 60 * 60 * 1000
  return { kept: now <= expiresAt, expiresAt }
}

/** Marking happens within a second of the schema change (rule 1). */
export function markedWithin(elapsedMs: number): boolean {
  return elapsedMs >= 0 && elapsedMs <= SCHEMA_MARK_WITHIN_MS
}
