import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'

const script = new URL('./check-duplicate-keys.mjs', import.meta.url).pathname

test('the duplicate-key check exits non-zero when it finds a duplicate', () => {
  // The check walked apps/ and packages/ from the working directory, printed "duplicates: 1" and
  // exited 0 for as long as it existed. This holds the exit code, not just the printout.
  const dir = spawnSync('mktemp', ['-d'], { encoding: 'utf8' }).stdout.trim()
  spawnSync('mkdir', ['-p', `${dir}/packages/x`])
  spawnSync('sh', ['-c', `printf "export const a = { k: 1, k: 2 }\\n" > ${dir}/packages/x/dup.ts`])
  const r = spawnSync(process.execPath, [script], { cwd: dir, encoding: 'utf8' })
  assert.equal(r.status, 1)
  assert.match(r.stderr, /duplicate key/)
})

test('the duplicate-key check exits zero on a clean tree', () => {
  const dir = spawnSync('mktemp', ['-d'], { encoding: 'utf8' }).stdout.trim()
  spawnSync('mkdir', ['-p', `${dir}/packages/x`])
  spawnSync('sh', ['-c', `printf "export const a = { k: 1, j: 2 }\\n" > ${dir}/packages/x/ok.ts`])
  const r = spawnSync(process.execPath, [script], { cwd: dir, encoding: 'utf8' })
  assert.equal(r.status, 0)
})
