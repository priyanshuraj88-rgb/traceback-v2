import { useEffect, useState } from 'react'
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import Home from './pages/Home.jsx'
import Report from './pages/Report.jsx'
import Item from './pages/Item.jsx'
import Manage from './pages/Manage.jsx'
import Mine from './pages/Mine.jsx'
import Admin from './pages/Admin.jsx'
import Poster from './pages/Poster.jsx'

export default function App() {
  const [theme, setTheme] = useState(document.documentElement.dataset.theme || 'light')
  const { pathname } = useLocation()

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try { localStorage.setItem('theme', theme) } catch { /* storage blocked */ }
  }, [theme])
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])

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
          <button className="icon" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}>
            {theme === 'dark' ? '☀️' : '🌙'}
          </button>
        </div>
      </header>

      <main className="wrap">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/report" element={<Report />} />
          <Route path="/item/:id" element={<Item />} />
          <Route path="/manage/:id" element={<Manage />} />
          <Route path="/my" element={<Mine />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/poster" element={<Poster />} />
          <Route path="/poster/:id" element={<Poster />} />
          <Route path="*" element={<p className="empty">Page not found. <Link to="/">Go home</Link></p>} />
        </Routes>
      </main>

      <footer className="wrap">
        <span>TraceBack · RNS Institute of Technology</span>
        <span><Link to="/poster">Notice board poster</Link> · <Link to="/admin">Admin</Link></span>
      </footer>
    </>
  )
}
