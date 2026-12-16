import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, CheckCircle2, FileText, LockKeyhole, Send } from 'lucide-react'
import { apiRequest, authRequest, getAuthToken } from '../auth'

function display(value) {
  return typeof value === 'string' && value.trim() ? value : 'Not specified'
}

function formatPostedDate(value) {
  if (!value) return 'Recently'
  const timestamp = new Date(value).getTime()
  if (!Number.isFinite(timestamp)) return 'Recently'
  const days = Math.floor(Math.max(0, Date.now() - timestamp) / 86400000)
  if (days === 0) return 'Today'
  return `${days} ${days === 1 ? 'day' : 'days'} ago`
}

export default function ProjectDetailPage() {
  const { projectId } = useParams()
  const [detail, setDetail] = useState({ projectId: '', project: null, error: '' })
  const [account, setAccount] = useState(() => ({
    status: getAuthToken() ? 'loading' : 'guest',
    role: null,
    error: '',
  }))
  const [proposalForm, setProposalForm] = useState({ coverLetter: '', proposedBudget: '', deliveryTimeline: '' })
  const [proposalResult, setProposalResult] = useState(null)
  const [proposalError, setProposalError] = useState('')
  const [submittingProposal, setSubmittingProposal] = useState(false)

  useEffect(() => {
    let active = true
    apiRequest(`/projects/open/${encodeURIComponent(projectId)}`)
      .then(result => {
        if (!result.data?.project) throw new Error('The server returned no project details.')
        if (active) setDetail({ projectId, project: result.data.project, error: '' })
      })
      .catch(requestError => {
        if (active) setDetail({ projectId, project: null, error: requestError.message || 'Unable to load this project.' })
      })

    return () => { active = false }
  }, [projectId])

  useEffect(() => {
    let active = true
    if (!getAuthToken()) return () => { active = false }
    authRequest('/me')
      .then(profile => {
        if (active) setAccount({ status: 'ready', role: profile.role, error: '' })
      })
      .catch(requestError => {
        if (active) setAccount({
          status: 'error',
          role: null,
          error: requestError.message || 'Unable to verify your account.',
        })
      })

    return () => { active = false }
  }, [])

  async function submitProposal(event) {
    event.preventDefault()
    setProposalError('')
    setSubmittingProposal(true)
    try {
      const result = await apiRequest(`/projects/${encodeURIComponent(project.projectId)}/proposals`, {
        method: 'POST',
        body: JSON.stringify(proposalForm),
      })
      setProposalResult(result.data.proposal)
    } catch (requestError) {
      setProposalError(requestError.message || 'Unable to submit your proposal.')
    } finally {
      setSubmittingProposal(false)
    }
  }

  const isLoaded = detail.projectId === projectId
  const loading = !isLoaded
  const error = isLoaded ? detail.error : ''
  const project = isLoaded ? detail.project : null

  if (loading) {
    return <main className="emp-project-detail-page"><div className="emp-project-detail-message" role="status">Loading project details…</div></main>
  }

  if (error || !project) {
    return (
      <main className="emp-project-detail-page">
        <div className="emp-project-detail-message" role="alert">
          <h1>Project details unavailable</h1>
          <p>{error || 'This published project could not be found.'}</p>
          <Link to="/projects" className="emp-btn emp-btn-primary emp-btn-md"><ArrowLeft size={16} /> Back to projects</Link>
        </div>
      </main>
    )
  }

  return (
    <main className="emp-project-detail-page">
      <div className="container-wide">
        <Link to="/projects" className="emp-project-detail-back"><ArrowLeft size={16} /> All projects</Link>
        <header className="emp-project-detail-hero">
          <div className="emp-project-detail-badges">
            <span>{project.projectScale || 'Project size not specified'}</span>
            <span>Published project</span>
            {project.professionalSignOffRequired && <span>Registered professional required</span>}
            {(project.insuranceTypes || []).map(type => (
              <span key={type}>{type === 'personal' ? 'Personal insurance' : 'Professional insurance'}</span>
            ))}
            {project.professionalInsuranceRequired && !project.insuranceTypes?.includes('professional') && <span>Professional insurance required</span>}
          </div>
          <h1>{project.title}</h1>
          <p className="emp-project-detail-id">{project.projectId} · Posted {formatPostedDate(project.createdAt)}</p>
          <div className="emp-project-detail-quickfacts">
            <span>{display(project.discipline)}</span>
            <span>{display(project.location)}</span>
            <span>{display(project.workMode)}</span>
            <span>{project.ndaRequired ? `${project.ndaType === 'other' ? 'Other NDA' : 'Platform NDA'} required` : 'Other NDA'}</span>
          </div>
        </header>

        <div className="emp-project-detail-layout">
          <div className="emp-project-detail-sections">
            <section className="emp-project-detail-section">
              <h2>Project overview</h2>
              <dl className="emp-project-detail-facts">
                <div><dt>Discipline</dt><dd>{display(project.discipline)}</dd></div>
                <div><dt>Disciplines</dt><dd>{display((project.disciplines || []).join(', ') || project.discipline)}</dd></div>
                <div><dt>Asset types</dt><dd>{display((project.assetTypes || []).join(', '))}</dd></div>
                <div><dt>Industry</dt><dd>{display(project.industry || project.assetIndustry)}</dd></div>
                <div><dt>Project size</dt><dd>{display(project.projectScale)}</dd></div>
                <div><dt>Work mode</dt><dd>{display(project.workMode)}</dd></div>
                <div><dt>Site / jurisdiction</dt><dd>{display([project.city, project.country, project.jurisdiction].filter(Boolean).join(', ') || project.location)}</dd></div>
                <div><dt>Timeline</dt><dd>{display(project.timeline)}</dd></div>
                <div><dt>Preferred start</dt><dd>{display(project.preferredStart)}</dd></div>
                <div><dt>Completion date</dt><dd>{display(project.completionDate)}</dd></div>
                <div><dt>Site attendance</dt><dd>{project.siteAttendanceRequired ? 'Required' : 'Not specified'}</dd></div>
              </dl>
            </section>

            <section className="emp-project-detail-section">
              <h2>Project type &amp; standards</h2>
              <div className="emp-project-detail-tags">
                {(project.selectedTypes || []).map(type => <span key={type}>{type}</span>)}
                {(project.softwareTools || []).map(tool => <span key={tool}>{tool}</span>)}
                {(project.codesAndStandards || []).map(code => <span key={`standard-${code}`}>{code}</span>)}
                {project.codeStandard && project.codeStandard.split(/[,;|]/).map(code => code.trim()).filter(Boolean).map(code => (
                  <span key={`legacy-standard-${code}`}>{code}</span>
                ))}
              </div>
            </section>

            {project.problemStatement && (
              <section className="emp-project-detail-section">
                <h2>Engineering problem</h2>
                <p>{project.problemStatement}</p>
              </section>
            )}

            <section className="emp-project-detail-section">
              <h2>Inputs &amp; source material</h2>
              {project.ndaRequired ? (
                <p className="emp-project-detail-nda-note"><LockKeyhole size={18} /> Source material is withheld from this public page because the project requires {project.ndaType === 'other' ? 'the client NDA' : 'the platform NDA'}.</p>
              ) : (
                <>
                  <div className="emp-project-detail-tags">
                    {(project.inputTypes || []).map(type => <span key={type}>{type}</span>)}
                  </div>
                  <p>{display(project.inputs)}</p>
                </>
              )}
            </section>

            <section className="emp-project-detail-section">
              <h2>Deliverables</h2>
              <div className="emp-project-detail-tags">
                {(project.deliverableTypes || []).map(deliverable => <span key={deliverable}>{deliverable}</span>)}
              </div>
              <p>{display(project.deliverables)}</p>
            </section>
          </div>

          <aside className="emp-project-detail-sidebar">
            <section className="emp-project-detail-budget">
              <span>Budget (USD)</span>
              <strong>{display(project.budget)}</strong>
              <p>{display(project.commercialModel)}</p>
              <div><span>Project size</span><b>{display(project.projectScale)}</b></div>
              <div><span>Duration</span><b>{display(project.timeline)}</b></div>
            </section>
            <section className="emp-project-detail-requirements">
              <h2>Professional requirements</h2>
              <p><CheckCircle2 size={16} /> {project.professionalSignOffRequired ? 'Professional registration/sign-off required' : 'No professional sign-off specified'}</p>
              <p><CheckCircle2 size={16} /> {project.professionalInsuranceRequired ? 'Professional indemnity insurance required' : 'Professional insurance not required'}</p>
              <p><CheckCircle2 size={16} /> {project.ndaRequired ? `${project.ndaType === 'other' ? 'Other NDA' : 'Platform NDA'} required` : 'Other NDA'}</p>
            </section>
            <section className="emp-project-detail-proposal">
              <div className="emp-project-detail-proposal-heading">
                <FileText size={19} aria-hidden="true" />
                <h2>Submit a proposal</h2>
              </div>
              {account.status === 'loading' && <p role="status">Checking your account…</p>}
              {account.status === 'error' && <p className="emp-project-detail-proposal-error" role="alert">{account.error}</p>}
              {account.status === 'guest' && (
                <div>
                  <p>Sign in with a vendor account to submit a proposal. You can browse project details without signing in.</p>
                  <div className="emp-project-detail-proposal-links">
                    <Link to={`/login?redirect=${encodeURIComponent(`/projects/${project.projectId}`)}`} className="emp-btn emp-btn-primary emp-btn-md">Vendor sign in</Link>
                    <Link to="/signup?role=vendor" className="emp-project-detail-vendor-signup">Create vendor account</Link>
                  </div>
                </div>
              )}
              {account.status === 'ready' && account.role !== 'vendor' && (
                <div>
                  <p>Submitting proposals requires a vendor account. Your current account can still browse projects and manage projects you own.</p>
                  <Link to="/signup?role=vendor" className="emp-project-detail-vendor-signup">Create a vendor account</Link>
                </div>
              )}
              {account.status === 'ready' && account.role === 'vendor' && proposalResult?.projectId === project.projectId && (
                <div className="emp-project-detail-proposal-success" role="status">
                  <CheckCircle2 size={20} />
                  <div>
                    <strong>Proposal submitted</strong>
                    <p>Reference {proposalResult.proposalId}. Track the decision in your proposal workspace.</p>
                    <Link to="/vendor/proposals">View my proposals</Link>
                  </div>
                </div>
              )}
              {account.status === 'ready' && account.role === 'vendor' && proposalResult?.projectId !== project.projectId && (
                <form className="emp-project-detail-proposal-form" onSubmit={submitProposal}>
                  <label>
                    <span>Proposal message</span>
                    <textarea
                      required
                      minLength={20}
                      maxLength={5000}
                      rows={5}
                      value={proposalForm.coverLetter}
                      onChange={event => setProposalForm(current => ({ ...current, coverLetter: event.target.value }))}
                      placeholder="Describe your relevant experience and how you would deliver this project."
                    />
                    <small>At least 20 characters</small>
                  </label>
                  <label>
                    <span>Proposed budget <small>(optional)</small></span>
                    <input
                      type="text"
                      maxLength={255}
                      value={proposalForm.proposedBudget}
                      onChange={event => setProposalForm(current => ({ ...current, proposedBudget: event.target.value }))}
                      placeholder="e.g. $5,000"
                    />
                  </label>
                  <label>
                    <span>Delivery timeline <small>(optional)</small></span>
                    <input
                      type="text"
                      maxLength={255}
                      value={proposalForm.deliveryTimeline}
                      onChange={event => setProposalForm(current => ({ ...current, deliveryTimeline: event.target.value }))}
                      placeholder="e.g. 4 weeks"
                    />
                  </label>
                  {proposalError && <p className="emp-project-detail-proposal-error" role="alert">{proposalError}</p>}
                  <button
                    type="submit"
                    className="emp-btn emp-btn-primary emp-btn-md"
                    disabled={submittingProposal || proposalForm.coverLetter.trim().length < 20}
                  >
                    <Send size={15} />
                    {submittingProposal ? 'Submitting…' : 'Submit proposal'}
                  </button>
                </form>
              )}
            </section>
          </aside>
        </div>

        <Link to="/projects" className="emp-project-detail-bottom-link"><ArrowRight size={16} /> Browse more projects</Link>
      </div>
    </main>
  )
}
