/**
 * The docs tree against the link baseline, so a broken link cannot land quietly.
 *
 * Reads the real tree: every Markdown file under `docs/`, resolved against the repository root.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

import { checkDocsLinks, type DocsLinkDoc } from '../src/observability/docs-links'
import { DOCS_LINKS_BASELINE } from '../src/observability/docs-links.baseline'

const CORE = join(dirname(fileURLToPath(import.meta.url)), '..')
const REPO = join(CORE, '..', '..')
const DOCS = join(REPO, 'docs')

/** Written with UPDATE_DOCS_LINKS=1 and never by a normal run; ignored by git. */
const ARTIFACT_DIR = join(CORE, '.docs-links')
const ARTIFACT = join(ARTIFACT_DIR, 'artifact.json')

/**
 * Every document a reader can reach from the repository: `docs/` in full, plus the top-level files,
 * because a broken link in README.md is read by more people than anything under `docs/`.
 */
function readDocs(): DocsLinkDoc[] {
  const docs: DocsLinkDoc[] = []
  const walk = (current: string): void => {
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const full = join(current, entry.name)
      if (entry.isDirectory()) walk(full)
      else if (entry.name.endsWith('.md')) {
        docs.push({ path: full.slice(REPO.length + 1), text: readFileSync(full, 'utf8') })
      }
    }
  }
  walk(DOCS)
  for (const entry of readdirSync(REPO, { withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith('.md')) continue
    docs.push({ path: entry.name, text: readFileSync(join(REPO, entry.name), 'utf8') })
  }
  return docs
}

const analysis = () =>
  checkDocsLinks({ docs: readDocs(), exists: (path) => existsSync(join(REPO, path)) })

describe('the docs tree against its link baseline', () => {
  it('has no link that resolves nowhere', () => {
    const { counts, problems } = analysis()
    if (counts.brokenRelativeLinks > DOCS_LINKS_BASELINE.brokenRelativeLinks) {
      const broken = problems
        .filter((problem) => problem.kind === 'broken-relative-link')
        .map((problem) => `${problem.path}:${problem.line} → ${problem.target}`)
      expect(broken).toEqual([])
    }
    expect(counts.brokenRelativeLinks).toBeLessThanOrEqual(DOCS_LINKS_BASELINE.brokenRelativeLinks)
  })

  it('has no anchor naming a heading that is no longer there', () => {
    const { counts, problems } = analysis()
    if (counts.unresolvedAnchors > DOCS_LINKS_BASELINE.unresolvedAnchors) {
      const unresolved = problems
        .filter((problem) => problem.kind === 'unresolved-anchor')
        .map((problem) => `${problem.path}:${problem.line} → ${problem.target}`)
      expect(unresolved).toEqual([])
    }
    expect(counts.unresolvedAnchors).toBeLessThanOrEqual(DOCS_LINKS_BASELINE.unresolvedAnchors)
  })

  it('still reads the tree it claims to read', () => {
    const { counts } = analysis()
    expect(counts.docs).toBeGreaterThan(1000)
    expect(counts.relativeLinks).toBeGreaterThan(50)
    expect(counts.anchorLinks).toBeGreaterThan(20)
  })

  it('writes the full list only when asked', () => {
    if (process.env.UPDATE_DOCS_LINKS !== '1') return
    const { counts, problems } = analysis()
    mkdirSync(ARTIFACT_DIR, { recursive: true })
    writeFileSync(
      ARTIFACT,
      JSON.stringify({ measuredAt: new Date().toISOString(), counts, problems }, null, 2) + '\n',
    )
    expect(existsSync(ARTIFACT)).toBe(true)
  })
})
