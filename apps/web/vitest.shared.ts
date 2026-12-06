import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * The settings both vitest configs must agree on, in one place.
 *
 * `vitest.config.ts` runs the node and DOM projects; `vitest.dom.config.ts` runs the DOM suite
 * alone (`npm run test:dom`). Until now the second kept its own copy of these and a comment
 * promising it mirrored the first, which nothing enforced: an alias added to one config left the
 * other unable to resolve the page its test was written for. A shared module is the promise made
 * executable - there is one list, and neither config can drift from it.
 */
const here = dirname(fileURLToPath(import.meta.url))

/** Next compiles JSX with the automatic runtime; vitest's classic default throws "React is not defined". */
export const esbuild = { jsx: 'automatic' } as const

export const alias = [
  // Pages still name core modules by source path (`@learning-hub/core/src/focus`), which the rule
  // below would read as `packages/core/src/src/focus`. Strip the redundant `src/` first.
  {
    find: /^@learning-hub\/core\/src\/(.*)$/,
    replacement: resolve(here, '../../packages/core/src/$1'),
  },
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
  { find: /^@\/(.*)$/, replacement: resolve(here, 'src/$1') },
]
