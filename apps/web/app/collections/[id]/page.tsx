import type { Metadata } from 'next'
import { CollectionDetail } from '@/components/collections/CollectionDetail'

export const metadata: Metadata = { title: 'Collection' }

/** One manual collection (spec 05.39 KNW-520/521/522/523). */
export default async function CollectionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <CollectionDetail id={id} />
}
