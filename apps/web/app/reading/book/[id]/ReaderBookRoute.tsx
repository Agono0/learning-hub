'use client'

/** The book reader itself (18/25 EPB-002): reads the book id from the route and opens that EPUB. */
import { useParams } from 'next/navigation'
import { ReaderBook } from '@/components/reading/ReaderBook'

export function ReaderBookRoute() {
  const params = useParams<{ id: string }>()
  const sourceId = Number(params?.id)
  if (!Number.isInteger(sourceId) || sourceId <= 0) {
    return <p role="alert">This book address is not valid.</p>
  }
  return <ReaderBook sourceId={sourceId} />
}
