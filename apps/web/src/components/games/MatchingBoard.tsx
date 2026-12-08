'use client'

import React from 'react'

/**
 * The matching board, on its own so `/games` does not carry a drag-and-drop engine until someone
 * actually plays.
 *
 * The board was defined inside `app/games/page.tsx`, which put `@dnd-kit/core` in the first load of
 * the games page: a screen most visits use to pick a tab, not to drag a chip. Nothing about the board
 * changed in the move; the page loads it through `next/dynamic`, so dnd-kit arrives with the board on
 * the first matching game and not before.
 *
 * The types below live here rather than in the page for the same reason: the page needs the shape of
 * a game to fetch one, and a type import is erased before the bundle, so it costs the page nothing.
 */
import { useEffect, useRef, useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type KeyboardCoordinateGetter,
} from '@dnd-kit/core'
import { PartyPopper, RotateCcw, Timer, Trophy } from 'lucide-react'
import { evaluateMatchingGame } from '@learning-hub/core/games'
import { apiSend } from '@/lib/transport'
import { Button, Panel } from '@/ui'
import { reportWriteFailure } from '@/lib/write-failure'

export interface MatchingPair {
  cardId: number
  left: string
  right: string
}

/**
 * Where a key press takes the picked-up chip: the nearest slot in that direction, measured from the
 * slots themselves rather than a fixed number of pixels, so it holds in either column and at any
 * text size. The drop is then resolved by the same `closestCenter` detection the pointer path uses,
 * so a keyboard drop and a mouse drop mean the same thing.
 */
const slotCoordinateGetter: KeyboardCoordinateGetter = (event, { currentCoordinates, context }) => {
  const { collisionRect, droppableRects } = context
  if (!collisionRect || !droppableRects || droppableRects.size === 0) return
  const dx = event.code === 'ArrowRight' ? 1 : event.code === 'ArrowLeft' ? -1 : 0
  const dy = event.code === 'ArrowDown' ? 1 : event.code === 'ArrowUp' ? -1 : 0
  if (!dx && !dy) return

  const cx = collisionRect.left + collisionRect.width / 2
  const cy = collisionRect.top + collisionRect.height / 2
  let target: { x: number; y: number; distance: number } | null = null
  for (const rect of droppableRects.values()) {
    const rx = rect.left + rect.width / 2
    const ry = rect.top + rect.height / 2
    const ahead = dx ? Math.sign(rx - cx) === dx : Math.sign(ry - cy) === dy
    if (!ahead) continue
    // Distance along the way you pressed, with the other axis counted double, so a slot in the same
    // row wins over a nearer one in the next row.
    const along = dx ? Math.abs(rx - cx) : Math.abs(ry - cy)
    const across = dx ? Math.abs(ry - cy) : Math.abs(rx - cx)
    const distance = along + across * 2
    if (!target || distance < target.distance) target = { x: rx, y: ry, distance }
  }
  if (!target) return
  return { x: currentCoordinates.x + (target.x - cx), y: currentCoordinates.y + (target.y - cy) }
}

export interface GameData {
  pairs: MatchingPair[]
  lefts: MatchingPair[]
  rights: MatchingPair[]
}

export interface GameResult {
  ok: boolean
  grade?: number
  accuracy?: number
  xp?: number
  streak?: { current: number; best: number }
  error?: string
}

export default function MatchingBoard({
  deckId,
  game,
  onPlayed,
}: {
  deckId: number
  game: GameData
  onPlayed: () => void
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: slotCoordinateGetter }),
  )
  const [matched, setMatched] = useState<Record<number, boolean>>({})
  const [misses, setMisses] = useState(0)
  const [seconds, setSeconds] = useState(0)
  const [posted, setPosted] = useState<GameResult | null>(null)
  const startedAt = useRef(Date.now())

  const done = Object.keys(matched).length === game.pairs.length && game.pairs.length > 0

  useEffect(() => {
    if (done) return
    const t = setInterval(
      () => setSeconds(Math.round((Date.now() - startedAt.current) / 1000)),
      500,
    )
    return () => clearInterval(t)
  }, [done])

  const submit = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.gameResult'),
    mutationFn: async () => {
      const evaluation = evaluateMatchingGame({
        pairs: game.pairs.length,
        misses,
        timeMs: Date.now() - startedAt.current,
      })
      return apiSend<GameResult>('/api/games', 'POST', {
        deckId,
        correct: evaluation.pairs,
        total: evaluation.totalAttempts,
        misses: evaluation.misses,
        cardIds: game.pairs.map((p) => p.cardId),
        timeMs: Date.now() - startedAt.current,
      })
    },
    onSuccess: (data) => {
      setPosted(data)
      onPlayed()
    },
  })

  useEffect(() => {
    if (done && !posted && !submit.isPending) submit.mutate()
  }, [done])

  const onDragEnd = (e: DragEndEvent) => {
    const cardId = Number(e.active.id)
    const slotId = e.over?.id ? Number(e.over.id) : null
    if (slotId === cardId) setMatched((m) => ({ ...m, [cardId]: true }))
    else if (slotId !== null) setMisses((n) => n + 1)
  }

  const evaluation = evaluateMatchingGame({
    pairs: game.pairs.length,
    misses,
    timeMs: Date.now() - startedAt.current,
  })
  const score = evaluation.scorePct

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <Panel className="space-y-4">
        <div className="flex items-center gap-4 text-sm">
          <span className="flex items-center gap-1 text-faint">
            <Timer className="h-4 w-4" /> {seconds}s
          </span>
          <span className="flex items-center gap-1 text-faint">
            <Trophy className="h-4 w-4" />{' '}
            <bdi dir="ltr">
              {Object.keys(matched).length}/{game.pairs.length}
            </bdi>{' '}
            matched
          </span>
          {misses > 0 && (
            <span className="text-danger-text">
              {misses} miss{misses > 1 ? 'es' : ''}
            </span>
          )}
          <span className="ms-auto text-xs text-tertiary">
            drag the answer chip onto its prompt
          </span>
        </div>

        {done ? (
          <div className="space-y-3 py-6 text-center">
            <PartyPopper className="mx-auto h-10 w-10 text-status-warning-text" />
            <div className="text-lg font-bold">
              Board cleared in {seconds}s — score {score}%
            </div>
            {posted?.ok && (
              <div className="text-sm text-faint">
                graded as{' '}
                <span className="font-medium text-indigo-300">
                  {['', 'Again', 'Hard', 'Good', 'Easy'][posted.grade ?? 3]}
                </span>{' '}
                · +{posted.xp} XP · streak {posted.streak?.current}
              </div>
            )}
            <Button
              className="mx-auto"
              onClick={() => {
                setMatched({})
                setMisses(0)
                setPosted(null)
                setSeconds(0)
                startedAt.current = Date.now()
              }}
            >
              <RotateCcw className="h-4 w-4" /> Play again
            </Button>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <div className="label">prompts</div>
              {game.lefts.map((pair) => (
                <Slot key={pair.cardId} pair={pair} matched={Boolean(matched[pair.cardId])} />
              ))}
            </div>
            <div className="space-y-2">
              <div className="label">answers</div>
              {game.rights.map((pair) => (
                <Chip
                  key={`c-${pair.cardId}`}
                  pair={pair}
                  matched={Boolean(matched[pair.cardId])}
                />
              ))}
            </div>
          </div>
        )}
      </Panel>
    </DndContext>
  )
}

function Slot({ pair, matched }: { pair: MatchingPair; matched: boolean }) {
  const { setNodeRef, isOver } = useDroppable({ id: pair.cardId })
  return (
    <div
      ref={setNodeRef}
      className={`rounded-lg border p-3 text-sm transition-colors ${
        matched
          ? 'border-emerald-600/50 bg-emerald-600/10 text-status-success-text'
          : isOver
            ? 'border-indigo-400 bg-indigo-500/10'
            : 'border-neutral-200 text-neutral-700 dark:border-(--hub-border) dark:text-secondary'
      }`}
    >
      {pair.left}
      {matched && <span className="ms-2 text-xs text-status-success-text/70">✓ {pair.right}</span>}
    </div>
  )
}

function Chip({ pair, matched }: { pair: MatchingPair; matched: boolean }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: pair.cardId })
  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      className={`cursor-grab rounded-lg border p-3 text-sm transition-colors select-none ${
        matched
          ? 'border-neutral-200 text-neutral-600 line-through opacity-40 dark:border-(--hub-border)'
          : isDragging
            ? 'z-10 border-indigo-400 bg-indigo-600/20 shadow-lg'
            : 'border-neutral-200 bg-neutral-50 text-neutral-700 hover:border-indigo-400 dark:border-(--hub-border) dark:bg-(--hub-sunken) dark:text-secondary'
      }`}
    >
      {pair.right}
    </div>
  )
}
