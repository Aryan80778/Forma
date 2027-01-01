import {fromTemplate,product,text} from './bag.ts'
import {WALLET,methodLabel,networks,type Method} from './payment.ts'
import {art,productLine,money,node,total,type Line} from './purchase.ts'
import {deliveryDetails} from './orderAccess.ts'
import {slide} from './motion.ts'
import {arrived,push} from './route.ts'
import type {Delivery} from './offers.ts'
import './order.css'

// Local fixtures only. When integrated, each payment and item state must come from the server.
const states = {
  pending: ['Payment pending','Please don’t pay again while the payment is being checked.'],
  preparing: ['Preparing your order','Your items will appear here when ready.'],
  partial: ['Partially ready','Use what’s ready now. The rest will appear here.'],
  ready: ['Your order is ready','Open each item below to see how to use it.'],
  failed: ['Payment unsuccessful','No items were issued. Check the payment status before trying again.'],
  attention: ['Delivery needs help','One item needs attention. Please don’t pay again.'],
  locked: ['Delivery locked','Verify access to view your items again.'],
} as const
const action:Record<Delivery,string>={
  'Activation link':'View activation link',
  'Redeem link':'View redeem link',
  'Redeem code':'View code',
  'Email & password':'View login details',
  'Team invite':'View invitation',
}
type Status=keyof typeof states
type Order={ref:string; network:Method; lines:Line[]; created:number; updated:number; status:Status}
type Panel=number|'help'
type Route={ref:string; panel?:Panel}
const readyInstructions: Record<Delivery,string> = {
  'Activation link':'Open your activation link to start your subscription.',
  'Redeem link':'Open the link below to redeem your subscription.',
  'Redeem code':'View your code below to redeem your subscription.',
  'Team invite':'Open your invitation to join the team.',
  'Email & password':'View the login details for your new account.',
}
const storage='forma.v17.orders'
// The confirmation animation belongs to the moment an order is first confirmed.
const celebrated=new Set<string>()
const delayMs=45000
const preparing=(order:Order)=>order.status==='preparing'||order.status==='partial'
const instant=(l:Line)=>l.item.timing==='Instant'
function initial(lines:Line[]):Status {
  return lines.every(instant) ? 'ready' : lines.some(instant) ? 'partial' : 'preparing'
}
function ready(order:Order,i:number) {
  if(order.status==='ready') return true
  if(order.status==='attention') return i<order.lines.length-1
  if(order.status!=='partial') return false
  return initial(order.lines)==='partial' ? instant(order.lines[i]) : i===0
}
// Only references and public offer data are persisted. No access details or payment data.
function readOrder(saved:any,cards:HTMLElement[]):Order|undefined {
  if (!saved || !/^FM-[A-Z0-9]{8}$/.test(saved.ref) || !Object.hasOwn(states,saved.status)
    || (saved.network!==WALLET && !Object.hasOwn(networks,saved.network)) || !Number.isSafeInteger(saved.created)
    || !Number.isSafeInteger(saved.updated) || saved.created<0 || saved.created>saved.updated
    || !Number.isFinite(new Date(saved.updated).valueOf()) || !Array.isArray(saved.items)
    || !saved.items.length || saved.items.length>cards.length) return
  const lines:Line[]=[]
  for (const entry of saved.items) {
    if(!Array.isArray(entry)) return
    const [id,count,price]=entry
    const card=cards.find(c=>c.dataset.offer===id)
    if(!card || lines.some(line=>line.card===card)) return
    const item=product(card)
    if(!Number.isInteger(count)||count<1||count>item.limit||!Number.isSafeInteger(price)||price<0||price>10000000) return
    lines.push({card,item:{...item,price},count})
  }
  if(saved.status==='partial' && lines.length<2) return
  return {...saved,lines}
}
function dateLabel(created:number) {
  return new Intl.DateTimeFormat('en-GB',{
    day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'
  }).format(created)
}

function historyPage(orders:Order[],open:(ref:string)=>void,shop:()=>void,persistent:boolean) {
  const dialog=fromTemplate<HTMLDialogElement>('orders-template')
  const get=(q:string)=>dialog.querySelector<HTMLElement>(q)!
  const list=get('.history-list')
  const oldTitle=document.title
  get('.history-intro').textContent=persistent?'Orders saved on this device':'Orders are available until this page closes.'
  get('.bag-help').hidden=true
  get('.shopping-link').onclick=shop
  get('.bag-back').onclick=()=>history.back()
  dialog.oncancel=e=>{e.preventDefault();history.back()}
  if(!orders.length) {
    const empty=node('div','empty-orders')
    const art=node('img','')
    art.src='/home/signature/forma-pocket.svg'
    art.alt=''
    empty.append(art,text('h2','No orders yet'),text('p','Your subscriptions and access details will appear here after checkout.'))
    list.append(empty)
  }
  let refresh:number|undefined
  function draw() {
    window.clearTimeout(refresh)
    if(!orders.length) return
    // Refresh delayed deliveries while looking at history, even if details were closed.
    let next=Infinity
    const now=Date.now()
    for(const entry of orders) {
      if(!preparing(entry)) continue
      const due=entry.updated+delayMs
      if(due<=now) {
        entry.status='ready'
        entry.updated=due
      } else next=Math.min(next,due-now)
    }
    if(Number.isFinite(next)) refresh=window.setTimeout(draw,Math.min(next,delayMs))
    const focused=(document.activeElement as HTMLElement)?.dataset.ref
    list.replaceChildren()
    for(const order of orders){
      const row=node('button','past-order purchase-card')
      const {ref,created,lines,status}=order
      row.dataset.ref=ref
      const head=node('span','history-top')
      head.append(text('span',ref),text('span',dateLabel(created)))
      const body=node('span','history-body')
      const names=node('span','history-names')
      const first=lines[0]
      const extras=lines.length-1
      names.append(text('strong',first.item.name+(extras?' + '+extras+' more':'')),
        text('span',lines.length===1?(first.count>1?first.count+' × ':'')+first.item.validity+' · '+first.item.delivery:
          lines.slice(1).map(l=>l.item.name).join(', ')))
      body.append(art(first.card),names)
      const foot=node('span','history-foot')
      const count=lines.filter((_,i)=>ready(order,i)).length
      const label=status==='ready'?'Ready':status==='partial'?count+' of '+lines.length+' ready':
        status==='preparing'?'Preparing':states[status][0]
      foot.append(node('span','delivery-flag'+(status==='ready'?' is-ready':''),label),money(total(lines)))
      row.append(head,body,foot)
      row.onclick=()=>open(ref)
      list.append(row)
      if(focused===ref) row.focus({preventScroll:true})
    }
  }
  draw()
  document.body.append(dialog)
  document.title='My orders · Forma by Satyam'
  document.documentElement.classList.add('viewing-history')
  dialog.showModal()
  slide(get('.history-layout'), !arrived())
  return {draw,pause:()=>window.clearTimeout(refresh),close(){
    window.clearTimeout(refresh)
    dialog.close()
    dialog.remove()
    document.documentElement.classList.remove('viewing-history')
    document.title=oldTitle
  }}
}

export function setupOrders(cards:HTMLElement[]) {
  const resume=document.querySelector<HTMLButtonElement>('.resume-order')!
  const records=new Map<string,Order>()
  let persistent=true
  let view:ReturnType<typeof orderPage>|undefined
  let list:ReturnType<typeof historyPage>|undefined
  let shown=''
  try {
    const data=JSON.parse(localStorage.getItem(storage)??'[]')
    if(Array.isArray(data)) for(const saved of data){
      const order=readOrder(saved,cards)
      if(order) {
        if(preparing(order) && Date.now()-order.updated>=delayMs) {
          order.status='ready'
          order.updated+=delayMs
        }
        records.set(order.ref,order)
      }
    }
  } catch { persistent=false }
  function count() {
    resume.querySelector('span')!.textContent=records.size?String(records.size):''
  }
  function remember(order:Order) {
    records.set(order.ref,order)
    count()
    try {
      localStorage.setItem(storage,JSON.stringify([...records.values()].map(({ref,status,created,updated,lines,network})=>({
        ref,status,created,updated,network,items:lines.map(l=>[l.card.dataset.offer,l.count,l.item.price])
      }))))
    } catch { persistent=false }
    if(!view) list?.draw()
  }
  function go(route:Route) {
    push({...history.state,orders:route},location.href)
    sync()
  }
  function confirm(lines:Line[],network:Method,ref:string) {
    const created=Date.now()
    if(!records.has(ref)) remember({ref,network,lines:lines.map(l=>({...l})),status:initial(lines),created,updated:created})
    const {purchase,...base}=history.state
    history.replaceState({...base,orders:{ref}},'',location.href)
    sync()
  }
  function sync() {
    // After confirmation, Back must never offer a second payment for the same checkout.
    if(records.has(history.state?.purchase?.ref)) {
      const {purchase,...base}=history.state
      history.replaceState({...base,orders:{ref:''}},'',location.href)
    }
    const route:Route|undefined=history.state?.orders
    const order=route&&records.get(route.ref)
    if(!order || shown!==order.ref) {
      view?.close()
      view=undefined
      shown=''
    }
    if(!route) {
      list?.close()
      list=undefined
      return false
    }
    const depth=!location.hash?0:location.hash.startsWith('#bag/product/')?2:1
    if(!order) {
      if(list) list.draw()
      else list=historyPage([...records.values()].sort((a,b)=>b.created-a.created),ref=>go({ref}),()=>history.go(-1-depth),persistent)
    } else {
      // The detail view handles its own refresh while an access panel is open.
      list?.pause()
      shown=order.ref
      view??=orderPage(order,go,remember,()=>history.go(-2-depth))
      view.render(route.panel)
    }
    return true
  }
  count()
  resume.onclick=()=>go({ref:''})
  return {confirm,sync,open:()=>go({ref:''})}
}

function orderPage(order:Order,go:(r:Route)=>void,save:(order:Order)=>void,shop:()=>void){
  const dialog=fromTemplate<HTMLDialogElement>('order-template')
  const get=<T extends HTMLElement=HTMLElement>(q:string)=>dialog.querySelector<T>(q)!
  const heading=get('.order-hero h2')
  const list=get('.delivery-list')
  const check=get<HTMLButtonElement>('.check-order')
  const ref=get<HTMLButtonElement>('.order-ref')
  const origin=document.activeElement as HTMLElement|null
  const title=document.title
  let drawer:HTMLDialogElement|undefined
  let release:(()=>void)|undefined
  let leaving=false
  let checking:number|undefined
  let copying=false
  let restore:number|undefined
  function back(){
    if(leaving) return
    leaving=true
    history.back()
  }
  function show(panel:Panel){
    if(!drawer && !leaving) go({ref:order.ref,panel})
  }
  function cancelCheck(){
    if(checking===undefined) return
    window.clearTimeout(checking)
    checking=undefined
    check.textContent='Check status'
    check.removeAttribute('aria-busy')
    check.removeAttribute('aria-disabled')
  }
  function set(status:Status) {
    order.status=status
    order.updated=Date.now()
    save(order)
    draw(true)
  }
  // In the frontend fixture, delayed items also become available without a refresh.
  let timer:number|undefined
  function draw(announce=false){
    if(announce) dialog.removeAttribute('data-celebrate')
    window.clearTimeout(timer)
    if(preparing(order)) {
      const delay=Math.max(0,Math.min(delayMs,order.updated+delayMs-Date.now()))
      timer=window.setTimeout(()=>{
        if(!drawer && !leaving && checking===undefined) set('ready')
      },delay)
    }
    const {lines,status}=order
    const count=lines.filter((_,i)=>ready(order,i)).length
    dialog.dataset.state=status
    get('.confirmed').hidden=!['preparing','partial','ready'].includes(status)
    heading.textContent=status==='partial'?count+' of '+lines.length+' items ready':states[status][0]
    get('.state-description').textContent=status==='ready' && lines.length===1 && lines[0].count===1
      ? readyInstructions[lines[0].item.delivery] : states[status][1]
    get('.order-update').textContent=status==='ready'
      ? 'Updated '+new Date(order.updated).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'}) : ''
    get('.order-total').replaceChildren(money(total(lines)))
    check.hidden=status==='ready'
    check.textContent=status==='attention'||status==='failed'?'Get help':status==='locked'?'Get help':'Check status'
    check.onclick=()=>{
      if(status==='attention'||status==='failed') return show('help')
      if(status==='locked') return show('help')
      if(checking!==undefined || leaving) return
      // Simulated lookup latency. The transition is local to this browser.
      check.textContent='Checking…'
      check.setAttribute('aria-busy','true')
      check.setAttribute('aria-disabled','true')
      checking=window.setTimeout(()=>{
        cancelCheck()
        set(status==='pending'?'preparing':'ready')
      },550)
    }
    list.replaceChildren()
    const sorted = lines.map((line,i)=>({line,i,available:ready(order,i)}))
      .sort((a,b)=>Number(b.available)-Number(a.available))
    sorted.forEach(({line:entry,i,available})=>{
      const {item}=entry
      const line=node('article','purchase-card delivery-line')
      const row=productLine(entry,true)
      const foot=node('div','delivery-actions')
      const label=available?'Ready':status==='pending'?'Payment pending':status==='failed'?'Not issued':
        status==='locked'?'Locked':status==='attention'?'Needs attention':'Preparing'
      const flag=node('span','delivery-flag',label)
      if(available) flag.classList.add('is-ready')
      flag.dataset.kind=available?'ready':status
      foot.append(flag)
      if(available){
        const view=node('button','view-delivery',action[item.delivery])
        view.setAttribute('aria-haspopup','dialog')
        view.setAttribute('aria-label',action[item.delivery]+' for '+item.name)
        view.onclick=()=>show(i)
        foot.append(view)
      } else if(label==='Preparing'){
        foot.append(node('span','delivery-estimate',instant(order.lines[i])?'Usually instant':item.timing))
      } else if(status==='attention'){
        const help=node('button','purchase-link','Get help')
        help.onclick=()=>show('help')
        foot.append(help)
      }
      line.append(row,foot)
      list.append(line)
    })
    if(announce){
      dialog.scrollTop=0
      heading.focus({preventScroll:true})
    }
  }
  function dismiss(){
    release?.()
    release=undefined
    drawer?.close()
    drawer?.remove()
    drawer=undefined
  }
  function render(panel?:Panel){
    leaving=false
    if(panel===undefined){
      dismiss()
      if(preparing(order) && Date.now()-order.updated>=delayMs) set('ready')
      return
    }
    if(drawer) return
    cancelCheck()
    if(panel!=='help' && (typeof panel!=='number' || !order.lines[panel] || !ready(order,panel))) return back()
    const sheet=fromTemplate<HTMLDialogElement>('panel-template')
    drawer=sheet
    sheet.classList.add('order-panel')
    const h=sheet.querySelector('h2')!
    const done=sheet.querySelector<HTMLButtonElement>('.panel-done')!
    const body=sheet.querySelector<HTMLElement>('.panel-content')!
    done.textContent='Done'
    sheet.querySelectorAll('button').forEach(b=>b.onclick=back)
    sheet.oncancel=e=>{e.preventDefault();back()}
    sheet.onclick=e=>{
      const rect=sheet.getBoundingClientRect()
      if(e.target===sheet && (e.clientY<rect.top || e.clientY>rect.bottom || e.clientX<rect.left || e.clientX>rect.right)) back()
    }
    if(panel==='help'){
      h.textContent='Order help'
      body.append(text('p','Order '+order.ref),text('h3','What should I do next?'))
      const tip:Record<Status,string>={
        pending:'Check the status here. Don’t pay again while a payment is pending.',
        failed:'Check your transaction history. If you see a debit, keep the order reference and contact the seller before trying again.',
        attention:'Keep the order reference for the seller. No extra payment is needed. Any ready items are still available.',
        locked:'Your access is locked. Keep your order reference for support and do not share passwords.',
        preparing:'Your items may arrive at different times. Choose Check status to refresh delivery.',
        partial:'View the ready items now. Choose Check status to refresh the remaining deliveries.',
        ready:'Choose the action beside each ready item to see its instructions. You’ll find links, codes and login details on this page.',
      }
      body.append(text('p',tip[order.status]),text('h3','How do I come back?'),
        text('p','Open My orders from your bag on this device. Clearing browser data removes your order history.'),
        text('h3','Keep your access private'),text('p','Never send anyone a password, verification code or private link.'))
    } else {
      h.textContent='Delivery details'
      release=deliveryDetails(body,order.lines[panel])
    }
    document.body.append(sheet)
    sheet.showModal()
  }
  ref.querySelector('span')!.textContent=order.ref
  ref.setAttribute('aria-label','Copy order reference '+order.ref)
  const copyNotice=node('span','announcement')
  copyNotice.setAttribute('role','status')
  ref.after(copyNotice)
  ref.onclick=async()=>{
    if(copying) return
    copying=true
    let result='Copied'
    try {await navigator.clipboard.writeText(order.ref)} catch {result='Select to copy'}
    copying=false
    if(!dialog.isConnected) return
    copyNotice.textContent=result
    const label=ref.querySelector('span')!
    if(result==='Copied') label.textContent=result
    else {
      const range=document.createRange()
      range.selectNodeContents(label)
      const sel=window.getSelection()
      sel?.removeAllRanges()
      sel?.addRange(range)
      copyNotice.textContent='Select the reference to copy'
    }
    window.clearTimeout(restore)
    restore=window.setTimeout(()=>{
      label.textContent=order.ref
      copyNotice.textContent=''
    },1800)
  }
  const summary=get<HTMLDetailsElement>('.order-summary')
  summary.ontoggle=()=>{
    if(summary.open && summary.getBoundingClientRect().bottom>dialog.clientHeight) {
      summary.scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
    }
  }
  get('.order-date').textContent=dateLabel(order.created)
  get('.receipt-network').textContent=methodLabel(order.network)
  get('.orders-link').onclick=back
  get('.shopping-link').onclick=shop
  get('.bag-back').setAttribute('aria-label','Back to my orders')
  get('.bag-help').onclick=()=>show('help')
  get('.bag-back').onclick=back
  dialog.oncancel=e=>{e.preventDefault();back()}
  draw()
  document.title='Order details · Forma by Satyam'
  document.body.append(dialog)
  document.documentElement.classList.add('viewing-order')
  dialog.showModal()
  // The one celebration on the site. It plays when an order is first confirmed
  // and never again for that order, so a re-entry from history stays still.
  let party:number|undefined
  if (!celebrated.has(order.ref) && ['preparing','partial','ready'].includes(order.status)) {
    celebrated.add(order.ref)
    dialog.setAttribute('data-celebrate','')
    party=window.setTimeout(()=>dialog.removeAttribute('data-celebrate'),1600)
  } else slide(get('.order-layout'), !arrived())
  return {render,close(){
    cancelCheck()
    window.clearTimeout(timer)
    window.clearTimeout(restore)
    window.clearTimeout(party)
    dismiss()
    dialog.close()
    dialog.remove()
    document.documentElement.classList.remove('viewing-order')
    document.title=title
    origin?.focus({preventScroll:true})
  }}
}
