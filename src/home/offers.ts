import type { Offer } from '../catalog'

// Public catalog fields only. Account details, invite URLs and codes are never product data.
export type Delivery = Offer['delivery'] | 'Redeem link' | 'Email & password'
export type StoreOffer = Omit<Offer, 'delivery'> & {
  delivery: Delivery
  maxQuantity?: number
  stock?: number
  requirement?: string
}

// Fixture overrides for the storefront only. Limits are per offer, never per brand or delivery type.
const options: Record<string, Partial<Pick<StoreOffer, 'delivery' | 'maxQuantity' | 'stock' | 'requirement'>>> = {
  'claude-pro': { maxQuantity: 5, stock: 8 },
  'figma-pro': { maxQuantity: 5, stock: 3 },
  'spotify-premium': { maxQuantity: 4 },
  'cursor-pro': { delivery: 'Redeem link' },
  'chatgpt-pro': { delivery: 'Email & password', maxQuantity: 2, requirement: 'Includes a separate account. Your current plan won’t change.' },
  'apple-music': { maxQuantity: 5 },
  'youtube-premium': { maxQuantity: 3, requirement: 'US accounts only.' },
}

export function sampleOffer(offer: Offer): StoreOffer {
  return { ...offer, ...options[offer.id] }
}

export function quantityLimit(offer: StoreOffer) {
  const max = offer.maxQuantity ?? 1
  const stock = offer.stock ?? max
  if (!offer.available || !Number.isSafeInteger(max) || !Number.isSafeInteger(stock)) return 0
  return Math.max(0, Math.min(max, stock))
}
