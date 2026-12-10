import { useEffect, useState } from 'react'
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import Home from './pages/Home.jsx'
import Report from './pages/Report.jsx'
import Item from './pages/Item.jsx'
import Manage from './pages/Manage.jsx'
import Mine from './pages/Mine.jsx'
import Admin from './pages/Admin.jsx'
import Poster from './pages/Poster.jsx'
import Login from './pages/Login.jsx'
import { useAuth } from './auth.jsx'

export default function App() {
  const [theme, setTheme] = useState(document.documentElement.dataset.theme || 'light')
  const { pathname, hash } = useLocation()
  const { user } = useAuth()

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try { localStorage.setItem('theme', theme) } catch { /* storage blocked */ }
  }, [theme])
  useEffect(() => {
    if (hash) setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' }), 50)
    else window.scrollTo(0, 0)
  }, [pathname, hash])

  return (
    <>
      <header>
        <div className="wrap bar">
          <Link to="/" className="brand">
            <img src="/favicon.svg" alt="" />
            <span>
              <b>TraceBack</b>
              <small>RNS Institute of Technology</small>
            </span>
          </Link>
          <nav>
            <NavLink to="/" end>Browse</NavLink>
            <NavLink to="/report">Report</NavLink>
            <NavLink to="/my">My activity</NavLink>
          </nav>
          <div className="tools">
            {user
              ? <Link to="/my" className="chip" title="My activity">👤 {user.name.split(' ')[0]}</Link>
              : <Link to="/login" className="btn small">Login</Link>}
            <button className="icon" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}>
              {theme === 'dark' ? '☀️' : '🌙'}
            </button>
          </div>
        </div>
      </header>

      <main className="wrap">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/report" element={<Report />} />
          <Route path="/item/:id" element={<Item />} />
          <Route path="/manage/:id" element={<Manage />} />
          <Route path="/my" element={<Mine />} />
          <Route path="/login" element={<Login />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/poster" element={<Poster />} />
          <Route path="/poster/:id" element={<Poster />} />
          <Route path="*" element={<p className="empty">Page not found. <Link to="/">Go home</Link></p>} />
        </Routes>
      </main>

      <footer>
        <div className="wrap foot">
          <div className="foot-about">
            <Link to="/" className="brand">
              <img src="/favicon.svg" alt="" />
              <span><b>TraceBack</b><small>Campus lost and found</small></span>
            </Link>
            <p>A simple place for students and staff of RNS Institute of Technology to report, search and return lost belongings.</p>
          </div>
          <div>
            <h4>Explore</h4>
            <Link to="/">Browse items</Link>
            <Link to="/report?type=lost">Report a lost item</Link>
            <Link to="/report?type=found">Report a found item</Link>
            <Link to="/my">My activity</Link>
          </div>
          <div>
            <h4>Help</h4>
            <Link to="/#how">How it works</Link>
            <Link to="/#safety">Safety tips</Link>
            <Link to="/poster">Notice board poster</Link>
          </div>
          <div>
            <h4>Staff</h4>
            <Link to="/admin">Admin login</Link>
            <p className="muted">Admins can remove fake or duplicate reports.</p>
          </div>
        </div>
        <div className="wrap foot-bottom">
          <span>© {new Date().getFullYear()} TraceBack · RNS Institute of Technology</span>
          <span>A college project</span>
        </div>
      </footer>
    </>
  )
}
