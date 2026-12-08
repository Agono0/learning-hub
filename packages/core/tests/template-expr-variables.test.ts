/**
 * `evaluateExpr` reads a variable only when the environment has it as its own key.
 *
 * The membership check was `x.id in env.variables`, and `in` walks the prototype chain, so
 * `constructor`, `toString`, `valueOf`, `hasOwnProperty` and `__proto__` all passed as variables and
 * the value that came back was a function off `Object.prototype` rather than anything the template
 * supplied. A template that named one of those read a value nobody provided.
 */
import { describe, expect, it } from 'vitest'
import { evaluateExpr, type EvalEnv } from '../src/template-doc/expr'

const env = (variables: Record<string, string | number | boolean>): EvalEnv => ({
  variables,
  source: () => ({ status: 'empty' }),
})

describe('evaluateExpr resolves a variable only when the environment supplies it', () => {
  it('returns the value of a variable the environment supplies', () => {
    const out = evaluateExpr({ op: 'var', id: 'Title' }, env({ Title: 'Notes' }))
    expect(out).toMatchObject({ ok: true, value: 'Notes' })
  })

  it('reports a prototype name as missing instead of reading Object.prototype', () => {
    for (const id of ['constructor', 'toString', 'valueOf', 'hasOwnProperty', '__proto__']) {
      const out = evaluateExpr({ op: 'var', id }, env({}))
      expect(out.ok, `${id} resolved as a template variable`).toBe(false)
      if (!out.ok) expect(out.error).toBe('missing')
    }
  })
})
