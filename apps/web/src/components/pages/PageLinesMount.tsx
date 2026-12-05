'use client'
import React from 'react'
import { PageHeaderLine } from './designer/PageHeaderLine'
import { PageFooterLine } from './designer/PageFooterLine'

/**
 * The page's own lines on the editing screen. The header line shows only when the page has a header
 * day set (the screen already shows the name in the title field); the footer line shows only when the
 * page holds one. The print view mounts them separately, always, in PrintSheets.
 */
export function ScreenHeaderLine({
  title,
  headerDate,
  locale,
}: {
  title: string
  headerDate?: string | null
  locale: string
}) {
  if (!headerDate) return null
  return <PageHeaderLine title={title} date={headerDate} locale={locale} />
}

export function ScreenFooterLine({ footer, locale }: { footer?: string | null; locale: string }) {
  return <PageFooterLine footer={footer ?? null} locale={locale} />
}
