import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Check, UserRound, X } from 'lucide-react'
import { apiRequest, getAuthToken } from '../auth'

const reviewActions = [
  { status: 'shortlisted', label: 'Shortlist', icon: Check },
  { status: 'accepted', label: 'Accept', icon: Check },
  { status: 'rejected', label: 'Reject', icon: X },
]

export default function ProjectProposalsPage() {
  const { projectId } = useParams()
  const navigate = useNavigate()
  const [project, setProject] = useState(null)
  const [proposals, setProposals] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [updatingId, setUpdatingId] = useState('')

  useEffect(() => {
    if (!getAuthToken()) {
      navigate(`/login?redirect=${encodeURIComponent(`/dashboard/projects/${projectId}/proposals`)}`, { replace: true })
      return undefined
    }

    let active = true
    apiRequest(`/projects/${encodeURIComponent(projectId)}/proposals`)
      .then(result => {
        if (!result.data?.project || !Array.isArray(result.data?.proposals)) {
          throw new Error('The server returned invalid project proposals.')
        }
        if (!active) return
        setProject(result.data.project)
        setProposals(result.data.proposals)
      })
      .catch(requestError => {
        if (!active) return
        setError(requestError.message || 'Unable to load project proposals.')
        if (!getAuthToken()) navigate('/login', { replace: true })
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => { active = false }
  }, [navigate, projectId])

  async function updateStatus(proposalId, status) {
    setUpdatingId(proposalId)
    setError('')
    try {
      const result = await apiRequest(`/projects/proposals/${encodeURIComponent(proposalId)}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      })
      setProposals(current => current.map(proposal => (
        proposal.proposalId === proposalId ? { ...proposal, ...result.data.proposal } : proposal
      )))
    } catch (requestError) {
      setError(requestError.message || 'Unable to update this proposal.')
    } finally {
      setUpdatingId('')
    }
  }

  return (
    <main className="vendor-workspace-page">
      <div className="container-wide">
        <Link to="/dashboard" className="vendor-workspace-back"><ArrowLeft size={16} /> My projects</Link>
        <header className="vendor-workspace-header">
          <div>
            <span className="vendor-workspace-eyebrow">Project owner workspace</span>
            <h1>{project ? `Proposals for ${project.title}` : 'Project proposals'}</h1>
            <p>Review submissions and update each proposal’s status.</p>
          </div>
        </header>

        {error && <p className="auth-notice auth-notice-error" role="alert">{error}</p>}
        {loading && <p className="auth-loading" role="status">Loading project proposals…</p>}
        {!loading && !error && proposals.length === 0 && (
          <section className="vendor-workspace-empty">
            <h2>No proposals yet</h2>
            <p>New submissions for this project will appear here.</p>
          </section>
        )}

        {!loading && proposals.length > 0 && (
          <div className="vendor-proposal-list">
            {proposals.map(proposal => (
              <article className="vendor-proposal-card" key={proposal.proposalId}>
                <header className="vendor-proposal-card-header">
                  <div className="vendor-proposal-vendor">
                    <span className="vendor-workspace-card-icon"><UserRound size={20} /></span>
                    <div>
                      <span className="vendor-proposal-id">{proposal.proposalId}</span>
                      <h2>
                        {proposal.vendor?.accountType === 'firm'
                          ? proposal.vendor.companyName || proposal.vendor.fullName
                          : proposal.vendor?.fullName || 'Vendor profile unavailable'}
                      </h2>
                      {proposal.vendor?.accountType === 'firm' && proposal.vendor.fullName && (
                        <span className="vendor-proposal-contact-name">{proposal.vendor.fullName}</span>
                      )}
                    </div>
                  </div>
                  <span className={`vendor-proposal-status is-${proposal.status}`}>{proposal.status}</span>
                </header>
                {proposal.vendor && (
                  <div className="vendor-proposal-tags">
                    {[proposal.vendor.disciplineFamily, ...(proposal.vendor.serviceList || []), ...(proposal.vendor.skillsList || [])]
                      .filter(Boolean)
                      .slice(0, 12)
                      .map((item, index) => <span key={`${item}-${index}`}>{item}</span>)}
                  </div>
                )}
                <p className="vendor-proposal-cover-letter">{proposal.coverLetter}</p>
                <dl className="vendor-proposal-facts">
                  <div><dt>Proposed budget</dt><dd>{proposal.proposedBudget || 'Not specified'}</dd></div>
                  <div><dt>Delivery timeline</dt><dd>{proposal.deliveryTimeline || 'Not specified'}</dd></div>
                </dl>
                {['submitted', 'shortlisted'].includes(proposal.status) && (
                  <div className="vendor-proposal-review-actions">
                    {reviewActions.map(({ status, label, icon: Icon }) => (
                      <button
                        key={status}
                        type="button"
                        className={`vendor-proposal-review-button is-${status}`}
                        disabled={Boolean(updatingId)}
                        onClick={() => updateStatus(proposal.proposalId, status)}
                      >
                        <Icon size={15} aria-hidden="true" />
                        {updatingId === proposal.proposalId ? 'Updating…' : label}
                      </button>
                    ))}
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  )
}
