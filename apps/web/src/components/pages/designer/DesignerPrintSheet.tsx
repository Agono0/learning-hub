'use client'
import React, { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { toPlainText, type Block, type Run } from '@learning-hub/core/blocks'
import { printSheetBlocks, type PrintSheetBlock } from '@learning-hub/core/pages/print-sheet'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../pages-lane-catalogs'

/**
 * The page on paper (DSG-9500..9504). Rendered once beside the designer, hidden on screen
 * and drawn by the browser's own print, so nothing is fetched, uploaded or recorded.
 */
export function DesignerPrintSheet({
  title,
  address,
  blocks,
  dir = 'auto',
}: {
  title: string
  address: string
  blocks: readonly Block[]
  dir?: 'auto' | 'ltr' | 'rtl'
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const [host, setHost] = useState<HTMLElement | null>(null)
  useEffect(() => setHost(document.body), [])
  const rows = useMemo(() => printSheetBlocks(blocks), [blocks])
  if (!host) return null
  return createPortal(
    <article data-designer-print-sheet dir={dir} aria-hidden lang={locale}>
      <h1>{title}</h1>
      {rows.map((row) => (
        <PrintedBlock
          key={row.block.id}
          row={row}
          imageMissing={t('designer.print.imageMissing')}
        />
      ))}
      <footer data-print-address>{address}</footer>
    </article>,
    host,
  )
}

function PrintedBlock({ row, imageMissing }: { row: PrintSheetBlock; imageMissing: string }) {
  const { block, surface, short } = row
  const level = Math.min(3, Math.max(1, Number(block.props.level) || 1))
  return (
    <section
      data-print-block=""
      data-print-surface={surface}
      data-print-short={short ? 'true' : 'false'}
      dir="auto"
    >
      {block.type === 'image' ? (
        <PrintImage
          src={typeof block.props.src === 'string' ? block.props.src : ''}
          alt={typeof block.props.alt === 'string' ? block.props.alt : ''}
          failedLabel={imageMissing}
        />
      ) : block.type === 'heading' ? (
        React.createElement(`h${level}`, {}, toPlainText(block.text))
      ) : block.type === 'to_do' ? (
        <p>
          <span aria-hidden>{block.props.checked === true ? '☑' : '☐'}</span>{' '}
          <Words runs={block.text} />
        </p>
      ) : (
        <p>
          <Words runs={block.text} />
        </p>
      )}
      {row.children.map((child) => (
        <PrintedBlock key={child.block.id} row={child} imageMissing={imageMissing} />
      ))}
    </section>
  )
}

/** Words keep their own marks; an inline object prints the label the app shows for it. */
function Words({ runs }: { runs: readonly Run[] }) {
  return (
    <>
      {runs.map((run, index) => (
        <span
          key={index}
          style={{
            fontWeight: run.m?.b ? 700 : undefined,
            fontStyle: run.m?.i ? 'italic' : undefined,
            textDecoration: run.m?.s ? 'line-through' : undefined,
          }}
        >
          {run.ref ? toPlainText([run]) : run.t}
        </span>
      ))}
    </>
  )
}

function PrintImage({ src, alt, failedLabel }: { src: string; alt: string; failedLabel: string }) {
  const [failed, setFailed] = useState(false)
  if (failed || !src) return <p data-print-image-missing="">{failedLabel}</p>
  return (
    <figure>
      <img src={src} alt={alt} onError={() => setFailed(true)} />
    </figure>
  )
}
