import { catalog } from '../catalog.ts'
import type { Category, Method, Offer } from '../catalog.ts'

// One category asset is shared by the navigation and product details.
const topics: Record<Category, string> = {
  All: 'all',
  'AI tools': 'ai',
  Design: 'design',
  Work: 'work',
  Code: 'code',
  Media: 'media',
}

export const objectIcon = (id: string) => '/home/signature/' + id + '.webp'
export const categoryIcon = (name: Category) => objectIcon(topics[name])

// This homepage-only offer leaves the earlier studies and their saved bags unchanged.
const music: Offer = {
  id: 'apple-music',
  name: 'Apple Music',
  category: 'Media',
  description: 'Listen to albums, playlists and live radio on your devices.',
  logo: 'applemusic',
  artwork: 'music',
  validity: '30 days',
  price: 890,
  available: true,
  delivery: 'Redeem code',
  timing: 'Instant',
}

export const activation = {
  'Activation link': {
    short: 'Link',
    art: 'link',
    text: 'Open the link to start your plan.',
  },
  'Redeem code': {
    short: 'Code',
    art: 'ticket',
    text: 'Enter your code on the app’s site.',
  },
  'Team invite': {
    short: 'Invite',
    art: 'invite',
    text: 'Accept the invitation in your email.',
  },
} satisfies Record<Method, { short: string; art: string; text: string }>

// One sequence for every screen. A new offer automatically follows the curated order.
const order = [
  'chatgpt-plus',
  'claude-pro',
  'gemini-pro',
  'spotify-premium',
  'figma-pro',
  'cursor-pro',
  'perplexity-pro',
  'notion-plus',
  'adobe-firefly',
  'chatgpt-go',
  'github-copilot',
  'youtube-premium',
  'dropbox-plus',
  'apple-music',
  'claude-max',
  'chatgpt-pro',
]
const position = new Map(order.map((id, index) => [id, index]))
const rank = (item: Offer) => position.get(item.id) ?? order.length

export const subscriptions = [...catalog, music]
  .filter((item) => item.available)
  .sort((a, b) => rank(a) - rank(b))

export function detailFor(item: Offer) {
  const { name, description, category, validity, delivery, timing, price } = item
  return {
    name, description, category, validity, delivery, timing,
    amount: (price / 100).toFixed(2),
    categoryIcon: categoryIcon(category),
    deliveryIcon: objectIcon(activation[delivery].art),
    timingIcon: objectIcon(timing === 'Instant' ? 'instant' : 'clock'),
  }
}
export type ProductDetail = ReturnType<typeof detailFor>
