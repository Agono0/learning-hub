/**
 * The WebGL walk through a memory palace, kept out of the route bundle.
 *
 * three.js is the heaviest dependency in the app. The page that draws this scene was
 * importing it statically, which put the whole library in the first load of a route
 * most people visit to look at a list. Everything that touches three now lives here and
 * is loaded on demand, so the page paints its chrome and its loci list first and the
 * canvas arrives after.
 *
 * The handle is deliberately small: move the camera, mark a selection, dispose. Anything
 * bigger would drag three's types back into the page that imports this.
 */
import * as THREE from 'three'

export interface WalkLocus {
  id: string
  /** [x, y, z] in world units. */
  position: readonly [number, number, number] | readonly number[]
  rotationY: number
  assetType: string
}

export interface WalkColors {
  bg: number
  floor: number
  locus: number
  light: number
}

export interface PalaceWalkOptions {
  mount: HTMLElement
  loci: readonly WalkLocus[]
  colors: WalkColors
  reducedMotion: boolean
  /** Called with the locus id when the user clicks a pedestal. */
  onSelect: (id: string) => void
}

export interface PalaceWalkHandle {
  /** Places the camera; called on every walk step, so it never rebuilds the scene. */
  setCamera: (position: readonly number[], yaw: number) => void
  /** Emphasises one locus, or clears the emphasis with null. */
  setSelected: (id: string | null) => void
  /** Stops the loop, frees every GPU resource and removes the canvas. */
  dispose: () => void
}

const HIGHLIGHT = 0x0284c7
const NO_HIGHLIGHT = 0x000000

function geometryFor(assetType: string): THREE.BufferGeometry {
  if (assetType === 'holographic_orb') return new THREE.SphereGeometry(0.45, 16, 16)
  if (assetType === 'wall_canvas') return new THREE.BoxGeometry(1.4, 1, 0.08)
  return new THREE.CylinderGeometry(0.35, 0.4, 0.9, 8)
}

/**
 * Builds the scene and returns a handle. Throws nothing: a machine with no WebGL gets
 * null, because the loci list beside the canvas still works without it.
 */
export function createPalaceWalk(options: PalaceWalkOptions): PalaceWalkHandle | null {
  const { mount, loci, colors, reducedMotion, onSelect } = options
  const height = mount.clientHeight || 360
  const width = mount.clientWidth || 600

  const scene = new THREE.Scene()
  scene.background = new THREE.Color(colors.bg)
  const camera = new THREE.PerspectiveCamera(65, width / height, 0.1, 100)
  camera.rotation.order = 'YXZ'

  let renderer: THREE.WebGLRenderer
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true })
  } catch {
    return null
  }
  renderer.setSize(width, height)
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio))
  mount.appendChild(renderer.domElement)

  const disposables: Array<{ dispose: () => void }> = []
  scene.add(new THREE.AmbientLight(0xffffff, 0.7))
  const dir = new THREE.DirectionalLight(colors.light, 1.2)
  dir.position.set(5, 12, 7)
  scene.add(dir)

  const floorGeo = new THREE.PlaneGeometry(30, 30)
  const floorMat = new THREE.MeshStandardMaterial({ color: colors.floor, roughness: 0.8 })
  disposables.push(floorGeo, floorMat)
  const floor = new THREE.Mesh(floorGeo, floorMat)
  floor.rotation.x = -Math.PI / 2
  scene.add(floor)

  const meshes: THREE.Mesh[] = []
  for (const locus of loci) {
    const geo = geometryFor(locus.assetType)
    const mat = new THREE.MeshStandardMaterial({ color: colors.locus, emissiveIntensity: 0.6 })
    disposables.push(geo, mat)
    const mesh = new THREE.Mesh(geo, mat)
    mesh.position.set(
      Number(locus.position[0] ?? 0),
      Number(locus.position[1] ?? 0),
      Number(locus.position[2] ?? 0),
    )
    mesh.rotation.y = locus.rotationY
    mesh.userData = { locusId: locus.id, spins: locus.assetType !== 'wall_canvas' }
    scene.add(mesh)
    meshes.push(mesh)
  }

  let animId = 0
  const animate = () => {
    if (!reducedMotion) {
      animId = requestAnimationFrame(animate)
      for (const m of meshes) if (m.userData.spins) m.rotation.y += 0.008
    }
    renderer.render(scene, camera)
  }
  animate()

  const onResize = () => {
    const w = mount.clientWidth || width
    const h = mount.clientHeight || height
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    renderer.setSize(w, h)
  }
  const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null
  observer?.observe(mount)

  const raycaster = new THREE.Raycaster()
  const pointer = new THREE.Vector2()
  const onClick = (event: MouseEvent) => {
    const rect = renderer.domElement.getBoundingClientRect()
    pointer.set(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1,
    )
    raycaster.setFromCamera(pointer, camera)
    const hit = raycaster.intersectObjects(meshes)[0]
    if (hit) onSelect(String(hit.object.userData.locusId))
  }
  renderer.domElement.addEventListener('click', onClick)

  let disposed = false
  return {
    setCamera(position, yaw) {
      if (disposed) return
      camera.position.set(
        Number(position[0] ?? 0),
        Number(position[1] ?? 0),
        Number(position[2] ?? 0),
      )
      camera.rotation.set(0, yaw, 0)
    },
    setSelected(id) {
      if (disposed) return
      for (const mesh of meshes) {
        const material = mesh.material as THREE.MeshStandardMaterial
        const on = mesh.userData.locusId === id
        material.emissive.setHex(on ? HIGHLIGHT : NO_HIGHLIGHT)
      }
    },
    dispose() {
      if (disposed) return
      disposed = true
      cancelAnimationFrame(animId)
      observer?.disconnect()
      renderer.domElement.removeEventListener('click', onClick)
      for (const item of disposables) item.dispose()
      renderer.dispose()
      if (renderer.domElement.parentNode === mount) mount.removeChild(renderer.domElement)
    },
  }
}
