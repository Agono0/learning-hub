/**
 * Accessory meshes for the low-poly character that the catalog sells but the
 * inline branches of `LowPolyCharacter` did not draw (spec 07/404): the focus
 * headphones and the cocoa mug. Each builder returns a group positioned for the
 * character rig (head ring at y 1.8-2.0, hands near x 0.6).
 */
import * as THREE from 'three'

/** Every accessory id the character renders. A catalog accessory not listed here draws nothing. */
export const DRAWN_ACCESSORY_IDS: readonly string[] = [
  'head_straw_hat',
  'head_glasses',
  'head_mage_hood',
  'head_crown',
  'head_headphones',
  'hand_lantern',
  'hand_book',
  'hand_staff',
  'hand_quill',
  'hand_mug',
]

/** A band over the crown and a cushion on each ear. */
export function buildHeadphones(): THREE.Group {
  const group = new THREE.Group()
  const bandMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, flatShading: true })
  const cushionMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, flatShading: true })

  // Half torus arcing over the head from ear to ear.
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.04, 4, 10, Math.PI), bandMat)
  band.position.set(0, 1.78, 0)
  group.add(band)

  for (const side of [-1, 1]) {
    const cushion = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.1, 8), cushionMat)
    cushion.rotation.z = Math.PI / 2
    cushion.position.set(side * 0.46, 1.78, 0)
    group.add(cushion)
  }
  return group
}

/** A short mug with a handle, held at the right hand. */
export function buildMug(): THREE.Group {
  const group = new THREE.Group()
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.09, 0.2, 8),
    new THREE.MeshStandardMaterial({ color: 0xb45309, flatShading: true }),
  )
  const handle = new THREE.Mesh(
    new THREE.TorusGeometry(0.06, 0.016, 4, 8, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0x92400e, flatShading: true }),
  )
  handle.rotation.z = -Math.PI / 2
  handle.position.x = 0.1
  const cocoa = new THREE.Mesh(
    new THREE.CircleGeometry(0.085, 8),
    new THREE.MeshStandardMaterial({ color: 0x451a03, flatShading: true }),
  )
  cocoa.rotation.x = -Math.PI / 2
  cocoa.position.y = 0.095
  group.add(body, handle, cocoa)
  group.position.set(0.6, 0.85, 0.25)
  return group
}
