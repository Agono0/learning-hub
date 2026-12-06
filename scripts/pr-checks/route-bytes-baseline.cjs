/**
 * Write this run's route-bytes baseline from the merge base measurement.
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
            const routes = Object.fromEntries(base.rows.map((r) => [r.route, r.bytes]))
            // keep the stated debt of the head: its accepted map stays, the routes come from the base
            const accepted = JSON.parse(fs.readFileSync("scripts/route-bytes-baseline.json", "utf8")).accepted ?? {}
            // An accepted route whose merge-base measurement is already over its accepted bytes is
            // debt this branch inherited, not debt it added. Left in this run-only baseline it is
            // compared against the accepted number instead of the base, so it fails on every pull
            // request whatever the branch did: at dce6669d2 /courses/course/progress and
            // /settings/updates are both over, with the merge base measured twice and nothing
            // changed in between.
            const pct = Number(process.env.ROUTE_BYTES_TOLERANCE_PCT ?? 2)
            const inherited = Object.keys(accepted).filter(
              (route) => (routes[route] ?? 0) > accepted[route].bytes * (1 + pct / 100),
            )
            const live = Object.fromEntries(
              Object.entries(accepted).filter(([route]) => !inherited.includes(route)),
            )
            fs.writeFileSync(
              "scripts/route-bytes-baseline.json",
              JSON.stringify(
                {
                  generatedAt: new Date().toISOString(),
                  note: "the merge base measurement, written by pr-checks.yml for this run only",
                  esbuild: base.esbuild,
                  routes,
                  accepted: live,
                },
                null,
                2,
              ) + "\n",
            )
            console.log(`baseline for this run: ${Object.keys(routes).length} routes from the merge base`)
            for (const route of inherited) {
              console.log(
                `already over its accepted bytes at the merge base, so it is measured against the base: ${route}`,
              )
            }
