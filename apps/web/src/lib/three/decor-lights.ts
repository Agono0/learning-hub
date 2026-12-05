import * as THREE from 'three'

/** Most decor point lights the island scene carries at once (spec 07/MKT-40304). */
export const MAX_DECOR_LIGHTS = 4

/**
 * Every lit structure adds a PointLight, and each light costs every lit
 * fragment. Keep the first `max` lights in the given order and remove the rest;
 * the structure's emissive glow still shows. Returns how many were removed.
 */
export function capDecorLights(groups: THREE.Object3D[], max = MAX_DECOR_LIGHTS): number {
  let kept = 0
  let removed = 0
  for (const g of groups) {
    const lights: THREE.Light[] = []
    g.traverse((o) => {
      if ((o as THREE.Light).isLight) lights.push(o as THREE.Light)
    })
    for (const l of lights) {
      if (kept < max) kept++
      else {
        l.removeFromParent()
        l.dispose?.()
        removed++
      }
    }
  }
  return removed
}
