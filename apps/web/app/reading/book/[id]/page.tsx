'use client'

/** The book reader route (18/25 EPB-002): /reading/book/[id] opens an imported EPUB as a book. */
import { useParams } from 'next/navigation'
import { ReaderBook } from '@/components/reading/ReaderBook'

export default function ReaderBookPage() {
  const params = useParams<{ id: string }>()
  const sourceId = Number(params?.id)
  if (!Number.isInteger(sourceId) || sourceId <= 0) {
    return <p role="alert">This book address is not valid.</p>
  }
  return <ReaderBook sourceId={sourceId} />
}
