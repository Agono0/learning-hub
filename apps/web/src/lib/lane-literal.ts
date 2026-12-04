/**
 * Resolves a module-level English literal (tier, hat or quadrant names) to its
 * lane entry. Falls back to the English text when no entry exists, so English
 * mode and unkeyed strings render unchanged.
 */
export function litKey(en: string): string {
  return (
    's4q.lit.' +
    en
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '')
      .slice(0, 60)
  )
}

export function lit(t: (key: string) => string, en: string): string {
  const key = litKey(en)
  const out = t(key)
  return out === key || !out ? en : out
}
