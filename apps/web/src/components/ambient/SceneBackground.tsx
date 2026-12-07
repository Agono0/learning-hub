'use client'

/**
 * Scene background layer (AMB-001, AMB-010, AMB-011).
 *
 * Renders the scene's background union and crossfades between scenes. The duration and whether
 * there is a fade at all come from the motion law (`motionDecision`, core/ambient/motion): a fade
 * at the law's floor, shorter under reduced motion, and none at all on a hidden tab or a low
 * battery. Pure rendering: the parent owns scene selection; this component owns the fade.
 *
 * Two kinds are gated behind the "Online scenes" opt-in (AMB-011.2, privacy
 * default off): video and youtube embeds stream from a host that receives
 * the viewer's IP, so without the opt-in they render their still fallback.
 * Image/video assets are addressed by content hash; `resolveAsset` maps a
 * hash to a local URL. The asset store itself lands with the asset pipeline
 * (AMB-010); until then unresolved hashes render a neutral fallback.
 */

import { formatAppPercent } from '@/lib/format'
import { useEffect, useMemo, useRef, useState } from 'react'
import { createRandom } from '@learning-hub/core/audio/prng'
import { type SceneBackground } from '@learning-hub/core/ambient/scene'
import { resolvePresetParams } from '@learning-hub/core/ambient/generated-presets'
import { MOTION_LIMITS, motionDecision } from '@learning-hub/core/ambient/motion'
import { useStillness } from '@/motion/capability'
import { EMBED_PROVIDERS } from '@learning-hub/core/embeds/hosts'

/**
 * The ambient frame is a provider frame, so its sandbox comes from the one table that decides what
 * may be framed (`packages/core/src/embeds/hosts.ts`) instead of a literal here. A literal is how
 * this frame kept `allow-same-origin` after the provider table dropped it: with `allow-scripts`
 * beside it the framed page can reach this document.
 */
const AMBIENT_FRAME_SANDBOX = (
  EMBED_PROVIDERS.find((p) => p.id === 'youtube')?.sandbox ?? ['allow-scripts']
).join(' ')
import { useEmbedAllowed } from '@/lib/embed-policy'
import { useScenePower } from './useScenePower'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import './ambient-lane-catalogs'

/** One scene crossfade. The law refuses a fade shorter than its floor, so the scene uses that. */
const SCENE_FADE_MS = MOTION_LIMITS.fadeMinMs

/** CSS gradient string for the gradient kind. */
function gradientCss(background: Extract<SceneBackground, { kind: 'gradient' }>): string {
  const stops = background.stops.map((s) => `${s.color} ${formatAppPercent(s.at)}`).join(', ')
  return `linear-gradient(${background.angleDeg}deg, ${stops})`
}

/** Stacked blurred radial blobs for the mesh kind. */
function meshCss(background: Extract<SceneBackground, { kind: 'mesh' }>): {
  backgroundImage: string
  backgroundSize: string
  backgroundPosition: string
} {
  const images: string[] = []
  const sizes: string[] = []
  const positions: string[] = []
  for (const blob of background.blobs) {
    images.push(`radial-gradient(circle, ${blob.color} 0%, transparent 70%)`)
    sizes.push(`${Math.round(blob.radius * 200)}% ${Math.round(blob.radius * 200)}%`)
    positions.push(`${formatAppPercent(blob.x)} ${formatAppPercent(blob.y)}`)
  }
  return {
    backgroundImage: images.join(', '),
    backgroundSize: sizes.join(', '),
    backgroundPosition: positions.join(', '),
  }
}

/** Deterministic star field for the generated `star-field` preset. */
function StarField({
  seed,
  intensity,
  hueShift,
}: {
  seed: number
  intensity: number
  hueShift: number
}) {
  const stars = useMemo(() => {
    const rand = createRandom(seed)
    return Array.from({ length: 120 }, () => ({
      left: rand() * 100,
      top: rand() * 100,
      size: rand() * 1.8 + 0.4,
      opacity: rand() * 0.7 + 0.3,
    }))
  }, [seed])
  return (
    <div
      className="absolute inset-0"
      style={{ backgroundColor: `hsl(${(230 + hueShift + 360) % 360} 45% ${4 + intensity * 4}%)` }}
    >
      {stars.map((star, i) => (
        <span
          key={i}
          className="absolute rounded-full bg-white"
          style={{
            left: `${star.left}%`,
            top: `${star.top}%`,
            width: star.size,
            height: star.size,
            opacity: star.opacity,
          }}
        />
      ))}
    </div>
  )
}

/** One background rendered as an absolutely filled layer. */
function BackgroundLayer({
  background,
  onlineScenesEnabled,
  resolveAsset,
  reducedMotion,
  paused,
}: {
  background: SceneBackground
  onlineScenesEnabled: boolean
  resolveAsset?: (hash: string) => string | undefined
  reducedMotion: boolean
  /** True in a hidden tab or on a low battery that is not charging (AMB-002.4). */
  paused: boolean
}) {
  // A blocked media category stops the frame itself, not only a button (PRM-057 rule 3).
  const embedAllowed = useEmbedAllowed()
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  switch (background.kind) {
    case 'color':
      return <div className="absolute inset-0" style={{ backgroundColor: background.value }} />
    case 'gradient':
      return (
        <div className="absolute inset-0" style={{ backgroundImage: gradientCss(background) }} />
      )
    case 'mesh':
      return <div className="absolute inset-0" style={meshCss(background)} />
    case 'generated': {
      // Every preset reads its numbers from the registry (AMB-951), so a stored value from an older
      // build is clamped here rather than trusted, and the same seed draws the same frame anywhere.
      const params = resolvePresetParams(background.preset, background.params)
      if (background.preset === 'star-field') {
        return (
          <StarField
            seed={background.seed}
            intensity={params.intensity}
            hueShift={params.hueShift}
          />
        )
      }
      if (background.preset === 'soft-grid') {
        const hue = (200 + params.hueShift + 360) % 360
        return (
          <div
            className="absolute inset-0"
            style={{
              backgroundColor: `hsl(${hue} 30% ${8 + params.intensity * 4}%)`,
              backgroundImage: `linear-gradient(hsl(${hue} 45% 55% / ${0.1 + params.intensity * 0.22}) 1px, transparent 1px), linear-gradient(90deg, hsl(${hue} 45% 55% / ${0.1 + params.intensity * 0.22}) 1px, transparent 1px)`,
              backgroundSize: '48px 48px',
            }}
          />
        )
      }
      if (background.preset === 'paper-grain') {
        // A still grain drawn from the seed, so it costs nothing per frame and never moves under
        // reduced motion. The cost is declared as high in the registry, so a low tier turns it off.
        const rand = createRandom(background.seed)
        const dots = Array.from({ length: 220 }, () => ({
          left: rand() * 100,
          top: rand() * 100,
          size: rand() * 1.2 + 0.3,
          opacity: (rand() * 0.5 + 0.1) * (0.4 + params.intensity),
        }))
        const grain = (lightness: number, dotClass: string, wrapper: string) => (
          <div
            className={`absolute inset-0 ${wrapper}`}
            style={{
              backgroundColor: `hsl(${(35 + params.hueShift + 360) % 360} 18% ${lightness}%)`,
            }}
          >
            {dots.map((dot, index) => (
              <span
                key={index}
                className={`absolute rounded-full ${dotClass}`}
                style={{
                  left: `${dot.left}%`,
                  top: `${dot.top}%`,
                  width: dot.size,
                  height: dot.size,
                  opacity: dot.opacity,
                }}
              />
            ))}
          </div>
        )
        // Paper is paper in both themes: cream on a light page, dark paper on a dark one, so a dark
        // page does not get a bright slab in the middle of it.
        return (
          <>
            {grain(92, 'bg-black', 'dark:hidden')}
            {grain(14, 'bg-white', 'hidden dark:block')}
          </>
        )
      }
      // Aurora is its own composition, not the drifting mesh in another colour: a soft band of two
      // hues across the frame. Two presets that render the same still frame are one preset with two
      // names, and a learner picking a background should see the difference before it moves.
      if (background.preset === 'aurora') {
        const rand = createRandom(background.seed)
        const hue = (Math.floor(rand() * 360) + params.hueShift + 360) % 360
        const seconds = Math.round(60 - params.speed * 40)
        return (
          <div
            className="absolute inset-0"
            style={{
              backgroundColor: `hsl(${hue} 45% ${5 + params.intensity * 4}%)`,
              backgroundImage: `linear-gradient(105deg, transparent 8%, hsl(${hue} 75% 52% / ${0.16 + params.intensity * 0.34}) 34%, hsl(${(hue + 80) % 360} 75% 55% / ${0.12 + params.intensity * 0.3}) 58%, transparent 84%)`,
              filter: 'blur(12px)',
              // Longhands, not the `animation` shorthand: React warns when a shorthand is written
              // beside one of its longhands (animationPlayState) during a rerender.
              animationName: reducedMotion ? undefined : 'scene-hue-rotate',
              animationDuration: reducedMotion ? undefined : `${seconds}s`,
              animationTimingFunction: reducedMotion ? undefined : 'linear',
              animationIterationCount: reducedMotion ? undefined : 'infinite',
              animationPlayState: reducedMotion ? undefined : paused ? 'paused' : undefined,
            }}
          />
        )
      }
      // drifting-gradient: slow animated mesh; static under reduced motion. Speed comes from the
      // registry, so a learner can slow the layer without it restarting.
      const rand = createRandom(background.seed)
      const hue = (Math.floor(rand() * 360) + params.hueShift + 360) % 360
      const seconds = Math.round(60 - params.speed * 40)
      const animated = !reducedMotion
      return (
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `radial-gradient(at 20% 30%, hsl(${hue} 60% 35%) 0%, transparent 55%), radial-gradient(at 75% 65%, hsl(${(hue + 60) % 360} 55% 28%) 0%, transparent 55%), radial-gradient(at 50% 90%, hsl(${(hue + 180) % 360} 50% 22%) 0%, transparent 60%)`,
            backgroundColor: '#0a0d18',
            // Longhands, not the `animation` shorthand, so it never sits beside animationPlayState.
            animationName: animated ? 'scene-drift' : undefined,
            animationDuration: animated ? `${seconds + 12}s` : undefined,
            animationTimingFunction: animated ? 'ease-in-out' : undefined,
            animationIterationCount: animated ? 'infinite' : undefined,
            animationDirection: animated ? 'alternate' : undefined,
            // Keep the layer exactly where it is instead of animating frames
            // nobody is looking at (AMB-002.4).
            animationPlayState: animated && paused ? 'paused' : undefined,
          }}
        />
      )
    }
    case 'image': {
      const url = resolveAsset?.(background.assetHash)
      if (!url) return <div className="absolute inset-0 bg-neutral-900" />
      return (
        <div className="absolute inset-0">
          <img
            src={url}
            alt=""
            className="h-full w-full object-cover"
            style={background.blur > 0 ? { filter: `blur(${background.blur}px)` } : undefined}
          />
          {background.dim > 0 && (
            <div
              className="absolute inset-0"
              style={{ backgroundColor: `rgb(0 0 0 / ${background.dim})` }}
            />
          )}
        </div>
      )
    }
    case 'video': {
      // Streaming backgrounds need the online-scenes opt-in (AMB-011.2).
      if (!onlineScenesEnabled) {
        return <StillFallback hash={background.posterHash} resolveAsset={resolveAsset} />
      }
      const url = resolveAsset?.(background.assetHash)
      if (!url) return <StillFallback hash={background.posterHash} resolveAsset={resolveAsset} />
      return (
        <video
          src={url}
          className="absolute inset-0 h-full w-full object-cover"
          autoPlay={!reducedMotion}
          muted
          loop
          playsInline
        />
      )
    }
    case 'embed': {
      // Embeds stream from the provider and leak the viewer's IP; they only
      // render after the online-scenes opt-in, with a privacy note (AMB-011).
      if (!onlineScenesEnabled || !embedAllowed) {
        return <StillFallback hash={background.fallbackHash} resolveAsset={resolveAsset} />
      }
      return (
        <iframe
          className="absolute inset-0 h-full w-full"
          src={`https://www.youtube-nocookie.com/embed/${background.videoId}?autoplay=1&mute=1&loop=1&controls=0&playlist=${background.videoId}`}
          title={t('ambient.background.videoTitle')}
          allow="autoplay; encrypted-media"
          sandbox={AMBIENT_FRAME_SANDBOX}
        />
      )
    }
  }
}

/** Still image for gated kinds; neutral dark when the asset is unknown. */
function StillFallback({
  hash,
  resolveAsset,
}: {
  hash: string
  resolveAsset?: (hash: string) => string | undefined
}) {
  const url = resolveAsset?.(hash)
  if (!url) return <div className="absolute inset-0 bg-neutral-900" />
  return <img src={url} alt="" className="absolute inset-0 h-full w-full object-cover" />
}

/**
 * The scene's background with crossfade. Keeps the previous layer mounted
 * under the new one for the plan's duration whenever the document changes.
 */
export function SceneBackgroundView({
  background,
  onlineScenesEnabled = false,
  resolveAsset,
  className = '',
}: {
  background: SceneBackground
  onlineScenesEnabled?: boolean
  resolveAsset?: (hash: string) => string | undefined
  className?: string
}) {
  const reducedMotion = useStillness()
  const power = useScenePower()
  // One rule for a scene change (AMB-1101): the motion law decides whether the fade runs and for
  // how long. Reduced motion shortens it to the law's cap; a hidden tab, or a low battery that is
  // not charging, drops it and the new layer is drawn immediately.
  const decision = motionDecision({
    kind: 'fade',
    durationMs: SCENE_FADE_MS,
    reducedMotion,
    hidden: power.reason === 'tab-hidden',
    lowBattery: power.reason === 'low-battery',
    animatedElements: 0,
  })
  const fadeMs = decision.animate ? decision.durationMs : 0
  const [layers, setLayers] = useState<Array<{ key: number; background: SceneBackground }>>([
    { key: 0, background },
  ])
  const counter = useRef(1)

  useEffect(() => {
    const latest = layers[layers.length - 1]
    if (latest && latest.background === background) return
    const key = counter.current++
    if (fadeMs === 0) {
      // Instant or deferred by the rule: no fade, swap immediately (AMB-001 acceptance).
      setLayers([{ key, background }])
      return
    }
    setLayers((prev) => [...prev.slice(-1), { key, background }])
    const timer = setTimeout(() => {
      setLayers((prev) => prev.filter((layer) => layer.key === key))
    }, fadeMs + 60)
    return () => clearTimeout(timer)
    // deps intentionally pinned to the renderer lifecycle
  }, [background, fadeMs])

  return (
    <div className={`absolute inset-0 overflow-hidden ${className}`} aria-hidden="true">
      {layers.map((layer, index) => {
        const isTop = index === layers.length - 1
        return (
          <div
            key={layer.key}
            className="absolute inset-0 transition-opacity"
            style={{
              opacity: isTop ? 1 : undefined,
              transitionDuration: `${fadeMs}ms`,
              // New layer fades in from transparent on mount.
              ...(isTop && layers.length > 1
                ? { animation: `scene-fade-in ${fadeMs}ms ease-out` }
                : {}),
            }}
          >
            <BackgroundLayer
              background={layer.background}
              onlineScenesEnabled={onlineScenesEnabled}
              resolveAsset={resolveAsset}
              reducedMotion={reducedMotion}
              paused={power.paused}
            />
          </div>
        )
      })}
    </div>
  )
}
