import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowRight,
  BadgeCheck,
  BriefcaseBusiness,
  Clock3,
  ExternalLink,
  FileCheck2,
  GraduationCap,
  Languages,
  MapPin,
  ShieldCheck,
  Users,
  Wrench,
} from 'lucide-react'
import { publicApiRequest, resolveApiAssetUrl } from '../auth'
import './EngineerPublicProfilePage.css'

const VERIFICATION_LABELS = [
  ['identity', 'Identity verified'],
  ['education', 'Education verified'],
  ['portfolio', 'Portfolio verified'],
  ['references', 'References verified'],
  ['certification', 'Certification verified'],
  ['licence', 'Licence verified'],
  ['expertVetted', 'Expert vetted'],
]

function ProfileTags({ title, icon: Icon, values }) {
  if (!values?.length) return null
  return (
    <section className="engineer-public-section">
      <h2><Icon size={19} aria-hidden="true" />{title}</h2>
      <ul className="engineer-public-tags">
        {values.map(value => <li key={value}>{value}</li>)}
      </ul>
    </section>
  )
}

export default function EngineerPublicProfilePage() {
  const { slug } = useParams()
  const [profile, setProfile] = useState(null)
  const [loadedSlug, setLoadedSlug] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    publicApiRequest(`/engineers/${encodeURIComponent(slug)}`)
      .then(result => {
        if (!result.data?.engineerProfile) throw new Error('The engineer profile response is invalid.')
        if (active) {
          setProfile(result.data.engineerProfile)
          setError('')
          setLoadedSlug(slug)
        }
      })
      .catch(requestError => {
        if (active) {
          setError(requestError.message || 'Unable to load this engineer profile.')
          setProfile(null)
          setLoadedSlug(slug)
        }
      })

    return () => { active = false }
  }, [slug])

  if (loadedSlug !== slug) {
    return <main className="engineer-public-state" role="status">Loading engineer profile…</main>
  }
  if (error || !profile) {
    return (
      <main className="engineer-public-state">
        <h1>Engineer profile unavailable</h1>
        <p role="alert">{error || 'This engineer profile could not be found.'}</p>
        <Link to="/find-engineers">Browse engineers</Link>
      </main>
    )
  }

  const verificationBadges = VERIFICATION_LABELS
    .filter(([key]) => profile.verification?.[key])
    .map(([, label]) => label)

  return (
    <main className="engineer-public-profile">
      <div className="engineer-public-container">
        <nav className="engineer-public-breadcrumbs" aria-label="Breadcrumb">
          <Link to="/">Home</Link><span aria-hidden="true">/</span>
          <Link to="/find-engineers">Engineers</Link><span aria-hidden="true">/</span>
          <span aria-current="page">{profile.fullName}</span>
        </nav>

        <section className="engineer-public-hero">
          <div className="engineer-public-identity">
            {profile.profilePhotoUrl
              ? <img className="engineer-public-avatar" src={resolveApiAssetUrl(profile.profilePhotoUrl)} alt={profile.fullName} />
              : <div className="engineer-public-avatar engineer-public-avatar-fallback" aria-hidden="true">{profile.fullName.charAt(0)}</div>}
            <div>
              <span className="engineer-public-eyebrow"><BadgeCheck size={15} /> Verified engineer</span>
              <h1>
                {profile.fullName}
                <span className="engineer-public-verified">
                  <BadgeCheck size={18} aria-hidden="true" />
                  Verified
                </span>
              </h1>
              <p className="engineer-public-headline">{profile.headline}</p>
              <div className="engineer-public-meta">
                {profile.primaryDiscipline && <span><BriefcaseBusiness size={15} />{profile.primaryDiscipline}</span>}
                {profile.location && <span><MapPin size={15} />{profile.location}</span>}
                {profile.roleTitle && <span>{profile.roleTitle}</span>}
              </div>
            </div>
          </div>
          <aside className="engineer-public-summary">
            <span className={`engineer-public-availability is-${profile.availability}`}>
              <span aria-hidden="true" />{{
                open: profile.availableProjectSlots === 0
                  ? 'At capacity'
                  : `Open to ${profile.availableProjectSlots || 1} new project${(profile.availableProjectSlots || 1) === 1 ? '' : 's'}`,
                limited: 'Limited capacity',
                unavailable: 'Unavailable',
              }[profile.availability] || 'Availability not set'}
            </span>
            {profile.yearsExperience > 0 && <p><Clock3 size={16} /><strong>{profile.yearsExperience} years</strong> experience</p>}
            {profile.teamSize > 1 && <p><Users size={16} /><strong>Team of {profile.teamSize}</strong></p>}
            {profile.minimumProjectAmount > 0 && (
              <p><strong>From {profile.minimumProjectCurrency} {profile.minimumProjectAmount.toLocaleString()}</strong> / project</p>
            )}
            {profile.hourlyRate > 0 && (
              <p><strong>{profile.hourlyRateCurrency} {profile.hourlyRate.toLocaleString()}</strong> / hour</p>
            )}
            <Link to="/post-project" className="engineer-public-cta">
              Start a project <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </aside>
        </section>

        {verificationBadges.length > 0 && (
          <section className="engineer-public-verification" aria-label="Verified information">
            <h2><ShieldCheck size={18} /> Verified information</h2>
            <ul>{verificationBadges.map(badge => <li key={badge}><BadgeCheck size={15} />{badge}</li>)}</ul>
          </section>
        )}

        <div className="engineer-public-layout">
          <div className="engineer-public-main">
            <section className="engineer-public-section engineer-public-overview">
              <h2>About</h2>
              <p>{profile.overview}</p>
            </section>
            {profile.education?.length > 0 && (
              <section className="engineer-public-section">
                <h2><GraduationCap size={19} aria-hidden="true" />Education</h2>
                <div className="engineer-public-education">
                  {profile.education.map((item, index) => (
                    <article key={`${item.degree}-${item.institution}-${index}`}>
                      <h3>{item.degree}</h3>
                      <p className="engineer-public-education-institution">{item.institution} · {item.fieldOfStudy}</p>
                      {(item.startYear || item.endYear) && (
                        <p>{item.startYear || '—'} – {item.endYear || 'Present'}</p>
                      )}
                      {item.grade && <p>Grade: {item.grade}</p>}
                      {item.description && <p>{item.description}</p>}
                    </article>
                  ))}
                </div>
              </section>
            )}
            <ProfileTags title="Specialisations" icon={BriefcaseBusiness} values={profile.specializations} />
            <ProfileTags title="Software & tools" icon={Wrench} values={profile.softwareTools} />
            <ProfileTags title="Standards & codes" icon={FileCheck2} values={profile.standardsAndCodes} />
            <ProfileTags title="Industries served" icon={BriefcaseBusiness} values={profile.industriesServed} />
            <ProfileTags title="Typical deliverables" icon={FileCheck2} values={profile.typicalDeliverables} />
            {profile.credentials?.length > 0 && (
              <ProfileTags title="Credentials and licences" icon={ShieldCheck} values={profile.credentials} />
            )}

            {profile.portfolio?.length > 0 && (
              <section className="engineer-public-section">
                <h2><FileCheck2 size={19} aria-hidden="true" />Selected work</h2>
                <div className="engineer-public-portfolio">
                  {profile.portfolio.map((item, index) => (
                    <article key={`${item.title}-${index}`}>
                      <h3>{item.title}</h3>
                      {item.description && <p>{item.description}</p>}
                      {item.url && (
                        <a href={item.url} target="_blank" rel="noreferrer">
                          View work sample <ExternalLink size={14} aria-hidden="true" />
                        </a>
                      )}
                    </article>
                  ))}
                </div>
              </section>
            )}
          </div>

          <aside className="engineer-public-sidebar">
            {profile.secondaryDisciplines?.length > 0 && (
              <section className="engineer-public-section">
                <h2>Also works in</h2>
                <ul className="engineer-public-plain-list">{profile.secondaryDisciplines.map(value => <li key={value}>{value}</li>)}</ul>
              </section>
            )}
            {profile.languages?.length > 0 && (
              <section className="engineer-public-section">
                <h2><Languages size={18} />Languages</h2>
                <ul className="engineer-public-plain-list">{profile.languages.map(value => <li key={value}>{value}</li>)}</ul>
              </section>
            )}
            {profile.deliveryModes?.length > 0 && (
              <section className="engineer-public-section">
                <h2>Delivery modes</h2>
                <ul className="engineer-public-plain-list">{profile.deliveryModes.map(value => <li key={value}>{value}</li>)}</ul>
              </section>
            )}
          </aside>
        </div>
      </div>
    </main>
  )
}
