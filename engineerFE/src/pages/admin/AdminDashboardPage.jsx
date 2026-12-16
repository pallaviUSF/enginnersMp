import { useEffect, useState } from 'react'
import { ArrowRight, BriefcaseBusiness, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { apiRequest } from '../../auth'

export default function AdminDashboardPage() {
  const [counts, setCounts] = useState({ users: 0, projectTypes: 0, activeProjectTypes: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    Promise.all([
      apiRequest('/admin/users?page=1&limit=1'),
      apiRequest('/admin/project-types'),
    ])
      .then(([usersResult, typesResult]) => {
        if (!active) return
        const projectTypes = typesResult.data.projectTypes
        setCounts({
          users: usersResult.data.pagination.total,
          projectTypes: projectTypes.length,
          activeProjectTypes: projectTypes.filter(projectType => projectType.isActive).length,
        })
      })
      .catch(requestError => {
        if (active) setError(requestError.message || 'Unable to load dashboard totals.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => { active = false }
  }, [])

  return (
    <>
      <header className="admin-dashboard-header">
        <div>
          <h1>Dashboard</h1>
          <p className="admin-page-description">A clear overview of your marketplace administration.</p>
        </div>
        <span className="admin-secure-badge">Admin workspace</span>
      </header>

      {error && <p className="admin-error admin-dashboard-error" role="alert">{error}</p>}

      <section className="admin-stats-grid" aria-label="Marketplace totals">
        <article className="admin-stat-card">
          <span className="admin-stat-icon"><Users size={24} aria-hidden="true" /></span>
          <div>
            <p>Total users</p>
            <strong>{loading ? '…' : counts.users.toLocaleString()}</strong>
            <Link to="/admin/users">Review user accounts <ArrowRight size={16} aria-hidden="true" /></Link>
          </div>
        </article>
        <article className="admin-stat-card">
          <span className="admin-stat-icon"><BriefcaseBusiness size={24} aria-hidden="true" /></span>
          <div>
            <p>Project types</p>
            <strong>{loading ? '…' : counts.projectTypes.toLocaleString()}</strong>
            <span>{loading ? 'Loading active types' : `${counts.activeProjectTypes} active and available to clients`}</span>
            <Link to="/admin/project-types">Manage project types <ArrowRight size={16} aria-hidden="true" /></Link>
          </div>
        </article>
      </section>

      <section className="admin-overview-note">
        <h2>Manage your marketplace</h2>
        <p>Use the sidebar to search user accounts, review account status, or maintain project types available in the project form.</p>
      </section>
    </>
  )
}
