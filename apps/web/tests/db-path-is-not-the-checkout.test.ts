// Run through scripts/web-vitest.mjs. That wrapper fills LEARNING_HUB_DB with a fresh temporary path
// when it is unset, so a suite never opens the checkout's own data/learning-hub.db
// (packages/db/src/paths.ts:20). This case is the guard on that default: remove the wrapper's block
// and this fails, which is the only thing that stops it being deleted quietly later (#6755).
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'
import { resolveDbPath } from '@learning-hub/db'

it('a runner-invoked file resolves a database outside the checkout', () => {
  const web = fileURLToPath(new URL('..', import.meta.url))
  const repo = fileURLToPath(new URL('../../..', import.meta.url))
  expect(
    process.env.LEARNING_HUB_DB,
    'LEARNING_HUB_DB is unset: this file was not started by scripts/web-vitest.mjs, which is the only thing that keeps a suite off the checkout database',
  ).toBeTruthy()
  const resolved = resolveDbPath()
  expect(
    resolved.startsWith(join(repo, 'data')),
    `resolveDbPath() returned ${resolved}, inside the checkout; it should be the temporary path the runner set`,
  ).toBe(false)
  expect(resolved.includes('lh-web-db-') || !resolved.startsWith(join(web, 'data'))).toBe(true)
})
