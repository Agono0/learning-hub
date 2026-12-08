'use client'

import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import React from 'react'

/**
 * Memory Palace (Agent A): palace list, builder (loci items with vivid images
 * and card attachment) and a full-screen walk-through review mode that plays
 * the loci in walk order (ascending lociIndex, from core/memory).
 *
 * CLIENT component — core imports via SUBPATHS only (never the barrel).
 */
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Box, Eye, EyeOff, Map, MapPin, Play, Plus, Save, Trash2, X } from 'lucide-react'
import type { CardContent, CardFormat } from '@learning-hub/core/types'
import { palaceWalkOrder } from '@learning-hub/core/memory'
import { apiGet, apiSend } from '@/lib/transport'
import { EmptyState, FocusTrap, IconButton, PageHeader, Skeleton, TextField } from '@/ui'
import { LoadFailure } from '@/ui/LoadFailure'
import { useModalOverlay } from '@/lib/modal-overlay'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { useGsapReveal } from '@/lib/useGsapReveal'
import { reportWriteFailure } from '@/lib/write-failure'

interface PalaceRow {
  id: number
  name: string
  description: string | null
  layout: { rooms: { name: string; emoji: string }[] } | null
}
interface PalaceItemRow {
  id: number
  palaceId: number
  lociIndex: number
  name: string
  vividImage: string | null
  cardId: number | null
}
interface CardRow {
  id: number
  type: CardFormat
  content: CardContent
  deckId: number
}
interface PalaceFull {
  palace: PalaceRow
  items: PalaceItemRow[]
}

interface DraftItem {
  lociIndex: number
  name: string
  vividImage: string
  cardId: number | null
}

function cardFront(content: CardContent): string {
  if (content.basic) return content.basic.front
  if (content.cloze) return content.cloze.text.replace(/\{\{c\d+::.*?\}\}/g, '___')
  if (content.mcq) return content.mcq.question
  if (content.typein) return content.typein.question
  if (content.grammar) return content.grammar.sentence
  return '(card)'
}
function cardBack(content: CardContent): string {
  if (content.basic) return content.basic.back
  if (content.cloze) return content.cloze.answers.join(', ')
  if (content.mcq) return content.mcq.options[content.mcq.correctIndex] ?? ''
  if (content.typein) return content.typein.acceptedAnswers.join(', ')
  if (content.grammar) return content.grammar.target
  return ''
}

export default function MemoryPalacePage() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const qc = useQueryClient()
  const [activeId, setActiveId] = useState<number | null>(null)
  const [newName, setNewName] = useState('')
  const [walking, setWalking] = useState(false)
  // Destructive confirm — palace DELETE only fires from the dialog action.
  const [palaceToRemove, setPalaceToRemove] = useState<PalaceRow | null>(null)
  // GSAP moment: header + workspace rise in (SSR-safe; reduced-motion skips).
  const pageRef = useGsapReveal<HTMLDivElement>()

  const list = useQuery<{ palaces: PalaceFull[] }>({
    queryKey: ['palaces'],
    queryFn: () => apiGet<{ palaces: PalaceFull[] }>('/api/palace'),
  })
  const detail = useQuery<PalaceFull>({
    queryKey: ['palace', activeId],
    queryFn: () => apiGet<PalaceFull>(`/api/palace/${activeId}`),
    enabled: activeId !== null,
  })
  const cards = useQuery<{ cards: CardRow[] }>({
    queryKey: ['cards', 'palace-picker'],
    queryFn: () => apiGet<{ cards: CardRow[] }>('/api/cards?limit=100'),
  })

  const [name, setName] = useState('')
  const [items, setItems] = useState<DraftItem[]>([])
  useEffect(() => {
    if (detail.data) {
      setName(detail.data.palace.name)
      setItems(
        detail.data.items.map((it) => ({
          lociIndex: it.lociIndex,
          name: it.name,
          vividImage: it.vividImage ?? '',
          cardId: it.cardId,
        })),
      )
    }
  }, [detail.data])

  // The picker only holds the first page of cards (/api/cards?limit=100), so an attached card can be
  // one this page never loaded. Ask the server for exactly those ids rather than labelling them with
  // a stand-in.
  const attachedIds = Array.from(
    new Set(items.map((it) => it.cardId).filter((id): id is number => id !== null)),
  )
  const loadedIds = new Set((cards.data?.cards ?? []).map((c) => c.id))
  const missingIds = attachedIds.filter((id) => !loadedIds.has(id))
  const attachedCards = useQuery<{ cards: CardRow[] }>({
    queryKey: ['cards', 'palace-attached', missingIds],
    queryFn: () => apiGet<{ cards: CardRow[] }>(`/api/cards?ids=${missingIds.join(',')}`),
    enabled: missingIds.length > 0,
  })

  const createPalace = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.memoryPalace'),
    mutationFn: () =>
      apiSend<{ ok?: boolean; palace?: PalaceRow }>('/api/palace', 'POST', {
        name: newName,
        rooms: [],
      }),
    onSuccess: (data) => {
      setNewName('')
      void qc.invalidateQueries({ queryKey: ['palaces'] })
      if (data.palace) setActiveId(data.palace.id)
    },
  })

  const save = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.memoryPalace'),
    mutationFn: () =>
      apiSend(`/api/palace/${activeId}`, 'PATCH', {
        name,
        items: items.map((it, i) => ({ ...it, lociIndex: i })),
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['palaces'] })
      void qc.invalidateQueries({ queryKey: ['palace', activeId] })
    },
  })

  const deletePalace = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.memoryPalace'),
    mutationFn: (id: number) => apiSend(`/api/palace/${id}`, 'DELETE'),
    onSuccess: () => {
      setActiveId(null)
      void qc.invalidateQueries({ queryKey: ['palaces'] })
    },
  })

  const cardLabel = (cardId: number | null) => {
    if (!cardId) return null
    const card =
      cards.data?.cards.find((c) => c.id === cardId) ??
      attachedCards.data?.cards.find((c) => c.id === cardId)
    if (card) return cardFront(card.content).slice(0, 60)
    // Not `card 412`: an id dressed as a card front. Until the id query answers, the id is all there
    // is; after it answers, a miss means the card itself is gone.
    return attachedCards.isLoading ? `#${cardId}` : `#${cardId} (card no longer available)`
  }

  const active = list.data?.palaces.find((p) => p.palace.id === activeId)

  // One header for both branches, so a failed load keeps the same title and studio link.
  const header = (
    <PageHeader
      icon={<Map className="h-5 w-5" />}
      title="Memory Palace"
      actions={
        <Link
          href="/palace-3d"
          className="flex items-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-status-warning-text shadow-sm transition-colors hover:bg-amber-500/20"
        >
          <Box className="h-3.5 w-3.5" />
          <span>3D Palace Studio</span>
        </Link>
      }
    />
  )

  if (list.isError) {
    return (
      <div className="space-y-4">
        {header}
        {/* The error object, not its message: the transport builds a message from the response
            body, so a non-JSON 5xx used to print a fragment of the server's error page here. */}
        <LoadFailure
          error={list.error}
          what="failure.what.memoryPalaces"
          onRetry={() => void list.refetch()}
        />
      </div>
    )
  }

  return (
    <div ref={pageRef} className="space-y-4">
      {header}

      <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
        {/* palace list */}
        <div className="space-y-3">
          <div className="panel space-y-2">
            <TextField
              label="New palace name"
              placeholder="new palace name…"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
            />
            <button
              className="btn w-full"
              disabled={!newName.trim()}
              onClick={() => createPalace.mutate()}
            >
              <Plus className="h-4 w-4" /> Create palace
            </button>
          </div>
          <div className="panel space-y-1">
            {list.isPending &&
              Array.from({ length: 3 }, (_, i) => (
                <Skeleton key={i} className="h-9 w-full" aria-hidden />
              ))}
            {(list.data?.palaces ?? []).map((p) => (
              <div
                key={p.palace.id}
                className={`group flex items-center gap-1 rounded-lg px-2 py-1.5 text-sm ${activeId === p.palace.id ? 'bg-indigo-600/10 text-ac-text dark:text-indigo-300' : 'text-neutral-600 hover:bg-neutral-100 dark:text-secondary dark:hover:bg-(--hub-panel-2)'}`}
              >
                <button
                  className="min-w-0 flex-1 truncate text-start [@media(pointer:coarse)]:min-h-11"
                  onClick={() => setActiveId(p.palace.id)}
                >
                  {p.palace.name}
                  <span className="ms-2 text-xs text-tertiary">{p.items.length} loci</span>
                </button>
                <IconButton
                  label={`Delete ${p.palace.name}`}
                  onClick={() => setPalaceToRemove(p.palace)}
                  className="hover:text-danger-text"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </IconButton>
              </div>
            ))}
            {list.data && list.data.palaces.length === 0 && (
              <EmptyState title="No palaces yet">
                Method of loci beats re-reading — create your first above.
              </EmptyState>
            )}
          </div>
        </div>

        {/* builder */}
        <div className="panel space-y-4">
          {!active ? (
            <EmptyState icon={<Map className="h-8 w-8" />} title="No palace open">
              Pick or create a palace to edit its loci.
            </EmptyState>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  aria-label={t('palace.name.label')}
                  className="input max-w-xs"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
                <button className="btn" onClick={() => save.mutate()} disabled={save.isPending}>
                  <Save className="h-4 w-4" /> Save
                </button>
                <button
                  className="btn-ghost"
                  onClick={() => setWalking(true)}
                  disabled={items.length === 0}
                >
                  <Play className="h-4 w-4" /> Walk through
                </button>
                <span className="ms-auto text-xs text-tertiary">loci are walked in list order</span>
              </div>

              {/* The card list is what each locus's select offers. A failed read left every locus
                  showing "no attached card", which reads as a palace with no cards to attach. */}
              {cards.isError ? (
                <LoadFailure
                  error={cards.error}
                  what="failure.what.cards"
                  onRetry={() => void cards.refetch()}
                />
              ) : null}
              <div className="space-y-2">
                {items.map((item, i) => (
                  <div
                    key={i}
                    className="rounded-lg border border-neutral-200 p-3 dark:border-(--hub-border)"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="grid h-6 w-6 place-items-center rounded-full bg-indigo-600/20 text-xs font-bold text-indigo-300">
                        {i + 1}
                      </span>
                      <input
                        aria-label={t('palace.locus.name', { n: i + 1 })}
                        className="input max-w-[200px]"
                        placeholder="locus (e.g. front door)"
                        value={item.name}
                        onChange={(e) =>
                          setItems(
                            items.map((it, j) => (j === i ? { ...it, name: e.target.value } : it)),
                          )
                        }
                      />
                      <select
                        aria-label={t('palace.locus.card', { n: i + 1 })}
                        className="input max-w-[260px]"
                        value={item.cardId ?? ''}
                        onChange={(e) =>
                          setItems(
                            items.map((it, j) =>
                              j === i
                                ? { ...it, cardId: e.target.value ? Number(e.target.value) : null }
                                : it,
                            ),
                          )
                        }
                      >
                        <option value="">no attached card</option>
                        {(cards.data?.cards ?? []).map((c) => (
                          <option key={c.id} value={c.id}>
                            #{c.id} {cardFront(c.content).slice(0, 50)}
                          </option>
                        ))}
                      </select>
                      <IconButton
                        label={`Remove locus ${i + 1}`}
                        onClick={() => setItems(items.filter((_, j) => j !== i))}
                        className="ms-auto hover:text-danger-text"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </IconButton>
                    </div>
                    <TextField
                      label={`Vivid image for locus ${i + 1}`}
                      className="mt-2"
                      placeholder="vivid image — the more absurd, the stickier (e.g. a singing doormat)"
                      value={item.vividImage}
                      onChange={(e) =>
                        setItems(
                          items.map((it, j) =>
                            j === i ? { ...it, vividImage: e.target.value } : it,
                          ),
                        )
                      }
                    />
                    {item.cardId && (
                      <div className="mt-1 text-xs text-tertiary">
                        attached: {cardLabel(item.cardId)}
                      </div>
                    )}
                  </div>
                ))}
                <button
                  className="btn-ghost w-full justify-center border border-dashed border-neutral-300 dark:border-(--hub-border)"
                  onClick={() =>
                    setItems([
                      ...items,
                      { lociIndex: items.length, name: '', vividImage: '', cardId: null },
                    ])
                  }
                >
                  <MapPin className="h-4 w-4" /> Add locus
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {walking && active && (
        <WalkThrough
          items={palaceWalkOrder(items.map((it, i) => ({ ...it, lociIndex: i }))).map((it) => ({
            name: it.name,
            vividImage: it.vividImage,
            card: it.cardId ? (cards.data?.cards.find((c) => c.id === it.cardId) ?? null) : null,
          }))}
          onClose={() => setWalking(false)}
        />
      )}

      {/* Destructive confirm — the DELETE request only fires from here. */}
      <AlertDialog
        open={palaceToRemove !== null}
        onOpenChange={(open) => {
          if (!open) setPalaceToRemove(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {palaceToRemove?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              Permanently removes the palace and all of its loci. Attached cards stay in their
              decks.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                if (palaceToRemove) deletePalace.mutate(palaceToRemove.id)
              }}
            >
              Delete palace
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

/** Full-screen walk mode: locus → vivid image → card front → reveal → next. */
function WalkThrough({
  items,
  onClose,
}: {
  items: { name: string; vividImage: string; card: CardRow | null }[]
  onClose: () => void
}) {
  const { t } = useAppTranslator()
  const [pos, setPos] = useState(0)
  const [revealed, setRevealed] = useState(false)
  const item = items[pos]
  // The overlay is a dialog: the trap moves focus in, keeps Tab inside, closes on Escape and gives
  // focus back to "Walk through"; the overlay hook marks the covered page inert and locks its scroll.
  const rootRef = useRef<HTMLElement | null>(null)
  const nextRef = useRef<HTMLButtonElement | null>(null)
  useModalOverlay(rootRef, item !== undefined)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault()
        if (!revealed) setRevealed(true)
        else if (pos < items.length - 1) {
          setPos((p) => p + 1)
          setRevealed(false)
        } else onClose()
      }
      if (e.key === 'ArrowLeft' && pos > 0) {
        setPos((p) => p - 1)
        setRevealed(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [pos, revealed, items.length, onClose])

  if (!item) return null
  return (
    <FocusTrap
      role="dialog"
      aria-modal="true"
      aria-label={t('palace.walkthrough.label')}
      nodeRef={rootRef}
      initialFocusRef={nextRef}
      onEscape={onClose}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/90 p-8 text-center"
    >
      <button className="btn-ghost absolute end-4 top-4" onClick={onClose}>
        <X className="h-4 w-4" /> exit (esc)
      </button>
      <div className="text-xs uppercase tracking-widest text-tertiary">
        locus{' '}
        <bdi dir="ltr">
          {pos + 1} / {items.length}
        </bdi>
      </div>
      <div dir="auto" className="celebrate mt-2 text-3xl font-bold">
        {item.name}
      </div>
      {item.vividImage && (
        <div className="mt-3 max-w-xl text-sm text-status-warning-text/80">{item.vividImage}</div>
      )}
      {item.card && (
        <div className="panel mt-6 min-h-[120px] w-full max-w-xl space-y-3">
          <div className="text-lg">{cardFront(item.card.content)}</div>
          {revealed ? (
            <div className="text-lg font-medium text-status-success-text">
              {cardBack(item.card.content)}
            </div>
          ) : (
            <button className="btn-ghost" onClick={() => setRevealed(true)}>
              <Eye className="h-4 w-4" /> reveal (space)
            </button>
          )}
        </div>
      )}
      <div className="mt-8 flex items-center gap-3">
        <button
          className="btn-ghost"
          disabled={pos === 0}
          onClick={() => {
            setPos((p) => p - 1)
            setRevealed(false)
          }}
        >
          ← back
        </button>
        {revealed && item.card && (
          <button className="btn-ghost" onClick={() => setRevealed(false)}>
            <EyeOff className="h-4 w-4" /> hide
          </button>
        )}
        <button
          ref={nextRef}
          className="btn"
          onClick={() =>
            pos < items.length - 1 ? (setPos((p) => p + 1), setRevealed(false)) : onClose()
          }
        >
          {pos < items.length - 1 ? 'next locus →' : 'finish walk'}
        </button>
      </div>
    </FocusTrap>
  )
}
