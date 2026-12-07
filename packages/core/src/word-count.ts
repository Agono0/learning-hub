/**
 * How long a text is, in words (#2378).
 *
 * One definition for both sides of the wire: the reading shelf shows a document's length, and the
 * route computes it where the text already is so the shelf does not have to ship every document
 * body to the client just to count it. Words are whitespace runs, so the same sentence counts the
 * same in Arabic and in English.
 */
export function countWords(text: string): number {
  let words = 0
  let inWord = false
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i)
    const space = code === 32 || code === 9 || code === 10 || code === 13
    if (space) inWord = false
    else if (!inWord) {
      inWord = true
      words += 1
    }
  }
  return words
}
