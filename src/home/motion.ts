// One place for every transition, so motion never contradicts itself.
// Nothing here waits for a user, blocks a tap or changes state: each helper only
// paints, and returns immediately. All of them stand down for reduced motion.
const reader = () => matchMedia('(prefers-reduced-motion: no-preference)').matches

/** Tap feedback stays short, a new screen stays quick, one confirmation may breathe. */
export const TAP_MS = 140
export const SCREEN_MS = 260
export const ART_MS = 280
export const EASE = 'cubic-bezier(.2, .78, .22, 1)'

/** Bring a screen in from one side. Forward arrivals come from the right, Back from the left. */
export function slide(el: HTMLElement | null, forward = true) {
  if (!el || !reader()) return
  el.animate(
    [{ transform: `translateX(${forward ? 30 : -30}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }],
    { duration: SCREEN_MS, easing: EASE },
  )
}

/** Fade a part of a screen without moving it, so artwork can travel on its own. */
export function fade(el: HTMLElement | null, from: number, to: number, ms = TAP_MS) {
  if (!el || !reader()) return
  el.animate([{ opacity: from }, { opacity: to }], { duration: ms, easing: 'linear' })
}

/**
 * Swap a number in place: the old digits leave upward, the new ones arrive from below.
 * The value is only painted once the swap settles, and never gets stuck there.
 */
export function roll(host: HTMLElement, next: string) {
  const previous = host.textContent ?? ''
  if (!reader() || previous === next || !previous.trim()) {
    host.textContent = next
    return
  }
  const run = (copy: string, leaving: boolean) => {
    const span = document.createElement('span')
    span.className = leaving ? 'digits-run leaving' : 'digits-run'
    if (leaving) span.setAttribute('aria-hidden', 'true')
    for (const char of copy) span.append(document.createTextNode(char))
    return span
  }
  const track = document.createElement('span')
  track.className = 'digits'
  const outgoing = run(previous, true)
  const incoming = run(next, false)
  track.append(outgoing, incoming)
  host.replaceChildren(track)
  let settled = false
  const settle = () => {
    if (settled || !track.isConnected) return
    settled = true
    host.textContent = next
  }
  const moves = [
    outgoing.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-70%)', opacity: 0 }], { duration: 210, easing: EASE }),
    incoming.animate([{ transform: 'translateY(70%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 210, easing: EASE }),
  ]
  Promise.allSettled(moves.map(move => move.finished)).then(settle)
  window.setTimeout(settle, 320)
}

/** Replay a short scale on a badge once its new number is on screen. */
export function bump(el: HTMLElement | null) {
  if (!el || !reader()) return
  el.animate({ transform: ['scale(.8)', 'scale(1.14)', 'scale(1)'] }, { duration: 220, easing: EASE })
}
