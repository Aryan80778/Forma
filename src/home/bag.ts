import type { ProductDetail } from './selection.ts'
import './bag.css'

// Only offer IDs belong in local storage. Prices and details come from today's catalog.
export function selection(cards: HTMLElement[], key: string) {
  const storageKey = 'forma.v17.' + key
  const items = new Set<HTMLElement>()
  try {
    const ids: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]')
    if (Array.isArray(ids)) {
      for (const id of ids) {
        const card = cards.find(c => c.dataset.offer === id)
        if (card) items.add(card)
      }
    }
  } catch { /* Private browsing can restrict storage. In-memory selection still works. */ }
  return {
    items,
    save() {
      try {
        localStorage.setItem(storageKey, JSON.stringify([...items].map(c => c.dataset.offer)))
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
  const methods = get('.bag-methods')
  const lines = new Map<HTMLElement, HTMLElement>()
  const title = document.title
  let origin: HTMLElement | null
  let position = 0
  let panel: HTMLDialogElement | undefined
  let bagTotal = ''
  let returning = false

  function renderSummary() {
    let cents = 0
    const groups = new Map<string, ProductDetail[]>()
    for (const card of items) {
      const item = product(card)
      cents += Number(item.amount.replace('.', ''))
      const key = item.delivery + '/' + item.timing
      if (!groups.has(key)) groups.set(key, [])
      groups.get(key)!.push(item)
    }
    bagTotal = (cents / 100).toFixed(2) + ' USDT'
    get('.subtotal strong').replaceChildren((cents / 100).toFixed(2) + ' ', text('small','USDT'))
    get('#bag-title span').textContent = String(items.size)
    get('#bag-title span').hidden = !items.size
    get('.bag-empty').hidden = !!items.size
    summary.hidden = get('.bag-more').hidden = get('.bag-delivery').hidden = !items.size
    methods.replaceChildren()
    for (const group of groups.values()) {
      const item = group[0]
      const row = document.createElement('details')
      const label = document.createElement('summary')
      const icon = new Image()
      icon.src = item.deliveryIcon
      icon.alt = ''
      label.append(icon, text('span', item.delivery), text('small', item.timing))
      const copy = {
        'Activation link': 'Open the activation link to start your plan.',
        'Redeem code': 'Enter the code on the provider’s redemption page.',
        'Team invite': 'Accept the invitation sent to your email.',
      }[item.delivery]
      row.append(label, text('p', group.map(p => p.name).join(', ') + ' · ' + copy))
      methods.append(row)
    }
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
    row.querySelector('.line-terms')!.textContent = item.validity + ' · ' + item.delivery
    row.querySelector('.line-price b')!.textContent = item.amount
    action.addEventListener('click', () => openProduct(card))
    remove.setAttribute('aria-label', 'Remove ' + item.name + ' from bag')
    remove.addEventListener('click', () => {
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
    if (panel) return
    const dialog = fromTemplate<HTMLDialogElement>('panel-template')
    panel = dialog
    const content = dialog.querySelector('.panel-content')!
    dialog.querySelector('h2')!.textContent = review ? 'Review your bag' : 'Bag help'
    if (review) {
      for (const card of items) {
        const item = product(card)
        const line = document.createElement('div')
        line.append(text('strong', item.name), text('span', item.amount + ' USDT'),
          text('small', [item.validity, item.delivery, item.timing].join(' · ')))
        content.append(line)
      }
      const total = document.createElement('div')
      total.append(text('strong','Bag total'), text('strong',bagTotal))
      content.append(total, text('p', 'Checkout isn’t available yet. No order has been placed.'))
    } else {
      for (const [question, answer] of [
        ['What does the price cover?', 'Each price is for the full period shown next to that subscription.'],
        ['How do I receive an item?', 'Tap a product to check its delivery method and timing. Different subscriptions may arrive separately.'],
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
