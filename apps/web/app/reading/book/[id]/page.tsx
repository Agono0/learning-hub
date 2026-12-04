/**
 * /reading/book/:id — an imported EPUB opened as a book (18/25 EPB-002). The reader is a client
 * component; this thin server file exists because the native static export needs
 * `generateStaticParams` for every dynamic segment. One placeholder param is exported so the export
 * builds; on the web target `dynamicParams` stays on, so every real book id still renders.
 */
import React from 'react'
import { MotionSurface } from '@/motion'
import { ReaderBookRoute } from './ReaderBookRoute'

export function generateStaticParams() {
  return [{ id: '1' }]
}

export default function ReaderBookPage() {
  return (
    <MotionSurface id="reading.book">
      <ReaderBookRoute />
    </MotionSurface>
  )
}
