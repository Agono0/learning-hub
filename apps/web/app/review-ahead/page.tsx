import { pageMetadata } from '@/lib/page-metadata'
import { ReviewAheadOffer } from '@/components/review/ReviewAheadOffer'

export const metadata = pageMetadata()

/** Review ahead of schedule: the offer, its window and its price (spec 10.61 SAH-001). */
export default function ReviewAheadPage() {
  return <ReviewAheadOffer />
}
