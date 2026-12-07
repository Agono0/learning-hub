/**
 * A config that collects one file and misses the other on purpose (#3047).
 *
 * `cases/collected.case.tsx` matches the include; `cases/missed.case.ts` does not, because its
 * extension is outside the glob. That is the shape of the live instance: a lane ran a `.test.ts`
 * file through a config whose include is `tests/**\/*.test.tsx`, the runner selected nothing,
 * `--passWithNoTests` turned "No test files found" into exit 0, and the run reported green with the
 * one suite that mattered never executed.
 *
 * `check-test-collection.test.mjs` points the gate at this config, once at each file.
 */
export default {
  root: import.meta.dirname,
  test: {
    include: ['cases/**/*.case.tsx'],
    environment: 'node',
  },
}
