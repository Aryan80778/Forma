// One place for every transition, so motion never contradicts itself.
// Nothing here waits for a user, blocks a tap or changes state: each helper only
// paints, and returns immediately. All of them stand down for reduced motion.
const reader = () => matchMedia('(prefers-reduced-motion: no-preference)').matches

/** Tap feedback stays short, a new screen settles softly, artwork travels a little longer. */
export const TAP_MS = 120
export const SCREEN_MS = 320
export const ART_MS = 340
/** Arrivals leave at once and land softly, so nothing eases in or stops with a jolt. */
export const EASE = 'cubic-bezier(.16, 1, .3, 1)'
/** Travelling artwork starts more gently, so its path stays readable while it moves. */
export const EASE_MOVE = 'cubic-bezier(.25, .8, .25, 1)'

/** Bring a screen in from one side. Forward arrivals come from the right, Back from the left. */
export function slide(el: HTMLElement | null, forward = true) {
  if (!el || !reader()) return
  el.animate(
    [
      { transform: `translateX(${forward ? 20 : -20}px) scale(.99)`, opacity: 0 },
      { transform: 'none', opacity: 1 },
    ],
    { duration: SCREEN_MS, easing: EASE },
  )
  cascade(el)
}

/**
 * A screen's blocks arrive one after another, so it assembles instead of appearing.
 * The delay stops growing after a few blocks, so nothing waits long.
 */
export function cascade(host: HTMLElement | null, step = 36, first = 70, cap = 6) {
  if (!host || !reader()) return
  let index = 0
  for (const child of host.children) {
    if (!(child instanceof HTMLElement) || child.hidden) continue
    child.animate(
      [{ transform: 'translateY(14px)', opacity: 0 }, { transform: 'none', opacity: 1 }],
      { duration: 300, delay: first + step * Math.min(index++, cap), easing: EASE, fill: 'backwards' },
    )
  }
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
    outgoing.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-70%)', opacity: 0 }], { duration: 240, easing: EASE }),
    incoming.animate([{ transform: 'translateY(70%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 240, easing: EASE }),
  ]
  Promise.allSettled(moves.map(move => move.finished)).then(settle)
  window.setTimeout(settle, 360)
}

/** Replay a short scale on a badge once its new number is on screen. */
export function bump(el: HTMLElement | null) {
  if (!el || !reader()) return
  el.animate({ transform: ['scale(.8)', 'scale(1.16)', 'scale(1)'] }, { duration: 260, easing: EASE })
}

/** A control answers a tap on its own: it dips, overshoots once and rests. */
export function pop(el: HTMLElement | null) {
  if (!el || !reader()) return
  el.animate({ transform: ['scale(.92)', 'scale(1.07)', 'none'] }, { duration: 280, easing: EASE })
}
