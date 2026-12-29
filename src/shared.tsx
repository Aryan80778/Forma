import {
  ArrowRight,
  BookmarkSimple,
  Clock,
  GlobeHemisphereWest,
  PaperPlaneTilt,
  Check,
  Heart,
  MagnifyingGlass,
  Minus,
  Plus,
  ShoppingBag,
  Trash,
  X,
} from '@phosphor-icons/react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { defaults, refine, sorts } from './catalog'
import type { Offer, Filter } from './catalog'

export const v2 = document.documentElement.classList.contains('version-two')
export const prism = document.documentElement.classList.contains('prism')
export const sola = document.documentElement.classList.contains('sola')
export const original = document.documentElement.classList.contains('original')
export const enhanced = document.documentElement.classList.contains('enhanced')
export const BrandSave = sola ? BookmarkSimple : Heart
export type Bag = Record<string, number>
export const money = (price: number) => (price / 100).toFixed(2)

// The artwork already includes its logo decal. Use the offer's own vector mark
// as a legible fallback if its illustration fails to load.
export function Artwork({
  item,
  className,
  eager = true,
  detail = false,
}: {
  item: Offer
  className?: string
  eager?: boolean
  detail?: boolean
}) {
  const folder = enhanced
    ? 'porcelain'
    : v2
      ? 'forma-v2-art'
      : prism
        ? 'crystal'
        : sola
          ? detail
            ? 'detail'
            : 'medals'
          : 'art'
  const [failed, setFailed] = useState(false)
  return (
    <img
      alt=""
      className={(className || '') + (failed ? ' plain-mark' : '')}
      src={
        failed
          ? item.logo === 'custom'
            ? '/forma.svg'
            : '/marks/' + item.logo + '.svg'
          : item.cover || '/' + folder + '/' + item.artwork + '.webp'
      }
      onError={failed ? undefined : () => setFailed(true)}
      loading={eager ? 'eager' : 'lazy'}
    />
  )
}

export function Wordmark() {
  return sola ? (
    <span className="wordmark sola-word">
      <img width="39" height="39" src="/sola.svg" alt="" />
      Sola
    </span>
  ) : (
    <span className="wordmark forma-word">
      <svg width="36" height="36" viewBox="0 0 36 36" aria-hidden="true" fill="currentColor">
        <path d="M3 13.25 12.04 3.7A6.1 6.1 0 0 1 16.47 2h17.07c1.25 0 1.96 1.46 1.1 2.39l-5.2 5.66a5.9 5.9 0 0 1-4.33 1.91H13V23L4.66 32.6A1.55 1.55 0 0 1 2 31.54V16.25a4.5 4.5 0 0 1 1-3Z" />
        <path d="M15.85 15H27.3c1.21 0 1.87 1.44 1.06 2.36l-5.2 5.75a5.3 5.3 0 0 1-3.92 1.77H10L15.85 15Z" />
      </svg>
      forma{v2 && <span className="edition">V2</span>}
    </span>
  )
}

export function Price({ value }: { value: number }) {
  return (
    <span className="money">
      {money(value)} <span>USDT</span>
    </span>
  )
}
export type Actions = {
  open: (item: Offer) => void
  add: (item: Offer) => void
  save: (item: Offer) => void
  saved: string[]
  added: string
  inBag?: Bag
  viewBag?: () => void
}
export function SaveButton({ item, actions }: { item: Offer; actions: Actions }) {
  const saved = actions.saved.includes(item.id)
  return (
    <button
      type="button"
      aria-pressed={saved}
      className="save-button hit"
      onClick={() => actions.save(item)}
      aria-label={saved ? 'Remove ' + item.name + ' from saved' : 'Save ' + item.name}
    >
      <span>
        <BrandSave key={String(saved)} size={20} weight={saved ? 'fill' : 'regular'} />
      </span>
    </button>
  )
}
export function QuickAdd({ item, actions }: { item: Offer; actions: Actions }) {
  const done = actions.added === item.id
  if (!item.available) return <span className="sold">Sold out</span>
  const count = actions.inBag?.[item.id] ?? 0
  if (count && actions.viewBag) {
    return (
      <button
        type="button"
        className={'quick-add hit in-bag' + (done ? ' done' : '')}
        aria-label={item.name + ', ' + count + ' in bag. View bag'}
        onClick={actions.viewBag}
      >
        <span>
          {count > 1 ? <strong>{count}</strong> : <Check weight="bold" />}
          <b>In bag</b>
        </span>
      </button>
    )
  }
  return (
    <button
      type="button"
      className={'quick-add hit' + (done ? ' done' : '')}
      aria-label={'Add ' + item.name + ' to bag'}
      onClick={() => actions.add(item)}
    >
      <span>
        {done ? <Check weight="bold" /> : <Plus weight="bold" />}
        {!original && <b>{done ? 'Added' : 'Add'}</b>}
      </span>
    </button>
  )
}

type SheetProps = { title: string; kind: string; close: () => void; children: ReactNode }
export function Sheet({ title, kind, close, children }: SheetProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const surface = useRef<HTMLDivElement>(null)
  const closing = useRef(false)
  const dragStart = useRef<number | null>(null)
  const closeCallback = useRef(close)
  closeCallback.current = close
  function dismiss() {
    if (closing.current) return
    closing.current = true
    const el = dialog.current
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      closeCallback.current()
      return
    }
    el.classList.add('leaving')
    setTimeout(() => closeCallback.current(), 170)
  }
  useLayoutEffect(() => {
    const el = dialog.current!
    const root = document.documentElement
    const gutter = root.style.scrollbarGutter
    if (enhanced && root.clientWidth < window.innerWidth) root.style.scrollbarGutter = 'stable'
    el.showModal()
    const focus = document.activeElement
    if (!(focus instanceof HTMLButtonElement))
      el.querySelector('button')?.focus({ preventScroll: true })
    document.documentElement.classList.add('has-dialog')
    return () => {
      el.close()
      document.documentElement.classList.remove('has-dialog')
      if (enhanced) root.style.scrollbarGutter = gutter
    }
  }, [])
  return (
    <dialog
      ref={dialog}
      aria-label={title}
      className={'sheet ' + kind}
      onCancel={(e) => {
        e.preventDefault()
        dismiss()
      }}
      onClick={(e) => {
        if (e.target === dialog.current) dismiss()
      }}
    >
      <div className="surface" ref={surface}>
        <div
          className="grip"
          aria-hidden="true"
          onPointerDown={(e) => {
            dragStart.current = e.clientY
            e.currentTarget.setPointerCapture(e.pointerId)
          }}
          onPointerMove={(e) => {
            if (dragStart.current !== null && surface.current)
              surface.current.style.transform =
                'translateY(' + Math.max(0, e.clientY - dragStart.current) + 'px)'
          }}
          onPointerCancel={() => {
            dragStart.current = null
            surface.current?.style.removeProperty('transform')
          }}
          onPointerUp={(e) => {
            if (dragStart.current !== null && e.clientY - dragStart.current > 60) dismiss()
            dragStart.current = null
            surface.current?.style.removeProperty('transform')
          }}
        >
          <i />
        </div>
        <button className="close hit" type="button" aria-label="Close" onClick={dismiss}>
          <span>
            <X size={19} weight="bold" />
          </span>
        </button>
        {children}
      </div>
    </dialog>
  )
}

type DetailsProps = { item: Offer; actions: Actions; close: () => void }
export function Details({ item, actions, close }: DetailsProps) {
  return (
    <Sheet title={item.name} close={close} kind="details">
      {sola && <SaveButton item={item} actions={actions} />}
      <div className="sheet-content">
        <Artwork item={item} detail className="detail-cover" />
        <div className="detail-info">
          <div className="detail-title">
            <div>
              <span className="eyebrow">{item.category}</span>
              <h2>{item.name}</h2>
            </div>
            {!sola && <SaveButton item={item} actions={actions} />}
          </div>
          <p className="description">{item.description}</p>
          <dl>
            <div>
              <dt>{(prism || v2) && <Clock />}Validity</dt>
              <dd>{item.validity}</dd>
            </div>
            <div>
              <dt>{(prism || v2) && <PaperPlaneTilt />}Delivery</dt>
              <dd>
                {item.delivery} <span>·</span> {item.timing}
              </dd>
            </div>
            <div>
              <dt>{(prism || v2) && <GlobeHemisphereWest />}Region</dt>
              <dd>Worldwide</dd>
            </div>
          </dl>
          <p className="fineprint">
            {item.cover ? (
              <>
                Only in this browser.{' '}
                <a className="edit-local" href={'/studio/?edit=' + encodeURIComponent(item.id)}>
                  Edit card
                </a>
              </>
            ) : (
              'Sample offer. No payment or activation.'
            )}
          </p>
        </div>
      </div>
      <div className="purchase-row">
        <Price value={item.price} />
        <button
          type="button"
          className="primary"
          disabled={!item.available}
          onClick={() => actions.add(item)}
        >
          {item.available ? (
            <>
              <ShoppingBag size={21} />
              Add to bag
            </>
          ) : (
            'Sold out'
          )}
        </button>
      </div>
    </Sheet>
  )
}

export function Filters({
  filter,
  items,
  apply,
  close,
}: {
  filter: Filter
  items: Offer[]
  apply: (filter: Filter) => void
  close: () => void
}) {
  const [draft, setDraft] = useState(filter)
  const tally = refine(items, draft).length
  return (
    <Sheet title="Sort & filter" kind="filters" close={close}>
      <h2 className="sheet-heading">Sort &amp; filter</h2>
      <div className="sheet-content">
        <fieldset>
          <legend>Sort by</legend>
          {sorts.map((sort) => (
            <label key={sort}>
              <input
                type="radio"
                name="sort"
                checked={draft.sort === sort}
                onChange={() => setDraft({ ...draft, sort })}
              />
              <span>{sort}</span>
              <i />
            </label>
          ))}
        </fieldset>
        <fieldset>
          <legend>Show only</legend>
          <label>
            <input
              type="checkbox"
              checked={draft.instant}
              onChange={(e) => setDraft({ ...draft, instant: e.target.checked })}
            />
            <span>Instant delivery</span>
            <i>
              <Check weight="bold" />
            </i>
          </label>
          <label>
            <input
              type="checkbox"
              checked={draft.stock}
              onChange={(e) => setDraft({ ...draft, stock: e.target.checked })}
            />
            <span>In stock</span>
            <i>
              <Check weight="bold" />
            </i>
          </label>
        </fieldset>
      </div>
      <div className="purchase-row">
        <button type="button" className="reset" onClick={() => setDraft(defaults)}>
          Reset
        </button>
        <button type="button" className="primary" onClick={() => apply(draft)}>
          Show {tally} offer{tally === 1 ? '' : 's'}
        </button>
      </div>
    </Sheet>
  )
}
export function Empty({
  type,
  action,
}: {
  type: 'saved' | 'bag' | 'success' | 'search'
  action: () => void
}) {
  const [Icon, title, subtitle, label] = (
    {
      search: [
        MagnifyingGlass,
        'No matching offers',
        'Try a different name or clear your filters.',
        'Clear search & filters',
      ],
      saved: [
        BrandSave,
        'No saved offers yet',
        sola
          ? 'Use the bookmark on an offer to save it here.'
          : 'Tap the heart on an offer to save it here.',
        'Browse subscriptions',
      ],
      bag: [
        ShoppingBag,
        'Your bag is empty',
        'Explore the catalog to find your next subscription.',
        'Browse subscriptions',
      ],
      success: [
        Check,
        'Demo complete',
        'Your sample purchase is complete. No payment was taken and nothing will be delivered.',
        'Back to the store',
      ],
    } as const
  )[type]
  return (
    <div className={'empty ' + type}>
      {enhanced ? (
        <img
          width={80}
          height={80}
          className="state-icon"
          alt=""
          src={'/states/' + type + '.webp'}
        />
      ) : (
        <div>
          <Icon size={32} weight={type === 'success' ? 'bold' : 'regular'} />
        </div>
      )}
      <h2>{title}</h2>
      <p>{subtitle}</p>
      <button type="button" className="primary" onClick={action}>
        {label}
        {!enhanced && <ArrowRight size={19} />}
      </button>
    </div>
  )
}

type BagProps = {
  items: Offer[]
  bag: Bag
  total: number
  count: number
  change: (item: Offer, delta: number) => void
  close: () => void
  shop: () => void
  finish: () => void
}
export function ShoppingBagSheet({
  items,
  bag,
  total,
  count,
  change,
  close,
  shop,
  finish,
}: BagProps) {
  const [success, setSuccess] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (success) heading.current?.focus()
  }, [success])
  return (
    <Sheet title="Your bag" kind="bag-sheet" close={close}>
      <h2 ref={heading} tabIndex={-1} className="sheet-heading">
        {success ? 'Sample purchase' : 'Your bag'} {count > 0 && <span>{count}</span>}
      </h2>
      <div className="sheet-content" aria-live="polite">
        {!count ? (
          <Empty type={success ? 'success' : 'bag'} action={shop} />
        ) : (
          <ul>
            {items.map((item) => (
              <li key={item.id}>
                <Artwork className="bag-cover" item={item} />
                <div className="line-info">
                  <h3>{item.name}</h3>
                  <span>{item.validity}</span>
                  <div className="stepper">
                    <button
                      className="hit"
                      type="button"
                      aria-label={(bag[item.id] === 1 ? 'Remove ' : 'Decrease ') + item.name}
                      onClick={() => change(item, -1)}
                    >
                      {bag[item.id] === 1 ? <Trash /> : <Minus />}
                    </button>
                    <span>{bag[item.id]}</span>
                    <button
                      className="hit"
                      type="button"
                      aria-label={'Increase ' + item.name}
                      onClick={() => change(item, 1)}
                    >
                      <Plus />
                    </button>
                  </div>
                </div>
                <Price value={item.price * bag[item.id]} />
              </li>
            ))}
          </ul>
        )}
      </div>
      {count > 0 && (
        <div className="bag-total">
          <div>
            <span>Total</span>
            <Price value={total} />
          </div>
          <button
            type="button"
            className="primary"
            onClick={() => {
              setSuccess(true)
              finish()
            }}
          >
            Simulate purchase {!enhanced && <ArrowRight size={20} />}
          </button>
          <p className="fineprint">Demo only. No payment or delivery.</p>
        </div>
      )}
    </Sheet>
  )
}
