import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { call, uploadPhoto } from '../api.js'
import { useAuth } from '../auth.jsx'
import { Field } from '../components.jsx'
import { LoginModal } from './Login.jsx'
import { CATEGORIES, today } from '../utils.js'

export default function Report() {
  const [params, setParams] = useSearchParams()
  const type = params.get('type') === 'found' ? 'found' : 'lost'
  const navigate = useNavigate()
  const { user } = useAuth()
  const [file, setFile] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [login, setLogin] = useState(null) // null, 'submit' or 'details'
  const [form, setForm] = useState({ title: '', category: '', description: '', location: '', event_date: today(), pin: '' })
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  async function send() {
    setBusy(true)
    setError('')
    try {
      const photo_url = file ? await uploadPhoto(file) : ''
      const { id } = await call('create_item', { p: { ...form, type, photo_url } })
      navigate(`/item/${id}`, { state: { justPosted: true } })
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  function submit(e) {
    e.preventDefault()
    if (!user) return setLogin('submit') // the form stays as it is
    send()
  }

  return (
    <>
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
      {user ? (
        <>
          <p className="muted">Filled in from your login. Your USN is never shown publicly. Your number is shared only with people whose request you approve.</p>
          <Field label="Your name"><input readOnly value={user.name} /></Field>
          <div className="two">
            <Field label="USN"><input readOnly value={user.usn} /></Field>
            <Field label="Mobile number"><input readOnly value={user.phone} /></Field>
          </div>
        </>
      ) : (
        <div className="panel own">
          <b>Login needed to submit.</b>
          <p className="muted">Your name, USN and mobile number are filled in automatically after you log in. You can finish the form first.</p>
          <button type="button" className="btn ghost" onClick={() => setLogin('details')}>Log in to continue</button>
        </div>
      )}
      <Field label="Create a 6-digit PIN" hint="Only you can manage this report with it. Write it down; it cannot be recovered.">
        <input required type="password" inputMode="numeric" pattern="[0-9]{6}" title="Exactly 6 digits" maxLength="6" autoComplete="new-password"
          value={form.pin} onChange={set('pin')} />
      </Field>

      {error && <p className="error">{error}</p>}
      <button className="btn full" disabled={busy}>{busy ? 'Submitting…' : 'Submit report'}</button>
    </form>

    {login && (
        <LoginModal
          title={login === 'submit' ? 'Please log in to submit your report' : 'Log in'}
          onClose={() => setLogin(null)}
          onDone={() => { const submitNow = login === 'submit'; setLogin(null); if (submitNow) send() }}
        />
      )}
    </>
  )
}
