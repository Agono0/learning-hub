/**
 * @file index.ts
 * @description Per-field prompt bounds (spec 25, PLAT-1034).
 *
 * Contract only. No app file reads this: it is a contract for a platform that does
 * not exist yet, and its only reader is `packages/core/tests/`.
 *
 * Pure, no I/O. Every field copied into a paid model prompt is bounded on its own, because the
 * body cap stops floods but not one expensive single (rule 1). The bound is per field and per
 * array item, so an oversize title or turn fails validation naming that field rather than the
 * request (rule 2). In-bound values pass, whatever happens later when no provider is configured
 * (rule 3). The table mirrors the zod schemas the routes ship, and the test reads those schemas.
 */

export type PromptSurface = 'ideas/brainwrite' | 'curriculum' | 'tutor/voice-session'

export interface PromptFieldCap {
  /** The route the field belongs to. */
  surface: PromptSurface
  /** Dotted path; `*` matches one array index. */
  path: string
  /** Characters for a text field, entries for a list. */
  max: number
  kind: 'text' | 'count'
}

/** The shipped caps, one row per field that reaches a prompt. */
export const PROMPT_FIELD_CAPS: readonly PromptFieldCap[] = [
  { surface: 'ideas/brainwrite', path: 'topic', max: 500, kind: 'text' },
  { surface: 'ideas/brainwrite', path: 'userIdeas', max: 50, kind: 'count' },
  { surface: 'ideas/brainwrite', path: 'userIdeas.*', max: 1000, kind: 'text' },
  { surface: 'curriculum', path: 'topic', max: 500, kind: 'text' },
  { surface: 'curriculum', path: 'depth', max: 100, kind: 'text' },
  { surface: 'tutor/voice-session', path: 'history.*.text', max: 4000, kind: 'text' },
]

function sizeAt(value: unknown, kind: PromptFieldCap['kind']): number | null {
  if (kind === 'count') return Array.isArray(value) ? value.length : null
  return typeof value === 'string' ? value.length : null
}

function findOversize(
  node: unknown,
  segments: string[],
  path: string,
  cap: PromptFieldCap,
): string | null {
  const head = segments[0]
  if (head === undefined) return null
  const rest = segments.slice(1)
  if (head === '*') {
    if (!Array.isArray(node)) return null
    for (let i = 0; i < node.length; i += 1) {
      const childPath = `${path}.${i}`
      if (rest.length === 0) {
        const size = sizeAt(node[i], cap.kind)
        if (size !== null && size > cap.max) return childPath
        continue
      }
      const found = findOversize(node[i], rest, childPath, cap)
      if (found) return found
    }
    return null
  }
  if (node === null || typeof node !== 'object') return null
  const value = (node as Record<string, unknown>)[head]
  const nextPath = path ? `${path}.${head}` : head
  if (rest.length === 0) {
    const size = sizeAt(value, cap.kind)
    return size !== null && size > cap.max ? nextPath : null
  }
  return findOversize(value, rest, nextPath, cap)
}

/** The first field that exceeds its bound on this surface, as a path, or null when all fit. */
export function firstOversizeField(
  surface: PromptSurface,
  body: Record<string, unknown>,
): string | null {
  for (const cap of PROMPT_FIELD_CAPS) {
    if (cap.surface !== surface) continue
    const found = findOversize(body, cap.path.split('.'), '', cap)
    if (found) return found
  }
  return null
}

/** True when no prompt field relies on the body cap alone (rule 3, acceptance 3). */
export function everyPromptFieldHasACap(
  surface: PromptSurface,
  fields: readonly string[],
): boolean {
  const capped = PROMPT_FIELD_CAPS.filter((c) => c.surface === surface).map((c) => c.path)
  return fields.every((f) => capped.some((c) => c === f || c.startsWith(`${f}.`)))
}
