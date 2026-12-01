/**
 * Conventional Commits, enforced on every commit (husky commit-msg hook).
 *
 *   <type>(<scope>): <summary>      e.g. feat(core/curriculum): add LHCF schema
 *
 * Types: feat fix docs refactor perf test build ci chore revert style.
 * Scopes are free-form but name the area: core/<domain>, db, web, web/ui,
 * native, mcp, cli, scripts, docs. One logical change per commit — see AGENTS.md.
 */
export default {
  extends: ['@commitlint/config-conventional'],
  ignores: [
    // Merge bookkeeping written with a hand-typed "merge:" or "merge(" subject.
    // Squashed PRs never carry it to main, so it stays out of type-enum.
    // The default ignores ("Merge branch ...", etc.) still apply.
    // The callback receives the raw commit message STRING, not a parsed object.
    // Covered by scripts/commitlint-config.test.mjs — do not change without it.
    (commit) => /^merge[:(]/i.test(String(commit).split('\n')[0]),
  ],
  rules: {
    'header-max-length': [2, 'always', 100],
    'body-max-line-length': [1, 'always', 100],
    'subject-case': [0],
  },
}
