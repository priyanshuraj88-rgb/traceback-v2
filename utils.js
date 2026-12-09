export const CATEGORIES = ['ID Card', 'Phone', 'Laptop / Tablet', 'Earphones / Charger', 'Wallet / Money',
  'Keys', 'Bag', 'Books / Notes', 'Calculator', 'Bottle', 'Clothing', 'Jewellery / Watch', 'Other']

export function today() {
  const d = new Date()
  return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}

export const niceDate = (s) =>
  new Date(s + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })

// Remembers this browser's own reports and claims
export function saved(key) {
  try { return JSON.parse(localStorage.getItem(key)) || [] } catch { return [] }
}
export function remember(key, entry) {
  try { localStorage.setItem(key, JSON.stringify([entry, ...saved(key).filter((e) => e.id !== entry.id)])) } catch { /* storage blocked */ }
}
export function forget(key, id) {
  try { localStorage.setItem(key, JSON.stringify(saved(key).filter((e) => e.id !== id))) } catch { /* storage blocked */ }
}

const STOP = new Set(['the', 'and', 'with', 'near', 'lost', 'found', 'my', 'has', 'was', 'from', 'one', 'for', 'colour', 'color'])
const words = (s) => new Set(s.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !STOP.has(w)))
const shared = (a, b) => { const other = words(b); return [...words(a)].filter((w) => other.has(w)).length }

// Smart matching: scores opposite-type reports by category, shared words and place
export function findMatches(item, all) {
  return all
    .filter((o) => o.type !== item.type && o.status === 'open' && o.id !== item.id)
    .map((o) => {
      const lost = item.type === 'lost' ? item : o
      const found = item.type === 'lost' ? o : item
      let score = 0
      if (o.category === item.category) score += 3
      score += 2 * shared(item.title + ' ' + item.description, o.title + ' ' + o.description)
      score += shared(item.location, o.location)
      if (found.event_date < lost.event_date) score = 0 // cannot be found before it was lost
      return { ...o, score }
    })
    .filter((o) => o.score >= 4)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
}
