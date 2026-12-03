/**
 * /reading/:id — the reader page (spec 18/02 PDF-001, 18/04 RDG-002). The page itself is a client
 * component; this thin server file exists because the native static export needs `generateStaticParams`
 * for every dynamic segment. One placeholder param is exported so the export builds; on the web target
 * `dynamicParams` stays on, so every real source id still renders at request time.
 */
import React from 'react'
import { ReadingSourceView } from '@/ui/ReadingSourceView'

export function generateStaticParams() {
  return [{ id: '1' }]
}

export default function Page() {
  return <ReadingSourceView />
}
