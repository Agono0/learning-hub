/**
 * The spec check runs over the real tree, not only over fixtures (REL-2402 rule 6, REL-2404).
 *
 * The record it compares against is `SPEC_HONESTY_BASELINE`, measured at the commit it names. That is
 * a ratchet, not a target: the check fails when a count grows, so a new dangling citation or a second
 * definition of an id has to be fixed or the number has to be raised on purpose, in a diff someone
 * reads. Lowering them is always allowed.
 *
 * The per-file lists are not checked in. With UPDATE_SPEC_HONESTY=1 this test writes the full
 * measurement to the ignored `.spec-honesty/artifact.json`, which the panel reads when it is there;
 * a checked-in 15k-line list would be a merge conflict on every rebase and tells a reader nothing the
 * counts do not.
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import type { SpecAnalysis } from '../src/observability/spec-honesty'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

import { SPEC_HONESTY_BASELINE } from '../src/observability/spec-honesty.baseline'
import {
  analyseSpec,
  buildArtifact,
  growthSinceCounts,
  type SpecFile,
} from '../src/observability/spec-honesty'

/** `packages/core`, resolved from this file's own path, so the suite runs from the repo root or the package. */
const CORE = join(dirname(fileURLToPath(import.meta.url)), '..')

const ROOT = join(CORE, '..', '..', 'docs/product-spec')

/**
 * The depth series the folder 24 index cites lives in the archive, outside product-spec, so the
 * ids it defines have to be in the tree the check reads or every citation into it reads as
 * dangling. Its paths are prefixed so the two trees cannot collide.
 */
const ARCHIVE = join(CORE, '..', '..', 'docs/spec/archive/24-depth-proposal')

/** Written with UPDATE_SPEC_HONESTY=1 and never by a normal run; ignored by git. */
const ARTIFACT_DIR = join(CORE, '.spec-honesty')
const ARTIFACT = join(ARTIFACT_DIR, 'artifact.json')

function readTree(): readonly SpecFile[] {
  const files: SpecFile[] = []
  const walk = (dir: string, base: string, prefix: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name)
      if (entry.isDirectory()) walk(full, base, prefix)
      else if (entry.name.endsWith('.md')) {
        files.push({ path: prefix + full.slice(base.length + 1), text: readFileSync(full, 'utf8') })
      }
    }
  }
  walk(ROOT, ROOT, '')
  walk(ARCHIVE, ARCHIVE, 'archive/24-depth-proposal/')
  return files
}

describe('the spec tree against the honesty checks', () => {
  it('names the commit and the instant its baseline was measured at', () => {
    expect(SPEC_HONESTY_BASELINE.measuredAt).toMatch(/^\d{4}-\d{2}-\d{2}T/)
    expect(SPEC_HONESTY_BASELINE.commit.length).toBeGreaterThanOrEqual(7)
    expect(SPEC_HONESTY_BASELINE.counts.definitions).toBeGreaterThan(1000)
  })

  it('does not let a count grow past the baseline it records', () => {
    const analysis = analyseSpec(readTree())
    expect(growthSinceCounts(analysis, SPEC_HONESTY_BASELINE.counts)).toEqual([])
    expect(analysis.counts.dangling).toBeLessThanOrEqual(SPEC_HONESTY_BASELINE.counts.dangling)
    expect(analysis.counts.duplicates).toBeLessThanOrEqual(SPEC_HONESTY_BASELINE.counts.duplicates)
  })

  it('writes the per-file lists for the panel when asked, and only when asked', () => {
    if (process.env.UPDATE_SPEC_HONESTY !== '1') {
      // The lists are generated, not committed. If an earlier explicit run left them here, they must
      // still agree with the baseline, so a stale file cannot contradict the counts the panel shows.
      let raw: string | null = null
      try {
        raw = readFileSync(ARTIFACT, 'utf8')
      } catch {
        raw = null
      }
      if (raw !== null) {
        const written = JSON.parse(raw) as { counts: SpecAnalysis['counts'] }
        expect(written.counts).toEqual(SPEC_HONESTY_BASELINE.counts)
      }
      return
    }
    const artifact = buildArtifact(readTree(), {
      measuredAt: new Date().toISOString(),
      commit: process.env.GIT_COMMIT ?? SPEC_HONESTY_BASELINE.commit,
    })
    mkdirSync(ARTIFACT_DIR, { recursive: true })
    writeFileSync(ARTIFACT, `${JSON.stringify(artifact, null, 2)}\n`)
    expect(artifact.counts.definitions).toBeGreaterThan(1000)
  })
})
