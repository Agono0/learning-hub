/**
 * Learning HUB - page presence and live cursors (spec 09-collaboration COL-002, COL-003).
 *
 * Pure and runtime-neutral: the state machine, the per-person collapse of tabs and devices, the
 * cursor payload, its throttle and the colour palette. Hosts own the transport and the storage.
 */
export * from './state'
export * from './cursor'
export * from './palette'

export * from './session'
