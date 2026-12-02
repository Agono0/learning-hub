/**
 * The spec check runs over the real tree, not only over fixtures (REL-2402 rule 6, REL-2404).
 *
 * The numbers below were measured at the commit this check was added and are a ratchet, not a
 * target: the check fails when a count grows, so a new dangling citation or a second definition of
 * an id has to be fixed or the number has to be raised on purpose, in a diff someone reads. Lowering
 * them is always allowed.
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import {
  analyseSpec,
  buildArtifact,
  growthSinceArtifact,
  type SpecFile,
  type SpecHonestyArtifact,
} from '../src/observability/spec-honesty'

const ROOT = join(process.cwd(), '../../docs/product-spec')

const ARTIFACT = join(process.cwd(), 'src/observability/spec-honesty.artifact.json')

/** The artifact the panel reads, rewritten with UPDATE_SPEC_HONESTY=1 and never by a normal run. */
function readArtifact(): SpecHonestyArtifact {
  return JSON.parse(readFileSync(ARTIFACT, 'utf8')) as SpecHonestyArtifact
}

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
  it('writes the artifact the panel reads when asked, and only when asked', () => {
    if (process.env.UPDATE_SPEC_HONESTY !== '1') {
      expect(readArtifact().counts.definitions).toBeGreaterThan(1000)
      return
    }
    const artifact = buildArtifact(readTree(), {
      measuredAt: new Date().toISOString(),
      commit: process.env.GIT_COMMIT ?? 'unknown',
    })
    writeFileSync(ARTIFACT, `${JSON.stringify(artifact, null, 2)}\n`)
    expect(artifact.counts.definitions).toBeGreaterThan(1000)
  })

  it('does not let the dangling or duplicate count grow past the written artifact', () => {
    const analysis = analyseSpec(readTree())
    const artifact = readArtifact()
    expect(growthSinceArtifact(analysis, artifact)).toEqual([])
    expect(analysis.counts.dangling).toBeLessThanOrEqual(RATCHET.dangling)
    expect(analysis.counts.duplicates).toBeLessThanOrEqual(RATCHET.duplicates)
  })
})
