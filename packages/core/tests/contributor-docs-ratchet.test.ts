/**
 * The contributor-docs rules run over the real tree, not only over fixtures.
 *
 * The record it compares against is `CONTRIBUTOR_DOCS_BASELINE`. A ratcheted count that grows past it
 * fails here, so a guide that teaches a command the owner rule forbids, or an allowed command the
 * guides stop naming, is caught in the diff that introduces it. The index rule is skipped while the
 * docs index is wrong (see `CONTRIBUTOR_SKIPPED`): its count is still measured and printed, and the
 * last test fails once the rule would pass, so the skip cannot outlive the problem.
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

import { CONTRIBUTOR_DOCS_BASELINE } from '../src/observability/contributor-docs.baseline'
import {
  CONTRIBUTOR_SKIPPED,
  analyseContributorDocs,
  contributorGrowth,
  type DocFile,
} from '../src/observability/contributor-docs'

const CORE = join(dirname(fileURLToPath(import.meta.url)), '..')
const REPO = join(CORE, '..', '..')
const DOCS = join(REPO, 'docs')
/** Written with UPDATE_CONTRIBUTOR_DOCS=1 and never by a normal run; ignored by git. */
const ARTIFACT_DIR = join(CORE, '.contributor-docs')
const ARTIFACT = join(ARTIFACT_DIR, 'artifact.json')

function markdown(dir: string, base: string): DocFile[] {
  const files: DocFile[] = []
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

const analysis = (): ReturnType<typeof analyseContributorDocs> =>
  analyseContributorDocs({
    agents: readFileSync(join(REPO, 'AGENTS.md'), 'utf8'),
    guides: [
      { path: 'CONTRIBUTING.md', text: readFileSync(join(REPO, 'CONTRIBUTING.md'), 'utf8') },
      { path: 'README.md', text: readFileSync(join(REPO, 'README.md'), 'utf8') },
    ],
    docs: markdown(DOCS, DOCS),
  })

describe('the contributor docs against the owner gate', () => {
  it('reads the gate from the manual rather than from the fallback', () => {
    expect(analysis().gate.stated).toBe(true)
    expect(analysis().gate.allowed).toContain('npm run format:check')
  })

  it('teaches no more forbidden commands than the baseline records', () => {
    expect(analysis().counts.forbiddenTaught).toBeLessThanOrEqual(
      CONTRIBUTOR_DOCS_BASELINE.counts.forbiddenTaught,
    )
  })

  it('names every command the local gate allows', () => {
    expect(analysis().counts.allowedMissing).toBeLessThanOrEqual(
      CONTRIBUTOR_DOCS_BASELINE.counts.allowedMissing,
    )
  })

  it('still measures the skipped index rule, over the real tree', () => {
    const measured = analysis()
    expect(measured.counts.topLevelDocs).toBeGreaterThan(50)
    expect(measured.counts.unreachableDocs).toBeGreaterThan(0)
  })

  it('fails once a skipped rule would pass, so the skip cannot outlive it', () => {
    const measured = analysis()
    for (const rule of CONTRIBUTOR_SKIPPED) {
      expect(
        measured.counts[rule.key],
        `rule ${rule.key} measures zero now: delete its entry from CONTRIBUTOR_SKIPPED and let the ratchet enforce it`,
      ).toBeGreaterThan(0)
    }
  })

  it('does not let a ratcheted count grow past the baseline', () => {
    expect(contributorGrowth(analysis(), CONTRIBUTOR_DOCS_BASELINE.counts)).toEqual([])
  })

  it('writes the findings for the panel when asked, and only when asked', () => {
    if (process.env.UPDATE_CONTRIBUTOR_DOCS !== '1') return
    const measured = analysis()
    mkdirSync(ARTIFACT_DIR, { recursive: true })
    writeFileSync(
      ARTIFACT,
      `${JSON.stringify(
        {
          measuredAt: new Date().toISOString(),
          commit: process.env.GIT_COMMIT ?? CONTRIBUTOR_DOCS_BASELINE.commit,
          gate: measured.gate,
          counts: measured.counts,
          problems: measured.problems,
        },
        null,
        2,
      )}\n`,
    )
    expect(measured.counts.topLevelDocs).toBeGreaterThan(50)
  })
})
