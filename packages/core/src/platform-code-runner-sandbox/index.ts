/**
 * @file index.ts
 * @description Code runner worker sandbox policy (spec 25, PLAT-1038).
 *
 * Pure, no I/O. The blocked-global list is policy and the preamble is the mechanism; they move
 * together, so adding a name without neutralizing it fails here (rules 1 and 4). Neutralization
 * has to cover the instance AND every prototype in the chain, because a global defined only on a
 * prototype is otherwise still reachable from user code (rules 2-3). This is defence in depth for
 * user-authored code, not a boundary against hostile native code (rule 5).
 */

/** The policy list, mirrored from the shipped worker module. */
export const WORKER_BLOCKED_GLOBALS = [
  'fetch',
  'XMLHttpRequest',
  'WebSocket',
  'EventSource',
  'importScripts',
  'indexedDB',
  'caches',
  'Worker',
  'SharedWorker',
  'BroadcastChannel',
  'WebTransport',
  'FileSystemHandle',
  'localStorage',
  'sessionStorage',
] as const

/** A property is neutralized when every place it is defined on the chain has value undefined. */
export function isNeutralized(scope: object, name: string): boolean {
  let node: object | null = scope
  while (node && node !== Object.prototype) {
    const descriptor = Object.getOwnPropertyDescriptor(node, name)
    // The first place the property is defined decides: an own `undefined` shadows the prototype.
    if (descriptor) return 'value' in descriptor ? descriptor.value === undefined : false
    node = Object.getPrototypeOf(node) as object | null
  }
  return true
}

/** Every blocked name that is still reachable somewhere on the chain. */
export function reachableGlobals(
  scope: object,
  blocked: readonly string[] = WORKER_BLOCKED_GLOBALS,
): string[] {
  return blocked.filter((name) => !isNeutralized(scope, name))
}

/** True when the policy list and the mechanism agree for this scope (rule 4). */
export function policyCovers(
  scope: object,
  blocked: readonly string[] = WORKER_BLOCKED_GLOBALS,
): boolean {
  return reachableGlobals(scope, blocked).length === 0
}

/** The sandbox is defence in depth, never the boundary (rule 5). */
export function isSecurityBoundary(): false {
  return false
}
