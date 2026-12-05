/** Read-only navigation destinations. Nothing here grants a reward or writes study data. */
export type LandmarkId = 'grove' | 'observatory' | 'pavilion'
export type LandmarkQuality = 'high' | 'medium' | 'low'
export interface WorldLandmark {
  readonly id: LandmarkId
  readonly name: string
  readonly activity: string
  readonly linkLabel: string
  readonly description: string
  readonly href: '/courses' | '/review' | '/planner'
  readonly position: readonly [number, number, number]
  readonly color: number
}
export const WORLD_LANDMARKS: readonly WorldLandmark[] = [
  {
    id: 'grove',
    name: 'Reading grove',
    activity: 'Continue a course',
    linkLabel: 'Open course catalog',
    description: 'A quiet reading circle. Open your course catalog and choose what to learn next.',
    href: '/courses',
    position: [-9, 1.2, -10],
    color: 0x76ac80,
  },
  {
    id: 'observatory',
    name: 'Review observatory',
    activity: 'Review your cards',
    linkLabel: 'Open review queue',
    description:
      'A place to revisit what you know. Open the existing review queue; no answer is submitted here.',
    href: '/review',
    position: [6, 1.2, -11],
    color: 0x859bd8,
  },
  {
    id: 'pavilion',
    name: 'Planning pavilion',
    activity: 'Plan study time',
    linkLabel: 'Open study planner',
    description:
      'Make room for your next study day. Open the planner without changing your saved plan.',
    href: '/planner',
    position: [12, 1.2, 7],
    color: 0xd2a474,
  },
]
export function findLandmark(id: unknown): WorldLandmark | null {
  return WORLD_LANDMARKS.find((landmark) => landmark.id === id) ?? null
}
export function landmarkCamera(id: unknown) {
  const landmark = findLandmark(id)
  if (!landmark) return null
  const [x, y, z] = landmark.position
  return { target: [x, y + 1.4, z] as const, position: [x + 7, y + 7, z + 8] as const }
}
export interface PointerSample {
  x: number
  y: number
  id: number
  time: number
}
export function isLandmarkClick(start: PointerSample | null, end: PointerSample): boolean {
  return (
    !!start &&
    start.id === end.id &&
    end.time >= start.time &&
    end.time - start.time < 700 &&
    Math.hypot(end.x - start.x, end.y - start.y) <= 6
  )
}
/** Structural check works without a DOM in pure tests and with nested editable elements. */
export function allowsWorldMovement(
  target: { closest?: (selector: string) => unknown } | null,
): boolean {
  return !target?.closest?.(
    'input,textarea,select,button,a,[contenteditable=""],[contenteditable="true"],[role="textbox"],[role="dialog"]',
  )
}
export const LANDMARK_DETAIL_COUNT: Record<LandmarkQuality, number> = { low: 0, medium: 3, high: 6 }
