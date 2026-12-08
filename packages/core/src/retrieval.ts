/**
 * Retrieval-coverage ranking — the pure half of the "Read but never tested"
 * panel (the fluency-illusion guard). Rereading feels like knowing (perceptual
 * fluency), but only retrieval changes memory (Roediger & Karpicke 2006,
 * g≈0.61 Adesope 2017 — docs/learning-science.md "Testing effect"). This module
 * takes material rows the database already filtered to "zero linked cards" and
 * ranks them most-recently-opened first: what you touched last is what you are
 * most likely to *think* you know. No DB imports — the server hands rows in,
 * keeping the ranking testable without SQLite.
 */

/** Which content surface a candidate row came from. */
export type UntestedKind = 'source' | 'note'

/**
 * One candidate material the repo already established has content but zero
 * linked cards (`kind: 'source'` → reading sources via `cards.source =
 * 'sq3r:<id>'` / a triaged highlight card; `kind: 'note'` → notes via
 * `cards.note_id` / a minted note bullet). `lastOpenedAt` is ISO-8601 or null
 * when the surface never tracks an open timestamp.
 */
export interface UntestedMaterialRow {
  kind: UntestedKind
  id: number
  title: string
  /** ISO-8601 instant the learner last opened it; null = never tracked (ranks last). */
  lastOpenedAt: string | null
}

/** Parse an ISO timestamp to epoch ms; unparseable/null → null (ranks last). */
function recencyMs(iso: string | null | undefined): number | null {
  if (!iso) return null
  const ms = Date.parse(iso)
  return Number.isNaN(ms) ? null : ms
}

/**
 * Rank untested material most-recently-opened first, capped at `limit`
 * (default 20). Dated rows beat never-tracked ones; ties break deterministically
 * by kind then id so the panel never flickers between renders. Generic over the
 * row type so callers can carry extra columns (excerpt, href) through untouched.
 */
export function rankUntestedMaterial<T extends UntestedMaterialRow>(
  rows: readonly T[],
  limit = 20,
): T[] {
  const capped = Math.max(0, Math.floor(limit))
  return [...rows]
    .sort((a, b) => {
      const ra = recencyMs(a.lastOpenedAt)
      const rb = recencyMs(b.lastOpenedAt)
      if (ra !== rb) return (rb ?? -Infinity) - (ra ?? -Infinity) // nulls last
      if (a.kind !== b.kind) return a.kind < b.kind ? -1 : 1
      return a.id - b.id
    })
    .slice(0, capped)
}

// ─── Wire schemas (the API route validates its response with these) ─────────

/** One validation problem: where it is, and what is wrong. */
export interface RetrievalIssue {
  path: (string | number)[]
  message: string
}

export type RetrievalParse<T> =
  { success: true; data: T } | { success: false; error: { issues: RetrievalIssue[] } }

export interface RetrievalValidator<T> {
  safeParse(raw: unknown): RetrievalParse<T>
  parse(raw: unknown): T
}

type Path = (string | number)[]

type Answer<T> = { ok: true; value: T } | { ok: false; issues: RetrievalIssue[] }

const ok = <T>(value: T): Answer<T> => ({ ok: true, value })
const no = <T>(issues: RetrievalIssue[]): Answer<T> => ({ ok: false, issues })

const at = (path: Path, key: string | number): Path => [...path, key]

function isPlainObject(raw: unknown): raw is Record<string, unknown> {
  return typeof raw === 'object' && raw !== null && !Array.isArray(raw)
}

function received(raw: unknown): string {
  if (raw === null) return 'null'
  if (Array.isArray(raw)) return 'array'
  if (typeof raw === 'number' && Number.isNaN(raw)) return 'NaN'
  return typeof raw
}

const wrongType = (path: Path, expected: string, raw: unknown): RetrievalIssue => ({
  path,
  message: `Invalid input: expected ${expected}, received ${received(raw)}`,
})

const wrongOption = (path: Path, allowed: readonly string[]): RetrievalIssue => ({
  path,
  message: `Invalid option: expected one of ${allowed.map((v) => `"${v}"`).join('|')}`,
})

function validator<T>(parseShape: (raw: unknown, path: Path) => Answer<T>): RetrievalValidator<T> {
  return {
    safeParse(raw: unknown): RetrievalParse<T> {
      const answer = parseShape(raw, [])
      return answer.ok
        ? { success: true, data: answer.value }
        : { success: false, error: { issues: answer.issues } }
    },
    parse(raw: unknown): T {
      const answer = parseShape(raw, [])
      if (answer.ok) return answer.value
      throw Object.assign(
        new Error(`Invalid untested-material payload: ${JSON.stringify(answer.issues)}`),
        { issues: answer.issues },
      )
    },
  }
}

function stringField(raw: unknown, path: Path, opts: { min?: number } = {}): Answer<string> {
  if (typeof raw !== 'string') return no([wrongType(path, 'string', raw)])
  if (opts.min !== undefined && raw.length < opts.min) {
    return no([{ path, message: `Too small: expected string to have >=${opts.min} characters` }])
  }
  return ok(raw)
}

function objectField<T>(
  raw: unknown,
  path: Path,
  shape: (fields: Record<string, unknown>, path: Path) => Answer<T>,
): Answer<T> {
  if (!isPlainObject(raw)) return no([wrongType(path, 'object', raw)])
  return shape(raw, path)
}

export interface UntestedMaterialItem {
  kind: UntestedKind
  id: number
  title: string
  /** ISO-8601 or null - shown as "opened <date>" context, never as a promise. */
  lastOpenedAt: string | null
  /** Truncated content sample the card miner pre-fills from (repo slices it). */
  excerpt: string
  /** Deep link to the surface where the material is opened and mined. */
  href: string
}

const ITEM_KINDS = ['source', 'note'] as const

function parseUntestedItem(raw: unknown, path: Path): Answer<UntestedMaterialItem> {
  return objectField(raw, path, (f, p) => {
    const kind =
      typeof f.kind === 'string' && (ITEM_KINDS as readonly string[]).includes(f.kind)
        ? ok(f.kind as UntestedKind)
        : no<UntestedKind>([wrongOption(at(p, 'kind'), ITEM_KINDS)])
    const id =
      typeof f.id === 'number' && !Number.isNaN(f.id) && Number.isInteger(f.id) && f.id > 0
        ? ok(f.id)
        : typeof f.id !== 'number' || Number.isNaN(f.id)
          ? no<number>([wrongType(at(p, 'id'), 'number', f.id)])
          : !Number.isInteger(f.id)
            ? no<number>([
                { path: at(p, 'id'), message: 'Invalid input: expected int, received number' },
              ])
            : no<number>([{ path: at(p, 'id'), message: 'Too small: expected number to be >0' }])
    const title = stringField(f.title, at(p, 'title'), { min: 1 })
    // `null` is a value here; only an absent key is a type error.
    const lastOpenedAt =
      f.lastOpenedAt === null ? ok(null) : stringField(f.lastOpenedAt, at(p, 'lastOpenedAt'))
    const excerpt = stringField(f.excerpt, at(p, 'excerpt'))
    const href = stringField(f.href, at(p, 'href'), { min: 1 })
    const issues = [
      ...(kind.ok ? [] : kind.issues),
      ...(id.ok ? [] : id.issues),
      ...(title.ok ? [] : title.issues),
      ...(lastOpenedAt.ok ? [] : lastOpenedAt.issues),
      ...(excerpt.ok ? [] : excerpt.issues),
      ...(href.ok ? [] : href.issues),
    ]
    if (issues.length > 0) return no<UntestedMaterialItem>(issues)
    return ok<UntestedMaterialItem>({
      kind: (kind as { value: UntestedKind }).value,
      id: (id as { value: number }).value,
      title: (title as { value: string }).value,
      lastOpenedAt: (lastOpenedAt as { value: string | null }).value,
      excerpt: (excerpt as { value: string }).value,
      href: (href as { value: string }).value,
    })
  })
}

/** One panel row as it travels over the wire. */
export const untestedMaterialItemSchema: RetrievalValidator<UntestedMaterialItem> =
  validator(parseUntestedItem)

export interface UntestedMaterialResponse {
  items: UntestedMaterialItem[]
  /**
   * True when the notes half is not listed for this workspace. Notes carry no workspace of their
   * own, so a workspace view is sources only, and the panel says so instead of reading as "you have
   * no untested notes".
   */
  notesExcluded: boolean
}

/** Full GET /api/insights/untested response, validated at the boundary before returning. */
export const untestedMaterialResponseSchema: RetrievalValidator<UntestedMaterialResponse> =
  validator((raw, path) =>
    objectField(raw, path, (f, p) => {
      const items = Array.isArray(f.items)
        ? (() => {
            const rows: UntestedMaterialItem[] = []
            const issues: RetrievalIssue[] = []
            f.items.forEach((value, index) => {
              const answer = parseUntestedItem(value, at(at(p, 'items'), index))
              if (answer.ok) rows.push(answer.value)
              else issues.push(...answer.issues)
            })
            return issues.length > 0 ? no<UntestedMaterialItem[]>(issues) : ok(rows)
          })()
        : no<UntestedMaterialItem[]>([wrongType(at(p, 'items'), 'array', f.items)])
      const notesExcluded =
        f.notesExcluded === undefined
          ? ok(false)
          : typeof f.notesExcluded === 'boolean'
            ? ok(f.notesExcluded)
            : no<boolean>([wrongType(at(p, 'notesExcluded'), 'boolean', f.notesExcluded)])
      const issues = [
        ...(items.ok ? [] : items.issues),
        ...(notesExcluded.ok ? [] : notesExcluded.issues),
      ]
      if (issues.length > 0) return no<UntestedMaterialResponse>(issues)
      return ok<UntestedMaterialResponse>({
        items: (items as { value: UntestedMaterialItem[] }).value,
        notesExcluded: (notesExcluded as { value: boolean }).value,
      })
    }),
  )
