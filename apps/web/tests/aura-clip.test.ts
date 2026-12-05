import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const css = readFileSync(join(process.cwd(), 'app', 'globals.css'), 'utf8')

describe('the bento corner aura', () => {
  it('is clipped on the inline axis by the tile that owns it', () => {
    const rule = /\.bento-tile:has\(> \.card-aura\) \{[^}]*\}/.exec(css)?.[0] ?? ''
    expect(rule).toContain('overflow-x: clip')
  })

  it('still hangs outside the tile on the block axis, so the shape stays visible', () => {
    expect(css).toContain('.card-aura--corner')
    expect(css).toContain('--aura-hang')
    const rule = /\.bento-tile:has\(> \.card-aura\) \{[^}]*\}/.exec(css)?.[0] ?? ''
    expect(rule).not.toContain('overflow-y: clip')
    expect(rule).not.toContain('overflow: hidden')
  })
})
