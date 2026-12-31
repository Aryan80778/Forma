import type { ProductDetail } from './selection.ts'
import './bag.css'

// Accept v17 ID lists as well as [id, quantity] pairs. Never persist checkout data.
export function selection(cards: HTMLElement[], key: string) {
  const storageKey = 'forma.v17.' + key
  const items = new Set<HTMLElement>()
  const quantities = new Map<HTMLElement, number>()
  const quantity = (card: HTMLElement) => quantities.get(card) ?? 1
  try {
    const ids: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]')
    if (Array.isArray(ids)) {
      for (const entry of ids) {
        const [id, count] = Array.isArray(entry) ? entry : [entry, 1]
        const card = cards.find(c => c.dataset.offer === id)
        if (!card) continue
        items.add(card)
        if (key === 'bag' && Number.isSafeInteger(count) && count > 1) {
          quantities.set(card, Math.min(count, product(card).limit || 1))
        }
      }
    }
  } catch { /* Private browsing can restrict storage. In-memory selection still works. */ }
  return {
    items, quantities, quantity,
    count: () => [...items].reduce((sum, card) => sum + quantity(card), 0),
    save() {
      try {
        localStorage.setItem(storageKey, JSON.stringify([...items].map(c =>
          quantity(c) > 1 ? [c.dataset.offer, quantity(c)] : c.dataset.offer)))
      } catch { /* Keep the in-memory state. */ }
    },
  }
}

function product(card: HTMLElement): ProductDetail {
  return JSON.parse(card.querySelector<HTMLButtonElement>('.product-open')!.dataset.details!)
}

function text<K extends keyof HTMLElementTagNameMap>(tag: K, copy: string) {
  const node = document.createElement(tag)
  node.textContent = copy
  return node
}

function fromTemplate<T extends HTMLElement>(id: string) {
  return document.querySelector<HTMLTemplateElement>('#' + id)!.content.firstElementChild!.cloneNode(true) as T
}

function stepper(item: ProductDetail, count: number, onChange: (n: number) => void) {
  const control = fromTemplate<HTMLElement>('quantity-template')
  const less = control.querySelector<HTMLButtonElement>('.decrease')!
  const more = control.querySelector<HTMLButtonElement>('.increase')!
  control.setAttribute('aria-label', item.name + ' quantity, maximum ' + item.limit)
  less.setAttribute('aria-label', 'Decrease ' + item.name + ' quantity')
  more.setAttribute('aria-label', 'Increase ' + item.name + ' quantity')
  function refresh() {
    control.querySelector('span')!.textContent = String(count)
    less.setAttribute('aria-disabled', String(count === 1))
    more.setAttribute('aria-disabled', String(count === item.limit))
  }
  function adjust(delta: number) {
    if (count + delta < 1 || count + delta > item.limit) return
    count += delta
    refresh()
    onChange(count)
  }
  less.onclick = () => adjust(-1)
  more.onclick = () => adjust(1)
  refresh()
  return control
}

const amount = (item: ProductDetail, n: number) => (item.price * n / 100).toFixed(2)
const terms = (item: ProductDetail, n: number) =>
  [n === 1 ? item.validity : n + ' units · ' + item.validity + ' each', item.delivery, item.timing].join(' · ')

// A direct review has independent state. Closing it returns to the same product.
export function reviewProduct(card: HTMLElement, close: () => void) {
  const item = product(card)
  const dialog = fromTemplate<HTMLDialogElement>('panel-template')
  const content = dialog.querySelector('.panel-content')!
  dialog.classList.add('quick-review')
  dialog.querySelector('h2')!.textContent = 'Review purchase'
  dialog.querySelector('.panel-done')!.textContent = 'Back to product'
  dialog.querySelectorAll('button').forEach(button => button.onclick = close)
  dialog.addEventListener('cancel', event => { event.preventDefault(); close() })
  dialog.addEventListener('click', e => {
    if (e.target !== dialog) return
    const r = dialog.getBoundingClientRect()
    if (e.clientY < r.top || e.clientX < r.left || e.clientX > r.right || e.clientY > r.bottom) close()
  })
  const details = text('div', '')
  details.append(text('strong',item.name), text('span',item.amount + ' USDT'), text('small', terms(item, 1)))
  const total = text('div', '')
  total.setAttribute('role','status')
  const value = text('strong', item.amount + ' USDT')
  total.append(text('strong','Total'), value)
  content.append(details)
  if (item.limit > 1) {
    const row = text('section', '')
    row.className = 'review-quantity'
    const label = text('span','Quantity')
    const hint = text('small','')
    const update = (n: number) => {
      hint.textContent = 'Max ' + item.limit + (item.delivery === 'Email & password' ? ' accounts' : item.delivery === 'Team invite' ? ' seats' : ' units')
      value.textContent = amount(item,n) + ' USDT'
    }
    update(1)
    label.append(hint)
    row.append(label, stepper(item, 1, update))
    content.append(row)
  }
  content.append(total, text('p','Checkout isn’t available yet. No order has been placed.'))
  document.body.append(dialog)
  dialog.showModal()
  return dialog
}

export function setupBag(
  selectionState: ReturnType<typeof selection>,
  onChange: () => void,
  openProduct: (card: HTMLElement) => void,
) {
  const { items, save } = selectionState
  const view = document.getElementById('bag-screen')!
  const get = <T extends HTMLElement = HTMLElement>(q: string) => view.querySelector<T>(q)!
  const list = get('.bag-items')
  const summary = get('.bag-summary')
  const message = get('.bag-message')
  const heading = get('#bag-title')
  const { quantity, quantities, count } = selectionState
  const lines = new Map<HTMLElement, HTMLElement>()
  const title = document.title
  let origin: HTMLElement | null
  let position = 0
  let panel: HTMLDialogElement | undefined
  let bagTotal = ''
  let returning = false

  function renderSummary() {
    let cents = 0
    let blocked = false
    for (const card of items) {
      const item = product(card)
      if (item.limit) cents += item.price * quantity(card)
      else blocked = true
    }
    get('.stock-message').hidden = !blocked
    get<HTMLButtonElement>('.bag-next').disabled = blocked
    get('.subtotal p').textContent = blocked ? 'Available items' : 'Bag total'
    bagTotal = (cents / 100).toFixed(2) + ' USDT'
    get('.subtotal strong').replaceChildren((cents / 100).toFixed(2) + ' ', text('small','USDT'))
    get('#bag-title span').textContent = String(count())
    get('#bag-title span').hidden = !items.size
    get('.bag-empty').hidden = !!items.size
    summary.hidden = get('.bag-more').hidden = !items.size
  }

  function renderLine(card: HTMLElement) {
    const item = product(card)
    const row = fromTemplate<HTMLLIElement>('item-template')
    row.dataset.item = card.dataset.offer
    const action = row.querySelector<HTMLButtonElement>('.line-details')!
    const remove = row.querySelector<HTMLButtonElement>('.line-remove')!
    for (const source of card.querySelectorAll<HTMLImageElement>('.picture img')) {
      const art = source.cloneNode(false) as HTMLImageElement
      art.loading = 'eager'
      row.querySelector('.line-art')!.append(art)
    }
    row.querySelector('.line-name')!.textContent = item.name
    const bottom = row.querySelector<HTMLElement>('.line-bottom')!
    const price = row.querySelector('.line-price b')!
    const validity = row.querySelector('.line-terms')!
    row.toggleAttribute('data-unavailable', !item.limit)
    row.querySelector('.line-access')!.textContent = !item.limit ? 'Currently unavailable' : item.delivery + ' · ' + item.timing
    function update(n: number) {
      validity.textContent = n === 1 ? item.validity : item.validity + ' · ' + item.amount + ' USDT each'
      price.textContent = amount(item, n)
    }
    update(quantity(card))
    if (item.limit > 1) {
      bottom.prepend(stepper(item, quantity(card), n => {
        quantities.set(card,n)
        update(n)
        change(item.name + ' quantity ' + n + (n === item.limit ? ', maximum reached.' : '.'))
      }))
    }
    action.addEventListener('click', () => openProduct(card))
    remove.setAttribute('aria-label', 'Remove ' + item.name + ' from bag')
    remove.addEventListener('click', () => {
      const previous = quantity(card)
      quantities.delete(card)
      items.delete(card)
      const undo = text('button', 'Undo')
      undo.setAttribute('aria-label', 'Undo removal of ' + item.name)
      const notice = text('li', '')
      notice.className = 'bag-removed'
      notice.append(text('span', item.name + ' removed'), undo)
      row.replaceWith(notice)
      change(item.name + ' removed from bag.')
      undo.focus({preventScroll:true})
      undo.addEventListener('click', () => {
        quantities.set(card, previous)
        notice.replaceWith(row)
        // Preserve addition order even when several items were removed.
        items.clear()
        for (const [entry, node] of lines) if (node.isConnected) items.add(entry)
        change(item.name + ' restored.')
        action.focus({preventScroll:true})
        row.scrollIntoView({block:'nearest'})
      })
    })
    return row
  }

  function change(copy: string) {
    save()
    onChange()
    renderSummary()
    message.textContent = copy + (items.size ? ' Bag total ' + bagTotal : ' Your bag is empty.')
  }

  function show() {
    if (!view.hidden) return
    returning = false
    position = window.scrollY
    origin = document.activeElement as HTMLElement
    document.body.classList.add('shopping')
    view.hidden = false
    document.title = 'Your bag · Forma by Satyam'
    list.replaceChildren()
    lines.clear()
    for (const card of items) {
      const row = renderLine(card)
      lines.set(card, row)
      list.append(row)
    }
    renderSummary()
    window.scrollTo(0, 0)
    heading.focus({preventScroll:true})
  }

  function hide() {
    if (view.hidden) return
    view.hidden = true
    document.body.classList.remove('shopping')
    document.title = title
    list.replaceChildren()
    lines.clear()
    message.textContent = ''
    window.scrollTo(0, position)
    if (origin?.isConnected && origin !== document.body) origin.focus({preventScroll:true})
    else document.querySelector<HTMLButtonElement>('.bag')?.focus({preventScroll:true})
  }

  function back() {
    if (returning) return
    returning = true
    history.back()
  }

  function openPanel(review: boolean) {
    if (review && [...items].some(card => !product(card).limit)) {
      history.replaceState({forma:'#bag'}, '', '#bag')
      return
    }
    if (panel) return
    const dialog = fromTemplate<HTMLDialogElement>('panel-template')
    panel = dialog
    const content = dialog.querySelector('.panel-content')!
    dialog.querySelector('h2')!.textContent = review ? 'Review your bag' : 'Bag help'
    if (review) {
      for (const card of items) {
        const item = product(card)
        const line = document.createElement('div')
        line.append(text('strong', item.name), text('span', amount(item, quantity(card)) + ' USDT'),
          text('small', terms(item, quantity(card))))
        content.append(line)
      }
      const total = document.createElement('div')
      total.append(text('strong','Bag total'), text('strong',bagTotal))
      content.append(total, text('p', 'Checkout isn’t available yet. No order has been placed.'))
    } else {
      for (const [question, answer] of [
        ['What does the price cover?', 'Each price is for the full period shown next to that subscription.'],
        ['How do I receive an item?', 'Tap a product to check its delivery method and timing. Different subscriptions may arrive separately.'],
        ['What does quantity mean?', 'Each unit is a separate subscription for the period shown. Adding units does not extend your plan.'],
        ['Can I change my selection?', 'Use the bin to remove an item. Undo is available until you leave your bag.'],
        ['Where can I find an order?', 'Ordering isn’t open yet. Adding a subscription here won’t place an order.'],
      ]) content.append(text('h3', question), text('p', answer))
    }
    dialog.querySelectorAll('button').forEach(button => button.addEventListener('click',back))
    dialog.addEventListener('cancel', e => { e.preventDefault(); back() })
    dialog.addEventListener('click', e => {
      if (e.target !== dialog) return
      const b = dialog.getBoundingClientRect()
      if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) back()
    })
    view.append(dialog)
    document.documentElement.classList.add('has-product')
    dialog.showModal()
  }

  function sync(hash: string) {
    returning = false
    if (panel && hash !== '#bag/help' && hash !== '#bag/review') {
      panel.close()
      panel.remove()
      panel = undefined
      document.documentElement.classList.remove('has-product')
    }
    if (!hash.startsWith('#bag/') && hash !== '#bag') return hide()
    show()
    if (hash === '#bag/help' || hash === '#bag/review') openPanel(hash === '#bag/review' && !!items.size)
  }
  function navigate(hash: string, replace = false) {
    if (replace) history.replaceState({ forma: hash }, '', hash)
    else history.pushState({ forma: hash }, '', hash)
    sync(hash)
  }
  for (const q of ['.bag-back','.bag-more','.browse-again']) get(q).addEventListener('click',back)
  get('.bag-help').addEventListener('click', () => navigate('#bag/help'))
  get('.bag-next').addEventListener('click', () => navigate('#bag/review'))
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && location.hash === '#bag' && !document.querySelector('dialog[open]')) back()
  })
  return { sync, navigate, get active() {return !view.hidden},
    focusItem(card: HTMLElement) { lines.get(card)?.querySelector<HTMLButtonElement>('button')?.focus({preventScroll:true}) } }
}
