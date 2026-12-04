/**
 * The registry rules run over the real tree, not only over fixtures.
 *
 * The record it compares against is `SPEC_REGISTRY_BASELINE`, measured at the commit it names. That is
 * a ratchet, not a target: the check fails when a ratcheted count grows, so a new dangling dependency,
 * an id defined twice or an entry in a folder its area does not own has to be fixed or the number has
 * to be raised on purpose, in a diff someone reads. Lowering a count is always allowed.
 *
 * The per-entry lists are not checked in. With UPDATE_SPEC_REGISTRY=1 this test writes the full
 * measurement to the ignored `.spec-registry/artifact.json`, which the panel reads when it is there; a
 * checked-in list of 1,700 rows would be a merge conflict on every rebase and tells a reader nothing
 * the counts do not.
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

import { SPEC_REGISTRY_BASELINE } from '../src/observability/spec-registry.baseline'
import {
  analyseRegistry,
  buildRegistryArtifact,
  registryGrowthSinceCounts,
  type RegistryDoc,
} from '../src/observability/spec-registry'

/** `packages/core`, resolved from this file's own path, so the suite runs from the repo root or the package. */
const CORE = join(dirname(fileURLToPath(import.meta.url)), '..')
const REPO = join(CORE, '..', '..')
const DOCS = join(REPO, 'docs')
const SPEC = join(DOCS, 'product-spec')

/** Written with UPDATE_SPEC_REGISTRY=1 and never by a normal run; ignored by git. */
const ARTIFACT_DIR = join(CORE, '.spec-registry')
const ARTIFACT = join(ARTIFACT_DIR, 'artifact.json')

function readMarkdown(dir: string, base: string): RegistryDoc[] {
  const files: RegistryDoc[] = []
  const walk = (current: string): void => {
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const full = join(current, entry.name)
      if (entry.isDirectory()) walk(full)
      else if (entry.name.endsWith('.md')) {
        files.push({ path: full.slice(base.length + 1), text: readFileSync(full, 'utf8') })
      }
    }
  }
  walk(dir)
  return files
}

/** Every path under `docs/`, files and folders, relative to `docs/`: what an index link may point at. */
function docPaths(): Set<string> {
  const paths = new Set<string>()
  const walk = (current: string): void => {
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const full = join(current, entry.name)
      paths.add(full.slice(DOCS.length + 1))
      if (entry.isDirectory()) walk(full)
    }
  }
  walk(DOCS)
  return paths
}

const analysis = (): ReturnType<typeof analyseRegistry> =>
  analyseRegistry({
    specFiles: readMarkdown(SPEC, SPEC),
    adrFiles: readMarkdown(join(DOCS, 'adr'), DOCS),
    adrIndex: readFileSync(join(DOCS, 'adr', 'README.md'), 'utf8'),
    docsIndex: readFileSync(join(DOCS, 'README.md'), 'utf8'),
    docsPaths: docPaths(),
  })

describe('the spec tree against the registry rules', () => {
  it('names the commit and the instant its baseline was measured at', () => {
    expect(SPEC_REGISTRY_BASELINE.measuredAt).toMatch(/^\d{4}-\d{2}-\d{2}T/)
    expect(SPEC_REGISTRY_BASELINE.commit.length).toBeGreaterThanOrEqual(7)
    expect(SPEC_REGISTRY_BASELINE.counts.entries).toBeGreaterThan(1000)
  })

  it('does not let a ratcheted count grow past the baseline it records', () => {
    const measured = analysis()
    expect(registryGrowthSinceCounts(measured, SPEC_REGISTRY_BASELINE.counts)).toEqual([])
  })

  it('still reads both entry shapes the tree actually uses', () => {
    const measured = analysis()
    // The README documents one shape and 89% of the tree uses a second one. If either drops to zero,
    // the parser has stopped recognising it and every rule below is measuring less than it claims.
    expect(measured.counts.templateEntries).toBeGreaterThan(100)
    expect(measured.counts.bulletEntries).toBeGreaterThan(1000)
  })

  it('finds the ADRs the index lists', () => {
    const measured = analysis()
    expect(measured.counts.adrs).toBeGreaterThan(0)
    expect(measured.counts.adrProblems).toBeLessThanOrEqual(
      SPEC_REGISTRY_BASELINE.counts.adrProblems,
    )
  })

  it('writes the per-entry lists for the panel when asked, and only when asked', () => {
    if (process.env.UPDATE_SPEC_REGISTRY !== '1') {
      let raw: string | null = null
      try {
        raw = readFileSync(ARTIFACT, 'utf8')
      } catch {
        raw = null
      }
      if (raw !== null) {
        const written = JSON.parse(raw) as { counts: ReturnType<typeof analysis>['counts'] }
        expect(written.counts).toEqual(SPEC_REGISTRY_BASELINE.counts)
      }
      return
    }
    const measured = analysis()
    const artifact = buildRegistryArtifact(measured, {
      measuredAt: new Date().toISOString(),
      commit: process.env.GIT_COMMIT ?? SPEC_REGISTRY_BASELINE.commit,
    })
    mkdirSync(ARTIFACT_DIR, { recursive: true })
    writeFileSync(ARTIFACT, `${JSON.stringify(artifact, null, 2)}\n`)
    expect(artifact.counts.entries).toBeGreaterThan(1000)
  })
})
