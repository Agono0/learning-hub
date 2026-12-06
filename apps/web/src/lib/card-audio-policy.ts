/**
 * What `audio.autoplay-cards` decides (#3871).
 *
 * The setting is an enum - never, front, both - and it is stored per account. Until now nothing
 * read it, so a reader could turn card audio on or off and the studio played exactly what it always
 * played. The value now decides which part of a card the commute studio speaks by itself.
 *
 * Kept as a plain function so the rule is testable without a browser or a speech engine: an unknown
 * or missing value speaks nothing, which is the setting's own default and the safe direction when
 * a stored value is out of range.
 */
export type CardAudioPart = 'front' | 'back'
export type CardAudioSetting = 'never' | 'front' | 'both'

export function shouldSpeak(part: CardAudioPart, value: unknown): boolean {
  if (value === 'both') return true
  if (value === 'front') return part === 'front'
  return false
}
