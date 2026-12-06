/**
 * The process-wide held-event queue (spec 26 LSYN-030).
 *
 * One per process, like the discovery service: a held event outlives one merge pass, so the queue
 * has to outlive it too. Tests build their own queue instead of reaching for this one.
 */
import { HeldEventQueue } from '@learning-hub/core/local-sync/held-events'

export const heldEventQueue = new HeldEventQueue()
