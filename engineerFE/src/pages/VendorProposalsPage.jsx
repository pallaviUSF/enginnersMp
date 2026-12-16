import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, BriefcaseBusiness } from 'lucide-react'
import { apiRequest, authRequest, getAuthToken } from '../auth'

function formatDate(value) {
  if (!value) return 'Recently submitted'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'Recently submitted' : date.toLocaleDateString()
}

export default function VendorProposalsPage() {
  const navigate = useNavigate()
  const [proposals, setProposals] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [withdrawingId, setWithdrawingId] = useState('')

  useEffect(() => {
    if (!getAuthToken()) {
      navigate('/login?redirect=%2Fvendor%2Fproposals', { replace: true })
      return undefined
    }

    let active = true
    async function loadProposals() {
      try {
        const profile = await authRequest('/me')
        if (!active) return
        if (profile.role !== 'vendor') {
          navigate('/dashboard', { replace: true })
          return
        }

        const result = await apiRequest('/projects/proposals/mine')
        if (!Array.isArray(result.data?.proposals)) {
          throw new Error('The server returned an invalid proposal list.')
        }
        if (active) setProposals(result.data.proposals)
      } catch (requestError) {
        if (!active) return
        setError(requestError.message || 'Unable to load your proposals.')
        if (!getAuthToken()) navigate('/login?redirect=%2Fvendor%2Fproposals', { replace: true })
      } finally {
        if (active) setLoading(false)
      }
    }

    loadProposals()
    return () => { active = false }
  }, [navigate])

  async function withdrawProposal(proposalId) {
    setWithdrawingId(proposalId)
    setError('')
    try {
      const result = await apiRequest(`/projects/proposals/${encodeURIComponent(proposalId)}/withdraw`, {
        method: 'PATCH',
      })
      setProposals(current => current.map(proposal => (
        proposal.proposalId === proposalId ? { ...proposal, ...result.data.proposal } : proposal
      )))
    } catch (requestError) {
      setError(requestError.message || 'Unable to withdraw this proposal.')
    } finally {
      setWithdrawingId('')
    }
  }

  return (
    <main className="vendor-workspace-page">
      <div className="container-wide">
        <Link to="/vendor/dashboard" className="vendor-workspace-back"><ArrowLeft size={16} /> Vendor workspace</Link>
        <header className="vendor-workspace-header">
          <div>
            <span className="vendor-workspace-eyebrow">Vendor workspace</span>
            <h1>My proposals</h1>
            <p>Track each proposal and respond to project status updates.</p>
          </div>
        </header>

        {error && <p className="auth-notice auth-notice-error" role="alert">{error}</p>}
        {loading && <p className="auth-loading" role="status">Loading your proposals…</p>}
        {!loading && !error && proposals.length === 0 && (
          <section className="vendor-workspace-empty">
            <BriefcaseBusiness size={28} />
            <h2>No proposals yet</h2>
            <p>Browse open projects and submit a proposal to get started.</p>
            <Link to="/projects" className="emp-btn emp-btn-primary emp-btn-md">Browse projects</Link>
          </section>
        )}

        {!loading && proposals.length > 0 && (
          <div className="vendor-proposal-list">
            {proposals.map(proposal => (
              <article className="vendor-proposal-card" key={proposal.proposalId}>
                <header className="vendor-proposal-card-header">
                  <div>
                    <span className="vendor-proposal-id">{proposal.proposalId}</span>
                    <h2>{proposal.project?.title || 'Project no longer available'}</h2>
                  </div>
                  <span className={`vendor-proposal-status is-${proposal.status}`}>{proposal.status}</span>
                </header>
                {proposal.project && (
                  <Link to={`/projects/${encodeURIComponent(proposal.project.projectId)}`} className="vendor-proposal-project-link">
                    View project details
                  </Link>
                )}
                <p className="vendor-proposal-date">Submitted {formatDate(proposal.createdAt)}</p>
                <p className="vendor-proposal-cover-letter">{proposal.coverLetter}</p>
                <dl className="vendor-proposal-facts">
                  <div><dt>Proposed budget</dt><dd>{proposal.proposedBudget || 'Not specified'}</dd></div>
                  <div><dt>Delivery timeline</dt><dd>{proposal.deliveryTimeline || 'Not specified'}</dd></div>
                </dl>
                {['submitted', 'shortlisted'].includes(proposal.status) && (
                  <button
                    type="button"
                    className="vendor-proposal-withdraw"
                    disabled={withdrawingId === proposal.proposalId}
                    onClick={() => withdrawProposal(proposal.proposalId)}
                  >
                    {withdrawingId === proposal.proposalId ? 'Withdrawing…' : 'Withdraw proposal'}
                  </button>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  )
}
