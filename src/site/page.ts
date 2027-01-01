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

function showBag() {
  const bag = document.querySelector<HTMLElement>('.tools .bag')!
  const badge = bag.querySelector('b')!
  const count = bagCount()
  badge.hidden = !count
  badge.textContent = String(count)
  bag.setAttribute('aria-label', 'Bag, ' + count + (count === 1 ? ' item' : ' items'))
}
window.addEventListener('pageshow', showBag)
