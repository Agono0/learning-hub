/**
 * The page side of PWS-003: reading a waiting service worker off a live
 * registration and asking it to take over.
 *
 * The decision itself is `packages/core/src/platform/sw-update.ts`. This module
 * only touches the browser objects that decision cannot know about, so the
 * component above it can stay a render.
 */

import { skipWaitingMessage, type SwState } from '@learning-hub/core/platform/sw-update'

/** The parts of a ServiceWorkerRegistration this page uses. */
export interface SwRegistrationLike {
  waiting: SwWorkerLike | null
  active?: SwWorkerLike | null
  installing?: SwWorkerLike | null
  addEventListener?(type: 'updatefound', listener: () => void): void
  removeEventListener?(type: 'updatefound', listener: () => void): void
}

/** The parts of a ServiceWorker this page uses. */
export interface SwWorkerLike {
  state?: string
  postMessage(message: unknown): void
}

/** What the page knows about the worker, in the shape the core decision takes. */
export function readSwState(reg: SwRegistrationLike | null | undefined): SwState {
  if (!reg) return { waiting: false }
  return { waiting: Boolean(reg.waiting) }
}

/**
 * Ask the waiting worker to activate. The page reloads on `controllerchange`,
 * not here: reloading before the new worker controls the page would hand the
 * reader the old bundle again. Returns false when there is nothing to ask.
 */
export function requestTakeover(worker: SwWorkerLike | null | undefined): boolean {
  if (!worker) return false
  worker.postMessage(skipWaitingMessage())
  return true
}
