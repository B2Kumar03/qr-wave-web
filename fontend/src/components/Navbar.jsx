import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import './Navbar.css'

export default function Navbar() {
  const { user, signOut, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const [dropOpen, setDropOpen] = useState(false)

  const handleSignOut = () => {
    signOut(); setDropOpen(false); navigate('/')
  }

  const isActive = (path) => location.pathname === path

  return (
    <nav className="navbar">
      <div className="nav-inner container">
        <Link to="/" className="nav-logo">
          <div className="nav-logo-icon">
            <svg viewBox="0 0 22 22" fill="none">
              <rect x="2" y="2" width="7" height="7" rx="1.5" fill="white"/>
              <rect x="13" y="2" width="7" height="7" rx="1.5" fill="white"/>
              <rect x="2" y="13" width="7" height="7" rx="1.5" fill="white"/>
              <rect x="13" y="14" width="3" height="3" rx=".5" fill="white"/>
              <rect x="18" y="14" width="2" height="2" rx=".4" fill="white" opacity=".7"/>
              <rect x="13" y="19" width="2" height="2" rx=".4" fill="white" opacity=".7"/>
              <rect x="18" y="19" width="2" height="2" rx=".4" fill="white"/>
            </svg>
          </div>
          <span className="nav-logo-text">QR<span>Wave</span></span>
        </Link>

        <div className={`nav-links ${menuOpen ? 'open' : ''}`}>
          <Link to="/#features" className="nav-link" onClick={() => setMenuOpen(false)}>Features</Link>
          <Link to="/#pricing" className="nav-link" onClick={() => setMenuOpen(false)}>Pricing</Link>
          {isAuthenticated && (
            <>
              <Link to="/dashboard" className={`nav-link ${isActive('/dashboard') ? 'active' : ''}`} onClick={() => setMenuOpen(false)}>Dashboard</Link>
              <Link to="/editor" className={`nav-link ${isActive('/editor') ? 'active' : ''}`} onClick={() => setMenuOpen(false)}>QR Editor</Link>
              <Link to="/history" className={`nav-link ${isActive('/history') ? 'active' : ''}`} onClick={() => setMenuOpen(false)}>History</Link>
            </>
          )}
        </div>

        <div className="nav-actions">
          {isAuthenticated ? (
            <div className="nav-user">
              <button className="nav-avatar-btn" onClick={() => setDropOpen(d => !d)}>
                <img src={user?.avatar} alt={user?.name} className="nav-avatar" />
                <span className="nav-user-name hide-mobile">{user?.name?.split(' ')[0]}</span>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="6 9 12 15 18 9"/></svg>
              </button>
              {dropOpen && (
                <>
                  <div className="nav-drop-overlay" onClick={() => setDropOpen(false)} />
                  <div className="nav-dropdown">
                    <div className="nav-drop-user">
                      <img src={user?.avatar} alt={user?.name} />
                      <div>
                        <div className="nav-drop-name">{user?.name}</div>
                        <div className="nav-drop-email">{user?.email}</div>
                      </div>
                    </div>
                    <div className="nav-drop-divider" />
                    <Link to="/dashboard" className="nav-drop-item" onClick={() => setDropOpen(false)}>
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
                      Dashboard
                    </Link>
                    <Link to="/editor" className="nav-drop-item" onClick={() => setDropOpen(false)}>
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 013 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
                      QR Editor
                    </Link>
                    <Link to="/history" className="nav-drop-item" onClick={() => setDropOpen(false)}>
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                      History
                    </Link>
                    <div className="nav-drop-divider" />
                    <button className="nav-drop-item danger" onClick={handleSignOut}>
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
                      Sign Out
                    </button>
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="nav-auth-btns">
              <Link to="/signin" className="btn btn-ghost btn-sm">Sign In</Link>
              <Link to="/signup" className="btn btn-primary btn-sm">Get Started</Link>
            </div>
          )}
          <button className="nav-hamburger" onClick={() => setMenuOpen(m => !m)}>
            <span /><span /><span />
          </button>
        </div>
      </div>
    </nav>
  )
}
