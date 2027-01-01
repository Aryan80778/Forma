// Shared by every page except the storefront, which renders its own bag.
function bagCount() {
  try {
    const items: unknown = JSON.parse(localStorage.getItem('forma.v17.bag') ?? '[]')
    if (!Array.isArray(items)) return 0
    return items.reduce((sum: number, entry) => sum + (Array.isArray(entry) ? Number(entry[1]) || 1 : 1), 0)
  } catch {
    return 0
  }
}

// The header and the tab bar both carry the same count and the same name.
function showBag() {
  const count = bagCount()
  const label = 'Bag, ' + count + (count === 1 ? ' item' : ' items')
  for (const badge of document.querySelectorAll<HTMLElement>('[data-bag-count]')) {
    badge.hidden = !count
    badge.textContent = String(count)
  }
  for (const control of document.querySelectorAll<HTMLElement>('.bag, .tab-bag')) {
    control.setAttribute('aria-label', label)
  }
}
showBag()
window.addEventListener('pageshow', showBag)
