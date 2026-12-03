import type { Metadata } from 'next'
import { CardScheduleStudio } from '@/components/cards/CardScheduleStudio'

export const metadata: Metadata = { title: 'Card schedule' }

/** Forget a card or set its due date by hand (spec 10.68, spec 10.51). */
export default function CardSchedulePage() {
  return <CardScheduleStudio />
}
