import { Link } from 'react-router-dom'
import { niceDate } from './utils.js'

export function Card({ item }) {
  return (
    <Link to={`/item/${item.id}`} className={`card ${item.status === 'returned' ? 'returned' : item.type}`}>
      <div className="thumb">
        {item.photo_url ? <img src={item.photo_url} alt="" loading="lazy" /> : <span>No photo</span>}
      </div>
      <div className="card-body">
        <Badge item={item} />
        <h3>{item.title}</h3>
        <p>{item.location}</p>
        <p>{niceDate(item.event_date)} · {item.category}</p>
      </div>
    </Link>
  )
}

export function Badge({ item }) {
  if (item.status === 'returned') return <span className="badge returned">Returned</span>
  return <span className={`badge ${item.type}`}>{item.type === 'lost' ? 'Lost' : 'Found'}</span>
}

export function Field({ label, hint, children }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  )
}

// Name, USN and mobile number, used by both forms
export function PersonFields({ nameKey = 'name', values, set }) {
  return (
    <>
      <Field label="Your name">
        <input required minLength="2" maxLength="60" autoComplete="name" value={values[nameKey]} onChange={set(nameKey)} />
      </Field>
      <div className="two">
        <Field label="USN">
          <input required pattern="[A-Za-z0-9]{5,15}" title="Letters and numbers only" placeholder="1RN23CS001"
            value={values.usn} onChange={set('usn')} />
        </Field>
        <Field label="Mobile number">
          <input required type="tel" inputMode="numeric" pattern="[6-9][0-9]{9}" title="10-digit mobile number"
            maxLength="10" value={values.phone} onChange={set('phone')} />
        </Field>
      </div>
    </>
  )
}

export function Contact({ name, phone, title }) {
  const text = encodeURIComponent(`Hi ${name}, this is about "${title}" on TraceBack.`)
  return (
    <div className="actions">
      <a className="btn" href={`tel:+91${phone}`}>Call {phone}</a>
      <a className="btn ghost" href={`https://wa.me/91${phone}?text=${text}`} target="_blank" rel="noreferrer">WhatsApp</a>
    </div>
  )
}
