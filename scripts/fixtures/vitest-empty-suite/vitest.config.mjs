/**
 * A config that collects nothing at all, and does not say so.
 *
 * `include` names a directory that holds no case, so every run against this config selects no file.
 * That run used to be green: `collection: 0 files selected by this run`, exit 0, nothing observed.
 * It is the defect the gate exists for, one step earlier than a file that fails to collect, because
 * there is no file to name.
 *
 * `check-test-collection.test.mjs` points the gate here and expects red, with the config named.
 */
export default {
  root: import.meta.dirname,
  test: {
    include: ['cases/**/*.case.ts'],
    environment: 'node',
  },
}
