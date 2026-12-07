'use client'

/**
 * Settings > Study: the reading-typography studio (spec 13, settings > study).
 *
 * Why this shape: six rows of label + select + hint filled a screen and said the same thing six
 * times, and nothing on the page showed what the choices do to text. So the sample comes first and
 * the six controls are compact segmented rows under it.
 *
 * One source of truth per setting. Every control writes the stored id (`writeStoredSetting`), and
 * `AppearanceApplier` turns the stored value into the `--lh-reading-*` custom properties on
 * `<html>`; `globals.css` paints `.lh-reading-text` from those. The preview is the same
 * `ReadingTextSample` the reader's own panel draws, so there is no second styling path to drift.
 *
 * Motion, and where each library is used:
 * - Magic UI `BlurFade` — the preview card's one-time entrance.
 * - React Bits `SplitText` (GSAP under the hood) — the sample heading rises word by word once.
 * - Motion Primitives `TextEffect` — the "Live preview" eyebrow fades in word by word once.
 * - Motion (framer) — the selected pill morphs between choices (`layoutId`), the hint line
 *   crossfades, and the preview settles once per change instead of animating on every render.
 *
 * Registered as `settings.readingTypography` in the motion registry.
 */

import React, { useEffect, useId, useRef, useState } from 'react'
import { optionKey } from '@learning-hub/core/settings/l3-definitions'
import { SETTINGS_REGISTRY } from '@learning-hub/core/settings/registry'
import type { SettingDef } from '@learning-hub/core/settings/registry'
import { AnimatePresence, duration, ease, motion, useAnimationControls } from '@/motion'
import { motionOK } from '@/lib/motion'
import { SegmentedControl, SegmentedItem, SegmentedPill } from '@/components/ui/toggle-group'
import { BlurFade } from '@/components/magicui/blur-fade'
import { TextEffect } from '@/components/motion-primitives/text-effect'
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

function Control({
  id,
  hintId,
  onActivate,
}: {
  id: ControlId
  hintId: string
  onActivate: () => void
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const value = useStoredSetting<string>(id)
  const def = SETTINGS_REGISTRY.get(id) as SettingDef
  const label = t(def.labelKey)
  return (
    <div data-setting={id} onFocus={onActivate} onPointerDown={onActivate} className="min-w-0">
      <p className="text-11 font-semibold uppercase tracking-wide text-tertiary">{label}</p>
      <SegmentedControl
        value={value}
        onValueChange={(next) => {
          // Radix sends '' when the active item is pressed again; a setting has no empty state.
          if (next) writeStoredSetting(id, next)
        }}
        aria-label={label}
        aria-describedby={hintId}
        className="mt-1.5"
      >
        {(def.options ?? []).map((option) => {
          const selected = value === option
          const optionLabel = t(optionKey(def, option))
          return (
            <SegmentedItem key={option} value={option} aria-label={optionLabel}>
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
  const mounted = useRef(false)

  // One settle per change: the preview acknowledges the new value and then holds still. The first
  // render is not a change, so it does not play. `signature` is the change signal, not a value the
  // body reads: the preview is driven by the controls, and the effect has to run when the reading
  // settings change, so it stays in the list on purpose.
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true
      return
    }
    if (!motionOK()) return
    void preview.start({
      opacity: [0.55, 1],
      transition: { duration: duration.micro / 1000, ease: ease.move },
    })
  }, [signature, preview])

  const activeDef = active ? (SETTINGS_REGISTRY.get(active) as SettingDef) : null
  const hint = activeDef
    ? t(activeDef.descriptionKey)
    : t('settings.study.readingPreview.hint')

  return (
    <div className="space-y-4" data-testid="reading-typography-studio">
      <BlurFade duration={0.4} offset={6} blur="4px">
        <div className="relative overflow-hidden rounded-xl border border-(--glass-border) bg-(--glass-bg) px-4 py-4 sm:px-6 sm:py-5">
          <TextEffect
            as="span"
            per="word"
            preset="fade"
            speedReveal={1.6}
            className="text-11 font-semibold uppercase tracking-wide text-tertiary"
          >
            {t('settings.study.readingPreview.eyebrow')}
          </TextEffect>
          <motion.div animate={preview} initial={{ opacity: 1 }} className="mt-2">
            <ReadingTextSample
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
        </div>
      </BlurFade>

      <div>
        <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
          {CONTROLS.map((id) => (
            <Control key={id} id={id} hintId={hintId} onActivate={() => setActive(id)} />
          ))}
        </div>
        {/* One hint line, and it is the description of whichever control the person is on. */}
        <div
          id={hintId}
          data-testid="reading-typography-hint"
          className="mt-3 min-h-4 text-xs text-secondary"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.p
              key={active ?? 'default'}
              initial={{ opacity: 0, y: 2 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -2 }}
              transition={{ duration: duration.micro / 1000, ease: ease.move }}
            >
              {hint}
            </motion.p>
          </AnimatePresence>
        </div>
      </div>
    </div>
  )
}
