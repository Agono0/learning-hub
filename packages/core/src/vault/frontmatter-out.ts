/**
 * Writing YAML frontmatter for exported pages.
 *
 * The reader (`import/frontmatter.ts`) uses the `yaml` package. The writer here is
 * hand-rolled on purpose: the set of values is small (strings, numbers, booleans,
 * lists of strings), and writing them ourselves gives stable key order and a stable
 * quoting rule, so an export is byte-for-byte reproducible and reads cleanly in
 * Obsidian's Properties panel.
 */

export type FrontmatterValue = string | number | boolean | null | readonly string[]

/** Plain YAML scalars that are safe without quotes. Everything else is double quoted. */
const PLAIN = /^[A-Za-z0-9_][A-Za-z0-9 _./()-]*$/
/** Words YAML would read as another type, so they must stay quoted to stay strings. */
const RESERVED = /^(true|false|yes|no|on|off|null|~|y|n)$/i
const NUMBERISH = /^[-+]?(\d[\d_]*)(\.\d+)?([eE][-+]?\d+)?$|^0x[0-9a-f]+$|^\d{4}-\d{2}-\d{2}/i

/** Quote a string for YAML when it needs it. Always valid YAML, always a string on read. */
export function yamlString(value: string): string {
  const trimmed = value.trim()
  if (
    value === trimmed &&
    value !== '' &&
    PLAIN.test(value) &&
    !RESERVED.test(value) &&
    !NUMBERISH.test(value) &&
    !value.endsWith(':')
  )
    return value
  // JSON string syntax is a subset of YAML double quoted scalars.
  return JSON.stringify(value)
}

function yamlValue(value: FrontmatterValue): string {
  if (value === null) return 'null'
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : 'null'
  if (typeof value === 'boolean') return value ? 'true' : 'false'
  if (typeof value === 'string') return yamlString(value)
  return `[${value.map(yamlString).join(', ')}]`
}

/** Valid YAML keys only: others are rewritten to a safe form so the block always parses. */
export function yamlKey(key: string): string {
  return /^[A-Za-z_][A-Za-z0-9_-]*$/.test(key) ? key : JSON.stringify(key)
}

/**
 * Build the `---` block, or an empty string when there is nothing to write.
 * Empty arrays and undefined entries are skipped. Entry order is the caller's order.
 */
export function buildFrontmatter(
  entries: readonly (readonly [string, FrontmatterValue | undefined])[],
): string {
  const lines: string[] = []
  for (const [key, value] of entries) {
    if (value === undefined) continue
    if (Array.isArray(value) && value.length === 0) continue
    lines.push(`${yamlKey(key)}: ${yamlValue(value)}`)
  }
  return lines.length === 0 ? '' : `---\n${lines.join('\n')}\n---\n`
}

/** Convert free-form page properties into frontmatter-safe values; structured values are dropped and reported. */
export function propertiesToFrontmatter(
  properties: Record<string, unknown>,
  reserved: ReadonlySet<string>,
): { entries: [string, FrontmatterValue][]; dropped: string[] } {
  const entries: [string, FrontmatterValue][] = []
  const dropped: string[] = []
  for (const key of Object.keys(properties).sort()) {
    if (reserved.has(key.toLowerCase())) continue
    const v = properties[key]
    if (v === null || typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean')
      entries.push([key, v])
    else if (Array.isArray(v) && v.every((x) => typeof x === 'string'))
      entries.push([key, v as string[]])
    else dropped.push(key)
  }
  return { entries, dropped }
}
