import { fromTemplate, text } from './bag.ts'
import { money, node, total, type Line } from './purchase.ts'
import { slide } from './motion.ts'
import { arrived } from './route.ts'
import './payment.css'

export const networks = {TRC20:'TRON', BEP20:'BNB Smart Chain'} as const
export type Network = keyof typeof networks

// This local confirmation is the only payment boundary. No wallet, address or transfer.
export function paymentView(lines:Line[], network:Network, select:(value:Network)=>void,
    back:()=>void, confirm:()=>void, help:()=>void) {
  const dialog=fromTemplate<HTMLDialogElement>('payment-template')
  const get=<T extends HTMLElement=HTMLElement>(q:string)=>dialog.querySelector<T>(q)!
  const button=get<HTMLButtonElement>('.pay-confirm')
  const fieldset=get<HTMLFieldSetElement>('fieldset')
  const title=document.title
  const amount=total(lines)
  const units=lines.reduce((n,l)=>n+l.count,0)
  const info=get('#payment-info')
  const radios=Array.from(dialog.querySelectorAll<HTMLInputElement>('input'))
  let timer:number|undefined
  let receipt:number|undefined
  let helpDialog:HTMLDialogElement|undefined
  get('.payment-total strong').append(money(amount))
  get('.pay-breakdown summary span').textContent=units+(units===1?' item':' items')
  for(const {item,count} of lines) {
    const row=node('div','pay-line')
    row.append(text('span',item.name+(count>1?' × '+count:'')),money(item.price*count))
    get('.pay-lines').append(row)
  }
  function choose(value:Network) {
    select(value)
    for(const input of radios) input.checked=input.value===value
  }
  for(const input of radios) input.onchange=()=>choose(input.value as Network)
  choose(network)
  button.textContent='Pay '+(amount/100).toFixed(2)+' USDT'
  button.onclick=()=>{
    if(timer!==undefined || helpDialog) return
    button.setAttribute('aria-disabled','true')
    button.setAttribute('aria-busy','true')
    button.textContent='Confirming payment…'
    fieldset.disabled=true
    get<HTMLButtonElement>('.bag-help').disabled=true
    info.textContent='Simulating confirmation…'
    timer=window.setTimeout(()=>{
      // The button becomes its own receipt, then the order opens. Taps stay ignored.
      button.removeAttribute('aria-busy')
      button.setAttribute('data-paid','true')
      button.textContent='Paid'
      info.textContent='Payment confirmed.'
      receipt=window.setTimeout(confirm,380)
    },700)
  }
  get('.bag-back').setAttribute('aria-label','Back to checkout')
  get('.bag-back').onclick=back
  get('.bag-help').onclick=help
  dialog.oncancel=e=>{e.preventDefault();back()}
  document.title='Payment · Forma by Satyam'
  document.body.append(dialog)
  dialog.showModal()
  slide(get('.pay-layout'), !arrived())
  get('h1').focus({preventScroll:true})
  function toggleHelp(open:boolean) {
    if(!open) {
      helpDialog?.close()
      helpDialog?.remove()
      helpDialog=undefined
      return
    }
    if(helpDialog) return
    const sheet=fromTemplate<HTMLDialogElement>('panel-template')
    helpDialog=sheet
    sheet.querySelector('h2')!.textContent='Payment help'
    sheet.querySelector('.panel-content')!.append(
      text('h3','Which network should I choose?'),
      text('p','The network must match the one used by your wallet. TRC20 runs on TRON and BEP20 runs on BNB Smart Chain.'),
      text('h3','Will I be charged?'),
      text('p','Payments are simulated. There is no wallet connection or transfer. Never share a recovery phrase or private key.'),
      text('h3','Where is my purchase?'),
      text('p','After confirmation, open My orders in your bag to find your items on this device.'))
    sheet.querySelector('.panel-done')!.textContent='Got it'
    sheet.querySelectorAll('button').forEach(b=>b.onclick=back)
    sheet.oncancel=e=>{e.preventDefault();back()}
    sheet.onclick=e=>{
      const box=sheet.getBoundingClientRect()
      if(e.target===sheet && (e.clientY<box.top || e.clientY>box.bottom || e.clientX<box.left || e.clientX>box.right)) back()
    }
    document.body.append(sheet)
    sheet.showModal()
  }
  return {toggleHelp,close(){
    window.clearTimeout(timer)
    window.clearTimeout(receipt)
    toggleHelp(false)
    dialog.close()
    dialog.remove()
    document.title=title
  }}
}
