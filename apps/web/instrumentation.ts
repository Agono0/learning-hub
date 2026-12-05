/**
 * Next calls `register()` once when the server process starts, which is the only hook this app has
 * for work that is not tied to a request. The deletion sweep is that work: a deletion runs at its
 * scheduled date, so it cannot wait for someone to open the settings screen (spec 22.17, REL-1905).
 *
 * Two guards, both about not doing this twice or in the wrong runtime:
 *
 *   - `NEXT_RUNTIME` is `nodejs` in the server process and `edge` elsewhere. Edge has no database
 *     client, so the sweep must not start there.
 *   - `LEARNING_HUB_DELETION_SWEEP=off` turns it off for a deployment that runs the sweep in the
 *     headless server instead, so two processes on one database do not both sweep.
 *
 * The sweep itself is core's order of operations, through `./src/server/deletion-sweep`.
 */
export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME && process.env.NEXT_RUNTIME !== 'nodejs') return
  if (process.env.LEARNING_HUB_DELETION_SWEEP === 'off') return
  const { startDeletionSweep } = await import('./src/server/deletion-sweep')
  startDeletionSweep()
}
