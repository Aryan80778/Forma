import { buffer, decode, describe, prepare, sampleLogo, silhouette, type Surface } from './compose'
import { brandById, type Brand } from './logos'
import shapes from './shapes.json'

// The editor keeps a copy of the original. Every adjustment is applied to it
// independently, so moving a crop or reopening a card never resamples a result.
export interface Rect {
  x: number
  y: number
  w: number
  h: number
}
export type Placement = {
  view: 'clean' | 'icon' | 'full' | 'crop'
  paper: 'edge' | 'all' | 'keep'
  rect?: Rect
  x: number
  y: number
  surface: Surface
  smooth?: boolean
}
type RGB = [number, number, number]
export interface Scan {
  original: HTMLCanvasElement
  bounds: Rect
  icon?: Rect
  match?: Brand
  builtin?: Brand
  paper?: RGB
  cut?: HTMLCanvasElement
  clear?: HTMLCanvasElement
  clean?: Awaited<ReturnType<typeof prepare>>
}

const distance = (d: Uint8ClampedArray, i: number, bg: RGB) =>
  Math.max(Math.abs(d[i] - bg[0]), Math.abs(d[i + 1] - bg[1]), Math.abs(d[i + 2] - bg[2]))

// Sample all four edges. A dominant matte must actually surround the image.
// Transparent PNGs, mixed corners and photographs are kept by default.
function background(data: ImageData) {
  const { data: d, width: w, height: h } = data
  const edges: number[] = []
  // Fractional SVG view boxes can leave a one-pixel semi-transparent rim.
  // Sample just inside it, while still starting the flood at the outer edge.
  const inset = Math.min(w, h) > 16 ? 1 : 0
  for (let k = 0; k < 32; k++) {
    const x = Math.floor((k * w) / 32),
      y = Math.floor((k * h) / 32)
    edges.push(
      (inset * w + x) * 4,
      ((h - 1 - inset) * w + x) * 4,
      (y * w + inset) * 4,
      (y * w + w - 1 - inset) * 4,
    )
  }
  const opaque = edges.filter((i) => d[i + 3] > 245)
  if (opaque.length < edges.length * 0.72) return
  const mid = [0, 1, 2].map(
    (j) => opaque.map((i) => d[i + j]).sort((a, b) => a - b)[Math.floor(opaque.length / 2)],
  ) as RGB
  if (opaque.filter((i) => distance(d, i, mid) < 17).length < edges.length * 0.72) return
  return mid
}

// Flood only the outer matte by default. Keeping the interior protects white
// artwork inside a colored symbol. "All" also clears enclosed counters in type.
function knockOut(original: HTMLCanvasElement, bg: RGB, inside = false) {
  const { width: w, height: h } = original
  const raster = original.getContext('2d')!.getImageData(0, 0, w, h)
  const d = raster.data,
    n = w * h
  const flags = new Uint8Array(n)
  const stack = new Uint32Array(n)
  let len = 0
  const visit = (i: number) => {
    if (flags[i]) return
    if (d[4 * i + 3] < 10 || distance(d, 4 * i, bg) <= 27) {
      stack[len++] = i
      flags[i] = 1
    } else flags[i] = 2
  }
  if (inside) {
    for (let j = 0; j < n; j++) visit(j)
  } else {
    for (let x = 0; x < w; x++) {
      visit(x)
      visit(n - w + x)
    }
    for (let y = 0; y < h; y++) {
      visit(y * w)
      visit(y * w + w - 1)
    }
    while (len) {
      const i = stack[--len]
      if (i % w > 0) visit(i - 1)
      if (i % w < w - 1) visit(i + 1)
      if (i >= w) visit(i - w)
      if (i < n - w) visit(i + w)
    }
  }
  // Undo compositing against the paper at anti-aliased edges. Estimate the
  // local ink from the nearest interior pixels to avoid a bright border.
  for (let i = 0; i < n; i++) {
    const j = i * 4
    if (flags[i] === 1) {
      d[j + 3] = 0
      continue
    }
    if (!inside && flags[i] !== 2) continue
    const x = i % w
    if (!(
      (x > 0 && flags[i - 1] === 1) ||
      (x < w - 1 && flags[i + 1] === 1) ||
      flags[i - w] === 1 ||
      flags[i + w] === 1
    ))
      continue
    const diff = distance(d, j, bg)
    let ink = diff
    for (let k = -1; k <= 1; k++) {
      for (let l = -1; l <= 1; l++) {
        const at = i + k * w + l
        if (at < 0 || at >= n || x + l < 0 || x + l >= w || flags[at] === 1) continue
        ink = Math.max(ink, distance(d, at * 4, bg))
      }
    }
    if (ink <= diff + 8) continue
    const alpha = diff / ink
    for (let k = 0; k < 3; k++) d[j + k] = bg[k] + (d[j + k] - bg[k]) / alpha
    d[j + 3] *= alpha
  }
  const c = buffer(w, h)
  c.putImageData(raster, 0, 0)
  return c.canvas
}

function region(img: HTMLCanvasElement, r: Rect) {
  const x = Math.min(img.width - 1, Math.max(0, Math.round(r.x)))
  const y = Math.min(img.height - 1, Math.max(0, Math.round(r.y)))
  const w = Math.max(1, Math.min(img.width - x, Math.round(r.w)))
  const h = Math.max(1, Math.min(img.height - y, Math.round(r.h)))
  const ctx = buffer(w, h)
  ctx.drawImage(img, -x, -y)
  return ctx.canvas
}

// Projection gaps separate a compact symbol from a horizontal or stacked name.
// Detect a group, not a connected component. Replit, Dropbox and other marks
// include disconnected parts that belong together.
function group(data: ImageData) {
  const { data: d, width: w, height: h } = data
  const cols = new Uint32Array(w),
    rows = new Uint32Array(h)
  let strongest = 0
  for (let i = 3; i < d.length; i += 4) strongest = Math.max(strongest, d[i])
  if (strongest < 14) return
  const floor = Math.min(92, strongest * 0.5)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (d[(y * w + x) * 4 + 3] >= floor) {
        cols[x]++
        rows[y]++
      }
  function box(a: number, b: number, c: number, e: number): Rect | undefined {
    let minX = c,
      minY = e,
      maxX = -1,
      maxY = -1
    for (let y = b; y < e; y++) {
      if (!rows[y]) continue
      for (let x = a; x < c; x++) {
        if (d[(y * w + x) * 4 + 3] < floor) continue
        minX = Math.min(x, minX)
        maxX = Math.max(x, maxX)
        minY = Math.min(y, minY)
        maxY = Math.max(y, maxY)
      }
    }
    if (maxX < minX || maxY < minY) return
    return { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 }
  }
  const bounds = box(0, 0, w, h)
  if (!bounds) return
  const { x, y, w: bw, h: bh } = bounds
  let icon: Rect | undefined
  let best = 0
  function inspect(axis: Uint32Array, lo: number, hi: number, horizontal: boolean) {
    const gaps: [number, number][] = []
    const minGap = Math.max(2, Math.round(bh * (horizontal ? 0.12 : 0.052)))
    for (let i = lo; i < hi;) {
      if (axis[i]) {
        i++
        continue
      }
      const start = i
      while (i < hi && !axis[i]) i++
      if (i - start >= minGap) gaps.push([start, i])
    }
    gaps.sort((a, b) => b[1] - b[0] - (a[1] - a[0]))
    const first = gaps[0]
    if (!first) return
    const [a, b] = first
    const next = gaps[1] ? gaps[1][1] - gaps[1][0] : 0
    if (horizontal && next && b - a < next * 1.4) return
    const left = horizontal ? box(x, y, a, y + bh) : box(x, y, x + bw, a)
    const right = horizontal ? box(b, y, x + bw, y + bh) : box(x, b, x + bw, y + bh)
    if (!left || !right) return
    for (const [mark, label] of [
      [left, right],
      [right, left],
    ]) {
      const ratio = mark.w / mark.h
      if (ratio < 0.47 || ratio > 1.58 || label.w / label.h < 1.65 || Math.min(mark.w, mark.h) < 7)
        continue
      if (horizontal) {
        if (mark.h < bh * 0.8 || label.h < bh * 0.3 || label.w < mark.w * 1.25) continue
        if (mark.h < label.h * 1.02 && (b - a < bh * 0.29 || ratio < 0.72)) continue
      } else {
        if (label.h > mark.h * 0.64 || label.w < mark.w * 0.78) continue
        if (Math.abs(label.x + label.w / 2 - mark.x - mark.w / 2) > bw * 0.2) continue
      }
      const score = (b - a) / bh + Math.min(ratio, 1 / ratio) + mark.h / bh
      if (score > best) {
        best = score
        // Crop halfway along the gap so edge pixels are not lost. The
        // compositor trims the remaining transparent padding at full precision.
        const split = Math.floor((a + b) / 2)
        icon = horizontal
          ? { x: mark === left ? 0 : split, y: 0, w: mark === left ? split : w - split, h }
          : { x: 0, y: mark === left ? 0 : split, w, h: mark === left ? split : h - split }
      }
    }
  }
  if (bw / bh >= 2.25) inspect(cols, x, x + bw, true)
  if (bw / bh < 2.1) inspect(rows, y, y + bh, false)
  return { bounds, icon }
}

const bitCount = Uint8Array.from({ length: 256 }, (_, v) => v.toString(2).split('1').length - 1)
function identify(mark: HTMLCanvasElement) {
  if (
    Math.max(mark.height, mark.width) < 14 ||
    Math.min(mark.height, mark.width) / Math.max(mark.height, mark.width) < 0.38
  )
    return
  const sample = silhouette(mark)
  const mask = atob(sample.mask)
  let top = 0,
    runner = 0,
    id = ''
  for (const [key, shape] of Object.entries(shapes)) {
    const compare = atob(shape.mask)
    let intersection = 0,
      union = 0
    for (let i = 0; i < compare.length; i++) {
      const p = mask.charCodeAt(i),
        q = compare.charCodeAt(i)
      union += bitCount[p | q]
      intersection += bitCount[p & q]
    }
    const overlap = intersection / (union || 1)
    if (overlap > top) {
      runner = top
      top = overlap
      id = key
    } else runner = Math.max(runner, overlap)
  }
  if (top < 0.865 || top - runner < 0.07) return
  const color = shapes[id as keyof typeof shapes].color
  if (color.some((v, i) => Math.abs(v - sample.color[i]) > 54)) return
  // Skip simple silhouettes that are not distinctive by themselves.
  if (['vercel', 'elevenlabs', 'microsoft'].includes(id)) return
  return brandById(id)
}

export async function scanLogo(source: string, builtin?: Brand) {
  const img = await decode(source)
  const ctx = buffer(img.naturalWidth, img.naturalHeight)
  ctx.drawImage(img, 0, 0)
  const original = ctx.canvas
  const data = ctx.getImageData(0, 0, img.naturalWidth, img.naturalHeight)
  const paper = builtin ? undefined : background(data)
  const cut = paper ? knockOut(original, paper) : undefined
  const image = cut || original
  const groups = group(
    cut ? cut.getContext('2d')!.getImageData(0, 0, img.naturalWidth, img.naturalHeight) : data,
  )
  if (!groups) throw new Error('This image looks empty. Choose a logo on a different background.')
  const { bounds, icon } = groups
  const scan: Scan = { original, bounds, icon: builtin ? undefined : icon, builtin, cut, paper }
  if (!builtin) {
    const mark = describe(icon ? region(image, icon) : image).image
    scan.match = identify(mark)
    if (scan.match) {
      try {
        scan.clean = await prepare(await sampleLogo(scan.match.id))
      } catch {
        scan.match = undefined
      } // Offline? Keep the user's own extracted icon.
    }
  }
  return scan
}

export function automatic(scan: Scan): Placement {
  const brand = scan.match || scan.builtin
  return {
    view: scan.match ? 'clean' : scan.icon ? 'icon' : 'full',
    paper: scan.paper ? 'edge' : 'keep',
    x: 0,
    y: 0,
    surface: brand?.id === 'render' ? 'Gloss' : 'Raised',
  }
}

export function initialSize(scan: Scan) {
  const { width, height } = scan.clean?.image || { width: scan.bounds.w, height: scan.bounds.h }
  if (scan.icon && !scan.match) return 100
  return width / height > 1.9 ? 110 : width / height > 1.55 ? 106 : 100
}

// For small, flat icons only. JPEG color bleeds beyond the real edge. Use
// luminance to estimate ink coverage, then re-antialias the silhouette at
// export size. Reconstructing a contour cannot restore missing fine detail.
function refineFlat(image: HTMLCanvasElement, bg?: RGB) {
  const { width: w, height: h } = image
  const longest = Math.max(w, h)
  if (longest > 285 || Math.min(w, h) < 8) return
  const src = image.getContext('2d')!.getImageData(0, 0, w, h)
  const d = src.data
  const histogram = [new Uint32Array(256), new Uint32Array(256), new Uint32Array(256)]
  let opaque = 0,
    active = 0
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] > 12) active++
    if (d[i + 3] < 238) continue
    for (let k = 0; k < 3; k++) histogram[k][d[i + k]]++
    opaque++
  }
  if (opaque < 0.5 * active || opaque < 12) return
  const ink = histogram.map((counts) => {
    let count = 0
    return counts.findIndex((value) => (count += value) >= opaque * 0.5)
  }) as RGB
  let flat = 0
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] >= 238 && distance(d, i, ink) < 29) flat++
  if (flat < opaque * 0.79) return
  // A solid secondary color surrounded by ink may be a deliberately white
  // detail. Never turn it into a hole when restoring a small flat symbol.
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const i = 4 * (y * w + x)
      if (
        d[i + 3] >= 245 &&
        distance(d, i, ink) > 52 &&
        d[i - 1] > 236 &&
        d[i + 7] > 236 &&
        d[i + 3 - w * 4] > 236 &&
        d[i + 3 + w * 4] > 236
      ) {
        // A coherent patch is evidence for a second ink. Chroma bleed in a
        // JPEG can still produce outliers one pixel inside an opaque edge.
        const other: RGB = [d[i], d[i + 1], d[i + 2]]
        if ([i - 4, i + 4, i - 4 * w, i + 4 * w].every((j) => distance(d, j, other) < 27)) return
      }
    }
  const luma = (r: number, g: number, b: number) => r * 0.299 + g * 0.587 + b * 0.114
  const outside = bg ? luma(...bg) : 0
  const contrast = luma(...ink) - outside
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue
    if (bg && Math.abs(contrast) > 55)
      d[i + 3] *= Math.max(0, (luma(d[i], d[i + 1], d[i + 2]) - outside) / contrast)
    d[i] = ink[0]
    d[i + 1] = ink[1]
    d[i + 2] = ink[2]
  }
  // Suppress isolated compression flecks without merging fine lines.
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const p = 4 * (y * w + x) + 3
      if (!d[p]) continue
      const near = Math.max(
        x ? d[p - 4] : 0,
        x < w - 1 ? d[p + 4] : 0,
        y ? d[p - 4 * w] : 0,
        y < h - 1 ? d[p + 4 * w] : 0,
      )
      if (near < 65) d[p] = 0
    }
  const padded = buffer(w + 4, h + 4)
  padded.putImageData(src, 2, 2)
  const factor = Math.min(20, 768 / longest)
  const scaled = buffer(Math.round((w + 4) * factor), Math.round((h + 4) * factor))
  if (longest < 100) scaled.filter = 'blur(' + (factor * 0.28).toFixed(2) + 'px)'
  scaled.drawImage(padded.canvas, 0, 0, scaled.canvas.width, scaled.canvas.height)
  const large = scaled.getImageData(0, 0, scaled.canvas.width, scaled.canvas.height)
  const margin = Math.max(15, 150 / factor)
  for (let i = 0; i < large.data.length; i += 4) {
    const v = large.data[i + 3]
    if (!v) continue
    large.data[i + 3] = 255 * (0.5 + (v - 126) / (margin * 2))
    large.data[i] = ink[0]
    large.data[i + 1] = ink[1]
    large.data[i + 2] = ink[2]
  }
  scaled.putImageData(large, 0, 0)
  try {
    return describe(scaled.canvas).image
  } catch {
    return
  }
}

export function extract(scan: Scan, choice: Placement) {
  if (choice.view === 'clean' && scan.clean && scan.match)
    return { ...scan.clean, best: scan.match.finish, canSmooth: false, enhanced: false }
  const crop =
    choice.view === 'crop'
      ? choice.rect
      : choice.view === 'icon' || choice.view === 'clean'
        ? scan.icon
        : undefined
  let image = scan.original
  if (choice.paper === 'edge' && scan.cut) image = scan.cut
  if (choice.paper === 'all') {
    scan.clear ??= knockOut(image, scan.paper || [255, 255, 255], true)
    image = scan.clear
  }
  const result = describe(crop ? region(image, crop) : image)
  const refined =
    scan.builtin || (choice.paper === 'keep' && scan.paper)
      ? undefined
      : refineFlat(result.image, choice.paper === 'keep' ? undefined : scan.paper)
  const preferred = scan.builtin || scan.match
  if (preferred) result.best = preferred.finish
  if (refined && choice.smooth !== false)
    return { ...result, image: refined, canSmooth: true, enhanced: true }
  return { ...result, canSmooth: !!refined, enhanced: false }
}
