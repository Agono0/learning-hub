/**
 * `pageScope(req, need)` takes the capability the route's ACTION needs, and the argument has no
 * default. It used to default to `content.read`, so a route that forgot it asked for the weakest seat:
 * a viewer could approve access requests and invite guests. The type now refuses a bare call; this
 * test refuses one too, so the rule holds where the typecheck does not run (it needs more memory than
 * a small runner has), and it refuses a need that is not a real capability id.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { CAPABILITIES } from '@learning-hub/core/workspace/capabilities'

const ROOTS = [join(__dirname, '../src'), join(__dirname, '../../../packages')]
const IDS = new Set<string>(CAPABILITIES.map((c) => c.id))

function sources(dir: string): string[] {
  const out: string[] = []
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === 'dist' || name === '.next') continue
    const full = join(dir, name)
    const st = statSync(full)
    if (st.isDirectory()) out.push(...sources(full))
    else if (/\.(ts|tsx)$/.test(name)) out.push(full)
  }
  return out
}

/** The argument text of every `pageScope(...)` call in `src`, split at top-level commas. */
function calls(src: string): string[][] {
  const found: string[][] = []
  const re = /(?<![\w.])pageScope\(/g
  for (const m of src.matchAll(re)) {
    // Skip the definition `function pageScope(` and imports.
    if (/function\s+$/.test(src.slice(Math.max(0, m.index! - 12), m.index!))) continue
    let depth = 1
    let i = m.index! + m[0].length
    const args: string[] = []
    let cur = ''
    for (; i < src.length && depth > 0; i++) {
      const ch = src[i]!
      if (ch === '(' || ch === '[' || ch === '{') depth++
      else if (ch === ')' || ch === ']' || ch === '}') depth--
      if (depth === 0) break
      if (ch === ',' && depth === 1) {
        args.push(cur.trim())
        cur = ''
      } else cur += ch
    }
    if (cur.trim()) args.push(cur.trim())
    found.push(args)
  }
  return found
}

describe('pageScope always names a capability', () => {
  const files = ROOTS.flatMap(sources).filter((f) => !f.includes('/tests/'))

  it('has no call without a need', () => {
    const bare: string[] = []
    for (const f of files) {
      for (const args of calls(readFileSync(f, 'utf8'))) {
        if (args.length < 2)
          bare.push(`${f.replace(/.*learning-hub\//, '')}: pageScope(${args.join(', ')})`)
      }
    }
    expect(bare).toEqual([])
  })

  it('uses a literal that is a real capability id, or a variable the caller computed', () => {
    const wrong: string[] = []
    for (const f of files) {
      for (const args of calls(readFileSync(f, 'utf8'))) {
        const need = args[1]
        const lit = /^'([^']+)'$/.exec(need ?? '')
        if (lit && !IDS.has(lit[1]!)) wrong.push(`${f}: ${need}`)
      }
    }
    expect(wrong).toEqual([])
  })
})
