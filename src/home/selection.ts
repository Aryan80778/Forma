import { catalog } from '../catalog.ts'
import { sampleOffer, quantityLimit, type StoreOffer, type Delivery } from './offers.ts'
import type { Category, Offer } from '../catalog.ts'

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

// Each extra category needs a concrete reason to shop for this offer there.
// These descriptions share one price, detail URL, saved state and bag entry.
type UseCases = Partial<Record<Offer['category'], string>>
const alsoUsefulFor: Record<string, UseCases> = {
  'chatgpt-plus': {
    Design: 'Create images from a brief and try different layouts, colors and styles.',
    Work: 'Turn meeting notes into action items, draft emails and analyze files.',
    Code: 'Explain an error, review a code snippet and draft tests for your next change.',
  },
  'claude-pro': {
    Code: 'Trace bugs across files, understand unfamiliar code and plan a refactor.',
    Work: 'Compare long documents and turn the key differences into a short brief.',
  },
  'gemini-pro': {
    Design: 'Explore visual ideas, create images and refine a concept with feedback.',
    Work: 'Research a topic and turn notes, images and documents into a summary.',
  },
  'perplexity-pro': {
    Work: 'Research a market and check the sources behind each finding.',
  },
  'cursor-pro': {
    'AI tools': 'Ask AI about your codebase and review suggested edits across files.',
  },
  'github-copilot': {
    'AI tools': 'Get AI suggestions as you type and ask questions inside your editor.',
  },
  'adobe-firefly': {
    'AI tools': 'Use generative AI to create graphics, replace objects and extend images.',
  },
  'claude-max': {
    Code: 'Use higher limits for longer coding sessions and larger refactors.',
  },
  'chatgpt-pro': {
    Code: 'Work through complex bugs and compare approaches to a technical problem.',
  },
}
export const topicsFor = (item: StoreOffer) => [item.category, ...Object.keys(alsoUsefulFor[item.id] ?? {})]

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
    art: 'link',
    text: 'Open the team invitation on your Forma order page.',
  },
  'Redeem link': {
    short: 'Link',
    art: 'link',
    text: 'Follow your personal link to redeem the offer.',
  },
  'Email & password': {
    short: 'Login',
    art: 'ticket',
    text: 'Use the login details on your Forma order page.',
  },
} satisfies Record<Delivery, { short: string; art: string; text: string }>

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
const rank = (item: StoreOffer) => position.get(item.id) ?? order.length

const storefront = [...catalog, music]
  .map(sampleOffer)
  .sort((a, b) => rank(a) - rank(b))

// An active offer with zero inventory stays listed. Retired offers only support old IDs.
export const subscriptions = storefront.filter(item => item.available)
  .sort((a, b) => Number(!quantityLimit(a)) - Number(!quantityLimit(b)))
export const retired = storefront.filter(item => !item.available)

export function detailFor(item: StoreOffer) {
  const { name, description, category, validity, delivery, timing, price } = item
  const limit = quantityLimit(item)
  const status = limit ? undefined : item.available && item.stock === 0 ? 'Out of stock' : 'Unavailable'
  return {
    name, description, category, validity, delivery, timing,
    requirement: item.requirement, starts: item.starts, price, limit, status,
    uses: alsoUsefulFor[item.id],
    amount: (price / 100).toFixed(2),
    categoryIcon: categoryIcon(category),
    deliveryIcon: objectIcon(activation[delivery].art),
    timingIcon: objectIcon(timing === 'Instant' ? 'instant' : 'clock'),
  }
}
export type ProductDetail = ReturnType<typeof detailFor>
