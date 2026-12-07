/**
 * Import a TypeScript module from a plain `.mjs` check script.
 *
 * These scripts read the TS catalogs, so they resolve only under a loader that understands `.ts` -
 * `tsx`, which every `check:` script that needs them already uses. Run the same file with plain
 * `node` and the resolver throws on the first catalog import, before any code in the script runs, so
 * the lane sees a stack trace out of node's internals and reads it as its own mistake (#6450: three
 * lanes lost a measurement that way in one night).
 *
 * A static import cannot be caught, so the catalog imports in these scripts go through here: under
 * `tsx` this is an ordinary import, and under plain `node` it is one sentence naming the command
 * that works and a could-not-run exit, which is the repo's own code for "the tool is missing".
 */
export async function loadTs(specifier, command) {
  try {
    return await import(specifier)
  } catch (error) {
    const code = error?.code
    if (
      code === 'ERR_MODULE_NOT_FOUND' ||
      code === 'ERR_UNSUPPORTED_DIR_IMPORT' ||
      code === 'ERR_UNKNOWN_FILE_EXTENSION'
    ) {
      console.error(
        `${command}: reads the TypeScript catalogs, which plain node cannot resolve (${code}).`,
      )
      console.error(`  run it through tsx:  npm run ${command}`)
      process.exit(2)
    }
    throw error
  }
}
