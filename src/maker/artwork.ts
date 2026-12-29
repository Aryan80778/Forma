import { useEffect, useMemo, useState } from 'react'
import type { Draft } from './library'
import { compose } from './compose'
import { extract, automatic, initialSize, type Scan, type Placement } from './isolate'

export interface Controls {
  placement: Placement
  scale: number
  finish: string | null
}
export interface Source {
  scan: Scan
  original: string
  legacy?: string
}
export function startingPoint(scan: Scan, draft?: Draft): Controls {
  const reset: Controls = { placement: automatic(scan), scale: initialSize(scan), finish: null }
  if (!draft) return reset
  if (draft.placement) {
    const placement = { ...draft.placement }
    if (placement.view === 'clean' && !scan.clean) placement.view = scan.icon ? 'icon' : 'full'
    if (placement.view === 'icon' && !scan.icon) placement.view = 'full'
    return { placement, scale: draft.scale, finish: draft.autoFinish ? null : draft.item.artwork }
  }
  // An old wordmark can be repaired on opening. Its saved card stays untouched
  // until the owner chooses Update preview. Preserve their chosen finish where possible.
  if (scan.icon || scan.clean) {
    if (!scan.match || !['figma', 'plus', 'claude'].includes(draft.item.artwork))
      reset.finish = draft.item.artwork
    return reset
  }
  return {
    placement: { ...reset.placement, paper: draft.cut ? 'edge' : 'keep' },
    scale: draft.scale,
    finish: draft.item.artwork,
  }
}

export function useArtwork(source: Source | undefined, controls: Controls) {
  const { placement, scale, finish } = controls
  const { view, rect, paper, x, y, surface, smooth } = placement
  const crop = useMemo(() => {
    if (!source) return {}
    try {
      const mark = extract(source.scan, {
        view,
        rect,
        paper,
        smooth,
        x: 0,
        y: 0,
        surface: 'Raised',
      })
      const thumb = document.createElement('canvas')
      const factor = Math.min(1, 112 / Math.max(mark.image.width, mark.image.height))
      thumb.width = Math.max(1, Math.round(mark.image.width * factor))
      thumb.height = Math.max(1, Math.round(mark.image.height * factor))
      thumb.getContext('2d')!.drawImage(mark.image, 0, 0, thumb.width, thumb.height)
      return { mark, thumbnail: thumb.toDataURL() }
    } catch (e) {
      return {
        error: e instanceof Error ? e.message : 'Adjust the selection to include your logo.',
      }
    }
  }, [source, view, rect, paper, smooth])
  const key = finish || crop.mark?.best || 'plus'
  // Track both the selection and the paint request. A slow decode must never
  // attach one logo to another product or enable a download of a stale frame.
  const scene = useMemo(
    () => ({ key, mark: crop.mark, scale, x, y, surface }),
    [key, crop.mark, scale, x, y, surface],
  )
  const [result, setResult] = useState<{ scene: typeof scene; src: string }>()
  const [failed, setFailed] = useState<typeof scene>()
  useEffect(() => {
    if (!scene.mark) return
    let active = true
    const timer = window.setTimeout(() => {
      compose(scene.key, scene.mark!.image, scene.scale, scene, scene.surface)
        .then((src) => {
          if (active) setResult({ src, scene })
        })
        .catch(() => {
          if (active) setFailed(scene)
        })
    }, 42)
    return () => {
      clearTimeout(timer)
      active = false
    }
  }, [scene])
  const error = crop.error || (failed === scene ? 'This finish could not load. Try another.' : '')
  return {
    key,
    mark: crop.mark,
    thumbnail: crop.thumbnail,
    error,
    src: result?.src,
    ready: !!result?.src && result.scene === scene && !error,
  }
}
