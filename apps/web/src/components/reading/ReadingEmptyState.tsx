'use client'

/**
 * Empty states in the reader (spec 18/49 WLC-006): an empty library or an empty notes list says what
 * to do next in one short line and offers exactly one action. No marketing text, no required picture.
 */
import React from 'react'
import Link from 'next/link'
import { emptyStateFor, type EmptyKind } from '@learning-hub/core/firstread/empty'
import { useReadingTranslator } from '@/components/reading/reading-locale'
import './reading-lane-catalogs'

export function ReadingEmptyState({ kind }: { kind: EmptyKind }) {
  const { t } = useReadingTranslator()
  const e = emptyStateFor(kind)
  return (
    <section data-testid={`empty-${kind}`} className="rounded-xl border border-ac-text/15 p-4">
      <h3 className="text-sm font-medium">{t(e.titleKey)}</h3>
      <p className="mt-1 text-sm text-secondary">{t(e.bodyKey)}</p>
      <Link href={e.href} className="mt-3 inline-flex min-h-11 items-center text-sm underline">
        {t(e.actionKey)}
      </Link>
    </section>
  )
}
