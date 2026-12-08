import { Suspense } from 'react'
import { AccessReview } from '@/components/AccessReview'

/**
 * /access/review - the access review (spec 11.104, PRM-1080 to PRM-1089). The screen reads one
 * snapshot from `/api/access/review`; `?workspaceId=` picks the workspace and `?folderId=` narrows
 * the review to one folder, and without either it follows the workspace the console acts on.
 */
export default function AccessReviewPage() {
  return (
    <Suspense fallback={null}>
      <AccessReview />
    </Suspense>
  )
}
