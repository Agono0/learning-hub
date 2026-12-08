'use client'

/**
 * The room strip (unit T7): the host's scene, the scene this person actually draws, and the
 * state of the room connection. The host-scene and reconnection rules live in core; this panel
 * keeps the room's state on this device and shows what those rules return. A scene whose pack
 * is not installed here draws the synthesized fallback, and the person's own pick always wins
 * and is never reported to the room.
 */

import { useEffect, useState } from 'react'
import { blockEnds, hostPicks, roomView } from '@learning-hub/core/ambient/room-view'
import { ROOM_FAILED_EVENT, ROOM_RECONNECT_EVENT } from '@learning-hub/core/ambient/room-connection'
import type { RoomSceneState } from '@learning-hub/core/ambient/room-scene'

import { useLocalJson } from '@/lib/local-json'
import { useStoredSetting } from '@/lib/settings-store'
import { Button } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import './ambient-lane-catalogs'

/** The transport reports a room that closed while this device was offline with this event. */
export const ROOM_CLOSED_OFFLINE_EVENT = 'room.closed-offline'

interface RoomState {
  room: RoomSceneState
  localOverride: string | null
  attempt: number
  userLeft: boolean
  roomClosed: boolean
  blockRunning: boolean
}

function readRoom(raw: unknown): RoomState {
  const r = (typeof raw === 'object' && raw !== null ? raw : {}) as Partial<RoomState>
  return {
    room: {
      sceneRef: typeof r.room?.sceneRef === 'string' ? r.room.sceneRef : null,
      pendingSceneRef: typeof r.room?.pendingSceneRef === 'string' ? r.room.pendingSceneRef : null,
    },
    localOverride: typeof r.localOverride === 'string' ? r.localOverride : null,
    attempt: typeof r.attempt === 'number' && r.attempt >= 0 ? Math.floor(r.attempt) : 0,
    userLeft: r.userLeft === true,
    roomClosed: r.roomClosed === true,
    blockRunning: r.blockRunning === true,
  }
}

export function RoomScenePanel({
  scenes,
  floating = false,
}: {
  scenes: { id: string; name: string }[]
  floating?: boolean
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const [state, setState] = useLocalJson('ambient.room', readRoom)
  const [open, setOpen] = useState(!floating)

  // The room transport reports its own state on window; nothing on this screen fakes it.
  useEffect(() => {
    const failed = () => setState((s) => ({ ...s, attempt: s.attempt + 1 }))
    const back = () => setState((s) => ({ ...s, attempt: 0 }))
    const closed = () => setState((s) => ({ ...s, roomClosed: true }))
    window.addEventListener(ROOM_FAILED_EVENT, failed)
    window.addEventListener(ROOM_RECONNECT_EVENT, back)
    window.addEventListener(ROOM_CLOSED_OFFLINE_EVENT, closed)
    return () => {
      window.removeEventListener(ROOM_FAILED_EVENT, failed)
      window.removeEventListener(ROOM_RECONNECT_EVENT, back)
      window.removeEventListener(ROOM_CLOSED_OFFLINE_EVENT, closed)
    }
    // Deps are []: setState is stable.
  }, [])

  const view = roomView({
    room: state.room,
    installedSceneIds: scenes.map((s) => s.id),
    localOverride: state.localOverride,
    connection: {
      attempt: state.attempt,
      userLeft: state.userLeft,
      roomClosedWhileOffline: state.roomClosed,
    },
  })
  const nameOf = (id: string | null) => scenes.find((s) => s.id === id)?.name ?? id ?? ''

  const body = (
    <section
      aria-label={t('t7.room.title')}
      className="mt-6 grid grid-cols-[minmax(0,6rem)_minmax(0,1fr)] sm:grid-cols-[11rem_1fr] items-center gap-x-3 gap-y-3 rounded-2xl border border-line bg-white/90 p-4 text-sm text-neutral-900 dark:bg-neutral-900/90 dark:text-neutral-100"
    >
      <h2 className="col-span-2 font-semibold">{t('t7.room.title')}</h2>
      <label className="contents">
        <span>{t('t7.room.hostScene')}</span>
        <select
          className="input w-full max-w-48 justify-self-start"
          value={state.room.sceneRef ?? ''}
          onChange={(e) => {
            if (!e.target.value) return
            const out = hostPicks(state.room, e.target.value, state.blockRunning)
            setState({ ...state, room: out.room })
          }}
        >
          <option value="">{t('t7.room.none')}</option>
          {scenes.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
          {state.room.sceneRef && !scenes.some((s) => s.id === state.room.sceneRef) ? (
            <option value={state.room.sceneRef}>{state.room.sceneRef}</option>
          ) : null}
        </select>
      </label>
      <label className="contents">
        <span>{t('t7.room.blockRunning')}</span>
        <input
          type="checkbox"
          className="h-6 w-6 justify-self-start"
          checked={state.blockRunning}
          onChange={(e) => setState({ ...state, blockRunning: e.target.checked })}
        />
      </label>
      {state.room.pendingSceneRef ? (
        <p className="col-span-2">
          {t('t7.room.pending', { name: nameOf(state.room.pendingSceneRef) })}{' '}
          <Button
            variant="ghost"
            onClick={() => setState({ ...state, room: blockEnds(state.room), blockRunning: false })}
          >
            {t('t7.room.endBlock')}
          </Button>
        </p>
      ) : null}
      <label className="contents">
        <span>{t('t7.room.mine')}</span>
        <select
          className="input w-full max-w-48 justify-self-start"
          value={state.localOverride ?? ''}
          onChange={(e) => setState({ ...state, localOverride: e.target.value || null })}
        >
          <option value="">{t('t7.room.followHost')}</option>
          {scenes.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </label>
      <p className="col-span-2" role="status" data-source={view.scene.source}>
        {view.scene.source === 'none'
          ? t('t7.room.drawsNone')
          : t(`t7.room.source.${view.scene.source}`, { name: nameOf(view.scene.sceneRef) })}
      </p>
      <p className="col-span-2 text-xs opacity-70">{t('t7.room.nameOnly')}</p>
      <label className="contents">
        <span>{t('t7.room.left')}</span>
        <input
          type="checkbox"
          className="h-6 w-6 justify-self-start"
          checked={state.userLeft}
          onChange={(e) => setState({ ...state, userLeft: e.target.checked })}
        />
      </label>
      {view.connection.action === 'manual-retry' ? (
        <div className="col-start-2">
          <Button variant="ghost" onClick={() => setState({ ...state, attempt: 0 })}>
            {t('t7.room.retryNow')}
          </Button>
        </div>
      ) : null}
      <p className="col-span-2" role="status" data-action={view.connection.action}>
        {view.connection.action === 'retry'
          ? state.attempt === 0
            ? t('t7.room.connected')
            : t('t7.room.retrying', { seconds: Math.round(view.connection.delayMs / 1000) })
          : view.connection.action === 'stay-out'
            ? t('t7.room.stayOut')
            : t(view.connection.messageKey ?? 't7.room.connected')}
      </p>
      <p className="col-span-2 text-xs opacity-70">{t('t7.room.personal')}</p>
    </section>
  )

  if (!floating) return body
  return (
    <div className="fixed bottom-40 start-4 z-[60] max-w-sm sm:bottom-4">
      <Button
        variant="ghost"
        className="dark bg-black/50 text-white/90 hover:bg-black/70 hover:text-white"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
      >
        {t('t7.room.title')}
      </Button>
      {open ? body : null}
    </div>
  )
}
