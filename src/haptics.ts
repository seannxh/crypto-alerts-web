/** A tiny buzz on phones that support it, so actions feel physical. Does nothing elsewhere. */
export function tap(milliseconds = 12) {
  try {
    navigator.vibrate?.(milliseconds)
  } catch {
    // Not available, nothing to do.
  }
}
