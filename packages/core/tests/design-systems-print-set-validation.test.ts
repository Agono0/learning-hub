/**
 * A stored print set is part of the design document, and the validator is where a
 * malformed one is refused (MKT-600 rule 1: the role list is closed).
 *
 * The distinction this file protects: a document with no print set is valid, because
 * the field is optional and a theme written before print sets still loads; a document
 * that carries one must carry exactly the six roles, with no extra key, because a
 * seventh role would be dropped silently at export and a missing one would print as
 * whatever the export fell back to.
 */
import { describe, expect, it } from 'vitest'
import { BUILTIN_DESIGNS, canonicalize, validateDesignSystem } from '../src/design-systems'
import { NEUTRAL_PRINT_SET, PRINT_ROLES, type PrintSet } from '../src/design-tokens/print'

/** A real document, so the cases below differ only in the print set they carry. */
const base = BUILTIN_DESIGNS[0]

function withPrint(print: unknown) {
  return { ...base, print } as unknown as Record<string, unknown>
}

describe('validateDesignSystem and the stored print set', () => {
  it('accepts the six roles and keeps all six through canonicalize', () => {
    const result = validateDesignSystem(withPrint({ ...NEUTRAL_PRINT_SET }))
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value.print).toBeDefined()
    expect(Object.keys(result.value.print!).sort()).toEqual([...PRINT_ROLES].sort())
    expect(canonicalize(result.value).print).toEqual({ ...NEUTRAL_PRINT_SET })
  })

  it('refuses a seventh role and names it', () => {
    const result = validateDesignSystem(
      withPrint({ ...NEUTRAL_PRINT_SET, 'print.border': '#000000' }),
    )
    expect(result.ok).toBe(false)
    if (result.ok) return
    const issue = result.issues.find((i) => i.path === 'print')
    expect(issue).toBeDefined()
    expect(issue!.message).toContain('print.border')
  })

  it('refuses a set missing one role and names the role', () => {
    const partial: Partial<PrintSet> = { ...NEUTRAL_PRINT_SET }
    delete partial['print.code-bg']
    const result = validateDesignSystem(withPrint(partial))
    expect(result.ok).toBe(false)
    if (result.ok) return
    const issue = result.issues.find((i) => i.path === 'print')
    expect(issue).toBeDefined()
    expect(issue!.message).toContain('print.code-bg')
  })

  it('still accepts a document that carries no print set, and omits it on canonicalize', () => {
    const result = validateDesignSystem(base as unknown as Record<string, unknown>)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value.print).toBeUndefined()
    expect('print' in canonicalize(result.value)).toBe(false)
  })
})
