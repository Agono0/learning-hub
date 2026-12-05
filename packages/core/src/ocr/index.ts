/**
 * Text recognition for scanned documents (spec 18/15 TLR-002 to TLR-008).
 *
 * The reader's half of this area is `pdf/text-state.ts`, which tells a scan from a text page. This
 * folder is what happens after the user asks for text: the run and its progress (TLR-002), the layer
 * and its boxes (TLR-003), search across both kinds of layer (TLR-004), confidence bands and the
 * language choice (TLR-005), the recognized mark in copy and export (TLR-006), the consent a server
 * run would need (TLR-007), and staleness after a page change (TLR-008).
 *
 * No recognition happens in this package: there is no model, no worker job and no table yet, and the
 * spec entries name what each one still needs. Everything here is pure, so the rules are tested
 * against made up pages rather than a device.
 */

export * from './consent'
export * from './export-note'
export * from './layer'
export * from './quality'
export * from './run'
export * from './search'
export * from './staleness'
