/**
 * Learner profiles, as a teaching patch.
 *
 * A profile is the learner's own statement about how they want a session to run. It is not a
 * diagnosis, it is never inferred from behaviour, and it is never set for someone else: the record
 * it writes is keyed on the learner's own account and a course owner cannot read or write it. The
 * name says what it changes, not what the learner has.
 *
 * Only one profile ships, and only because every field in it is read by the session shaper. The
 * other adaptations in the research (reinforcement at the answer, free resume, the session rail,
 * the single-action start, reading spacing and text to speech) are real and supported, and none of
 * them has a session surface in this pipeline yet. They are listed in `notYet` so the next agent
 * adds the surface and the field together, rather than a field that changes nothing.
 *
 * Evidence is named here and kept out of the UI copy: the panel shows the mechanism line, never a
 * figure, because a number in a learner's face reads as a promise this code cannot keep.
 */
import type { TeachingConfigPatch } from './types'

export const TEACHING_PROFILE_IDS = ['attention-and-initiation'] as const
export type TeachingProfileId = (typeof TEACHING_PROFILE_IDS)[number]

export interface TeachingProfile {
  id: TeachingProfileId
  /** What it changes, in the learner's words. Never a label for the learner. */
  label: string
  blurb: string
  /** The fields this profile sets. Every one is read by `shapeTeachingSession`. */
  teaching: TeachingConfigPatch
  /** The mechanisms behind it, with the honest limit of each. */
  mechanisms: string[]
  /** What this profile does not do yet, and the surface each one needs first. */
  notYet: string[]
}

export const TEACHING_PROFILES: readonly TeachingProfile[] = [
  {
    id: 'attention-and-initiation',
    label: 'Short session, few new cards',
    blurb:
      'A session with a stated end, and a small number of unseen cards. You can raise either yourself at any time.',
    teaching: { newItemsPerSession: 3 },
    mechanisms: [
      'New cards get their own dose, separate from review cards, so a short session cannot open with a wall of unseen cards. Three is a preference, not a measured optimum.',
      'The session limit stays the app default of 20 cards, so the session states a number before it starts. A learner who wants longer sets it themselves.',
      'Segmenting with learner-controlled pacing (Mayer & Moreno 2003) is why a stated length is offered at all. It does not show that a particular block length helps attention difficulties, and the one direct test of chunking seatwork found no productivity or behaviour effect.',
    ],
    notYet: [
      'Reinforcement at the answer (Luman et al. 2005; Marx et al. 2021 on delay discounting) needs a feedback surface the session does not have. The preset comment that claimed immediate feedback described behaviour the code did not have; it is corrected, not implemented.',
      'If-then start plans (Gollwitzer & Sheeran 2006, d = 0.65; Gawrilow et al. 2011 with children) are the best-supported single adaptation here and are not built: they need the start screen.',
      'Free resume, the visible session rail, and the single-action start are presentation, not teaching config, and none of them is wired.',
      'Reading support (letter spacing, line length, text to speech; Zorzi et al. 2012, Wood et al.) is a second profile. It needs the card renderer to read those values before it can be offered, so it is not offered.',
      'An unlimited session is not representable: the contract caps a session at 100 cards. The profile default is the app default of 20.',
    ],
  },
]

export function teachingProfileById(id: string | null | undefined): TeachingProfile | null {
  if (!id) return null
  return TEACHING_PROFILES.find((profile) => profile.id === id) ?? null
}

/** The teaching patch a profile writes, or null when the id is not a profile this app ships. */
export function teachingPatchForProfile(id: string | null | undefined): TeachingConfigPatch | null {
  return teachingProfileById(id)?.teaching ?? null
}
