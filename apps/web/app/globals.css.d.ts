/**
 * `./globals.css` resolves to this file.
 *
 * The web typecheck runs as six disjoint partitions (scripts/typecheck-web.sh, and
 * scripts/project-partition-tsc.sh deals the project's own file list into six programs). An ambient
 * `declare module '*.css'` only applies to the program that contains it: the declaration landed in
 * one bucket, `app/global-error.tsx` in another, and that bucket still reported TS2882. A
 * declaration resolved through the import travels with the file that imports it instead, because
 * `./globals.css` resolves to `globals.css.d.ts` beside it.
 *
 * The body is empty on purpose: the import exists for its side effect (the bundler emits the CSS)
 * and nothing is imported from it, so there is nothing to type.
 */
export {}
