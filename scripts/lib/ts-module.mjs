/**
 * Import a TypeScript catalog from a plain `.mjs` check script.
 *
 * The catalogs are TypeScript, and the lane modules inside them import their siblings without an
 * extension (`./lanes/ar`), which node's resolver refuses. Under `tsx` that resolves; under plain
 * `node` a static import of the same module threw `ERR_MODULE_NOT_FOUND` out of node's internals
 * before the script's own code ran, so a lane saw a resolver stack and read it as its own mistake
 * (#6450: three lanes lost a measurement that way in one night).
 *
 * Two things happen here, in this order:
 *
 *   1. `./ts-extensionless.mjs` is registered, so an extensionless sibling resolves and the script
 *      runs under plain node as well as under tsx. This is the fix, not a message: eleven check and
 *      generator scripts read these catalogs, and each of them now starts under either runner.
 *   2. If a module still will not resolve - a real typo, a deleted lane, a directory import - the
 *      failure is named: the module, the file that asked for it, and the command that runs the
 *      script, then exit 2, the repo's code for "the check could not run". A gate that cannot start
 *      must not look like a gate that passed.
 */
import './ts-extensionless.mjs'

const RESOLUTION_FAILURES = new Set([
  'ERR_MODULE_NOT_FOUND',
  'ERR_UNSUPPORTED_DIR_IMPORT',
  'ERR_UNKNOWN_FILE_EXTENSION',
])

/**
 * @param {string} specifier the module, relative to the script calling this
 * @param {string} command the npm script name (`check:plural-forms`) or the script path
 * @param {string} base the caller's `import.meta.url`, so a relative specifier resolves from the
 *   script that asked rather than from this helper's own directory
 */
export async function loadTs(specifier, command, base) {
  try {
    return await import(new URL(specifier, base).href)
  } catch (error) {
    if (!RESOLUTION_FAILURES.has(error?.code)) throw error
    console.error(`${command}: could not start - ${error.message}`)
    console.error(
      `  ${command.includes(':') ? `run it through tsx:  npm run ${command}` : `run it through tsx:  npx tsx ${command}`}`,
    )
    process.exit(2)
  }
}
