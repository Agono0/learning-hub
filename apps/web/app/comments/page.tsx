import type { Metadata } from 'next'
import { CommentsInbox } from '@/components/comments/CommentsInbox'

export const metadata: Metadata = { title: 'Comments' }

/** The comment inbox (spec 09 COL-029): every thread that needs the reader. */
export default function CommentsPage() {
  return <CommentsInbox />
}
