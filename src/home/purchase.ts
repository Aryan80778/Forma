import { fromTemplate, product, stepper, text, type selection } from './bag.ts'
import type { Delivery } from './offers.ts'
import type { ProductDetail } from './selection.ts'
import { roll, slide } from './motion.ts'
import { arrived, push } from './route.ts'
import './purchase.css'
import {paymentView,type Method} from './payment.ts'
import type { WalletApi } from './wallet.ts'

export type Line = { card: HTMLElement; item: ProductDetail; count: number }
type Route = { origin:string; help?:boolean; payment?:boolean; ref?:string }
type Finish = (lines:Line[], method:Method, ref:string, direct:boolean)=>void
type Draft = { origin:string; card?:HTMLElement; units:number }

// Illustration and amount are the same as the catalog. Never build markup from buyer input.
export function node<K extends keyof HTMLElementTagNameMap>(tag: K, style: string, value = '') {
  const element = text(tag, value)
  element.className = style
  return element
}
export function art(card: HTMLElement) {
  const thumb = node('span','line-art')
  for (const img of card.querySelectorAll<HTMLImageElement>('.picture img')) {
    const layer = img.cloneNode(false) as HTMLImageElement
    layer.loading = 'eager'
    thumb.append(layer)
  }
  return thumb
}
export function money(cents: number) {
  const price = node('span','purchase-money')
  price.append(text('b',(cents / 100).toFixed(2)), text('small',' USDT'))
  return price
}
export const total = (lines: Line[]) => lines.reduce((sum,line) => sum + line.item.price * line.count,0)
// Keep the offer art, terms and amount in the same position on both screens.
export function productLine({item,count,card}:Line, order=false) {
  const row = node('div','purchase-product')
  const info = node('div','purchase-info')
  const name = node(order ? 'h3' : 'strong','',item.name)
  const terms = count === 1 ? item.validity : count + ' × ' + item.validity
  info.append(name, node('p','', terms + ' · ' + item.delivery))
  row.append(art(card), info, money(item.price * count))
  return row
}
const accessName:Record<Delivery,string>={
  'Activation link':'activation link', 'Redeem link':'redeem link',
  'Team invite':'invitation', 'Redeem code':'code', 'Email & password':'login details',
}
function deliveryCopy(lines:Line[]) {
  if(lines.length!==1 || lines[0].count!==1) return 'After payment, open Order\u00a0details to access your items.'
  return 'After payment, open Order\u00a0details to get your '+accessName[lines[0].item.delivery]+'.'
}
const getRoute = (): Route | undefined => history.state?.purchase


// Keep the originating view mounted. Checkout has no contact or delivery form.
export function setupPurchase(bag: ReturnType<typeof selection>, finish:Finish, wallet: WalletApi) {
  let view: ReturnType<typeof purchaseView> | undefined
  let draft: Draft | undefined
  function start(card?: HTMLElement) {
    if (view) return
    if (!draft || draft.origin !== location.hash || card !== draft.card) {
      draft = {origin: location.hash, card, units:1}
    }
    if (card && !product(card).limit) return
    if (!card && (!bag.items.size || [...bag.items].some(c=>bag.quantity(c)>product(c).limit))) return
    go({origin:location.hash,ref:'FM-'+crypto.randomUUID().replaceAll('-','').slice(0,8).toUpperCase()})
  }
  function go(route: Route) {
    push({...history.state, purchase:route}, location.href)
    sync()
  }
  function sync() {
    const route = getRoute()
    if (!route || !draft || draft.origin !== location.hash || route.origin !== location.hash) {
      view?.close()
      view = undefined
      if (draft?.origin !== location.hash) draft = undefined
      if (route) {
        // Drop a stale review after a refresh, including the previous two-step layout.
        const {purchase, ...base} = history.state
        history.replaceState(base, '', location.href)
        history.go(-((route.help ? 1 : 0) + (route.payment || purchase.step === 'review' ? 2 : 1)))
      }
      return false
    }
    if (!view) {
      const {card,units}=draft
      const items = (card ? [card] : [...bag.items]).map(c=>({
        card:c, item:product(c), count:card ? units : bag.quantity(c),
      }))
      if (!items.length || items.some(line => line.count > line.item.limit)) {
        history.back()
        return true
      }
      view = purchaseView(items, draft, go, (lines,method,ref,direct)=>{
        view?.close(false)
        view=undefined
        draft=undefined
        finish(lines,method,ref,direct)
      }, wallet)
    }
    view.render(route)
    return true
  }
  return {start,sync}
}

function purchaseView(lines: Line[], draft: Draft, go: (r:Route)=>void, finish:Finish, wallet: WalletApi) {
  const direct=!!draft.card
  const dialog = fromTemplate<HTMLDialogElement>('purchase-template')
  const get = <T extends HTMLElement = HTMLElement>(selector:string) => dialog.querySelector<T>(selector)!
  const title = get('#purchase-title')
  const list = get('.review-list')
  const next = get<HTMLButtonElement>('.purchase-next')
  const help = get<HTMLButtonElement>('.bag-help')
  const back = get<HTMLButtonElement>('.bag-back')
  const returnTo = direct ? 'Back to product' : 'Back to bag'
  const previousTitle = document.title
  const origin = document.activeElement as HTMLElement | null
  let payment:ReturnType<typeof paymentView>|undefined
  let method:Method='TRC20'
  let helpPanel: HTMLDialogElement | undefined
  let leaving = false

  function leave() {
    if (leaving) return
    leaving = true
    history.back()
  }
  function close(reveal = true) {
    payment?.close()
    helpPanel?.close()
    helpPanel?.remove()
    dialog.close()
    dialog.remove()
    document.documentElement.classList.remove('purchasing')
    document.title = previousTitle
    origin?.focus({preventScroll:true})
    // Coming back from a deeper screen brings the one underneath in from the other side.
    if (reveal && arrived()) {
      const under = draft.origin.startsWith('#bag')
        ? document.querySelector<HTMLElement>('.bag-layout')
        : document.querySelector<HTMLElement>('#product-sheet .sheet-body')
      slide(under, false)
    }
  }
  function renderOrder() {
    const edit=get<HTMLButtonElement>('.edit-bag')
    edit.hidden=direct
    edit.onclick=leave
    const single=lines.length===1
    list.classList.toggle('only-offer',single)
    // The one total sits with the action, so both stay in view on every screen.
    get('.purchase-summary').prepend(get('.purchase-total'))
    for (const line of lines) {
      const {item,count} = line
      const detail = node('div','review-line')
      const row=productLine(line)
      detail.append(row)
      const timing = node('div','review-timing')
      const icon = node('img','')
      icon.src = item.timingIcon
      icon.alt = ''
      const arrival=node('span','timing-value')
      arrival.append(icon, item.timing)
      if(single) timing.append(node('span','timing-label','Delivery time'))
      timing.append(arrival)
      if(item.starts) {
        const rule=item.starts.replace(/^Starts /,'')
        if(single) timing.append(node('span','timing-label','Validity starts'))
        timing.append(node('span','start-rule',single ? rule[0].toUpperCase()+rule.slice(1) : item.starts))
      }
      detail.append(timing)
      if (item.requirement) detail.append(node('p','purchase-condition',item.requirement))
      if (direct && item.limit > 1) {
        const adjust = node('div','purchase-quantity')
        const counter = stepper(item,count,n=>{
          draft.units=line.count=n
          row.replaceChildren(...productLine(line).childNodes)
          renderTotal()
        })
        adjust.append(text('span',item.delivery === 'Team invite' ? 'Seats' : 'Quantity'),counter)
        detail.append(adjust)
      }
      list.append(detail)
    }
  }

  function renderTotal() {
    const host = get('.purchase-total strong')
    const value = host.querySelector<HTMLElement>('.purchase-money b')
    if (value) roll(value, (total(lines) / 100).toFixed(2))
    else host.replaceChildren(money(total(lines)))
    get('.delivery-place p').textContent=deliveryCopy(lines)
    const units = lines.reduce((sum,line)=>sum+line.count,0)
    get('.unit-count').textContent = units + (units === 1 ? ' item' : ' items')
  }

  function showHelp() {
    if (helpPanel) return
    const panel = fromTemplate<HTMLDialogElement>('panel-template')
    helpPanel = panel
    const content = panel.querySelector('.panel-content')!
    panel.querySelector('h2')!.textContent = 'Delivery help'
    panel.querySelector('.panel-done')!.textContent = 'Got it'
    panel.querySelectorAll('button').forEach(btn=>btn.onclick=()=>leave())
    function explain(question:string,answer:string) {
      content.append(text('h3',question),text('p',answer))
    }
    explain('Where do I get my items?', 'Open your order page on Forma. Each item will show its access details and instructions when ready.')
    explain('Will everything be ready together?', 'Delivery times are shown for each item. You can use a ready item while another is still being prepared.')
    if (lines.some(l=>l.item.delivery === 'Team invite')) {
      explain('How do team invites work?', 'Open the invitation from your order page and follow the steps to join the team.')
    }
    if (lines.some(l=>l.item.delivery === 'Email & password')) {
      explain('What does “Email & password” mean?', 'These are the login details for a separate account. They will appear on your order page. Never share your own password or a verification code.')
    }
    explain('Where can I find a previous order?', 'Open My orders from your bag on this device.')
    panel.oncancel = e=>{ e.preventDefault(); leave() }
    panel.onclick = e=>{
      if (e.target !== panel) return
      const box=panel.getBoundingClientRect()
      if (e.clientY<box.top || e.clientY>box.bottom || e.clientX<box.left || e.clientX>box.right) leave()
    }
    document.body.append(panel)
    panel.showModal()
  }

  function render(route: Route) {
    leaving = false
    if(route.payment && route.ref) {
      const ref=route.ref
      payment??=paymentView(lines,method,value=>method=value,ref,leave,()=>{
        if(!leaving && getRoute()?.ref===ref && getRoute()?.payment) finish(lines,method,ref,direct)
      },()=>go({...route,help:true}),wallet)
      payment.toggleHelp(!!route.help)
      return
    }
    if(payment) {
      payment.close()
      payment=undefined
      // Arriving back from payment brings this screen in from the other side.
      slide(get('.purchase-layout'), !arrived())
      next.focus({preventScroll:true})
    }
    if (!route.help && helpPanel) {
      helpPanel.close()
      helpPanel.remove()
      helpPanel=undefined
      help.focus({preventScroll:true})
    }
    if (route.help) showHelp()
  }

  renderOrder()
  renderTotal()
  back.setAttribute('aria-label',returnTo)
  document.title = title.textContent+' · Forma by Satyam'
  document.body.append(dialog)
  document.documentElement.classList.add('purchasing')
  dialog.showModal()
  slide(get('.purchase-layout'), !arrived())
  title.focus({preventScroll:true})
  dialog.oncancel = e=>{ e.preventDefault(); leave() }
  back.onclick = leave
  help.onclick = ()=>go({...getRoute(),origin:draft.origin,help:true})
  next.onclick = ()=>{ if (!leaving && !payment) go({...getRoute(),origin:draft.origin,payment:true}) }
  return { render,close }
}
