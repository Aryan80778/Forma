// Keep this module self-contained. The build-time cover exporter and the editor call
// the same functions. Only the editor needs the source plates and Canvas code.
type Point = [number, number]
type Plane = [Point, Point, Point, Point]
const W = 720,
  H = 590

export function buffer(w: number, h: number) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const c = canvas.getContext('2d', { willReadFrequently: true })
  if (!c) throw new Error('This browser needs Canvas support to make a card.')
  c.imageSmoothingQuality = 'high'
  return c
}

export async function decode(url: string) {
  const image = new Image()
  image.src = url
  await image.decode()
  return image
}

// Decode user art only in an image context. No SVG markup or file URLs go in the page or the library.
export async function logoFile(file: File, limit = 1280, backup = false) {
  if (file.size > (backup ? 8 : 6) * 1024 * 1024)
    throw new Error('Choose a logo smaller than 6 MB.')
  if (!/^(image\/(png|jpeg|webp|svg\+xml))$/.test(file.type))
    throw new Error('Choose a PNG, SVG, JPG or WebP image.')
  const svg = file.type === 'image/svg+xml'
  if (svg && file.size > 900_000) throw new Error('Please simplify this SVG or export a PNG first.')
  let data: Blob = file
  if (svg) {
    const xml = new DOMParser().parseFromString(await file.text(), 'image/svg+xml')
    const s = xml.documentElement
    if (
      s.localName !== 'svg' ||
      xml.doctype ||
      xml.querySelector('script,foreignObject,animate,animateMotion,animateTransform,set,iframe')
    )
      throw new Error('Use a static SVG or a transparent PNG.')
    const box = s.getAttribute('viewBox')?.trim().split(/[ ,]+/).map(Number)
    const wide = box?.[2] || parseFloat(s.getAttribute('width') || '')
    const high = box?.[3] || parseFloat(s.getAttribute('height') || '')
    if (!(wide > 0 && high > 0)) throw new Error('Save the SVG with its canvas size or use a PNG.')
    if (!box) s.setAttribute('viewBox', '0 0 ' + wide + ' ' + high)
    s.setAttribute('width', String(Math.max(1, Math.round((limit * wide) / Math.max(wide, high)))))
    s.setAttribute('height', String(Math.max(1, Math.round((limit * high) / Math.max(wide, high)))))
    data = new Blob([new XMLSerializer().serializeToString(s)], { type: 'image/svg+xml' })
  }
  const url = URL.createObjectURL(data)
  try {
    const img = await decode(url)
    const w = img.naturalWidth,
      h = img.naturalHeight
    if (!w || !h || w * h > 25e6) throw new Error('Use a smaller logo, up to 25 megapixels.')
    const factor = Math.min(1, limit / Math.max(w, h))
    const c = buffer(Math.max(1, Math.round(w * factor)), Math.max(1, Math.round(h * factor)))
    c.drawImage(img, 0, 0, c.canvas.width, c.canvas.height)
    return c.canvas.toDataURL('image/png')
  } finally {
    URL.revokeObjectURL(url)
  }
}

export async function sampleLogo(name: string) {
  const response = await fetch('/marks/' + name + '.svg')
  if (!response.ok) throw new Error('Could not load this logo. Try a different one.')
  const file = await response.blob()
  return logoFile(new File([file], name + '.svg', { type: 'image/svg+xml' }), 768)
}

export async function prepare(source: string) {
  const image = await decode(source)
  const c = buffer(image.naturalWidth, image.naturalHeight)
  c.drawImage(image, 0, 0)
  return describe(c.canvas)
}

// Work in original pixels, preserving proportions and holes.
export function describe(canvas: HTMLCanvasElement) {
  const { width: w, height: h } = canvas
  const d = canvas.getContext('2d')!.getImageData(0, 0, w, h).data
  let x0 = w,
    y0 = h,
    x1 = 0,
    y1 = 0
  let r = 0,
    g = 0,
    b = 0,
    s = 0
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 14) continue
    const x = (i / 4) % w,
      y = Math.floor(i / (4 * w))
    x0 = Math.min(x, x0)
    x1 = Math.max(x, x1)
    y0 = Math.min(y, y0)
    y1 = Math.max(y, y1)
    const weight =
      (d[i + 3] / 255) *
      (1 + Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]))
    r += d[i] * weight
    g += d[i + 1] * weight
    b += d[i + 2] * weight
    s += weight
  }
  if (!s) throw new Error('No logo here. Adjust the crop or keep the background.')
  const trimmed = buffer(x1 - x0 + 1, y1 - y0 + 1)
  trimmed.drawImage(canvas, -x0, -y0)
  const largest = Math.max(r, g, b),
    diff = largest - Math.min(r, g, b)
  const hue =
    (360 +
      60 * ((largest === r ? g - b : largest === g ? b - r : r - g) / (diff || 1)) +
      (largest === r ? 0 : largest === g ? 120 : 240)) %
    360
  const best =
    diff / s < 25
      ? largest / s > 170
        ? 'figma'
        : 'plus'
      : hue < 12 || hue >= 348
        ? 'youtube'
        : hue < 34
          ? 'claude'
          : hue < 73
            ? 'notion'
            : hue < 162
              ? g / s > 155
                ? 'spotify'
                : 'plus'
              : hue < 185
                ? 'plus'
                : hue < 206
                  ? 'perplexity'
                  : hue < 247
                    ? 'go'
                    : hue < 300
                      ? 'gemini'
                      : 'figma'
  return {
    image: trimmed.canvas,
    brightness: (0.213 * r + 0.715 * g + 0.072 * b) / s,
    best,
    small: Math.max(trimmed.canvas.width, trimmed.canvas.height) < 155,
  }
}

let planes: Promise<Record<string, Plane>> | undefined
let lastPlate: { base: string; image: Promise<HTMLImageElement> } | undefined
export type Surface = 'Raised' | 'Gloss' | 'Flat'
async function scene(
  base: string,
  mark: HTMLCanvasElement,
  scale: number,
  shift: { x: number; y: number },
  surface: Surface,
) {
  if (lastPlate?.base !== base) {
    const image = decode('/bases/' + base + '.webp')
    lastPlate = { base, image }
    image.catch(() => {
      if (lastPlate?.image === image) lastPlate = undefined
    })
  }
  const [plate, all] = await Promise.all([
    lastPlate.image,
    (planes ??= fetch('/bases/planes.json')
      .then((r) => r.json())
      .catch((e) => {
        planes = undefined
        throw e
      })),
  ])
  const [center, x, y, top] = all[base]
  const u = (x[0] - center[0]) * W,
    v = (x[1] - center[1]) * W
  const a = (y[0] - center[0]) * W,
    b = (y[1] - center[1]) * W
  const depth =
    surface === 'Flat'
      ? 0
      : Math.min(1, (2.15 * Math.min(mark.width, mark.height)) / Math.max(mark.width, mark.height))
  const dx = (top[0] - center[0]) * W * depth,
    dy = (top[1] - center[1]) * W * depth
  const k = (1.73 * scale) / 100 / Math.max(mark.width, mark.height)
  // Offsets are in the local plane of the glass tile. Keep every side inside its rim.
  const shiftBy = (value: number) =>
    Math.sign(value) * Math.min(Math.abs(value) * 0.02, 1.15 - (0.865 * scale) / 100)
  const sx = shiftBy(shift.x),
    sy = shiftBy(shift.y)
  const draw = (c: CanvasRenderingContext2D) => {
    c.transform(
      u * k,
      v * k,
      a * k,
      b * k,
      center[0] * W + dx + u * sx + a * sy,
      center[1] * W + dy + v * sx + b * sy,
    )
    c.drawImage(mark, -mark.width / 2, -mark.height / 2)
    c.resetTransform()
  }
  return { plate, depth, draw, dx, dy, center }
}

// Interactive motion uses the same camera and size at half resolution. Avoid
// any pixel readback or compression until the owner pauses the gesture.
export async function drawFeedback(
  canvas: HTMLCanvasElement,
  base: string,
  mark: HTMLCanvasElement,
  scale: number,
  shift: { x: number; y: number },
  surface: Surface,
  active: () => boolean,
) {
  const { plate, depth, draw } = await scene(base, mark, scale, shift, surface)
  const ctx = canvas.getContext('2d')
  if (!ctx || !active()) return
  ctx.save()
  ctx.scale(canvas.width / W, canvas.height / H)
  ctx.drawImage(plate, 0, 0)
  if (depth) {
    ctx.shadowColor = 'rgba(22,18,43,.45)'
    ctx.shadowBlur = 3
    ctx.shadowOffsetY = 3 * depth
  }
  draw(ctx)
  ctx.restore()
}

export async function compose(
  base: string,
  mark: HTMLCanvasElement,
  scale: number,
  shift = { x: 0, y: 0 },
  surface: Surface = 'Raised',
) {
  const { plate, depth, draw, dx, dy, center } = await scene(base, mark, scale, shift, surface)
  const out = buffer(W, H)
  out.drawImage(plate, 0, 0)
  const decal = buffer(W, H)
  draw(decal)
  if (depth) {
    // Build a small directional bevel from alpha, then shade the side in the brand's own color.
    const face = decal.getImageData(0, 0, W, H)
    const d = face.data
    const side = buffer(W, H)
    const sides = side.createImageData(W, H)
    for (let i = 8 * W; i < d.length - 8 * W; i += 4) {
      if (d[i + 3] === 0) continue
      const light =
        (depth *
          (d[i + 4 * W + 7] - d[i - 4 * W - 1] + 0.4 * (d[i + 8 * W + 11] - d[i - 8 * W - 5]))) /
        355
      // A diffused ribbon of reflected light over the top half, bounded by the real outline.
      let shine = 0
      if (surface === 'Gloss') {
        const px = (((i / 4) % W) - center[0] * W) / 185
        const py = (Math.floor(i / (4 * W)) - center[1] * W) / 185
        const t = py + 0.16 + px * 0.34 - px * px * 0.2
        shine = Math.min(
          0.64,
          0.16 * Math.exp(-Math.pow(t / 0.145, 2)) +
            0.065 * Math.max(0, -py) +
            0.28 * Math.max(0, light),
        )
      }
      for (let j = 0; j < 3; j++) {
        const color = d[i + j]
        sides.data[i + j] = color * 0.53 + [10, 7, 15][j]
        const lit =
          color * (0.995 + Math.min(0, light) * 0.28) +
          Math.max(0, light) * (0.42 * (255 - color)) +
          [11, 13, 20][j] * (1 - color / 255)
        d[i + j] = lit + (255 - lit) * shine
      }
      sides.data[i + 3] = d[i + 3]
    }
    side.putImageData(sides, 0, 0)
    decal.putImageData(face, 0, 0)
    out.save()
    out.globalAlpha = depth
    out.shadowBlur = 10
    out.shadowColor = 'rgba(22,18,43,.39)'
    out.shadowOffsetX = 3
    out.shadowOffsetY = 6
    out.drawImage(side.canvas, -dx, -dy)
    out.shadowBlur = 3
    out.shadowColor = 'rgba(22,15,42,.30)'
    out.shadowOffsetX = 1
    out.shadowOffsetY = 2
    out.drawImage(side.canvas, -dx, -dy)
    out.restore()
    for (let i = 6; i > 0; i--) out.drawImage(side.canvas, (-dx * i) / 6, (-dy * i) / 6)
  }
  out.drawImage(decal.canvas, 0, 0)
  // Let mobile browsers encode off the input thread.
  const blob = await new Promise<Blob | null>((resolve) =>
    out.canvas.toBlob(resolve, 'image/webp', 0.94),
  )
  if (!blob) throw new Error('Cannot export this artwork.')
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

// A small shape and color sample for conservative local comparisons. Do not
// stretch the shape into a square, the aspect ratio is part of its identity.
export function silhouette(mark: HTMLCanvasElement) {
  const size = 24
  const c = buffer(size, size)
  const fit = size / Math.max(mark.width, mark.height)
  const w = mark.width * fit,
    h = mark.height * fit
  c.drawImage(mark, (size - w) / 2, (size - h) / 2, w, h)
  const data = c.getImageData(0, 0, size, size).data
  const bits = new Uint8Array((size * size) / 8)
  const rgb = [0, 0, 0]
  let count = 0
  for (let p = 0; p < size * size; p++) {
    if (data[4 * p + 3] < 122) continue
    bits[p >> 3] |= 1 << (p & 7)
    count++
    for (let j = 0; j < 3; j++) rgb[j] += data[p * 4 + j]
  }
  return {
    mask: btoa(String.fromCharCode(...bits)),
    color: rgb.map((x) => Math.round(x / (count || 1))),
  }
}
