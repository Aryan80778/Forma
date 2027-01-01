import {art,node,type Line} from './purchase.ts'
import {text} from './bag.ts'

// Local display fixtures only. No provider tokens, redeemable links or real accounts.
// A connected version must authorize every reveal on the server.
export function deliveryDetails(body:HTMLElement,line:Line){
  const {item,card,count}=line
  const login=item.delivery==='Email & password'
  const code=item.delivery==='Redeem code'
  const invite=item.delivery==='Team invite'
  const header=node('section','access-header')
  const info=node('section','purchase-info')
  info.append(text('strong',item.name),text('p',item.delivery+' · '+item.validity))
  header.append(art(card),info)
  body.append(header)
  body.append(text('p',login?'These fictional details are for a separate account. Never share your own login or verification code.':
    code?'Enter the code on the provider’s redemption page. This code has no cash value.':
    invite?'Use the invitation with the account you want to join the team with.':
    'Sign in to the account you want to use before opening your link.'))
  const access=node('section','access-fields')
  const notice=node('p','access-notice')
  notice.setAttribute('role','status')
  const footer=node('section','access-privacy')
  const hide=node('button','purchase-link','Hide all')
  const extend=node('button','purchase-link','Keep visible')
  footer.append(hide,extend)
  footer.hidden=true
  extend.hidden=true
  const fields:Array<{mask:()=>void; visible:()=>boolean}>=[]
  let warn:number|undefined
  let timeout:number|undefined
  function stop(){
    window.clearTimeout(warn)
    window.clearTimeout(timeout)
    extend.hidden=true
  }
  function reset(){
    stop()
    fields.forEach(f=>f.mask())
    notice.textContent=''
    footer.hidden=true
  }
  function renew(){
    stop()
    notice.textContent=''
    const revealed=fields.filter(f=>f.visible()).length
    hide.hidden=revealed<2
    footer.hidden=hide.hidden
    if(!revealed) return
    warn=window.setTimeout(()=>{
      footer.hidden=false
      extend.hidden=false
      notice.textContent='Details will hide in 15 seconds.'
    },45000)
    timeout=window.setTimeout(()=>{reset();notice.textContent='Details hidden.'},60000)
  }
  hide.onclick=reset
  extend.onclick=renew
  function field(name:string,example:()=>string){
    const row=node('section','access-row')
    const buttons=node('section','access-buttons')
    const value=node('code','access-value')
    const toggle=node('button','access-toggle')
    const copy=node('button','access-copy','Copy')
    const caption=node('strong','access-name',name)
    const label=name.toLowerCase()
    copy.setAttribute('aria-label','Copy '+label)
    let visible=false
    let generation=0
    function mask(){
      generation++
      visible=false
      value.textContent='•••• •••• ••••'
      value.setAttribute('aria-label','Hidden')
      toggle.textContent='Show'
      toggle.setAttribute('aria-label','Show '+label)
      copy.hidden=true
    }
    mask()
    fields.push({mask,visible:()=>visible})
    toggle.onclick=()=>{
      if(visible) mask()
      else {
        visible=true
        value.removeAttribute('aria-label')
        value.textContent=example()
        toggle.textContent='Hide'
        toggle.setAttribute('aria-label','Hide '+label)
        copy.hidden=false
      }
      renew()
    }
    copy.onclick=async()=>{
      if(!visible) return
      renew()
      const version=++generation
      let result=name+' copied'
      try {await navigator.clipboard.writeText(value.textContent!)}
      catch {result='Couldn’t copy. Select the '+label+' above to copy it manually.'}
      if(visible && version===generation) notice.textContent=result
    }
    buttons.append(toggle,copy)
    row.append(caption,value,buttons)
    access.append(row)
  }
  for(let i=1;i<=count;i++){
    if(count>1) access.append(node('h3','access-unit',(invite?'Seat ':'Item ')+i))
    if(login){
      field('Login email',()=>'workspace'+i+'@example.invalid')
      field('Password',()=>'EXAMPLE-'+i+'-NOT-VALID')
    } else if(code) field('Redeem code',()=>'VOID-FORMA-000'+i)
    else {
      const kind=invite?'invite':item.delivery==='Activation link'?'activate':'redeem'
      field(invite?'Invitation link':item.delivery,()=>'https://forma.invalid/'+kind+'/'+card.dataset.offer+'/'+i)
      if(i===count) access.append(node('p','link-result','Simulated link · No external account will change.'))
    }
  }
  body.append(access,notice,footer)
  if(item.starts) body.append(node('p','access-start',item.validity+' · '+item.starts))
  if(fields.length){
    document.addEventListener('visibilitychange',reset)
    window.addEventListener('pagehide',reset)
    window.addEventListener('blur',reset)
  }
  return ()=>{
    reset()
    document.removeEventListener('visibilitychange',reset)
    window.removeEventListener('pagehide',reset)
    window.removeEventListener('blur',reset)
  }
}
