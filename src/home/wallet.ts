import { fromTemplate, text } from './bag.ts'
import { money, node } from './purchase.ts'
import { roll, slide } from './motion.ts'
import { arrived, push } from './route.ts'
import './wallet.css'

export type WalletEntry = { id: string; kind: 'topup' | 'spend'; cents: number; at: number; ref?: string }
export type WalletState = { balance: number; entries: WalletEntry[] }
export type WalletApi = {
  readonly balance: number
  readonly loaded: boolean
  readonly entries: WalletEntry[]
  canAfford(cents: number): boolean
  subscribe(listener: () => void): () => void
  topUp(cents: number): Promise<void>
  spend(cents: number, ref: string): Promise<void>
}

type Route = { panel?: 'topup' | 'help' }

// Amounts are integer cents of USDT, the same unit the catalog prices use.
const limit = 1_000_000
const presets = [1000, 2500, 5000, 10000]

/* ------------------------------------------------------------------ *
 * Backend seam
 * The screen never reads or writes a balance itself. It calls the three
 * functions below and redraws whatever state comes back, so connecting a
 * backend means replacing only these bodies.
 * A real backend has to own the balance and re-check every amount and the
 * account on its side. Nothing the browser sends can be trusted.
 * ------------------------------------------------------------------ */
async function fetchWallet(): Promise<WalletState> {
  return read()
}

async function requestTopUp(cents: number): Promise<WalletState> {
  const state = read()
  return write({ balance: state.balance + cents, entries: [entry('topup', cents), ...state.entries] })
}

async function requestSpend(cents: number, ref: string): Promise<WalletState> {
  const state = read()
  if (state.balance < cents) throw new Error('Insufficient balance')
  return write({ balance: state.balance - cents, entries: [entry('spend', cents, ref), ...state.entries] })
}

/* Frontend demo store. It stands in for the backend until the seam above is wired. */
const storage = 'forma.v18.wallet'

function read(): WalletState {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(storage) ?? 'null')
    if (saved && typeof saved === 'object') return clean(saved as { balance?: unknown; entries?: unknown })
  } catch { /* Storage is unavailable or the entry is unreadable. Start empty. */ }
  return { balance: 0, entries: [] }
}

function write(state: WalletState): WalletState {
  try { localStorage.setItem(storage, JSON.stringify(state)) } catch { /* In memory for this visit. */ }
  return state
}

// Stored data is treated as untrusted: anything that fails the shape checks is dropped.
function clean(saved: { balance?: unknown; entries?: unknown }): WalletState {
  const balance = typeof saved.balance === 'number' && Number.isSafeInteger(saved.balance) && saved.balance >= 0
    ? saved.balance : 0
  const entries: WalletEntry[] = []
  if (Array.isArray(saved.entries)) for (const item of saved.entries) {
    if (!item || (item.kind !== 'topup' && item.kind !== 'spend')) continue
    if (!Number.isSafeInteger(item.cents) || item.cents <= 0 || item.cents > limit) continue
    if (!Number.isSafeInteger(item.at) || item.at < 0) continue
    entries.push({
      id: typeof item.id === 'string' ? item.id : '',
      kind: item.kind,
      cents: item.cents,
      at: item.at,
      ref: typeof item.ref === 'string' ? item.ref : undefined,
    })
  }
  return { balance, entries: entries.slice(0, 40) }
}

function entry(kind: WalletEntry['kind'], cents: number, ref?: string): WalletEntry {
  return { id: crypto.randomUUID(), kind, cents, at: Date.now(), ref }
}

// Typing stays forgiving: digits and an optional decimal part, nothing else.
function parseAmount(value: string) {
  const match = /^(\d{1,5})(?:\.(\d{1,2}))?$/.exec(value.trim().replace(',', '.'))
  if (!match) return undefined
  const cents = Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0'))
  return cents >= 100 && cents <= limit ? cents : undefined
}

function dateLabel(at: number) {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  }).format(at)
}

export function setupWallet() {
  let state: WalletState = { balance: 0, entries: [] }
  let loaded = false
  let view: ReturnType<typeof walletPage> | undefined
  const listeners = new Set<() => void>()

  // One place paints every balance on the page: the wallet screen, the tab, the
  // utility link and the payment page all read the same number.
  function paint() {
    const value = loaded ? (state.balance / 100).toFixed(2) : '—'
    for (const host of document.querySelectorAll<HTMLElement>('[data-wallet-amount]')) roll(host, value)
    for (const tab of document.querySelectorAll<HTMLElement>('.tabs [data-show=wallet]')) {
      tab.setAttribute('aria-label', loaded ? 'Wallet, balance ' + value + ' USDT' : 'Wallet')
    }
    view?.draw()
    for (const listener of listeners) listener()
  }

  function go(route: Route) {
    push({ ...history.state, wallet: route }, location.href)
    sync()
  }

  function sync() {
    const route: Route | undefined = history.state?.wallet
    if (!route) {
      view?.close()
      view = undefined
      return false
    }
    if (!view) {
      view = walletPage(api, go)
      // The screen brings its own balance node, so the shared paint runs again.
      paint()
    }
    view.render(route.panel)
    return true
  }

  // One object with getters, so every screen reads the live balance and never a
  // copy taken when the page loaded.
  const api: WalletApi & { open(): void; sync(): boolean } = {
    get balance() { return state.balance },
    get loaded() { return loaded },
    get entries() { return state.entries },
    canAfford: (cents: number) => loaded && state.balance >= cents,
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    async topUp(cents: number) {
      state = await requestTopUp(cents)
      loaded = true
      paint()
    },
    async spend(cents: number, ref: string) {
      state = await requestSpend(cents, ref)
      paint()
    },
    open: () => go({}),
    sync,
  }

  void fetchWallet().then(next => {
    state = next
    loaded = true
    paint()
  }, () => paint())

  return api
}

function walletPage(wallet: WalletApi, go: (route: Route) => void) {
  const dialog = fromTemplate<HTMLDialogElement>('wallet-template')
  const get = <T extends HTMLElement = HTMLElement>(selector: string) => dialog.querySelector<T>(selector)!
  const origin = document.activeElement as HTMLElement | null
  const title = document.title
  let panel: HTMLDialogElement | undefined
  let leaving = false

  function back() {
    if (leaving) return
    leaving = true
    history.back()
  }

  function draw() {
    const entries = wallet.entries
    const list = get('.wallet-entries')
    list.replaceChildren()
    for (const item of entries) {
      const row = node('div', 'wallet-entry')
      const info = node('div', 'wallet-entry-info')
      info.append(
        text('strong', item.kind === 'topup' ? 'Money added' : 'Order ' + (item.ref ?? '')),
        text('span', dateLabel(item.at)),
      )
      const amount = money(item.cents)
      amount.classList.add(item.kind === 'topup' ? 'is-credit' : 'is-debit')
      amount.prepend(text('span', item.kind === 'topup' ? '+' : '−'))
      row.append(info, amount)
      list.append(row)
    }
    list.hidden = !entries.length
    const empty = get('.wallet-empty')
    empty.hidden = !!entries.length
    empty.querySelector('p')!.textContent = wallet.loaded
      ? 'Money you add and orders you pay from your wallet appear here.'
      : 'Loading your balance…'
  }

  function dismiss() {
    panel?.close()
    panel?.remove()
    panel = undefined
  }

  // A panel is only ever reached through its own history entry, so Back,
  // Escape and a tap outside all land in the same place.
  function mountPanel(heading: string) {
    const sheet = fromTemplate<HTMLDialogElement>('panel-template')
    panel = sheet
    sheet.classList.add('wallet-panel')
    sheet.querySelector('h2')!.textContent = heading
    sheet.querySelector<HTMLButtonElement>('.panel-head button')!.onclick = back
    sheet.oncancel = event => { event.preventDefault(); back() }
    sheet.onclick = event => {
      if (event.target !== sheet) return
      const box = sheet.getBoundingClientRect()
      if (event.clientY < box.top || event.clientY > box.bottom || event.clientX < box.left || event.clientX > box.right) back()
    }
    document.body.append(sheet)
    return sheet
  }

  function openTopUp() {
    const sheet = mountPanel('Add money')
    const body = sheet.querySelector<HTMLElement>('.panel-content')!
    const done = sheet.querySelector<HTMLButtonElement>('.panel-done')!
    const chips = node('div', 'wallet-presets')
    const field = node('label', 'wallet-field')
    const input = document.createElement('input')
    const status = node('p', 'wallet-panel-note')
    let busy = false

    chips.setAttribute('role', 'group')
    chips.setAttribute('aria-label', 'Quick amounts')
    status.setAttribute('role', 'status')
    input.type = 'text'
    input.inputMode = 'decimal'
    input.autocomplete = 'off'
    input.enterKeyHint = 'done'
    input.placeholder = '0.00'
    field.append(text('span', 'Amount in USDT'), input)

    function sync() {
      const cents = parseAmount(input.value)
      const value = cents === undefined ? undefined : (cents / 100).toFixed(2)
      // A chip stays pressed only while it matches what the field shows.
      for (const chip of chips.children) chip.setAttribute('aria-pressed', String(chip.textContent === value))
      done.textContent = value === undefined ? 'Add money' : 'Add ' + value + ' USDT'
      input.removeAttribute('aria-invalid')
    }

    for (const cents of presets) {
      const chip = text('button', (cents / 100).toFixed(2))
      chip.type = 'button'
      chip.onclick = () => {
        input.value = chip.textContent!
        sync()
      }
      chips.append(chip)
    }
    input.value = (presets[1] / 100).toFixed(2)
    input.oninput = sync
    input.onkeydown = event => {
      if (event.isComposing || event.keyCode === 229) return
      if (event.key === 'Enter') {
        event.preventDefault()
        done.click()
      }
    }
    body.append(chips, field, status)
    sync()

    done.onclick = async () => {
      if (busy) return
      const cents = parseAmount(input.value)
      if (cents === undefined) {
        input.setAttribute('aria-invalid', 'true')
        status.textContent = 'Enter an amount between 1 and 10,000 USDT.'
        input.focus()
        return
      }
      busy = true
      done.setAttribute('aria-busy', 'true')
      done.setAttribute('aria-disabled', 'true')
      input.disabled = true
      status.textContent = 'Adding money…'
      try {
        await wallet.topUp(cents)
      } catch {
        busy = false
        done.removeAttribute('aria-busy')
        done.removeAttribute('aria-disabled')
        input.disabled = false
        status.textContent = 'Money was not added. Try again.'
        return
      }
      status.textContent = 'Money added.'
      back()
    }
    sheet.showModal()
  }

  function openHelp() {
    const sheet = mountPanel('Wallet help')
    const body = sheet.querySelector<HTMLElement>('.panel-content')!
    for (const [question, answer] of [
      ['What is my balance?', 'Money in your Forma wallet. You can pay for an order from it whenever the balance covers the total.'],
      ['How do I add money?', 'Choose Add money, enter an amount and confirm. This frontend simulates the top-up, so no payment is taken.'],
      ['What happens when I pay from my wallet?', 'The total is taken from your balance and your order opens straight away. Your balance never goes below zero.'],
      ['Where do I see my payments?', 'Every top-up and every order paid from the wallet is listed under Activity.'],
    ]) body.append(text('h3', question), text('p', answer))
    const done = sheet.querySelector<HTMLButtonElement>('.panel-done')!
    done.textContent = 'Got it'
    done.onclick = back
    sheet.showModal()
  }

  function render(panelRoute?: Route['panel']) {
    leaving = false
    draw()
    if (!panelRoute) return dismiss()
    if (panel) return
    if (panelRoute === 'topup') openTopUp()
    else openHelp()
  }

  get('.bag-back').onclick = back
  get<HTMLButtonElement>('.bag-help').onclick = () => go({ panel: 'help' })
  get<HTMLButtonElement>('.wallet-add').onclick = () => go({ panel: 'topup' })
  dialog.oncancel = event => { event.preventDefault(); back() }
  draw()
  document.body.append(dialog)
  document.title = 'Wallet · Forma by Satyam'
  document.documentElement.classList.add('viewing-wallet')
  dialog.showModal()
  slide(get('.wallet-layout'), !arrived())
  get('h1').focus({ preventScroll: true })

  return {
    render,
    draw,
    close() {
      dismiss()
      dialog.close()
      dialog.remove()
      document.documentElement.classList.remove('viewing-wallet')
      document.title = title
      origin?.focus({ preventScroll: true })
    },
  }
}
