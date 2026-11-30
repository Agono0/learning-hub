/**
 * Frees the GPU resources behind a three.js object tree (spec 07/399): every
 * geometry and material (including material arrays) below `root`. Shared by the
 * preview stage so a modal opened many times does not accumulate buffers.
 * Textures held by a material are released too.
 */
import * as THREE from 'three'

const TEXTURE_KEYS = [
  'map',
  'alphaMap',
  'aoMap',
  'bumpMap',
  'emissiveMap',
  'envMap',
  'lightMap',
  'metalnessMap',
  'normalMap',
  'roughnessMap',
] as const

function disposeMaterial(material: THREE.Material, seen: Set<unknown>): void {
  if (seen.has(material)) return
  seen.add(material)
  const record = material as unknown as Record<string, unknown>
  for (const key of TEXTURE_KEYS) {
    const tex = record[key]
    if (tex instanceof THREE.Texture && !seen.has(tex)) {
      seen.add(tex)
      tex.dispose()
    }
  }
  material.dispose()
}

/** Dispose geometries, materials and textures under `root`. Safe to call twice. Returns the count of disposed geometries and materials. */
export function disposeObject3D(root: THREE.Object3D): { geometries: number; materials: number } {
  const seen = new Set<unknown>()
  let geometries = 0
  let materials = 0
  root.traverse((node) => {
    const mesh = node as THREE.Mesh
    if (mesh.geometry && !seen.has(mesh.geometry)) {
      seen.add(mesh.geometry)
      mesh.geometry.dispose()
      geometries++
    }
    const mat = mesh.material as THREE.Material | THREE.Material[] | undefined
    if (!mat) return
    for (const m of Array.isArray(mat) ? mat : [mat]) {
      if (!seen.has(m)) {
        disposeMaterial(m, seen)
        materials++
      }
    }
  })
  return { geometries, materials }
}
