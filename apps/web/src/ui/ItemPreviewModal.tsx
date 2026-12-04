'use client'

import React, { useEffect, useRef } from 'react'
import { FocusTrap } from '@/ui/FocusTrap'
import { useModalOverlay } from '@/lib/modal-overlay'
import { Coins, Hand, RotateCcw, X } from 'lucide-react'
import { ItemPreviewStage } from '@/lib/three/ItemPreview'
import { TREE_TINTS } from '@learning-hub/core/world'
import { ChipPicker } from '@/components/ui/chip-picker'
import { Badge } from './Feedback'
import { IconButton } from './IconButton'
import { cx } from './cx'

export interface PreviewableItem {
  id: string
  category: string
  name: string
  description: string
  priceCoins: number
  rarity: string
}

export interface ItemPreviewModalProps {
  item: PreviewableItem | null
  onClose: () => void
  /** Whether the item is already unlocked (shows Equip instead of Buy). */
  isUnlocked: boolean
  isEquipped?: boolean
  /** False for trees, decor and timer themes: an owned item shows a note instead of Equip. */
  equippable?: boolean
  /** One line under an owned, non-equippable item. */
  ownedNote?: string | null
  /** Saved foliage tint for trees ('' is natural). */
  treeTint?: string
  /** Called with a tint from TREE_TINTS when the reader picks one. */
  onTreeTintChange?: (hex: string) => void
  canAfford: boolean
  /** Coins still missing for this item; shown instead of a bare "not enough". */
  shortfall?: number
  onBuy: (itemId: string) => void
  onEquip: (itemId: string) => void
}

const RARITY_RING: Record<string, string> = {
  common: 'from-slate-400/30',
  rare: 'from-sky-400/40',
  epic: 'from-indigo-400/40',
  legendary: 'from-amber-400/40',
}

/**
 * The preview portal: a live 3D turntable of any marketplace item on a
 * collector's display pedestal, framed by its rarity glow. Drag to spin.
 */
export function ItemPreviewModal({
  item,
  onClose,
  isUnlocked,
  isEquipped,
  equippable = true,
  ownedNote = null,
  treeTint = '',
  onTreeTintChange,
  canAfford,
  shortfall = 0,
  onBuy,
  onEquip,
}: ItemPreviewModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const stageRef = useRef<ItemPreviewStage | null>(null)
  // The latest close handler, read at key-press time: a parent that re-renders
  // with a new `onClose` must not tear down and rebuild the WebGL stage.
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose
  const treeTintRef = useRef(treeTint)
  treeTintRef.current = treeTint
  const itemId = item?.id
  const itemRarity = item?.rarity

  useEffect(() => {
    if (!itemId || !canvasRef.current) return
    const stage = new ItemPreviewStage({
      canvas: canvasRef.current,
      itemId,
      rarity: itemRarity,
      treeTint: treeTintRef.current,
    })
    stageRef.current = stage

    const resizeObserver = new ResizeObserver(() => stage.resize())
    resizeObserver.observe(canvasRef.current)

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current()
    }
    window.addEventListener('keydown', onKey)

    return () => {
      resizeObserver.disconnect()
      window.removeEventListener('keydown', onKey)
      stage.dispose()
      stageRef.current = null
    }
  }, [itemId, itemRarity])

  // A tint change recolors the open tree; it never rebuilds the stage (spec 07/MKT-38800).
  useEffect(() => {
    stageRef.current?.setTreeTint(treeTint)
  }, [treeTint])

  const rootRef = useRef<HTMLDivElement | null>(null)
  useModalOverlay(rootRef, true)
  if (!item) return null

  const ring = RARITY_RING[item.rarity] ?? RARITY_RING.common

  return (
    <div
      ref={rootRef}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Preview of ${item.name}`}
    >
      <FocusTrap className="contents">
        <div
          className={cx(
            'relative w-full max-w-lg bg-gradient-to-b to-slate-900 rounded-3xl border shadow-2xl overflow-hidden',
            ring,
            'border-slate-700/60',
          )}
          onClick={(e) => e.stopPropagation()}
        >
          {/* 3D turntable viewport */}
          <div className="relative h-64 sm:h-72 bg-gradient-to-b from-slate-800/60 to-slate-900/10">
            <canvas
              ref={canvasRef}
              className="w-full h-full block cursor-grab active:cursor-grabbing touch-none"
            />
            <div className="absolute top-3 start-3 flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 bg-slate-950/70 backdrop-blur px-2.5 py-1 rounded-lg text-11 text-slate-300 border border-slate-700/50">
                <Hand className="w-3 h-3" /> Drag to spin
              </span>
            </div>
            <IconButton
              label="Close preview"
              onClick={onClose}
              className="absolute top-3 end-3 border border-slate-700/50 bg-white/70 dark:bg-slate-950/70 text-slate-300 backdrop-blur hover:text-strong dark:hover:text-white"
            >
              <X className="w-4 h-4" />
            </IconButton>
          </div>

          {/* Details */}
          <div className="p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-11 font-bold uppercase tracking-wider text-faint">
                    {item.category.replace('_', ' ')}
                  </span>
                  <Badge
                    tone={
                      item.rarity === 'legendary'
                        ? 'warning'
                        : item.rarity === 'epic'
                          ? 'danger'
                          : 'neutral'
                    }
                  >
                    {item.rarity}
                  </Badge>
                </div>
                <h3 className="text-lg font-semibold text-slate-50">{item.name}</h3>
                <p className="text-sm text-faint leading-relaxed mt-1">{item.description}</p>
              </div>
            </div>

            {item.category === 'tree' && onTreeTintChange && (
              <div>
                <p className="mb-1.5 text-xs text-tertiary">Leaf color for the trees you plant</p>
                <ChipPicker<string>
                  label="Leaf color"
                  value={treeTint}
                  onChange={onTreeTintChange}
                  items={TREE_TINTS.map((t) => ({ value: t.hex, label: t.label }))}
                />
              </div>
            )}

            <div className="flex items-center justify-between pt-3 border-t border-slate-800">
              <div className="flex items-center gap-1.5 text-status-warning-text font-bold">
                <Coins className="w-4 h-4" />
                <span className="text-sm">
                  {item.priceCoins === 0 ? 'Free' : `${item.priceCoins} coins`}
                </span>
              </div>

              {isEquipped ? (
                <Badge tone="success">Equipped</Badge>
              ) : isUnlocked && !equippable ? (
                <div className="text-end">
                  <Badge tone="neutral">Owned</Badge>
                  {ownedNote && <p className="mt-1 text-xs text-tertiary">{ownedNote}</p>}
                </div>
              ) : isUnlocked ? (
                <button
                  onClick={() => onEquip(item.id)}
                  className="btn text-xs bg-emerald-600 hover:bg-emerald-500 text-white font-medium px-4 py-2 rounded-xl"
                >
                  Equip
                </button>
              ) : (
                <button
                  disabled={!canAfford}
                  onClick={() => onBuy(item.id)}
                  className="btn text-xs bg-amber-600 hover:bg-amber-500 text-white font-medium px-4 py-2 rounded-xl disabled:opacity-50"
                >
                  {canAfford
                    ? `Buy for ${item.priceCoins}`
                    : shortfall > 0
                      ? `Need ${shortfall} more coins`
                      : 'Please wait'}
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5 text-11 text-tertiary">
              <RotateCcw className="w-3 h-3" />
              The spin settles into a slow showroom turn after you let go.
            </div>
          </div>
        </div>
      </FocusTrap>
    </div>
  )
}
