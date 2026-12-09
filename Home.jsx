import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { call } from '../api.js'
import { Card } from '../components.jsx'
import { CATEGORIES } from '../utils.js'

export default function Home() {
  const [items, setItems] = useState(null)
  const [error, setError] = useState('')
  const [params, setParams] = useSearchParams() // filters stay in the URL, so Back works

  useEffect(() => { call('list_items').then(setItems).catch((e) => setError(e.message)) }, [])

  const q = params.get('q') || ''
  const type = params.get('type') || ''
  const category = params.get('category') || ''
  const status = params.get('status') || 'open'
  const from = params.get('from') || ''

  function set(key, value) {
    const next = new URLSearchParams(window.location.search) // always the latest filters
    value ? next.set(key, value) : next.delete(key)
    setParams(next, { replace: true, flushSync: true })
  }

  const terms = q.toLowerCase().split(/\s+/).filter(Boolean)
  const shown = (items || []).filter((i) => {
    const text = `${i.title} ${i.description} ${i.location} ${i.category}`.toLowerCase()
    return terms.every((t) => text.includes(t))
      && (!type || i.type === type)
      && (!category || i.category === category)
      && (status === 'all' || i.status === status)
      && (!from || i.event_date >= from)
  })
  const count = (fn) => (items || []).filter(fn).length

  return (
    <>
      <section className="hero">
        <h1>Lost something on campus?</h1>
        <p>Search what others have found, or report it so it can find its way back to you.</p>
        <div className="actions">
          <Link className="btn" to="/report?type=lost">I lost something</Link>
          <Link className="btn accent" to="/report?type=found">I found something</Link>
        </div>
      </section>

      <div className="stats">
        <div><b>{count((i) => i.type === 'lost' && i.status === 'open')}</b>still lost</div>
        <div><b>{count((i) => i.type === 'found' && i.status === 'open')}</b>waiting for owner</div>
        <div><b>{count((i) => i.status === 'returned')}</b>returned</div>
      </div>

      <div className="filters">
        <input type="search" placeholder="Search: black wallet, library…" value={q}
          onChange={(e) => set('q', e.target.value)} aria-label="Search items" />
        <select value={type} onChange={(e) => set('type', e.target.value)} aria-label="Lost or found">
          <option value="">All items</option>
          <option value="lost">Lost only</option>
          <option value="found">Found only</option>
        </select>
        <select value={category} onChange={(e) => set('category', e.target.value)} aria-label="Category">
          <option value="">All categories</option>
          {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
        <select value={status} onChange={(e) => set('status', e.target.value)} aria-label="Status">
          <option value="open">Open</option>
          <option value="returned">Returned</option>
          <option value="all">Any status</option>
        </select>
        <label className="since">Since <input type="date" value={from} onChange={(e) => set('from', e.target.value)} /></label>
      </div>

      {error && <p className="error">{error}</p>}
      {!items && !error && <p className="empty">Loading…</p>}
      {items && shown.length === 0 && <p className="empty">No items match. <Link to="/report">Report one</Link>.</p>}
      <div className="grid">{shown.map((i) => <Card key={i.id} item={i} />)}</div>
    </>
  )
}
