'use client'

/**
 * The room's host tools (spec SOC-1301 to SOC-1304): seats, the lock, the roster with mute,
 * remove and co-host, and the people waiting for a seat.
 *
 * Every control here is a request, not a local change: the frame goes to the room object, which
 * applies the rule and broadcasts the new state. A refusal comes back as `host_refused` and the
 * screen shows it, so a button that did nothing never looks like it worked.
 *
 * The seam that carries that frame is not proven end to end. The frame this panel sends is pinned
 * by `apps/web/tests/dom/online-room-host-tools.test.tsx`, and the handler that applies it by
 * `apps/worker/tests/study-room-host-tools.test.ts`, with the same literals written out in both:
 * rename `host_action` or one of its actions on either side and both suites stay green while the
 * control goes dead. A test that carried the page's own frame into a real `StudyRoom` was written
 * and dropped, because `apps/worker/src/study-room.ts` needs Cloudflare's `WebSocket` attachment
 * methods and `ResponseInit.webSocket`, which apps/web's tsconfig does not carry, so
 * `node scripts/typecheck-closure.mjs --changed --group` fails on the worker file the moment a web
 * test imports it. Closing the gap needs a shared frame type both sides are checked against, or a
 * harness that runs the room object outside the web program.
 */
import type { StudyRoomState } from '@learning-hub/core/online'
import { MAX_ROOM_CAPACITY, MIN_ROOM_CAPACITY } from '@learning-hub/core/groups/room-host'
import { Badge, Button } from '@/ui'
import { OnlineIdentityLabel } from '@/components/OnlineIdentityLabel'
import { isHost, mayUseHostTools, roleOf, seatCounts } from '@/lib/rooms-host-view'
import './rooms-lane-catalogs'

/** One request to the room. The server decides; the screen only asks. */
export type RoomHostAction =
  | { action: 'capacity'; value: number }
  | { action: 'lock'; locked: boolean }
  | { action: 'mute' | 'unmute' | 'remove' | 'co_host' | 'unco_host' | 'admit'; target: string }

export interface RoomHostPanelProps {
  room: StudyRoomState
  ownId: string | null
  t: (key: string, params?: Record<string, string | number>) => string
  onAction: (action: RoomHostAction) => void
}

export function RoomHostPanel({ room, ownId, t, onAction }: RoomHostPanelProps) {
  const counts = seatCounts(room)
  const host = isHost(room, ownId)
  const tools = mayUseHostTools(room, ownId)
  const roleLabel = (id: string) => {
    const role = roleOf(room, id)
    if (role === 'host') return t('rooms.host.role.host')
    if (role === 'co_host') return t('rooms.host.role.coHost')
    return t('rooms.host.role.member')
  }

  return (
    <section className="panel space-y-4" aria-labelledby="room-host-heading">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="room-host-heading" className="text-sm font-semibold">
          {t('rooms.host.title')}
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={counts.free === 0 ? 'warning' : 'neutral'}>
            {t('rooms.host.capacityValue', { filled: counts.filled, capacity: counts.capacity })}
          </Badge>
          {room.locked ? <Badge tone="danger">{t('rooms.host.locked')}</Badge> : null}
        </div>
      </div>

      <p className="text-xs text-tertiary">{t('rooms.host.intro')}</p>

      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="label">{t('rooms.host.capacity')}</span>
          <Button
            variant="ghost"
            disabled={!host || room.capacity <= MIN_ROOM_CAPACITY}
            aria-label={t('rooms.host.capacityDown')}
            onClick={() => onAction({ action: 'capacity', value: room.capacity - 1 })}
          >
            −
          </Button>
          <span className="font-mono text-sm" data-testid="room-capacity">
            {counts.capacity}
          </span>
          <Button
            variant="ghost"
            disabled={!host || room.capacity >= MAX_ROOM_CAPACITY}
            aria-label={t('rooms.host.capacityUp')}
            onClick={() => onAction({ action: 'capacity', value: room.capacity + 1 })}
          >
            +
          </Button>
          <Button
            variant={room.locked ? 'secondary' : 'ghost'}
            disabled={!host}
            onClick={() => onAction({ action: 'lock', locked: !room.locked })}
          >
            {room.locked ? t('rooms.host.unlock') : t('rooms.host.lock')}
          </Button>
        </div>
        <p className="text-xs text-tertiary">
          {t('rooms.host.capacityHint', { min: MIN_ROOM_CAPACITY, max: MAX_ROOM_CAPACITY })}
        </p>
        {room.locked ? (
          <p className="text-xs text-secondary" role="status">
            {t('rooms.host.lockedNote')}
          </p>
        ) : null}
      </div>

      <div className="space-y-2">
        <h3 className="label">{t('rooms.host.roster')}</h3>
        <ul className="space-y-2">
          {room.participants.map((p) => {
            const role = roleOf(room, p.id)
            const muted = room.mutedIds.includes(p.id)
            return (
              <li
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-neutral-200 px-3 py-2 text-xs dark:border-(--hub-border)"
              >
                <span className="flex flex-wrap items-center gap-2">
                  <OnlineIdentityLabel alias={p.alias} verified={p.verified} />
                  <Badge tone={role === 'host' ? 'accent' : 'neutral'}>{roleLabel(p.id)}</Badge>
                  {muted ? <Badge tone="warning">{t('rooms.host.muted')}</Badge> : null}
                </span>
                {tools && role !== 'host' && p.id !== ownId ? (
                  <span className="flex flex-wrap items-center gap-1">
                    <Button
                      variant="ghost"
                      onClick={() => onAction({ action: muted ? 'unmute' : 'mute', target: p.id })}
                    >
                      {muted ? t('rooms.host.unmute') : t('rooms.host.mute')}
                    </Button>
                    {host ? (
                      <Button
                        variant="ghost"
                        onClick={() =>
                          onAction({
                            action: role === 'co_host' ? 'unco_host' : 'co_host',
                            target: p.id,
                          })
                        }
                      >
                        {role === 'co_host'
                          ? t('rooms.host.dropCoHost')
                          : t('rooms.host.makeCoHost')}
                      </Button>
                    ) : null}
                    <Button
                      variant="danger"
                      onClick={() => onAction({ action: 'remove', target: p.id })}
                    >
                      {t('rooms.host.remove')}
                    </Button>
                  </span>
                ) : null}
              </li>
            )
          })}
        </ul>
      </div>

      <div className="space-y-2">
        <h3 className="label">{t('rooms.queue.title')}</h3>
        {room.queue.length === 0 ? (
          <p className="text-xs text-tertiary">{t('rooms.queue.empty')}</p>
        ) : (
          <ol className="space-y-1 text-xs">
            {room.queue.map((q, index) => (
              <li key={q.id} className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-tertiary">{index + 1}</span>
                <OnlineIdentityLabel alias={q.alias} />
                <span className="text-tertiary">
                  {t('rooms.queue.position', { position: index + 1, waiting: room.queue.length })}
                </span>
                {q.offeredAt !== null ? (
                  <Badge tone="success">{t('rooms.queue.offered')}</Badge>
                ) : null}
                {tools ? (
                  <Button
                    variant="ghost"
                    aria-label={`${t('rooms.queue.admit')}: ${q.alias}`}
                    onClick={() => onAction({ action: 'admit', target: q.id })}
                  >
                    {t('rooms.queue.admit')}
                  </Button>
                ) : null}
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  )
}
