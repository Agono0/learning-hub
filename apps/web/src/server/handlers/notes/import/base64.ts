/**
 * Base64 decoding for import uploads.
 *
 * The import screen reads the user's files as bytes, not as text: a file that
 * is not valid UTF-8 has to be DETECTED and reported (IPT-002 rule 8), and a
 * client that already decoded it would have replaced the bad bytes with
 * replacement characters, hiding the problem.
 *
 * `atob` exists in Node and in the native webview, so this stays free of
 * `node:*` imports and the handler keeps working in every host (hard rule 2).
 */
export function decodeBase64(text: string): Uint8Array | null {
  try {
    const binary = atob(text)
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i)
    return bytes
  } catch {
    return null
  }
}
