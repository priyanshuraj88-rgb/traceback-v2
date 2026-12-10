import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { call } from '../api.js'
import { useAuth } from '../auth.jsx'
import { Badge, Card, Field } from '../components.jsx'
import { LoginModal } from './Login.jsx'
import { findMatches, niceDate } from '../utils.js'

export default function Item() {
  const { id } = useParams()
  const { state } = useLocation()
  const { user } = useAuth()
  const [item, setItem] = useState(null)
  const [matches, setMatches] = useState([])
  const [error, setError] = useState('')
  const [shared, setShared] = useState('')

  useEffect(() => { setItem(null); setError('') }, [id])

  // Loads again after login, so the page knows if this is your own report
  useEffect(() => {
    Promise.all([call('get_item', { p_id: id }), call('list_items')])
      .then(([one, all]) => {
        if (!one) return setError('This item does not exist or was removed.')
        setItem(one)
        setMatches(findMatches(one, all))
      })
      .catch((e) => setError(e.message))
  }, [id, user?.usn])

  async function share() {
    const data = { title: item.title, text: `${item.type === 'lost' ? 'Lost' : 'Found'}: ${item.title}`, url: location.href }
    try {
      if (navigator.share) await navigator.share(data)
      else { await navigator.clipboard.writeText(data.url); setShared('Link copied') }
    } catch { /* user closed the share menu */ }
  }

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

      {item.mine ? (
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
  const { user } = useAuth()
  const found = item.type === 'found'
  const [open, setOpen] = useState(false)
  const [login, setLogin] = useState(false)
  const [done, setDone] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await call('create_claim', { p_item: item.id, p: { message } })
      setDone(true)
    } catch (err) {
      setError(err.message)
    }
    setBusy(false)
  }

  if (done) return <p className="success">Request sent. Check <Link to="/my">My activity</Link> to see if it is approved.</p>

  if (!open) {
    return (
      <>
        <button className="btn accent full narrow" onClick={() => (user ? setOpen(true) : setLogin(true))}>
          {found ? 'This is mine' : 'I found this'}
        </button>
        {login && (
          <LoginModal title="Please log in to continue" onClose={() => setLogin(false)}
            onDone={() => { setLogin(false); setOpen(true) }} />
        )}
      </>
    )
  }

  return (
    <form className="panel narrow" onSubmit={submit}>
      <h2>{found ? 'Claim this item' : 'Tell the owner you found it'}</h2>
      <p className="muted">
        Sending as <b>{user?.name}</b> ({user?.usn}). The reporter will see your name, USN and number. Their number appears for you once they approve.
      </p>
      <Field label={found ? 'Prove it is yours' : 'Where and how did you find it?'}
        hint={found ? 'Mention something only the owner would know.' : ''}>
        <textarea required minLength="5" maxLength="500" rows="3" value={message} onChange={(e) => setMessage(e.target.value)} />
      </Field>
      {error && <p className="error">{error}</p>}
      <button className="btn full" disabled={busy}>{busy ? 'Sending…' : 'Send request'}</button>
    </form>
  )
}
