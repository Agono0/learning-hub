'use client'

/**
 * Global hotkey hook. Mount once (AppShell). It feeds keydown events into the
 * core `ChordMatcher` using the effective keymap (defaults + overrides) and
 * runs the matching command on the bus.
 *
 * Typing guard: while focus is in an input, textarea, select or
 * contenteditable, only bindings that include a command modifier (mod, ctrl,
 * alt, meta) or are function keys fire. Bare-key chords such as `g d` stay
 * quiet so they never eat typed text.
 */
import { useEffect, useMemo, useSyncExternalStore } from 'react'
import {
  ChordMatcher,
  effectiveKeymap,
  type KeymapOverrides,
} from '@learning-hub/core/commands/keymap'
import { parseHotkey } from '@learning-hub/core/commands/hotkeys'
import type { KeyEventLike } from '@learning-hub/core/commands/hotkeys'
import { commandBus } from './command-bus'
import { runCommand } from './command-usage'
import {
  getOverridesSnapshot,
  getServerOverridesSnapshot,
  subscribeOverrides,
} from './hotkey-store'
import { detectPlatform } from './platform'

/** True when the event target is somewhere the user types text. */
export function isTypingTarget(target: EventTarget | null): boolean {
  const el = target as { tagName?: string; isContentEditable?: boolean } | null
  if (!el || !el.tagName) return false
  const tag = el.tagName.toLowerCase()
  return tag === 'input' || tag === 'textarea' || tag === 'select' || el.isContentEditable === true
}

/** Whether a hotkey may fire while the user is typing. */
export function firesWhileTyping(hotkey: string): boolean {
  const steps = parseHotkey(hotkey)
  if (!steps) return false
  const first = steps[0]!
  return first.mod || first.meta || first.ctrl || first.alt || /^f\d+$/.test(first.key)
}

/** The live, subscribed overrides. */
export function useOverrides(): KeymapOverrides {
  return useSyncExternalStore(subscribeOverrides, getOverridesSnapshot, getServerOverridesSnapshot)
}

export function useHotkeys(): void {
  const overrides = useOverrides()
  const version = useSyncExternalStore(
    (l) => commandBus.subscribe(l),
    () => commandBus.snapshot(),
    () => 0,
  )
  const keymap = useMemo(() => {
    // `version` changes when definitions are added at runtime: it re-runs this, it is not an input.
    void version
    return effectiveKeymap(commandBus.all(), overrides)
  }, [overrides, version])

  useEffect(() => {
    const matcher = new ChordMatcher(detectPlatform())
    matcher.setBindings(keymap)
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing) return
      const typing = isTypingTarget(event.target)
      const result = matcher.feed(event as KeyEventLike, (id) => {
        if (!commandBus.isAvailable(id)) return false
        const key = keymap.get(id)
        return !(typing && key && !firesWhileTyping(key))
      })
      if (result.kind === 'none') return
      event.preventDefault()
      if (result.kind === 'match') void runCommand(result.id, { source: 'hotkey' })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [keymap])
}

/** Register a handler for `id` while the component is mounted. */
export function useCommand(id: string, handler: Parameters<typeof commandBus.register>[1]): void {
  useEffect(() => commandBus.register(id, handler), [id, handler])
}
