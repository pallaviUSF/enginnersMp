import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CalendarClock, Pencil, Plus, Trash2 } from 'lucide-react'
import { authRequest, apiRequest, getAuthToken } from '../auth'

function formatUpdatedAt(value) {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString()
}

export default function DashboardPage() {
  const navigate = useNavigate()
  const [profile, setProfile] = useState(null)
  const [error, setError] = useState('')
  const [projects, setProjects] = useState([])
  const [projectsLoading, setProjectsLoading] = useState(true)
  const [projectsError, setProjectsError] = useState('')
  const [projectNotice, setProjectNotice] = useState('')
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleteError, setDeleteError] = useState('')
  const [deletingProjectId, setDeletingProjectId] = useState('')

  useEffect(() => {
    if (!getAuthToken()) {
      navigate('/login', { replace: true })
      return undefined
    }

    let active = true
    authRequest('/me')
      .then(async result => {
        if (!active) return
        if (result.role === 'vendor') {
          navigate('/vendor/dashboard', { replace: true })
          return
        }
        if (result.role !== 'contractor') {
          navigate('/', { replace: true })
          return
        }
        setProfile(result)
        try {
          const projectResult = await apiRequest('/projects')
          if (!Array.isArray(projectResult.data?.projects)) {
            throw new Error('The server returned an invalid project list.')
          }
          if (active) setProjects(projectResult.data.projects)
        } catch (requestError) {
          if (!active) return
          setProjectsError(requestError.message || 'Unable to load your projects.')
          if (!getAuthToken()) navigate('/login', { replace: true })
        } finally {
          if (active) setProjectsLoading(false)
        }
      })
      .catch(requestError => {
        if (!active) return
        setError(requestError.message || 'Unable to load your dashboard.')
        if (!getAuthToken()) navigate('/login', { replace: true })
      })

    return () => { active = false }
  }, [navigate])

  useEffect(() => {
    if (!deleteTarget) return undefined

    function handleKeyDown(event) {
      if (event.key === 'Escape' && !deletingProjectId) setDeleteTarget(null)
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [deleteTarget, deletingProjectId])

  async function deleteProject() {
    if (!deleteTarget) return
    const project = deleteTarget
    const id = project.projectId || project._id
    setDeleteError('')
    setDeletingProjectId(id)
    try {
      await apiRequest(`/projects/${encodeURIComponent(id)}`, { method: 'DELETE' })
      setProjects(current => current.filter(item => (item.projectId || item._id) !== id))
      setProjectNotice(`Project “${project.title || id}” deleted.`)
      setDeleteTarget(null)
    } catch (requestError) {
      setDeleteError(requestError.message || 'Unable to delete this project.')
    } finally {
      setDeletingProjectId('')
    }
  }

  return (
    <div className="page-wrapper auth-page-wrapper">
      <section className="auth-card dashboard-card" aria-labelledby="dashboard-title">
        <div className="auth-header">
          <img src="/logo-hexagon.png" alt="engineers logo" className="login-brand-logo" />
          <h1 id="dashboard-title" className="login-title">Dashboard</h1>
          <p className="login-subtitle">
            {profile ? `Welcome back, ${profile.fullName}.` : 'Your engineering workspace.'}
          </p>
        </div>
        {error && <p className="auth-notice auth-notice-error" role="alert">{error}</p>}
        {!profile && !error && <p className="auth-loading" role="status">Loading your dashboard…</p>}
        {profile && (
          <>
            <div className="profile-summary">
              <span>Account role</span><strong>{profile.role}</strong>
              <span>Account status</span><strong>{profile.status}</strong>
              <span>Email address</span><strong>{profile.email}</strong>
            </div>
            <div className="dashboard-actions">
              <Link to="/profile" className="btn-primary auth-submit-btn">Manage profile</Link>
              <Link to="/change-password" className="btn-outline">Change password</Link>
            </div>
          </>
        )}

        {profile && (
          <section className="dashboard-projects" id="my-projects" aria-labelledby="my-projects-title">
            <header className="dashboard-projects-header">
              <div>
                <h2 id="my-projects-title">My projects</h2>
                <p>Manage your drafts and published projects.</p>
              </div>
              <Link to="/post-project" className="dashboard-create-project">
                <Plus size={16} aria-hidden="true" />
                New project
              </Link>
            </header>

            {projectNotice && <p className="dashboard-project-notice" role="status">{projectNotice}</p>}
            {projectsError && <p className="auth-notice auth-notice-error" role="alert">{projectsError}</p>}
            {projectsLoading && <p className="auth-loading" role="status">Loading your projects…</p>}
            {!projectsLoading && !projectsError && projects.length === 0 && (
              <p className="dashboard-project-empty">You haven’t created any projects yet.</p>
            )}

            {!projectsLoading && !projectsError && projects.length > 0 && (
              <div className="dashboard-project-list">
                {projects.map(project => {
                  const id = project.projectId || project._id
                  return (
                    <article className="dashboard-project-item" key={id}>
                      <div className="dashboard-project-info">
                        <div>
                          <h3>{project.title || 'Untitled project'}</h3>
                          <span>{id} · {project.discipline || 'Engineering project'}</span>
                        </div>
                        <span className={`dashboard-project-status is-${project.status || 'draft'}`}>
                          {project.status || 'draft'}
                        </span>
                      </div>
                      <div className="dashboard-project-meta">
                        <span><CalendarClock size={14} aria-hidden="true" /> Updated {formatUpdatedAt(project.updatedAt || project.createdAt)}</span>
                        <span>{project.currentStep ? `Step ${project.currentStep} of 10` : 'Project brief'}</span>
                      </div>
                      <div className="dashboard-project-actions">
                        {project.status === 'published' && (
                          <Link to={`/dashboard/projects/${encodeURIComponent(id)}/proposals`} className="dashboard-project-edit">
                            Review proposals
                          </Link>
                        )}
                        <Link to={`/post-project?edit=${encodeURIComponent(id)}`} className="dashboard-project-edit">
                          <Pencil size={15} aria-hidden="true" />
                          Edit
                        </Link>
                        <button
                          type="button"
                          className="dashboard-project-delete"
                          onClick={() => {
                            setDeleteError('')
                            setDeleteTarget(project)
                          }}
                        >
                          <Trash2 size={15} aria-hidden="true" />
                          Delete
                        </button>
                      </div>
                    </article>
                  )
                })}
              </div>
            )}
          </section>
        )}
      </section>

      {deleteTarget && (
        <div className="project-delete-backdrop" onMouseDown={event => {
          if (event.target === event.currentTarget && !deletingProjectId) setDeleteTarget(null)
        }}>
          <section className="project-delete-dialog" role="dialog" aria-modal="true" aria-labelledby="delete-project-title">
            <div className="project-delete-icon"><Trash2 size={22} aria-hidden="true" /></div>
            <h2 id="delete-project-title">Delete this project?</h2>
            <p>“{deleteTarget.title || deleteTarget.projectId}” will be permanently deleted.</p>
            {deleteError && <p className="auth-notice auth-notice-error" role="alert">{deleteError}</p>}
            <div className="project-delete-actions">
              <button type="button" className="btn-outline" disabled={Boolean(deletingProjectId)} onClick={() => setDeleteTarget(null)}>
                Keep project
              </button>
              <button type="button" className="btn-primary" disabled={Boolean(deletingProjectId)} onClick={deleteProject}>
                {deletingProjectId ? 'Deleting…' : 'Delete project'}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  )
}
