/**
 * Wire shape of an op (validated at the boundary). Ops are stored and relayed as plain JSON, so
 * every field a peer can set is bounded here before it reaches the log or a `PageDoc`.
 *
 * The validators are hand-written and expose `safeParse` and `parse`, the shapes the call sites
 * use: `readJson` takes anything with `safeParse`, and the core tests call `parse`. They answer
 * what the zod schemas this module used to hold answered - the same bounds, the same refusal of
 * unknown keys (every object here was `.strict()`), the same issue paths and message text.
 * `tests/collab-merge-op-schema-oracle.test.ts` keeps those schemas as the reference.
 */
import { idKey, type ElemId } from './rga'
import type { Op } from './page-doc'

/** One validation problem: where it is, and what is wrong. */
export interface OpIssue {
  path: (string | number)[]
  message: string
}

export type OpParse<T> =
  | { success: true; data: T }
  | { success: false; error: { issues: OpIssue[] } }

export interface OpValidator<T> {
  safeParse(raw: unknown): OpParse<T>
  parse(raw: unknown): T
}

type Path = (string | number)[]

type Answer<T> = { ok: true; value: T } | { ok: false; issues: OpIssue[] }

const ok = <T>(value: T): Answer<T> => ({ ok: true, value })
const no = <T>(issues: OpIssue[]): Answer<T> => ({ ok: false, issues })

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

const wrongType = (path: Path, expected: string, raw: unknown): OpIssue => ({
  path,
  message: `Invalid input: expected ${expected}, received ${received(raw)}`,
})

const wrongLiteral = (path: Path, expected: string): OpIssue => ({
  path,
  message: `Invalid input: expected ${expected}`,
})

/** What a `.strict()` object says about keys it does not declare. */
function unrecognizedKeys(path: Path, extra: string[]): OpIssue[] {
  if (extra.length === 0) return []
  const quoted = extra.map((k) => `"${k}"`).join(', ')
  return [
    {
      path,
      message: extra.length === 1 ? `Unrecognized key: ${quoted}` : `Unrecognized keys: ${quoted}`,
    },
  ]
}

function validator<T>(parseShape: (raw: unknown, path: Path) => Answer<T>): OpValidator<T> {
  return {
    safeParse(raw: unknown): OpParse<T> {
      const answer = parseShape(raw, [])
      return answer.ok
        ? { success: true, data: answer.value }
        : { success: false, error: { issues: answer.issues } }
    },
    parse(raw: unknown): T {
      const answer = parseShape(raw, [])
      if (answer.ok) return answer.value
      throw Object.assign(new Error(`Invalid op document: ${JSON.stringify(answer.issues)}`), {
        issues: answer.issues,
      })
    },
  }
}

function stringField(
  raw: unknown,
  path: Path,
  opts: { min?: number; max?: number } = {},
): Answer<string> {
  if (typeof raw !== 'string') return no([wrongType(path, 'string', raw)])
  if (opts.min !== undefined && raw.length < opts.min) {
    return no([{ path, message: `Too small: expected string to have >=${opts.min} characters` }])
  }
  if (opts.max !== undefined && raw.length > opts.max) {
    return no([{ path, message: `Too big: expected string to have <=${opts.max} characters` }])
  }
  return ok(raw)
}

function numberField(
  raw: unknown,
  path: Path,
  opts: { min?: number; max?: number; int?: boolean } = {},
): Answer<number> {
  if (typeof raw !== 'number' || Number.isNaN(raw)) return no([wrongType(path, 'number', raw)])
  if (opts.int && !Number.isInteger(raw)) {
    return no([{ path, message: 'Invalid input: expected int, received number' }])
  }
  if (opts.min !== undefined && raw < opts.min) {
    return no([{ path, message: `Too small: expected number to be >=${opts.min}` }])
  }
  if (opts.max !== undefined && raw > opts.max) {
    return no([{ path, message: `Too big: expected number to be <=${opts.max}` }])
  }
  return ok(raw)
}

function literalField<T extends string>(raw: unknown, path: Path, expected: T): Answer<T> {
  if (raw === expected) return ok(expected)
  return no([wrongLiteral(path, `"${expected}"`)])
}

/**
 * A `.strict()` object: declared fields first, then the keys the object does not declare.
 * The issues come back in that order because that is the order the schema reported them.
 */
function strictObject<T>(
  raw: unknown,
  path: Path,
  keys: readonly string[],
  shape: (fields: Record<string, unknown>, path: Path) => Answer<T>,
): Answer<T> {
  if (!isPlainObject(raw)) return no([wrongType(path, 'object', raw)])
  const answer = shape(raw, path)
  const extra = Object.keys(raw).filter((key) => !keys.includes(key))
  const extraIssues = unrecognizedKeys(path, extra)
  if (extraIssues.length === 0) return answer
  return answer.ok ? no(extraIssues) : no([...answer.issues, ...extraIssues])
}

const ELEM_ID_KEYS = ['c', 'r'] as const

function parseElemId(raw: unknown, path: Path): Answer<ElemId> {
  return strictObject(raw, path, ELEM_ID_KEYS, (f, p) => {
    const c = numberField(f.c, at(p, 'c'), { int: true, min: 1, max: Number.MAX_SAFE_INTEGER })
    const r = stringField(f.r, at(p, 'r'), { min: 1, max: 128 })
    const issues = [...(c.ok ? [] : c.issues), ...(r.ok ? [] : r.issues)]
    if (issues.length > 0) return no<ElemId>(issues)
    return ok<ElemId>({
      c: (c as { value: number }).value,
      r: (r as { value: string }).value,
    })
  })
}

/** One Unicode code point per text op, so at most two UTF-16 units. */
function oneCharField(raw: unknown, path: Path): Answer<string> {
  const base = stringField(raw, path, { min: 1, max: 2 })
  const issues = base.ok ? [] : [...base.issues]
  if (typeof raw === 'string' && Array.from(raw).length !== 1) {
    issues.push({ path, message: 'one character' })
  }
  if (issues.length > 0) return no(issues)
  return ok((base as { value: string }).value)
}

const OP_KINDS = ['bi', 'bd', 'ti', 'td'] as const

const BI_KEYS = ['k', 'id', 'after', 'block'] as const
const BD_KEYS = ['k', 'id'] as const
const TI_KEYS = ['k', 'block', 'id', 'after', 'ch'] as const
const TD_KEYS = ['k', 'block', 'id'] as const

function parseAfter(raw: unknown, path: Path): Answer<ElemId | null> {
  if (raw === null) return ok(null)
  return parseElemId(raw, path)
}

function parseOp(raw: unknown, path: Path): Answer<Op> {
  if (!isPlainObject(raw)) return no([wrongType(path, 'object', raw)])
  const kind = raw.k
  if (typeof kind !== 'string' || !(OP_KINDS as readonly string[]).includes(kind)) {
    return no([
      {
        path: at(path, 'k'),
        message: `Invalid discriminator value. Expected ${OP_KINDS.map((k) => `'${k}'`).join(' | ')}`,
      },
    ])
  }
  switch (kind as (typeof OP_KINDS)[number]) {
    case 'bi':
      return strictObject(raw, path, BI_KEYS, (f, p) => {
        const k = literalField(f.k, at(p, 'k'), 'bi')
        const id = parseElemId(f.id, at(p, 'id'))
        const after = parseAfter(f.after, at(p, 'after'))
        const block = stringField(f.block, at(p, 'block'), { min: 1, max: 128 })
        const issues = [
          ...(k.ok ? [] : k.issues),
          ...(id.ok ? [] : id.issues),
          ...(after.ok ? [] : after.issues),
          ...(block.ok ? [] : block.issues),
        ]
        if (issues.length > 0) return no<Op>(issues)
        return ok<Op>({
          k: 'bi',
          id: (id as { value: ElemId }).value,
          after: (after as { value: ElemId | null }).value,
          block: (block as { value: string }).value,
        })
      })
    case 'bd':
      return strictObject(raw, path, BD_KEYS, (f, p) => {
        const k = literalField(f.k, at(p, 'k'), 'bd')
        const id = parseElemId(f.id, at(p, 'id'))
        const issues = [...(k.ok ? [] : k.issues), ...(id.ok ? [] : id.issues)]
        if (issues.length > 0) return no<Op>(issues)
        return ok<Op>({ k: 'bd', id: (id as { value: ElemId }).value })
      })
    case 'ti':
      return strictObject(raw, path, TI_KEYS, (f, p) => {
        const k = literalField(f.k, at(p, 'k'), 'ti')
        const block = stringField(f.block, at(p, 'block'), { min: 1, max: 128 })
        const id = parseElemId(f.id, at(p, 'id'))
        const after = parseAfter(f.after, at(p, 'after'))
        const ch = oneCharField(f.ch, at(p, 'ch'))
        const issues = [
          ...(k.ok ? [] : k.issues),
          ...(block.ok ? [] : block.issues),
          ...(id.ok ? [] : id.issues),
          ...(after.ok ? [] : after.issues),
          ...(ch.ok ? [] : ch.issues),
        ]
        if (issues.length > 0) return no<Op>(issues)
        return ok<Op>({
          k: 'ti',
          block: (block as { value: string }).value,
          id: (id as { value: ElemId }).value,
          after: (after as { value: ElemId | null }).value,
          ch: (ch as { value: string }).value,
        })
      })
    case 'td':
      return strictObject(raw, path, TD_KEYS, (f, p) => {
        const k = literalField(f.k, at(p, 'k'), 'td')
        const block = stringField(f.block, at(p, 'block'), { min: 1, max: 128 })
        const id = parseElemId(f.id, at(p, 'id'))
        const issues = [
          ...(k.ok ? [] : k.issues),
          ...(block.ok ? [] : block.issues),
          ...(id.ok ? [] : id.issues),
        ]
        if (issues.length > 0) return no<Op>(issues)
        return ok<Op>({
          k: 'td',
          block: (block as { value: string }).value,
          id: (id as { value: ElemId }).value,
        })
      })
  }
}

export const opSchema: OpValidator<Op> = validator(parseOp)

export const MAX_OPS_PER_REQUEST = 500

export interface OpsBatch {
  pageId: string
  /** The replica the sender writes as. Every op it creates carries this id; deletes name older ids. */
  replica: string
  ops: Op[]
}

const BATCH_KEYS = ['pageId', 'replica', 'ops'] as const

function parseOpsBatch(raw: unknown, path: Path): Answer<OpsBatch> {
  return strictObject(raw, path, BATCH_KEYS, (f, p) => {
    const pageId = stringField(f.pageId, at(p, 'pageId'), { min: 1, max: 128 })
    const replica = stringField(f.replica, at(p, 'replica'), { min: 1, max: 128 })
    const ops = parseOps(f.ops, at(p, 'ops'))
    const issues = [
      ...(pageId.ok ? [] : pageId.issues),
      ...(replica.ok ? [] : replica.issues),
      ...(ops.ok ? [] : ops.issues),
    ]
    if (issues.length > 0) return no<OpsBatch>(issues)
    return ok<OpsBatch>({
      pageId: (pageId as { value: string }).value,
      replica: (replica as { value: string }).value,
      ops: (ops as { value: Op[] }).value,
    })
  })
}

function parseOps(raw: unknown, path: Path): Answer<Op[]> {
  if (!Array.isArray(raw)) return no([wrongType(path, 'array', raw)])
  if (raw.length < 1) {
    return no([{ path, message: 'Too small: expected array to have >=1 items' }])
  }
  if (raw.length > MAX_OPS_PER_REQUEST) {
    return no([
      { path, message: `Too big: expected array to have <=${MAX_OPS_PER_REQUEST} items` },
    ])
  }
  const ops: Op[] = []
  const issues: OpIssue[] = []
  raw.forEach((value, index) => {
    const answer = parseOp(value, at(path, index))
    if (answer.ok) ops.push(answer.value)
    else issues.push(...answer.issues)
  })
  return issues.length > 0 ? no(issues) : ok(ops)
}

export const opsBatchSchema: OpValidator<OpsBatch> = validator(parseOpsBatch)

/** Stable key of an op, the same one `PageDoc` uses to drop duplicates. */
export function opStorageKey(op: Op): string {
  return op.k === 'bi' || op.k === 'ti' ? `i:${idKey(op.id)}` : `d:${op.k}:${idKey(op.id)}`
}

/** True when the op was created by `replica`: inserts must carry the sender's own replica id. */
export function opCreatedBy(op: Op, replica: string): boolean {
  if (op.k === 'bi' || op.k === 'ti') return (op.id as ElemId).r === replica
  return true
}
