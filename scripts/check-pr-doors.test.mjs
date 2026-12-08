import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { dirname, join } from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))

describe('check-pr-doors with no token', () => {
  it('exits 2, not 0: a skip is not a clean triage', () => {
    const env = { ...process.env }
    delete env.GITHUB_TOKEN
    const run = spawnSync(process.execPath, [join(here, 'check-pr-doors.mjs')], {
      env,
      encoding: 'utf8',
    })
    assert.equal(run.status, 2, run.stdout + run.stderr)
    assert.match(run.stderr, /could not run/)
    assert.match(run.stderr, /GITHUB_TOKEN is not set/)
  })
})
