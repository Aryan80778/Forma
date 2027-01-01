// Static catalog with one reusable dialog. The client handles local browsing and the detail sheet.
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { categories } from '../catalog.ts'
import type { StoreOffer as Offer } from './offers.ts'
import { activation, categoryIcon, detailFor, objectIcon, subscriptions, retired, topicsFor } from './selection.ts'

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
  close: <path d="m5.5 5.5 13 13m0-13-13 13" />,
}
function Icon({ name }: { name: keyof typeof symbols }) {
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

function Wordmark({ home = false }: { home?: boolean }) {
  const artwork = (
    <>
      <img src="/home/signature/forma.svg" alt="Forma" width="222" height="62" />
      <span className="byline">by <strong>Satyam</strong></span>
    </>
  )
  return home
    ? <button className="brand" aria-label="Forma by Satyam, home">{artwork}</button>
    : <span className="brand">{artwork}</span>
}

function Masthead() {
  return (
    <>
      <header className="sky">
        <div className="wrap masthead">
          <Wordmark home />
          <div className="tools">
            <button className="find" aria-label="Search" aria-controls="app-search" aria-expanded="false">
              <Icon name="search" />
            </button>
            <button className="saved" aria-label="Saved subscriptions">
              <Icon name="heart" />
              <span>Saved</span>
            </button>
            <button className="bag" aria-label="Bag">
              <Icon name="tote" />
              <span>Bag</span>
              <b hidden />
            </button>
          </div>
          <div className="search" role="search" id="app-search">
            <button className="search-back" aria-label="Close search"><Icon name="back" /></button>
            <Icon name="search" />
            <input
              placeholder="Search apps and tools"
              type="search"
              enterKeyHint="search"
              autoComplete="off"
              aria-label="Search apps and tools"
            />
            <button className="clear" hidden aria-label="Clear search"><Icon name="close" /></button>
          </div>
        </div>
      </header>
      <div className="store-header">
        <nav className="wrap topics" aria-label="Categories">
          {categories.map((name, index) => (
            <button data-topic={name} key={name} aria-current={index === 0 ? 'true' : undefined}>
              <img
                src={categoryIcon(name)}
                alt=""
                width="40"
                height="40"
              />
              <span>{name}</span>
            </button>
          ))}
          <span className="marker" aria-hidden="true" />
        </nav>
      </div>
    </>
  )
}

function Card({ item, priority }: { item: Offer; priority: boolean }) {
  const { name, validity, delivery, id } = item
  const details = detailFor(item)
  const artwork = '/home/enamel/' + item.artwork
  return (
    <li className="offer" data-unavailable={details.status} data-offer={item.id} data-category={item.category} data-topics={topicsFor(item).join('|')}>
      <div className="picture">
        <img
          src={item.cover || (id === 'replit-core' ? '/home/enamel/claude.webp' : artwork + '.webp')}
          alt=""
          width="1536"
          height="960"
          loading={priority ? 'eager' : 'lazy'}
        />
        {!item.cover && (
          <img
            className="inlay"
            src={artwork + '.svg'}
            alt=""
            width="1536"
            height="960"
            loading={priority ? 'eager' : 'lazy'}
          />
        )}
        <button className="favorite" aria-label={'Save ' + name}>
          <Icon name="heart" />
        </button>
      </div>
      <div className="terms">
        <h2 className={name.length >= 15 ? 'wide-name' : undefined}>
          <button
            type="button"
            className="product-open"
            aria-haspopup="dialog"
            aria-controls="product-sheet"
            aria-describedby={`facts-${id} price-${id}` + (details.status ? ' stock-' + id : '')}
            data-details={JSON.stringify(details)}
          >
            {name}
          </button>
        </h2>
        <div className="facts" id={'facts-' + id}>
          <span className="validity">
            <Icon name="calendar" />
            {validity}
          </span>
          <span className="method">
            <span aria-hidden="true">{activation[delivery].short}</span>
            <span>{delivery}</span>
          </span>
        </div>
        <div className="cost">
          <p className="price" id={'price-' + id}>
            <strong>{details.amount}</strong> <span>USDT</span>
          </p>
          {details.status ? (
            <span className="stock-label" id={'stock-' + id}>{details.status}</span>
          ) : (
            <button className="add" aria-label={'Add ' + name + ' to bag'}>
              <Icon name="add" />
              <span>Add</span>
            </button>
          )}
        </div>
      </div>
    </li>
  )
}

function ProductSheet() {
  return (
    <dialog id="product-sheet" aria-labelledby="product-title" aria-describedby="product-description">
      <div className="sheet">
        <button type="button" className="sheet-close" aria-label="Close details" autoFocus>
          <Icon name="close" />
        </button>
        <div className="stage" aria-hidden="true">
          <span className="keycap" />
        </div>
        <div className="sheet-body">
          <div className="product-category">
            <span data-art="category" />
            <span data-value="category" />
          </div>
          <h2 id="product-title" data-value="name" />
          <p id="product-description" data-value="description" />
          <p className="requirement" hidden />
          <dl className="product-facts">
            <div>
              <dt><span data-calendar=""><img width="26" height="26" fetchPriority="low" src={objectIcon('calendar')} alt="" /></span>Valid for</dt>
              <dd data-value="validity" />
            </div>
            <div>
              <dt><span data-art="activation" />Access type</dt>
              <dd data-value="delivery" />
            </div>
            <div>
              <dt><span data-timing="">
                {['instant', 'clock'].map(icon => (
                  <img key={icon} width="26" height="26" hidden fetchPriority="low" src={objectIcon(icon)} alt="" />
                ))}
              </span>Delivery time</dt>
              <dd data-value="timing" />
            </div>
          </dl>
        </div>
        <div className="sheet-total">
          <div>
            <p aria-live="polite" aria-atomic="true">
              <span className="price-label">Total<span> price</span></span>
              <span className="in-bag" hidden><Icon name="check" />In bag</span>
            </p>
            <p className="price"><strong data-value="amount" /> <span>USDT</span></p>
          </div>
          <button type="button" className="sheet-add" aria-label="Add to bag">
            <Icon name="tote" /><Icon name="check" /><span>Add to bag</span>
          </button>
          <button type="button" className="sheet-buy" aria-haspopup="dialog">Buy now</button>
        </div>
      </div>
    </dialog>
  )
}

function Guide() {
  return (
    <aside className="guide" aria-labelledby="guide-title">
      <h2 id="guide-title">How you get access</h2>
      <dl className="methods">
        {Object.entries(activation).map(([label, info]) => (
          <div key={label}>
            <dt>
              <img fetchPriority="low" src={objectIcon(info.art)} alt="" width="52" height="52" />
              {label}
            </dt>
            <dd>{info.text}</dd>
          </div>
        ))}
      </dl>
    </aside>
  )
}

function Ordering() {
  return (
    <div className="ordering">
      <button className="sort" aria-controls="sort-options" aria-expanded="false" aria-label="Sort subscriptions">
        <Icon name="sort" />
        <span>Sort</span>
      </button>
      <div id="sort-options" role="group" aria-label="Sort by" hidden>
        <div className="sort-caption"><h2>Sort by</h2><p>Prices cover the full subscription period.</p></div>
        {['Recommended', 'Price low to high', 'Price high to low', 'Name A to Z'].map((text, index) => (
          <button key={text} aria-pressed={index === 0}>
            {text}
            <Icon name="check" />
          </button>
        ))}
      </div>
    </div>
  )
}

function EmptyList() {
  return (
    <div className="empty" hidden>
      <div aria-hidden="true" className="empty-symbol">
        <Icon name="tote" /><Icon name="heart" /><Icon name="search" />
      </div>
      <h2 />
      <p />
      <button>Browse subscriptions</button>
      <button className="reset-search" hidden>Clear search</button>
    </div>
  )
}

function BagView() {
  return (
    <section id="bag-screen" aria-labelledby="bag-title" hidden>
      <div className="bag-nav">
        <div className="wrap">
          <button className="bag-back" aria-label="Back to browsing"><Icon name="back" /></button>
          <h1 id="bag-title" tabIndex={-1}>Your bag <span /></h1>
          <button className="bag-help"><Icon name="help" /> Help</button>
        </div>
      </div>
      <div className="bag-layout wrap">
        <div className="bag-content">
          <button className="resume-order" aria-haspopup="dialog">
            <img src="/home/signature/initial.svg" alt="" width="24" height="24" />
            My orders <span /><Icon name="expand" />
          </button>
          <ul className="bag-items" aria-label="Subscriptions in your bag" />
          <div className="bag-empty" hidden>
            <img src="/home/signature/bag.svg" loading="lazy" alt="" width="160" height="147" />
            <h2>Your bag is empty</h2>
            <p>Tap the plus on a subscription to add it here.</p>
            <button className="bag-primary browse-again">Browse subscriptions</button>
          </div>
          <button className="bag-more"><Icon name="plus" /> Add more subscriptions</button>
        </div>
        <aside className="bag-summary" aria-label="Bag summary">
          <h2>Summary</h2>
          <p className="stock-message" hidden>Remove out-of-stock items to continue.</p>
          <div className="subtotal">
            <p>Bag total</p>
            <strong />
          </div>
          <button className="bag-primary bag-next">Checkout</button>
          <p>Prices cover the full subscription period.</p>
        </aside>
      </div>
      <p className="bag-message announcement" role="status" aria-atomic="true" />
      <template id="item-template">
        <li className="bag-line">
          <button className="line-details" aria-haspopup="dialog">
            <span className="line-art" />
            <span className="line-info">
              <span className="line-name" />
              <span className="line-terms" />
              <span className="line-access" />
            </span>
          </button>
          <button className="line-remove"><Icon name="trash" /></button>
          <div className="line-bottom">
            <span className="line-price"><b /> USDT</span>
          </div>
        </li>
      </template>
      <template id="quantity-template">
        <div className="quantity" role="group">
          <button className="decrease"><Icon name="minus" /></button>
          <span />
          <button className="increase"><Icon name="plus" /></button>
        </div>
      </template>
      <template id="panel-template">
        <dialog className="bag-panel" aria-labelledby="panel-heading">
          <div className="panel-head">
            <h2 id="panel-heading" />
            <button aria-label="Close" autoFocus><Icon name="close" /></button>
          </div>
          <div className="panel-content" />
          <button className="bag-primary panel-done">Back to bag</button>
        </dialog>
      </template>
    </section>
  )
}

function PurchaseNav({page='purchase'}:{page?:'purchase'|'order'|'payment'|'orders'}) {
  const titles={purchase:'Checkout',order:'Order details',payment:'Payment',orders:'My orders'}
  return (
    <div className="purchase-nav">
      <div className="wrap">
        <button type="button" className="bag-back" aria-label="Back"><Icon name="back" /></button>
        <h1 id={page+'-title'} className="purchase-heading" tabIndex={-1} autoFocus>
          {titles[page]}
        </h1>
        <button type="button" className="bag-help" aria-haspopup="dialog"><Icon name="help" />Help</button>
      </div>
    </div>
  )
}

function DeliveryArt() {
  return <img className="delivery-art" src="/home/signature/forma-pocket.svg" loading="lazy" alt="" width="144" height="136" />
}

function PurchaseView() {
  return (
    <template id="purchase-template">
      <dialog className="purchase" aria-labelledby="purchase-title">
        <div className="purchase-shell">
          <PurchaseNav />
          <div className="purchase-layout wrap">
            <div className="purchase-review">
              <div className="purchase-section-head">
                <h2>Your order</h2>
                <button type="button" className="purchase-link edit-bag">
                  <Icon name="edit" />Edit bag
                </button>
              </div>
              <section className="purchase-card receipt">
                <div className="review-list" />
                <div className="perforation" aria-hidden="true" />
                <div className="purchase-total" role="status" aria-atomic="true">
                  <p>Total <span className="unit-count" /></p>
                  <strong />
                </div>
              </section>
            </div>
            <div className="delivery-place letterhead">
              <div>
                <h2>Delivery on Forma</h2>
                <p />
              </div>
              <DeliveryArt />
            </div>
            <aside className="purchase-summary" aria-label="Payment">
              <div className="pay-row">
                <button type="button" className="bag-primary purchase-next">
                  Continue to payment
                </button>
              </div>

            </aside>
          </div>
        </div>
      </dialog>
    </template>
  )
}

function PaymentView() {
  return (
    <template id="payment-template">
      <dialog className="purchase payment-page" aria-labelledby="payment-title">
        <div className="purchase-shell">
          <PurchaseNav page="payment" />
          <div className="pay-layout wrap">
            <div className="payment-invoice purchase-card">
              <div className="letterhead payment-total">
                <div><p>Total to pay</p><strong /></div>
                <svg className="token-art" viewBox="0 0 120 120" aria-hidden="true">
                  <defs>
                    <linearGradient id="coin-edge" x2=".5" y2="1">
                      <stop stopColor="#28c4a3"/><stop offset=".44" stopColor="#017659"/><stop offset=".68" stopColor="#26b99b"/><stop offset=".92" stopColor="#077359"/>
                    </linearGradient>
                    <linearGradient id="coin-face" x1=".2" x2=".7" y2="1">
                      <stop stopColor="#77edd0"/><stop offset=".38" stopColor="#20b698"/><stop offset="1" stopColor="#068166"/>
                    </linearGradient>
                  </defs>
                  <g transform="rotate(13 60 60) skewX(-5)">
                    <ellipse cx="60" cy="62" rx="43" ry="47" fill="url(#coin-edge)" />
                    <ellipse cx="66" cy="58" rx="43" ry="47" fill="url(#coin-face)" stroke="#e4fff9" strokeWidth="1.4"/>
                    <ellipse cx="66" cy="58" rx="38" ry="42" fill="none" stroke="#fff" opacity=".38"/>
                    <path d="M45 32h42v10H72v14H60V42H45Zm15 31h12v22H60Z" fill="white"/>
                    <ellipse cx="66" cy="59" rx="29" ry="5.7" stroke="white" strokeWidth="2.4" fill="none"/>
                    <path d="M60 52h12v8H60Z" fill="white" />
                  </g>
                </svg>
              </div>
              <details className="pay-breakdown">
                <summary><Icon name="receipt" />Order summary <span /><Icon name="expand" /></summary>
                <div className="pay-lines" />
              </details>
            </div>
            <section className="pay-options">
              <fieldset>
                <legend>Payment network</legend>
                <div className="purchase-card network-list">
                  <label>
                    <input type="radio" name="chain" value="TRC20" defaultChecked />
                    <svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="20" fill="#eb3345"/><path d="m8.7 8.9 19.5 3.6 4 4.3-13 15.6L8.7 8.9l13.1 11.5-2.6 12m2.6-12 10.4-3.6-4.1-4.3-6.3 7.9" stroke="white" strokeLinejoin="round" strokeWidth="1.45" fill="none"/></svg>
                    <span>TRON<small>TRC20</small></span>
                  </label>
                  <label>
                    <input type="radio" name="chain" value="BEP20" />
                    <svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="20" fill="#f4bb12"/><path fill="white" d="m20 6 8 8-3 3-5-5-5 5-3-3Zm0 28-8-8 3-3 5 5 5-5 3 3ZM6 20l4-4 4 4-4 4Zm10 0 4-4 4 4-4 4Zm10 0 4-4 4 4-4 4Z"/></svg>
                    <span>BNB Smart Chain<small>BEP20</small></span>
                  </label>
                </div>
              </fieldset>
              <p className="network-hint">Choose the same network as your wallet.</p>
            </section>
            <aside className="purchase-summary pay-action">
              <button type="button" className="bag-primary purchase-next pay-confirm" aria-describedby="payment-info" />
              <p className="flow-note" id="payment-info" role="status">Simulated payment · No funds will move</p>
            </aside>
          </div>
        </div>
      </dialog>
    </template>
  )
}

function HistoryView() {
  return (
    <template id="orders-template">
      <dialog className="purchase orders-page" aria-labelledby="orders-title">
        <div className="purchase-shell">
          <PurchaseNav page="orders" />
          <div className="wrap history-layout">
            <p className="history-intro" />
            <div className="history-list" />
            <button className="purchase-link shopping-link">Continue shopping</button>
          </div>
        </div>
      </dialog>
    </template>
  )
}


function OrderView() {
  return (
    <template id="order-template">
      <dialog className="purchase order-page" aria-labelledby="order-title">
        <div className="purchase-shell">
          <PurchaseNav page="order" />
          <div className="order-layout wrap">
            <section className="purchase-card order-status">
              <div className="order-hero letterhead">
                <div>
                  <span className="confirmed"><Icon name="check" />Order confirmed</span>
                  <h2 tabIndex={-1} aria-live="polite" />
                  <p className="state-description" />
                </div>
                <DeliveryArt />
              </div>
              <div className="status-bottom">
                <button className="order-ref">
                  <span />
                  <Icon name="copy" />
                </button>
                <span className="order-update" />
                <button className="check-order" />
              </div>
            </section>
            <section className="order-items">
              <div className="order-heading">
                <h2>Your items</h2>
              </div>
              <div className="delivery-list" />
            </section>
            <div className="order-tools">
              <details className="purchase-card order-summary">
                <summary>
                  <Icon name="receipt" />
                  <span>Order summary</span>
                  <strong className="order-total" />
                  <Icon name="expand" />
                </summary>
                <dl>
                  <div><dt>Order date</dt><dd className="order-date" /></div>
                  <div><dt>Network</dt><dd className="receipt-network" /></div>
                  <div><dt>Payment</dt><dd>Simulated</dd></div>
                  <div><dt>Delivery</dt><dd>On Forma</dd></div>
                </dl>
              </details>
              <div className="order-links">
                <button className="purchase-link orders-link"><Icon name="receipt" />My orders</button>
                <button className="purchase-link shopping-link">Continue shopping</button>
              </div>
            </div>
          </div>
        </div>
      </dialog>
    </template>
  )
}

function Storefront() {
  return (
    <>
      <Masthead />
      <main className="wrap">
        <div className="heading">
          <div className="list-title">
            <h1 id="catalog-title">Subscriptions</h1>
            <span className="result-count" hidden />
          </div>
          <Ordering />
        </div>
        <ul className="grid" aria-labelledby="catalog-title">
          {subscriptions.map((item, index) => (
            <Card key={item.id} item={item} priority={index < 4} />
          ))}
        </ul>
        <EmptyList />
        <p className="announcement" role="status" aria-atomic="true" />
        <Guide />
      </main>
      <footer>
        <div className="wrap foot">
          <Wordmark />
          <p className="note">USDT prices cover the full period shown.</p>
        </div>
      </footer>
      <template id="inactive-offers">
        {retired.map(item => <Card key={item.id} item={item} priority={false} />)}
      </template>
      <BagView />
      <PurchaseView />
      <PaymentView />
      <HistoryView />
      <OrderView />
      <ProductSheet />
    </>
  )
}

export function renderStorefront(template: string) {
  const body = renderToStaticMarkup(<Storefront />)
  // Hoist React's preload hints for the first screen. Lazy artwork stays lazy.
  const hints = body.match(/<link [^>]+\/>/g) || []
  return template
    .replace('</head>', hints.join('\n') + '\n</head>')
    .replace('<!--forma-->', () => body.replace(/<link [^>]+\/>/g, ''))
}
