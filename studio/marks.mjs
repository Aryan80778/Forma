/* Prepare the local SVGs, including fixed fills for standalone image use. */
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
const modules = process.argv[2] || 'node_modules'
const list = {
  openai: 'openai',
  claude: 'claude-color',
  gemini: 'gemini-color',
  figma: 'figma-color',
  cursor: 'cursor',
  notion: 'notion',
  perplexity: 'perplexity',
  firefly: 'adobefirefly-color',
  copilot: 'githubcopilot',
  replit: 'replit-color',
  spotify: 0,
  youtube: 0,
  dropbox: 0,
  render: 0,
  grok: 'grok',
  lovable: 'lovable-color',
  adobe: 'adobe-color',
  applemusic: 0,
  capcut: 'capcut',
  cloudflare: 'cloudflare-color',
  codex: 'codex-color',
  deepseek: 'deepseek-color',
  discord: 0,
  duolingo: 0,
  elevenlabs: 'elevenlabs',
  framer: 0,
  github: 0,
  google: 'google-color',
  grammarly: 0,
  hostinger: 0,
  kling: 'kling-color',
  linear: 0,
  microsoft: 'microsoft-color',
  midjourney: 'midjourney',
  mistral: 'mistral-color',
  n8n: 'n8n-color',
  netflix: 0,
  nordvpn: 0,
  poe: 'poe-color',
  qwen: 'qwen-color',
  sora: 'sora-color',
  suno: 'suno',
  supabase: 0,
  telegram: 0,
  vercel: 0,
  webflow: 0,
  windsurf: 'windsurf',
  loom: 0,
}
for (const [name, key] of Object.entries(list)) {
  const color =
    {
      render: '#08090B',
      applemusic: '#FA233B',
      discord: '#5865F2',
      duolingo: '#58CC02',
      framer: '#0055FF',
      grammarly: '#027E6F',
      hostinger: '#673DE6',
      linear: '#5E6AD2',
      netflix: '#E50914',
      nordvpn: '#4687FF',
      supabase: '#1EAC76',
      telegram: '#0088CC',
      webflow: '#146EF5',
      loom: '#625DF5',
      spotify: '#1ed760',
      youtube: '#FF0033',
      dropbox: '#0061FF',
    }[name] || '#101113'
  const file = resolve(
    modules,
    key ? '@lobehub/icons-static-svg/icons/' + key + '.svg' : 'simple-icons/icons/' + name + '.svg',
  )
  let svg = readFileSync(file, 'utf8')
    .replaceAll('currentColor', color)
    .replace(/ (height|width)="1em"/g, '')
  if (!key) svg = svg.replace('<svg ', '<svg fill="' + color + '" ')
  writeFileSync('public/marks/' + name + '.svg', svg)
}
