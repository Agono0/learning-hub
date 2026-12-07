/**
 * Fullscreen and keep-awake are asked for in the press that starts a Max Focus block, because the
 * browser only grants them inside a gesture. When the start then fails, nothing is running, so
 * what was asked for has to be given back: a failed start must not leave the screen fullscreen
 * and awake with no session behind it.
 */
export async function holdPresentationWhile<T>(
  request: () => void | Promise<unknown>,
  release: () => void | Promise<unknown>,
  run: () => Promise<T>,
): Promise<T> {
  void request()
  try {
    return await run()
  } catch (err) {
    try {
      await release()
    } catch {
      /* releasing is best effort: the start's own error is the one to report */
    }
    throw err
  }
}
