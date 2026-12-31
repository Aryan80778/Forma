// Compare names without punctuation. An alias still resolves to the original offer.
const aliases: Record<string,string[]> = {
  chatgpt: ['openai'], claude: ['anthropic'], gemini: ['google ai'],
  'github-copilot': ['copilot'], 'youtube-premium': ['yt premium'],
  'adobe-firefly': ['firefly'],
}
export const normalize = (s:string) => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^\p{L}\p{N}]/gu,'')

export function searchRank(card: HTMLElement, query: string) {
  const name = normalize(card.querySelector('h2')!.textContent!)
  const id = card.dataset.offer!
  const key = normalize(query)
  if (!key) return query.trim() ? Infinity : 0
  if (key === name) return 0
  if (name.startsWith(key)) return 1
  const names = [...(aliases[id] ?? []), ...(id.includes('-') ? aliases[id.split('-')[0]] ?? [] : [])]
  if (name.includes(key) || names.some(alias => normalize(alias).includes(key))) return 2
  const categories = card.dataset.topics!.split('|')
  if (categories.includes('Code')) categories.push('coding', 'developer')
  if (categories.some(t => normalize(t).includes(key))) return 3
  return Infinity
}

// Only offer a correction after zero matches. Never silently change the query.
const vocabulary = ['ChatGPT','Claude','Gemini','Spotify','Figma','Cursor','Copilot',
  'Perplexity','Notion','Firefly','Dropbox','YouTube','Replit']
function oneEdit(a:string,b:string) {
  if (Math.abs(a.length-b.length)>1) return false
  if (a.length>b.length) return oneEdit(b,a)
  let i = 0
  while (i<a.length && a[i]===b[i]) i++
  if (a.length<b.length) return a.slice(i)===b.slice(i+1)
  return a.slice(i+1)===b.slice(i+1) ||
    (a[i]===b[i+1] && a[i+1]===b[i] && a.slice(i+2)===b.slice(i+2))
}
export function suggest(query:string) {
  const key=normalize(query)
  return key.length >= 4 ? vocabulary.find(word=>oneEdit(key,normalize(word))) : undefined
}
