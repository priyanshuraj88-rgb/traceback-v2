import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth.jsx'
import { Field } from '../components.jsx'

// Types the date of birth as dd/mm/yyyy, adding the slashes automatically
const formatDob = (v) => {
  const d = v.replace(/\D/g, '').slice(0, 8)
  return [d.slice(0, 2), d.slice(2, 4), d.slice(4)].filter(Boolean).join('/')
}

export function LoginForm({ onDone }) {
  const { signIn } = useAuth()
  const [creating, setCreating] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({ name: '', usn: '', phone: '', dob: '' })
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: key === 'dob' ? formatDob(e.target.value) : e.target.value }))

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await signIn(creating ? 'register' : 'login', form)
      onDone?.()
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit}>
      {creating && (
        <Field label="Your name">
          <input required minLength="2" maxLength="60" autoComplete="name" value={form.name} onChange={set('name')} />
        </Field>
      )}
      <Field label="USN">
        <input required pattern="[A-Za-z0-9]{5,15}" title="Letters and numbers only" placeholder="1RN23CS001"
          autoCapitalize="characters" autoComplete="username" value={form.usn} onChange={set('usn')} />
      </Field>
      <Field label="Mobile number">
        <input required type="tel" inputMode="numeric" pattern="[6-9][0-9]{9}" title="10-digit mobile number"
          maxLength="10" autoComplete="tel" value={form.phone} onChange={set('phone')} />
      </Field>
      <Field label="Password: your date of birth" hint={creating ? 'Check it carefully. You need exactly this to log in next time.' : 'Format: dd/mm/yyyy'}>
        <input required inputMode="numeric" pattern="[0-9]{2}/[0-9]{2}/[0-9]{4}" title="dd/mm/yyyy" placeholder="dd/mm/yyyy"
          maxLength="10" autoComplete="off" value={form.dob} onChange={set('dob')} />
      </Field>
      {error && <p className="error">{error}</p>}
      <button className="btn full" disabled={busy}>{busy ? 'Please wait…' : creating ? 'Create account' : 'Log in'}</button>
      <p className="switch">
        <button type="button" className="link" onClick={() => { setCreating(!creating); setError('') }}>
          {creating ? 'Already have an account? Log in' : 'New here? Create an account'}
        </button>
      </p>
    </form>
  )
}

// A pop-up version, so people do not lose what they typed
export function LoginModal({ title, onClose, onDone }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title}>
        <button className="close" onClick={onClose} aria-label="Close">×</button>
        <h2>{title}</h2>
        <p className="muted">Your form is saved. You will not lose what you typed.</p>
        <LoginForm onDone={onDone} />
      </div>
    </div>
  )
}

export default function Login() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { state } = useLocation()
  useEffect(() => { if (user) navigate(state?.from || '/', { replace: true }) }, [user, navigate, state])

  return (
    <div className="panel narrow">
      <h1>Log in</h1>
      <p className="muted">Log in with your USN, mobile number and date of birth. First time? Create an account in a few seconds.</p>
      <LoginForm />
      <p className="muted"><Link to="/">Back to home</Link></p>
    </div>
  )
}
