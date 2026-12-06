/**
 * Grading of a typed retest answer. Case, punctuation, spacing and the English articles do not
 * make an answer wrong, so they are removed from both sides before comparing. An empty answer
 * never matches.
 */
export function normaliseRetest(text: string): string {
  return text
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 0 && w !== 'a' && w !== 'an' && w !== 'the')
    .join(' ')
}

export function retestMatches(answer: string, target: string): boolean {
  const given = normaliseRetest(answer)
  return given.length > 0 && given === normaliseRetest(target)
}
