/**
 * Learning HUB - collaboration merge model (spec 09 COL-001, ADR 0005).
 *
 * A sequence CRDT (RGA) for block order and for the text of each block. Pure and runtime-neutral: no
 * I/O, no clock, no random. Hosts own the transport and the storage. The decision record is
 * `docs/adr/0005-collaboration-merge-model.md`; this file does not restate it.
 */
export * from './rga'
export * from './page-doc'
export * from './op-schema'
export * from './session'
export * from './seed'
export * from './text-diff'
