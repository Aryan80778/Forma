import React from 'react'
import { categories } from '../catalog.ts'
import { help } from './Sections.tsx'
import { Icon, Wordmark, type IconName } from '../home/ui.tsx'

export type PageName = 'home' | 'help' | 'missing'

// On the storefront these links are handled in place. Elsewhere they load it and then open the same view.
function ShowLink({ view, className, children }: { view: string; className?: string; children: React.ReactNode }) {
  return <a href={'/?show=' + encodeURIComponent(view)} data-show={view} className={className}>{children}</a>
}

export function UtilityBar({ page }: { page: PageName }) {
  return (
    <div className="utility">
      <div className="wrap">
        <p>Forma never asks for your own password or an OTP</p>
        <nav aria-label="Pages">
          <ShowLink view="orders">My orders</ShowLink>
          {/* One inline box: the bar lays links out as flex items, which drop loose spaces. */}
          <ShowLink view="wallet"><span>Wallet <span data-wallet-amount>—</span> USDT</span></ShowLink>
          <a href="/help/" aria-current={page === 'help' ? 'page' : undefined}>Help</a>
        </nav>
      </div>
    </div>
  )
}

export function PageHeader() {
  return (
    <header className="sky page-sky">
      <div className="wrap masthead">
        <Wordmark as="link" />
        <div className="tools">
          <a className="saved" href="/?show=saved" aria-label="Saved subscriptions"><Icon name="heart" /><span>Saved</span></a>
          <a className="bag" href="/#bag" aria-label="Bag"><Icon name="tote" /><span>Bag</span><b data-bag-count hidden /></a>
        </div>
        <form className="search" role="search" action="/" method="get">
          <Icon name="search" />
          <input name="q" type="search" placeholder="Search apps and tools" aria-label="Search apps and tools" autoComplete="off" enterKeyHint="search" required />
        </form>
      </div>
    </header>
  )
}

// The phone's three destinations. Saved sits in the header beside search; Help
// stays in the footer and inside checkout.
export function TabBar({ page }: { page: PageName }) {
  const tabs: [label: string, icon: IconName, view: string, name?: string][] = [
    ['Shop', 'store', 'all', 'home'],
    ['Orders', 'receipt', 'orders'],
    ['Wallet', 'wallet', 'wallet'],
  ] 
  return (
    <nav className="tabs" aria-label="Main">
      {tabs.map(([label, icon, view, name]) => (
        <a
          key={label}
          href={view === 'all' ? '/' : '/?show=' + view}
          data-show={view}
          aria-current={name === page ? 'page' : undefined}
        >
          <Icon name={icon} />
          <span>{label}</span>
        </a>
      ))}
      <a className="tab-bag" href="/?show=bag" data-show="bag" aria-label="Bag">
        <Icon name="tote" />
        <span>Bag</span>
        <b data-bag-count hidden />
      </a>
    </nav>
  )
}

export function Footer() {
  return (
    <footer>
      <div className="wrap foot">
        <div className="foot-brand">
          <Wordmark />
          <p className="note">AI and software subscriptions, paid in USDT.</p>
        </div>
        <nav className="foot-links" aria-label="Footer">
          <div>
            <h2>Shop</h2>
            {categories.map(name => (
              <ShowLink key={name} view={name.toLowerCase()}>{name === 'All' ? 'All subscriptions' : name}</ShowLink>
            ))}
          </div>
          <div>
            <h2>Your Forma</h2>
            <ShowLink view="orders">My orders</ShowLink>
            <ShowLink view="saved">Saved</ShowLink>
            <ShowLink view="bag">Bag</ShowLink>
          </div>
          <div>
            <h2>Help</h2>
            {help.map(({ id, title }) => <a key={id} href={'/help/#' + id}>{title}</a>)}
          </div>
        </nav>
        <p className="legal">Product names and logos belong to their owners.</p>
      </div>
    </footer>
  )
}
