/**
 * The spec check runs over the real tree, not only over fixtures (REL-2402 rule 6, REL-2404).
 *
 * The numbers below were measured at the commit this check was added and are a ratchet, not a
 * target: the check fails when a count grows, so a new dangling citation or a second definition of
 * an id has to be fixed or the number has to be raised on purpose, in a diff someone reads. Lowering
 * them is always allowed.
 */
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { analyseSpec, type SpecFile } from '../src/observability/spec-honesty'

const ROOT = join(process.cwd(), '../../docs/product-spec')

function readTree(): readonly SpecFile[] {
  const files: SpecFile[] = []
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name)
      if (entry.isDirectory()) walk(full)
      else if (entry.name.endsWith('.md')) {
        files.push({ path: full.slice(ROOT.length + 1), text: readFileSync(full, 'utf8') })
      }
    }
  }
  walk(ROOT)
  return files
}

/**
 * Measured on 2026-12-02 at 71a77d184, the head this check landed on, over docs/product-spec.
 * A higher number fails; a lower one is progress. The pin count is not a ratchet: a header pin is
 * checked by wording here, so a file whose pin is written differently counts as unpinned even when
 * its claims are current, and that number carries no integrity claim.
 */
const RATCHET = { dangling: 1104, duplicates: 1 } as const

describe('the spec tree against the honesty checks', () => {
  it('defines every id it cites no more than the ratchet allows', () => {
    const analysis = analyseSpec(readTree())
    expect(analysis.counts.definitions).toBeGreaterThan(1000)
    expect(analysis.counts.dangling).toBeLessThanOrEqual(RATCHET.dangling)
    expect(analysis.counts.duplicates).toBeLessThanOrEqual(RATCHET.duplicates)
  })
})
