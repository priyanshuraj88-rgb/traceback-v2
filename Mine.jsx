import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { call } from '../api.js'
import { Contact } from '../components.jsx'
import { saved } from '../utils.js'

export default function Mine() {
  const reports = saved('reports')
  const [claims, setClaims] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all(saved('claims').map(async (c) => ({ ...c, info: await call('get_claim', { p_claim: c.id }) })))
      .then(setClaims)
      .catch((e) => setError(e.message))
  }, [])

  return (
    <div className="narrow">
      <h1>My activity</h1>
      <p className="muted">Saved on this device and browser only.</p>

      <h2>My reports</h2>
      {reports.length === 0 && <p className="muted">Nothing yet. <Link to="/report">Report an item</Link>.</p>}
      {reports.map((r) => (
        <div className="panel row" key={r.id}>
          <Link to={`/item/${r.id}`}>{r.title}</Link>
          <Link className="btn ghost" to={`/manage/${r.id}`}>Manage</Link>
        </div>
      ))}

      <h2>My requests</h2>
      {error && <p className="error">{error}</p>}
      {!claims && !error && <p className="muted">Loading…</p>}
      {claims?.length === 0 && <p className="muted">You have not sent any requests.</p>}
      {claims?.map((c) => (
        <div className="panel" key={c.id}>
          {c.info ? (
            <>
              <Link to={`/item/${c.info.item_id}`}>{c.info.title}</Link>
              <p className="muted">Status: <b>{c.info.status}</b></p>
              {c.info.contact_phone && <Contact name={c.info.contact_name} phone={c.info.contact_phone} title={c.info.title} />}
            </>
          ) : <p className="muted">{c.title}: this report was removed.</p>}
        </div>
      ))}
    </div>
  )
}
