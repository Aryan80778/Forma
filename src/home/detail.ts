import { setupOrders } from './order.ts'
import { selection, setupBag } from './bag.ts'
import { setupPurchase } from './purchase.ts'
import { searchRank, suggest } from './discovery.ts'
import './discovery.css'
import type { ProductDetail } from './selection.ts'

const sheet = document.querySelector<HTMLDialogElement>('#product-sheet')!
const closeButton = sheet.querySelector<HTMLButtonElement>('.sheet-close')!
const panel = sheet.querySelector<HTMLElement>('.sheet')!
const body = sheet.querySelector<HTMLElement>('.sheet-body')!
const stage = sheet.querySelector<HTMLElement>('.stage')!
const keycap = stage.querySelector<HTMLElement>('.keycap')!
const catalogTitle = document.title
const triggers = new Map<string, HTMLButtonElement>()
let current: HTMLButtonElement | undefined
let visitBagOnClose = false
let openedFromLink = false

function image(src: string) {
  const art = new Image()
  art.alt = ''
  art.src = src
  return art
}

// The card and detail share the same print and projection. Cloning the
// loaded cover also keeps the browser's decoded image available on a cold tap.
function showArt(button: HTMLButtonElement) {
  const layers = button.closest('.offer')!.querySelectorAll<HTMLImageElement>('.picture img')
  keycap.replaceChildren(...Array.from(layers, cover => {
    const detail = cover.cloneNode(false) as HTMLImageElement
    detail.loading = 'eager'
    detail.fetchPriority = 'high'
    return detail
  }))
}

function populate(button: HTMLButtonElement) {
  const product: ProductDetail = JSON.parse(button.dataset.details!)
  // Show the route the shopper used, alongside the main category for shared offers.
  const context = Array.from(categories).find(btn => btn.dataset.topic === topic)
  const use = !basket.active && product.uses?.[topic as keyof ProductDetail['uses']]
  const category = use ? topic + ' · ' + product.category : product.category
  if (use) product.description = use
  document.title = product.name + ' · Forma by Satyam'
  for (const node of sheet.querySelectorAll<HTMLElement>('[data-value]')) {
    const key = node.dataset.value as keyof ProductDetail
    const value = key === 'category' ? category : product[key]
    if (typeof value === 'string') node.textContent = value
  }
  const icons: Record<string, string> = {
    category: use && context ? context.querySelector('img')!.getAttribute('src')! : product.categoryIcon,
    activation: product.deliveryIcon,
  }
  for (const node of sheet.querySelectorAll<HTMLElement>('[data-art]')) {
    node.replaceChildren(image(icons[node.dataset.art!]))
  }
  for (const icon of sheet.querySelectorAll<HTMLImageElement>('[data-timing] img')) {
    icon.hidden = icon.getAttribute('src') !== product.timingIcon
  }
  const condition = sheet.querySelector<HTMLElement>('.requirement')!
  const unavailable = !product.limit
  condition.textContent = unavailable
    ? (basket.active ? product.status + '. Remove this item from your bag to continue.' : '')
    : product.requirement ?? ''
  condition.hidden = !condition.textContent
  sheet.classList.toggle('has-terms', !condition.hidden)
  sheet.querySelector<HTMLElement>('[data-value=timing]')!.parentElement!.hidden = unavailable
  showArt(button)
  syncBagLabel()
}

// Keyboard users only need a stop here if extra lines require scrolling.
const watchHeight = new ResizeObserver(() => {
  const canScroll = body.scrollHeight > body.clientHeight + 1
  sheet.classList.toggle('reads-long', canScroll)
  if (canScroll) body.tabIndex = 0
  else body.removeAttribute('tabindex')
})
watchHeight.observe(body)
watchHeight.observe(body.querySelector('.product-facts')!)
watchHeight.observe(body.querySelector('#product-description')!)

function resetMotion() {
  drag = undefined
  sheet.classList.remove('entering', 'dragging', 'returning', 'leaving')
  sheet.style.removeProperty('--pull')
}

function present(button: HTMLButtonElement) {
  if (current === button && !sheet.classList.contains('leaving')) return
  current = button
  visitBagOnClose = false
  resetMotion()
  populate(button)
  if (!sheet.open) {
    const root = document.documentElement
    // Compensate only for desktop scrollbars that actually take up space.
    root.style.paddingRight = (innerWidth - root.clientWidth) + 'px'
    root.classList.add('has-product')
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) sheet.classList.add('entering')
    sheet.showModal()
  }
  panel.scrollTop = body.scrollTop = 0
  closeButton.focus({ preventScroll: true })
}

function restoreCatalog() {
  if (!current) return
  const button = current
  const restoreTrigger = !openedFromLink
  openedFromLink = false
  current = undefined
  resetMotion()
  document.title = basket.active ? 'Your bag · Forma by Satyam' : catalogTitle
  const root = document.documentElement
  root.classList.remove('has-product')
  root.style.removeProperty('padding-right')
  if (sheet.open) sheet.close()
  if (visitBagOnClose) {
    visitBagOnClose = false
    basket.navigate('#bag', true)
    return
  }
  basket.sync(location.hash)
  refresh()
  if (basket.active) {
    basket.focusItem(button.closest('.offer')!)
    return
  }
  // A shared URL has no originating card. Preserve the browser's default focus
  // instead of drawing a ring on a product the visitor never selected.
  if (!restoreTrigger) return
  const card = button.closest<HTMLElement>('.offer')!
  if (card.hidden) focusAfterRemoval(card)
  else button.focus({ preventScroll: true })
}

async function leave() {
  if (!current || sheet.classList.contains('leaving')) return
  sheet.classList.remove('entering', 'dragging', 'returning')
  sheet.classList.add('leaving')
  const motion = sheet.getAnimations().find(a => a instanceof CSSAnimation && a.animationName === 'sheet-out')
  if (motion) await motion.finished.catch(() => {})
  if (sheet.classList.contains('leaving')) restoreCatalog()
}

// A real history entry lets phone Back dismiss the sheet and Forward reopen it.
// Opening a shared link creates a local catalog entry beneath it exactly once.
function openRoute(hash: string) {
  remember()
  history.pushState({ forma: hash }, '', hash)
  present(triggers.get(hash.replace('#bag/product/', '#product/'))!)
}

function syncRoute(event?:Event) {
  if (orders.sync() || purchase.sync()) return
  const button = triggers.get(location.hash.replace('#bag/product/', '#product/'))
  if (button) {
    basket.sync(location.hash)
    present(button)
  } else if (current) void leave()
  else {
    const wasInBag = basket.active
    basket.sync(location.hash)
    if (event?.type === 'popstate' && !wasInBag && !location.hash) restoreList()
  }
}

function dismiss() {
  if (!current || sheet.classList.contains('leaving')) return
  if (visitBagOnClose) return void leave()
  if (history.state?.forma === location.hash) {
    history.back()
  } else {
    history.replaceState(history.state, '', location.pathname + location.search)
  }
  void leave()
}

// Keep inactive offers out of the normal grid but available to stored IDs and shared links.
const inactive = new Set(document.querySelector<HTMLTemplateElement>('#inactive-offers')!.content.querySelectorAll<HTMLElement>('.offer'))
const grid = document.querySelector('.grid')!
const cards = [...grid.querySelectorAll<HTMLElement>('.offer'), ...inactive]
for (const card of cards) {
  const button = card.querySelector<HTMLButtonElement>('.product-open')!
  const product:ProductDetail = JSON.parse(button.dataset.details!)
  if (product.requirement) button.dataset.requirement = 'true'
  const hash = '#product/' + card.dataset.offer
  triggers.set(hash, button)
  button.addEventListener('click', () => openRoute(hash))
}
window.addEventListener('popstate', syncRoute)
window.addEventListener('hashchange', syncRoute)
closeButton.addEventListener('click', dismiss)
sheet.addEventListener('cancel', (event) => {
  event.preventDefault()
  dismiss()
})
sheet.addEventListener('close', () => {
  if (!sheet.open && current) dismiss()
})
sheet.addEventListener('click', (event) => {
  if (event.target === sheet) dismiss()
})

// The art doubles as a generous drag handle. Scrolling the information, pinch
// zoom, the close target and desktop selection remain native browser gestures.
let drag: { id: number; y: number; time: number; offset: number } | undefined
stage.addEventListener('pointerdown', (event) => {
  if (!event.isPrimary || event.button !== 0 || sheet.classList.contains('leaving')) return
  if (getComputedStyle(stage).touchAction === 'auto') return
  stage.setPointerCapture(event.pointerId)
  drag = { id: event.pointerId, y: event.clientY, time: event.timeStamp, offset: 0 }
})
// Chromium can treat a fast swipe as a scroll fling and consume the next
// card tap to stop it. Only the sheet handle owns this one-finger gesture.
stage.addEventListener('touchmove', (event) => {
  if (drag && event.touches.length === 1 && event.cancelable) event.preventDefault()
}, { passive: false })
stage.addEventListener('pointermove', (event) => {
  if (!drag || event.pointerId !== drag.id) return
  drag.offset = Math.max(0, event.clientY - drag.y)
  if (!drag.offset && !sheet.classList.contains('dragging')) return
  sheet.classList.remove('entering', 'returning')
  sheet.classList.add('dragging')
  sheet.style.setProperty('--pull', drag.offset + 'px')
})
function release(event: PointerEvent) {
  if (!drag || drag.id !== event.pointerId) return
  const { offset, time } = drag
  drag = undefined
  const speed = offset / Math.max(event.timeStamp - time, 1)
  if (event.type === 'pointerup' && (offset > sheet.offsetHeight * .18 || (offset > 36 && speed > .55))) {
    dismiss()
  } else if (sheet.classList.contains('dragging')) {
    sheet.classList.remove('dragging')
    sheet.classList.add('returning')
    sheet.style.removeProperty('--pull')
    const returning = sheet.getAnimations().find(a => a instanceof CSSTransition && a.transitionProperty === 'transform')
    if (!returning) sheet.classList.remove('returning')
  }
}
// Completing a short pull must never restart the entrance animation.
sheet.addEventListener('animationend', (event) => {
  if (event.animationName === 'sheet-in') sheet.classList.remove('entering')
})
sheet.addEventListener('transitionend', (event) => {
  if (event.target === sheet) sheet.classList.remove('returning')
})
stage.addEventListener('pointerup', release)
stage.addEventListener('pointercancel', release)
stage.addEventListener('lostpointercapture', release)

const categories = document.querySelectorAll<HTMLButtonElement>('[data-topic]')
const savedState = selection(cards, 'saved')
const bagState = selection(cards, 'bag')
const saved = savedState.items
const bag = bagState.items
const savedButton = document.querySelector<HTMLButtonElement>('.saved')!
const bagButton = document.querySelector<HTMLButtonElement>('.bag')!
const header = document.querySelector<HTMLElement>('.sky')!
const home = header.querySelector<HTMLButtonElement>('.brand')!
const masthead = document.querySelector<HTMLElement>('.masthead')!
const find = document.querySelector<HTMLButtonElement>('.find')!
const back = document.querySelector<HTMLButtonElement>('.search-back')!
const search = document.querySelector<HTMLInputElement>('.search input')!
const clear = document.querySelector<HTMLButtonElement>('.search .clear')!
const marker = document.querySelector<HTMLElement>('.marker')!
const sort = document.querySelector<HTMLButtonElement>('.sort')!
const ordering = document.querySelector<HTMLElement>('.ordering')!
const options = document.querySelector<HTMLElement>('#sort-options')!
const choices = Array.from(options.querySelectorAll('button'))
const empty = document.querySelector<HTMLElement>('.empty')!
const browse = empty.querySelector('button')!
const announcement = document.querySelector<HTMLElement>('.announcement')!
const sheetAdd = sheet.querySelector<HTMLButtonElement>('.sheet-add')!
const title = document.querySelector('h1')!
const amount = (card: HTMLElement) => Number(card.querySelector('strong')!.textContent)
const nameOf = (card: HTMLElement) => card.querySelector('h2')!.textContent!
const topicsOf = (card: HTMLElement) => card.dataset.topics!.split('|')
const hero = document.querySelector<HTMLElement>('.hero')!
let topic = 'All'
let sortIndex = 0

// Below the hero, the list starts under the sticky phone header.
function listTop() {
  if (hero.hidden) return 0
  const cover = getComputedStyle(header).position === 'sticky' ? header.offsetHeight : 0
  return Math.max(0, ordering.parentElement!.getBoundingClientRect().top + scrollY - cover - 16)
}

// Use the original catalog sequence to break ties and restore All exactly.
function arrange() {
  const ordered = cards.filter(card => !inactive.has(card) || !card.hidden)
  for (const card of inactive) if (card.hidden) card.remove()
  if (sortIndex === 1) ordered.sort((a,b) => amount(a) - amount(b))
  else if (sortIndex === 2) ordered.sort((a,b) => amount(b) - amount(a))
  else if (sortIndex === 3) ordered.sort((a,b) => nameOf(a).localeCompare(nameOf(b), 'en'))
  else ordered.sort((a,b) => Number(b.dataset.category === topic) - Number(a.dataset.category === topic))
  if (search.value.trim() && !sortIndex) {
    ordered.sort((a,b) => searchRank(a,search.value) - searchRank(b,search.value))
  }
  // Keep the selected order within each group, with out-of-stock items last.
  ordered.sort((a,b) => Number(!!a.dataset.unavailable) - Number(!!b.dataset.unavailable))
  if (ordered.some((item, i) => grid.children[i] !== item)) grid.append(...ordered)
}

function syncBagLabel() {
  const card = current!.closest<HTMLElement>('.offer')!
  const added = bag.has(card)
  const status = card.dataset.unavailable
  const unavailable = !!status
  sheetAdd.disabled = unavailable && !basket.active
  sheet.querySelector<HTMLElement>('.price-label')!.hidden = added
  sheet.querySelector<HTMLElement>('.in-bag')!.hidden = !added
  const label = basket.active ? 'Back to bag' : unavailable ? status : added ? 'View bag' : 'Add to bag'
  sheetAdd.querySelector('span')!.textContent = label
  sheetAdd.setAttribute('aria-label', label)
  sheetAdd.toggleAttribute('data-added', added)
  sheet.querySelector<HTMLButtonElement>('.sheet-buy')!.hidden = basket.active || unavailable
}

const resetSearch = empty.querySelector<HTMLButtonElement>('.reset-search')!
const resultCount = document.querySelector<HTMLElement>('.result-count')!
function clearQuery() {
  search.value = ''
  refresh()
  remember()
  search.focus({preventScroll:true})
  window.scrollTo(0,0)
}
resetSearch.onclick = clearQuery
function showEmpty(query:string) {
  const scoped = topic !== 'All'
  const outside = scoped && cards.some(card => matchesSearch(card,query,false))
  const correction = suggest(query)
  const title = !query ? 'Nothing saved yet' : scoped ? 'No matches in ' + topic : 'No matches'
  const hint = !query ? 'Tap the heart on a subscription to keep it here.'
    : outside ? 'There are matching subscriptions outside this list.'
    : correction ? 'Did you mean ' + correction + '?' : 'Try a product name like ChatGPT or a category like Design.'
  empty.querySelector('h2')!.textContent = title
  empty.querySelector('p')!.textContent = hint
  empty.querySelectorAll('svg').forEach((icon,i) => icon.style.display = i === (query ? 2 : 1) ? '' : 'none')
  resetSearch.hidden = !query || !(outside || correction)
  browse.textContent = !query ? 'Browse subscriptions' : outside ? 'Search all subscriptions'
    : correction ? 'Search for ' + correction : 'Clear search'
  browse.onclick = () => {
    if (!query) {
      select('All')
      remember()
      categories[0].focus({preventScroll:true})
    } else if (outside || correction) {
      select('All',0,outside ? query : correction!)
      remember()
      search.blur()
    } else clearQuery()
  }
  announcement.textContent = title + '. ' + hint
}

function matchesSearch(card:HTMLElement, query:string, savedView:boolean) {
  return (savedView || !inactive.has(card)) && Number.isFinite(searchRank(card,query))
}

function refresh() {
  const query = search.value.trim()
  clear.hidden = !search.value
  const list = topic === 'Saved' ? saved : null
  let count = 0
  for (const card of cards) {
    const topics = topicsOf(card)
    const match = list ? list.has(card) : topic === 'All' || topics.includes(topic)
    const name = nameOf(card)
    card.hidden = !match || !matchesSearch(card,query,!!list)
    if (!card.hidden) count++
    const heart = card.querySelector('button.favorite')!
    heart.setAttribute('aria-pressed', String(saved.has(card)))
    const add = card.querySelector<HTMLButtonElement>('button.add')
    if (!add) continue
    const added = bag.has(card)
    add.setAttribute('aria-pressed', String(added))
    add.setAttribute('aria-label', added ? 'View bag, ' + name + ' added' : 'Add ' + name + ' to bag')
    add.querySelector('span')!.textContent = added ? 'Added' : 'Add'
    if (!added && card.querySelector<HTMLElement>('.product-open')!.dataset.requirement) {
      add.setAttribute('aria-label', 'Add ' + name + ' to bag, review requirements first')
    }
  }

  arrange()
  categories.forEach((btn, index) => {
    if (topic === btn.dataset.topic) {
      btn.setAttribute('aria-current', 'true')
      marker.style.setProperty('--position', String(index))
    } else btn.removeAttribute('aria-current')
  })
  marker.hidden = !!list
  savedButton.setAttribute('aria-pressed', String(list === saved))
  bagButton.removeAttribute('aria-pressed')
  const badge = bagButton.querySelector('b')!
  const units = bagState.count()
  badge.hidden = !units
  if (badge.textContent !== String(units)) {
    badge.textContent = String(units)
    if (bag.size && matchMedia('(prefers-reduced-motion: no-preference)').matches) {
      badge.animate(
        { transform: ['scale(.85)', 'scale(1.1)', 'scale(1)'] },
        { duration: 210, easing: 'ease-out' },
      )
    }
  }
  bagButton.setAttribute('aria-label', 'Bag, ' + units + (units === 1 ? ' item' : ' items'))
  title.textContent = query ? 'Results' : topic === 'All' ? 'Subscriptions' : topic
  resultCount.hidden = !query && !list
  resultCount.textContent = String(count)
  resultCount.setAttribute('aria-label',count + (count===1 ? ' subscription' : ' subscriptions'))
  search.placeholder = topic === 'All' ? 'Search apps and tools' : 'Search in ' + topic
  search.setAttribute('aria-label', search.placeholder)
  empty.hidden = !!count
  if (!count) showEmpty(query)
  else announcement.textContent = count + (count === 1 ? ' subscription' : ' subscriptions') +
    (topic === 'All' ? '' : ' in ' + topic)
  ordering.hidden = count < 2
  document.querySelector<HTMLElement>('.after-list')!.hidden = !!list || !!query
  hero.hidden = topic !== 'All' || !!query
}

function select(value: string, position = 0, query = '') {
  topic = value
  search.value = query
  masthead.classList.toggle('searching', !!query)
  find.setAttribute('aria-expanded', String(!!query))
  refresh()
  window.scrollTo(0, position)
}

// Only opening a layer adds a history entry. Typing and choosing a sort never do.
type View = {topic:string; scroll:number; query:string; sort:number; searching:boolean; layer:string}
function snapshot(layer = history.state?.list?.layer || 'catalog'): View {
  return {topic, query:search.value, scroll:scrollY, sort:sortIndex,
    searching:masthead.classList.contains('searching'), layer}
}
function remember() {
  if (!location.hash) history.replaceState({list:snapshot()}, '', location.href)
}
function pushView(layer:string) {
  remember()
  history.pushState({list:snapshot(layer)}, '', location.href)
}
let pendingSort: number | undefined
function restoreList() {
  const view = history.state?.list as View | undefined
  if (!view) return
  const wasSorting = !options.hidden
  const wasSearching = masthead.classList.contains('searching')
  const wasSaved = topic === 'Saved'
  hideOptions()
  setOrder(pendingSort ?? view.sort)
  const sorted = pendingSort !== undefined
  pendingSort = undefined
  select(view.topic, view.scroll, view.query)
  if (sorted) window.scrollTo(0, listTop())
  if (view.searching) expandSearch()
  if (view.layer === 'sort') showOptions()
  else if (wasSorting) sort.focus({preventScroll:true})
  else if (wasSearching && !view.searching && find.offsetWidth) find.focus({preventScroll:true})
  else if (wasSaved) savedButton.focus({preventScroll:true})
  remember()
}
function openList(next: 'Saved') {
  if (topic === next) {
    if (history.state?.list?.layer === 'saved') return history.back()
    return select('All')
  }
  pushView('saved')
  setOrder(0)
  select(next)
  remember()
}
function updateEdge() {
  header.classList.toggle('raised', scrollY > 1)
}
updateEdge()
window.addEventListener('scroll', updateEdge, { passive: true })

// Removing a saved item should keep keyboard focus near its former position.
function focusAfterRemoval(card: HTMLElement) {
  const order = Array.from(grid.querySelectorAll<HTMLElement>('.offer'))
  const index = order.indexOf(card)
  const next = order.slice(index + 1).find(item => !item.hidden)
    ?? order.slice(0, index).reverse().find(item => !item.hidden)
  const target = next?.querySelector<HTMLButtonElement>('.product-open') ?? browse
  target.focus({ preventScroll: true })
}

const orders = setupOrders(cards)
const purchase = setupPurchase(bagState, (lines,network,ref,direct)=>{
  if(!direct) basket.complete(lines.map(l=>l.card))
  orders.confirm(lines,network,ref)
})
const basket = setupBag(bagState, refresh,
  card => openRoute('#bag/product/' + card.dataset.offer), () => purchase.start())
let lastAdded: HTMLElement | undefined
let addedAt = 0
function add(card: HTMLElement) {
  lastAdded = card
  addedAt = performance.now()
  if (card.dataset.unavailable) return
  bag.add(card)
  bagState.save()
  refresh()
  announcement.textContent = nameOf(card) + ' added to bag'
}
for (const card of cards) {
  card.querySelector('.favorite')!.addEventListener('click', () => {
    const removed = saved.delete(card)
    if (!removed) saved.add(card)
    savedState.save()
    refresh()
    if (card.hidden) focusAfterRemoval(card)
    announcement.textContent = nameOf(card) + (removed ? ' removed from saved' : ' saved')
  })
  card.querySelector('.add')?.addEventListener('click', () => {
    if (!bag.has(card)) {
      const button = card.querySelector<HTMLButtonElement>('.product-open')!
      if (button.dataset.requirement) return button.click()
      return add(card)
    }
    if (lastAdded === card && performance.now() - addedAt < 325) return
    remember()
    basket.navigate('#bag')
  })
}
sheet.querySelector('.sheet-buy')!.addEventListener('click', () => {
  if (current) purchase.start(current.closest<HTMLElement>('.offer')!)
})
sheetAdd.addEventListener('click', () => {
  const card = current!.closest<HTMLElement>('.offer')!
  if (!bag.has(card)) {
    add(card)
    syncBagLabel()
    return
  }
  visitBagOnClose = !basket.active
  dismiss()
})
for (const btn of categories) btn.addEventListener('click', () => select(btn.dataset.topic!))
home.addEventListener('click', () => select('All'))
savedButton.addEventListener('click', () => openList('Saved'))
bagButton.addEventListener('click', () => { remember(); basket.navigate('#bag') })


// Links to a view work in place here. From other pages they arrive as ?show= or ?q=.
function visit(view: string) {
  if (view === 'orders') {
    remember()
    return orders.open()
  }
  if (view === 'bag') return bagButton.click()
  if (view === 'search') return find.offsetWidth ? find.click() : search.focus()
  if (view === 'saved') {
    if (topic === 'Saved') window.scrollTo(0, 0)
    else openList('Saved')
    return
  }
  const match = Array.from(categories).find(btn => btn.dataset.topic!.toLowerCase() === view)
  select(match?.dataset.topic ?? 'All')
  remember()
}
const plainClick = (event: MouseEvent) => !event.button && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey
for (const link of document.querySelectorAll<HTMLAnchorElement>('a[data-show]')) {
  link.addEventListener('click', event => {
    if (!plainClick(event)) return
    event.preventDefault()
    visit(link.dataset.show!)
  })
}

// Keep a mobile query visible across product visits and orientation changes.
function expandSearch() {
  masthead.classList.add('searching')
  find.setAttribute('aria-expanded', 'true')
}
function closeSearch() {
  search.blur()
  if (history.state?.list?.layer === 'search') return history.back()
  select(topic)
  if (find.offsetWidth) find.focus({ preventScroll: true })
  else search.blur()
}
find.addEventListener('click', () => {
  if (history.state?.list?.layer !== 'search') pushView('search')
  window.scrollTo(0, 0)
  expandSearch()
  remember()
  search.focus({ preventScroll: true })
})
back.addEventListener('click', closeSearch)
search.addEventListener('focus', expandSearch)
search.addEventListener('input', () => {
  refresh()
  if (scrollY) window.scrollTo(0, 0)
  remember()
})
search.addEventListener('keydown', event => {
  if (event.isComposing) return
  if (event.key === 'Escape') {
    event.preventDefault()
    closeSearch()
  }
  if (event.key === 'Enter') {
    if (search.value.trim()) search.blur()
    else closeSearch()
  }
})
clear.addEventListener('click', clearQuery)

// The sort choices are ordinary buttons, with visible current state and
// optional arrow-key navigation. Never reorder products just by opening it.
function hideOptions() {
  options.hidden = true
  document.documentElement.classList.remove('sorting')
  sort.setAttribute('aria-expanded', 'false')
}
function closeOptions() {
  if (options.hidden) return
  if (history.state?.list?.layer === 'sort') history.back()
  else hideOptions()
}
function showOptions() {
  options.hidden = false
  document.documentElement.classList.add('sorting')
  sort.setAttribute('aria-expanded','true')
  choices[sortIndex].focus({preventScroll:true})
}
function setOrder(index:number) {
  sortIndex = index
  choices.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===index)))
  sort.classList.toggle('chosen',index !== 0)
  sort.querySelector('span')!.textContent = ['Sort','Price ↑','Price ↓','A–Z'][index]
  sort.setAttribute('aria-label',index ? sort.querySelector('span')!.textContent + ', sort subscriptions, ' + choices[index].textContent : 'Sort subscriptions')
}
sort.addEventListener('click', () => {
  if (!options.hidden) return closeOptions()
  pushView('sort')
  showOptions()
})
choices.forEach((choice,i)=>choice.addEventListener('click',()=>{
  pendingSort = i
  closeOptions()
}))
ordering.addEventListener('click', event => {
  if (event.target === ordering) closeOptions()
})
ordering.addEventListener('keydown', event => {
  if (options.hidden) return
  if (event.key === 'Escape') return closeOptions()
  if (event.key === 'Tab') {
    event.preventDefault()
    const i = choices.indexOf(document.activeElement as HTMLButtonElement)
    choices[(i + (event.shiftKey ? -1 : 1) + choices.length) % choices.length].focus()
    return
  }
  if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return
  event.preventDefault()
  const delta = event.key === 'ArrowUp' ? -1 : 1
  const index = choices.indexOf(document.activeElement as HTMLButtonElement)
  choices[(index + delta + choices.length) % choices.length].focus()
})
document.addEventListener('pointerdown', e => {
  if (!options.hidden && !ordering.contains(e.target as Node)) closeOptions()
})
refresh()

history.scrollRestoration = 'manual'
const request = new URLSearchParams(location.search)
const requestedView = request.get('show')
const requestedQuery = request.get('q')?.trim()
// Consume the request once, so Back and reload return to the list itself.
if (requestedView || requestedQuery) {
  request.delete('show')
  request.delete('q')
  history.replaceState(history.state, '', location.pathname + (request.size ? '?' + request : '') + location.hash)
}
if (!location.hash && history.state?.list) restoreList()
if (location.hash === '#bag' || location.hash.startsWith('#bag/')) {
  if (history.state?.forma !== location.hash) {
    history.replaceState(null, '', location.pathname + location.search)
    remember()
    basket.navigate('#bag')
  } else if (location.hash === '#bag/review') {
    history.replaceState({forma:'#bag'}, '', '#bag')
  }
}
const initialHash = location.hash
openedFromLink = triggers.has(initialHash)
if (openedFromLink && history.state?.forma !== initialHash) {
  history.replaceState(history.state, '', location.pathname + location.search)
  openRoute(initialHash)
} else {
  syncRoute()
}

if (requestedQuery) {
  select('All', 0, requestedQuery)
  remember()
} else if (requestedView) visit(requestedView)
