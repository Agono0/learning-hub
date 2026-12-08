// A suite must not open the checkout's own database. With LEARNING_HUB_DB unset the client walks up
// to the repo root and returns <repo>/data/learning-hub.db (packages/db/src/paths.ts:12-27), so the
// same commit passes on a warm checkout and fails on a clean runner and neither result means what it
// says (#6755).
//
// It lives in a setup file rather than in scripts/web-vitest.mjs because the runner is not the only
// launch path: ci.yml's DOM job runs `bun run test:dom`, which is vitest with vitest.dom.config.ts
// and never touches the wrapper. A default in the runner would have left that job on the checkout
// database. Both configs list this file, so every path that starts a web test gets it.
//
// A fresh path per process, only when nothing else supplied one: a test that sets its own still wins.
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

if (!process.env.LEARNING_HUB_DB) {
  const dir = mkdtempSync(join(tmpdir(), 'lh-web-db-'))
  process.env.LEARNING_HUB_DB = join(dir, 'test.db')
}
