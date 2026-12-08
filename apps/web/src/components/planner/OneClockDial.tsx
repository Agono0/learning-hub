'use client'

/**
 * `OneClockDial` — the Planner's day as one clock, and the scrubber is the glass on it.
 *
 * The point of this component is that the thing you drag *is* the day. There is no slider next to a
 * chart: the ring is the day (each block is an arc of it), the lens is the cursor on that ring, and
 * moving the lens moves the day. One value lives here — minutes since midnight — and everything
 * reads it: the arcs, the label, the lens angle.
 *
 * The interaction is the deliverable, so it is built the way a real control is built:
 * - pointer drag with capture, so a drag that leaves the ring keeps going;
 * - arrow keys (and Home/End) move the same value, one tick at a time;
 * - the snap to the nearest tick lives in one function and nowhere else;
 * - on release the lens springs to the tick with the drag's own velocity, so a flick carries;
 * - under reduced motion the value still changes and lands on the tick, and only the spring is gone.
 *
 * The lens refracts: it blurs and saturates the ring under it and carries a bright rim, so the arc
 * it sits on bends through it. It is glass doing the job of a handle, not decoration beside one.
 */

import React, { useCallback, useMemo, useRef } from 'react'
import { animate, motion, useMotionValue, useStillness } from '@/motion'

export interface DayBlock {
  id: string
  title: string
  /** Minutes since midnight. */
  startMin: number
  endMin: number
}

export interface OneClockDialProps {
  blocks: DayBlock[]
  /** Minutes since midnight, the one value. */
  valueMin: number
  /**
   * The block the dial is moving, if one is selected. With nothing selected the dial still reads the
   * day - the arcs are the plan, the lens sits at the current time - but a drag moves nothing: a
   * press selects the block under the pointer instead.
   */
  selectedId?: string | null
  /** A press on the ring selects the block under it, or clears the selection with null. */
  onSelectBlock?: (id: string | null) => void
  /** Called with the value as it moves. During a drag this is unsnapped; on release it is a tick. */
  onChangeMin: (min: number) => void
  /** Called once per gesture, after the value has settled on a tick. */
  onCommitMin?: (min: number) => void
  /** Tick size in minutes. The day snaps to these and nothing else. */
  stepMin?: number
  size?: number
  label?: string
}

const DAY = 24 * 60

/** The one place a minute value becomes a tick. Everything that snaps calls this. */
export function snapToTick(min: number, stepMin: number): number {
  const snapped = Math.round(min / stepMin) * stepMin
  return Math.min(Math.max(snapped, 0), DAY - stepMin)
}

const pad2 = (n: number) => String(n).padStart(2, '0')
const clock = (min: number) => `${pad2(Math.floor((min % DAY) / 60))}:${pad2(Math.round(min % 60))}`

export function OneClockDial({
  blocks,
  valueMin,
  selectedId = null,
  onSelectBlock,
  onChangeMin,
  onCommitMin,
  stepMin = 15,
  size = 320,
  label,
}: OneClockDialProps) {
  const stillness = useStillness()
  const dialRef = useRef<HTMLDivElement>(null)
  const dragging = useRef<{
    pointerId: number
    lastMin: number
    lastAt: number
    velocity: number
  } | null>(null)
  // The lens angle is a motion value so the spring can run on the compositor; the value itself is
  // the prop, so there is one source of truth and the spring never owns it.
  const angle = useMotionValue((valueMin / DAY) * 360)

  const r = size / 2
  const ringR = r - 22

  const pointToMin = useCallback(
    (clientX: number, clientY: number): number => {
      const box = dialRef.current?.getBoundingClientRect()
      if (!box) return valueMin
      const dx = clientX - (box.left + box.width / 2)
      const dy = clientY - (box.top + box.height / 2)
      // 0 minutes at the top, running clockwise, which is how a clock reads.
      let deg = (Math.atan2(dy, dx) * 180) / Math.PI + 90
      if (deg < 0) deg += 360
      return (deg / 360) * DAY
    },
    [valueMin],
  )

  const moveTo = useCallback(
    (min: number) => {
      angle.set((min / DAY) * 360)
      onChangeMin(Math.round(min))
    },
    [angle, onChangeMin],
  )

  const blockAt = useCallback(
    (min: number): DayBlock | null =>
      blocks.find((b) => min >= b.startMin && min < b.endMin) ?? null,
    [blocks],
  )

  const onPointerDown = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      const min = pointToMin(event.clientX, event.clientY)
      const pressed = blockAt(min)
      // A press is a selection, not a move. Only a press on the block that is already selected
      // starts a drag, so the first touch never changes the day by accident.
      if (!pressed || pressed.id !== selectedId) {
        onSelectBlock?.(pressed ? pressed.id : null)
        return
      }
      const target = event.currentTarget
      target.setPointerCapture(event.pointerId)
      dragging.current = {
        pointerId: event.pointerId,
        lastMin: min,
        lastAt: performance.now(),
        velocity: 0,
      }
      moveTo(min)
    },
    [blockAt, moveTo, onSelectBlock, pointToMin, selectedId],
  )

  const onPointerMove = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      const drag = dragging.current
      if (!drag || drag.pointerId !== event.pointerId) return
      const min = pointToMin(event.clientX, event.clientY)
      const now = performance.now()
      const dt = Math.max(now - drag.lastAt, 1)
      // Minutes per second, taken from the last move only: a flick has to feel like a flick.
      drag.velocity = ((min - drag.lastMin) / dt) * 1000
      drag.lastMin = min
      drag.lastAt = now
      moveTo(min)
    },
    [moveTo, pointToMin],
  )

  const settle = useCallback(
    (min: number, velocity: number) => {
      const snapped = snapToTick(min, stepMin)
      onChangeMin(snapped)
      onCommitMin?.(snapped)
      const target = (snapped / DAY) * 360
      if (stillness) {
        angle.set(target)
        return
      }
      // Momentum, but only a little: the drag's own velocity decides how hard it lands.
      animate(angle, target, {
        type: 'spring',
        stiffness: 220,
        damping: 26,
        velocity: velocity / 12,
      })
    },
    [angle, onChangeMin, onCommitMin, stepMin, stillness],
  )

  const onPointerUp = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      const drag = dragging.current
      if (!drag || drag.pointerId !== event.pointerId) return
      dragging.current = null
      event.currentTarget.releasePointerCapture(event.pointerId)
      settle(drag.lastMin, drag.velocity)
    },
    [settle],
  )

  const onKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      // With nothing selected the arrows do nothing: there is no block to move, and moving the
      // lens alone would be a control that animates next to the day instead of changing it.
      if (!selectedId) return
      const current = snapToTick(valueMin, stepMin)
      let next: number | null = null
      if (event.key === 'ArrowRight' || event.key === 'ArrowUp') next = current + stepMin
      else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') next = current - stepMin
      else if (event.key === 'Home') next = 0
      else if (event.key === 'End') next = DAY - stepMin
      if (next === null) return
      event.preventDefault()
      const snapped = snapToTick(next, stepMin)
      onChangeMin(snapped)
      onCommitMin?.(snapped)
      const target = (snapped / DAY) * 360
      if (stillness) angle.set(target)
      else animate(angle, target, { type: 'spring', stiffness: 300, damping: 30 })
    },
    [angle, onChangeMin, onCommitMin, selectedId, stepMin, stillness, valueMin],
  )

  const arcs = useMemo(() => {
    return blocks.map((block) => {
      const start = (block.startMin / DAY) * Math.PI * 2 - Math.PI / 2
      const end = (block.endMin / DAY) * Math.PI * 2 - Math.PI / 2
      const x1 = r + ringR * Math.cos(start)
      const y1 = r + ringR * Math.sin(start)
      const x2 = r + ringR * Math.cos(end)
      const y2 = r + ringR * Math.sin(end)
      const large = end - start > Math.PI ? 1 : 0
      return { ...block, d: `M ${x1} ${y1} A ${ringR} ${ringR} 0 ${large} 1 ${x2} ${y2}` }
    })
  }, [blocks, r, ringR])

  const active = blocks.find((b) => valueMin >= b.startMin && valueMin < b.endMin)

  return (
    <div
      ref={dialRef}
      role="slider"
      tabIndex={0}
      aria-label={label ?? 'Day'}
      aria-disabled={selectedId ? undefined : true}
      aria-valuemin={0}
      aria-valuemax={DAY - stepMin}
      aria-valuenow={valueMin}
      aria-valuetext={`${clock(valueMin)}${active ? `, ${active.title}` : ''}`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onKeyDown={onKeyDown}
      className="relative select-none touch-none rounded-full outline-none focus-visible:ring-2 focus-visible:ring-[var(--ac-strong)]"
      style={{ width: size, height: size }}
      data-one-clock=""
    >
      <svg width={size} height={size} aria-hidden className="absolute inset-0">
        <circle cx={r} cy={r} r={ringR} fill="none" stroke="var(--hub-border)" strokeWidth={14} />
        {arcs.map((arc) => (
          <path
            key={arc.id}
            d={arc.d}
            fill="none"
            stroke={arc.id === active?.id ? 'var(--ac-strong)' : 'var(--ac-mid)'}
            strokeOpacity={arc.id === active?.id ? 1 : 0.55}
            strokeWidth={14}
            strokeLinecap="round"
          />
        ))}
      </svg>

      {/* The lens: glass over the ring, on the value, dragging the day with it. */}
      <motion.div
        aria-hidden
        className="pointer-events-none absolute start-1/2 top-1/2"
        style={{
          rotate: angle,
          width: size,
          height: size,
          marginInlineStart: -size / 2,
          marginTop: -size / 2,
        }}
      >
        <div
          className="liquid-glass absolute rounded-full"
          style={{
            width: 56,
            height: 56,
            left: `calc(50% - 28px)`,
            top: 22 - 28 + 6,
            boxShadow: 'inset 0 1px 0 var(--glass-highlight), inset 0 0 0 1px var(--glass-border)',
          }}
          data-clock-lens=""
        />
      </motion.div>

      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-1">
        <div className="text-3xl font-semibold tabular-nums text-strong">{clock(valueMin)}</div>
        <div className="max-w-[60%] truncate text-sm text-faint" dir="auto">
          {active ? active.title : ''}
        </div>
      </div>
    </div>
  )
}
