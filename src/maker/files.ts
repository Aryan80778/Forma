import type { Draft } from './library'
import { categories } from '../catalog'
import { finishes } from '../v2'
import { logoFile } from './compose'
import { brandById } from './logos'
import type { Placement } from './isolate'

export const deliveryMethods = ['Activation link', 'Redeem code', 'Team invite'] as const
export const timeOptions = ['Instant', 'Within 1 hour', 'Within 24 hours'] as const

export function backup(card: Draft) {
  const json = JSON.stringify({ format: card.placement ? 'forma-card-2' : 'forma-card-1', ...card })
  const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download =
    (card.item.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'my') + '-forma.json'
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 20000)
}

// Only accept a known template and rasterized local art. Discard embedded cover,
// identifiers and timestamps on import. Rebuild from the original and the settings.
export async function restore(file: File): Promise<Draft> {
  if (file.size > 12 * 1024 * 1024) throw new Error()
  const { format, original, item, scale, cut, placement, builtin, autoFinish } = JSON.parse(
    await file.text(),
  )
  if (
    !['forma-card-1', 'forma-card-2'].includes(format) ||
    !Number.isInteger(scale) ||
    scale < 65 ||
    scale > 116 ||
    typeof cut !== 'boolean' ||
    typeof original !== 'string' ||
    !/^data:image\/png;base64,[A-Za-z0-9+/]+=*$/.test(original) ||
    !Object.hasOwn(finishes, item.artwork) ||
    typeof item.artwork !== 'string' ||
    !Number.isInteger(item.price) ||
    item.price < 1 ||
    item.price > 999999 ||
    typeof item.available !== 'boolean' ||
    typeof item.name !== 'string' ||
    item.name.length > 45 ||
    !item.name.trim() ||
    typeof item.description !== 'string' ||
    item.description.length > 250 ||
    typeof item.validity !== 'string' ||
    item.validity.length > 24 ||
    !item.validity.trim() ||
    !categories.slice(1).includes(item.category) ||
    !deliveryMethods.includes(item.delivery) ||
    !timeOptions.includes(item.timing)
  )
    throw new Error()
  const png = Uint8Array.from(atob(original.split(',')[1]), (v) => v.charCodeAt(0))
  const view = new DataView(png.buffer)
  if (view.getUint32(0) !== 0x89504e47 || view.getUint32(16) > 1280 || view.getUint32(20) > 1280)
    throw new Error()
  let settings: Placement | undefined
  if (format === 'forma-card-2') {
    const { x, y, paper, view: mode, rect, surface } = placement
    if (
      ![x, y].every((v) => Number.isInteger(v) && Math.abs(v) <= 10) ||
      !['keep', 'edge', 'all'].includes(paper) ||
      !['clean', 'icon', 'full', 'crop'].includes(mode) ||
      !['Raised', 'Flat', 'Gloss'].includes(surface) ||
      (builtin !== undefined && !brandById(builtin))
    )
      throw new Error()
    settings = { x, y, paper, view: mode, surface, smooth: placement.smooth !== false }
    if (mode === 'crop' || rect) {
      const { x, y, w, h } = rect
      if (
        ![x, y, w, h].every((v) => Number.isInteger(v) && v >= 0) ||
        w < 1 ||
        h < 1 ||
        x + w > view.getUint32(16) ||
        y + h > view.getUint32(20)
      )
        throw new Error()
      settings.rect = { x, y, w, h }
    }
  }
  const image = await logoFile(new File([png], 'logo.png', { type: 'image/png' }), 1280, true)
  const { artwork, name, price, validity, available, description, category, timing, delivery } =
    item
  return {
    stamp: 0,
    original: image,
    scale,
    cut,
    placement: settings,
    builtin: settings ? builtin : undefined,
    autoFinish: settings && autoFinish === true,
    item: {
      id: '',
      logo: 'custom',
      artwork,
      name,
      price,
      validity,
      available,
      description,
      category,
      timing,
      delivery,
    },
  }
}
