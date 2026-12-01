/**
 * Spec 25 test contracts cite their own id. Every `-web-test-` entry in
 * docs/product-spec/25-platform-specific names the test file that encodes it; this suite fails when
 * an entry names a file that does not exist, or when the id is missing from the file it names, so
 * the spec-to-test map cannot drift silently.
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

describe('web test spec coverage', () => {
  it('finds the whole web-test family', () => {
    expect(specFiles().length).toBeGreaterThan(20)
    expect(entries().length).toBeGreaterThan(150)
  })

  it('every entry names a test file that exists', () => {
    const missing = entries()
      .filter((entry) => !existsSync(join(repoRoot, entry.target)))
      .map((entry) => `${entry.id} -> ${entry.target}`)
    expect(missing).toEqual([])
  })

  it('every entry is cited in the test file it names', () => {
    const uncited = entries()
      .filter((entry) => {
        const file = join(repoRoot, entry.target)
        return existsSync(file) && !readFileSync(file, 'utf8').includes(entry.id)
      })
      .map((entry) => `${entry.id} -> ${entry.target}`)
    expect(uncited).toEqual([])
  })
})
