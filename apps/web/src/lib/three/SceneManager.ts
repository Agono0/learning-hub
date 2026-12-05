import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { getDecorPlacements } from '@learning-hub/core/world'
import { createWorldLandmarks, type LandmarkLayer } from './WorldLandmarks'
import {
  allowsWorldMovement,
  findLandmark,
  isLandmarkClick,
  landmarkCamera,
  type LandmarkId,
  type PointerSample,
} from './WorldLandmarkModel'
import { createLowPolyTerrain } from './LowPolyTerrain'
import { createLowPolyTree, updateTreeWind } from './LowPolyTree'
import { createLowPolyCharacter, type CharacterInstance } from './LowPolyCharacter'
import { createLowPolyCompanion, type CompanionInstance } from './LowPolyCompanion'
import { decorPalette } from './decor-palette'
import { capDecorLights } from './decor-lights'
import { plotGrowth } from './plot-stage'
import { createLowPolyDecor, type DecorInstance } from './LowPolyDecor'
import { createAtmosphere, type Atmosphere } from './WorldAtmosphere'
import { resolveWorldMood, type WorldMoodPreset } from './WorldMood'
import { MOOD_FADE_SECONDS, blendMood, easeOutCubic } from './mood-fade'
import {
  createCampfireTimer,
  createClockworkTimer,
  createCrystalTimer,
  createHourglassTimer,
  createTreeTimer,
  type Timer3DInstance,
} from './Timer3DEngine'

import { disposeObject3D } from './dispose-object'
import { QUALITY_PROFILES, diffQuality, type WorldQuality } from './world-quality'
export type { WorldQuality } from './world-quality'

export interface SceneConfig {
  enableLandmarks?: boolean
  onLandmarkSelect?: (id: LandmarkId | null) => void
  canvas: HTMLCanvasElement
  viewMode: 'diorama' | 'third_person' | 'hybrid'
  timerTheme: 'tree' | 'hourglass' | 'campfire' | 'clockwork' | 'crystal'
  characterId: string
  equippedHead?: string | null
  equippedHand?: string | null
  equippedCompanion?: string | null
  equippedSkin?: string
  soundscape?: 'none' | 'birds' | 'rain' | 'fire' | 'wind'
  lowPolyQuality?: WorldQuality
  /** App palette id → world atmosphere preset (see WorldMood). */
  mood?: string
  plantedPlots?: Array<{
    treeType: string
    posX: number
    posZ: number
    growthStage?: string
  }>
  /** Unlocked decor item ids — each adorns a deterministic spot on the island. */
  unlockedDecor?: string[]
}

export class WorldSceneManager {
  private landmarks: LandmarkLayer | null = null
  private focusedLandmark: LandmarkId | null = null
  private raycaster = new THREE.Raycaster()
  private renderer: THREE.WebGLRenderer
  private scene: THREE.Scene
  private camera: THREE.PerspectiveCamera
  private clock: THREE.Clock
  private animationFrameId: number | null = null

  private composer: EffectComposer | null = null
  private bloomPass: UnrealBloomPass | null = null
  private controls: OrbitControls

  private character: CharacterInstance | null = null
  private companion: CompanionInstance | null = null
  private activeTimer: Timer3DInstance | null = null
  private plantedTreesGroup = new THREE.Group()
  private decorGroup = new THREE.Group()
  private decorInstances: DecorInstance[] = []
  private atmosphere: Atmosphere
  private calmSky = false
  private treeTint = ''
  private lastPlots: Array<{
    treeType: string
    posX: number
    posZ: number
    growthStage?: string
  }> = []
  private moodShown: WorldMoodPreset | null = null
  private moodFade: { from: WorldMoodPreset; to: WorldMoodPreset; t: number } | null = null

  private hemiLight: THREE.HemisphereLight
  private sunLight: THREE.DirectionalLight
  private fillLight: THREE.DirectionalLight
  private ambientLight: THREE.AmbientLight

  private quality: WorldQuality
  private mood: WorldMoodPreset

  private viewMode: 'diorama' | 'third_person' | 'hybrid' = 'hybrid'
  private targetCameraPos = new THREE.Vector3(18, 16, 18)
  private lookAtTarget = new THREE.Vector3(0, 1.5, 0)

  // Character movement state (for third-person) — spawns on the meadow south
  // of the pedestal, facing it, so the follow-cam never starts inside the timer.
  private keysPressed: Record<string, boolean> = {}
  private charPosition = new THREE.Vector3(2.2, 0.4, 6.8)
  private charRotation = Math.PI

  // Web Audio soundscape
  private audioCtx: AudioContext | null = null
  private soundSourceNodes: AudioNode[] = []
  private soundTimers: number[] = []

  constructor(private config: SceneConfig) {
    this.viewMode = config.viewMode
    this.quality = config.lowPolyQuality ?? 'high'
    this.mood = resolveWorldMood(config.mood)
    const profile = QUALITY_PROFILES[this.quality]

    // 1. Renderer — filmic tone mapping + linear-space lighting make the same
    // geometry read as a painted diorama instead of a flat cartoon.
    this.renderer = new THREE.WebGLRenderer({
      canvas: config.canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    })
    this.renderer.setSize(config.canvas.clientWidth, config.canvas.clientHeight, false)
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, profile.pixelRatio))
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = this.mood.exposure
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap

    // 2. Scene + fog
    this.scene = new THREE.Scene()
    this.scene.background = new THREE.Color(this.mood.fogColor)
    this.scene.fog = new THREE.Fog(this.mood.fogColor, this.mood.fogNear, this.mood.fogFar)

    // 3. Camera
    this.camera = new THREE.PerspectiveCamera(
      45,
      config.canvas.clientWidth / Math.max(1, config.canvas.clientHeight),
      0.1,
      400,
    )
    this.updateCameraTarget()
    this.camera.position.copy(this.targetCameraPos)

    // 4. Light rig: hemisphere bounce + shadow-casting sun + cool fill.
    this.ambientLight = new THREE.AmbientLight(0xffffff, this.mood.ambientIntensity)
    this.hemiLight = new THREE.HemisphereLight(
      this.mood.hemiSky,
      this.mood.hemiGround,
      this.mood.hemiIntensity,
    )
    this.sunLight = new THREE.DirectionalLight(this.mood.sunColor, this.mood.sunIntensity)
    this.sunLight.position.set(...this.mood.sunPosition)
    this.sunLight.castShadow = this.quality !== 'low'
    this.sunLight.shadow.mapSize.set(profile.shadowMapSize, profile.shadowMapSize)
    this.sunLight.shadow.camera.near = 0.5
    this.sunLight.shadow.camera.far = 120
    this.sunLight.shadow.camera.left = -28
    this.sunLight.shadow.camera.right = 28
    this.sunLight.shadow.camera.top = 28
    this.sunLight.shadow.camera.bottom = -28
    this.sunLight.shadow.bias = -0.0004
    this.sunLight.shadow.normalBias = 0.03
    this.fillLight = new THREE.DirectionalLight(0xbcd4f0, 0.35)
    this.fillLight.position.set(-18, 14, -20)
    this.scene.add(
      this.ambientLight,
      this.hemiLight,
      this.sunLight,
      this.sunLight.target,
      this.fillLight,
    )

    // 5. Atmosphere: sky dome, clouds, stars, fireflies.
    this.atmosphere = createAtmosphere(profile.clouds, profile.fireflies)
    this.atmosphere.applyMood(this.mood)
    this.moodShown = this.mood
    this.scene.add(this.atmosphere.group)

    // 6. Terrain
    const terrain = createLowPolyTerrain({ quality: this.quality })
    this.scene.add(terrain.group)
    this.terrainUpdate = terrain.update
    this.terrainDispose = terrain.dispose

    if (config.enableLandmarks) {
      this.landmarks = createWorldLandmarks(this.quality)
      this.scene.add(this.landmarks.group)
    }

    // 7. Planted trees + decor groups
    this.scene.add(this.plantedTreesGroup, this.decorGroup)
    if (config.plantedPlots) {
      this.setPlantedPlots(config.plantedPlots)
    }
    if (config.unlockedDecor?.length) {
      this.setUnlockedDecor(config.unlockedDecor)
    }

    // 8. Character + companion
    this.setCharacter(
      config.characterId,
      config.equippedHead,
      config.equippedHand,
      config.equippedSkin,
    )
    if (config.equippedCompanion) {
      this.setCompanion(config.equippedCompanion)
    }

    // 9. Timer
    this.setTimerTheme(config.timerTheme)

    // 10. Camera controls (orbit in diorama/hybrid; WASD drives third-person)
    this.controls = new OrbitControls(this.camera, config.canvas)
    this.controls.enableDamping = true
    this.controls.dampingFactor = 0.06
    this.controls.minDistance = 7
    this.controls.maxDistance = 70
    this.controls.maxPolarAngle = Math.PI * 0.49
    this.controls.enablePan = false
    this.controls.target.copy(this.lookAtTarget)
    this.controls.enabled = this.viewMode !== 'third_person'

    // 11. Post-processing: gentle bloom so emissive things (fireflies, runes,
    // crystals, campfire) actually glow. Disabled below high quality.
    if (profile.bloom) this.buildComposer(config.canvas.clientWidth, config.canvas.clientHeight)

    // 12. Input, audio, loop
    this.clock = new THREE.Clock()
    this.bindEvents()
    // Silent by default — soundscapes are opt-in via the sound toggle.
    this.startSoundscape(config.soundscape ?? 'none')

    this.renderLoop()
  }

  private terrainUpdate: (elapsed: number) => void = () => {}
  private terrainDispose: () => void = () => {}

  /** Last progress the page set, so a theme swap mid-block starts at the real fraction. */
  private timerProgress = 0

  public setProgress(progress: number) {
    this.timerProgress = progress
    if (this.activeTimer) {
      this.activeTimer.setProgress(progress)
    }
  }

  public setTimerTheme(theme: string) {
    if (this.activeTimer) {
      this.scene.remove(this.activeTimer.group)
      this.activeTimer.dispose()
      this.activeTimer = null
    }

    switch (theme) {
      case 'hourglass':
        this.activeTimer = createHourglassTimer()
        break
      case 'campfire':
        this.activeTimer = createCampfireTimer()
        break
      case 'clockwork':
        this.activeTimer = createClockworkTimer()
        break
      case 'crystal':
        this.activeTimer = createCrystalTimer()
        break
      case 'tree':
      default:
        this.activeTimer = createTreeTimer()
        break
    }

    this.activeTimer.group.position.set(0, 0.5, 0)
    this.activeTimer.setProgress(this.timerProgress)
    this.scene.add(this.activeTimer.group)
  }

  public setCharacter(
    characterId: string,
    headAccessory?: string | null,
    handAccessory?: string | null,
    robeColor?: string,
  ) {
    if (this.character) {
      this.scene.remove(this.character.group)
      disposeObject3D(this.character.group)
      this.character = null
    }

    this.character = createLowPolyCharacter({
      characterId,
      headAccessory,
      handAccessory,
      robeColor,
    })
    this.character.group.position.copy(this.charPosition)
    this.character.group.rotation.y = this.charRotation
    this.scene.add(this.character.group)
  }

  public setCompanion(companionId: string | null) {
    if (this.companion) {
      this.scene.remove(this.companion.group)
      this.companion.dispose()
      this.companion = null
    }
    if (!companionId) return
    this.companion = createLowPolyCompanion({ companionId })
    this.scene.add(this.companion.group)
  }

  /** Spawns unlocked decor structures at their deterministic island spots. */
  public setUnlockedDecor(itemIds: string[]) {
    for (const d of this.decorInstances) {
      this.decorGroup.remove(d.group)
      d.dispose()
    }
    this.decorInstances = []

    const decorIds = itemIds.filter((id) => id.startsWith('decor_'))
    const placements = getDecorPlacements(decorIds)
    for (const itemId of decorIds) {
      const placement = placements.get(itemId)
      if (!placement) continue
      const decor = createLowPolyDecor(itemId, decorPalette(itemId))
      decor.group.position.set(placement.x, 0.3, placement.z)
      decor.group.rotation.y = placement.rotationY
      this.decorGroup.add(decor.group)
      this.decorInstances.push(decor)
    }
    capDecorLights(this.decorInstances.map((d) => d.group))
  }

  public setPlantedPlots(
    plots: Array<{ treeType: string; posX: number; posZ: number; growthStage?: string }>,
  ) {
    this.lastPlots = plots
    while (this.plantedTreesGroup.children.length > 0) {
      const old = this.plantedTreesGroup.children[0]!
      this.plantedTreesGroup.remove(old)
      disposeObject3D(old)
    }

    plots.forEach((p) => {
      const tree = createLowPolyTree({
        type: p.treeType,
        growthProgress: plotGrowth(p.growthStage),
        customFoliageColor: this.treeTint || undefined,
      })
      tree.position.set(p.posX, 0.3, p.posZ)
      this.plantedTreesGroup.add(tree)
    })
  }

  /** Focus only changes the view. It never teleports the scholar or starts an activity. */
  public focusLandmark(id: LandmarkId): boolean {
    const frame = landmarkCamera(id)
    if (!this.landmarks || !frame) return false
    this.focusedLandmark = id
    this.keysPressed = {}
    this.landmarks.select(id)
    this.controls.enabled = true
    this.controls.target.set(...frame.target)
    this.camera.position.set(...frame.position)
    this.camera.lookAt(this.controls.target)
    this.controls.update()
    this.config.onLandmarkSelect?.(id)
    return true
  }

  public clearLandmarkFocus() {
    this.focusedLandmark = null
    this.landmarks?.select(null)
    this.keysPressed = {}
    this.controls.enabled = this.viewMode !== 'third_person'
    this.updateCameraTarget()
    this.controls.target.copy(this.lookAtTarget)
    this.camera.position.copy(this.targetCameraPos)
    this.camera.lookAt(this.lookAtTarget)
    this.controls.update()
    this.config.onLandmarkSelect?.(null)
  }

  public setViewMode(mode: 'diorama' | 'third_person' | 'hybrid') {
    if (mode === this.viewMode) return
    this.viewMode = mode
    this.clearLandmarkFocus()
    this.controls.enabled = mode !== 'third_person'
    if (mode !== 'third_person') {
      // Re-center the orbit on the pedestal when returning to diorama.
      this.controls.target.set(0, 1.5, 0)
    }
    this.updateCameraTarget()
  }

  /** Leaf tint for planted trees; '' keeps each species' own color (spec 07/MKT-40202). */
  public setTreeTint(tint: string) {
    if (tint === this.treeTint) return
    this.treeTint = tint
    this.setPlantedPlots(this.lastPlots)
  }

  /** Calm sky: hides clouds and fireflies, and survives a quality rebuild. */
  public setCalmSky(calm: boolean) {
    this.calmSky = calm
    this.atmosphere.setCalm(calm)
  }

  /** Re-skins the whole atmosphere + light rig for an app palette mood. */
  public setMood(moodId: string) {
    const next = resolveWorldMood(moodId)
    const reduce =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce || !this.moodShown || this.moodShown.id === next.id) {
      this.moodFade = null
      this.mood = next
      this.paintMood(next)
      return
    }
    // A palette change fades over about a second (spec 07/MKT-39503).
    this.moodFade = { from: this.moodShown, to: next, t: 0 }
    this.mood = next
  }

  /** Writes one mood (or one frame of a fade) to the sky, fog, lights and exposure. */
  private paintMood(m: WorldMoodPreset) {
    this.moodShown = m
    this.atmosphere.applyMood(m)
    ;(this.scene.background as THREE.Color).setHex(m.fogColor)
    if (this.scene.fog instanceof THREE.Fog) {
      this.scene.fog.color.setHex(m.fogColor)
      this.scene.fog.near = m.fogNear
      this.scene.fog.far = m.fogFar
    }
    this.sunLight.color.setHex(m.sunColor)
    this.sunLight.intensity = m.sunIntensity
    this.sunLight.position.set(...m.sunPosition)
    this.hemiLight.color.setHex(m.hemiSky)
    this.hemiLight.groundColor.setHex(m.hemiGround)
    this.hemiLight.intensity = m.hemiIntensity
    this.ambientLight.intensity = m.ambientIntensity
    this.renderer.toneMappingExposure = m.exposure
  }

  /** Gentle bloom so emissive things glow; only built at high quality. */
  private buildComposer(width: number, height: number) {
    this.composer = new EffectComposer(this.renderer)
    this.composer.addPass(new RenderPass(this.scene, this.camera))
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      0.32, // strength: subtle, never blurry
      0.55, // radius
      0.82, // threshold: only bright emissives bloom
    )
    this.composer.addPass(this.bloomPass)
    this.composer.addPass(new OutputPass())
    this.composer.setSize(width, height)
    this.composer.setPixelRatio(this.renderer.getPixelRatio())
  }

  public setQuality(quality: WorldQuality) {
    const change = diffQuality(this.quality, quality)
    this.quality = quality
    const profile = QUALITY_PROFILES[quality]
    this.landmarks?.setQuality(quality)
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, profile.pixelRatio))
    this.sunLight.castShadow = change.castShadow
    if (this.sunLight.shadow.mapSize.width !== profile.shadowMapSize) {
      this.sunLight.shadow.mapSize.set(profile.shadowMapSize, profile.shadowMapSize)
      this.sunLight.shadow.map?.dispose()
      this.sunLight.shadow.map = null
    }
    if (change.rebuildAtmosphere) {
      this.scene.remove(this.atmosphere.group)
      this.atmosphere.dispose()
      this.atmosphere = createAtmosphere(profile.clouds, profile.fireflies)
      this.atmosphere.applyMood(this.mood)
      this.atmosphere.setCalm(this.calmSky)
      this.scene.add(this.atmosphere.group)
    }
    if (change.disableBloom) {
      this.composer?.dispose()
      this.composer = null
      this.bloomPass = null
    } else if (change.enableBloom && !this.composer) {
      const el = this.renderer.domElement
      this.buildComposer(el.clientWidth, el.clientHeight)
    }
    this.composer?.setPixelRatio(this.renderer.getPixelRatio())
  }

  private updateCameraTarget() {
    if (this.viewMode === 'third_person') {
      // Follow behind character — far enough that the scholar reads as a
      // figure in the landscape, not a close-up scalp.
      const offset = new THREE.Vector3(
        -Math.sin(this.charRotation) * 8.5,
        4.4,
        -Math.cos(this.charRotation) * 8.5,
      )
      this.targetCameraPos.copy(this.charPosition).add(offset)
      this.lookAtTarget.set(this.charPosition.x, this.charPosition.y + 1.0, this.charPosition.z)
    } else {
      // Diorama / Isometric view (OrbitControls own the camera from here)
      this.targetCameraPos.set(18, 16, 18)
      this.lookAtTarget.set(0, 1.5, 0)
    }
  }

  private bindEvents() {
    const canvas = this.config.canvas
    let pointerStart: PointerSample | null = null
    let pointerDragged = false
    const sample = (e: PointerEvent): PointerSample => ({
      x: e.clientX,
      y: e.clientY,
      id: e.pointerId,
      time: e.timeStamp,
    })
    const resetKeys = () => {
      this.keysPressed = {}
      pointerStart = null
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!allowsWorldMovement(e.target as HTMLElement) || e.metaKey || e.ctrlKey || e.altKey) {
        this.keysPressed = {}
        return
      }
      const key = e.key.toLowerCase()
      if (
        this.viewMode === 'third_person' &&
        ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)
      ) {
        if (this.focusedLandmark) this.clearLandmarkFocus()
        e.preventDefault()
        this.keysPressed[key] = true
      }
    }
    const handleKeyUp = (e: KeyboardEvent) => {
      this.keysPressed[e.key.toLowerCase()] = false
    }
    const handleFocus = (e: FocusEvent) => {
      if (!allowsWorldMovement(e.target as HTMLElement)) this.keysPressed = {}
    }
    const down = (e: PointerEvent) => {
      pointerStart = e.button === 0 && e.isPrimary ? sample(e) : null
      pointerDragged = false
    }
    const move = (e: PointerEvent) => {
      if (pointerStart && Math.hypot(e.clientX - pointerStart.x, e.clientY - pointerStart.y) > 6)
        pointerDragged = true
    }
    const up = (e: PointerEvent) => {
      const start = pointerStart
      pointerStart = null
      if (!this.landmarks || pointerDragged || !isLandmarkClick(start, sample(e))) return
      const rect = canvas.getBoundingClientRect()
      if (rect.width <= 0 || rect.height <= 0) return
      const pointer = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        (-(e.clientY - rect.top) / rect.height) * 2 + 1,
      )
      this.scene.updateMatrixWorld(true)
      this.raycaster.setFromCamera(pointer, this.camera)
      const hit = this.raycaster
        .intersectObjects(this.landmarks.pickables, false)
        .find((entry) => entry.object.visible)
      const item = findLandmark(hit?.object.userData.landmarkId)
      if (item) this.focusLandmark(item.id)
    }
    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)
    window.addEventListener('blur', resetKeys)
    window.addEventListener('focusin', handleFocus)
    canvas.addEventListener('pointerdown', down)
    canvas.addEventListener('pointermove', move)
    canvas.addEventListener('pointerup', up)
    canvas.addEventListener('pointercancel', resetKeys)
    this.cleanupListeners = () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
      window.removeEventListener('blur', resetKeys)
      window.removeEventListener('focusin', handleFocus)
      canvas.removeEventListener('pointerdown', down)
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerup', up)
      canvas.removeEventListener('pointercancel', resetKeys)
    }
  }

  private cleanupListeners: () => void = () => {}

  public resize(width: number, height: number) {
    if (!this.renderer || width <= 0 || height <= 0) return
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(width, height, false)
    this.composer?.setSize(width, height)
  }

  public startSoundscape(type: 'none' | 'birds' | 'rain' | 'fire' | 'wind') {
    this.stopSoundscape()
    if (type === 'none') return

    try {
      const AudioCtxClass =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      if (!AudioCtxClass) return

      this.audioCtx = new AudioCtxClass()
      if (this.audioCtx.state === 'suspended') {
        this.audioCtx.resume().catch(() => {})
      }

      // Procedural calming ambient audio generator.
      // Rule: NEVER a continuous oscillator tone — a constant sine reads as an
      // electrical buzz. Everything is short enveloped events with silence
      // between, and the world defaults to silent (user opts in via the toggle).
      if (type === 'birds') {
        // Occasional two-note warbles: quick pitch sweeps with a tiny envelope.
        const chirp = () => {
          const ctx = this.audioCtx
          if (!ctx || ctx.state !== 'running') return
          const t0 = ctx.currentTime + 0.01
          const osc = ctx.createOscillator()
          const gain = ctx.createGain()
          osc.type = 'sine'
          const base = 1600 + Math.random() * 1200
          osc.frequency.setValueAtTime(base, t0)
          osc.frequency.exponentialRampToValueAtTime(base * 1.35, t0 + 0.07)
          osc.frequency.exponentialRampToValueAtTime(base * 0.85, t0 + 0.15)
          gain.gain.setValueAtTime(0, t0)
          gain.gain.linearRampToValueAtTime(0.012, t0 + 0.02)
          gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.18)
          osc.connect(gain)
          gain.connect(ctx.destination)
          osc.start(t0)
          osc.stop(t0 + 0.2)
          osc.onended = () => {
            try {
              osc.disconnect()
              gain.disconnect()
            } catch {
              // ignore
            }
          }
        }
        // 1–3 chirps per burst, bursts every ~5–9 s, silence in between.
        const burstTimer = window.setInterval(
          () => {
            const notes = 1 + Math.floor(Math.random() * 3)
            for (let i = 0; i < notes; i++) {
              window.setTimeout(chirp, i * (220 + Math.random() * 260))
            }
          },
          5000 + Math.random() * 4000,
        )
        this.soundTimers.push(burstTimer)
      } else if (type === 'fire') {
        // Crackling low-pass filtered noise
        const bufferSize = this.audioCtx.sampleRate * 2
        const buffer = this.audioCtx.createBuffer(1, bufferSize, this.audioCtx.sampleRate)
        const data = buffer.getChannelData(0)
        for (let i = 0; i < bufferSize; i++) {
          data[i] = (Math.random() * 2 - 1) * 0.05
        }
        const noise = this.audioCtx.createBufferSource()
        noise.buffer = buffer
        noise.loop = true

        const filter = this.audioCtx.createBiquadFilter()
        filter.type = 'lowpass'
        filter.frequency.setValueAtTime(800, this.audioCtx.currentTime)

        noise.connect(filter)
        filter.connect(this.audioCtx.destination)
        noise.start()
        this.soundSourceNodes.push(noise, filter)
      }
    } catch {
      // AudioContext policy suppression safe fallback
    }
  }

  public stopSoundscape() {
    this.soundTimers.forEach((timer) => window.clearInterval(timer))
    this.soundTimers = []
    this.soundSourceNodes.forEach((node) => {
      try {
        if ('stop' in node && typeof (node as AudioScheduledSourceNode).stop === 'function') {
          ;(node as AudioScheduledSourceNode).stop()
        }
        node.disconnect()
      } catch {
        // ignore
      }
    })
    this.soundSourceNodes = []
    if (this.audioCtx) {
      const ctx = this.audioCtx
      this.audioCtx = null
      if (ctx.state !== 'closed') {
        ctx.close().catch(() => {})
      }
    }
  }

  private renderLoop = () => {
    this.animationFrameId = requestAnimationFrame(this.renderLoop)

    const delta = Math.min(this.clock.getDelta(), 0.1)
    const elapsed = this.clock.elapsedTime

    if (this.moodFade) {
      this.moodFade.t += delta / MOOD_FADE_SECONDS
      const k = easeOutCubic(this.moodFade.t)
      this.paintMood(blendMood(this.moodFade.from, this.moodFade.to, k))
      if (this.moodFade.t >= 1) this.moodFade = null
    }

    // Character WASD navigation in Third-Person mode
    let isMoving = false
    if (this.viewMode === 'third_person' && this.character && !this.focusedLandmark) {
      const speed = 4 * delta
      const turnSpeed = 2.8 * delta

      if (this.keysPressed['a'] || this.keysPressed['arrowleft']) {
        this.charRotation += turnSpeed
      }
      if (this.keysPressed['d'] || this.keysPressed['arrowright']) {
        this.charRotation -= turnSpeed
      }

      if (this.keysPressed['w'] || this.keysPressed['arrowup']) {
        this.charPosition.x += Math.sin(this.charRotation) * speed
        this.charPosition.z += Math.cos(this.charRotation) * speed
        isMoving = true
      }
      if (this.keysPressed['s'] || this.keysPressed['arrowdown']) {
        this.charPosition.x -= Math.sin(this.charRotation) * speed
        this.charPosition.z -= Math.cos(this.charRotation) * speed
        isMoving = true
      }

      // Constrain character to island bounds
      const distFromCenter = Math.sqrt(
        this.charPosition.x * this.charPosition.x + this.charPosition.z * this.charPosition.z,
      )
      if (distFromCenter > 18) {
        this.charPosition.setLength(18)
      }

      this.character.group.position.copy(this.charPosition)
      this.character.group.rotation.y = this.charRotation
      this.character.setMoving(isMoving)
      this.updateCameraTarget()
    } else {
      // Diorama idle rotation or subtle breathing
      this.updateCameraTarget()
    }

    // Camera: OrbitControls own the camera in diorama modes; the follow-cam
    // lerps in third-person.
    if (this.viewMode === 'third_person' && !this.focusedLandmark) {
      this.camera.position.lerp(this.targetCameraPos, 0.05)
      this.camera.lookAt(this.lookAtTarget)
    } else {
      this.controls.update()
    }

    // Update animations
    updateTreeWind(elapsed)
    this.terrainUpdate(elapsed)
    this.atmosphere.update(delta, elapsed)
    if (this.character) {
      this.character.update(delta, isMoving)
    }
    if (this.companion) {
      this.companion.update(delta, this.charPosition, this.charRotation, isMoving)
    }
    if (this.activeTimer) {
      this.activeTimer.update(delta)
    }
    for (const decor of this.decorInstances) {
      decor.update?.(delta, elapsed)
    }

    if (this.composer) {
      this.composer.render()
    } else {
      this.renderer.render(this.scene, this.camera)
    }
  }

  public dispose() {
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId)
      this.animationFrameId = null
    }

    this.cleanupListeners()
    this.landmarks?.dispose()
    this.landmarks = null
    this.stopSoundscape()
    this.controls.dispose()

    if (this.activeTimer) {
      this.activeTimer.dispose()
    }
    for (const d of this.decorInstances) d.dispose()
    for (const t of [...this.plantedTreesGroup.children]) disposeObject3D(t)
    this.terrainDispose()
    this.atmosphere.dispose()
    if (this.companion) this.companion.dispose()

    this.composer?.dispose()
    this.renderer.dispose()
  }
}
