import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import {
  ArrowLeft,
  CaretLeft,
  CaretRight,
  Check,
  Clock,
  Heart,
  ListBullets,
  Minus,
  Plus,
  ShoppingBag,
  SquaresFour,
  Storefront,
  X,
} from '@phosphor-icons/react'
import { categories, catalog, defaults } from './catalog'
import type { Category, Offer, Filter } from './catalog'
import { Artwork, Empty, Price, QuickAdd, SaveButton, Sheet } from './shared'
import type { Actions, Bag } from './shared'

// A curated shelf and a complete catalog share offer IDs, so one bag works everywhere.
const picks = [
  'chatgpt-plus',
  'claude-pro',
  'perplexity-pro',
  'notion-plus',
  'figma-pro',
  'spotify-premium',
]
const featured = picks.map((id) => catalog.find((item) => item.id === id)!)
const categoryNames = ['All subscriptions', 'AI tools', 'Design', 'Work', 'Code', 'Media']
type ShopProps = {
  actions: Actions
  bag: Bag
  bagPulse: number
  count: number
  change: (item: Offer, delta: number) => void
  filter: Filter
  setFilter: (filter: Filter) => void
  category: Category
  search: ReactNode
  favorites: boolean
  query: string
  items: Offer[]
  reset: (keepSaved?: boolean) => void
  toggleSaved: () => void
  saved: string[]
  show: (kind: 'categories' | 'filter' | 'bag') => void
  clearCategory: () => void
}
type ItemProps = { item: Offer; actions: Actions; eager: boolean }

function Jewel({ item, actions, eager }: ItemProps) {
  return (
    <li className={'jewel tone-' + item.artwork}>
      <button type="button" className="product-open" onClick={() => actions.open(item)}>
        <span className="jewel-art">
          <Artwork item={item} eager={eager} />
        </span>
        <span className={'product-name' + (item.name.length > 15 ? ' long' : '')}>{item.name}</span>
        <span className="duration">
          <Clock size={15} />
          {item.validity}
        </span>
        <Price value={item.price} />
      </button>
      <SaveButton item={item} actions={actions} />
      <QuickAdd item={item} actions={actions} />
    </li>
  )
}

function Picks({ actions }: { actions: Actions }) {
  const strip = useRef<HTMLUListElement>(null)
  const [edges, setEdges] = useState({ start: true, end: false })
  useEffect(() => {
    const el = strip.current!
    const update = () => {
      const start = el.scrollLeft < 3
      const end = el.scrollLeft + el.clientWidth > el.scrollWidth - 3
      setEdges((previous) =>
        previous.start === start && previous.end === end ? previous : { start, end },
      )
    }
    const observer = new ResizeObserver(update)
    observer.observe(el)
    el.addEventListener('scroll', update, { passive: true })
    return () => {
      observer.disconnect()
      el.removeEventListener('scroll', update)
    }
  }, [])
  function page(direction: 1 | -1) {
    const el = strip.current!
    const cards = el.querySelectorAll('li')
    const step = cards[1].offsetLeft - cards[0].offsetLeft
    const visible = Math.round(el.clientWidth / step)
    el.scrollBy({
      left: step * visible * direction,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    })
  }
  return (
    <section className="pick-section" aria-labelledby="picks-title" aria-roledescription="carousel">
      <div className="line-title">
        <h2 id="picks-title">Top picks</h2>
        <div className="pagers">
          <button
            type="button"
            className="hit"
            aria-label="Previous picks"
            disabled={edges.start}
            onClick={() => page(-1)}
          >
            <CaretLeft weight="bold" />
          </button>
          <button
            type="button"
            className="hit"
            aria-label="Next picks"
            disabled={edges.end}
            onClick={() => page(1)}
          >
            <CaretRight weight="bold" />
          </button>
        </div>
      </div>
      <ul className="pick-strip" ref={strip}>
        {featured.map((item) => (
          <Jewel key={item.id} item={item} actions={actions} eager />
        ))}
      </ul>
    </section>
  )
}

function CompactOffer({
  item,
  actions,
  qty,
  change,
  eager,
}: ItemProps & { qty: number; change: ShopProps['change'] }) {
  return (
    <li className="compact-offer">
      <button type="button" className="product-open" onClick={() => actions.open(item)}>
        <span className="mini-art">
          <Artwork item={item} eager={eager} />
        </span>
        <span className="compact-label">
          <span className="product-name">{item.name}</span>
          <span className="spec">
            <Price value={item.price} />
            <i />
            <span className="duration">{item.validity}</span>
          </span>
        </span>
      </button>
      {qty > 0 ? (
        <div className="counter" aria-label={item.name + ' in bag'} role="group">
          <button
            type="button"
            aria-label={(qty === 1 ? 'Remove ' : 'Decrease ') + item.name}
            onClick={() => change(item, -1)}
          >
            <Minus weight="bold" />
          </button>
          <span aria-live="polite">{qty}</span>
          <button type="button" aria-label={'Increase ' + item.name} onClick={() => change(item, 1)}>
            <Plus weight="bold" />
          </button>
        </div>
      ) : (
        <QuickAdd item={item} actions={actions} />
      )}
    </li>
  )
}

function Navigation({
  count,
  bagPulse,
  saved,
  show,
  reset,
  toggleSaved,
  favorites,
  category,
}: ShopProps) {
  const active = favorites ? 'saved' : category !== 'All' ? 'categories' : 'store'
  return (
    <nav className="dock" aria-label="Shop navigation">
      <button
        type="button"
        className="shop-home"
        aria-current={active === 'store' ? 'page' : undefined}
        onClick={() => reset()}
      >
        <Storefront weight={active === 'store' ? 'fill' : 'regular'} />
        Shop
      </button>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-current={active === 'categories' ? 'page' : undefined}
        onClick={() => show('categories')}
      >
        <SquaresFour weight={active === 'categories' ? 'fill' : 'regular'} />
        Categories
      </button>
      <button
        type="button"
        className="pr-saved"
        aria-pressed={favorites}
        aria-label="Saved offers"
        onClick={toggleSaved}
      >
        <Heart weight={favorites ? 'fill' : 'regular'} />
        Saved
        {saved.length > 0 && !favorites && <i />}
      </button>
      <button
        type="button"
        className="bag-button"
        aria-label={'Bag ' + count + (count === 1 ? ' item' : ' items')}
        onClick={() => show('bag')}
      >
        <ShoppingBag weight={count ? 'fill' : 'regular'} />
        Bag
        {count > 0 && <b key={bagPulse}>{count}</b>}
      </button>
    </nav>
  )
}
export function CategorySheet({
  category,
  choose,
  close,
}: {
  category: Category
  choose: (value: Category) => void
  close: () => void
}) {
  return (
    <Sheet title="Categories" kind="category-sheet" close={close}>
      <h2 className="sheet-heading">Categories</h2>
      <div className="sheet-content">
        {categories.map((name, index) => {
          const total = catalog.filter((item) => name === 'All' || item.category === name).length
          return (
            <button
              key={name}
              type="button"
              aria-pressed={category === name}
              onClick={() => choose(name)}
            >
              <img src={'/categories/' + index + '.webp'} alt="" width="46" height="46" />
              <span>
                {categoryNames[index]}
                <small>{total} offers</small>
              </span>
              {category === name ? <Check weight="bold" /> : <CaretRight />}
            </button>
          )
        })}
      </div>
    </Sheet>
  )
}
export function PrismShop(props: ShopProps) {
  const {
    actions,
    bag,
    change,
    filter,
    category,
    query,
    favorites,
    search,
    items,
    reset,
    setFilter,
    clearCategory,
  } = props
  const [grid, setGrid] = useState(() => {
    const view = new URLSearchParams(location.search).get('view')
    if (view === 'grid' || view === 'list') return view === 'grid'
    try {
      return localStorage.getItem('prism:layout') === 'grid'
    } catch {
      return false
    }
  })
  function layout(next: boolean) {
    if (grid === next) return
    const url = new URL(location.href)
    if (url.searchParams.has('view')) {
      url.searchParams.set('view', next ? 'grid' : 'list')
      history.replaceState(history.state, '', url)
    }
    setGrid(next)
    window.scrollTo({ top: 0, behavior: 'instant' })
    try {
      localStorage.setItem('prism:layout', next ? 'grid' : 'list')
    } catch {
      /* Browsing without storage. */
    }
  }
  const applied = filter.instant || filter.stock || filter.sort !== defaults.sort
  const fullStore = !favorites && !query && category === 'All' && !applied
  // The first four picks already have prominent placement, so give other brands the lead below.
  const browse =
    fullStore && !grid
      ? [...items.filter((item) => !featured.slice(0, 4).includes(item)), ...featured.slice(0, 4)]
      : items
  const title = favorites
    ? 'Saved'
    : query
      ? 'Search results'
      : category === 'All'
        ? 'All subscriptions'
        : category
  return (
    <>
      <header className={'prism-head' + (query ? ' with-query' : '')}>
        <div className="wrap head">
          <button type="button" className="brand hit" aria-label="Prism home" onClick={() => reset()}>
            <img alt="" width="39" height="39" src="/prism.svg" />
            prism
          </button>
          {search}
          <Navigation {...props} />
        </div>
      </header>
      <main className="wrap">
        <h1 className="sr">Prism subscription store</h1>
        {fullStore && !grid && <Picks actions={actions} />}
        <section id="catalog" aria-label="Subscriptions" className={fullStore && !grid ? 'all' : ''}>
          <div className="line-title">
            {(favorites || category !== 'All' || query) && (
              <button
                className="hit back"
                type="button"
                aria-label="Back to store"
                onClick={() => reset()}
              >
                <ArrowLeft size={21} />
              </button>
            )}
            <h2>{title}</h2>
            <div
              className={'layout-options' + (grid ? ' grid-selected' : '')}
              role="group"
              aria-label="Display"
            >
              <button
                type="button"
                aria-label="List view"
                title="List view"
                aria-pressed={!grid}
                onClick={() => layout(false)}
              >
                <ListBullets weight="bold" />
              </button>
              <button
                type="button"
                aria-label="Grid view"
                title="Grid view"
                aria-pressed={grid}
                onClick={() => layout(true)}
              >
                <SquaresFour weight="bold" />
              </button>
            </div>
          </div>
          {(applied || (category !== 'All' && (favorites || query))) && (
            <div className="tokens">
              {category !== 'All' && (favorites || query) && (
                <button type="button" onClick={clearCategory}>
                  {category}
                  <X />
                </button>
              )}
              {filter.sort !== defaults.sort && (
                <button type="button" onClick={() => setFilter({ ...filter, sort: defaults.sort })}>
                  {filter.sort}
                  <X />
                </button>
              )}
              {filter.instant && (
                <button type="button" onClick={() => setFilter({ ...filter, instant: false })}>
                  Instant delivery
                  <X />
                </button>
              )}
              {filter.stock && (
                <button type="button" onClick={() => setFilter({ ...filter, stock: false })}>
                  In stock
                  <X />
                </button>
              )}
            </div>
          )}
          <span className="sr" aria-live="polite">
            {items.length} offers
          </span>
          {browse.length > 0 ? (
            <ul
              className={'products ' + (grid ? 'crystal-grid' : 'compact-list')}
              key={String(grid) + category + filter.sort + String(favorites)}
            >
              {browse.map((item, i) =>
                grid ? (
                  <Jewel key={item.id} item={item} actions={actions} eager={i < 8} />
                ) : (
                  <CompactOffer
                    key={item.id}
                    item={item}
                    actions={actions}
                    qty={bag[item.id] || 0}
                    change={change}
                    eager={i < 8}
                  />
                ),
              )}
            </ul>
          ) : favorites && !props.saved.length ? (
            <Empty type="saved" action={() => reset()} />
          ) : (
            <Empty type="search" action={() => reset(true)} />
          )}
        </section>
      </main>
    </>
  )
}
