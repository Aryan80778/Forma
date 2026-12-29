import type { CSSProperties, ReactNode } from 'react'
import { Clock, Plus, Heart } from '@phosphor-icons/react'
import { Price, Artwork, QuickAdd, SaveButton } from './shared'
import type { Actions } from './shared'
import type { Offer } from './catalog'

export const finishes = {
  plus: ['Mint wave', '#d5f8f1'],
  claude: ['Apricot swirl', '#ffebd9'],
  gemini: ['Lilac silk', '#eae6ff'],
  spotify: ['Jade ripple', '#d7fae8'],
  figma: ['Rose folds', '#ffe6ef'],
  cursor: ['Silver wave', '#e8eefb'],
  perplexity: ['Sky swirl', '#daf4ff'],
  notion: ['Lemon silk', '#fff3d0'],
  go: ['Blue folds', '#e0ebff'],
  firefly: ['Coral ripple', '#ffe8e2'],
  copilot: ['Iris swirl', '#efe8ff'],
  youtube: ['Cherry wave', '#ffe2e6'],
  replit: ['Peach silk', '#ffe9cd'],
  pro: ['Indigo ripple', '#e7e9ff'],
  dropbox: ['Ocean folds', '#e2f0ff'],
  max: ['Honey wave', '#ffefd0'],
} as const

export function CardV2({
  item,
  actions,
  eager = true,
  children,
}: {
  item: Offer
  actions?: Actions
  eager?: boolean
  children?: ReactNode
}) {
  const finish = finishes[item.artwork as keyof typeof finishes] || finishes.plus
  const body = (
    <>
      <span className="v2-art">
        <Artwork item={item} eager={eager} />
        {children}
      </span>
      <span className={'product-name' + (item.name.length > 15 ? ' long' : '')}>{item.name}</span>
      <span className="duration">
        <Clock size={15} />
        {item.validity}
      </span>
      <Price value={item.price} />
    </>
  )
  return (
    <div
      className={'tile-v2' + (item.price >= 100000 ? ' large-sum' : '')}
      style={{ '--tint': finish[1] } as CSSProperties}
    >
      {actions ? (
        <>
          <button type="button" className="product-open" onClick={() => actions.open(item)}>
            {body}
          </button>
          <SaveButton item={item} actions={actions} />
          <QuickAdd item={item} actions={actions} />
        </>
      ) : (
        <>
          <div className="product-open">{body}</div>
          <span className="save-button" aria-hidden="true">
            <span>
              <Heart />
            </span>
          </span>
          {item.available ? (
            <span className="quick-add" aria-hidden="true">
              <span>
                <Plus weight="bold" />
              </span>
            </span>
          ) : (
            <span className="sold">Sold out</span>
          )}
        </>
      )}
    </div>
  )
}
export function GalleryV2({ items, actions }: { items: Offer[]; actions: Actions }) {
  return (
    <ul className="gallery gallery-v2">
      {items.map((item, index) => (
        <li key={item.id}>
          <CardV2 item={item} actions={actions} eager={index < 8} />
        </li>
      ))}
    </ul>
  )
}
