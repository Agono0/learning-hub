import { readFileSync } from 'node:fs'
import { dirname, join, resolve as pathResolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

/**
 * The forgetting audit reloads when the window or the deck changes. A slow earlier response must
 * not land after a newer one, so every load carries a generation and a stale result is dropped.
 */
const WEB = pathResolve(dirname(fileURLToPath(import.meta.url)), '..')
const src = readFileSync(join(WEB, 'app/retrieval-forgetting/page.tsx'), 'utf8')

describe('retrieval forgetting load race', () => {
  it('takes a generation per load and drops a response that is no longer the newest', () => {
    expect(src).toContain('const generation = useRef(0)')
    expect(src).toContain('const gen = ++generation.current')
    expect(src.match(/if \(gen !== generation\.current\) return/g)?.length).toBe(2)
    expect(src).toContain('if (gen === generation.current) setBusy(false)')
  })

  it('sets the report only after the generation check', () => {
    const check = src.indexOf('if (gen !== generation.current) return')
    const set = src.indexOf('setData(next)')
    expect(check).toBeGreaterThan(-1)
    expect(set).toBeGreaterThan(check)
  })
})
