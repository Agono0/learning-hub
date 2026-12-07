/**
 * Learning HUB — Spatial Memory Palace types and Zod schemas.
 *
 * Leaf module: only depends on zod, never on the barrel. The engines
 * (`./palace-engine`, `./spatial-rotation-engine`) and `./index` all import
 * from here so no module self-barrels through `./index` (load-order fragile).
 */

export type EnvironmentArchetype =
  'roman_villa' | 'modern_gallery' | 'cyber_sanctum' | 'renaissance_library' | 'zen_monastery'

/** [x, y, z] in meters. */
export type SpatialVector3 = [number, number, number]

export interface SpatialLocus {
  id: string
  cardId?: number
  /** Defaulted to 'Locus Anchor' by the schema. */
  title: string
  /** [x, y, z] in meters */
  position: SpatialVector3
  /** Yaw angle in radians; the schema defaulted this to 0. */
  rotationY: number
  /** The schema defaulted this to 'pedestal_plaque'. */
  assetType: 'pedestal_plaque' | 'wall_canvas' | 'holographic_orb'
  contentPreview?: string
}

export interface Palace3dScene {
  palaceId: number
  title: string
  /** The schema defaulted this to 'roman_villa'. */
  environmentArchetype: EnvironmentArchetype
  /** Defaults from the schema: x 0, y 1.6 (standing eye height), z 5, pitch 0, yaw 0. */
  cameraStartPos: { x: number; y: number; z: number; pitch: number; yaw: number }
  /** The schema defaulted this to an empty list. */
  loci: SpatialLocus[]
  /** The schema defaulted this to true. */
  audioPanningEnabled: boolean
}
