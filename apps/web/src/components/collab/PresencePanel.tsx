'use client'
import React, { useEffect, useRef, useState } from 'react'
import {
  HEARTBEAT_MS,
  deriveTabState,
  type PresenceState,
} from '@learning-hub/core/collab-presence'
import { apiGet, apiSend } from '@/lib/transport'
import { PresencePanelView, type PresencePerson, type Translate } from './PresenceStack'

interface Snapshot {
  self: string
  participants: PresencePerson[]
}

const DEVICE_KEY = 'collab.device-id'

function randomId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

/** One id per install, one per tab. Neither is a secret and neither proves who the person is. */
export function ids(): { deviceId: string; tabId: string } {
  let deviceId = randomId()
  let tabId = randomId()
  try {
    deviceId = window.localStorage.getItem(DEVICE_KEY) ?? deviceId
    window.localStorage.setItem(DEVICE_KEY, deviceId)
    tabId = window.sessionStorage.getItem('collab.tab-id') ?? tabId
    window.sessionStorage.setItem('collab.tab-id', tabId)
  } catch {
    // Storage blocked: ids last for this page load only.
  }
  return { deviceId, tabId }
}

function editableFocused(): boolean {
  const el = document.activeElement
  if (!el || el === document.body) return false
  return (
    (el as HTMLElement).isContentEditable ||
    el.tagName === 'TEXTAREA' ||
    (el.tagName === 'INPUT' && (el as HTMLInputElement).type === 'text')
  )
}

/**
 * Presence for the open page: a heartbeat every 15 s while the tab is visible, an immediate beat
 * when the state changes, and a clean close on leave. A failed beat never blocks editing; the panel
 * only says presence is unavailable.
 */
export function PagePresencePanel({
  workspaceId,
  pageId,
  canEdit,
  t,
}: {
  workspaceId: string
  pageId: string
  canEdit: boolean
  t: Translate
}) {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [hidden, setHidden] = useState(false)
  const lastInput = useRef(Date.now())
  const lastTyped = useRef<number | null>(null)
  const lastState = useRef<PresenceState | null>(null)
  // The translator is rebuilt on every render of the page; the effects must not restart for it.
  const tRef = useRef(t)
  tRef.current = t

  useEffect(() => {
    const { deviceId, tabId } = ids()
    const base = `/api/collab/presence?workspaceId=${encodeURIComponent(workspaceId)}`
    let stopped = false
    lastInput.current = Date.now()

    const compute = (): PresenceState =>
      deriveTabState({
        visible: document.visibilityState !== 'hidden',
        focusedBlockId: editableFocused() ? 'focused' : null,
        lastInputAt: lastInput.current,
        lastTypedAt: lastTyped.current,
        canEdit,
        invisible: hidden,
        now: Date.now(),
      })

    const beat = async () => {
      if (stopped) return
      const state = compute()
      lastState.current = state
      try {
        const next = await apiSend<Snapshot>(base, 'POST', { pageId, deviceId, tabId, state })
        if (!stopped) {
          setSnapshot(next)
          setError(null)
        }
      } catch {
        if (!stopped) setError(tRef.current('collab.presence.failed'))
      }
    }

    const onInput = (e: Event) => {
      lastInput.current = Date.now()
      if (e.type === 'keydown') lastTyped.current = Date.now()
    }
    const onChange = () => {
      if (compute() !== lastState.current) void beat()
    }
    const close = () => {
      void apiSend(
        `${base}&pageId=${encodeURIComponent(pageId)}&deviceId=${encodeURIComponent(deviceId)}&tabId=${encodeURIComponent(tabId)}`,
        'DELETE',
      ).catch(() => undefined)
    }

    const events = ['keydown', 'pointerdown', 'scroll'] as const
    events.forEach((n) => window.addEventListener(n, onInput, { passive: true }))
    document.addEventListener('visibilitychange', onChange)
    document.addEventListener('focusin', onChange)
    document.addEventListener('focusout', onChange)
    window.addEventListener('pagehide', close)
    void beat()
    const timer = window.setInterval(() => {
      // Idle can arrive between beats; the timer re-derives the state every time.
      if (document.visibilityState !== 'hidden') void beat()
      else if (compute() !== lastState.current) void beat()
    }, HEARTBEAT_MS)
    return () => {
      stopped = true
      window.clearInterval(timer)
      events.forEach((n) => window.removeEventListener(n, onInput))
      document.removeEventListener('visibilitychange', onChange)
      document.removeEventListener('focusin', onChange)
      document.removeEventListener('focusout', onChange)
      window.removeEventListener('pagehide', close)
      close()
    }
  }, [workspaceId, pageId, canEdit, hidden])

  // A refresh read keeps the list current between this tab's own beats.
  useEffect(() => {
    const base = `/api/collab/presence?workspaceId=${encodeURIComponent(workspaceId)}&pageId=${encodeURIComponent(pageId)}`
    const timer = window.setInterval(() => {
      apiGet<Snapshot>(base)
        .then((next) => setSnapshot(next))
        .catch(() => undefined)
    }, HEARTBEAT_MS)
    return () => window.clearInterval(timer)
  }, [workspaceId, pageId])

  return (
    <PresencePanelView
      people={snapshot?.participants ?? []}
      self={snapshot?.self ?? ''}
      loading={snapshot === null && error === null}
      error={error}
      hidden={hidden}
      onHiddenChange={setHidden}
      t={tRef.current}
    />
  )
}
