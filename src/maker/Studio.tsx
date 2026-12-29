import { useEffect, useState, useRef } from 'react'
import type { FormEvent } from 'react'
import {
  Check,
  CaretDown,
  DownloadSimple,
  Images,
  PencilSimple,
  Plus,
  Storefront,
  Trash,
  UploadSimple,
  SlidersHorizontal,
  PaintBucket,
  Copy,
  DeviceMobile,
} from '@phosphor-icons/react'
import { catalog, categories } from '../catalog'
import type { Offer } from '../catalog'
import { Sheet, Wordmark } from '../shared'
import { CardV2, finishes } from '../v2'
import { useLibrary, readDrafts, writeDraft } from './library'
import type { Draft } from './library'
import { logoFile, sampleLogo } from './compose'
import { scanLogo } from './isolate'
import { brandById, type Brand } from './logos'
import { startingPoint, useArtwork, type Source, type Controls } from './artwork'
import { LogoPicker, LibraryButton } from './LogoPicker'
import { ArtTools, Feedback, Slider } from './ArtTools'
import { backup, restore, deliveryMethods, timeOptions } from './files'
import './studio.css'
import './controls.css'

const presetKeys = Object.keys(finishes) as (keyof typeof finishes)[]
const blank: Offer = { ...catalog[0], name: '', price: 0, description: '', id: '', logo: 'openai' }
const editId = new URLSearchParams(location.search).get('edit')
const labelError = (problem: unknown) =>
  problem instanceof Error && !(problem instanceof DOMException)
    ? problem.message
    : 'Could not read this image. Try a PNG or SVG.'
const slug = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'forma'
const currency = (value: string) =>
  /^\d{1,4}([.,]\d{0,2})?$/.test(value) ? Math.round(Number(value.replace(',', '.')) * 100) : 0

function exportFile(offer: Offer) {
  const a = document.createElement('a')
  a.href = offer.cover!
  a.download = slug(offer.name) + '-art.' + (a.href.startsWith('data:image/webp') ? 'webp' : 'png')
  a.click()
}

function Choice<T extends string>({
  label,
  values,
  value,
  pick,
}: {
  label: string
  values: readonly T[]
  value: T
  pick: (next: T) => void
}) {
  return (
    <fieldset className="choice">
      <legend>{label}</legend>
      {values.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={value === option}
          onClick={() => pick(option)}
        >
          {option}
        </button>
      ))}
    </fieldset>
  )
}

export function Studio() {
  const [library, setLibrary] = useLibrary(true)
  const [drawer, setDrawer] = useState(false)
  const [erase, setErase] = useState('')
  const [offer, setOffer] = useState<Offer>(blank)
  const [amount, setAmount] = useState('')
  const [source, setSource] = useState<Source>()
  const [controls, setControls] = useState<Controls>({
    placement: { view: 'full', paper: 'keep', x: 0, y: 0, surface: 'Raised' },
    scale: 100,
    finish: 'plus',
  })
  const [brandsOpen, setBrandsOpen] = useState(false)
  const [initial, setInitial] = useState<Controls>()
  const [reading, setReading] = useState(true)
  const [error, setError] = useState('')
  const [working, setWorking] = useState(false)
  const [uploaded, setUploaded] = useState(false)
  const [message, setMessage] = useState('')
  const [opened, setOpened] = useState(false)
  const product = useRef<HTMLInputElement>(null)
  const priceBox = useRef<HTMLInputElement>(null)
  const validity = useRef<HTMLInputElement>(null)
  const importer = useRef<HTMLInputElement>(null)
  const picker = useRef<HTMLInputElement>(null)
  const loadSeq = useRef(0)
  const guess = useRef('')
  const art = useArtwork(source, controls)
  const { key, mark } = art
  const { placement, scale, finish } = controls
  const scan = source?.scan
  const selected =
    scan?.builtin ||
    (placement.view === 'clean' || placement.view === 'icon' ? scan?.match : undefined)
  const name = offer.name.trim()
  const price = currency(amount)
  const ready = art.ready && !reading && !error
  const current = {
    ...offer,
    name: name || (uploaded ? 'Your product' : 'ChatGPT Plus'),
    price: price || 1990,
    validity: offer.validity.trim() || '30 days',
    artwork: key,
    cover: art.src,
  }
  const apply = (patch: Partial<Offer>) => {
    setOffer((old) => ({ ...old, ...patch }))
    setMessage('')
  }
  const visibleSource =
    placement.view === 'clean'
      ? 'Library match'
      : placement.view === 'icon'
        ? 'Icon from upload'
        : placement.view === 'crop'
          ? mark?.enhanced
            ? 'Smoothed crop'
            : 'Custom crop'
          : scan?.builtin
            ? 'Library icon'
            : placement.paper === 'keep'
              ? 'Full image'
              : 'Background removed'
  const sourceLabel =
    selected?.name ||
    (placement.view === 'crop'
      ? 'Your selection'
      : placement.view === 'icon'
        ? 'Isolated symbol'
        : 'Your logo')
  const lightTile = !['spotify', 'figma'].includes(key)
  const needsContrast =
    mark && ((lightTile && mark.brightness > 229) || (!lightTile && mark.brightness < 53))
  const edit = () => {
    if (source) setInitial(controls)
  }

  async function choose(input: {
    file?: File
    brand?: Brand
    draft?: Draft
    copy?: boolean
    demo?: boolean
    quick?: boolean
  }) {
    const { file, brand, draft, copy, demo, quick } = input
    const serial = ++loadSeq.current
    setDrawer(false)
    setBrandsOpen(false)
    setErase('')
    setError('')
    setMessage('')
    setReading(true)
    const builtin = draft ? brandById(draft.builtin) : brand
    try {
      const original =
        draft?.original || (file ? await logoFile(file) : await sampleLogo(builtin!.id))
      const scan = await scanLogo(original, builtin)
      if (serial !== loadSeq.current) return
      const legacy = draft && !draft.placement ? draft.item.cover : undefined
      setSource({ scan, original, legacy })
      setControls(startingPoint(scan, draft))
      setUploaded(!demo)
      const detected = builtin || scan.match
      if (draft) {
        setOffer({ ...draft.item, id: copy ? '' : draft.item.id })
        setAmount((draft.item.price / 100).toFixed(2))
        setOpened(false)
        guess.current = ''
        history.replaceState(
          null,
          '',
          copy ? '/studio/' : '/studio/?edit=' + encodeURIComponent(draft.item.id),
        )
        window.scrollTo({ top: 0, behavior: 'instant' })
      } else if (!demo) {
        const fallback =
          file?.name
            .replace(/\.[^.]+$/, '')
            .replace(/[-_]+/g, ' ')
            .replace(/\b(logo|icon|transparent|png|svg)\b/gi, '')
            .replace(/\s+/g, ' ')
            .trim() || ''
        const title =
          detected?.name ||
          (/^([0-9]+|image|download|img|screenshot)/i.test(fallback)
            ? ''
            : (fallback.charAt(0).toUpperCase() + fallback.slice(1)).slice(0, 45))
        const old = guess.current
        setOffer((prev) => {
          if (prev.id || (prev.name.trim() && prev.name.trim() !== old)) return prev
          return { ...prev, name: title, category: detected?.category || prev.category }
        })
        guess.current = title
        if (quick)
          setAmount(builtin?.id === 'render' ? '16.90' : builtin?.id === 'replit' ? '19.90' : '')
      }
    } catch (e) {
      if (serial === loadSeq.current) setError(labelError(e))
    } finally {
      if (serial === loadSeq.current) setReading(false)
    }
  }
  const loadDraft = (draft: Draft, copy = false) => choose({ draft, copy })
  const upload = (file: File) => choose({ file })

  useEffect(() => {
    const serial = ++loadSeq.current
    async function start() {
      if (editId) {
        const draft = (await readDrafts().catch(() => [])).find((row) => row.item.id === editId)
        if (serial !== loadSeq.current) return
        if (draft) {
          await loadDraft(draft)
          return
        }
      }
      const preset = brandById(new URLSearchParams(location.search).get('logo'))
      const preparing = choose({
        brand: preset || brandById('openai'),
        demo: !preset,
        quick: !!preset,
      })
      if (!editId && !preset && new URLSearchParams(location.search).has('cards')) {
        setDrawer(true)
        history.replaceState(null, '', '/studio/')
      }
      await preparing
      if (editId && loadSeq.current === serial + 1)
        setError('This card is unavailable in this browser. You can create another one.')
    }
    void start()
    return () => {
      ++loadSeq.current
    }
  }, [])
  function saveIcon() {
    if (!mark) return
    const link = document.createElement('a')
    link.download = slug(name || selected?.name || 'forma') + '-icon.png'
    link.href = mark.image.toDataURL('image/png')
    link.click()
  }

  async function save(e: FormEvent) {
    e.preventDefault()
    setMessage('')
    if (!ready || !source || working) return
    if (!name) {
      setMessage('Give the subscription a name.')
      product.current?.focus()
      return
    }
    if (price < 1) {
      setMessage('Enter a price from 0.01 to 9999.99 USDT.')
      priceBox.current?.focus()
      return
    }
    if (!offer.validity.trim()) {
      setMessage('Enter the validity, such as 30 days.')
      validity.current?.focus()
      return
    }
    setWorking(true)
    try {
      const item = {
        ...current,
        logo: uploaded ? 'custom' : 'openai',
        id: offer.id || 'custom-' + crypto.randomUUID(),
        description:
          offer.description.trim() || name + ' subscription for ' + current.validity + '.',
      }
      await writeDraft({
        item,
        original: source.original,
        cut: placement.paper !== 'keep',
        placement,
        builtin: scan?.builtin?.id,
        autoFinish: !finish,
        scale,
        stamp: Date.now(),
      })
      window.location.assign('/forma-v2/')
    } catch {
      setMessage('The browser could not save this card. Download your artwork to keep it.')
      setWorking(false)
    }
  }
  async function importFile(file: File) {
    try {
      const card = await restore(file)
      loadDraft(card, true)
    } catch {
      setDrawer(false)
      setError('Choose an editable JSON file exported from My cards.')
    }
  }
  async function remove(id: string) {
    if (erase !== id) {
      setErase(id)
      return
    }
    try {
      await writeDraft(id)
      setLibrary((list) => list.filter((row) => row.item.id !== id))
      setErase('')
      if (id === offer.id) window.location.replace('/studio/')
    } catch {
      setError('Could not remove that card. Please try again.')
      setDrawer(false)
    }
  }
  return (
    <>
      <header className="editor-head">
        <div className="wrap head">
          <a href="/forma-v2/">
            <Wordmark />
          </a>
          <a className="shop-link" href="/forma-v2/">
            <Storefront />
            Store
          </a>
        </div>
      </header>
      <main className="wrap maker">
        <div className="maker-title">
          <h1>Card Studio</h1>
          <button
            type="button"
            className="library-button"
            onClick={() => {
              setDrawer(true)
              setErase('')
            }}
          >
            <Images />
            My cards{library.length > 0 && <span>{library.length}</span>}
          </button>
        </div>
        <form noValidate onSubmit={save}>
          <div className="make-art">
            <div className="preview-line">
              <div
                className="preview-card"
                aria-label="Card preview"
                aria-busy={reading || !art.ready}
              >
                <CardV2 item={{ ...current, artwork: art.src ? key : 'plus' }}>
                  {!initial && !reading && <Feedback art={art} controls={controls} />}
                </CardV2>
                <button
                  type="button"
                  className="inspect-logo"
                  aria-label="Enlarge and adjust artwork"
                  disabled={!source || reading}
                  onClick={edit}
                />
              </div>
              <div className="upload-actions">
                <input
                  ref={picker}
                  type="file"
                  hidden
                  accept=".png,.webp,.jpg,.jpeg,.svg,image/png,image/jpeg,image/svg+xml,image/webp"
                  onChange={(e) => {
                    const f = e.currentTarget.files?.[0]
                    if (f) void upload(f)
                    e.currentTarget.value = ''
                  }}
                />
                <LibraryButton open={() => setBrandsOpen(true)} />
                <button
                  type="button"
                  className="choose-logo"
                  onClick={() => picker.current?.click()}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault()
                    const f = e.dataTransfer.files[0]
                    if (f) void upload(f)
                  }}
                >
                  <UploadSimple weight="bold" />
                  {uploaded && !scan?.builtin ? 'Change logo' : 'Upload logo'}
                </button>
                <button
                  type="button"
                  className="download-art"
                  disabled={!ready}
                  onClick={() => exportFile(current)}
                >
                  <DownloadSimple weight="bold" />
                  Save image
                </button>
              </div>
            </div>
            <div className="current-logo">
              <div className={'logo-mini' + (mark && mark.brightness > 212 ? ' inverse' : '')}>
                {art.thumbnail && <img alt="" src={art.thumbnail} />}
              </div>
              <div role="status">
                <strong>{reading ? 'Preparing logo…' : sourceLabel}</strong>
                <span>{reading ? 'On this device' : visibleSource}</span>
              </div>
              <button
                className="adjust"
                type="button"
                disabled={reading || !source}
                aria-haspopup="dialog"
                onClick={edit}
              >
                <SlidersHorizontal />
                Edit logo
              </button>
            </div>
            {(error || art.error) && (
              <p className="art-error" role="alert">
                {error || art.error}
                {error && source && (
                  <button type="button" onClick={() => setError('')}>
                    Keep previous
                  </button>
                )}
              </p>
            )}
            {source?.legacy && (
              <p className="legacy-info">
                <Check /> Preview only. Your saved card stays the same until you update it.
              </p>
            )}
            {mark?.small && !mark.enhanced && !error && (
              <p className="hint">
                Small image. Try a library icon or a larger file for sharper edges.
              </p>
            )}
            <div className="finish-title">
              <h2>{finishes[key as keyof typeof finishes][0]}</h2>
              <button
                type="button"
                aria-pressed={!finish}
                onClick={() => setControls({ ...controls, finish: null })}
              >
                {finish ? <PaintBucket /> : <Check weight="bold" />} Auto match
              </button>
            </div>
            <div className="finishes" role="group" aria-label="Card finishes">
              {presetKeys.map((f) => (
                <button
                  key={f}
                  title={finishes[f][0]}
                  type="button"
                  aria-label={finishes[f][0]}
                  aria-pressed={f === key}
                  onClick={() => setControls({ ...controls, finish: f })}
                >
                  <span
                    style={{
                      backgroundImage: 'url(/bases/' + f + '.webp)',
                      backgroundColor: finishes[f][1],
                    }}
                  >
                    {f === key && <Check weight="bold" />}
                  </span>
                </button>
              ))}
            </div>
            {needsContrast && (
              <button
                className="contrast-advice"
                type="button"
                onClick={() => setControls({ ...controls, finish: lightTile ? 'figma' : 'cursor' })}
              >
                Improve contrast with {lightTile ? 'Rose folds' : 'Silver wave'}
              </button>
            )}
            <Slider
              label="Logo size"
              id="scale"
              value={scale}
              set={(scale) => setControls({ ...controls, scale })}
            />
          </div>
          <div className="make-info">
            <h2>Subscription</h2>
            <label className="field">
              Product name
              <input
                ref={product}
                autoComplete="off"
                placeholder="e.g. Pixel Pro"
                maxLength={45}
                value={offer.name}
                onChange={(e) => apply({ name: e.target.value })}
              />
            </label>
            <div className="two-fields">
              <label className="field">
                Price in USDT
                <input
                  ref={priceBox}
                  inputMode="decimal"
                  value={amount}
                  maxLength={7}
                  placeholder="19.90"
                  onChange={(e) => {
                    setAmount(e.target.value)
                    setMessage('')
                  }}
                />
              </label>
              <label className="field">
                Validity
                <input
                  ref={validity}
                  maxLength={24}
                  placeholder="30 days"
                  value={offer.validity}
                  onChange={(e) => apply({ validity: e.target.value })}
                />
              </label>
            </div>
            <button
              className="more"
              aria-expanded={opened}
              type="button"
              onClick={() => setOpened(!opened)}
            >
              <SlidersHorizontal />
              More details
              <CaretDown />
            </button>
            {opened && (
              <div className="extras">
                <Choice
                  label="Category"
                  values={categories.slice(1) as Offer['category'][]}
                  value={offer.category}
                  pick={(category) => apply({ category })}
                />
                <label className="field">
                  Description
                  <textarea
                    maxLength={250}
                    value={offer.description}
                    placeholder="What does this offer include?"
                    onChange={(e) => apply({ description: e.target.value })}
                  />
                </label>
                <Choice
                  label="Delivery"
                  values={deliveryMethods}
                  value={offer.delivery}
                  pick={(delivery) => apply({ delivery })}
                />
                <Choice
                  label="Delivery time"
                  values={timeOptions}
                  value={offer.timing}
                  pick={(timing) => apply({ timing })}
                />
                <Choice
                  label="Availability"
                  values={['In stock', 'Sold out']}
                  value={offer.available ? 'In stock' : 'Sold out'}
                  pick={(value) => apply({ available: value === 'In stock' })}
                />
              </div>
            )}
            <div className="make-submit">
              {message && (
                <p role="alert" className="art-error">
                  {message}
                </p>
              )}
              <button type="submit" className="primary" disabled={!ready || working}>
                {offer.id ? <Check /> : <Plus weight="bold" />}
                {working ? 'Saving…' : offer.id ? 'Update preview' : 'Add to my preview'}
              </button>
              <p>
                <DeviceMobile />
                Only in this browser. Your logo stays on this device.
              </p>
            </div>
          </div>
        </form>
      </main>
      {brandsOpen && (
        <LogoPicker
          close={() => setBrandsOpen(false)}
          select={(brand) => choose({ brand })}
          upload={() => {
            setBrandsOpen(false)
            picker.current?.click()
          }}
        />
      )}
      {initial && source && (
        <ArtTools
          controls={controls}
          update={setControls}
          source={source}
          art={art}
          saveIcon={saveIcon}
          close={() => {
            setControls(initial)
            setInitial(undefined)
          }}
          apply={() => setInitial(undefined)}
        />
      )}
      {drawer && (
        <Sheet title="My cards" kind="library" close={() => setDrawer(false)}>
          <h2 className="sheet-heading">My cards</h2>
          <div className="sheet-content">
            <p className="hint">
              {library.length
                ? 'Tap a card to edit it. Export a copy before clearing your browser data or switching devices.'
                : 'No cards saved here yet. Open the browser where you created them or import a backup.'}
            </p>
            <input
              ref={importer}
              hidden
              type="file"
              accept=".json,application/json"
              onChange={(e) => {
                const f = e.currentTarget.files?.[0]
                if (f) void importFile(f)
                e.currentTarget.value = ''
              }}
            />
            <button
              type="button"
              className="download-art import-card"
              onClick={() => importer.current?.click()}
            >
              <UploadSimple />
              Import card
            </button>
            {library.map((d) => (
              <div className="library-item" key={d.item.id}>
                <button className="open-draft" type="button" onClick={() => loadDraft(d)}>
                  <img src={d.item.cover} alt="" />
                  <span>
                    {d.item.name}
                    <small>
                      {d.item.validity} · {(d.item.price / 100).toFixed(2)} USDT
                    </small>
                  </span>
                  <b>
                    <PencilSimple />
                    Edit
                  </b>
                </button>
                <div className="file-actions">
                  {erase === d.item.id ? (
                    <>
                      <button type="button" onClick={() => setErase('')}>
                        Cancel
                      </button>
                      <button type="button" className="delete" onClick={() => remove(d.item.id)}>
                        Confirm removal
                      </button>
                    </>
                  ) : (
                    <>
                      <button type="button" onClick={() => loadDraft(d, true)}>
                        <Copy />
                        Copy
                      </button>
                      <button type="button" onClick={() => backup(d)}>
                        <DownloadSimple />
                        Export
                      </button>
                      <button type="button" className="delete" onClick={() => remove(d.item.id)}>
                        <Trash />
                        Remove
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
            <a className="primary new-card" href="/studio/">
              <Plus />
              New card
            </a>
          </div>
        </Sheet>
      )}
    </>
  )
}
