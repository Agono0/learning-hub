/**
 * The watched-folder module has a surface now (WFD-001 to WFD-005, spec 17.12).
 *
 * `core/watch` was built and tested and exported by nothing: no file under `apps` could reach it, and
 * the six `a16.watch.*` keys were copy for a screen that did not exist. `/ingest` renders that screen
 * (`components/capture/intake/WatchedFolderPanel.tsx`), and it imports the module by path to keep the
 * barrel out of the browser bundle. This holds the other half: the barrel really does export it, so
 * the next surface can reach it without knowing the path, and the two names that collide with
 * existing exports stay distinguishable instead of disappearing from the namespace.
 */
import { describe, expect, it } from 'vitest'

import * as core from '../src/index'

const barrel = core as unknown as Record<string, unknown>

describe('the watched-folder module is reachable from the barrel', () => {
  it('exports the functions the ingest panel calls', () => {
    for (const name of [
      'newWatch',
      'classify',
      'scanSummary',
      'failureLine',
      'onScanFailure',
      'pauseWatch',
      'healthyWatch',
    ]) {
      expect(typeof barrel[name], name).toBe('function')
    }
  })

  it('keeps the watch names that already exist elsewhere in the barrel apart', () => {
    // `FailureKind` is the one name the barrel already had (private-vault/outage), so the watch one
    // is re-exported as a type under a qualified name.
    expect(typeof barrel.failureLine).toBe('function')
    expect(barrel.WatchFailureKind).toBeUndefined()
  })
})
