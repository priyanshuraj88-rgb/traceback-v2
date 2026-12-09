import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { call } from '../api.js'
import { Badge, Card, Field, PersonFields } from '../components.jsx'
import { findMatches, niceDate, remember, saved } from '../utils.js'

export default function Item() {
  const { id } = useParams()
  const { state } = useLocation()
  const [item, setItem] = useState(null)
  const [matches, setMatches] = useState([])
  const [error, setError] = useState('')
  const [shared, setShared] = useState('')

  useEffect(() => {
    setItem(null)
    setError('')
    Promise.all([call('get_item', { p_id: id }), call('list_items')])
      .then(([one, all]) => {
        if (!one) return setError('This item does not exist or was removed.')
        setItem(one)
        setMatches(findMatches(one, all))
      })
      .catch((e) => setError(e.message))
  }, [id])

  async function share() {
    const data = { title: item.title, text: `${item.type === 'lost' ? 'Lost' : 'Found'}: ${item.title}`, url: location.href }
    try {
      if (navigator.share) await navigator.share(data)
      else { await navigator.clipboard.writeText(data.url); setShared('Link copied') }
    } catch { /* user closed the share menu */ }
  }

  const mine = saved('reports').some((r) => r.id === item?.id)

  if (error) return <p className="empty">{error} <Link to="/">Go home</Link></p>
  if (!item) return <p className="empty">Loading…</p>

  return (
    <>
      {state?.justPosted && <p className="success">Report submitted. Use your PIN under “Manage” to see requests.</p>}
      <article className="detail">
        <div className="thumb big">{item.photo_url ? <img src={item.photo_url} alt={item.title} /> : <span>No photo</span>}</div>
        <div>
          <Badge item={item} />
          <h1>{item.title}</h1>
          <dl>
            <dt>Category</dt><dd>{item.category}</dd>
            <dt>Place</dt><dd>{item.location}</dd>
            <dt>Date</dt><dd>{niceDate(item.event_date)}</dd>
          </dl>
          {item.description && <p className="desc">{item.description}</p>}
          <div className="actions">
            <button className="btn ghost" onClick={share}>{shared || 'Share'}</button>
            <Link className="btn ghost" to={`/poster/${item.id}`}>QR poster</Link>
            <Link className="btn ghost" to={`/manage/${item.id}`}>Manage</Link>
          </div>
        </div>
      </article>

      {mine ? (
        <div className="panel narrow own">
          <b>This is your report.</b>
          <p className="muted">Open Manage with your PIN to approve requests, edit details or mark it as returned.</p>
          <Link className="btn" to={`/manage/${item.id}`}>Manage this report</Link>
        </div>
      ) : (
        item.status === 'open' && <ClaimForm key={item.id} item={item} />
      )}

      {item.status === 'open' && matches.length > 0 && (
        <section>
          <h2>Possible matches</h2>
          <div className="grid">{matches.map((m) => <Card key={m.id} item={m} />)}</div>
        </section>
      )}
    </>
  )
}

function ClaimForm({ item }) {
  const found = item.type === 'found'
  const [open, setOpen] = useState(false)
  const [done, setDone] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({ name: '', usn: '', phone: '', message: '' })
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const { id } = await call('create_claim', { p_item: item.id, p: form })
      remember('claims', { id, title: item.title })
      setDone(true)
    } catch (err) {
      setError(err.message)
    }
    setBusy(false)
  }

  if (done) return <p className="success">Request sent. Check <Link to="/my">My activity</Link> to see if it is approved.</p>
  if (!open) return <button className="btn accent full narrow" onClick={() => setOpen(true)}>{found ? 'This is mine' : 'I found this'}</button>

  return (
    <form className="panel narrow" onSubmit={submit}>
      <h2>{found ? 'Claim this item' : 'Tell the owner you found it'}</h2>
      <p className="muted">The reporter will see your details. Their number appears for you once they approve.</p>
      <PersonFields values={form} set={set} />
      <Field label={found ? 'Prove it is yours' : 'Where and how did you find it?'}
        hint={found ? 'Mention something only the owner would know.' : ''}>
        <textarea required minLength="5" maxLength="500" rows="3" value={form.message} onChange={set('message')} />
      </Field>
      {error && <p className="error">{error}</p>}
      <button className="btn full" disabled={busy}>{busy ? 'Sending…' : 'Send request'}</button>
    </form>
  )
}
