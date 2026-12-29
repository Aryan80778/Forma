import { useState } from 'react'
import {
  ArrowUp,
  CalendarBlank,
  CaretDown,
  Check,
  Clock,
  GlobeHemisphereWest,
  Info,
  LinkSimple,
  PaperPlaneTilt,
  ShoppingBag,
  Ticket,
  Users,
  X,
} from '@phosphor-icons/react'
import { defaults, refine, sorts } from './catalog'
import type { Method, Filter, Offer } from './catalog'
import { Artwork, Price, SaveButton, Sheet, Wordmark } from './shared'
import type { Actions } from './shared'

const byName = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
const aliases: Record<string, string> = {
  openai: 'open ai',
  claude: 'anthropic',
  gemini: 'google',
  youtube: 'google',
  copilot: 'github',
}

export function matchesOffer(item: Offer, query: string) {
  const words = query.toLowerCase().match(/[\p{L}\p{N}]+/gu)
  if (!words) return !query
  const fields = [
    item.name,
    item.logo,
    aliases[item.logo] || '',
    item.category,
    item.validity,
    item.description,
  ].map(byName)
  return (
    fields.some((value) => value.includes(words.join(''))) ||
    words.every((word) => fields.some((value) => value.includes(word)))
  )
}

const delivery: Record<Method, { icon: typeof Ticket; explanation: string }> = {
  'Activation link': {
    icon: LinkSimple,
    explanation:
      'Open a private link from the provider and follow the steps to activate the subscription.',
  },
  'Redeem code': {
    icon: Ticket,
    explanation:
      'Enter a one-time code on the provider’s redemption page to start the subscription.',
  },
  'Team invite': {
    icon: Users,
    explanation:
      'Accept an invitation from the provider to join a team workspace for the stated period.',
  },
}

const methods = Object.keys(delivery) as Method[]
const bands = ['Under 20', '20–50', 'Over 50'] as const
const sortName: Record<Filter['sort'], string> = {
  Popular: 'Popular',
  'Name A–Z': 'A to Z',
  'Price low to high': 'Lowest price',
  'Price high to low': 'Highest price',
}

export function SortButton({ filter, open }: { filter: Filter; open: () => void }) {
  return (
    <button
      type="button"
      className="order-button hit"
      aria-label={'Sort by ' + sortName[filter.sort]}
      aria-haspopup="dialog"
      onClick={open}
    >
      {sortName[filter.sort]} <CaretDown weight="bold" size={14} />
    </button>
  )
}

type Options = { filter: Filter; apply: (f: Filter) => void; close: () => void }
export function SortSheet({ filter, apply, close }: Options) {
  return (
    <Sheet title="Sort by" kind="order-sheet" close={close}>
      <h2 className="sheet-heading">Sort by</h2>
      <div className="sheet-content">
        {sorts.map((option) => (
          <button
            type="button"
            key={option}
            aria-pressed={filter.sort === option}
            onClick={() => apply({ ...filter, sort: option })}
          >
            {option}
            {filter.sort === option && <Check size={21} weight="bold" />}
          </button>
        ))}
      </div>
    </Sheet>
  )
}

export function activeFilters(f: Filter) {
  return [
    { name: 'In stock', selected: f.stock, remove: { stock: false } },
    { name: 'Instant delivery', selected: f.instant, remove: { instant: false } },
    { name: f.method || '', selected: !!f.method, remove: { method: undefined } },
    {
      name: f.priceBand ? f.priceBand + ' USDT' : '',
      selected: !!f.priceBand,
      remove: { priceBand: undefined },
    },
  ].filter((option) => option.selected)
}

export function FilterTags({ filter, change }: { filter: Filter; change: (next: Filter) => void }) {
  return (
    <div className="applied" role="group" aria-label="Active filters">
      {activeFilters(filter).map(({ name, remove }) => (
        <button
          type="button"
          key={name}
          aria-label={'Remove filter ' + name}
          onClick={() => change({ ...filter, ...remove })}
        >
          {name}
          <X size={16} weight="bold" />
        </button>
      ))}
    </div>
  )
}

export function FilterSheet({ filter, items, apply, close }: Options & { items: Offer[] }) {
  const [draft, set] = useState(filter)
  const tally = refine(items, draft).length
  return (
    <Sheet title="Sort & filter" kind="filters forma-filters" close={close}>
      <h2 className="sheet-heading">Sort &amp; filter</h2>
      <div className="sheet-content">
        <fieldset className="radio-grid">
          <legend>Sort by</legend>
          {sorts.map((sort) => (
            <label key={sort}>
              <input
                type="radio"
                name="order"
                checked={draft.sort === sort}
                onChange={() => set({ ...draft, sort })}
              />
              <span>{sort}</span>
            </label>
          ))}
        </fieldset>
        <fieldset className="available-only">
          <legend>Show only</legend>
          {(['stock', 'instant'] as const).map((k) => (
            <label key={k}>
              <input
                type="checkbox"
                checked={draft[k]}
                onChange={(e) => set({ ...draft, [k]: e.target.checked })}
              />
              <span>{k === 'stock' ? 'In stock' : 'Instant delivery'}</span>
              <i aria-hidden="true">
                <Check weight="bold" />
              </i>
            </label>
          ))}
        </fieldset>
        <fieldset className="radio-grid">
          <legend>Price in USDT</legend>
          {[undefined, ...bands].map((band) => (
            <label key={band || 'any'}>
              <input
                type="radio"
                name="price"
                checked={draft.priceBand === band}
                onChange={() => set({ ...draft, priceBand: band })}
              />
              <span>{band || 'Any price'}</span>
            </label>
          ))}
        </fieldset>
        <fieldset className="radio-grid">
          <legend>Delivery method</legend>
          {[undefined, ...methods].map((method) => (
            <label key={method || 'any'}>
              <input
                type="radio"
                name="method"
                checked={draft.method === method}
                onChange={() => set({ ...draft, method })}
              />
              <span>{method || 'Any method'}</span>
            </label>
          ))}
        </fieldset>
      </div>
      <div className="purchase-row">
        <button type="button" className="reset" onClick={() => set(defaults)}>
          Reset
        </button>
        <button type="button" className="primary" onClick={() => apply(draft)}>
          Show {tally} offer{tally === 1 ? '' : 's'}
        </button>
      </div>
    </Sheet>
  )
}

type Details = { item: Offer; actions: Actions; close: () => void }

export function OfferDetails({ item, actions, close }: Details) {
  const inBag = !!actions.inBag?.[item.id]
  const Delivery = delivery[item.delivery].icon
  return (
    <Sheet close={close} title={item.name} kind="details forma-detail">
      <div className="sheet-content">
        <div className="detail-image">
          <Artwork item={item} detail className="detail-cover" />
        </div>
        <div className="detail-info">
          <div className="detail-title">
            <div>
              <span className="eyebrow">{item.category}</span>
              <h2>{item.name}</h2>
            </div>
            <SaveButton actions={actions} item={item} />
          </div>
          <p className="description">{item.description}</p>
          <dl>
            <div>
              <dt>
                <CalendarBlank />
                Validity
              </dt>
              <dd>{item.validity}</dd>
            </div>
            <div>
              <dt>
                <Delivery />
                Delivery
              </dt>
              <dd>{item.delivery}</dd>
            </div>
            <div>
              <dt>
                <Clock />
                Delivery time
              </dt>
              <dd>{item.available ? item.timing : 'Unavailable'}</dd>
            </div>
            <div>
              <dt>
                <GlobeHemisphereWest />
                Region
              </dt>
              <dd>Worldwide</dd>
            </div>
          </dl>
          <details
            className="delivery-help"
            onToggle={(e) => {
              if (e.currentTarget.open)
                e.currentTarget.scrollIntoView({ block: 'nearest', behavior: 'instant' })
            }}
          >
            <summary>
              How it works <CaretDown size={16} weight="bold" />
            </summary>
            <p>{delivery[item.delivery].explanation}</p>
          </details>
          <p className="fineprint">Demo only. No payment or activation.</p>
        </div>
      </div>
      <div className="purchase-row">
        <Price value={item.price} />
        <button
          type="button"
          className="primary"
          disabled={!item.available}
          onClick={inBag ? actions.viewBag : () => actions.add(item)}
        >
          {item.available ? (
            <>
              <ShoppingBag size={21} />
              {inBag ? 'View bag' : 'Add to bag'}
            </>
          ) : (
            'Sold out'
          )}
        </button>
      </div>
    </Sheet>
  )
}

export function ShopFooter({ open, top }: { open: () => void; top: () => void }) {
  return (
    <footer className="wrap shop-footer">
      <Wordmark />
      <p>
        Demo store · Sample offers only
        <br />
        No payments or activations.
      </p>
      <nav aria-label="Shop help">
        <button type="button" onClick={open}>
          <Info size={19} />
          How it works
        </button>
        <button type="button" onClick={top}>
          Back to top
          <ArrowUp size={17} />
        </button>
      </nav>
    </footer>
  )
}

export function HelpSheet({ close }: { close: () => void }) {
  return (
    <Sheet title="How it works" close={close} kind="shop-help">
      <h2 className="sheet-heading">How it works</h2>
      <div className="sheet-content">
        <p>
          Each card shows the full price in USDT for one subscription. Check the validity and
          delivery method before adding it to your bag.
        </p>
        {methods.map((method) => {
          const Icon = delivery[method].icon
          return (
            <section key={method}>
              <h3>
                <Icon size={22} />
                {method}
              </h3>
              <p>{delivery[method].explanation}</p>
            </section>
          )
        })}
        <div className="help-note">
          <PaperPlaneTilt size={22} />
          <p>This is a demo. Trying a purchase won’t take a payment or send an activation.</p>
        </div>
      </div>
    </Sheet>
  )
}
