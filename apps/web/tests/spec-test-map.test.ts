/**
 * The spec's test map points at real files. Every `-web-test-` entry in
 * docs/product-spec/25-platform-specific names the test file that encodes it; this suite fails when
 * an entry names a file that no longer exists, so a renamed or deleted suite cannot leave the spec
 * pointing at nothing.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const specDir = join(repoRoot, 'docs/product-spec/25-platform-specific')
const PATH = /`((?:apps|packages)\/[A-Za-z0-9_./-]+\.tsx?)`/g

interface Entry {
  id: string
  specFile: string
  target: string
}

function specFiles(): string[] {
  return readdirSync(specDir)
    .filter((name) => name.includes('-web-test-') && name.endsWith('.md'))
    .sort()
}

function entries(): Entry[] {
  const found: Entry[] = []
  for (const specFile of specFiles()) {
    const text = readFileSync(join(specDir, specFile), 'utf8')
    for (const block of text.split(/^### /m).slice(1)) {
      const id = /^(PLAT-\d+)/.exec(block)?.[1]
      if (!id) continue
      const target = [...block.matchAll(PATH)].map((match) => match[1])[0]
      if (!target) continue
      found.push({ id, specFile, target })
    }
  }
  return found
}

describe('spec test map', () => {
  it('finds the web-test family', () => {
    expect(specFiles().length).toBeGreaterThan(20)
    expect(entries().length).toBeGreaterThan(150)
  })

  it('every entry names a test file that exists', () => {
    const missing = entries()
      .filter((entry) => !existsSync(join(repoRoot, entry.target)))
      .map((entry) => `${entry.id} (${entry.specFile}) -> ${entry.target}`)
    expect(missing).toEqual([])
  })
})
