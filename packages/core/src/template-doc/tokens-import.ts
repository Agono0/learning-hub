/**
 * Token import (VTB-120 rule 9). Accepts the W3C Design Tokens Community Group interchange
 * format and turns the types we can render into document tokens. Anything else is listed and
 * skipped, never guessed. Aliases resolve to another token in the same file, and a cycle or a
 * dangling alias is skipped with a reason.
 */
export interface TokenImportSkip {
  path: string
  type: string
  reason: 'unsupported-type' | 'bad-value' | 'alias-cycle' | 'alias-missing'
}

export interface TokenImportResult {
  /** Token name (dot path) to the CSS text the printer emits. */
  tokens: Record<string, string>
  skipped: TokenImportSkip[]
}

const SUPPORTED = new Set([
  'color',
  'dimension',
  'fontFamily',
  'fontWeight',
  'number',
  'duration',
  'cubicBezier',
])

interface RawToken {
  path: string
  type: string
  value: unknown
}

function collect(node: unknown, path: string[], inherited: string | undefined, out: RawToken[]) {
  if (!node || typeof node !== 'object' || Array.isArray(node)) return
  const record = node as Record<string, unknown>
  const type = typeof record.$type === 'string' ? record.$type : inherited
  if ('$value' in record) {
    out.push({ path: path.join('.'), type: type ?? 'unknown', value: record.$value })
    return
  }
  for (const [key, child] of Object.entries(record)) {
    if (key.startsWith('$')) continue
    collect(child, [...path, key], type, out)
  }
}

function toCss(type: string, value: unknown): string | null {
  switch (type) {
    case 'color':
      if (typeof value === 'string') return value
      if (value && typeof value === 'object') {
        const v = value as { colorSpace?: string; components?: unknown[]; hex?: string }
        if (typeof v.hex === 'string') return v.hex
        const parts = Array.isArray(v.components) ? v.components : null
        if (parts && parts.length === 3 && parts.every((x) => typeof x === 'number'))
          return `rgb(${parts.map((x) => Math.round((x as number) * 255)).join(' ')})`
      }
      return null
    case 'dimension':
      if (typeof value === 'string') return value
      if (value && typeof value === 'object') {
        const v = value as { value?: unknown; unit?: unknown }
        if (typeof v.value === 'number' && typeof v.unit === 'string') return `${v.value}${v.unit}`
      }
      return null
    case 'fontFamily':
      if (typeof value === 'string') return value
      if (Array.isArray(value) && value.every((x) => typeof x === 'string'))
        return (value as string[]).map((f) => (f.includes(' ') ? `"${f}"` : f)).join(', ')
      return null
    case 'fontWeight':
    case 'number':
      return typeof value === 'number' ? String(value) : typeof value === 'string' ? value : null
    case 'duration':
      if (typeof value === 'string') return value
      if (value && typeof value === 'object') {
        const v = value as { value?: unknown; unit?: unknown }
        if (typeof v.value === 'number' && (v.unit === 'ms' || v.unit === 's'))
          return `${v.value}${v.unit}`
      }
      return null
    case 'cubicBezier':
      if (Array.isArray(value) && value.length === 4 && value.every((x) => typeof x === 'number'))
        return `cubic-bezier(${(value as number[]).join(', ')})`
      return null
    default:
      return null
  }
}

const aliasOf = (value: unknown): string | null => {
  if (!value || typeof value !== 'object') return null
  const v = value as { $ref?: unknown }
  return typeof v.$ref === 'string' ? v.$ref : null
}

/** Import a design tokens file. Never throws: bad shapes come back as skips. */
export function importDesignTokens(input: unknown): TokenImportResult {
  const raw: RawToken[] = []
  collect(input, [], undefined, raw)
  const byName = new Map(raw.map((t) => [t.path, t]))
  const tokens: Record<string, string> = {}
  const skipped: TokenImportSkip[] = []
  const resolving = new Set<string>()
  const resolve = (token: RawToken, chain: string[]): string | null => {
    if (!SUPPORTED.has(token.type)) return null
    const alias = aliasOf(token.value)
    if (alias) {
      const target = byName.get(alias)
      if (!target) {
        skipped.push({ path: token.path, type: token.type, reason: 'alias-missing' })
        return null
      }
      if (resolving.has(alias) || chain.includes(alias)) {
        skipped.push({ path: token.path, type: token.type, reason: 'alias-cycle' })
        return null
      }
      resolving.add(token.path)
      const value = resolve(target, [...chain, token.path])
      resolving.delete(token.path)
      return value
    }
    return toCss(token.type, token.value)
  }
  for (const token of raw) {
    if (!SUPPORTED.has(token.type)) {
      skipped.push({ path: token.path, type: token.type, reason: 'unsupported-type' })
      continue
    }
    const css = resolve(token, [])
    if (css === null) {
      // resolve() already recorded a reason for alias problems.
      if (!skipped.some((s) => s.path === token.path))
        skipped.push({ path: token.path, type: token.type, reason: 'bad-value' })
      continue
    }
    tokens[token.path] = css
  }
  return { tokens, skipped }
}
