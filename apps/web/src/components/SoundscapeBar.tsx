'use client'

/**
 * The phone scene row (spec 08 ambient focus, AMB-10300 to AMB-10304, AMB-10601). One row of
 * scene names that scrolls sideways; a press chooses at once; a scene whose sound is missing
 * keeps its name with a word mark and a press on it says one line. The rules live in
 * `@learning-hub/core/focus-soundscape`; this file only draws them.
 */
import { useEffect, useRef, useState } from 'react'
import {
  buildSceneRow,
  isArabic,
  missingSceneLine,
  resolveRowPress,
} from '@learning-hub/core/focus-soundscape'
import { useStoredSetting } from '@/lib/settings-store'

export interface SoundscapeBarProps {
  rows: readonly { id: string; name: string }[]
  currentId: string | null
  /** Scenes whose sound is not on this device. Empty when the caller cannot tell. */
  missingIds?: readonly string[]
  onSelect: (id: string) => void
  className?: string
}

const COPY = {
  en: {
    label: 'Scenes',
    missingMark: 'Not on this device',
  },
  ar: {
    label: 'المشاهد',
    missingMark: 'غير موجود على هذا الجهاز',
  },
} as const

export function SoundscapeBar({ rows, currentId, missingIds = [], onSelect, className }: SoundscapeBarProps) {
  const locale = useStoredSetting<string>('language.locale')
  const ar = isArabic(locale)
  const copy = ar ? COPY.ar : COPY.en
  const model = buildSceneRow(rows, currentId, missingIds)
  const [notice, setNotice] = useState<string | null>(null)
  const chosenRef = useRef<HTMLButtonElement | null>(null)

  // The row opens with the chosen scene in view (AMB-10300 rule 1, AMB-10303 rule 7).
  useEffect(() => {
    chosenRef.current?.scrollIntoView?.({ inline: 'nearest', block: 'nearest' })
  }, [currentId])

  const press = (index: number) => {
    const result = resolveRowPress(model.items, index)
    if (result.kind === 'choose') {
      setNotice(null)
      onSelect(result.id)
      return
    }
    if (result.kind === 'missing') {
      const item = model.items[index]
      setNotice(missingSceneLine(item.name, locale))
    }
  }

  return (
    <section aria-label={copy.label} dir={ar ? 'rtl' : 'ltr'} className={className}>
      <div role="group" aria-label={copy.label} className="flex gap-2 overflow-x-auto pb-2">
        {model.items.map((item, index) => (
          <button
            key={item.id}
            type="button"
            ref={index === model.scrollToIndex ? chosenRef : undefined}
            aria-pressed={item.chosen}
            onClick={() => press(index)}
            className={`min-h-11 min-w-11 shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-start text-sm ${
              item.chosen ? 'font-bold underline' : 'font-normal'
            }`}
          >
            <span className="block max-w-40 overflow-hidden text-ellipsis">{item.name}</span>
            {item.missing && <span className="block text-xs opacity-70">{copy.missingMark}</span>}
          </button>
        ))}
      </div>
      {notice && (
        <p role="status" className="text-sm">
          {notice}
        </p>
      )}
    </section>
  )
}
