import * as THREE from 'three'
import {
  WORLD_LANDMARKS,
  findLandmark,
  LANDMARK_DETAIL_COUNT,
  type LandmarkId,
  type LandmarkQuality,
} from './WorldLandmarkModel'

export interface LandmarkLayer {
  group: THREE.Group
  pickables: THREE.Object3D[]
  select: (id: LandmarkId | null) => void
  setQuality: (quality: LandmarkQuality) => void
  dispose: () => void
}

/** Original procedural geometry, no assets, lights, animation loop or remote data. */
export function createWorldLandmarks(quality: LandmarkQuality = 'high'): LandmarkLayer {
  const group = new THREE.Group()
  group.name = 'study-landmarks'
  const pickables: THREE.Object3D[] = []
  const details: THREE.Object3D[] = []
  const geometries = new Set<THREE.BufferGeometry>()
  const materials = new Set<THREE.Material>()
  const material = (color: number) => {
    const value = new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.85 })
    materials.add(value)
    return value
  }
  const wood = material(0x85654e),
    stone = material(0xc4b9a1),
    paper = material(0xeee0bf)
  function mesh(
    parent: THREE.Group,
    geometry: THREE.BufferGeometry,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
  ) {
    geometries.add(geometry)
    const object = new THREE.Mesh(geometry, mat)
    object.position.set(x, y, z)
    object.castShadow = true
    object.receiveShadow = true
    parent.add(object)
    return object
  }
  for (const landmark of WORLD_LANDMARKS) {
    const node = new THREE.Group()
    node.name = `landmark-${landmark.id}`
    node.position.set(...landmark.position)
    const tint = material(landmark.color)
    mesh(node, new THREE.CylinderGeometry(2.2, 2.5, 0.3, 12), stone, 0, 0, 0)
    if (landmark.id === 'grove') {
      // Open book on a lectern, with a leafy reading arch and two seats.
      mesh(node, new THREE.BoxGeometry(0.3, 1.3, 0.3), wood, 0, 0.7, 0)
      const left = mesh(node, new THREE.BoxGeometry(0.9, 0.1, 1.1), paper, -0.4, 1.4, 0)
      left.rotation.z = -0.18
      const right = mesh(node, new THREE.BoxGeometry(0.9, 0.1, 1.1), paper, 0.4, 1.4, 0)
      right.rotation.z = 0.18
      for (const x of [-1.6, 1.6]) {
        mesh(node, new THREE.CylinderGeometry(0.14, 0.2, 2.2, 6), wood, x, 1.1, -0.8)
        mesh(node, new THREE.IcosahedronGeometry(0.9, 0), tint, x, 2.4, -0.8)
        mesh(node, new THREE.BoxGeometry(0.8, 0.4, 0.6), wood, x, 0.3, 0.8)
      }
      mesh(node, new THREE.BoxGeometry(3.4, 0.25, 0.3), wood, 0, 2.2, -0.8)
    } else if (landmark.id === 'observatory') {
      // A telescope and a static armillary ring, not an animated visual effect.
      mesh(node, new THREE.CylinderGeometry(0.18, 0.35, 1.6, 6), wood, 0, 0.8, 0)
      const scope = mesh(node, new THREE.CylinderGeometry(0.3, 0.38, 2, 8), tint, 0, 1.9, 0)
      scope.rotation.z = -0.8
      const ring = mesh(node, new THREE.TorusGeometry(1.6, 0.09, 5, 20), stone, 0, 1.8, -0.5)
      ring.rotation.y = 0.4
      for (const x of [-1.2, 1.2])
        mesh(node, new THREE.CylinderGeometry(0.15, 0.15, 0.9, 6), stone, x, 0.6, 1.1)
    } else {
      // Open-sided pavilion, roof and a writing table, with clear sight lines.
      for (const x of [-1.5, 1.5])
        for (const z of [-1.3, 1.3])
          mesh(node, new THREE.CylinderGeometry(0.13, 0.18, 2.5, 6), wood, x, 1.2, z)
      mesh(node, new THREE.ConeGeometry(2.7, 1, 4), tint, 0, 2.9, 0).rotation.y = Math.PI / 4
      mesh(node, new THREE.BoxGeometry(1.8, 0.15, 1.1), wood, 0, 1.1, 0)
      mesh(node, new THREE.BoxGeometry(1.1, 0.03, 0.7), paper, 0, 1.2, 0)
    }
    for (let i = 0; i < 6; i++) {
      const angle = (i * Math.PI) / 3
      const detail = mesh(
        node,
        new THREE.ConeGeometry(0.16, 0.45, 5),
        tint,
        Math.cos(angle) * 2.05,
        0.35,
        Math.sin(angle) * 2.05,
      )
      detail.userData.detailIndex = i
      details.push(detail)
    }
    // Tag actual visible meshes; no invisible pick planes blocking the terrain.
    node.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.userData.landmarkId = landmark.id
        pickables.push(object)
      }
    })
    group.add(node)
  }
  const ringGeometry = new THREE.RingGeometry(2.55, 2.75, 32)
  ringGeometry.rotateX(-Math.PI / 2)
  geometries.add(ringGeometry)
  const ringMaterial = new THREE.MeshBasicMaterial({ color: 0xffd88b, side: THREE.DoubleSide })
  materials.add(ringMaterial)
  const selection = new THREE.Mesh(ringGeometry, ringMaterial)
  selection.name = 'landmark-selection'
  selection.visible = false
  group.add(selection)
  let disposed = false
  const setQuality = (value: LandmarkQuality) => {
    for (const detail of details)
      detail.visible = detail.userData.detailIndex < LANDMARK_DETAIL_COUNT[value]
  }
  setQuality(quality)
  return {
    group,
    pickables,
    select(id) {
      if (disposed) return
      const item = findLandmark(id)
      selection.visible = !!item
      if (item) selection.position.set(item.position[0], item.position[1] + 0.18, item.position[2])
    },
    setQuality,
    dispose() {
      if (disposed) return
      disposed = true
      for (const geometry of geometries) geometry.dispose()
      for (const mat of materials) mat.dispose()
      group.clear()
      pickables.length = 0
      details.length = 0
    },
  }
}
