// All offers are fictional. Prices are integers in hundredths of a USDT.
// Each entry stands on its own. IDs identify offers, never brands.
export const categories = ['All', 'AI tools', 'Design', 'Work', 'Code', 'Media'] as const
export type Category = (typeof categories)[number]
export type Method = 'Activation link' | 'Redeem code' | 'Team invite'
export interface Offer {
  id: string
  name: string
  category: Exclude<Category, 'All'>
  description: string
  logo: string
  artwork: string
  cover?: string
  validity: string
  price: number
  available: boolean
  delivery: Method
  timing: string
}

export const catalog: Offer[] = [
  {
    id: 'chatgpt-plus',
    name: 'ChatGPT Plus',
    category: 'AI tools',
    description:
      'Write, analyze files and create images with higher usage limits for everyday work.',
    logo: 'openai',
    artwork: 'plus',
    validity: '30 days',
    price: 1990,
    available: true,
    delivery: 'Activation link',
    timing: 'Instant',
  },
  {
    id: 'claude-pro',
    name: 'Claude Pro',
    category: 'AI tools',
    description:
      'Compare long documents, work through code and refine drafts with a personal AI assistant.',
    logo: 'claude',
    artwork: 'claude',
    validity: '30 days',
    price: 1850,
    available: true,
    delivery: 'Redeem code',
    timing: 'Instant',
  },
  {
    id: 'gemini-pro',
    name: 'Gemini Pro',
    category: 'AI tools',
    description:
      'Research complex topics, turn notes into summaries and work with images and video.',
    logo: 'gemini',
    artwork: 'gemini',
    validity: '90 days',
    price: 4990,
    available: true,
    delivery: 'Activation link',
    timing: 'Instant',
  },
  {
    id: 'spotify-premium',
    name: 'Spotify Premium',
    category: 'Media',
    description: 'Listen to music without ads, download playlists and choose what plays next.',
    logo: 'spotify',
    artwork: 'spotify',
    validity: '90 days',
    price: 2490,
    available: true,
    delivery: 'Redeem code',
    timing: 'Instant',
  },
  {
    id: 'figma-pro',
    name: 'Figma Pro',
    category: 'Design',
    description:
      'Design interfaces together, share component libraries and keep version history in one workspace.',
    logo: 'figma',
    artwork: 'figma',
    validity: '30 days',
    price: 1490,
    available: true,
    delivery: 'Team invite',
    timing: 'Within 1 hour',
  },
  {
    id: 'cursor-pro',
    name: 'Cursor Pro',
    category: 'Code',
    description:
      'Navigate a codebase, complete functions and make changes across files with an AI code editor.',
    logo: 'cursor',
    artwork: 'cursor',
    validity: '30 days',
    price: 1790,
    available: true,
    delivery: 'Activation link',
    timing: 'Instant',
  },
  {
    id: 'perplexity-pro',
    name: 'Perplexity Pro',
    category: 'AI tools',
    description:
      'Run in-depth searches and follow cited sources from a quick question to a research brief.',
    logo: 'perplexity',
    artwork: 'perplexity',
    validity: '1 year',
    price: 14900,
    available: true,
    delivery: 'Redeem code',
    timing: 'Instant',
  },
  {
    id: 'notion-plus',
    name: 'Notion Plus',
    category: 'Work',
    description:
      'Organize notes, projects and team wikis with larger uploads and a longer page history.',
    logo: 'notion',
    artwork: 'notion',
    validity: '90 days',
    price: 2690,
    available: true,
    delivery: 'Team invite',
    timing: 'Within 1 hour',
  },
  {
    id: 'chatgpt-go',
    name: 'ChatGPT Go',
    category: 'AI tools',
    description:
      'Get more messages and file uploads for studying, daily planning and quick writing tasks.',
    logo: 'openai',
    artwork: 'go',
    validity: '30 days',
    price: 790,
    available: true,
    delivery: 'Redeem code',
    timing: 'Instant',
  },
  {
    id: 'adobe-firefly',
    name: 'Adobe Firefly',
    category: 'Design',
    description:
      'Try out concepts, extend backgrounds and generate graphics with a monthly creative credit pack.',
    logo: 'firefly',
    artwork: 'firefly',
    validity: '30 days',
    price: 990,
    available: true,
    delivery: 'Activation link',
    timing: 'Instant',
  },
  {
    id: 'github-copilot',
    name: 'GitHub Copilot',
    category: 'Code',
    description: 'Get inline suggestions and ask questions about code without leaving your editor.',
    logo: 'copilot',
    artwork: 'copilot',
    validity: '30 days',
    price: 950,
    available: true,
    delivery: 'Activation link',
    timing: 'Instant',
  },
  {
    id: 'youtube-premium',
    name: 'YouTube Premium',
    category: 'Media',
    description: 'Watch without ads and keep listening in the background or offline on mobile.',
    logo: 'youtube',
    artwork: 'youtube',
    validity: '6 months',
    price: 5990,
    available: true,
    delivery: 'Redeem code',
    timing: 'Instant',
  },
  {
    id: 'replit-core',
    name: 'Replit Core',
    category: 'Code',
    description:
      'Build a project in a hosted development environment and share a live app preview.',
    logo: 'replit',
    artwork: 'replit',
    validity: '30 days',
    price: 1890,
    available: false,
    delivery: 'Activation link',
    timing: 'Instant',
  },
  {
    id: 'chatgpt-pro',
    name: 'ChatGPT Pro',
    category: 'AI tools',
    description:
      'A short pass for intensive research, advanced reasoning and large creative projects.',
    logo: 'openai',
    artwork: 'pro',
    validity: '7 days',
    price: 4690,
    available: true,
    delivery: 'Activation link',
    timing: 'Within 1 hour',
  },
  {
    id: 'dropbox-plus',
    name: 'Dropbox Plus',
    category: 'Work',
    description:
      'Sync photos and documents across devices with private cloud storage and file recovery.',
    logo: 'dropbox',
    artwork: 'dropbox',
    validity: '1 year',
    price: 9990,
    available: true,
    delivery: 'Redeem code',
    timing: 'Instant',
  },
  {
    id: 'claude-max',
    name: 'Claude Max',
    category: 'AI tools',
    description:
      'Work through longer sessions with expanded limits for research, writing and development.',
    logo: 'claude',
    artwork: 'max',
    validity: '30 days',
    price: 9490,
    available: true,
    delivery: 'Activation link',
    timing: 'Within 1 hour',
  },
]
export const sorts = ['Popular', 'Price low to high', 'Price high to low', 'Name A–Z'] as const
export type Filter = {
  sort: (typeof sorts)[number]
  instant: boolean
  stock: boolean
  method?: Method
  priceBand?: 'Under 20' | '20–50' | 'Over 50'
}
export const defaults: Filter = { sort: 'Popular', instant: false, stock: false }

export function refine(items: Offer[], filter: Filter) {
  const list = items.filter(
    (item) =>
      (!filter.instant || item.timing === 'Instant') &&
      (!filter.stock || item.available) &&
      (!filter.method || item.delivery === filter.method) &&
      (!filter.priceBand ||
        (filter.priceBand === 'Under 20'
          ? item.price < 2000
          : filter.priceBand === 'Over 50'
            ? item.price > 5000
            : item.price >= 2000 && item.price <= 5000)),
  )
  switch (filter.sort) {
    case 'Price low to high':
      return list.sort((a, b) => a.price - b.price)
    case 'Price high to low':
      return list.sort((a, b) => b.price - a.price)
    case 'Name A–Z':
      return list.sort((a, b) => a.name.localeCompare(b.name, 'en'))
    default:
      return list
  }
}
