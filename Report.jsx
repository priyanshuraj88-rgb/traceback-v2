import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { call, uploadPhoto } from '../api.js'
import { Field, PersonFields } from '../components.jsx'
import { CATEGORIES, remember, today } from '../utils.js'

export default function Report() {
  const [params, setParams] = useSearchParams()
  const type = params.get('type') === 'found' ? 'found' : 'lost'
  const navigate = useNavigate()
  const [file, setFile] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({
    title: '', category: '', description: '', location: '', event_date: today(),
    reporter_name: '', usn: '', phone: '', pin: '',
  })
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const photo_url = file ? await uploadPhoto(file) : ''
      const { id } = await call('create_item', { p: { ...form, type, photo_url } })
      remember('reports', { id, title: form.title })
      navigate(`/item/${id}`, { state: { justPosted: true } })
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <form className="panel narrow" onSubmit={submit}>
      <h1>Report an item</h1>
      <div className="toggle">
        {['lost', 'found'].map((t) => (
          <button type="button" key={t} className={t === type ? 'on' : ''} onClick={() => setParams({ type: t }, { replace: true })}>
            I {t} something
          </button>
        ))}
      </div>

      <h2>The item</h2>
      <Field label="What is it?">
        <input required minLength="3" maxLength="80" placeholder="Black leather wallet" value={form.title} onChange={set('title')} />
      </Field>
      <div className="two">
        <Field label="Category">
          <select required value={form.category} onChange={set('category')}>
            <option value="">Choose…</option>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </Field>
        <Field label={`Date ${type}`}>
          <input required type="date" max={today()} value={form.event_date} onChange={set('event_date')} />
        </Field>
      </div>
      <Field label={`Where was it ${type}?`}>
        <input required minLength="2" maxLength="80" placeholder="Library, 2nd floor" value={form.location} onChange={set('location')} />
      </Field>
      <Field label="Description" hint="Keep one detail secret (a scratch, what is inside). Use it to check who the real owner is.">
        <textarea rows="3" maxLength="600" value={form.description} onChange={set('description')} />
      </Field>
      <Field label="Photo (optional)" hint="Do not upload a photo that clearly shows an ID number or bank card.">
        <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files[0] || null)} />
      </Field>

      <h2>Your details</h2>
      <p className="muted">Your USN is never shown publicly. Your number is shared only with people whose request you approve.</p>
      <PersonFields nameKey="reporter_name" values={form} set={set} />
      <Field label="Create a 6-digit PIN" hint="Only you can manage this report with it. Write it down; it cannot be recovered.">
        <input required type="password" inputMode="numeric" pattern="[0-9]{6}" title="Exactly 6 digits" maxLength="6" autoComplete="new-password"
          value={form.pin} onChange={set('pin')} />
      </Field>

      {error && <p className="error">{error}</p>}
      <button className="btn full" disabled={busy}>{busy ? 'Submitting…' : 'Submit report'}</button>
    </form>
  )
}
