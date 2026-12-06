#!/usr/bin/env node
/**
 * Fail when a migration's registered id does not match the number in its file name.
 *
 * `assertMigrationOrder` compares the ids the registry holds; nothing compared those ids with the
 * file names, so a file named for one number and registering another passes typecheck and only
 * surfaces as a thrown order error in whichever branch merges next to another claimant. Three files
 * in the 720/718/719 band each registered 717, and their suites printed "14 skipped" rather than
 * failing because the throw lands in `beforeAll`.
 *
 *   tsx scripts/check-migration-registry-ids.ts              the real migrations directory
 *   tsx scripts/check-migration-registry-ids.ts --self-test  a known-bad and a known-good fixture
 *
 * Exit 0 clean, 1 findings, 2 could not run. `id: 0` is the deliberate exception: a file that ships
 * unnumbered for the merger to place is neither numbered nor registered.
 */
import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { MIGRATIONS } from '../packages/db/src/migrations'
import { checkRegistryIds, type RegistryFile } from '../packages/db/src/migrations/registry-ids'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const dir = join(root, 'packages/db/src/migrations')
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

function report(label: string, files: RegistryFile[]): number {
  const findings = checkRegistryIds(files)
  if (findings.length === 0) {
    console.log(`${label}: ${files.length} file(s), no id problem`)
    return 0
  }
  console.log(`${label}: ${findings.length} problem(s)`)
  for (const finding of findings) console.log(`  ${finding.code}`)
  return 1
}

if (process.argv.includes('--self-test')) {
  const bad = report('known-bad fixture', [{ fileName: '720-reading-inbox.ts', id: 717, registered: true }])
  const good = report('known-good fixture', [
    { fileName: '720-reading-inbox.ts', id: 720, registered: true },
    { fileName: 'reading-book.ts', id: 0, registered: false },
  ])
  if (bad === 1 && good === 0) {
    console.log('self-test passed: the mismatch is rejected and the valid registration is accepted')
    process.exit(0)
  }
  console.log('self-test failed: the checker did not reject the mismatch or did not accept the valid registration')
  process.exit(2)
}

process.exit(report('migration registry ids', realTree()))
