import { useLayoutEffect, useRef, useState } from 'react'
import {
  ArrowCounterClockwise,
  Check,
  DownloadSimple,
  CaretDown,
  ArrowsOutCardinal,
} from '@phosphor-icons/react'
import { Sheet } from '../shared'
import { CropBox, initialCrop } from './CropBox'
import type { Controls, Source, useArtwork } from './artwork'
import type { Placement } from './isolate'
import { automatic, initialSize } from './isolate'
import { drawFeedback } from './compose'

export function Feedback({
  art,
  controls,
}: {
  art: ReturnType<typeof useArtwork>
  controls: Controls
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const { placement, scale } = controls
  const { mark, key, ready } = art
  useLayoutEffect(() => {
    if (ready || !mark || !canvas.current) return
    let alive = true
    const target = canvas.current
    const frame = requestAnimationFrame(() => {
      void drawFeedback(
        target,
        key,
        mark.image,
        scale,
        placement,
        placement.surface,
        () => alive,
      ).catch(() => {})
    })
    return () => {
      alive = false
      cancelAnimationFrame(frame)
    }
  }, [key, mark, scale, ready, placement])
  return ready || !mark || art.error ? null : (
    <canvas className="motion-proof" width="360" height="295" ref={canvas} aria-hidden="true" />
  )
}

export function Slider({
  id,
  label,
  value,
  min = 65,
  max = 116,
  reset = 100,
  set,
}: {
  id: string
  label: string
  value: number
  min?: number
  max?: number
  reset?: number
  set: (n: number) => void
}) {
  const suffix = reset === 100 ? '%' : ''
  return (
    <div className="sizing">
      <label htmlFor={id}>{label}</label>
      <input
        type="range"
        id={id}
        min={min}
        max={max}
        value={value}
        aria-valuetext={value + suffix}
        style={{ backgroundSize: ((value - min) * 100) / (max - min) + '% 6px,100% 6px' }}
        onChange={(e) => set(Number(e.target.value))}
      />
      <button
        type="button"
        aria-label={'Reset ' + label.toLowerCase() + ' to ' + reset + suffix}
        onClick={() => set(reset)}
      >
        {value}
        {suffix}
        <ArrowCounterClockwise />
      </button>
    </div>
  )
}

function Switches<T extends string>({
  title,
  options,
  current,
  set,
}: {
  title: string
  options: [T, string][]
  current: T
  set: (next: T) => void
}) {
  return (
    <div role="group" aria-label={title} className="segments">
      {options.map(([value, label]) => (
        <button
          type="button"
          key={value}
          aria-pressed={value === current}
          onClick={() => set(value)}
        >
          {label}
        </button>
      ))}
    </div>
  )
}
export function ArtTools({
  source,
  controls,
  update,
  art,
  saveIcon,
  apply,
  close,
}: {
  source: Source
  controls: Controls
  update: (c: Controls) => void
  art: ReturnType<typeof useArtwork>
  saveIcon: () => void
  apply: () => void
  close: () => void
}) {
  const { placement, scale } = controls
  const { scan, original } = source
  const { view, paper, surface, x, y } = placement
  const [move, setMove] = useState(false)
  const position = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (move) position.current?.scrollIntoView({ block: 'nearest' })
  }, [move])
  const [previous, setPrevious] = useState(false)
  const drag = useRef<{ x: number; y: number; pid: number; left: number; top: number } | null>(null)
  const change = (patch: Partial<Placement>) =>
    update({ ...controls, placement: { ...placement, ...patch } })
  const options: [Placement['view'], string][] = []
  if (scan.clean) options.push(['clean', 'Clean icon'])
  if (scan.icon) options.push(['icon', 'My icon'])
  options.push(['full', 'Full logo'], ['crop', 'Crop'])
  const selected = placement.rect || initialCrop(scan)
  const clamp = (n: number) => Math.max(-10, Math.min(10, Math.round(n)))
  const light = scan.paper?.every((channel) => channel >= 220)
  const hint =
    view === 'clean'
      ? 'Using the ' + scan.match?.name + ' icon from the library.'
      : view === 'icon'
        ? 'Using the symbol from your image.'
        : view === 'full'
          ? 'Using your logo at its original proportions.'
          : ''
  return (
    <Sheet
      title="Edit logo"
      kind={scan.builtin ? 'logo-tools stock-tools' : 'logo-tools import-tools'}
      close={close}
    >
      <h2 className="sheet-heading">Edit logo</h2>
      <div
        className="proof"
        aria-busy={!art.ready}
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0 || previous) return
          e.currentTarget.setPointerCapture(e.pointerId)
          drag.current = { x, y, pid: e.pointerId, left: e.clientX, top: e.clientY }
        }}
        onPointerMove={(e) => {
          const at = drag.current
          if (!at || at.pid !== e.pointerId) return
          const factor = 400 / e.currentTarget.clientWidth
          const nx = clamp(at.x + ((e.clientX - at.left) * factor) / 4),
            ny = clamp(at.y + ((e.clientY - at.top) * factor) / 4)
          if (nx !== x || ny !== y) change({ x: nx, y: ny })
        }}
        onLostPointerCapture={() => {
          drag.current = null
        }}
      >
        {art.src && <img alt="Artwork preview" src={previous ? source.legacy : art.src} />}
        {!previous && <Feedback art={art} controls={controls} />}
        {source.legacy && (
          <button
            type="button"
            className="see-before"
            aria-pressed={previous}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => setPrevious(!previous)}
          >
            {previous ? 'Show edit' : 'See original'}
          </button>
        )}
      </div>
      <div className="sheet-content">
        {previous && <p className="tool-caption">Showing the saved version.</p>}
        {art.error && (
          <p role="alert" className="art-error">
            {art.error}
          </p>
        )}
        {!scan.builtin && (
          <>
            <Switches
              title="Logo source"
              options={options}
              current={view}
              set={(next) => {
                setPrevious(false)
                change({ view: next, rect: next === 'crop' ? selected : placement.rect })
              }}
            />
            {view === 'crop' ? (
              <CropBox
                original={original}
                scan={scan}
                value={selected}
                onChange={(rect) => {
                  setPrevious(false)
                  change({ rect })
                }}
              />
            ) : (
              <p className="tool-caption">{hint}</p>
            )}
            {view !== 'clean' && (
              <div className="tool-setting">
                <h3>Background</h3>
                <Switches<Placement['paper']>
                  title="Background"
                  options={
                    scan.paper
                      ? [
                          ['keep', 'Keep'],
                          ['edge', 'Outside'],
                          ['all', light ? 'All white' : 'All matching'],
                        ]
                      : [
                          ['keep', 'Keep'],
                          ['all', 'Clear white'],
                        ]
                  }
                  current={paper}
                  set={(next) => {
                    setPrevious(false)
                    change({ paper: next })
                  }}
                />
              </div>
            )}
          </>
        )}
        {art.mark?.canSmooth && (
          <button
            className="polish"
            type="button"
            role="switch"
            aria-checked={placement.smooth !== false}
            onClick={() => {
              setPrevious(false)
              change({ smooth: placement.smooth === false })
            }}
          >
            Smooth edges
            <span />
          </button>
        )}
        <div className="tool-setting">
          <h3>Surface</h3>
          <Switches
            title="Surface"
            options={[
              ['Raised', 'Raised'],
              ['Gloss', 'Gloss'],
              ['Flat', 'Flat'],
            ]}
            current={surface}
            set={(next) => {
              setPrevious(false)
              change({ surface: next })
            }}
          />
        </div>
        <Slider
          label="Logo size"
          id="tool-size"
          value={scale}
          set={(scale) => {
            setPrevious(false)
            update({ ...controls, scale })
          }}
        />
        <div className="align-head">
          <button type="button" aria-expanded={move} onClick={() => setMove(!move)}>
            <ArrowsOutCardinal /> Position <CaretDown />
          </button>
          <button
            type="button"
            onClick={() => {
              setPrevious(false)
              update({ ...controls, placement: automatic(scan), scale: initialSize(scan) })
            }}
          >
            <ArrowCounterClockwise /> Reset logo
          </button>
        </div>
        {move && (
          <div ref={position} className="position-controls">
            <p className="tool-caption">Drag the logo in the preview or use the sliders.</p>
            <Slider
              label="Horizontal"
              id="tool-x"
              value={x}
              min={-10}
              max={10}
              reset={0}
              set={(x) => {
                setPrevious(false)
                change({ x })
              }}
            />
            <Slider
              label="Vertical"
              id="tool-y"
              value={y}
              min={-10}
              max={10}
              reset={0}
              set={(y) => {
                setPrevious(false)
                change({ y })
              }}
            />
          </div>
        )}
      </div>
      <div className="tool-foot">
        <button
          type="button"
          className="icon-export"
          onClick={saveIcon}
          disabled={!art.ready || previous}
        >
          <DownloadSimple />
          Save icon
        </button>
        <button type="button" className="primary" onClick={apply} disabled={!art.ready || previous}>
          <Check weight="bold" />
          Done
        </button>
      </div>
    </Sheet>
  )
}
