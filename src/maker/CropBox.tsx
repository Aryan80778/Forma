import { useRef, type PointerEvent } from 'react'
import type { Rect, Scan } from './isolate'

const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(n, max))
const pct = (v: number) => v * 100 + '%'

function frameFor(scan: Scan) {
  const { x, y, w, h } = scan.bounds
  const pad = Math.ceil(Math.max(w, h) * 0.09)
  const l = Math.max(0, x - pad),
    t = Math.max(0, y - pad)
  return {
    x: l,
    y: t,
    w: Math.min(scan.original.width, x + w + pad) - l,
    h: Math.min(scan.original.height, y + h + pad) - t,
  }
}

export function initialCrop(scan: Scan): Rect {
  const frame = frameFor(scan)
  const mark = scan.icon || scan.bounds
  // The automatic region extends through blank paper. Bring its handles
  // close to the visible ink, even for a tiny symbol in a square screenshot.
  const pad = Math.max(2, Math.ceil(Math.min(scan.bounds.h, scan.bounds.w) * 0.13))
  const left = Math.max(frame.x, scan.bounds.x - pad, mark.x - pad)
  const top = Math.max(frame.y, scan.bounds.y - pad, mark.y - pad)
  const right = Math.min(frame.x + frame.w, scan.bounds.x + scan.bounds.w + pad, mark.x + mark.w)
  const bottom = Math.min(frame.y + frame.h, scan.bounds.y + scan.bounds.h + pad, mark.y + mark.h)
  return { x: left, y: top, w: Math.max(1, right - left), h: Math.max(1, bottom - top) }
}

type Handle = 'nw' | 'ne' | 'se' | 'sw' | 'move'
const names: Record<Handle, string> = {
  nw: 'Top left',
  ne: 'Top right',
  se: 'Bottom right',
  sw: 'Bottom left',
  move: 'Move selection',
}
export function CropBox({
  original,
  scan,
  value,
  onChange,
}: {
  original: string
  scan: Scan
  value: Rect
  onChange: (r: Rect) => void
}) {
  const board = useRef<HTMLDivElement>(null)
  const drag = useRef<{ cx: number; cy: number; box: Rect; handle: Handle; pid: number } | null>(
    null,
  )
  const frame = frameFor(scan)
  const { x, y, w, h } = frame
  // Always use the uncropped image. Reapplying a crop never magnifies an earlier raster.
  const bounds = {
    left: pct((value.x - x) / w),
    top: pct((value.y - y) / h),
    width: pct(value.w / w),
    height: pct(value.h / h),
  }
  function change(box: Rect, handle: Handle, dx: number, dy: number) {
    if (handle === 'move') {
      onChange({
        ...box,
        x: clamp(box.x + dx, x, x + w - box.w),
        y: clamp(box.y + dy, y, y + h - box.h),
      })
      return
    }
    const minW = Math.min(w, Math.max(2, Math.round(w * 0.045)))
    const minH = Math.min(h, Math.max(2, Math.round(h * 0.045)))
    let l = box.x,
      r = l + box.w,
      t = box.y,
      b = t + box.h
    if (handle.endsWith('w')) l = clamp(l + dx, x, r - minW)
    else r = clamp(r + dx, l + minW, x + w)
    if (handle.startsWith('n')) t = clamp(t + dy, y, b - minH)
    else b = clamp(b + dy, t + minH, y + h)
    onChange({ x: l, y: t, w: r - l, h: b - t })
  }
  function start(e: PointerEvent, handle: Handle) {
    if (!e.isPrimary || e.button !== 0) return
    e.stopPropagation()
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { cx: e.clientX, cy: e.clientY, box: value, handle, pid: e.pointerId }
  }
  function move(e: PointerEvent) {
    const active = drag.current
    if (!active || e.pointerId !== active.pid || !board.current) return
    const { width, height } = board.current.getBoundingClientRect()
    change(
      active.box,
      active.handle,
      Math.round(((e.clientX - active.cx) * w) / width),
      Math.round(((e.clientY - active.cy) * h) / height),
    )
  }
  return (
    <div className="crop-workspace">
      <div
        className="crop-board"
        ref={board}
        style={{ aspectRatio: w + '/' + h, width: 'min(100%, ' + (w * 174) / h + 'px)' }}
        onPointerMove={move}
        onLostPointerCapture={() => {
          drag.current = null
        }}
        onPointerDown={(e) => {
          // Touch an empty part of the board to reframe the selected area without fine dragging.
          if (!e.isPrimary || e.button !== 0) return
          const rect = e.currentTarget.getBoundingClientRect()
          const cx = x + Math.round(((e.clientX - rect.left) * w) / rect.width),
            cy = y + Math.round(((e.clientY - rect.top) * h) / rect.height)
          const box = {
            ...value,
            x: clamp(cx - Math.floor(value.w / 2), x, x + w - value.w),
            y: clamp(cy - Math.floor(value.h / 2), y, y + h - value.h),
          }
          onChange(box)
          start(e, 'move')
          if (drag.current) drag.current.box = box
        }}
      >
        <div className="crop-mask">
          <img
            src={original}
            alt="Original logo"
            draggable={false}
            style={{
              width: pct(scan.original.width / w),
              height: pct(scan.original.height / h),
              left: pct(-x / w),
              top: pct(-y / h),
            }}
          />
          <span style={bounds} />
        </div>
        <div className="crop-outline" style={bounds}>
          {(['move', 'nw', 'ne', 'sw', 'se'] as const).map((handle) => (
            <button
              type="button"
              key={handle}
              aria-label={names[handle]}
              className={'crop-control ' + handle}
              onPointerDown={(e) => start(e, handle)}
              onKeyDown={(e) => {
                if (!['ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown'].includes(e.key)) return
                e.preventDefault()
                const step = e.shiftKey ? Math.max(2, Math.round(w / 32)) : 1
                change(
                  value,
                  handle,
                  e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0,
                  e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0,
                )
              }}
            />
          ))}
        </div>
      </div>
      <p>Drag the corners to keep just the symbol.</p>
    </div>
  )
}
