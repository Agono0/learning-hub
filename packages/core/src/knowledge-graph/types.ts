/**
 * Learning HUB — Knowledge Graph node/edge types.
 *
 * Leaf module: never depends on the barrel. The traversal engine (`./traversal`) and
 * `./index` both import from here so no module self-barrels through `./index` (load-order
 * fragile). Plain types since #2089: the two zod schemas that used to live here were never
 * parsed, and every consumer wanted the type.
 */

/** One concept in the graph, with its mastery state. */
export interface ConceptNode {
  id: string
  title: string
  domain?: string
  /** 0-1. */
  mastery: number
  lapses: number
}

/** A prerequisite relation between two concepts, weighted 0-1. */
export interface PrerequisiteEdge {
  from: string // prerequisite concept
  to: string // dependent concept
  strength: number
}
