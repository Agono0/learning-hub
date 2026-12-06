import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * Issue 2253: the phone rule `.btn, .btn-ghost, .btn-secondary { white-space: nowrap }` sat
 * outside `@layer components`, so it beat every utility and a long label could not wrap.
 */
const css = readFileSync(join(__dirname, '..', 'app', 'globals.css'), 'utf8')

/** Text of every top-level block (depth 0 up to its closing brace), keyed by its prelude. */
function topLevelBlocks(src: string): Array<{ prelude: string; body: string }> {
  const out: Array<{ prelude: string; body: string }> = []
  let depth = 0
  let start = 0
  let prelude = ''
  const clean = src.replace(/\/\*[\s\S]*?\*\//g, '')
  for (let i = 0; i < clean.length; i++) {
    const c = clean[i]
    if (c === '{') {
      if (depth === 0) {
        prelude = clean.slice(start, i).trim()
        start = i + 1
      }
      depth++
    } else if (c === '}') {
      depth--
      if (depth === 0) {
        out.push({ prelude, body: clean.slice(start, i) })
        start = i + 1
      }
    }
  }
  return out
}

describe('button label wrapping', () => {
  const blocks = topLevelBlocks(css)

  it('no unlayered rule sets nowrap on the button family', () => {
    for (const b of blocks) {
      if (b.prelude.startsWith('@layer')) continue
      const unlayered = b.prelude.startsWith('@media') ? stripLayers(b.body) : b.body
      const hit = /\.btn(?:-ghost|-secondary)?\b[^{}]*\{[^}]*white-space:\s*nowrap/.exec(
        b.prelude.startsWith('@media') ? unlayered : `${b.prelude}{${unlayered}}`,
      )
      expect(hit, `unlayered nowrap on a button class in "${b.prelude}"`).toBeNull()
    }
  })

  it('the phone media block lets the button family wrap, inside the components layer', () => {
    const phone = blocks.find((b) => /^@media\s*\(max-width:\s*767px\)/.test(b.prelude))
    expect(phone).toBeDefined()
    const layered = /@layer components\s*\{([\s\S]*?\.btn-secondary\s*\{[^}]*\})/.exec(phone!.body)
    expect(layered).not.toBeNull()
    expect(layered![1]).toMatch(/white-space:\s*normal/)
    expect(layered![1]).toMatch(/overflow-wrap:\s*break-word/)
  })
})

/** Drop `@layer name { ... }` groups (balanced) from a block body. */
function stripLayers(body: string): string {
  let out = ''
  let i = 0
  while (i < body.length) {
    const at = body.indexOf('@layer', i)
    if (at < 0) {
      out += body.slice(i)
      break
    }
    out += body.slice(i, at)
    const open = body.indexOf('{', at)
    let depth = 0
    let j = open
    for (; j < body.length; j++) {
      if (body[j] === '{') depth++
      else if (body[j] === '}' && --depth === 0) break
    }
    i = j + 1
  }
  return out
}
