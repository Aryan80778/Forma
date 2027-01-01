// Every layer is a real history entry. Counting our own entries lets a screen
// know whether the shopper moved forward or came back, so it can arrive from the
// correct side without ever guessing.
let depth = Number((history.state as { depth?: number } | null)?.depth ?? 0)
let comingBack = false

/** Push one layer. Keeping the caller's own state shape lets each view read its own route. */
export function push(state: unknown, url?: string) {
  depth += 1
  comingBack = false
  history.pushState({ ...(state as object), depth }, '', url)
}

/** Record a history event and report whether it moved the shopper backward. */
export function travelledBack(event: PopStateEvent) {
  const next = Number((event.state as { depth?: number } | null)?.depth ?? 0)
  comingBack = next < depth
  depth = next
  return comingBack
}

/** True when the screen on show was reached by going back. */
export const arrived = () => comingBack
