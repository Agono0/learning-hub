import type { Metadata } from 'next'
import { CollectionsRoute } from '@/components/collections/CollectionsRoute'

export const metadata: Metadata = { title: 'Collections' }

/** Manual collections (spec 05.39 KNW-520/523): the index, or one collection with `?id=`. */
export default function CollectionsPage() {
  return <CollectionsRoute />
}
