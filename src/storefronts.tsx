import {
  CalendarBlank,
  CaretDown,
  Code,
  GridFour,
  MusicNotes,
  PenNib,
  SlidersHorizontal,
  Sparkle,
  Stack,
} from '@phosphor-icons/react'
import type { Category, Offer, Filter } from './catalog'
import { categories, defaults } from './catalog'
import { Artwork, Price, QuickAdd, SaveButton, enhanced, original, sola } from './shared'
import type { Actions } from './shared'

export function Gallery({ items, actions }: { items: Offer[]; actions: Actions }) {
  return (
    <ul className="gallery">
      {items.map((item, index) => (
        <li key={item.id} className={enhanced && !item.available ? 'card unavailable' : 'card'}>
          <button
            type="button"
            className="product-open"
            aria-haspopup="dialog"
            onClick={() => actions.open(item)}
          >
            <span className="art">
              <Artwork item={item} eager={index < 8} />
            </span>
            <span
              className={'product-name' + (enhanced && item.name.length > 15 ? ' long-name' : '')}
            >
              {item.name}
            </span>
            <span className="duration">
              <CalendarBlank size={15} />
              {item.validity}
              {enhanced && <span className="delivery-summary">{item.delivery}</span>}
            </span>
            <Price value={item.price} />
          </button>
          <SaveButton item={item} actions={actions} />
          <QuickAdd item={item} actions={actions} />
        </li>
      ))}
    </ul>
  )
}
// Sola uses one separately illustrated pass per offer.
export function Passes({ items, actions }: { items: Offer[]; actions: Actions }) {
  return (
    <ul className="passes">
      {items.map((item, index) => (
        <li key={item.id} className={'pass ' + item.artwork}>
          <button type="button" className="product-open" onClick={() => actions.open(item)}>
            <Artwork item={item} className="medal" eager={index < 6} />
            <span className={'product-name' + (item.name.length > 16 ? ' long' : '')}>
              {item.name}
            </span>
            <span className="duration">
              <CalendarBlank size={16} />
              {item.validity}
              {item.available && (
                <>
                  <i />
                  {item.timing}
                </>
              )}
            </span>
            <Price value={item.price} />
          </button>
          <SaveButton item={item} actions={actions} />
          <QuickAdd item={item} actions={actions} />
        </li>
      ))}
    </ul>
  )
}

const icons = [GridFour, Sparkle, PenNib, Stack, Code, MusicNotes]
export function Categories({
  category,
  choose,
}: {
  category: Category
  choose: (cat: Category) => void
}) {
  return (
    <nav className="categories" aria-label="Categories">
      {categories.map((cat, i) => {
        const Icon = icons[i]
        return (
          <button
            key={cat}
            type="button"
            aria-label={cat}
            aria-pressed={category === cat}
            onClick={(e) => {
              const el = e.currentTarget
              const nav = el.parentElement!
              nav.scrollTo({
                left: el.offsetLeft - (nav.clientWidth - el.offsetWidth) / 2,
                behavior: matchMedia('(prefers-reduced-motion: reduce)').matches
                  ? 'instant'
                  : 'smooth',
              })
              choose(cat)
            }}
          >
            <span>
              {!sola && !original && (
                <img alt="" width={38} height={38} src={'/categories/' + i + '.webp'} />
              )}
              {original && <Icon weight={category === cat ? 'fill' : 'regular'} />}
              {!original && cat === 'AI tools' ? (
                <>
                  <b className="short-ai">AI</b>
                  <b className="long-ai">AI tools</b>
                </>
              ) : (
                cat
              )}
            </span>
          </button>
        )
      })}
    </nav>
  )
}

export function FilterButton({
  filter,
  open,
  compact = false,
}: {
  filter: Filter
  open: () => void
  compact?: boolean
}) {
  const changed =
    filter.sort !== defaults.sort ||
    filter.instant ||
    filter.stock ||
    !!filter.method ||
    !!filter.priceBand
  const label =
    filter.sort === defaults.sort
      ? 'Popular'
      : filter.sort === 'Name A–Z'
        ? 'A–Z'
        : filter.sort === 'Price low to high'
          ? 'Price ↑'
          : 'Price ↓'
  return (
    <button
      type="button"
      className={'filter-button hit' + (compact ? ' compact' : '') + (changed ? ' active' : '')}
      aria-label={
        'Sort & filter, ' +
        filter.sort +
        (filter.instant ? ', instant delivery' : '') +
        (filter.stock ? ', in stock' : '') +
        (filter.method ? ', ' + filter.method : '') +
        (filter.priceBand ? ', ' + filter.priceBand + ' USDT' : '')
      }
      aria-haspopup="dialog"
      onClick={open}
    >
      {compact ? (
        <>
          <SlidersHorizontal size={22} weight="regular" />
          {enhanced &&
            changed &&
            (filter.instant || filter.stock || filter.method || filter.priceBand) && <i />}
        </>
      ) : (
        <>
          {sola && <SlidersHorizontal size={19} />}
          {label}
          {!sola && <CaretDown size={14} weight="bold" />}
        </>
      )}
    </button>
  )
}
