/**
 * Subpath shim, the same one every directory module in this package carries (`courses.ts`,
 * `blocks.ts`, `pages.ts`): the package's `./*` export maps to `src/*.ts`, so a directory is
 * reachable as `@learning-hub/core/discussion` only through a file with that name. The discussion
 * lane added the modules and this file was missing, which is why nothing outside `packages/core`
 * could import the rules.
 */
export * from './discussion/index'
