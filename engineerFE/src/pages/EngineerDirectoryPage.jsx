import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { BadgeCheck, BriefcaseBusiness, MapPin, Search } from 'lucide-react'
import { publicApiRequest, resolveApiAssetUrl } from '../auth'
import './EngineerDirectoryPage.css'

const PAGE_SIZE = 24

export default function EngineerDirectoryPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const search = searchParams.get('q') || ''
  const page = Math.max(1, Number(searchParams.get('page')) || 1)
  const [engineers, setEngineers] = useState([])
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 1 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    const timerId = window.setTimeout(() => {
      const params = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) })
      if (search.trim()) params.set('search', search.trim())

      setLoading(true)
      setError('')
      publicApiRequest(`/engineers?${params}`)
        .then(result => {
          if (!Array.isArray(result.data?.engineers) || !result.data?.pagination) {
            throw new Error('The server returned an invalid engineer directory.')
          }
          if (!active) return
          setEngineers(result.data.engineers)
          setPagination(result.data.pagination)
        })
        .catch(requestError => {
          if (active) setError(requestError.message || 'Unable to load engineer profiles.')
        })
        .finally(() => {
          if (active) setLoading(false)
        })
    }, 150)

    return () => {
      active = false
      window.clearTimeout(timerId)
    }
  }, [search, page])

  function updateSearch(value) {
    const params = new URLSearchParams(searchParams)
    if (value.trim()) params.set('q', value.trim())
    else params.delete('q')
    params.delete('page')
    setSearchParams(params, { replace: true })
  }

  function goToPage(nextPage) {
    const params = new URLSearchParams(searchParams)
    if (nextPage > 1) params.set('page', String(nextPage))
    else params.delete('page')
    setSearchParams(params)
  }

  return (
    <main className="engineer-directory">
      <div className="engineer-directory-container">
        <header className="engineer-directory-header">
          <span>ENGINEER DIRECTORY</span>
          <h1>Find verified engineers</h1>
          <p>Browse public profiles reviewed and approved by our team.</p>
        </header>

        <label className="engineer-directory-search">
          <Search size={18} aria-hidden="true" />
          <input
            type="search"
            value={search}
            maxLength={100}
            aria-label="Search engineers"
            placeholder="Search by name, discipline, or specialization"
            onChange={event => updateSearch(event.target.value)}
          />
        </label>

        {error && <p className="engineer-directory-error" role="alert">{error}</p>}
        {loading && <p className="engineer-directory-state" role="status">Loading engineer profiles…</p>}
        {!loading && !error && engineers.length === 0 && (
          <p className="engineer-directory-state">No approved engineer profiles match your search.</p>
        )}

        {!loading && engineers.length > 0 && (
          <>
            <p className="engineer-directory-count">{pagination.total} verified engineer{pagination.total === 1 ? '' : 's'}</p>
            <div className="engineer-directory-grid">
              {engineers.map(engineer => (
                <article className="engineer-directory-card" key={engineer.slug}>
                  <div className="engineer-directory-card-heading">
                    {engineer.profilePhotoUrl
                      ? <img src={resolveApiAssetUrl(engineer.profilePhotoUrl)} alt="" />
                      : <span className="engineer-directory-avatar" aria-hidden="true">{engineer.fullName.charAt(0)}</span>}
                    <div>
                      <h2><Link to={`/engineers/${engineer.slug}`}>{engineer.fullName}</Link></h2>
                      <span className="engineer-directory-verified"><BadgeCheck size={15} /> Verified</span>
                    </div>
                  </div>
                  <p className="engineer-directory-headline">{engineer.headline}</p>
                  <p className="engineer-directory-meta"><BriefcaseBusiness size={15} />{engineer.primaryDiscipline}</p>
                  {engineer.location && <p className="engineer-directory-meta"><MapPin size={15} />{engineer.location}</p>}
                  {engineer.specializations?.length > 0 && (
                    <ul>{engineer.specializations.slice(0, 4).map(specialty => <li key={specialty}>{specialty}</li>)}</ul>
                  )}
                  <Link className="engineer-directory-link" to={`/engineers/${engineer.slug}`}>View profile</Link>
                </article>
              ))}
            </div>
            {pagination.totalPages > 1 && (
              <nav className="engineer-directory-pagination" aria-label="Engineer directory pages">
                <button type="button" disabled={page <= 1} onClick={() => goToPage(page - 1)}>Previous</button>
                <span>Page {page} of {pagination.totalPages}</span>
                <button type="button" disabled={page >= pagination.totalPages} onClick={() => goToPage(page + 1)}>Next</button>
              </nav>
            )}
          </>
        )}
      </div>
    </main>
  )
}
