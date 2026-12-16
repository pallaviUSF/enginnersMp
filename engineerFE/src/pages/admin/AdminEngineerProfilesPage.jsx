import { useEffect, useState } from 'react'
import { ShieldCheck, UserRoundCheck } from 'lucide-react'
import { apiRequest } from '../../auth'

const VERIFICATION_LABELS = {
  identity: 'Identity',
  education: 'Education',
  portfolio: 'Portfolio',
  references: 'References',
  certification: 'Certification',
  licence: 'Licence',
  expertVetted: 'Expert vetted',
}

export default function AdminEngineerProfilesPage() {
  const [profiles, setProfiles] = useState([])
  const [verification, setVerification] = useState({})
  const [reviewNotes, setReviewNotes] = useState({})
  const [loading, setLoading] = useState(true)
  const [savingUid, setSavingUid] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    let active = true
    apiRequest('/admin/engineer-profiles/pending')
      .then(result => {
        if (!Array.isArray(result.data.engineerProfiles)) {
          throw new Error('The engineer profile response is invalid.')
        }
        if (!active) return
        setProfiles(result.data.engineerProfiles)
        setVerification(Object.fromEntries(result.data.engineerProfiles.map(profile => [
          profile.uid,
          { ...(profile.engineerProfile?.verification || {}) },
        ])))
      })
      .catch(requestError => {
        if (active) setError(requestError.message || 'Unable to load engineer profiles for review.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => { active = false }
  }, [])

  async function reviewProfile(profile, reviewStatus) {
    const reviewNote = reviewNotes[profile.uid] || ''
    if (reviewStatus === 'rejected' && !reviewNote.trim()) {
      setError(`Add review feedback before rejecting ${profile.fullName}'s profile.`)
      return
    }

    setSavingUid(profile.uid)
    setError('')
    setSuccess('')
    try {
      await apiRequest(`/admin/engineer-profiles/${profile.uid}/review`, {
        method: 'PATCH',
        body: JSON.stringify({
          reviewStatus,
          reviewNote,
          verification: verification[profile.uid] || {},
        }),
      })
      setProfiles(current => current.filter(item => item.uid !== profile.uid))
      setSuccess(`${profile.fullName}'s profile was ${reviewStatus}.`)
    } catch (requestError) {
      setError(requestError.message || 'Unable to save the profile review.')
    } finally {
      setSavingUid('')
    }
  }

  return (
    <>
      <header className="admin-dashboard-header">
        <div>
          <h1>Engineer profiles</h1>
          <p className="admin-page-description">Review profile claims before publication and mark only credentials you have verified.</p>
        </div>
        <span className="admin-secure-badge">{profiles.length} awaiting review</span>
      </header>

      {success && <p className="admin-success" role="status">{success}</p>}
      {error && <p className="admin-error" role="alert">{error}</p>}
      {loading && <p className="admin-loading" role="status">Loading profiles…</p>}
      {!loading && profiles.length === 0 && !error && (
        <section className="admin-panel">
          <p className="admin-table-message">There are no engineer profiles awaiting review.</p>
        </section>
      )}

      {!loading && profiles.map(profile => {
        const engineer = profile.engineerProfile || {}
        return (
          <section className="admin-panel admin-engineer-review-card" key={profile.uid}>
            <header>
              <div>
                <h2>{profile.fullName}</h2>
                <p>{engineer.headline || 'No headline provided'}</p>
                <span>{profile.disciplineFamily} · {[profile.city, profile.state, profile.country].filter(Boolean).join(', ')}</span>
              </div>
              <span className="admin-status-tag">Pending review</span>
            </header>

            <p className="admin-engineer-review-overview">{engineer.overview}</p>
            <div className="admin-engineer-review-details">
              <div><strong>Role</strong><span>{engineer.roleTitle || '—'}</span></div>
              <div><strong>Experience</strong><span>{engineer.yearsExperience} years</span></div>
              <div><strong>Availability</strong><span>{engineer.availability}</span></div>
              <div><strong>Openings</strong><span>{engineer.availableProjectSlots}</span></div>
              <div><strong>Team size</strong><span>{engineer.teamSize}</span></div>
              <div><strong>Delivery mode</strong><span>{engineer.deliveryModes?.join(', ') || '—'}</span></div>
              <div><strong>Languages</strong><span>{engineer.languages?.join(', ') || '—'}</span></div>
              <div><strong>Minimum project</strong><span>{engineer.minimumProjectCurrency} {engineer.minimumProjectAmount}</span></div>
              <div><strong>Hourly rate</strong><span>{engineer.hourlyRateCurrency} {engineer.hourlyRate}</span></div>
            </div>

            {[
              ['Specializations', engineer.specializations],
              ['Software & tools', engineer.softwareTools],
              ['Standards & codes', engineer.standardsAndCodes],
              ['Industries served', engineer.industriesServed],
              ['Typical deliverables', engineer.typicalDeliverables],
              ['Credentials claimed', engineer.credentials],
            ].map(([label, values]) => (
              <p className="admin-engineer-review-list" key={label}>
                <strong>{label}:</strong> {values?.join(', ') || '—'}
              </p>
            ))}

            {engineer.education?.length > 0 && (
              <div className="admin-engineer-review-portfolio">
                <strong>Education history</strong>
                {engineer.education.map((item, index) => (
                  <article key={`${item.degree}-${item.institution}-${index}`}>
                    <strong>{item.degree}</strong>
                    <p>{item.institution} · {item.fieldOfStudy}</p>
                    {(item.startYear || item.endYear) && <p>{item.startYear || '—'} – {item.endYear || 'Present'}</p>}
                    {item.grade && <p>Grade: {item.grade}</p>}
                    {item.description && <p>{item.description}</p>}
                  </article>
                ))}
              </div>
            )}

            {engineer.portfolio?.length > 0 && (
              <div className="admin-engineer-review-portfolio">
                <strong>Portfolio submissions</strong>
                {engineer.portfolio.map((item, index) => (
                  <article key={`${item.title}-${index}`}>
                    <strong>{item.title}</strong>
                    <p>{item.description}</p>
                    {item.url && <a href={item.url} target="_blank" rel="noreferrer">Open portfolio link</a>}
                  </article>
                ))}
              </div>
            )}

            <fieldset className="admin-engineer-verification">
              <legend><ShieldCheck size={17} aria-hidden="true" /> Confirmed verification badges</legend>
              {Object.entries(VERIFICATION_LABELS).map(([field, label]) => (
                <label key={field}>
                  <input
                    type="checkbox"
                    checked={Boolean(verification[profile.uid]?.[field])}
                    onChange={event => setVerification(current => ({
                      ...current,
                      [profile.uid]: {
                        ...(current[profile.uid] || {}),
                        [field]: event.target.checked,
                      },
                    }))}
                  />
                  {label}
                </label>
              ))}
            </fieldset>

            <label className="admin-engineer-review-feedback">
              <span>Review feedback (required to reject)</span>
              <textarea
                rows={3}
                maxLength={2000}
                value={reviewNotes[profile.uid] || ''}
                onChange={event => setReviewNotes(current => ({ ...current, [profile.uid]: event.target.value }))}
                placeholder="Tell the engineer what needs attention or why it was rejected."
              />
            </label>
            <div className="admin-engineer-review-actions">
              <button
                type="button"
                className="admin-secondary-button"
                disabled={Boolean(savingUid)}
                onClick={() => reviewProfile(profile, 'rejected')}
              >
                {savingUid === profile.uid ? 'Saving…' : 'Request changes'}
              </button>
              <button
                type="button"
                className="admin-primary-button"
                disabled={Boolean(savingUid)}
                onClick={() => reviewProfile(profile, 'approved')}
              >
                {savingUid === profile.uid ? 'Saving…' : <><UserRoundCheck size={16} /> Approve profile</>}
              </button>
            </div>
          </section>
        )
      })}
    </>
  )
}
