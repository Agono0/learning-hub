/**
 * The automation and webhook runtime, re-exported for the headless server (lane L7).
 *
 * The runtime itself moved to `packages/db/src/automation-runtime.ts` so the web host can start it
 * too: `apps/web` cannot import `@learning-hub/server`, and the bug was exactly that the web host
 * never started it. One thing did change for the call site: `setupAutomations` now takes the
 * delivery `Sender` as a required option instead of defaulting to `./delivery-sender`, so each host
 * passes the transport it pinned at boot and no host inherits another host's sender. `./index.ts`
 * passes `fetchSender`.
 */
export * from '@learning-hub/db/automation-runtime'
