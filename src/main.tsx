import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  MagnifyingGlass,
  ShoppingBag,
  X,
} from '@phosphor-icons/react'
import { catalog as samples, defaults, refine } from './catalog'
import type { Category, Filter, Offer } from './catalog'
import {
  BrandSave,
  Details,
  Empty,
  Filters,
  Price,
  ShoppingBagSheet,
  Wordmark,
  Artwork,
  enhanced,
  sola,
  prism,
  v2,
} from './shared'
import type { Actions, Bag } from './shared'
import { Categories, FilterButton, Gallery, Passes } from './storefronts'
import './base.css'
import './forma.css'
import './refined.css'
import './sola.css'
import { PrismShop, CategorySheet } from './prism'
import './prism.css'
import { GalleryV2 } from './v2'
import { useLibrary } from './maker/library'
import './v2.css'
import {
  matchesOffer,
  activeFilters,
  FilterSheet,
  FilterTags,
  SortSheet,
  SortButton,
  HelpSheet,
  OfferDetails,
  ShopFooter,
} from './forma'
import './enhanced.css'

type Panel = 'bag' | 'categories' | 'filter' | 'order' | 'help' | Offer | null
const prefersLess = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const top = () => window.scrollTo({ top: 0, behavior: prefersLess() ? 'instant' : 'smooth' })

function useLocal<T>(key: string, fallback: T) {
  const read = () => {
    try {
      return (JSON.parse(localStorage.getItem(key) ?? 'null') as T) ?? fallback
    } catch {
      return fallback
    }
  }
  const [state, setState] = useState(read)
  useEffect(() => {
    const refresh = () => setState(read())
    window.addEventListener('storage', refresh)
    window.addEventListener('pageshow', refresh)
    return () => {
      window.removeEventListener('storage', refresh)
      window.removeEventListener('pageshow', refresh)
    }
  }, [key])
  const update = (value: T) => {
    setState(value)
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch {
      /* Private mode can be memory-only. */
    }
  }
  return [state, update] as const
}

// On small screens Forma keeps the bag in reach as its full search field rolls away.
function useCompactHeader() {
  const media = window.matchMedia('(max-width:859px)')
  const [compact, setCompact] = useState(!prism && !sola && media.matches)
  const [pastSearch, setPastSearch] = useState(false)
  useEffect(() => {
    if (sola || prism) return
    const resize = () => setCompact(media.matches)
    media.addEventListener('change', resize)
    return () => media.removeEventListener('change', resize)
  }, [])
  useEffect(() => {
    if (!compact) return
    const update = () => setPastSearch(window.scrollY > 65)
    update()
    window.addEventListener('scroll', update, { passive: true })
    return () => window.removeEventListener('scroll', update)
  }, [compact])
  return { compact, pastSearch }
}

function App() {
  const [drafts] = useLibrary(v2)
  const catalog = drafts.length ? [...drafts.map((card) => card.item), ...samples] : samples
  const { compact, pastSearch } = useCompactHeader()
  const [panel, setPanel] = useState<Panel>(null)
  const [bag, setBag] = useLocal<Bag>('subscription-demo:bag', {})
  const [saved, setSaved] = useLocal<string[]>('subscription-demo:saved', [])
  const [favorites, setFavorites] = useState(false)
  const [term, setTerm] = useState('')
  const [searching, setSearching] = useState(false)
  const [category, setCategory] = useState<Category>('All')
  const [filter, setFilter] = useState<Filter>(defaults)
  const browsing = useRef<{ term: string; category: Category; filter: Filter; y: number } | null>(
    null,
  )
  const [notice, setNotice] = useState<{ id: string; text: string } | null>(null)
  const confirmation =
    enhanced && notice ? catalog.find((item) => item.id === notice.id) : undefined
  const [added, setAdded] = useState('')
  const [bagPulse, setBagPulse] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  const resetTimer = useRef<number>(0)
  const toastTimer = useRef<number>(0)
  useEffect(() => {
    const restoration = history.scrollRestoration
    if (enhanced) {
      // The grid under the sheet stays in place. Browser scroll restoration can
      // otherwise undo the return to the top after filtering or completing a bag.
      history.scrollRestoration = 'manual'
      if (history.state?.sheet || history.state?.saved) history.replaceState(null, '')
    }
    // Dismiss an open sheet on Android's back gesture.
    const dismiss = () => {
      if (!enhanced) {
        setPanel(null)
        return
      }
      const state = history.state
      // A forward gesture can reopen a previously visited product or sheet.
      const next = state?.sheet
      setPanel(
        next === 'bag' || next === 'order' || next === 'filter' || next === 'help'
          ? next
          : (next && samples.find((item) => item.id === next)) || null,
      )
      if (browsing.current && !state?.saved) restoreBrowsing()
      else if (!browsing.current && state?.saved && state?.prior) {
        browsing.current = state.prior
        reset(true)
        setFavorites(true)
      }
    }
    const hotKey = (e: KeyboardEvent) => {
      if (document.querySelector('dialog[open]')) return
      if (e.key === '/' && !e.metaKey && !e.ctrlKey && document.activeElement !== input.current) {
        e.preventDefault()
        focusSearch()
      }
    }
    window.addEventListener('popstate', dismiss)
    window.addEventListener('keydown', hotKey)
    return () => {
      if (enhanced) history.scrollRestoration = restoration
      window.removeEventListener('popstate', dismiss)
      window.removeEventListener('keydown', hotKey)
    }
  }, [])
  function show(next: NonNullable<Panel>) {
    setNotice(null)
    if (enhanced) {
      const state = {
        sheet: typeof next === 'string' ? next : next.id,
        saved: favorites,
        prior: browsing.current,
      }
      if (history.state?.sheet) history.replaceState(state, '')
      else history.pushState(state, '')
    } else if (!history.state?.sheet) history.pushState({ sheet: true, saved: favorites }, '')
    setPanel(next)
  }
  function close() {
    if (history.state?.sheet) history.back()
    setPanel(null)
  }
  function focusSearch() {
    setNotice(null)
    // Keep the focus request inside the user gesture for mobile browsers.
    if (sola) flushSync(() => setSearching(true))
    input.current?.focus({ preventScroll: true })
    window.scrollTo({ top: 0, behavior: 'instant' })
  }
  function clearSearch() {
    setTerm('')
    setSearching(false)
    input.current?.blur()
  }
  function reset(keepSaved = false) {
    setNotice(null)
    clearSearch()
    if (!keepSaved) {
      if (enhanced && browsing.current && history.state?.saved)
        history.go(history.state.sheet ? -2 : -1)
      setFavorites(false)
      browsing.current = null
    }
    setCategory('All')
    setFilter(defaults)
    const nav = document.querySelector('.categories')
    if (nav) nav.scrollLeft = 0
    top()
  }
  function shop() {
    if (enhanced && browsing.current) setPanel(null)
    else close()
    reset()
  }
  function restoreBrowsing() {
    const prior = browsing.current
    browsing.current = null
    setNotice(null)
    setFavorites(false)
    setTerm(prior?.term || '')
    setCategory(prior?.category || 'All')
    setFilter(prior?.filter || defaults)
    input.current?.blur()
    requestAnimationFrame(() => window.scrollTo({ top: prior?.y || 0, behavior: 'instant' }))
  }
  function toggleSaved() {
    if (enhanced && favorites) {
      if (history.state?.saved) history.back()
      else restoreBrowsing()
      return
    }
    if (enhanced) {
      browsing.current = { term, category, filter, y: window.scrollY }
      history.pushState({ saved: true, prior: browsing.current }, '')
      reset(true)
      setFavorites(true)
      return
    }
    reset()
    setFavorites(!favorites)
  }
  const bagItems = Object.keys(bag)
    .map((id) => catalog.find((o) => o.id === id))
    .filter((o): o is Offer => !!o && o.available && bag[o.id] > 0)
  const count = bagItems.reduce((sum, o) => sum + bag[o.id], 0)
  const total = bagItems.reduce((sum, o) => sum + bag[o.id] * o.price, 0)
  function change(item: Offer, delta: number) {
    if (!item.available) return
    const next = { ...bag, [item.id]: (bag[item.id] || 0) + delta }
    if (next[item.id] < 1) {
      delete next[item.id]
      if (notice?.id === item.id) setNotice(null)
      if (added === item.id) setAdded('')
    }
    setBag(next)
  }
  function add(item: Offer) {
    if (!item.available) return
    if (enhanced && bag[item.id]) {
      show('bag')
      return
    }
    if (panel) close()
    change(item, 1)
    setBagPulse((i) => i + 1)
    setAdded(item.id)
    setNotice({ id: item.id, text: item.name + ' added' })
    window.clearTimeout(resetTimer.current)
    window.clearTimeout(toastTimer.current)
    resetTimer.current = window.setTimeout(() => setAdded(''), 1250)
    toastTimer.current = window.setTimeout(() => setNotice(null), enhanced ? 2300 : 4000)
  }
  const actions: Actions = {
    add,
    added,
    open: show,
    ...(enhanced ? { inBag: bag, viewBag: () => show('bag') } : {}),
    saved,
    save: (item) =>
      setSaved(
        saved.includes(item.id) ? saved.filter((id) => id !== item.id) : [item.id, ...saved],
      ),
  }
  const query = term.trim().toLowerCase()
  const matches = catalog.filter(
    (o) =>
      (!favorites || saved.includes(o.id)) &&
      (category === 'All' || category === o.category) &&
      (!query ||
        (enhanced
          ? matchesOffer(o, query)
          : [o.name, o.category, o.description, o.validity, o.logo]
              .join(' ')
              .toLowerCase()
              .includes(query))),
  )
  const items = refine(matches, filter)
  const inSearch = sola && (searching || !!term)
  const heading = favorites
    ? 'Saved'
    : query
      ? 'Search results'
      : category === 'All'
        ? 'Subscriptions'
        : category
  const filtered = activeFilters(filter).length > 0
  const savedCount = enhanced ? catalog.filter((o) => saved.includes(o.id)).length : saved.length
  const applyOptions = (f: Filter) => {
    setFilter(f)
    close()
    top()
  }
  const choose = (value: Category) => {
    setNotice(null)
    setCategory(value)
    input.current?.blur()
    top()
  }
  const search = (
    <div className={'search-row' + (inSearch ? ' searching' : '')}>
      <div className="search-input">
        <MagnifyingGlass size={21} />
        <input
          ref={input}
          aria-label="Search subscriptions"
          type="text"
          inputMode="search"
          enterKeyHint="search"
          placeholder={
            favorites
              ? prism
                ? 'Search saved'
                : 'Search saved offers'
              : prism
                ? 'Search tools'
                : 'Search subscriptions'
          }
          value={term}
          maxLength={90}
          onChange={(e) => {
            setNotice(null)
            setTerm(e.target.value)
            window.scrollTo(0, 0)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') clearSearch()
            if (e.key === 'Enter') input.current?.blur()
          }}
        />
        {term ? (
          <button
            type="button"
            className="hit clear-input"
            aria-label="Clear search"
            onClick={() => {
              setTerm('')
              input.current?.focus()
            }}
          >
            <X size={18} />
          </button>
        ) : (
          <kbd>/</kbd>
        )}
      </div>
      {sola ? (
        <button type="button" className="cancel" onClick={clearSearch}>
          Cancel
        </button>
      ) : (
        <FilterButton filter={filter} open={() => show('filter')} compact />
      )}
    </div>
  )
  const header = (
    <header className={compact && pastSearch ? 'scrolled' : ''}>
      <div className="wrap head">
        <button
          type="button"
          className="brand hit"
          onClick={() => reset()}
          aria-label={v2 ? undefined : (sola ? 'Sola' : 'Forma') + ' home'}
        >
          <Wordmark />
          {v2 && <span className="sr"> home</span>}
        </button>
        {!compact && search}
        <div className="utilities">
          {(sola || (compact && pastSearch)) && (
            <button
              type="button"
              className="hit search-toggle"
              aria-label="Search"
              onClick={focusSearch}
            >
              <MagnifyingGlass size={24} />
            </button>
          )}
          <button
            type="button"
            className="hit saved-toggle"
            aria-label="Saved offers"
            aria-pressed={favorites}
            onClick={toggleSaved}
          >
            <BrandSave size={24} weight={favorites ? 'fill' : 'regular'} />
            <span>Saved</span>
            {savedCount > 0 && !favorites && <i />}
          </button>
          <button
            type="button"
            className="bag-button"
            onClick={() => show('bag')}
            aria-haspopup="dialog"
            aria-label={'Bag ' + count + (count === 1 ? ' item' : ' items')}
          >
            {confirmation && count > 0 ? (
              <Artwork key={'preview-' + bagPulse} item={confirmation} className="bag-preview" />
            ) : (
              <ShoppingBag size={22} weight="regular" />
            )}
            <span>Bag</span> {(count > 0 || sola) && <b key={bagPulse}>{count}</b>}
          </button>
        </div>
      </div>
    </header>
  )

  return (
    <>
      <a href="#catalog" className="skip">
        Skip to subscriptions
      </a>
      {prism ? (
        <PrismShop
          {...{
            actions,
            bag,
            bagPulse,
            count,
            change,
            filter,
            category,
            search,
            favorites,
            query,
            items,
            reset,
            toggleSaved,
            saved,
            show,
          }}
          clearCategory={() => choose('All')}
          setFilter={setFilter}
        />
      ) : (
        <>
          {header}
          <main
            className={'wrap' + (favorites ? ' saved-view' : '') + (inSearch ? ' search-view' : '')}
          >
            {compact && search}
            <section id="catalog" aria-label="Subscriptions">
              <div className="section-head">
                {favorites && (
                  <button
                    type="button"
                    className="hit back"
                    aria-label="Back to store"
                    onClick={() => (enhanced ? toggleSaved() : reset())}
                  >
                    <ArrowLeft size={22} />
                  </button>
                )}
                <h1>
                  {heading}
                  {enhanced && (favorites || query || filtered || category !== 'All') && (
                    <span className="tally" aria-hidden="true">
                      {items.length}
                    </span>
                  )}
                </h1>
                {enhanced ? (
                  <SortButton filter={filter} open={() => show('order')} />
                ) : (
                  <FilterButton filter={filter} open={() => show('filter')} />
                )}
              </div>
              <div className="category-line">
                <Categories category={category} choose={choose} />
              </div>
              {enhanced && filtered && <FilterTags filter={filter} change={setFilter} />}
              {!enhanced && filtered && (
                <div className="applied">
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
              <span aria-live="polite" className="sr">
                {items.length} offers
              </span>
              {items.length > 0 ? (
                <div
                  className="products"
                  key={category + filter.sort + String(favorites) + String(filtered)}
                >
                  {sola ? (
                    <Passes items={items} actions={actions} />
                  ) : v2 ? (
                    <GalleryV2 items={items} actions={actions} />
                  ) : (
                    <Gallery items={items} actions={actions} />
                  )}
                </div>
              ) : favorites && savedCount === 0 ? (
                <Empty type="saved" action={() => (enhanced ? toggleSaved() : reset())} />
              ) : (
                <Empty type="search" action={() => reset(true)} />
              )}
            </section>
          </main>
        </>
      )}
      {enhanced ? (
        <ShopFooter
          open={() => show('help')}
          top={() => {
            document.querySelector<HTMLButtonElement>('.brand')?.focus({ preventScroll: true })
            top()
          }}
        />
      ) : (
        <footer className="wrap">
          <p>
            Demo store · Sample offers only
            <br />
            No payments or activations. Brands shown for illustration.
          </p>
          <nav aria-label="Compare designs">
            <a href={sola || prism ? '/forma/' : '/prism/'}>
              Try {sola || prism ? 'Forma' : 'Prism'} <ArrowUpRight size={16} weight="bold" />
            </a>
            {v2 ? (
              <>
                <a href="/forma-classic/">Previous Forma</a>
                <a href="/studio/">Card Studio</a>
              </>
            ) : document.documentElement.classList.contains('original') ? (
              <a href="/forma-classic/">
                New Forma <ArrowUpRight size={16} weight="bold" />
              </a>
            ) : !sola && !prism ? (
              <a href="/forma-v2/">Forma V2</a>
            ) : (
              <a href="/original/">
                Original Forma <ArrowUpRight size={16} weight="bold" />
              </a>
            )}
          </nav>
        </footer>
      )}
      <div className="sr" role="status">
        {notice ? notice.text + '. Bag total ' + count + (count === 1 ? ' item.' : ' items.') : ''}
      </div>
      {!enhanced && count > 0 && notice && (
        <div className="bag-status" key={bagPulse}>
          <button type="button" className="status-action" onClick={() => show('bag')}>
            {sola ? (
              <>
                <span>
                  <ShoppingBag size={22} />
                  {count} in bag
                </span>
                <Price value={total} />
              </>
            ) : (
              <span>
                <Check weight="bold" size={19} />
                {notice?.text}
              </span>
            )}
            <strong>
              View bag <ArrowRight weight="bold" size={17} />
            </strong>
          </button>
        </div>
      )}
      {prism && panel === 'categories' && (
        <CategorySheet
          category={category}
          close={close}
          choose={(value) => {
            close()
            clearSearch()
            setFavorites(false)
            choose(value)
          }}
        />
      )}
      {panel === 'help' && <HelpSheet close={close} />}
      {panel === 'order' && <SortSheet filter={filter} apply={applyOptions} close={close} />}
      {panel === 'filter' &&
        (enhanced ? (
          <FilterSheet filter={filter} items={matches} apply={applyOptions} close={close} />
        ) : (
          <Filters filter={filter} items={matches} apply={applyOptions} close={close} />
        ))}
      {panel === 'bag' && (
        <ShoppingBagSheet
          {...{ bag, total, count, change, close, shop }}
          items={bagItems}
          finish={() =>
            setBag(
              enhanced
                ? Object.fromEntries(
                    Object.entries(bag).filter(([id]) => !bagItems.some((item) => item.id === id)),
                  )
                : {},
            )
          }
        />
      )}
      {panel &&
        typeof panel === 'object' &&
        (enhanced ? (
          <OfferDetails item={panel} actions={actions} close={close} />
        ) : (
          <Details item={panel} actions={actions} close={close} />
        ))}
    </>
  )
}
const root = createRoot(document.getElementById('root')!)
if (document.documentElement.classList.contains('editor')) {
  import('./maker/Studio').then(({ Studio }) => root.render(<Studio />))
} else root.render(<App />)
