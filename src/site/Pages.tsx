import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { Footer, PageHeader, TabBar, UtilityBar, type PageName } from './Chrome.tsx'
import { Answers, Art, Guide, help } from './Sections.tsx'

function Intro({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="intro">
      <Art className="intro-art" />
      <div className="wrap">
        <h1>{title}</h1>
        <p>{children}</p>
      </div>
    </div>
  )
}

function Help() {
  return (
    <>
      <Intro title="Help">Answers about paying, getting access and using your plans.</Intro>
      <main className="wrap">
        <div className="help-layout">
          <nav className="chips" aria-label="Help topics">
            {help.map(({ id, title }) => <a key={id} href={'#' + id}>{title}</a>)}
          </nav>
          <div>
            {help.map(({ id, title, answers }) => (
              <section key={id} id={id} className="help-group" aria-labelledby={id + '-title'}>
                <h2 id={id + '-title'}>{title}</h2>
                <Answers answers={answers} />
              </section>
            ))}
          </div>
        </div>
        <Guide />
      </main>
    </>
  )
}

function Missing() {
  return (
    <>
      <Intro title="This page isn’t here">The link may be old or mistyped. Your bag and orders are safe.</Intro>
      <main className="wrap">
        <p className="page-action"><a className="solid-link" href="/">Browse subscriptions</a></p>
      </main>
    </>
  )
}

const pages: Record<Exclude<PageName, 'home'>, () => React.JSX.Element> = {
  help: Help,
  missing: Missing,
}

export function renderPage(template: string) {
  return template.replace(/<!--forma:([\w-]+)-->/, (_, name: string) => {
    const Content = pages[name as keyof typeof pages]
    if (!Content) throw new Error('Unknown page ' + name)
    const page = name as PageName
    return renderToStaticMarkup(
      <>
        <UtilityBar page={page} />
        <PageHeader />
        <Content />
        <Footer />
        <TabBar page={page} />
      </>,
    )
  })
}
