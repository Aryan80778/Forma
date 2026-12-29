import type { Offer } from '../catalog'
import type { finishes } from '../v2'

export interface Brand {
  id: string
  name: string
  category: Offer['category']
  finish: keyof typeof finishes
  keywords?: string
}

// Curated starting colors. Keep these independent from the offers in the store.
const list: [string, string, Offer['category'], Brand['finish'], string?][] = [
  ['render', 'Render', 'Code', 'perplexity', 'hosting'],
  ['replit', 'Replit', 'Code', 'replit', 'core'],
  ['openai', 'ChatGPT', 'AI tools', 'plus', 'openai gpt'],
  ['claude', 'Claude', 'AI tools', 'claude', 'anthropic'],
  ['gemini', 'Gemini', 'AI tools', 'gemini', 'google'],
  ['spotify', 'Spotify', 'Media', 'spotify'],
  ['figma', 'Figma', 'Design', 'figma'],
  ['cursor', 'Cursor', 'Code', 'cursor'],
  ['perplexity', 'Perplexity', 'AI tools', 'perplexity'],
  ['notion', 'Notion', 'Work', 'notion'],
  ['firefly', 'Firefly', 'Design', 'firefly', 'adobe'],
  ['copilot', 'Copilot', 'Code', 'copilot', 'github'],
  ['youtube', 'YouTube', 'Media', 'youtube', 'premium'],
  ['dropbox', 'Dropbox', 'Work', 'dropbox'],
  ['grok', 'Grok', 'AI tools', 'pro', 'xai'],
  ['lovable', 'Lovable', 'Code', 'copilot'],
  ['adobe', 'Adobe', 'Design', 'youtube', 'creative cloud'],
  ['applemusic', 'Apple Music', 'Media', 'firefly'],
  ['capcut', 'CapCut', 'Media', 'plus'],
  ['cloudflare', 'Cloudflare', 'Code', 'max'],
  ['codex', 'Codex', 'Code', 'go', 'openai'],
  ['deepseek', 'DeepSeek', 'AI tools', 'dropbox'],
  ['discord', 'Discord', 'Work', 'gemini', 'nitro'],
  ['duolingo', 'Duolingo', 'Work', 'plus'],
  ['elevenlabs', 'ElevenLabs', 'AI tools', 'cursor', 'voice'],
  ['framer', 'Framer', 'Design', 'go'],
  ['github', 'GitHub', 'Code', 'copilot'],
  ['google', 'Google', 'Work', 'go', 'one workspace'],
  ['grammarly', 'Grammarly', 'Work', 'plus'],
  ['hostinger', 'Hostinger', 'Code', 'gemini'],
  ['kling', 'Kling', 'AI tools', 'plus', 'ai video'],
  ['linear', 'Linear', 'Work', 'pro'],
  ['loom', 'Loom', 'Work', 'copilot', 'video'],
  ['microsoft', 'Microsoft', 'Work', 'perplexity', '365 office'],
  ['midjourney', 'Midjourney', 'AI tools', 'perplexity'],
  ['mistral', 'Mistral', 'AI tools', 'claude', 'le chat'],
  ['n8n', 'n8n', 'Code', 'firefly'],
  ['netflix', 'Netflix', 'Media', 'youtube'],
  ['nordvpn', 'NordVPN', 'Work', 'dropbox'],
  ['poe', 'Poe', 'AI tools', 'gemini'],
  ['qwen', 'Qwen', 'AI tools', 'pro'],
  ['sora', 'Sora', 'AI tools', 'perplexity', 'openai'],
  ['suno', 'Suno', 'Media', 'max'],
  ['supabase', 'Supabase', 'Code', 'plus'],
  ['telegram', 'Telegram', 'Work', 'dropbox', 'premium'],
  ['vercel', 'Vercel', 'Code', 'cursor'],
  ['webflow', 'Webflow', 'Design', 'go'],
  ['windsurf', 'Windsurf', 'Code', 'plus'],
]
export const brands: Brand[] = list.map(([id, name, category, finish, keywords]) => ({
  id,
  name,
  category,
  finish,
  keywords,
}))
export const brandById = (id?: string | null) => brands.find((b) => b.id === id)
