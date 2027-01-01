import React from 'react'
import { Icon } from '../home/ui.tsx'
import { activation, detailFor, objectIcon, subscriptions } from '../home/selection.ts'
import type { Delivery, StoreOffer } from '../home/offers.ts'

const offer = (id: string) => subscriptions.find(item => item.id === id)!

export function Art({ className, eager = false, sizes = '(min-width: 768px) 60vw, 100vw' }: { className: string; eager?: boolean; sizes?: string }) {
  return (
    <img
      className={className}
      src="/home/signature/hero.webp"
      srcSet="/home/signature/hero-small.webp 832w, /home/signature/hero.webp 1248w"
      sizes={sizes}
      alt=""
      width="1248"
      height="832"
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={eager ? 'high' : 'auto'}
    />
  )
}

// One thin band of brand and one promise. The store's products start right below it.
export function Hero() {
  return (
    <section className="hero" aria-labelledby="hero-title">
      <Art className="hero-art" eager sizes="(min-width: 768px) 30vw, 44vw" />
      <div className="wrap">
        <h2 id="hero-title">Apps you love. The price you see.</h2>
        <p>Pay once in USDT.</p>
      </div>
    </section>
  )
}

export function Thumb({ item }: { item: StoreOffer }) {
  const artwork = '/home/enamel/' + item.artwork
  return (
    <span className="thumb" aria-hidden="true">
      <img src={item.id === 'replit-core' ? '/home/enamel/claude.webp' : artwork + '.webp'} alt="" width="1536" height="960" loading="lazy" />
      <img src={artwork + '.svg'} alt="" width="1536" height="960" loading="lazy" />
    </span>
  )
}

export const Tron = () => (
  <svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="20" fill="#eb3345"/><path d="m8.7 8.9 19.5 3.6 4 4.3-13 15.6L8.7 8.9l13.1 11.5-2.6 12m2.6-12 10.4-3.6-4.1-4.3-6.3 7.9" stroke="white" strokeLinejoin="round" strokeWidth="1.45" fill="none"/></svg>
)
export const Bnb = () => (
  <svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="20" fill="#f4bb12"/><path fill="white" d="m20 6 8 8-3 3-5-5-5 5-3-3Zm0 28-8-8 3-3 5 5 5-5 3 3ZM6 20l4-4 4 4-4 4Zm10 0 4-4 4 4-4 4Zm10 0 4-4 4 4-4 4Z"/></svg>
)

export function Steps() {
  const plan = offer('chatgpt-plus')
  return (
    <section className="section steps" aria-labelledby="steps-title">
      <h2 id="steps-title">How it works</h2>
      <ol>
        <li>
          <div className="specimen" aria-hidden="true">
            <div className="slip">
              <Thumb item={plan} />
              <span><b>{plan.name}</b><small>{plan.validity}</small></span>
              <span className="slip-price"><b>{detailFor(plan).amount}</b> USDT</span>
            </div>
          </div>
          <h3>Choose a plan</h3>
          <p>Check the period, access type and delivery time, then add it to your bag.</p>
        </li>
        <li>
          <div className="specimen" aria-hidden="true">
            <div className="slip chosen"><Tron /><span><b>TRON</b><small>TRC20</small></span><i /></div>
            <div className="slip"><Bnb /><span><b>BNB Smart Chain</b><small>BEP20</small></span><i /></div>
          </div>
          <h3>Pay in USDT</h3>
          <p>Pick the network your wallet uses. The checkout total matches your bag.</p>
        </li>
        <li>
          <div className="specimen" aria-hidden="true">
            <div className="slip">
              <img src={objectIcon('link')} alt="" width="40" height="40" loading="lazy" />
              <span><b>Activation link</b><small className="masked">•••••••••••••</small></span>
              <span className="slip-ready"><Icon name="check" />Ready</span>
            </div>
          </div>
          <h3>Open your access</h3>
          <p>Links, codes and logins arrive in My orders and stay hidden until you reveal them.</p>
        </li>
      </ol>
    </section>
  )
}

export function Guide() {
  return (
    <section className="section guide" aria-labelledby="guide-title">
      <h2 id="guide-title">How you get access</h2>
      <dl className="methods">
        {Object.entries(activation).map(([label, info]) => {
          const starts = subscriptions.find(item => item.delivery === (label as Delivery))?.starts
          return (
            <div key={label}>
              <dt><img src={objectIcon(info.art)} alt="" width="52" height="52" loading="lazy" />{label}</dt>
              <dd>{info.text}</dd>
              {starts && <dd className="starts">{starts}</dd>}
            </div>
          )
        })}
      </dl>
    </section>
  )
}

export function Promises() {
  return (
    <section className="section promises" aria-labelledby="promises-title">
      <h2 id="promises-title">Clear before you pay</h2>
      <dl>
        <div>
          <dt><Icon name="receipt" />The price is the full price</dt>
          <dd>One USDT total covers the whole period shown on the card.</dd>
        </div>
        <div>
          <dt><Icon name="lock" />Your access stays hidden</dt>
          <dd>Links, codes and logins wait in My orders until you choose to reveal them.</dd>
        </div>
        <div>
          <dt><Icon name="shield" />Your passwords stay yours</dt>
          <dd>Forma never asks for your own account password or an OTP.</dd>
        </div>
      </dl>
    </section>
  )
}

type Answer = [question: string, answer: string]
export const help: { id: string; title: string; answers: Answer[] }[] = [
  {
    id: 'payment',
    title: 'Payment',
    answers: [
      ['Which networks can I pay on?', 'USDT on TRON (TRC20) or BNB Smart Chain (BEP20). Choose the one your wallet uses.'],
      ['Will I be charged right now?', 'No. Payments are simulated for now, so no funds move.'],
      ['What does the price cover?', 'The full period shown next to the plan. The total you see on the card is the total at checkout.'],
      ['Can I change my order before paying?', 'Yes. Choose Edit bag at checkout to remove a plan or change its quantity.'],
    ],
  },
  {
    id: 'access',
    title: 'Access',
    answers: [
      ['Where do I find my access?', 'In My orders. Your links, codes and logins appear there when they are ready.'],
      ['How long does delivery take?', 'Most plans are instant. Some, including team invites, take up to 1 hour. Each plan lists its delivery time in the details.'],
      ['Why is my link or code hidden?', 'To keep it private. Reveal it when you need it. It hides again when you leave the page or stop using it for a while.'],
      ['Will Forma ask for my password?', 'No. Forma never asks for your own account password or an OTP. Plans with a login come with a separate account.'],
    ],
  },
  {
    id: 'plans',
    title: 'Plans',
    answers: [
      ['When does my plan start?', 'Activation links start the plan when you activate. Redeem codes and links start it when you redeem, and team invites when you accept. Plans with a login start when the login is issued.'],
      ['Does a higher quantity extend my plan?', 'No. Each unit is a separate subscription for the period shown.'],
      ['Why can I only add one of some plans?', 'Each plan has its own limit, based on stock and how it is delivered.'],
      ['Do any plans have conditions?', 'Some do, such as a required account region. Conditions appear in the plan details before you add it.'],
    ],
  },
  {
    id: 'device',
    title: 'Your device',
    answers: [
      ['Where are my orders kept?', 'In this browser, along with your bag and saved list. Clearing your browser data removes them.'],
      ['Can I see my orders on another device?', 'No. Open Forma in the browser you ordered with.'],
    ],
  },
]

export function Answers({ answers }: { answers: Answer[] }) {
  return (
    <div className="answers">
      {answers.map(([question, answer]) => (
        <details key={question}>
          <summary>{question}<Icon name="expand" /></summary>
          <p>{answer}</p>
        </details>
      ))}
    </div>
  )
}

const common = [
  'Will I be charged right now?', 'How long does delivery take?', 'When does my plan start?',
  'Can I change my order before paying?', 'Where are my orders kept?',
]
export function Questions() {
  const all = help.flatMap(group => group.answers)
  return (
    <section className="section questions" aria-labelledby="questions-title">
      <div className="section-head">
        <h2 id="questions-title">Good to know</h2>
        <a className="text-link" href="/help/">All questions <Icon name="next" /></a>
      </div>
      <Answers answers={common.map(question => all.find(([text]) => text === question)!)} />
    </section>
  )
}
