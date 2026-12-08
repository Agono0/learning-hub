/**
 * The coercers a block spec uses to read its props, in place of a zod object schema.
 *
 * `specs.ts` used to declare one `propsSchema: z.object({...})` per block type, and `parseProps` in
 * registry.ts walked `propsSchema.shape` calling `safeParse` per field. That made zod part of the
 * eager graph of every route that reaches the blocks barrel - `blocks/specs.ts` was one of the two
 * doors `check-zod-doors` counted on 147 routes (#2089). The table now carries plain functions
 * instead: same accept and reject sets, no schema library.
 *
 * A coercer answers for one value and never throws. `{ ok: true, value }` means the value is the
 * field's value; `{ ok: false }` means it is not, and `parseProps` falls back to the spec's default
 * for that field (or drops the key when there is no default). An absent optional field answers
 * `{ ok: true, value: undefined }`, which lands on the same default, so optionality matters only
 * where a coercer is nested inside another one - `shape` inside a list, where zod would reject a
 * missing required field and accept a missing optional one.
 */
export type Coercion = { ok: true; value: unknown } | { ok: false }
export type Coercer = (value: unknown) => Coercion

const ok = (value: unknown): Coercion => ({ ok: true, value })
const no: Coercion = { ok: false }

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

interface Common {
  /** Absent is allowed. Only a nested coercer can tell the difference. */
  optional?: boolean
  /** `null` is a value, not an absence. */
  nullable?: boolean
}

/** `z.string()`, with the length ceilings and the one refinement the block table needs. */
export function str(
  options: Common & { min?: number; max?: number; refine?: (value: string) => boolean } = {},
): Coercer {
  return (value) => {
    if (value === undefined && options.optional) return ok(undefined)
    if (value === null && options.nullable) return ok(null)
    if (typeof value !== 'string') return no
    if (options.min !== undefined && value.length < options.min) return no
    if (options.max !== undefined && value.length > options.max) return no
    if (options.refine && !options.refine(value)) return no
    return ok(value)
  }
}

/** `z.number()`, with `int`, the bounds and `positive`; non-finite numbers are rejected. */
export function num(
  options: Common & { int?: boolean; min?: number; max?: number; positive?: boolean } = {},
): Coercer {
  return (value) => {
    if (value === undefined && options.optional) return ok(undefined)
    if (value === null && options.nullable) return ok(null)
    if (typeof value !== 'number' || !Number.isFinite(value)) return no
    if (options.int && !Number.isInteger(value)) return no
    if (options.positive && !(value > 0)) return no
    if (options.min !== undefined && value < options.min) return no
    if (options.max !== undefined && value > options.max) return no
    return ok(value)
  }
}

/** `z.boolean()`. */
export function bool(options: Common = {}): Coercer {
  return (value) => {
    if (value === undefined && options.optional) return ok(undefined)
    if (value === null && options.nullable) return ok(null)
    return typeof value === 'boolean' ? ok(value) : no
  }
}

/** `z.enum([...])`: membership, by value. */
export function oneOf<T extends string>(values: readonly T[], options: Common = {}): Coercer {
  const allowed = new Set<string>(values)
  return (value) => {
    if (value === undefined && options.optional) return ok(undefined)
    if (value === null && options.nullable) return ok(null)
    return typeof value === 'string' && allowed.has(value) ? ok(value) : no
  }
}

/** `z.array(inner)` with the length bounds; an element that fails rejects the whole list. */
export function list(
  inner: Coercer,
  options: Common & { min?: number; max?: number } = {},
): Coercer {
  return (value) => {
    if (value === undefined && options.optional) return ok(undefined)
    if (value === null && options.nullable) return ok(null)
    if (!Array.isArray(value)) return no
    if (options.min !== undefined && value.length < options.min) return no
    if (options.max !== undefined && value.length > options.max) return no
    const out: unknown[] = []
    for (const entry of value) {
      const parsed = inner(entry)
      if (!parsed.ok) return no
      out.push(parsed.value)
    }
    return ok(out)
  }
}

/**
 * `z.object({...})`: known fields coerced, unknown keys dropped, a required field that is missing
 * or invalid rejecting the object. This is what a stored row inside a list goes through.
 */
export function shape(fields: Record<string, Coercer>, options: Common = {}): Coercer {
  return (value) => {
    if (value === undefined && options.optional) return ok(undefined)
    if (value === null && options.nullable) return ok(null)
    if (!isRecord(value)) return no
    const out: Record<string, unknown> = {}
    for (const [key, coerce] of Object.entries(fields)) {
      const parsed = coerce(value[key])
      if (!parsed.ok) return no
      if (parsed.value !== undefined) out[key] = parsed.value
    }
    return ok(out)
  }
}
