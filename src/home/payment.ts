import { fromTemplate, text } from './bag.ts'
import { money, node, total, type Line } from './purchase.ts'
import { slide } from './motion.ts'
import { arrived } from './route.ts'
import type { WalletApi } from './wallet.ts'
import './payment.css'

export const networks = {TRC20:'TRON', BEP20:'BNB Smart Chain'} as const
export type Network = keyof typeof networks
export const WALLET = 'WALLET' as const
export type Method = Network | typeof WALLET
export const methodLabel = (method: Method) => method === WALLET ? 'Wallet balance' : 'USDT · ' + method

// The wallet balance is a payment method beside the two networks. This local
// confirmation is still the only payment boundary. No address and no transfer.
export function paymentView(lines:Line[], method:Method, select:(value:Method)=>void, ref:string,
    back:()=>void, confirm:()=>void, help:()=>void, wallet:WalletApi) {
  const dialog=fromTemplate<HTMLDialogElement>('payment-template')
  const get=<T extends HTMLElement=HTMLElement>(q:string)=>dialog.querySelector<T>(q)!
  const button=get<HTMLButtonElement>('.pay-confirm')
  const fieldset=get<HTMLFieldSetElement>('fieldset')
  const title=document.title
  const amount=total(lines)
  const units=lines.reduce((n,l)=>n+l.count,0)
  const info=get('#payment-info')
  const hint=get('.network-hint')
  const note=get('[data-wallet-note]')
  const radios=Array.from(dialog.querySelectorAll<HTMLInputElement>('input[name=method]'))
  const walletInput=radios.find(input=>input.value===WALLET)!
  let timer:number|undefined
  let receipt:number|undefined
  let helpDialog:HTMLDialogElement|undefined
  let current=method
  get('.payment-total strong').append(money(amount))
  get('.pay-breakdown summary span').textContent=units+(units===1?' item':' items')
  for(const {item,count} of lines) {
    const row=node('div','pay-line')
    row.append(text('span',item.name+(count>1?' × '+count:'')),money(item.price*count))
    get('.pay-lines').append(row)
  }
  function paintWallet() {
    const enough=wallet.canAfford(amount)
    const balance=(wallet.balance/100).toFixed(2)
    walletInput.disabled=!enough
    note.textContent=!wallet.loaded ? 'Checking your balance…'
      : enough ? balance+' USDT available · '+((wallet.balance-amount)/100).toFixed(2)+' left after paying'
      : balance+' USDT · '+((amount-wallet.balance)/100).toFixed(2)+' more needed'
    // A balance that no longer covers the order must never stay selected.
    if(!enough && current===WALLET) choose('TRC20')
  }
  function choose(value:Method) {
    current=value
    select(value)
    for(const input of radios) input.checked=input.value===value
    button.textContent='Pay '+(amount/100).toFixed(2)+' USDT'+(value===WALLET?' from wallet':'')
    hint.textContent=value===WALLET
      ? 'Your Forma balance covers this order. No transfer is needed.'
      : 'Choose the same network as your wallet.'
    info.textContent=value===WALLET
      ? 'Simulated payment · Balance is a frontend demo'
      : 'Simulated payment · No funds will move'
  }
  for(const input of radios) input.onchange=()=>choose(input.value as Method)
  const unsubscribe=wallet.subscribe(paintWallet)
  paintWallet()
  choose(current)
  button.onclick=()=>{
    if(timer!==undefined || helpDialog) return
    button.setAttribute('aria-disabled','true')
    button.setAttribute('aria-busy','true')
    button.textContent=current===WALLET ? 'Paying from wallet…' : 'Confirming payment…'
    fieldset.disabled=true
    get<HTMLButtonElement>('.bag-help').disabled=true
    info.textContent=current===WALLET ? 'Taking the total from your balance…' : 'Simulating confirmation…'
    timer=window.setTimeout(()=>{
      // The button becomes its own receipt, then the order opens. Taps stay ignored.
      const paid=()=>{
        if(!dialog.isConnected) return
        button.removeAttribute('aria-busy')
        button.setAttribute('data-paid','true')
        button.textContent='Paid'
        info.textContent='Payment confirmed.'
        receipt=window.setTimeout(confirm,380)
      }
      if(current!==WALLET) return paid()
      if(!dialog.isConnected) return
      wallet.spend(amount,ref).then(paid,()=>{
        if(!dialog.isConnected) return
        timer=undefined
        button.removeAttribute('aria-busy')
        button.removeAttribute('aria-disabled')
        fieldset.disabled=false
        get<HTMLButtonElement>('.bag-help').disabled=false
        paintWallet()
        info.textContent='Your balance was not charged. Add money in Wallet and try again.'
      })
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
      text('h3','Can I pay from my wallet balance?'),
      text('p','Yes, when your Forma balance covers the total. Choose Wallet balance on the payment screen. If it is short, add money in Wallet first.'),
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
    unsubscribe()
    toggleHelp(false)
    dialog.close()
    dialog.remove()
    document.title=title
  }}
}
