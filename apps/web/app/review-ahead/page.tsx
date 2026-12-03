import type { Metadata } from 'next'
import { ReviewAheadOffer } from '@/components/review/ReviewAheadOffer'

export const metadata: Metadata = { title: 'Review ahead' }

/** Review ahead of schedule: the offer, its window and its price (spec 10.61 SAH-001). */
export default function ReviewAheadPage() {
  return <ReviewAheadOffer />
}
