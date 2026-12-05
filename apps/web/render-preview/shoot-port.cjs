/**
 * Runs one preset of `shoot.mjs` from a `.cjs` entry point (RV-10).
 *
 * The 20 runners were each a copy of the last one, so a fix landed in one and not the others. They
 * are now one script (`shoot.mjs`) and one table of shots (`presets.mjs`); these `.cjs` files stay
 * because `RUN.md`, `docs/renders` and the wiring backlog name their paths. Extra flags
 * (`--out`, `--themes`, `--widths`) pass straight through.
 */
module.exports = function port(preset) {
  import('./shoot.mjs')
    .then((module) => module.main([...process.argv.slice(2), '--preset', preset]))
    .then((code) => process.exit(code))
    .catch((error) => {
      console.error(error instanceof Error ? error.message : error)
      process.exit(1)
    })
}
