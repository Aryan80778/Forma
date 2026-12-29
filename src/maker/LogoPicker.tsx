import { useState } from 'react'
import { MagnifyingGlass, UploadSimple, X } from '@phosphor-icons/react'
import { Sheet } from '../shared'
import { brands, type Brand } from './logos'

export function LibraryButton({ open }: { open: () => void }) {
  return (
    <button type="button" className="pick-brand" onClick={open} aria-haspopup="dialog">
      <span className="icon-stack" aria-hidden="true">
        {['render', 'replit', 'gemini'].map((id) => (
          <span key={id}>
            <img src={'/marks/' + id + '.svg'} alt="" />
          </span>
        ))}
      </span>
      Logo library
    </button>
  )
}
export function LogoPicker({
  close,
  select,
  upload,
}: {
  close: () => void
  select: (b: Brand) => void
  upload: () => void
}) {
  const [term, setTerm] = useState('')
  const query = term.trim().toLowerCase()
  const picks = brands.filter((b) =>
    [b.name, b.id, b.keywords].some((key) => key?.toLowerCase().includes(query)),
  )
  return (
    <Sheet title="Logo library" kind="brand-list" close={close}>
      <h2 className="sheet-heading">Logo library</h2>
      <div className="find-brand">
        <MagnifyingGlass size={20} />
        <input
          autoComplete="off"
          aria-label="Search logos"
          placeholder={'Search ' + brands.length + ' logos'}
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && picks.length === 1) {
              e.preventDefault()
              select(picks[0])
            }
            if (e.key === 'Escape' && term) {
              e.preventDefault()
              setTerm('')
            }
          }}
        />
        {term && (
          <button type="button" aria-label="Clear logo search" onClick={() => setTerm('')}>
            <X size={18} />
          </button>
        )}
      </div>
      <div className="sheet-content" key={query}>
        <div className="brand-grid">
          {picks.map((b) => (
            <button type="button" key={b.id} onClick={() => select(b)}>
              <img src={'/marks/' + b.id + '.svg'} width={34} height={34} alt="" loading="lazy" />
              <span>{b.name}</span>
            </button>
          ))}
        </div>
        {picks.length === 0 && (
          <p role="status" className="brand-empty">
            No match yet. Upload an image to make your own.
          </p>
        )}
      </div>
      <div className="tool-foot">
        <button type="button" className="upload-instead" onClick={upload}>
          <UploadSimple />
          Upload your own logo
        </button>
      </div>
    </Sheet>
  )
}
