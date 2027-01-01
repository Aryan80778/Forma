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
          <a className="find" href="/?show=search" aria-label="Search"><Icon name="search" /></a>
          <a className="saved" href="/?show=saved" aria-label="Saved subscriptions"><Icon name="heart" /><span>Saved</span></a>
          <a className="bag" href="/#bag" aria-label="Bag"><Icon name="tote" /><span>Bag</span><b hidden /></a>
        </div>
        <form className="search" role="search" action="/" method="get">
          <Icon name="search" />
          <input name="q" type="search" placeholder="Search apps and tools" aria-label="Search apps and tools" autoComplete="off" enterKeyHint="search" required />
        </form>
      </div>
    </header>
  )
}

export function TabBar({ page }: { page: PageName }) {
  const tabs: [string, IconName, string, string?][] = [
    ['Shop', 'store', '/', 'home'],
    ['Orders', 'receipt', '/?show=orders'],
    ['Help', 'help', '/help/', 'help'],
  ]
  return (
    <nav className="tabs" aria-label="Main">
      {tabs.map(([label, icon, href, name]) => (
        <a
          key={label}
          href={href}
          aria-current={name === page ? 'page' : undefined}
          data-show={label === 'Orders' ? 'orders' : label === 'Shop' ? 'all' : undefined}
        >
          <Icon name={icon} />
          <span>{label}</span>
        </a>
      ))}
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
