import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

const here = dirname(fileURLToPath(import.meta.url))

// Match the repository engines and CI before importing any test module.
// The reported apprenticeship output difference is not proven to be runtime-dependent.
if (Number.parseInt(process.versions.node.split('.')[0] ?? '', 10) < 24) {
  throw new Error(`CLI tests need Node >= 24; you are on ${process.version}. Run nvm use.`)
}

export default defineConfig({
  resolve: {
    // Mirror apps/cli/tsconfig.json paths so a command module resolves in vitest.
    alias: [
      {
        find: /^@learning-hub\/core\/(.*)$/,
        replacement: resolve(here, '../../packages/core/src/$1'),
      },
      {
        find: '@learning-hub/core',
        replacement: resolve(here, '../../packages/core/src/index.ts'),
      },
      { find: /^@learning-hub\/db\/(.*)$/, replacement: resolve(here, '../../packages/db/src/$1') },
      { find: '@learning-hub/db', replacement: resolve(here, '../../packages/db/src/index.ts') },
    ],
  },
  test: {
    include: ['tests/**/*.test.ts'],
    globals: true,
    environment: 'node',
    testTimeout: 60000,
  },
})
