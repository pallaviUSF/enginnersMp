import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowRight, BriefcaseBusiness, FileText, UserRound } from 'lucide-react'
import { apiRequest, authRequest, getAuthToken } from '../auth'
import './VendorDashboardPage.css'

export default function VendorDashboardPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [profile, setProfile] = useState(null)
  const [error, setError] = useState('')
  const [relatedProjects, setRelatedProjects] = useState([])
  const [relatedProjectsLoading, setRelatedProjectsLoading] = useState(true)
  const [relatedProjectsError, setRelatedProjectsError] = useState('')

  useEffect(() => {
    if (!getAuthToken()) {
      navigate('/login?redirect=%2Fvendor%2Fdashboard', { replace: true })
      return undefined
    }

    let active = true
    authRequest('/me')
      .then(async result => {
        if (!active) return
        if (result.role !== 'vendor') {
          navigate('/dashboard', { replace: true })
          return
        }
        setProfile(result)
        if (result.accountType === 'engineer') {
          try {
            const recommendations = await apiRequest('/projects/recommended?limit=6')
            if (!Array.isArray(recommendations.data?.projects)) {
              throw new Error('The server returned an invalid related-project list.')
            }
            if (active) setRelatedProjects(recommendations.data.projects)
          } catch (requestError) {
            if (active) setRelatedProjectsError(requestError.message || 'Unable to load related projects.')
          }
        }
      })
      .catch(requestError => {
        if (!active) return
        setError(requestError.message || 'Unable to load your vendor workspace.')
        if (!getAuthToken()) navigate('/login?redirect=%2Fvendor%2Fdashboard', { replace: true })
      })
      .finally(() => {
        if (active) setRelatedProjectsLoading(false)
      })

    return () => { active = false }
  }, [navigate])

  useEffect(() => {
    if (location.hash !== '#related-projects' || profile?.accountType !== 'engineer') return undefined

    const timeoutId = window.setTimeout(() => {
      document.getElementById('related-projects')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 0)
    return () => window.clearTimeout(timeoutId)
  }, [location.hash, profile?.accountType])

  return (
    <main className="vendor-workspace-page">
      <div className="container-wide">
        <header className="vendor-workspace-header">
          <div>
            <span className="vendor-workspace-eyebrow">{profile?.accountType === 'engineer' ? 'Engineer workspace' : 'Vendor workspace'}</span>
            <h1>{profile ? `Welcome, ${profile.fullName}` : 'Your engineering workspace'}</h1>
            <p>{profile?.accountType === 'engineer'
              ? 'Find project posts that match your engineering profile and manage your proposals.'
              : 'Browse published projects, manage your proposals, and keep your profile current.'}</p>
          </div>
        </header>

        {error && <p className="auth-notice auth-notice-error" role="alert">{error}</p>}
        {!profile && !error && <p className="auth-loading" role="status">Loading your workspace…</p>}

        {profile && (
          <div className="vendor-workspace-grid">
            <Link to="/projects" className="vendor-workspace-card">
              <span className="vendor-workspace-card-icon"><BriefcaseBusiness size={22} /></span>
              <h2>Browse projects</h2>
              <p>Find published engineering projects that match your skills and services.</p>
              <span className="vendor-workspace-card-link">View projects <ArrowRight size={16} /></span>
            </Link>
            <Link to="/vendor/proposals" className="vendor-workspace-card">
              <span className="vendor-workspace-card-icon"><FileText size={22} /></span>
              <h2>My proposals</h2>
              <p>Review submitted proposals and track client decisions.</p>
              <span className="vendor-workspace-card-link">Manage proposals <ArrowRight size={16} /></span>
            </Link>
            <Link to="/profile" className="vendor-workspace-card">
              <span className="vendor-workspace-card-icon"><UserRound size={22} /></span>
              <h2>My profile</h2>
              <p>Update your professional profile, services, and work samples.</p>
              <span className="vendor-workspace-card-link">Manage profile <ArrowRight size={16} /></span>
            </Link>
          </div>
        )}

        {profile?.accountType === 'engineer' && (
          <section className="vendor-related-projects" id="related-projects" aria-labelledby="vendor-related-projects-title">
            <header>
              <div>
                <span className="vendor-workspace-eyebrow">Matched to your profile</span>
                <h2 id="vendor-related-projects-title">Related project posts</h2>
                <p>Recommendations use your discipline, specializations, tools, codes, and industries.</p>
              </div>
              <Link to="/projects" className="vendor-related-all-link">Browse all projects <ArrowRight size={16} /></Link>
            </header>

            {relatedProjectsLoading && <p className="auth-loading" role="status">Finding projects for your profile…</p>}
            {relatedProjectsError && <p className="auth-notice auth-notice-error" role="alert">{relatedProjectsError}</p>}
            {!relatedProjectsLoading && !relatedProjectsError && relatedProjects.length === 0 && (
              <div className="vendor-related-empty">
                <h3>No matching project posts yet</h3>
                <p>Complete your discipline, skills, and specializations to improve project matching, or browse all open projects.</p>
                <Link to="/projects">Browse open projects</Link>
              </div>
            )}
            {!relatedProjectsLoading && !relatedProjectsError && relatedProjects.length > 0 && (
              <div className="vendor-related-list">
                {relatedProjects.map(project => (
                  <article className="vendor-related-card" key={project.projectId}>
                    <div className="vendor-related-card-heading">
                      <div>
                        <span>{project.discipline || 'Engineering project'}</span>
                        <h3><Link to={`/projects/${encodeURIComponent(project.projectId)}`}>{project.title}</Link></h3>
                      </div>
                      <strong>{project.budget || 'Budget to be discussed'}</strong>
                    </div>
                    <p className="vendor-related-reasons">{project.matchReasons?.join(' · ')}</p>
                    <div className="vendor-related-meta">
                      <span>{project.location || 'Location flexible'}</span>
                      <span>{project.workMode || 'Work mode flexible'}</span>
                      <span>{project.timeline || 'Timeline not specified'}</span>
                    </div>
                    <Link className="vendor-related-view-link" to={`/projects/${encodeURIComponent(project.projectId)}`}>
                      View project post <ArrowRight size={15} />
                    </Link>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}
      </div>
    </main>
  )
}
