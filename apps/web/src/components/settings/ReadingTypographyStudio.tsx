'use client'

/**
 * Settings > Study: the reading-typography studio (spec 13, settings > study).
 *
 * Why this shape. Six rows of label + select + hint filled a screen and said the same thing twice,
 * and nothing on the page showed what the choices do to text. So the sample comes first, set in the
 * app's own reading text, and the six choices are compact segmented rows under it. The text-size
 * stepper sits on the sample itself: size is the one number a reader adjusts while looking at text,
 * and it is the same setting Appearance writes, so the preview cannot disagree with the reader.
 *
 * One source of truth per setting. Every control writes the stored id (`writeStoredSetting`), and
 * `AppearanceApplier` turns the stored value into the `--lh-reading-*` custom properties on
 * `<html>`; `globals.css` paints `.lh-reading-text` from those. The preview is the same
 * `ReadingTextSample` the reader's own panel draws, so there is no second styling path to drift.
 * The size stepper writes `appearance.font-scale`, the same setting Appearance > Text size writes.
 *
 * Where each library component is used, and the job it does:
 * - Magic UI `BlurFade` — the sample card's one-time entrance, so it arrives rather than appears.
 * - React Bits `SplitText` (GSAP under it) — the sample heading rises word by word once, marking
 *   where the sample starts.
 * - Motion Primitives `TextEffect` — the "Live preview" eyebrow fades in word by word once.
 * - Motion Primitives `SlidingNumber` — the text-size percentage rolls from one step to the next, so
 *   a value that changed is read as a change rather than as a different string.
 * - React Bits `StarBorder` (the masked ring in `globals.css`) — one light travels round the chosen
 *   segment, so the choice in a row is visible without a second label.
 * - Motion — the chosen pill morphs between choices (`layoutId`), the hint line crossfades, and the
 *   sample settles once per change instead of animating on every render.
 *
 * Not here, on purpose: a pointer-following spotlight. The sample is the thing being read, and the
 * motion catalog's second rule is that nothing moves or dims the text a person is reading.
 *
 * Registered as `settings.readingTypography` and `settings.readingSizeStepper` in the motion
 * registry.
 */

import React, { useEffect, useId, useRef, useState } from 'react'
import { optionKey } from '@learning-hub/core/settings/l3-definitions'
import { SETTINGS_REGISTRY } from '@learning-hub/core/settings/registry'
import type { SettingDef } from '@learning-hub/core/settings/registry'
import { FONT_SCALE_PERCENT, FONT_SCALES } from '@learning-hub/core/settings/appearance'
import type { FontScale } from '@learning-hub/core/settings/appearance'
import { AnimatePresence, duration, ease, motion, useAnimationControls } from '@/motion'
import { motionOK } from '@/lib/motion'
import { SegmentedControl, SegmentedItem, SegmentedPill } from '@/components/ui/toggle-group'
import { BlurFade } from '@/components/magicui/blur-fade'
import { TextEffect } from '@/components/motion-primitives/text-effect'
import { SlidingNumber } from '@/components/motion-primitives/sliding-number'
import SplitText from '@/components/reactbits/SplitText/SplitText'
import { ReadingTextSample } from '@/components/reading/ReadingTextSample'
import { useStoredSetting, writeStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'

/** The six choices, in the order they are read: the four that shape a line, then the two below it. */
const CONTROLS = [
  'study.reading-leading',
  'study.reading-measure',
  'study.reading-align',
  'study.letter-spacing-setting',
  'study.paragraph-spacing-setting',
  'study.hyphenation-preference',
] as const

type ControlId = (typeof CONTROLS)[number]

/** Every value the preview paints with, as one string: the identity of "the preview changed". */
function useReadingSignature(): string {
  const leading = useStoredSetting<string>('study.reading-leading')
  const measure = useStoredSetting<string>('study.reading-measure')
  const align = useStoredSetting<string>('study.reading-align')
  const tracking = useStoredSetting<string>('study.letter-spacing-setting')
  const paragraph = useStoredSetting<string>('study.paragraph-spacing-setting')
  const hyphenation = useStoredSetting<string>('study.hyphenation-preference')
  return [leading, measure, align, tracking, paragraph, hyphenation].join('|')
}

/**
 * The text size, on the app's own scale (`appearance.font-scale`): the same four steps Appearance
 * writes, reachable where the text they change is on screen. It is a stepper rather than a row
 * because the useful gesture is "a bit bigger" while reading, not choosing among four names.
 */
function SizeStepper() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const scale = useStoredSetting<string>('appearance.font-scale')
  const index = Math.max(
    0,
    FONT_SCALES.indexOf(
      (FONT_SCALES as readonly string[]).includes(scale) ? (scale as FontScale) : 'default',
    ),
  )
  const percent = FONT_SCALE_PERCENT[FONT_SCALES[index]] ?? 100
  const step = (delta: number) => {
    const next = FONT_SCALES[Math.min(FONT_SCALES.length - 1, Math.max(0, index + delta))]
    if (next && next !== scale) writeStoredSetting('appearance.font-scale', next)
  }
  const button =
    'inline-flex h-6 w-6 items-center justify-center rounded-md text-secondary transition-colors duration-(--duration-fast) hover:text-ac-text focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-(--ac-strong) disabled:opacity-40 [@media(pointer:coarse)]:h-9 [@media(pointer:coarse)]:w-9'
  return (
    <div
      data-setting="appearance.font-scale"
      className="flex items-center gap-0.5"
      role="group"
      aria-label={t('settings.appearance.fontScale.label')}
    >
      <button
        type="button"
        className={button}
        onClick={() => step(-1)}
        disabled={index === 0}
        aria-label={t('settings.study.readingPreview.smaller')}
      >
        <span aria-hidden="true" className="text-11">
          A−
        </span>
      </button>
      <span
        className="flex w-10 items-center justify-center text-11 text-secondary"
        data-testid="reading-size-percent"
      >
        <SlidingNumber value={percent} />
        <span aria-hidden="true">%</span>
      </span>
      <button
        type="button"
        className={button}
        onClick={() => step(1)}
        disabled={index === FONT_SCALES.length - 1}
        aria-label={t('settings.study.readingPreview.larger')}
      >
        <span aria-hidden="true" className="text-xs">
          A+
        </span>
      </button>
    </div>
  )
}

function Control({
  id,
  hintId,
  active,
  onActivate,
  onLeave,
}: {
  id: ControlId
  hintId: string
  active: boolean
  onActivate: () => void
  onLeave: () => void
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const value = useStoredSetting<string>(id)
  const def = SETTINGS_REGISTRY.get(id) as SettingDef
  const label = t(def.labelKey)
  return (
    <div
      data-setting={id}
      data-active={active ? 'true' : undefined}
      onFocus={onActivate}
      onPointerEnter={onActivate}
      onPointerLeave={onLeave}
      className="flex min-w-0 items-center gap-2.5"
    >
      <p className="w-18 shrink-0 text-11 font-medium text-secondary max-sm:text-10 sm:w-24">
        {label}
      </p>
      <SegmentedControl
        value={value}
        onValueChange={(next) => {
          // Radix sends '' when the active item is pressed again; a setting has no empty state.
          if (next) writeStoredSetting(id, next)
        }}
        aria-label={label}
        aria-describedby={hintId}
        // One row of four at every width. The kit's default is two columns below `sm` so a long
        // option can wrap inside its own pill; here the captions are short and the options are one
        // or two words, and two rows per control is what made the section a screen tall.
        className="flex min-w-0 flex-1"
      >
        {(def.options ?? []).map((option) => {
          const selected = value === option
          const optionLabel = t(optionKey(def, option))
          return (
            <SegmentedItem
              key={option}
              value={option}
              aria-label={optionLabel}
              className="max-sm:w-auto max-sm:flex-1 max-sm:px-1 max-sm:text-10"
            >
              {selected ? <SegmentedPill id={`reading-seg-${id}`} star /> : null}
              <span className="relative">{optionLabel}</span>
            </SegmentedItem>
          )
        })}
      </SegmentedControl>
    </div>
  )
}

export function ReadingTypographyStudio() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const [active, setActive] = useState<ControlId | null>(null)
  const hintId = useId()
  const signature = useReadingSignature()
  const preview = useAnimationControls()
  const settled = useRef(signature)

  // One settle per change: the preview acknowledges the new value and then holds still. The last
  // signature is held in a ref, so the first render is not a change and does not play, and a render
  // that changed something else does not replay the settle.
  useEffect(() => {
    if (settled.current === signature) return
    settled.current = signature
    if (!motionOK()) return
    void preview.start({
      opacity: [0.55, 1],
      transition: { duration: duration.micro / 1000, ease: ease.move },
    })
  }, [signature, preview])

  const activeDef = active ? (SETTINGS_REGISTRY.get(active) as SettingDef) : null

  return (
    <div className="space-y-2.5" data-testid="reading-typography-studio">
      <BlurFade duration={0.4} offset={6} blur="4px">
        <figure className="relative overflow-hidden rounded-2xl border border-(--glass-border) bg-(--glass-bg-strong) shadow-[0_1px_0_0_rgba(255,255,255,0.5)_inset,0_18px_38px_-32px_rgba(0,0,0,0.5)]">
          <div className="flex items-center justify-between gap-3 border-b border-(--glass-border) bg-black/[0.025] px-2.5 py-1.5 sm:px-4 dark:bg-white/[0.03]">
            <TextEffect
              as="span"
              per="word"
              preset="fade"
              speedReveal={1.6}
              className="text-11 font-semibold uppercase tracking-wide text-tertiary"
            >
              {t('settings.study.readingPreview.eyebrow')}
            </TextEffect>
            <SizeStepper />
          </div>
          <motion.div
            animate={preview}
            initial={{ opacity: 1 }}
            className="px-3.5 py-2.5 sm:px-6 sm:py-4"
          >
            <ReadingTextSample
              hideSecondOnNarrow
              heading={
                <SplitText
                  text={t('settings.study.readingPreview.heading')}
                  tag="p"
                  splitType="words"
                  effect="rise"
                  mask
                  trigger="load"
                  duration={0.55}
                  delay={40}
                  textAlign="start"
                  className="text-lg font-semibold"
                />
              }
            />
          </motion.div>
        </figure>
      </BlurFade>

      <div>
        <div className="grid gap-x-8 gap-y-2.5 sm:grid-cols-2">
          {CONTROLS.map((id) => (
            <Control
              key={id}
              id={id}
              hintId={hintId}
              active={active === id}
              onActivate={() => setActive(id)}
              onLeave={() => setActive((current) => (current === id ? null : current))}
            />
          ))}
        </div>
        {/* One hint line, and only while a control is under the pointer or focused: it is the
            description of that control, not a sentence repeated under all six. */}
        <div id={hintId} data-testid="reading-typography-hint" className="text-xs text-secondary">
          <AnimatePresence mode="wait" initial={false}>
            {activeDef ? (
              <motion.p
                key={active}
                initial={{ opacity: 0, y: 2 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -2 }}
                transition={{ duration: duration.micro / 1000, ease: ease.move }}
                className="pt-2"
              >
                {t(activeDef.descriptionKey)}
              </motion.p>
            ) : null}
          </AnimatePresence>
        </div>
      </div>
    </div>
  )
}
