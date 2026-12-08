import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { MIGRATIONS } from '../src/migrations'
import { checkRegistryIds, filenameNumber, type RegistryFile } from '../src/migrations/registry-ids'

const here = dirname(fileURLToPath(import.meta.url))
const dir = join(here, '..', 'src', 'migrations')
const NOT_A_MIGRATION = new Set(['index.ts', 'runner.ts', 'registry-ids.ts'])

function realTree(): RegistryFile[] {
  const registered = new Set(MIGRATIONS.map((m) => m.id))
  return readdirSync(dir)
    .filter((name) => name.endsWith('.ts') && !NOT_A_MIGRATION.has(name))
    .map((fileName) => {
      const source = readFileSync(join(dir, fileName), 'utf8')
      const id = Number(/\bid:\s*(\d+)/.exec(source)?.[1] ?? Number.NaN)
      return { fileName, id, registered: registered.has(id) }
    })
}

describe('registry ids match file names', () => {
  it('rejects a file named for one number that registers another', () => {
    const findings = checkRegistryIds([
      { fileName: '720-reading-inbox.ts', id: 717, registered: true },
    ])
    expect(findings.map((f) => f.code)).toEqual(['id_mismatch:720-reading-inbox.ts:717!=720'])
  })

  it('accepts a valid registration and the deliberate unnumbered file', () => {
    const findings = checkRegistryIds([
      { fileName: '720-reading-inbox.ts', id: 720, registered: true },
      { fileName: 'reading-book.ts', id: 0, registered: false },
    ])
    expect(findings.map((f) => f.code)).toEqual([])
  })

  it('rejects a numbered file nothing registers, an unnumbered file that is registered, and a duplicate id', () => {
    const findings = checkRegistryIds([
      { fileName: '731-orphan.ts', id: 731, registered: false },
      { fileName: 'reading-book.ts', id: 0, registered: true },
      { fileName: '732-a.ts', id: 732, registered: true },
      { fileName: '733-b.ts', id: 732, registered: true },
    ])
    expect(findings.map((f) => f.code)).toEqual([
      'unregistered_numbered:731-orphan.ts',
      'unnumbered_registered:reading-book.ts',
      'id_mismatch:733-b.ts:732!=733',
      'duplicate_id:732',
    ])
  })

  it('reads a number off a file name and nothing off an unnumbered one', () => {
    expect(filenameNumber('720-reading-inbox.ts')).toBe(720)
    expect(filenameNumber('reading-book.ts')).toBeNull()
  })

  it('finds no such problem in the real migrations directory', () => {
    expect(checkRegistryIds(realTree())).toEqual([])
  })
})
