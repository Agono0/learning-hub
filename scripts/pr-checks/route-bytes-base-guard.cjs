/**
 * Refuse to compare against a merge-base route-bytes run that produced no rows.
 *
 * Moved out of .github/workflows/pr-checks.yml, where it was a `node -e '...'`
 * program inside a single-quoted shell string: one apostrophe anywhere in the
 * JavaScript closed that string and bash parsed the rest of the program as shell,
 * which failed the step with `syntax error near unexpected token` and no clue what
 * broke (#3780). As a file it never passes through bash quoting, and the step's log
 * names this path when it fails.
 */
            const d = require("/tmp/base-route-bytes.json")
            if (!d.rows || d.rows.length === 0) {
              console.error("base route-bytes run produced no rows; refusing to compare against it")
              process.exit(1)
            }
            console.log(`base routes: ${d.rows.length} (esbuild ${d.esbuild})`)
