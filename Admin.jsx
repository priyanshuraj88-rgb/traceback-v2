import { useState } from 'react'
import { Link } from 'react-router-dom'
import { call } from '../api.js'
import { Badge, Field } from '../components.jsx'

export default function Admin() {
  const [password, setPassword] = useState('')
  const [items, setItems] = useState(null)
  const [users, setUsers] = useState([])
  const [error, setError] = useState('')

  async function load(e) {
    e?.preventDefault()
    setError('')
    try {
      const result = await call('admin_list', { p_password: password })
      setItems(result.items)
      setUsers(result.users)
    } catch (err) {
      setError(err.message)
    }
  }

  async function remove(item) {
    if (!confirm(`Delete "${item.title}"?`)) return
    try {
      await call('admin_delete', { p_password: password, p_id: item.id })
      await load()
    } catch (err) {
      setError(err.message)
    }
  }

  async function removeUser(user) {
    if (!confirm(`Delete the account of ${user.name} (${user.usn})? They can register again.`)) return
    try {
      await call('admin_delete_user', { p_password: password, p_usn: user.usn })
      await load()
    } catch (err) {
      setError(err.message)
    }
  }

  if (!items) {
    return (
      <form className="panel narrow" onSubmit={load}>
        <h1>Admin</h1>
        <Field label="Admin password">
          <input required type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        {error && <p className="error">{error}</p>}
        <button className="btn full">Sign in</button>
      </form>
    )
  }

  return (
    <div className="narrow">
      <h1>All reports ({items.length})</h1>
      {error && <p className="error">{error}</p>}
      {items.map((i) => (
        <div className="panel row" key={i.id}>
          <div>
            <Badge item={i} /> <Link to={`/item/${i.id}`}>{i.title}</Link>
            <p className="muted">{i.reporter_name} · {i.usn} · {i.phone}</p>
          </div>
          <button className="btn danger" onClick={() => remove(i)}>Delete</button>
        </div>
      ))}

      <h2>Accounts ({users.length})</h2>
      <p className="muted">Delete an account if a student typed the wrong date of birth, so they can register again.</p>
      {users.map((u) => (
        <div className="panel row" key={u.usn}>
          <div>{u.name}<p className="muted">{u.usn} · {u.phone}</p></div>
          <button className="btn danger" onClick={() => removeUser(u)}>Delete</button>
        </div>
      ))}
    </div>
  )
}
