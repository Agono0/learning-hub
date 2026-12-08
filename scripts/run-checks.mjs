#!/usr/bin/env node
/**
 * The repo-check runner. `check:members` used to be one `a && b && c ...` chain, so the first
 * failure silenced every check after it, and a check that could not even start (a missing import)
 * was indistinguishable from a check that was never listed. This runs every step, never stops at
 * the first failure, and prints one table with three distinct states:
 *
 *   pass      the npm script ran and exited 0
 *   FAIL      the npm script ran and exited nonzero (a finding, or a timeout)
 *   COULD-NOT-RUN  the step ran and exited 2: its own contract says it could not run, so nothing
 *             was checked. Neither a pass nor a finding - the run still fails, and the table says
 *             which. Exit 2 is this repo's convention for it: no merge base, a missing entry file,
 *             no token in CI, a gate whose own controls failed.
 *   NO-START  the npm script is missing, or it died before its own code ran (module not
 *             found, exit 126). The code is broken in a way no finding explains. A failure, never
 *             a skip.
 *   NO-TOOL   a program the step needs is not installed or not on PATH (exit 127, "command not
 *             found", spawn ENOENT). The code may be fine; the machine is not. Also a failure.
 *
 * Before any step runs, a preflight checks every tool the steps invoke (bun, node, git and the
 * local bins tsx, knip, depcruise, vitest) and prints the missing ones in one line.
 *
 * It exits 1 if the preflight found a missing tool or any step is not pass. Each step is an existing npm script: the runner does
 * not inline their commands.
 *
 * Usage:
 *   node scripts/run-checks.mjs                  every step of the `members` group (check:members)
 *   node scripts/run-checks.mjs --group build    the heavy group (the static export build)
 *   node scripts/run-checks.mjs --only a,b       just those steps, by script name
 *   node scripts/run-checks.mjs --list           print the steps and exit
 *   node scripts/run-checks.mjs --root <dir>     run the steps in another checkout of this repo
 *   node scripts/run-checks.mjs --json <path>    also write every step's verdict as JSON
 *
 * Env: CHECK_STEP_TIMEOUT_MS (default 1200000), CHECK_LOG_DIR (full output of every step, default
 * <tmp>/check-runs), CHECK_JSON (same as --json). GITHUB_STEP_SUMMARY gets the table when set.
 *
 * --root exists so CI can get the base commit's verdict with the same step list it is judging: the
 * runner, and therefore the list, comes from the pull request's tree, while the scripts run in the
 * base's. --json is what scripts/static-check-verdict.mjs compares, by check name.
 */
import { spawn, spawnSync } from 'node:child_process'
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

/** Steps of `check:members`, in the order the old chain ran them, then the newly wired ones. */
export const MEMBERS = [
  'check:gate-map',
  'check:gate-map:test',
  'check:parses',
  'check:schema-ddl',
  'check:schema-drift',
  'check:dupe-keys',
  'check:dupbind',
  'check:stray-python',
  'check:backfill-verification',
  'check:handler-reachability',
  'check:route-wiring',
  // Its cases were a vitest file in a directory no vitest project includes, so nothing could
  // collect them; they are node:test now and the runner starts them like any other guard.
  'test:hub-registry',
  'test:surface-subsets',
  // A handler's `access` declaration and the gate call beside it are two statements of the same
  // rule, and nothing compared them: the handler kept refusing correctly while the declaration
  // said something else, and the next reader believed the declaration (#2817). The gate shipped
  // with its cases in check:tooling and was in neither this list nor NOT_IN_RUNNER, which is the
  // state where nobody can say whether it runs at all. It needs node and the tree, runs in 40 ms
  // and is green on main, so it is a member and not an exclusion.
  'check:access-declarations',
  // The other half of the same question. `check:access-declarations` compares what a handler says
  // about its caller with the gate it calls; neither it nor any other gate noticed a handler that
  // calls the gate as a bare statement and then reads the table anyway, so the request is
  // authenticated and the data is not scoped (#7637, four found by reading). It reads names, needs
  // node and the tree, runs in under 200 ms, and is green on main with the eighteen handlers it
  // found on the day it was written baselined by file, so it fails only on a new one or a stale
  // entry.
  'check:authorize-and-discard',
  'check:authorize-and-discard:test',
  'check:duplicate-exports',
  'check:export-ambiguity',
  'check:barrel-imports',
  // The same rule one package down: an app file may not import the core barrel by name, because
  // that pulls the whole surface into the bundle. Landed with its test and nothing calling either.
  'check:core-barrel-imports',
  // The same rule for the server app. A program rooted at one route file resolved 3,008 files
  // through the db barrel and was killed at 1,761 MB on a 2 GB box, so `apps/server/src/routes` had
  // never been typechecked; off the barrel the same file completes at 1,102 MB. The gate is what
  // keeps the 25th route file from buying the whole surface back.
  'check:server-barrel-imports',
  'check:web-barrel-imports',
  // A close is only as good as the commit it names: this gate reads the comment an issue close
  // rested on and checks the commit it cites is an ancestor of fetched origin/main. Landed with
  // its test and nothing calling either (#2370's class).
  'check:close-proof',
  // A component rendered from two places is how a settings panel ends up on screen twice
  // with two copies of its state; the multi-mount set is baselined and only a new one fails.
  'check:mounts',
  'check:scripts',
  'check:api',
  // 47441bb99 added scripts/check-api-flows.test.mjs and wired it to nothing - no script the runner
  // runs, no workflow step - so check:unrun-tests went red on main while the gate those cases cover
  // kept running. The cases are the ratchet's own proof; they belong in the runner beside it.
  'test:api-flows',
  // check:i18n is four scripts chained with &&; each is its own step so one that cannot start
  // does not hide the others. check:i18n-coverage arrived with #3001 and was never registered here,
  // so check:members failed on its absence and the coverage gate never ran in CI; it is a gate, not
  // a report - scripts/i18n-coverage.mjs exits 1 on a malformed manifest, a missing key in a
  // complete locale, an empty value, a stale key or a placeholder set that differs from English.
  'check:i18n-parity',
  // #8086: the parser above runs on main only, because this whole list does. The plural ratchet
  // that a pull request does run reads the values that select on a count, so a select with no
  // `other` or an Arabic plural with no `zero` was invisible on the merge path. Same parser, same
  // rules, asked here as its own step so main answers it too.
  'check:catalog-parse',
  // A binding error inside a select, a template or a shadowed `t` was invisible to every gate that
  // ran: the check was in package.json and named by no runner step and no workflow, so the runner's
  // own completeness test was red on it and `scripts/gate-map.json` did not list its source. It reads
  // the tree with node and nothing else, so it costs a second on the list that runs every push.
  'check:binding-errors',
  // Its own cases, on fixtures.
  'check:binding-errors:test',
  // #6243: parity compares key SETS across locales, so a key bound twice inside one file is
  // present once in the set and invisible to it. This step asks the within-file question.
  'check:i18n-duplicate-keys',
  'check:i18n-coverage',
  // The per-file English-string ratchet over scripts/i18n-coverage-baseline.json, which AGENTS.md
  // tells every lane to rewrite. It cannot be called check:i18n-coverage: that name runs
  // scripts/i18n-coverage.mjs, a different gate (per-locale catalog coverage), so the ratchet ran
  // nowhere while check:i18n-coverage:test tested the file nothing ran (#8054).
  'check:i18n-studio-strings',
  'check:i18n-keys-used',
  // The namespace a literal `t('ns.key')` call asks for has to exist somewhere. This gate was
  // warn-only and unnamed here, so a namespace defined nowhere in a catalog read as green; the
  // three per-surface dictionaries it names are in its ALLOWED with their evidence. It runs
  // with --strict, which is the only mode that fails.
  'check:i18n-namespaces',
  // The other half of the same question. The two steps above read the keys a call NAMES; this one
  // counts the calls whose key the generator cannot see at all - a ternary, a variable, a template
  // built from a value. Those keys are absent from the surface subset, so the surface paints the raw
  // dotted key in English as well as Arabic. It is a ratchet: the ceiling is today's population and
  // only a rise fails, because a gate that refused the whole class would be red on main and ignored.
  'check:i18n-dynamic-keys',
  'test:i18n-key-args',
  'test:surface-key-args',
  // The ratchet's own cases: what a template names, and that a call in a comment or a string is not
  // a call.
  'check:i18n-dynamic-keys:test',
  // The key sweep's own cases: a catalog written inline in a translator call defines its keys for
  // the file that declares it, a one-line catalog counts, an object literal outside the call does
  // not, and a key one test declares does not cover a sibling test that asks for it.
  'check:i18n-keys-used:test',
  // The unused-key scan's variable domains: a run-time built key reaches a catalog key only through a
  // union of literals or an array of ids the file states, with every member a key, and never through
  // a prefix.
  'check:i18n-key-domain:test',
  // Every accessible name is translated or the gate fails: a label is read aloud in the reader's
  // language, so English in an aria-label on an Arabic screen is the same defect as an English
  // sentence on the page. The gate also refuses lang="en" on a label, because marking prose with a
  // language is a workaround for a label that cannot be translated.
  'check:a11y-labels',
  // The gate's own test, which pins the verdict for a literal, a template, a forwarded kit prop,
  // lang="en", and nine translator shapes it must not report as defects.
  'check:a11y-labels:test',
  'check:surface-lanes',
  // The other half of the surface question: a surface that renders an @/ui component pays for
  // the lanes that component registers itself, because registration is a module-scope side
  // effect and fifty-one files under src/ui import one. This names the surface that would paint
  // a key it never asked to load.
  'check:ui-lane-reach',
  // The subset half of the same question: a surface ships only the keys its committed subset
  // under src/ui/lane-catalogs/subsets carries, and a missing key is a raw key on screen.
  // gen-surface-catalogs --check has exited 1 on a stale subset since it shipped and no script
  // named it, so twelve stale subsets accumulated across seven landings - including one made
  // stale by a copy change alone. This is the entry that makes that drift fail a build.
  'check:surface-catalogs',
  // The family half of the subset question. gen-surface-catalogs reads a template written inside a
  // t() call; a template built into a variable names the same family and reaches nothing, so the
  // surface ships without it and paints the fallback. That is how the notification center showed
  // English channel names on an Arabic screen while every other gate stayed green.
  'check:i18n-key-families',
  'check:i18n-key-families:test',
  // The write half of the same drift. gen-surface-manifests has taken --check since it shipped
  // (it derives every *-lanes.ts from the surface's own files and exits 1 when the committed array
  // differs), but no script named that mode, so the only thing that ran the generator was a human
  // running it in write mode - which is how 39 unrelated manifests got rewritten in one pass
  // (#3925). check:surface-lane-manifests asserts the same derivation through vitest; this is the
  // generator's own verdict, and it is the one that fails a build when the two disagree.
  'check:surface-manifests',
  // Check declared and registered lanes against the surface graph, not only key coverage.
  'check:surface-lane-manifests',
  // check-surface-lanes checks each surface's manifest; this checks what the surface actually
  // registers, the half that was unguarded. The script shipped without an npm script, so nothing
  // ran it: seven findings sat in the tree, six of them one harness entry filling the English
  // catalog with Arabic lane maps.
  'check:lane-registrations',
  'check:lane-registrations:test',
  // check:lane-registrations checks the tags a registerLaneCatalogs call passes; this checks the
  // import that makes the call happen at all. A component can paint a lane's keys and import
  // nothing that registers that lane - three studios shipped that way, rendering English until
  // some other module on the route happened to load the lane, and dotted keys where none did.
  'check:lane-imports',
  'check:lane-imports:test',
  'check:route-baseline',
  'check:honest-refusal',
  'check:anonymous-refusal',
  'check:scope-order',
  // An argument whose name matches a different parameter than the slot it fills is how
  // `createNote(input, { db })` wrote blank notes for as long as it existed. The baseline holds the
  // call sites that are name coincidences; anything new fails.
  'check:arg-order',
  'check:numbers',
  'check:plural-args',
  'check:plural-args:test',
  'check:arabic',
  // The gate's own test, which existed since the check did and was run by nothing - which is how a
  // check that read 582 single-locale files and found nothing kept passing. It runs under tsx
  // because it loads the lane modules themselves, not a fixture.
  'check:arabic:test',
  'check:arabic-plural-guards',
  'check:preview-entries',
  'check:client-graph',
  'check:shim-exports',
  'check:touch-targets',
  'check:touch-targets:test',
  // The in-component copy objects (#2587): the mechanism the translation lint cannot see. Its own
  // test plants a sixteenth object and proves the ratchet fails on it.
  'check:copy-objects',
  'check:copy-objects:test',
  'check:raw-local-storage',
  'check:route-bytes',
  // The gate's own unit cases. They sat in NOT_IN_RUNNER under "covered by check:tooling
  // (route-bytes-domains) and check:route-bytes", and neither covered them: check:tooling runs
  // route-bytes-domains.test.mjs, which tests a different module, and check:route-bytes runs the
  // gate rather than its cases. One case was red on main behind that sentence.
  'test:route-bytes',
  'check:workflow-routing',
  // The workflow files' shape check shipped with its unit cases in check:tooling and no runner
  // entry, so a build never ran it; the guard below named it instead. It passes on main today.
  'check:workflow-shape',
  // The plan files' shape check. Declared in package.json with no runner entry, so a build never
  // ran it; its nine unit cases pass on main. The guard below named it one name at a time.
  'check:plan-shape',
  'check:callers',
  'check:tests',
  // The committed render-sweep baseline (reading and scene routes): every page in it shot at both
  // widths and both themes, every scene state complete, no page crashed or empty. Its own file could
  // not load for two refactors and nothing ran it, so it guarded nothing; it is a member now.
  'check:sweep-baseline',
  'check:supply-chain',
  'check:direction',
  'check:upsert-scope',
  'check:upsert-scope:test',
  // The same rule asked of the list routes: a route that passes a workspace or an actor to a
  // repository function whose body never puts it in a predicate has a scope argument that is not a
  // scope used, which is how one workspace's rows reach another's list. It shipped with its own
  // cases and its baseline (#7089, `scripts/list-scope-baseline.json`, count 0) and was declared in
  // package.json with no runner entry, so no build ran it and the guard below named it instead.
  'check:list-scope',
  // Its own cases. They were declared in package.json beside the gate and named in neither this
  // list nor NOT_IN_RUNNER, so nothing ran them and run-checks.test.mjs was red on their absence.
  // They need node and a temporary tree only, and pass in 60 ms on a bare box.
  'check:list-scope:test',
  'check:migration-order',
  // The migration registry ids: 473 files, no id problem. Declared in package.json with no runner
  // entry, so a build never ran it either. It moved off `tsx` for the same reason the order check
  // did: importing the registry pulled the db package's runtime imports, so the step died on a
  // missing module before it asked its own question.
  'check:migration-ids',
  // Its own cases, in the shape the order check's took: a fixtures tree in a temporary directory,
  // the script run against it with --root, node built-ins only.
  'check:migration-ids:test',
  // Migrations are numbered by hand on separate branches, so two open PRs can claim the same number
  // and no single PR's CI can see it (#3796). The script reads every open PR from the API, so it
  // needs GITHUB_TOKEN and refuses without one rather than passing quietly, locally too: that is a
  // COULD-NOT-RUN row, not a clean pass. It fails on a collision that could land; a draft-only
  // collision is printed and passes, because a draft cannot merge and `ready_for_review` re-runs CI.
  'check:migration-collisions',
  'check:platform-mobile',
  'check:merge-reverts',
  'check:jsx-scope',
  'check:motion-numbers',
  'check:render-manifest',
  // A lane that vendors a component writes docs/motion/vendored/<lane>.json; this fails on the same
  // component in two fragments, the same path in two fragments, or a row whose hash is not the file.
  'check:vendored',
  'check:vendored:test',
  // Wired from the orphan list. Each was run once and printed a real verdict before it was added.
  'check:assets',
  // The regeneration half of the same manifest. check:assets judges whether credits.json is true;
  // this builds what the generator would write and fails on the difference, so a rebrand or a
  // dependency bump cannot leave the hashes stale behind a person remembering `--write` - 61 rows
  // were stale after the rebrand for exactly that reason. It also fails on the notices entry count
  // that check:assets only warns about, and on a row the writer would add or drop.
  'check:assets-fresh',
  'check:baseline-quantity',
  'check:conflict-markers',
  'test:conflict-markers',
  'check:hardcoded-white',
  'test:hardcoded-white',
  // The same class lists, asked the question the gate above answers with a shade: white ink on a
  // fill, as a measured ratio in both palettes. `bg-amber-600 text-white` was a "solid surface" to
  // the shade proxy at 3.20:1, and 37 sites shipped that way with every gate green.
  'check:ink-on-fill',
  'test:ink-on-fill',
  'test:shot-manifest',
  'check:copy-literals',
  'check:percent-signs',
  'check:source-literals',
  // A root-absolute URL written in the app's own source has to name a file under apps/web/public.
  // /icons/icon-192.png survived at three call sites while ten others used /icon-192.png, and
  // nothing failed: a string literal is never resolved by the bundler, and a 404 on a notification
  // icon is a blank square rather than an error. Literals only - a built path is invisible to it -
  // and a URL a route serves instead of public/ needs an entry in scripts/asset-paths-allow.json.
  'check:asset-paths',
  'check:asset-paths:test',
  'check:transactions-immediate',
  'check:ui-strings',
  'check:deps',
  'check:hub-registry',
  'check:motion',
  // The load-failure adoption ratchet (#3953): a surface that builds its own notice out of
  // loadFailureText instead of rendering <LoadFailure>. Its baseline only shrinks.
  'check:load-failure',
  'check:motion-map',
  'check:perf',
  // The eager-reach budget's own unit case. #4968 added the gate as a runner step and its case
  // with no membership in either list, so a build never ran the case and the guard in
  // run-checks.test.mjs was red on main for it. It passes: one case, exit 0.
  'test:perf-budget',
  'check:plural',
  'check:plural:test',
  // The coverage instrument shipped with its own test and no gate: `check:plural-coverage` was in
  // neither this list nor NOT_IN_RUNNER, and no npm script ran it, so an exemption that no longer
  // described its string could not fail a build (#6311). It runs --strict against a baseline the
  // instrument writes itself, because the allowlist held far more stale exemptions than a wall could
  // pass, and a gate that cannot pass is one nobody can keep green. The ratchet fails a stale
  // exemption the baseline does not record and prints the ones that have cleared, so the number it
  // names can only fall.
  'check:plural-coverage',
  'check:glossary',
  'check:glossary:test',
  // check:plural-calls and its test existed, passed, and were in no list: not a runner step, and
  // not in NOT_IN_RUNNER with a reason, so the guard in run-checks.test.mjs was red on main and
  // named them one at a time. The check is a gate - it fails when a formatted string reaches a
  // plural argument - so both belong here rather than in the stated-exception list.
  'check:plural-calls',
  'check:plural-calls:test',
  // The sibling guard: the catalog is the only source of plural copy, as ROUTE_CAPABILITIES is the
  // only source of a route's capability name.
  'check:hardcoded-plurals',
  'check:hardcoded-plurals:test',
  // A test file that no vitest config collects never runs and never enters a count, so every gate
  // stays green over work it claims to cover (#6770). check-test-collection asks the runner which
  // files it selected and check-test-hygiene compares the tree's size against a baseline; neither
  // can see a file no include matches. This asks each package's own runner and holds the answer
  // against the tree. It spawns vitest per package, so it belongs here and not in check:tooling.
  'check:uncollected-tests',
  // The other end of the same question: a workspace whose `test` script is bare `vitest run`
  // reports the files it reached and never the files its config selects, so its green says nothing
  // about the ones it missed. Six workspaces ran that way, 600 test files between them (#7094);
  // apps/web and packages/core already went through the collection wrapper. This reads ten
  // package.json files and each workspace's own config, so it costs nothing to run on a landing.
  'check:suite-wiring',
  'check:suite-wiring:test',
  'check:hooks',
  'check:hooks:test',
  'check:route-handlers',
  'check:spec-map',
  'check:tooling',
  // The small-box typecheck. The whole-program typecheck cannot run on a 2 GB lane box - the native
  // compiler is killed at ~1.86 GB - and this is the path that can: the closure of what changed,
  // one program per file. It is a member so that it runs and is seen, and it exits 2 when the
  // compiler is killed: that is this repo's "could not run", which the runner reports as
  // COULD-NOT-RUN once it learns exit 2, and as FAIL before that. Either way a kill is never a pass.
  'typecheck:changed',
  // Guards the list above: a test file under scripts/ that no script or workflow step runs
  // is not coverage. Ten of the thirteen #3224 found are members now, two carry a reason there.
  // An extensionless import of a file whose extension no resolver tries by default is how one
  // rename (#4531, lane-loaders .ts -> .mjs) took out four instruments in a day, each reporting
  // "Could not resolve" from inside a build it could not explain.
  'check:extensionless-imports',
  // Its own test, so the gate's failing case is a regression test and not a one-off run: a
  // planted .mjs-only target has to fail with the finding, and this tree has to pass.
  'check:extensionless-imports:test',
  // The bundle budget had a unit test in check:tooling and no runner entry, so the thing the test
  // tested was never run: a route or bundle regression it exists to catch was invisible to every
  // automated surface (#6290). It exits 2 when the build produced no app-build-manifest, which the
  // runner reports as COULD-NOT-RUN - never as a pass for a measurement that did not happen.
  'check:bundle-budget',
  // Its script form once died on an extensionless import (#6292) and nothing ran it as a check. It
  // runs now, and this entry is the census form: catalog keys, key-shaped literals and the ratcheted
  // occurrences, exit 0. The --strict form fails on the 212 occurrences above the baseline in
  // scripts/i18n-keys-baseline.json, so it is not in the runner - a gate that cannot pass is one
  // nobody can keep green. Work the count down, then put --strict back.
  'check:i18n-keys',
  // land-ready refuses a landing whose tree is wrong, and its own cases had no runner entry: the file
  // was named by no script and no workflow step, which is the defect check:unrun-tests exists to find
  // and which it reported on main until this entry. The gate itself runs from scripts/land.mjs, not
  // from this list; this is its cases.
  'check:land-ready:test',
  'check:unrun-tests',
  // The CI planner and the changed-file helper each shipped a test that nothing ran. Both pass in
  // under two seconds together, so they are members rather than a stated exception.
  'ci:changes:test',
  'verify:changed:test',
  'check:translators',
  // The gate's own test (scripts/check-translator-construction.test.mjs), which existed but nothing
  // ran: a check with no test in the runner can stop checking, and this one's file was written
  // without a script or a step pointing at it.
  'check:translators:test',
  // A component whose only appearance in the suite is a stub that cannot render it is a component
  // nothing exercises, which is how FormFieldsEditor and FormSettingsPanel stayed dead on mount
  // (#3826). The gate reports the component, not the stub, because isolating a page from a heavy
  // child is legitimate and the suite does it fifty times; the baseline carries a reason per entry.
  'check:component-mocks',
  'check:component-mocks:test',
  'check:unused',
  'check:wiring',
  'check:client-graph:test',
  'check:merge-reverts:test',
  // The generated key-route table (scripts/gen-key-route-policy.mjs) already says which route methods
  // answer an API key on identity alone, and its test keeps the table current - but nothing failed
  // when the number in that bucket grew, because a description is not a bound. This step counts the
  // mutating methods in the bucket and fails when the count rises above the baseline; its own test
  // plants an identity-only POST and proves the gate names it rather than passing.
  'check:key-routes',
  'check:key-routes:test',
  'check:row-scope',
  'check:row-scope:test',
  'check:body-row-scope',
  'check:body-row-scope:test',
  // Whether a route that binds a capability actually reaches a capability check and a write. The
  // key-route policy says which capability a route asks for and nothing about the handler behind
  // it. Declared in package.json with no runner entry, so no build ran it; it was also red on main
  // when it was placed - one no-write row (POST /api/curriculum/learner-export) was stale, the scan
  // now reaches a write for that route and calls it gated - so the row went with the wiring. Bare
  // node, about 3 s.
  'check:mutating-route-capability',
  'check:mutating-route-capability:test',
  // Ten px font sizes sat in four files and nothing failed, because this gate existed and nothing
  // ran it: no npm script, no member, no CI step. It refuses a font size in apps/web that ignores
  // the reader's text-size setting, which works by changing <html>'s font-size, so a `text-[11px]`
  // is frozen against a setting the reader chose. The step class lives in globals.css's @theme
  // block (text-7 ... text-13); its own self-test plants a px size and proves the gate names it.
  'check:text-scale',
  'check:text-scale:test',
  // Three gates that existed, ran clean at main 901968fc7, and were invoked by nothing: an undecoded
  // character reference in copy (1660 files), a call site passing a prop its component does not
  // declare (12756 files, 1482 components), and the zod door rows (113 of them). The last is also the
  // inner half of check-pr-doors, which nothing runs either - so the door chain is dead end to end
  // and this step is the half that works on its own.
  'check:jsx-entities',
  'check:prop-names',
  'check:zod-doors',
  // Seven test files under `scripts/` had no route: five had no `:test` script at all, and the two
  // i18n pairs were named only by a package.json script no step and no workflow runs - a name, not
  // a run, which is the state check:unrun-tests exists to fail (#3224). Each was run green before
  // it was wired: 6, 10, 2, 8 and 5 cases in the first five, 6 and 6 in the pair.
  'check:branch-base:test',
  'check:gen-app-icons:test',
  'check:i18n-coverage:test',
  'check:i18n-duplicate-keys:test',
  'check:i18n-keys:test',
  'check:plural-coverage:test',
  'check:preview-entries:test',
  // A gate for gates that contradict each other, as a ratchet: the pairs that can collide are
  // recorded in scripts/cross-gate-pairs.json with a witness, and the collisions that exist today are
  // seeded in scripts/cross-gate-baseline.json with the issue that owns them. A new collision fails,
  // a seeded one that stops reproducing fails, and a record whose rule text has moved fails as drift.
  // It is green on main: the pair that was live there was retired when 8455ab3f1 removed the rule that
  // asked for lang="en", and the other collision was a duplicate import in ExamResultView.tsx.
  'check:cross-gate-pairs',
  'check:cross-gate-pairs:test',
  // A branch that moves a surface has to regenerate the subsets under it in the same PR. This gate
  // existed and was invoked by nothing - no npm script, no member - so the rule was enforced by
  // nobody. It resolves the base itself now (the merge base with origin/main, then main, the way
  // check:copy-literals resolves its own), and a generator that dies without naming a stale subset
  // is exit 2 rather than the 'every subset is current' it used to print.
  'check:surface-subsets',
  // A member seat is one line from the guard (`allowMember: true`), and nothing in the suite noticed
  // when a route took it: this check existed, its cases were in check:tooling, and no npm step and no
  // workflow ran the check itself. It stayed dark through `3c7a1f7e3`, which converted 71 handlers
  // and left 60 routes member-serving that no row described - including one baseline row for a route
  // that had stopped serving members, which certifies the opposite of the truth. It reads the tree
  // and the committed baseline, needs node and nothing else.
  //
  // Current state, measured at d277f6565: the gate exits 1 with 22 problems, and all 22 are the
  // baseline disagreeing with the tree rather than the tree being wrong. Four routes carrying
  // `allowMember: true` landed after the baseline was written and have no row -
  // `billing/standing-discount` (`d75b10eca`, 13:43) and `cards/[id]/forget`, `cards/[id]/schedule-undo`,
  // `cards/[id]/set-due` (`2118cb040`, 13:47). One row says member-serving about a route whose guard no
  // longer does (`/api/billing/quotes`). Seventeen rows are nav mismatches the tree has since fixed.
  // A `--write` regeneration covers all 22; a hand edit would be undone by the next `--write`, and the
  // four new rows need the two-member case docs/design/member-seats.md asks for. All 22 are listed
  // in #8288.
  'check:seat-surface',
  // The tree has to build. This runs the same in-memory esbuild bundle as the landing gate
  // (check-land-ready.mjs section 1b): the hub worker's whole import graph, every handler module,
  // writing nothing, about eight seconds, no cache and no network. It is a member so the tree's
  // ability to build is named on every run of this runner, not only at the door.
  'check:build',
]

/** Not run on every push: needs a real `next build` and more memory than a small box has. */
export const BUILD = ['web:tauri']

export const GROUPS = { members: MEMBERS, build: BUILD }

/**
 * Which steps an invocation runs. A member named positionally selects it, because that is what
 * everyone types and what this wrapper used to ignore: `node scripts/run-checks.mjs check:parses`
 * ran all 134 steps, and in a call that caps at 120 seconds that reads as a mystery rather than a
 * defect. A name that is not in the group is refused rather than dropped, so a typo cannot run the
 * whole sweep either.
 */
export function selectSteps(args, group = 'members') {
  const members = GROUPS[group] ?? []
  const takesValue = new Set(['--root', '--json', '--group', '--only'])
  const positional = args.filter((a, i) => !a.startsWith('-') && !takesValue.has(args[i - 1]))
  const onlyIndex = args.indexOf('--only')
  const only = onlyIndex >= 0 ? (args[onlyIndex + 1] ?? '').split(',').filter(Boolean) : []
  const requested = [...positional, ...only]
  if (!requested.length) return members
  const unknown = requested.filter((name) => !members.includes(name))
  if (unknown.length) {
    throw new Error(`unknown step ${unknown.join(', ')}; --list prints the ${group} group`)
  }
  return members.filter((name) => requested.includes(name))
}

/**
 * check:/test: scripts deliberately outside both groups, with the reason. A guard test fails when
 * a script is in neither list, so a new check cannot be added and forgotten.
 */
export const NOT_IN_RUNNER = {
  'check:branch-base':
    "a pre-PR check by design, and AGENTS.md tells a lane to run it before opening one: it refuses a branch that is behind origin/main, and in CI that is the normal state of every branch whose base has moved since it was cut, so a step here would redden most pull requests for a condition nobody can keep at zero. The branch-versus-main question CI can answer is check:stale-deletions, which runs in the `added` job of pr-checks.yml",
  'check:land-ready':
    'runs on the tree a landing is about to push, from scripts/land.mjs, so it has no runner membership: a runner would check main after the landing, which is a different tree, and the checks it makes reach main through the landing itself',
  'check:identity':
    "checks the identity a clone would commit as, which is meaningless on a CI runner whose identity is a bot; the hooks run it locally as a fast path and pr-checks.yml runs it in range mode over a pull request's own commits, which is the coverage",
  'write:ui-strings':
    'writes the hardcoded-copy baseline and refuses to run on anything but main; a writer, never a check',
  check:
    'local alias: typecheck, lint, check:members, test:dom, test. Every check in it is a runner step or a separate CI job',
  'check:ci': 'alias: check:members then test:dom',
  'check:members': 'is the runner itself',
  'check:export': 'is the runner, build group',
  'check:i18n': 'human-facing chain of the three i18n steps the runner runs separately',
  test: 'every workspace unit suite; its own CI job (ci.yml and release-ci.yml unit)',
  'test:dom': 'its own CI job (ci.yml dom)',
  'test:e2e': 'its own CI job (release-ci.yml e2e)',
  'test:ui': 'its own CI job (release-ci.yml ui)',
  'check:tooling:sharded':
    'the same file list as check:tooling, in shards, because the whole list is about two minutes on a one-CPU box and a tool call caps at 120s (#5012). check:tooling is the runner member; this is the lane-box form of the same files, and it prints the shard boundaries and ANDs the exit codes so a shard that did not run cannot pass',
  'check:schema-migration-parity':
    'reports and baselines, deliberately not a runner member: it compares the nullability the schema declares with the nullability an ALTER TABLE ADD COLUMN gives the same column, and the class is empty at the sha it landed at (49 added columns, all 49 agreeing, no baseline file needed). It exits 1 only on a disagreement, so wiring it into MEMBERS is one line here and one there whenever the merger wants it gating a landing',
  'test:vendor-sqlite-wasm': 'native build tooling test, not a repo guard',
  'test:update-manifest': 'native build tooling test, not a repo guard',
  'check:merged-content':
    'needs a GitHub token and a schedule: it reads the newest merged pull requests over the API (--token-file) and asks whether the lines they added are on main. No automated workflow in this tree has both - nightly.yml is manual-only on purpose ("releases are built on request") and ci.yml runs per push on one commit, not an audit of what already merged. Its home is a scheduled audit workflow, which is an owner decision rather than a workflow edit. Tracked in #8054',
}

const NO_TOOL_OUTPUT = /command not found|: not found|spawn \S+ ENOENT/
const MISSING_UNDER_NODE_MODULES =
  /(?:ERR_MODULE_NOT_FOUND|Cannot find module|Cannot find package|MODULE_NOT_FOUND)[^\n]*node_modules/
const NO_START_OUTPUT =
  /ERR_MODULE_NOT_FOUND|Cannot find module|Cannot find package|MODULE_NOT_FOUND|ERR_PACKAGE_PATH_NOT_EXPORTED|ERR_UNSUPPORTED_DIR_IMPORT|Script not found|Missing script/
/**
 * Proof the step ran its own code: a TAP plan line (`1..18`) or its summary (`# tests 18`). The step
 * prints those itself, before any assertion result, so their presence outranks a module-error string
 * that arrived inside a failure message (#6238).
 */
const RAN_TO_A_SUMMARY = /^\s*1\.\.\d+\s*$|^\s*# tests \d+\s*$/m

/** Pure: decide the state of a finished step. */
export function classify({ spawnError, exitCode, timedOut, output }) {
  if (spawnError) return spawnError.code === 'ENOENT' ? 'NO-TOOL' : 'NO-START'
  // A step killed by CHECK_STEP_TIMEOUT_MS did not fail: it was not allowed to finish. Its log holds
  // only what it printed before the kill, so calling it FAIL reports a red the step never earned -
  // the same defect as a green that never ran. Exit 2 below is the repo's own "could not run"
  // convention, and a timeout belongs in that bucket.
  if (timedOut) return 'COULD-NOT-RUN'
  if (exitCode === 0) return 'pass'
  if (exitCode === 127 || NO_TOOL_OUTPUT.test(output)) return 'NO-TOOL'
  if (exitCode === 126) return 'NO-START'
  // A dependency that is not installed is a missing tool, not a failing check. In a fresh worktree
  // with no node_modules a test prints assertion failures for modules it never loaded, and because
  // the step did reach a TAP summary the rule below would call that FAIL. The path in the error is
  // what tells this apart from a genuinely broken import (#6238): a repo path does not name
  // node_modules.
  if (MISSING_UNDER_NODE_MODULES.test(output)) return 'NO-TOOL'
  // The pattern is another program's text quoted into ours, so it decides only when the step also
  // shows no sign of having run: a test summary means the step started, and whatever its output
  // quotes, its verdict is FAIL. Without the second condition a gate that reports a broken import
  // read as "the npm script is missing", which tells the reader the gate is broken when the truth
  // is that main is (#6238).
  if (NO_START_OUTPUT.test(output) && !RAN_TO_A_SUMMARY.test(output)) return 'NO-START'
  // Exit 2 is the repo's own convention for "this check could not run": check-merge-reverts with
  // no merge base, check-client-graph with a missing entry, check-migration-collisions without a
  // token, check-wiring and spec-map when their own controls fail. Reporting that as FAIL says a
  // gate failed when nothing was checked - the same defect as a preflight that fails on a tool the
  // runner does not need. It is not a pass either: the run still exits 1 and the table says which.
  if (exitCode === 2) return 'COULD-NOT-RUN'
  return 'FAIL'
}

/** Tools the steps invoke. `bin` entries are looked up in node_modules/.bin, the rest on PATH. */
export const TOOLS = [
  { name: 'bun', args: ['--version'], why: 'package manager; several steps run `bun run`' },
  { name: 'node', args: ['--version'], why: 'runs every .mjs check' },
  {
    name: 'git',
    args: ['--version'],
    why: 'callers, copy-literals and merge-reverts read history',
  },
  { bin: 'tsx', why: 'the .ts and some .mjs checks run through tsx' },
  { bin: 'knip', why: 'check:unused, check:wiring' },
  { bin: 'depcruise', why: 'check:deps' },
  { bin: 'vitest', why: 'honest-refusal and anonymous-refusal sweeps (apps/web)', dir: 'apps/web' },
]

/** Names of the tools that are not present. Pure given `has`. */
export function missingTools(tools, has) {
  return tools.filter((t) => !has(t)).map((t) => t.name ?? t.bin)
}

/**
 * The tools the preflight requires, given the runner that will actually run the steps.
 *
 * `pickRunner` already asks the box which package manager it has and falls back to `npm run`, so a
 * missing bun is not a fact about the run - it is a fact about the steps that call bun themselves,
 * and each of those reports NO-TOOL on its own line. Requiring bun anyway made a fully green board
 * exit 1, which is worse than a missing tool: a verdict that says failure when everything passed
 * teaches everyone to ignore the verdict. So the preflight asks the same question the runner asked
 * - which package manager will run these steps - instead of asking a different one. Pure.
 */
export function requiredTools(runner, tools = TOOLS) {
  const bunRuns = runner[0] === 'bun'
  const required = tools.filter((t) => (t.name === 'bun' ? bunRuns : true))
  if (!bunRuns && !required.some((t) => t.name === 'npm'))
    required.push({
      name: 'npm',
      args: ['--version'],
      why: 'the runner: bun is absent, so every step runs through `npm run`',
    })
  return required
}

/**
 * A failing step's output, ordered so the finding comes first: the lines that say what went wrong,
 * then the report lines around them. Pure.
 */
export function informative(output) {
  const lines = output.split('\n').filter((l) => l.trim() !== '' && !/^\$ /.test(l))
  // The runner's own `error: script "check:x" exited with code 1` is not a finding: the table above
  // already says the step failed. Counting it as the reason hid nine real findings behind one
  // useless line - check:members reported eleven FAILs on 2026-12-05 and named a finding for two.
  const runnerNoise = /^error: script "?[\w:.-]+"? exited with code \d+$/
  const kept = lines.filter((l) => !runnerNoise.test(l.trim()))
  // Prefer the lines that say what went wrong over a run of report lines before them.
  const bad = kept.filter((l) => /\bFAIL\b|\bERROR\b|Error|not ok|error:|not found/.test(l))
  // A verdict line ("FAIL 1 finding(s) are not in the baseline") is not the finding: the finding is
  // the line the check printed about it. Keep the verdict first, then the lines around it, so a
  // reader gets both the count and the thing counted.
  const pick = bad.length ? [...bad, ...kept.filter((l) => !bad.includes(l))] : kept
  // A step that printed nothing must say so: an empty list under a FAIL reads as no reason at all.
  return pick.length === 0 ? ['(the step printed nothing before it exited)'] : pick
}

export function firstLines(output, n = 8) {
  const pick = informative(output)
  // A finding is printed at the top (a list of offending files) or at the end (a count). Show both
  // ends rather than the first n lines of one of them.
  if (pick.length <= n) return pick
  const omitted = pick.length - (n - 1)
  return [...pick.slice(0, n - 3), `... ${omitted} more lines ...`, ...pick.slice(-2)]
}

/**
 * The whole finding of a failing step, up to `limit` lines.
 *
 * The log is the only record a red check is read from: the runner keeps the full text under
 * `check-runs` in a temp directory that dies with the job. `firstLines` kept eight, which on
 * 2026-12-05 named two of check:unused's fifteen findings and replaced the other thirteen with
 * "... 13 more lines ..." - they were not written anywhere a person could read them, and the
 * check could not be fixed without re-running it. The cap stays so one pathological check cannot
 * fill the log; past it the artifact carries the rest, and the line says so.
 */
export function findingLines(output, limit = 200) {
  const pick = informative(output)
  if (pick.length <= limit) return pick
  return [
    ...pick.slice(0, limit),
    `... ${pick.length - limit} more lines - the whole step output is in the repo-checks-logs artifact`,
  ]
}

function hasTool(root, t) {
  if (t.bin) {
    return [
      join(root, 'node_modules', '.bin', t.bin),
      join(root, t.dir ?? '.', 'node_modules', '.bin', t.bin),
    ].some((p) => existsSync(p))
  }
  return spawnSync(t.name, t.args, { encoding: 'utf8' }).status === 0
}

function pickRunner() {
  const bun = spawnSync('bun', ['--version'], { encoding: 'utf8' })
  return bun.status === 0 ? ['bun', ['run']] : ['npm', ['run', '--silent']]
}

function runStep(runner, name, root, timeoutMs, logDir) {
  return new Promise((done) => {
    const started = Date.now()
    let output = ''
    let timedOut = false
    let spawnError = null
    const child = spawn(runner[0], [...runner[1], name], { cwd: root, env: process.env })
    const timer = setTimeout(() => {
      timedOut = true
      child.kill('SIGKILL')
    }, timeoutMs)
    child.stdout.on('data', (d) => (output += d))
    child.stderr.on('data', (d) => (output += d))
    child.on('error', (e) => {
      spawnError = e
      output += `${e.message}\n`
    })
    child.on('close', (code) => {
      clearTimeout(timer)
      const ms = Date.now() - started
      // A killed step's log otherwise holds only the advisory lines it printed before the kill, so
      // the first line says what happened rather than leaving the reader to infer it from a blank
      // exit code.
      if (timedOut) {
        output = `killed after ${(ms / 1000).toFixed(1)}s by CHECK_STEP_TIMEOUT_MS (${timeoutMs}ms)\n${output}`
      }
      const state = classify({ spawnError, exitCode: code, timedOut, output })
      writeFileSync(join(logDir, `${name.replace(/[^\w.-]/g, '_')}.log`), output)
      done({ name, state, exitCode: code, ms, head: firstLines(output), output })
    })
  })
}

export function renderTable(results) {
  const w = Math.max(4, ...results.map((r) => r.name.length))
  const sw = Math.max(8, ...results.map((r) => r.state.length))
  const rows = results.map(
    (r) =>
      `${r.name.padEnd(w)}  ${r.state.padEnd(sw)}  ${String(r.exitCode ?? '-').padStart(4)}  ${(r.ms / 1000).toFixed(1).padStart(7)}s`,
  )
  const count = (s) => results.filter((r) => r.state === s).length
  const total = results.reduce((a, r) => a + r.ms, 0) / 1000
  return [
    `${'step'.padEnd(w)}  ${'state'.padEnd(sw)}  ${'exit'.padStart(4)}  ${'time'.padStart(8)}`,
    ...rows,
    '',
    `${results.length} steps: ${count('pass')} pass, ${count('FAIL')} FAIL, ${count('COULD-NOT-RUN')} COULD-NOT-RUN, ${count('NO-START')} NO-START, ${count('NO-TOOL')} NO-TOOL, ${total.toFixed(0)}s total`,
  ].join('\n')
}

async function main() {
  const args = process.argv.slice(2)
  const opt = (flag) => {
    const i = args.indexOf(flag)
    return i >= 0 ? args[i + 1] : undefined
  }
  const root = opt('--root')
    ? resolve(opt('--root'))
    : resolve(dirname(fileURLToPath(import.meta.url)), '..')
  const jsonPath = opt('--json') ?? process.env.CHECK_JSON
  const group = opt('--group') ?? 'members'
  if (!GROUPS[group]) {
    console.error(`unknown group ${group}; groups: ${Object.keys(GROUPS).join(', ')}`)
    process.exit(2)
  }
  let steps
  try {
    steps = selectSteps(args, group)
  } catch (err) {
    console.error(err.message)
    process.exit(2)
  }
  if (args.includes('--list')) {
    console.log(steps.join('\n'))
    return
  }
  const scripts = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).scripts ?? {}
  const logDir = process.env.CHECK_LOG_DIR ?? join(tmpdir(), 'check-runs')
  mkdirSync(logDir, { recursive: true })
  const timeoutMs = Number(process.env.CHECK_STEP_TIMEOUT_MS ?? 1_200_000)
  const runner = pickRunner()
  const required = requiredTools(runner)
  const missing = missingTools(required, (tool) => hasTool(root, tool))
  if (missing.length) {
    const why = required
      .filter((x) => missing.includes(x.name ?? x.bin))
      .map((x) => `${x.name ?? x.bin} (${x.why})`)
    console.log(`PREFLIGHT: tools missing: ${missing.join(', ')}\n  ${why.join('\n  ')}`)
  } else
    console.log(
      `PREFLIGHT: all ${required.length} tools present (${required.map((x) => x.name ?? x.bin).join(', ')})`,
    )
  // A tool the runner does not need is not a preflight failure, but its absence is not nothing:
  // the steps that call it themselves report NO-TOOL, so name them rather than let the table
  // explain it on its own.
  const optional = missingTools(
    TOOLS.filter((t) => !required.includes(t)),
    (tool) => hasTool(root, tool),
  )
  if (optional.length) {
    const callers = steps.filter((n) => /\bbun\b/.test(scripts[n] ?? ''))
    console.log(
      `PREFLIGHT: not needed by the ${runner[0]} runner: ${optional.join(', ')}` +
        (callers.length ? ` - steps that call it themselves: ${callers.join(', ')}` : ''),
    )
  }
  const results = []
  for (const name of steps) {
    if (!scripts[name]) {
      const r = {
        name,
        state: 'NO-START',
        exitCode: null,
        ms: 0,
        head: ['no such npm script in package.json'],
      }
      results.push(r)
      console.log(`[${results.length}/${steps.length}] ${name}: NO-START (no such npm script)`)
      continue
    }
    const r = await runStep(runner, name, root, timeoutMs, logDir)
    results.push(r)
    console.log(
      `[${results.length}/${steps.length}] ${name}: ${r.state} (${(r.ms / 1000).toFixed(1)}s)`,
    )
  }
  const bad = results.filter((r) => r.state !== 'pass')
  if (missing.length) console.log(`\nPREFLIGHT FAILED, tools missing: ${missing.join(', ')}`)
  console.log(`\n${renderTable(results)}`)
  for (const r of bad) {
    console.log(`\n--- ${r.state}: ${r.name} (exit ${r.exitCode ?? '-'}), full output in ${logDir}`)
    for (const l of findingLines(r.output ?? r.head.join('\n')))
      console.log(`    ${l.slice(0, 400)}`)
  }
  if (process.env.GITHUB_STEP_SUMMARY) {
    appendFileSync(
      process.env.GITHUB_STEP_SUMMARY,
      `### Repo checks (${group})\n\n${missing.length ? `**Preflight: tools missing: ${missing.join(', ')}**\n\n` : ''}\`\`\`\n${renderTable(results)}\n\`\`\`\n`,
    )
  }
  // The per-check verdicts, for the gate that compares this run with the base commit. Written even
  // when steps are red: the reds are what the comparison is for.
  if (jsonPath) {
    writeFileSync(
      resolve(jsonPath),
      `${JSON.stringify(
        {
          group,
          root,
          missing,
          results: results.map(({ name, state, exitCode, ms }) => ({ name, state, exitCode, ms })),
        },
        null,
        2,
      )}\n`,
    )
  }
  process.exit(bad.length || missing.length ? 1 : 0)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main()
