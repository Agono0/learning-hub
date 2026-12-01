import type { Metadata } from 'next'
import { CollectionsIndex } from '@/components/collections/CollectionsIndex'

export const metadata: Metadata = { title: 'Collections' }

/** Manual collections (spec 05.39 KNW-520/523). */
export default function CollectionsPage() {
  return <CollectionsIndex />
}
