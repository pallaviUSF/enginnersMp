import { useEffect, useState } from 'react'
import { Eye, Search, X } from 'lucide-react'
import { apiRequest } from '../../auth'

const PAGE_SIZE = 10
const PROJECT_STATUSES = ['all', 'draft', 'published', 'completed', 'archived']

function formatDate(value) {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString()
}

function displayValue(value) {
  if (Array.isArray(value)) return value.length > 0 ? value.join(', ') : '—'
  if (typeof value === 'boolean') return value ? 'Yes' : 'No'
  return typeof value === 'string' && value.trim() ? value : '—'
}

export default function AdminProjectsPage() {
  const [projects, setProjects] = useState([])
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 1 })
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedProjectId, setSelectedProjectId] = useState('')
  const [selectedProject, setSelectedProject] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState('')

  function openProjectDetails(projectId) {
    setSelectedProject(null)
    setDetailLoading(true)
    setDetailError('')
    setSelectedProjectId(projectId)
  }

  useEffect(() => {
    let active = true
    const timer = setTimeout(() => {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(PAGE_SIZE),
        status,
      })
      if (search.trim()) params.set('search', search.trim())

      setLoading(true)
      setError('')
      apiRequest(`/admin/projects?${params}`)
        .then(result => {
          if (!active) return
          if (!Array.isArray(result.data?.projects) || !result.data?.pagination) {
            throw new Error('The server returned an invalid project list.')
          }
          setProjects(result.data.projects)
          setPagination(result.data.pagination)
        })
        .catch(requestError => {
          if (active) setError(requestError.message || 'Unable to load projects.')
        })
        .finally(() => {
          if (active) setLoading(false)
        })
    }, 250)

    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [page, search, status])

  useEffect(() => {
    if (!selectedProjectId) return undefined

    let active = true
    apiRequest(`/admin/projects/${encodeURIComponent(selectedProjectId)}`)
      .then(result => {
        if (!active) return
        if (!result.data?.project) throw new Error('The server returned no project details.')
        setSelectedProject(result.data.project)
      })
      .catch(requestError => {
        if (active) setDetailError(requestError.message || 'Unable to load project details.')
      })
      .finally(() => {
        if (active) setDetailLoading(false)
      })

    return () => { active = false }
  }, [selectedProjectId])

  useEffect(() => {
    if (!selectedProjectId) return undefined

    function handleKeyDown(event) {
      if (event.key === 'Escape') setSelectedProjectId('')
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [selectedProjectId])

  const firstItem = pagination.total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1
  const lastItem = Math.min(page * PAGE_SIZE, pagination.total)

  return (
    <>
      <header className="admin-dashboard-header">
        <div>
          <h1>Projects</h1>
          <p>Review every project, including drafts and published statements of work.</p>
        </div>
        <span className="admin-secure-badge">Total projects: {pagination.total}</span>
      </header>

      {error && <p className="admin-error" role="alert">{error}</p>}

      <section className="admin-panel">
        <div className="admin-section-heading">
          <h2>All projects <span className="admin-result-count">{pagination.total}</span></h2>
        </div>
        <div className="admin-toolbar">
          <div>
            <label className="admin-search">
              <Search size={17} aria-hidden="true" />
              <input
                type="search"
                value={search}
                maxLength={100}
                onChange={event => {
                  setSearch(event.target.value)
                  setPage(1)
                }}
                placeholder="Search title, ID, email or discipline"
                aria-label="Search projects"
              />
            </label>
          </div>
          <div className="admin-filter-rights">
            <label className="admin-filter">
              <span>Status</span>
              <select value={status} onChange={event => { setStatus(event.target.value); setPage(1) }}>
                {PROJECT_STATUSES.map(value => (
                  <option value={value} key={value}>
                    {value === 'all' ? 'All statuses' : value.charAt(0).toUpperCase() + value.slice(1)}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr><th>Project</th><th>Client</th><th>Discipline</th><th>Insurance</th><th>Status</th><th>Budget</th><th>Updated</th><th>Review</th></tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan="8" className="admin-table-message">Loading projects…</td></tr>}
              {!loading && !error && projects.length === 0 && (
                <tr><td colSpan="8" className="admin-table-message">No projects match these filters.</td></tr>
              )}
              {!loading && !error && projects.map(project => (
                <tr key={project.projectId || project._id}>
                  <td>
                    <strong>{project.title || 'Untitled project'}</strong>
                    <span className="admin-user-email">{project.projectId || project._id}</span>
                  </td>
                  <td>{project.userEmail || '—'}</td>
                  <td>{project.discipline || '—'}</td>
                  <td>{Array.isArray(project.insuranceTypes) && project.insuranceTypes.length > 0
                    ? project.insuranceTypes.map(type => type === 'personal' ? 'Personal' : 'Professional').join(', ')
                    : '—'}</td>
                  <td>
                    <span className={`admin-status-tag ${['published', 'completed'].includes(project.status) ? 'is-active' : ''}`}>
                      {project.status || 'draft'}
                    </span>
                  </td>
                  <td>{project.budget || '—'}</td>
                  <td>{formatDate(project.updatedAt || project.createdAt)}</td>
                  <td>
                    <button
                      type="button"
                      className="admin-secondary-button admin-project-review-button"
                      onClick={() => openProjectDetails(project.projectId || project._id)}
                    >
                      <Eye size={16} aria-hidden="true" />
                      View details
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="admin-pagination">
          <span>Showing {firstItem}–{lastItem} of {pagination.total}</span>
          <div>
            <button type="button" className="admin-secondary-button" disabled={page <= 1 || loading} onClick={() => setPage(current => current - 1)}>Previous</button>
            <span>Page {page} of {pagination.totalPages}</span>
            <button type="button" className="admin-secondary-button" disabled={page >= pagination.totalPages || loading} onClick={() => setPage(current => current + 1)}>Next</button>
          </div>
        </div>
      </section>

      {selectedProjectId && (
        <div className="admin-dialog-backdrop" onMouseDown={event => {
          if (event.target === event.currentTarget) setSelectedProjectId('')
        }}>
          <section className="admin-dialog admin-project-detail-dialog" role="dialog" aria-modal="true" aria-labelledby="admin-project-detail-title">
            <header className="admin-type-dialog-header">
              <div>
                <p className="admin-eyebrow">PROJECT REVIEW</p>
                <h2 id="admin-project-detail-title">{selectedProject?.title || 'Project details'}</h2>
              </div>
              <button type="button" className="admin-icon-button" aria-label="Close project details" onClick={() => setSelectedProjectId('')}>
                <X size={19} aria-hidden="true" />
              </button>
            </header>
            {detailLoading && <p className="admin-loading" role="status">Loading project details…</p>}
            {detailError && <p className="admin-error" role="alert">{detailError}</p>}
            {selectedProject && (
              <dl className="admin-project-detail-grid">
                <div><dt>Project ID</dt><dd>{displayValue(selectedProject.projectId)}</dd></div>
                <div><dt>Status</dt><dd>{displayValue(selectedProject.status)}</dd></div>
                <div><dt>Client email</dt><dd>{displayValue(selectedProject.userEmail)}</dd></div>
                <div><dt>Client ID</dt><dd>{displayValue(selectedProject.userId)}</dd></div>
                <div><dt>Project types</dt><dd>{displayValue(selectedProject.selectedTypes)}</dd></div>
                <div><dt>Primary discipline</dt><dd>{displayValue(selectedProject.discipline)}</dd></div>
                <div><dt>Asset &amp; industry</dt><dd>{displayValue(selectedProject.assetIndustry)}</dd></div>
                <div><dt>Location</dt><dd>{displayValue(selectedProject.location)}</dd></div>
                <div><dt>Work mode</dt><dd>{displayValue(selectedProject.workMode)}</dd></div>
                <div><dt>Project size</dt><dd>{displayValue(selectedProject.projectScale)}</dd></div>
                <div><dt>Design codes &amp; standards</dt><dd>{displayValue(selectedProject.codeStandard)}</dd></div>
                <div><dt>Software &amp; tools</dt><dd>{displayValue(selectedProject.softwareTools)}</dd></div>
                <div><dt>Budget</dt><dd>{displayValue(selectedProject.budget)}</dd></div>
                <div><dt>Commercial model</dt><dd>{displayValue(selectedProject.commercialModel)}</dd></div>
                <div><dt>Timeline</dt><dd>{displayValue(selectedProject.timeline)}</dd></div>
                <div><dt>NDA required</dt><dd>{displayValue(selectedProject.ndaRequired)}</dd></div>
                <div><dt>NDA type</dt><dd>{selectedProject.ndaRequired ? (selectedProject.ndaType === 'other' ? 'Other NDA' : 'Platform NDA') : 'Not required'}</dd></div>
                <div><dt>Professional sign-off</dt><dd>{displayValue(selectedProject.professionalSignOffRequired)}</dd></div>
                <div><dt>Professional insurance</dt><dd>{displayValue(selectedProject.professionalInsuranceRequired)}</dd></div>
                {['personal', 'professional'].map(type => {
                  if (!(selectedProject.insuranceTypes || []).includes(type)) return null
                  const details = selectedProject[`${type}Insurance`] || {}
                  return (
                    <div className="is-full-width" key={type}>
                      <dt>{type === 'personal' ? 'Personal' : 'Professional'} insurance policy</dt>
                      <dd>
                        {[
                          details.policyName && `Policy: ${details.policyName}`,
                          details.policyNumber && `Number: ${details.policyNumber}`,
                          details.coverAmount && `Cover: ${details.coverAmount}`,
                          type === 'professional' && details.validity && `Valid until: ${details.validity}`,
                        ].filter(Boolean).join(' · ') || '—'}
                        {details.documentUrl && (
                          <> · <a href={details.documentUrl} target="_blank" rel="noreferrer">View policy document</a></>
                        )}
                      </dd>
                    </div>
                  )
                })}
                <div><dt>Created</dt><dd>{formatDate(selectedProject.createdAt)}</dd></div>
                <div><dt>Last updated</dt><dd>{formatDate(selectedProject.updatedAt)}</dd></div>
                <div className="is-full-width"><dt>Inputs &amp; source files</dt><dd>{displayValue(selectedProject.inputs)}</dd></div>
                <div className="is-full-width"><dt>Deliverables</dt><dd>{displayValue(selectedProject.deliverables)}</dd></div>
              </dl>
            )}
          </section>
        </div>
      )}
    </>
  )
}
