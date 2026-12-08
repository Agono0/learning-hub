/**
 * The same empty config, declaring itself empty in the one line the gate reads.
 *
 * A package with nothing to collect says so in its own config, with the reason, rather than passing
 * because nothing ran. `check-test-collection.test.mjs` points the gate here and expects a green run
 * that repeats the reason back.
 *
 * The line is the last one in this file, on its own, outside this comment.
 */
export default {
  root: import.meta.dirname,
  test: {
    include: ['cases/**/*.case.ts'],
    environment: 'node',
  },
}

// check-test-collection: no tests - this fixture holds no case, and the reason is what makes the silence a decision
