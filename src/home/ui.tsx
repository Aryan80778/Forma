import React from 'react'

const symbols = {
  edit: <path d="m4 15.1-.9 5.8 5.7-1 11.1-11a2.4 2.4 0 0 0 0-3.4l-1.5-1.4a2.4 2.4 0 0 0-3.4 0ZM13.6 5.5l4.9 4.9" />,
  copy: <><rect x="8" y="8" width="13" height="13" rx="3" /><path d="M15.5 5V4.8A2.5 2.5 0 0 0 13 2.5H5A2.5 2.5 0 0 0 2.5 5v8A2.5 2.5 0 0 0 5 15.5" /></>,
  receipt: <path d="M4 21V3l4 2 4-2 4 2 4-2v18l-4-2-4 2-4-2-4 2Zm4-11h8m-8 4h5" />,
  expand: <path d="m6 9 6 6 6-6" />,
  trash: <path d="M3.5 6.2h17M9 6V3.7Q9 3 10 3h4q1 0 1 .7V6M5.6 6.4l.85 12.4q.15 2 2.2 2h6.7q2 0 2.2-2l.85-12.4M10 10v7m4-7v7" />,
  minus: <path d="M4 12h16" />,
  plus: <path d="M4 12h16M12 4v16" />,
  help: <><circle cx="12" cy="12" r="9.4" /><path d="M9.3 9c.42-3.4 5.75-3.3 5.6-.05C14.8 11.3 12 11 12 13.4M12 16.8v.15" /></>,
  heart: (
    <path d="M12 20.7c-1-.8-5.6-4.2-7.6-6.8C.3 8.6 2.9 3.2 7.5 3.2c2.2 0 3.6 1.2 4.5 2.6.9-1.4 2.3-2.6 4.5-2.6 4.6 0 7.2 5.4 3.1 10.7-2 2.6-6.6 6-7.6 6.8Z" />
  ),
  search: (
    <>
      <circle cx="10.8" cy="10.8" r="7.7" />
      <path d="m16.3 16.3 4.65 4.65" />
    </>
  ),
  tote: (
    <>
      <path d="M5.25 7.4h13.5a1.55 1.55 0 0 1 1.55 1.4l1 10a2.4 2.4 0 0 1-2.4 2.65H5.1a2.4 2.4 0 0 1-2.4-2.65l1-10a1.55 1.55 0 0 1 1.55-1.4Z" />
      <path d="M8 9V6.6a4 4 0 0 1 8 0V9" />
    </>
  ),
  back: <path d="M20.5 12h-17m7-7-7 7 7 7" />,
  check: <path d="m4 12.5 5.4 5.3L20 6.4" />,
  calendar: (
    <>
      <rect x="3.15" y="4.9" width="17.7" height="16.1" rx="3.3" />
      <path d="M7.75 2.6v4.2m8.5-4.2v4.2m-12.7 3h16.9" />
    </>
  ),
  add: (
    <>
      <path className="plus" d="M4.6 12h14.8M12 4.6v14.8" />
      <path className="tick" d="M4.2 12.5 9.6 18 20 6.8" />
    </>
  ),
  sort: <path d="M3.25 5.75h17.5m-17.5 6.25h12.5m-12.5 6.25h7.5" />,
  lock: <><rect x="4.5" y="10.2" width="15" height="10.8" rx="3" /><path d="M8 10.2V7.4a4 4 0 0 1 8 0v2.8M12 14.6v2.2" /></>,
  shield: <path d="M12 2.9 4.6 5.7v5.6c0 4.7 3.1 8 7.4 9.8 4.3-1.8 7.4-5.1 7.4-9.8V5.7ZM8.7 11.9l2.4 2.4 4.3-4.6" />,
  store: <path d="M4.2 10.4V20h15.6v-9.6M3 9.2 5 3.6h14l2 5.6a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0ZM9.6 20v-5.2h4.8V20" />,
  next: <path d="M3.5 12h17m-7-7 7 7-7 7" />,
  // A note folded over the front pocket, with the clasp as one dot.
  wallet: (
    <>
      <path d="M3.5 7.6V6.4A2.4 2.4 0 0 1 5.9 4h10.2a2.4 2.4 0 0 1 2.4 2.4v1.2" />
      <path d="M3.5 7.6v9.7a2.7 2.7 0 0 0 2.7 2.7h11.6a2.7 2.7 0 0 0 2.7-2.7v-5a2.7 2.7 0 0 0-2.7-2.7H6.2a2.7 2.7 0 0 0-2.7 2.7" />
      <path d="M16.3 13.6h.01" />
    </>
  ),
  close: <path d="m5.5 5.5 13 13m0-13-13 13" />,
}
export type IconName = keyof typeof symbols
export function Icon({ name }: { name: IconName }) {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {symbols[name]}
    </svg>
  )
}

const artwork = (
  <>
    <img src="/home/signature/forma-light.svg" alt="Forma" width="222" height="62" />
    <span className="byline">by <strong>Satyam</strong></span>
  </>
)
export function Wordmark({ as = 'mark' }: { as?: 'button' | 'link' | 'mark' }) {
  if (as === 'button') return <button className="brand" aria-label="Forma by Satyam, home">{artwork}</button>
  if (as === 'link') return <a className="brand" href="/" aria-label="Forma by Satyam, home">{artwork}</a>
  return <span className="brand">{artwork}</span>
}
