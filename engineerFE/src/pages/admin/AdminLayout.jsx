import { useEffect, useState } from 'react'
import { BriefcaseBusiness, CheckCircle2, CircleHelp, ClipboardList, FileText, LayoutDashboard, LogOut, ShieldCheck, UserRound, Users, X } from 'lucide-react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { authRequest, clearAuthToken, getAuthToken, PROFILE_UPDATED_EVENT, resolveApiAssetUrl } from '../../auth'
import './admin.css'

export default function AdminLayout({ children }) {
  const navigate = useNavigate()
  const location = useLocation()
  const [profile, setProfile] = useState(null)
  const [error, setError] = useState('')
  const [confirmLogout, setConfirmLogout] = useState(false)
  const toastMessage = location.state?.adminToast || ''

  useEffect(() => {
    if (!toastMessage) return undefined

    const timeoutId = window.setTimeout(
      () => navigate(location.pathname, { replace: true, state: null }),
      4000,
    )
    return () => window.clearTimeout(timeoutId)
  }, [location.pathname, navigate, toastMessage])

  useEffect(() => {
    if (!getAuthToken()) {
      navigate('/admin', { replace: true })
      return undefined
    }

    let active = true
    authRequest('/admin/me')
      .then(result => {
        if (active && result.role === 'admin') setProfile(result)
        else if (active) {
          clearAuthToken()
          navigate('/admin', { replace: true })
        }
      })
      .catch(requestError => {
        if (!active) return
        if (requestError.message === 'Admin access required' || !getAuthToken()) {
          clearAuthToken()
          navigate('/admin', { replace: true })
          return
        }
        setError(requestError.message || 'Unable to verify administrator access.')
      })

    return () => { active = false }
  }, [navigate])

  useEffect(() => {
    function handleProfileUpdate(event) {
      if (event.detail && typeof event.detail === 'object') {
        setProfile(current => current ? { ...current, ...event.detail } : current)
      }
    }

    window.addEventListener(PROFILE_UPDATED_EVENT, handleProfileUpdate)
    return () => window.removeEventListener(PROFILE_UPDATED_EVENT, handleProfileUpdate)
  }, [])

  useEffect(() => {
    if (!confirmLogout) return undefined

    function handleKeyDown(event) {
      if (event.key === 'Escape') setConfirmLogout(false)
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [confirmLogout])

  async function handleLogout() {
    try {
      await authRequest('/logout', { method: 'POST' })
    } catch (logoutError) {
      console.error('Admin logout error:', logoutError)
    } finally {
      clearAuthToken()
      navigate('/admin', { replace: true })
    }
  }

  if (!profile) {
    return (
      <div className="admin-login-page">
        <p className={error ? 'admin-error' : 'admin-loading'} role={error ? 'alert' : 'status'}>
          {error || 'Verifying administrator access…'}
        </p>
      </div>
    )
  }

  return (
    <div className="admin-dashboard">
      {toastMessage && (
        <div className="admin-toast" role="status" aria-live="polite">
          <CheckCircle2 size={19} aria-hidden="true" />
          <span>{toastMessage}</span>
          <button type="button" aria-label="Dismiss notification" onClick={() => navigate(location.pathname, { replace: true, state: null })}>
            <X size={17} aria-hidden="true" />
          </button>
        </div>
      )}

      {/* 1. PERMANENT COMMON SIDEBAR */}
      <aside className="admin-sidebar">
        <NavLink className="admin-sidebar-brand" to="/admin/dashboard">
          <img src="/logo-hexagon.png" alt="Engineers Marketplace" className="admin-sidebar-logo" />
          <small>ADMIN</small>
        </NavLink>

        <p className="admin-nav-label">Workspace</p>
        <nav className="admin-sidebar-links">
          <NavLink className={({ isActive }) => `admin-sidebar-link${isActive ? ' active' : ''}`} to="/admin/dashboard">
            <LayoutDashboard size={18} />
            <span>Overview</span>
          </NavLink>
          <NavLink className={({ isActive }) => `admin-sidebar-link${isActive ? ' active' : ''}`} to="/admin/users">
            <Users size={18} />
            <span>Users</span>
          </NavLink>
          <NavLink className={({ isActive }) => `admin-sidebar-link${isActive ? ' active' : ''}`} to="/admin/projects">
            <ClipboardList size={18} />
            <span>Projects</span>
          </NavLink>
          <NavLink className={({ isActive }) => `admin-sidebar-link${isActive ? ' active' : ''}`} to="/admin/project-types">
            <BriefcaseBusiness size={18} />
            <span>Project Types</span>
          </NavLink>
          <NavLink className={({ isActive }) => `admin-sidebar-link${isActive ? ' active' : ''}`} to="/admin/project-templates">
            <FileText size={18} />
            <span>Project Templates</span>
          </NavLink>
          <NavLink className={({ isActive }) => `admin-sidebar-link${isActive ? ' active' : ''}`} to="/admin/project-faqs">
            <CircleHelp size={18} />
            <span>Project FAQs</span>
          </NavLink>
          <NavLink className={({ isActive }) => `admin-sidebar-link${isActive ? ' active' : ''}`} to="/admin/engineer-profiles">
            <ShieldCheck size={18} />
            <span>Engineer Profiles</span>
          </NavLink>
          <NavLink className={({ isActive }) => `admin-sidebar-link${isActive ? ' active' : ''}`} to="/admin/profile">
            <UserRound size={18} />
            <span>My Profile</span>
          </NavLink>
        </nav>

        <div className="admin-sidebar-bottom">
          <NavLink className="admin-sidebar-user" to="/admin/profile" aria-label="Edit administrator profile">
            <span className="admin-avatar">
              {profile.profilePhotoUrl ? <img src={resolveApiAssetUrl(profile.profilePhotoUrl)} alt="" /> : profile.fullName?.charAt(0)?.toUpperCase() || 'A'}
            </span>
            <div>
              <span>{profile.fullName}</span>
              <small>Administrator</small>
            </div>
          </NavLink>
          <button type="button" className="admin-logout-button" onClick={() => setConfirmLogout(true)}>
            <LogOut size={16} />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* 2. MAIN CONTENT WRAPPER */}
      <div className="admin-dashboard-main">
        {/* COMMON TOPBAR / HEADER */}
        <header className="admin-topbar">
          <div className="admin-topbar-title">
            <span>ENGINEERS MARKETPLACE</span>
            <strong>Admin Console</strong>
          </div>
          <div className="admin-topbar-profile">
            <span className="admin-session-badge">Active Session</span>
            <span className="admin-avatar">
              {profile.profilePhotoUrl ? <img src={resolveApiAssetUrl(profile.profilePhotoUrl)} alt="" /> : profile.fullName?.charAt(0)?.toUpperCase() || 'A'}
            </span>
            <strong style={{ fontSize: '0.88rem', color: '#0b3161' }}>{profile.fullName}</strong>
          </div>
        </header>

        {/* 3. DYNAMIC CENTER CONTENT ONLY */}
        <main className="admin-page-content">
          {children}
        </main>

        {/* COMMON FOOTER */}
        <footer className="admin-footer">
          <span>© {new Date().getFullYear()} Engineers Marketplace. All rights reserved.</span>
        </footer>
      </div>

      {/* Logout Confirmation Dialog */}
      {confirmLogout && (
        <div className="admin-dialog-backdrop" onMouseDown={event => {
          if (event.target === event.currentTarget) setConfirmLogout(false)
        }}>
          <section className="admin-dialog" role="dialog" aria-modal="true" aria-labelledby="admin-logout-title">
            <div className="admin-dialog-icon">
              <LogOut size={24} aria-hidden="true" />
            </div>
            <h2 id="admin-logout-title">Sign out of admin?</h2>
            <p>You will need to sign in again to access the admin panel.</p>
            <div className="admin-dialog-actions">
              <button type="button" className="admin-btn-secondary" onClick={() => setConfirmLogout(false)}>Stay signed in</button>
              <button type="button" className="admin-btn-primary" onClick={handleLogout}>Sign out</button>
            </div>
          </section>
        </div>
      )}
    </div>
  )
}
