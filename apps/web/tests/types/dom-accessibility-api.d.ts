// The package ships its own declarations (dist/index.d.ts) but its `exports` map has no `types`
// condition, so the compiler finds index.mjs and reports TS7016. This declares only what the tests call.
declare module 'dom-accessibility-api' {
  export function computeAccessibleName(root: Element, options?: Record<string, unknown>): string
}
