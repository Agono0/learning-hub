# Typechecking on a small box

`apps/web` typechecked as one program peaks around 1.7 GB. The boxes the lanes run on have 1 GB, so
`tsc -p apps/web/tsconfig.json --noEmit` and every partition of `scripts/typecheck-web.sh` die with
exit 137, and a lane that cannot typecheck ships type errors into a merge and finds them later, or
never.

A program built from a few changed files does fit. It still pulls their imports - about 2,600 files,
which is most of `packages/core` - and it typechecks in about seven seconds with the app's own
options, paths and jsx. That is a real typecheck, not a transpile: it names the file and the line.

```bash
node scripts/typecheck-closure.mjs apps/web/src/components/OperatorConsole.tsx
```

The script writes a `tsconfig` that extends `apps/web/tsconfig.json` with `skipLibCheck` and `files`
set to what you passed, and runs the native compiler on it. Nothing is added to the tree.

## The unit is the closure, not the file list

Group the files by what each one drags in, not into one program. A route handler under
`apps/web/src/server` imports `@learning-hub/db` and pulls the server and database closure on top of
the component tree; put one in the same program as a component and the program peaks again - one such
attempt was killed at 9.6 s.

```bash
node scripts/typecheck-closure.mjs --group \
  apps/web/src/components/pages/blocks/BlockEditor.tsx \
  apps/web/src/server/handlers/scaffolding/route.ts
```

`--group` runs each file as its own program. Components and their tests belong together; a server
handler, a `packages/core` module and a component are three programs.

## What it does not cover

Anything outside the closure. A type error in a file none of the given files import will not appear
here and still waits for CI. It answers "did I break the types I touched", not "is the tree
type-clean" - and it is worth saying which one a report is claiming.

It also found a real error that had been sitting on main unread, because nothing had compiled that
file's program in a while: `packages/core/src/curriculum/pedagogy.ts` had a `delete` on a required
property (TS2790). That is the class of defect this closes - not a defect in a feature, a defect in
the evidence.
