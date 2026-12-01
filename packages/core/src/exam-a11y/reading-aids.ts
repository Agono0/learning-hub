/**
 * ARE-122: reading support inside exams. Aids are off by default, the profile can lock them off with
 * the lock shown before the start, they change no content and no grading, and tashkeel stays a reading
 * aid unless the exam is a reading-without-diacritics assessment (spec 24.8).
 */
export type ReadingAid = 'spacing' | 'larger_text' | 'line_focus' | 'tashkeel'

export interface AidProfile {
  allowedAids: readonly ReadingAid[]
  readingWithoutDiacritics: boolean
}

/** Rule 1 and 2: default off, and a lock is declared on the pre-start screen. */
export function aidAvailability(
  profile: AidProfile,
  userPrefs: readonly ReadingAid[],
): { available: ReadingAid[]; locked: ReadingAid[]; preStartNote: boolean } {
  const all: ReadingAid[] = ['spacing', 'larger_text', 'line_focus', 'tashkeel']
  const available = all.filter((aid) => profile.allowedAids.includes(aid))
  const locked = all.filter((aid) => !profile.allowedAids.includes(aid))
  return {
    available: available.filter((aid) => userPrefs.includes(aid)),
    locked,
    preStartNote: locked.length > 0,
  }
}

/** Rule 4: tashkeel is withdrawn only when the exam is explicitly a reading-without-diacritics one. */
export function tashkeelAllowed(profile: AidProfile): { allowed: boolean; reason: string } {
  if (profile.readingWithoutDiacritics) {
    return { allowed: false, reason: 'reading_without_diacritics_assessment' }
  }
  return { allowed: profile.allowedAids.includes('tashkeel'), reason: 'profile_allows' }
}

/** Rule 3: aids are presentation only, so the stored answer is identical either way. */
export function applyAids(
  answer: string,
  aids: readonly ReadingAid[],
): {
  rendered: string
  storedAnswer: string
  presentationOnly: true
  applied: ReadingAid[]
} {
  return { rendered: answer, storedAnswer: answer, presentationOnly: true, applied: [...aids] }
}
