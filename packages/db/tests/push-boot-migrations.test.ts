/**
 * `db:push` is a boot path: it opens a database, so it registers the migration list.
 *
 * `client.ts` no longer imports the migrations (#6635), so each program that opens a database
 * registers them itself. `push.ts` builds one from nothing - an empty file, a fresh CI clone, the UI
 * smoke harness's throwaway clone - and unregistered that first open throws
 * MIGRATIONS_NOT_REGISTERED, so every program that builds its clone through this file stops before
 * it starts. The second case runs the program the way the harness runs it, on a path that does not
 * exist yet, and reads what it prints.
 */
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'

const testsDir = fileURLToPath(new URL('.', import.meta.url))
const pushPath = fileURLToPath(new URL('../src/push.ts', import.meta.url))

it('registers the migration list before it opens the database', () => {
  const source = readFileSync(pushPath, 'utf8')
  const registration = source.search(/^import '\.\/migrations'$/m)
  const open = source.search(/^const sqlite = getRawDb\(\)$/m)
  expect(registration).toBeGreaterThan(-1)
  // Registration only helps if it is evaluated before the handle is opened.
  expect(open).toBeGreaterThan(registration)
})

it(
  'builds a schema on an empty file instead of dying for a missing registry',
  () => {
    const path = join(mkdtempSync(join(tmpdir(), 'lh-push-')), 'db.db')
    const tsxBin = createRequire(join(testsDir, '../../../package.json')).resolve('tsx/cli')
    const run = spawnSync(process.execPath, [tsxBin, pushPath], {
      cwd: join(testsDir, '..'),
      env: { ...process.env, LEARNING_HUB_DB: path },
      encoding: 'utf8',
      timeout: 180_000,
    })
    expect(run.stderr ?? '').not.toMatch(/no migration registry is registered/)
    expect(run.status).toBe(0)
    expect(run.stdout ?? '').toMatch(
      /\[db:push\] Schema ready at .+\(\d+ tables, migration v\d+\)/,
    )
  },
  180_000,
)
