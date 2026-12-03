/**
 * Conventional Commits, enforced on every commit (husky commit-msg hook).
 *
 *   <type>(<scope>): <summary>      e.g. feat(core/curriculum): add LHCF schema
 *
 * Types: feat fix docs refactor perf test build ci chore revert style.
 * Scopes are free-form but name the area: core/<domain>, db, web, web/ui,
 * native, mcp, cli, scripts, docs. One logical change per commit — see AGENTS.md.
 */
/**
 * The owner's ban: never credit a placeholder co-author. One Co-authored-by
 * trailer was picked up as a contributor, so no commit may carry one again,
 * whatever name follows it — the next variant will have a different name.
 *
 * A local rule rather than a dependency: it has to hold in the sandbox, in CI
 * and in a bare checkout with no node_modules, and it reads the raw message so
 * a trailer in the footer is caught the same way as one in the body.
 * Covered by scripts/commitlint-config.test.mjs.
 */
const NO_CO_AUTHOR = 'no-co-authored-by'

export const noCoAuthorBy = ({ raw }) => !/^[ \t]*co-authored-by[ \t]*:/im.test(String(raw ?? ''))

export default {
  extends: ['@commitlint/config-conventional'],
  plugins: [
    {
      rules: {
        [NO_CO_AUTHOR]: ({ raw }) => [
          noCoAuthorBy({ raw }),
          'a commit may not credit a co-author: remove the Co-authored-by trailer (owner rule, any name)',
        ],
      },
    },
  ],
  ignores: [
    // Merge bookkeeping written with a hand-typed "merge:" or "merge(" subject.
    // Squashed PRs never carry it to main, so it stays out of type-enum.
    // The default ignores ("Merge branch ...", etc.) still apply.
    // The callback receives the raw commit message STRING, not a parsed object.
    // Covered by scripts/commitlint-config.test.mjs — do not change without it.
    (commit) => /^merge[:(]/i.test(String(commit).split('\n')[0]),
  ],
  rules: {
    [NO_CO_AUTHOR]: [2, 'always'],
    'header-max-length': [2, 'always', 100],
    'body-max-line-length': [1, 'always', 100],
    'subject-case': [0],
  },
}
