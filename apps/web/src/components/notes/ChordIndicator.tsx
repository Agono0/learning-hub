'use client'

/**
 * Small status pill shown while a chord is half typed (for example after `g`
 * in `g d`). It listens to the same keydown stream as the hotkey hook, but
 * only to show progress: the real matching stays in `useHotkeys`. It hides
 * itself after the chord timeout or on any non-chord key.
 */
import { useEffect, useState } from 'react'
import { CHORD_TIMEOUT_MS, ChordMatcher, effectiveKeymap } from '@learning-hub/core/commands/keymap'
import { formatHotkey } from '@learning-hub/core/commands/hotkeys'
import { type KeyEventLike } from '@learning-hub/core/commands/hotkeys'
import { commandBus } from '@/lib/command-bus'
import { isTypingTarget, useOverrides } from '@/lib/use-hotkeys'
import { detectPlatform } from '@/lib/platform'

export function ChordIndicator() {
  const overrides = useOverrides()
  const [steps, setSteps] = useState<string[]>([])

  useEffect(() => {
    const platform = detectPlatform()
    const keymap = effectiveKeymap(commandBus.all(), overrides)
    // Only multi-step bindings can be "pending"; single steps resolve at once.
    const chords = new Map([...keymap].filter(([, k]) => k.includes(' ')))
    if (chords.size === 0) return
    const matcher = new ChordMatcher(platform)
    matcher.setBindings(chords)
    let timer: ReturnType<typeof setTimeout> | null = null
    const onKey = (event: KeyboardEvent) => {
      if (isTypingTarget(event.target) || event.defaultPrevented) return
      const result = matcher.feed(event as KeyEventLike, (id) => commandBus.isAvailable(id))
      if (timer) clearTimeout(timer)
      if (result.kind === 'pending') {
        setSteps(result.steps.map((s) => formatHotkey(s, platform)))
        timer = setTimeout(() => setSteps([]), CHORD_TIMEOUT_MS)
      } else setSteps([])
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      if (timer) clearTimeout(timer)
    }
  }, [overrides])

  if (steps.length === 0) return null
  return (
    <div
      role="status"
      className="fixed inset-x-0 bottom-4 z-[70] mx-auto w-fit rounded-full border border-neutral-200 bg-white px-3 py-1 font-mono text-xs shadow-lg dark:border-(--hub-border) dark:bg-(--hub-panel)"
    >
      {steps.join(' ')} …
    </div>
  )
}

export default ChordIndicator
