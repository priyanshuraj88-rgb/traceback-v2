import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { call } from '../api.js'
import { useAuth } from '../auth.jsx'
import { Badge, Contact } from '../components.jsx'
import { LoginForm } from './Login.jsx'

export default function Mine() {
  const { user, ready, signOut } = useAuth()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    setData(null)
    setError('')
    if (user) call('my_activity').then(setData).catch((e) => setError(e.message))
  }, [user?.usn])

  if (!ready) return <p className="empty">Loading…</p>

  if (!user) {
    return (
      <div className="panel narrow">
        <h1>My activity</h1>
        <p className="muted">Log in to see your reports and requests on any device.</p>
        <LoginForm />
      </div>
    )
  }

  return (
    <div className="narrow">
      <div className="panel account">
        <div>
          <h1>{user.name}</h1>
          <p className="muted">{user.usn} · {user.phone}</p>
        </div>
        <button className="btn ghost" onClick={signOut}>Log out</button>
      </div>

      {error && <p className="error">{error}</p>}
      {!data && !error && <p className="muted">Loading…</p>}

      {data && (
        <>
          <h2>My reports</h2>
          {data.reports.length === 0 && <p className="muted">Nothing yet. <Link to="/report">Report an item</Link>.</p>}
          {data.reports.map((r) => (
            <div className="panel row" key={r.id}>
              <div><Badge item={r} /> <Link to={`/item/${r.id}`}>{r.title}</Link></div>
              <Link className="btn ghost" to={`/manage/${r.id}`}>Manage</Link>
            </div>
          ))}

          <h2>My requests</h2>
          {data.claims.length === 0 && <p className="muted">You have not sent any requests.</p>}
          {data.claims.map((c) => (
            <div className="panel" key={c.id}>
              <Link to={`/item/${c.item_id}`}>{c.title}</Link>
              <p className="muted">Status: <b>{c.status}</b></p>
              {c.contact_phone && <Contact name={c.contact_name} phone={c.contact_phone} title={c.title} />}
            </div>
          ))}
        </>
      )}
    </div>
  )
}
