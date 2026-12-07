/**
 * Print the merge base's plural finding count, and fail if the baseline file is empty.
 *
 * Moved out of .github/workflows/pr-checks.yml, where it was a `node -e '...'`
 * program inside a single-quoted shell string: one apostrophe anywhere in the
 * JavaScript closed that string and bash parsed the rest of the program as shell,
 * which failed the step with `syntax error near unexpected token` and no clue what
 * broke (#3780). As a file it never passes through bash quoting, and the step's log
 * names this path when it fails.
 */
            const b = require("/tmp/base/scripts/plural-baseline.json")
            console.log(`base plural findings: ${Object.keys(b).length}`)
