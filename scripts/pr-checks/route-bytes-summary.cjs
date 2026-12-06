/**
 * Summarise the route-bytes comparison for the PR page.
 *
 * Moved out of .github/workflows/pr-checks.yml, where it was a `node -e '...'`
 * program inside a single-quoted shell string: one apostrophe anywhere in the
 * JavaScript closed that string and bash parsed the rest of the program as shell,
 * which failed the step with `syntax error near unexpected token` and no clue what
 * broke (#3780). As a file it never passes through bash quoting, and the step's log
 * names this path when it fails.
 */
            const fs = require("fs")
            const base = JSON.parse(fs.readFileSync("/tmp/base-route-bytes.json", "utf8"))
            const head = JSON.parse(fs.readFileSync("/tmp/head-route-bytes.json", "utf8"))
            if (!head.rows || head.rows.length === 0) {
              console.error("head route-bytes run produced no rows; the numbers below mean nothing")
              process.exit(1)
            }
            const added = head.failures ?? []
            const lines = [
              "### Route bytes (esbuild static eager-reach, an upper bound, not a browser measurement)",
              "",
              `- merge base: ${base.rows.length} routes measured`,
              `- this branch: ${head.rows.length} routes measured`,
              `- added by this PR: ${added.length}`,
            ]
            if (added.length) {
              lines.push("", "| route | change |", "| --- | --- |")
              for (const f of added.slice(0, 25)) {
                const detail =
                  f.kind === "grew"
                    ? `grew ${Math.round(f.growth / 1024)} KB (${Math.round(f.was / 1024)} KB -> ${Math.round(f.bytes / 1024)} KB)`
                    : f.kind === "new-route-over-budget"
                      ? `new route at ${Math.round(f.bytes / 1024)} KB (over ${Math.round(f.limit / 1024)} KB)`
                      : f.kind === "accepted-route-grew"
                        ? `over its accepted bytes: ${Math.round(f.bytes / 1024)} KB now, ${Math.round(f.was / 1024)} KB accepted (+${Math.round(f.growth / 1024)} KB)`
                        : `${f.kind}`
                lines.push(`| \`${f.route}\` | ${detail} |`)
              }
            }
            fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, lines.join("\n") + "\n")
            console.log(lines.join("\n"))
