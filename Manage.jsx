import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { call } from '../api.js'
import { Badge, Contact, Field } from '../components.jsx'
import { forget } from '../utils.js'

export default function Manage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [pin, setPin] = useState('')
  const [data, setData] = useState(null)
  const [form, setForm] = useState(null)
  const [error, setError] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)

  async function load() {
    const result = await call('manage_item', { p_id: id, p_pin: pin })
    setData(result)
    const { title, location, description } = result.item
    setForm({ title, location, description })
  }

  // Runs an action, then reloads the page data
  async function run(action, message = '') {
    setBusy(true)
    setError('')
    setNote('')
    try {
      await action()
      setNote(message)
    } catch (err) {
      setError(err.message)
    }
    setBusy(false)
  }

  const update = (p, message) => run(async () => { await call('update_item', { p_id: id, p_pin: pin, p }); await load() }, message)
  const decide = (claim, status) => run(async () => {
    await call('set_claim_status', { p_id: id, p_pin: pin, p_claim: claim, p_status: status })
    await load()
  })
  const remove = () => {
    if (!confirm('Delete this report permanently?')) return
    run(async () => {
      await call('delete_item', { p_id: id, p_pin: pin })
      forget('reports', id)
      navigate('/')
    })
  }
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  if (!data) {
    return (
      <form className="panel narrow" onSubmit={(e) => { e.preventDefault(); run(load) }}>
        <h1>Manage report</h1>
        <Field label="Enter the PIN you created">
          <input required type="password" inputMode="numeric" maxLength="6" value={pin} onChange={(e) => setPin(e.target.value)} />
        </Field>
        {error && <p className="error">{error}</p>}
        <button className="btn full" disabled={busy}>Open</button>
      </form>
    )
  }

  const { item, claims } = data
  return (
    <div className="narrow">
      <p><Link to={`/item/${id}`}>← Back to item</Link></p>
      <h1>{item.title} <Badge item={item} /></h1>
      {error && <p className="error">{error}</p>}
      {note && <p className="success">{note}</p>}
      <div className="actions">
        {item.status === 'open'
          ? <button className="btn" disabled={busy} onClick={() => update({ status: 'returned' }, 'Marked as returned.')}>Mark as returned</button>
          : <button className="btn" disabled={busy} onClick={() => update({ status: 'open' }, 'Reopened.')}>Reopen</button>}
        <button className="btn danger" disabled={busy} onClick={remove}>Delete</button>
      </div>

      <h2>Requests ({claims.length})</h2>
      {claims.length === 0 && <p className="muted">No requests yet.</p>}
      {claims.map((c) => (
        <div className="panel" key={c.id}>
          <b>{c.name}</b> <span className="muted">{c.usn} · {c.status}</span>
          <p className="desc">{c.message}</p>
          {c.status === 'approved' && <Contact name={c.name} phone={c.phone} title={item.title} />}
          {c.status === 'pending' && (
            <div className="actions">
              <button className="btn" disabled={busy} onClick={() => decide(c.id, 'approved')}>Approve</button>
              <button className="btn ghost" disabled={busy} onClick={() => decide(c.id, 'rejected')}>Reject</button>
            </div>
          )}
        </div>
      ))}

      <form className="panel" onSubmit={(e) => { e.preventDefault(); update(form, 'Changes saved.') }}>
        <h2>Edit details</h2>
        <Field label="Title"><input required minLength="3" maxLength="80" value={form.title} onChange={set('title')} /></Field>
        <Field label="Place"><input required minLength="2" maxLength="80" value={form.location} onChange={set('location')} /></Field>
        <Field label="Description"><textarea rows="3" maxLength="600" value={form.description} onChange={set('description')} /></Field>
        <button className="btn" disabled={busy}>Save changes</button>
      </form>
    </div>
  )
}
