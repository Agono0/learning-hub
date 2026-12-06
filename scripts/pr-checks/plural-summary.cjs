/**
 * Summarise the Arabic plural comparison for the PR page.
 *
 * Moved out of .github/workflows/pr-checks.yml, where it was a `node -e '...'`
 * program inside a single-quoted shell string: one apostrophe anywhere in the
 * JavaScript closed that string and bash parsed the rest of the program as shell,
 * which failed the step with `syntax error near unexpected token` and no clue what
 * broke (#3780). As a file it never passes through bash quoting, and the step's log
 * names this path when it fails.
 */
            const fs = require("fs")
            const base = Object.keys(JSON.parse(fs.readFileSync("/tmp/base/scripts/plural-baseline.json", "utf8")))
            const out = fs.readFileSync("/tmp/plural.out", "utf8")
            const found = out.split("\n").filter((l) => l.startsWith("plural: ") && !l.includes("baseline entry")).length
            const lines = [
              "### Arabic plural forms",
              "",
              `- merge base: ${base.length} findings baselined`,
              `- added by this PR: ${fs.readFileSync("/tmp/plural.exit", "utf8").trim() === "0" ? 0 : found}`,
            ]
            fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, lines.join("\n") + "\n")
            console.log(out)
            console.log(lines.join("\n"))
