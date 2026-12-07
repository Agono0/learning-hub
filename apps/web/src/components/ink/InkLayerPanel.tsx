'use client'

/**
 * The layer panel for one reader page (spec 18/21 LYR-001, LYR-005).
 *
 * It shows the fixed stack from the top down — page text, ink, highlights, images, background image, page
 * template — with a count for each kind, so a reader can see what a page is made of without opening
 * anything (LYR-001 rule 7). Each kind that can be hidden carries one toggle, and a hidden kind states
 * itself in a banner with the action that brings it back, because a page that silently lost its
 * handwriting looks broken (LYR-005 rule 2). The template row has no toggle: it is the page.
 *
 * Hiding is this device's business (LYR-005 rule 1). It is dropped when the reader leaves the page unless
 * they pinned it, and the pin is the only thing written to storage (LYR-005 rule 5).
 *
 * A screen reader is told which kinds are hidden when the page opens (LYR-005 rule 7), and every toggle
 * names its kind, so the state is never carried by colour alone.
 */
import { Eye, EyeOff, Pin } from 'lucide-react'
import {
  layerRows,
  onlyTemplate,
  type LayeredObject,
  type LayerRow,
} from '@learning-hub/core/ink/layers'
import {
  HIDEABLE_KINDS,
  hiddenKinds,
  isHidden,
  type HideState,
} from '@learning-hub/core/ink/visibility'
import { useAppTranslator } from '@/lib/use-app-translator'
import type { LayerKind } from '@learning-hub/core/ink/layers'
import './ink-lane-catalogs'

export interface InkLayerPanelProps {
  /** Everything the open page holds, one entry per object. The panel counts them by kind. */
  objects: readonly LayeredObject[]
  /** What is hidden on this page right now. */
  hide: HideState
  /** Hide or show one kind. */
  onToggle: (kind: LayerKind) => void
  /** Pin the current hiding for this device, or let it go with the page. */
  onPin: (pinned: boolean) => void
  /** Locale to translate in; the stored one when left out. */
  locale?: string
}

export function InkLayerPanel({ objects, hide, onToggle, onPin, locale }: InkLayerPanelProps) {
  const { t, dir } = useAppTranslator(locale)
  const rows = layerRows(objects)
  const hidden = hiddenKinds(hide)
  const kindLabel = (kind: LayerKind) => t(`s5ink.layers.kind.${kind}`)
  const names = (kinds: readonly LayerKind[]) =>
    kinds.map(kindLabel).join(dir === 'rtl' ? '، ' : ', ')

  return (
    <section dir={dir} className="text-sm" data-testid="reader-layer-panel">
      <h2 className="mb-1 font-medium">{t('s5ink.layers.title')}</h2>
      <p className="mb-2 text-xs opacity-70" data-testid="reader-layer-stack-note">
        {t('s5ink.layers.stackNote')}
      </p>

      {onlyTemplate(rows) ? (
        <p className="text-xs opacity-70" data-testid="reader-layer-empty">
          {t('s5ink.layers.empty')}
        </p>
      ) : null}

      <ul className="space-y-1" data-testid="reader-layer-rows">
        {rows.map((row: LayerRow) => {
          const canHide = HIDEABLE_KINDS.includes(row.kind)
          const hiddenNow = isHidden(hide, row.kind)
          return (
            <li
              key={row.kind}
              className="flex items-center gap-1 rounded border px-1 py-0.5"
              data-layer-kind={row.kind}
              data-layer-count={row.count}
              data-layer-hidden={hiddenNow ? 'true' : 'false'}
            >
              <span className="me-auto">{kindLabel(row.kind)}</span>
              <span className="tabular-nums opacity-70" data-testid="reader-layer-count">
                {t('s5ink.layers.count', { count: row.count })}
              </span>
              {canHide ? (
                <button
                  type="button"
                  className="flex items-center gap-1 rounded border px-1 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 h-6 [@media(pointer:coarse)]:min-h-11 w-6 [@media(pointer:coarse)]:min-w-11"
                  onClick={() => onToggle(row.kind)}
                  aria-pressed={hiddenNow}
                  aria-label={
                    hiddenNow
                      ? t('s5ink.layers.showKind', { kind: kindLabel(row.kind) })
                      : t('s5ink.layers.hideKind', { kind: kindLabel(row.kind) })
                  }
                  data-testid={`reader-layer-toggle-${row.kind}`}
                >
                  {hiddenNow ? (
                    <EyeOff className="h-3 w-3" aria-hidden />
                  ) : (
                    <Eye className="h-3 w-3" aria-hidden />
                  )}
                </button>
              ) : null}
            </li>
          )
        })}
      </ul>

      {hidden.length > 0 ? (
        <>
          <p
            className="mt-2 flex items-center gap-1 rounded border border-dashed p-1 text-xs"
            data-testid="reader-layer-hidden-banner"
            data-hidden-kinds={hidden.join(',')}
          >
            <span className="me-auto">
              {t('s5ink.layers.hiddenBanner', { kinds: names(hidden) })}
            </span>
            <button
              type="button"
              className="rounded border px-1"
              onClick={() => hidden.forEach((kind) => onToggle(kind))}
              data-testid="reader-layer-show-all"
            >
              {t('s5ink.layers.show')}
            </button>
          </p>
          <label className="mt-1 flex items-center gap-1 text-xs py-0.5 [@media(pointer:coarse)]:min-h-11">
            <input
              type="checkbox"
              checked={hide.pinned}
              onChange={(event) => onPin(event.target.checked)}
              data-testid="reader-layer-pin"
            />
            <Pin className="h-3 w-3" aria-hidden />
            {hide.pinned ? t('s5ink.layers.pinned') : t('s5ink.layers.pin')}
          </label>
        </>
      ) : null}

      {/* Stated to a screen reader when the page opens, so a hidden kind is never a surprise. */}
      <p className="sr-only" role="status" data-testid="reader-layer-hidden-announce">
        {hidden.length > 0 ? t('s5ink.layers.hiddenAnnounce', { kinds: names(hidden) }) : ''}
      </p>
    </section>
  )
}
