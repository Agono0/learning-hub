# Lane box

What a lane box is missing, what it does instead, and the error text that tells you which case you
are in. One page. Commands and symptoms, no theory.

## Node

The repo asks for `node >= 24`. These boxes run node 22, and `npm ci` prints `EBADENGINE` for it.
Nothing here fails because of that: the install, eslint, `tsx`, vitest and the closure typecheck all
run on 22. Say which node you ran on when you report a result, so a reader knows what was verified
and what was assumed.

## Install

A plain `npm ci` is OOM-killed on these boxes part way through, with no useful message. Install
without scripts and without optional packages instead:

1. `npm ci --ignore-scripts --omit=optional --no-audit --no-fund`
   752 packages in about 19s (61s measured on a slower box). The tree is complete for lint, tests
   and typechecking.

2. **The optional packages include the native compiler.** Step 1 exits 0 and looks finished, and
   then the closure check dies with:

   ```
   Error: Unable to resolve @typescript/typescript-linux-x64. Either your platform is unsupported,
   or you are missing the package on disk.
       at getExePath (node_modules/typescript7/lib/getExePath.js:53:19)
   ```

   That is the next step, not a broken box:

   `npm i --no-save --ignore-scripts @typescript/typescript-linux-x64@7.0.2`

   About 7s, after which the closure runs.

3. Scripts that import `tsx` (`check-i18n-parity`, `i18n-coverage`, `check-i18n-keys-used`) also
   need `typescript` itself. If `npm i --no-save typescript` is killed like `npm ci` was, fetch the
   tarball straight into the tree:

   ```sh
   mkdir -p node_modules/typescript
   curl -sSL https://registry.npmjs.org/typescript/-/typescript-5.9.3.tgz \
     | tar xz -C node_modules/typescript --strip-components=1
   ```

## The symptom that is not a type error

```
error TS2318: Cannot find global type 'CallableFunction'.
error TS2552: Cannot find name 'Boolean'.
```

Those two together mean the install is incomplete, not that the code is wrong. Go back to Install.

## Closure typecheck

The whole `apps/web` program peaks near 1.7 GB and is killed on a 2 GB box, so typecheck the files
you changed and the closure they import:

```sh
node scripts/typecheck-closure.mjs --group <your changed files>
```

`--group` runs each file as its own program, which is what a set that mixes a component, a route
handler and a test needs; one shared program is how the peak comes back. A run that cannot resolve
`@learning-hub/*` reports COULD-NOT-RUN with exit 2 - that is the missing install, not your change.

Recorded peaks on these boxes: 983 MB for one web route handler, 1191 MB for five files,
1756 MB for `apps/web/src/server/handlers/ai/feynman/grade/route.ts`, which is killed here.

## GitHub

**Write quota.** GitHub answers a burst of PRs, comments and issues with
`403 You have exceeded a secondary rate limit ... temporarily blocked from content creation`. That
is a wait, not a failure to retry into: retrying immediately keeps the block alive. A push still
works while it is in force. Space the writes out and retry after a few minutes.

**Identity.** If the token a lane uses belongs to an account other than the repo owner, pushes
succeed and the commits carry the owner's name, but every PR, issue and comment the lane creates is
invisible to the owner and returns 404 for the owner's token. If a PR you opened 404s for someone
else, that is why.
