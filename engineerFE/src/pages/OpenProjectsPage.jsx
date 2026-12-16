import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ArrowRight,
  ChevronRight,
  Search,
  CheckCircle2,
  SlidersHorizontal
} from 'lucide-react'
import { apiRequest, authRequest, getAuthToken } from '../auth'

const PAGE_SIZE = 6

function formatPostedDate(value) {
  if (!value) return 'Recently'
  const timestamp = new Date(value).getTime()
  if (!Number.isFinite(timestamp)) return 'Recently'
  const elapsedHours = Math.max(0, Math.floor((Date.now() - timestamp) / 3600000))
  if (elapsedHours < 1) return 'Just now'
  if (elapsedHours < 24) return `${elapsedHours} ${elapsedHours === 1 ? 'hour' : 'hours'} ago`
  const elapsedDays = Math.floor(elapsedHours / 24)
  return `${elapsedDays} ${elapsedDays === 1 ? 'day' : 'days'} ago`
}

function projectTypeSlug(value) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

function FilterGroup({ label, options, value, onChange, open = false }) {
  return (
    <details className="emp-project-filter-group" open={open}>
      <summary>{label}</summary>
      <div className="emp-project-filter-options">
        {options.length > 0 ? options.map(option => (
            <label key={option.value}>
              <input
                type="checkbox"
                checked={value === option.value}
                onChange={() => onChange(value === option.value ? 'All' : option.value)}
              />
              <span>{option.label}</span>
              {option.count !== undefined && <b>{option.count}</b>}
            </label>
          )) : <span className="emp-project-filter-empty">No project details listed yet</span>}
      </div>
    </details>
  )
}

export default function OpenProjectsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [selectedDiscipline, setSelectedDiscipline] = useState('All')
  const [selectedCommercialModel, setSelectedCommercialModel] = useState('All')
  const [minBudget, setMinBudget] = useState('')
  const [maxBudget, setMaxBudget] = useState('')
  const [selectedLocation, setSelectedLocation] = useState('All')
  const [selectedWorkMode, setSelectedWorkMode] = useState('All')
  const [selectedScale, setSelectedScale] = useState('All')
  const [selectedSoftwareTool, setSelectedSoftwareTool] = useState('All')
  const [selectedSignOff, setSelectedSignOff] = useState('All')
  const [selectedInsurance, setSelectedInsurance] = useState('All')
  const [selectedInsuranceType, setSelectedInsuranceType] = useState('All')
  const [selectedCode, setSelectedCode] = useState('All')
  const [selectedTimeline, setSelectedTimeline] = useState('All')
  const [selectedNda, setSelectedNda] = useState('All')
  const [sort, setSort] = useState('newest')
  const search = searchParams.get('q') || ''
  const [accountType, setAccountType] = useState(() => getAuthToken() ? 'loading' : 'guest')
  const [page, setPage] = useState(1)
  const [projects, setProjects] = useState([])
  const [disciplines, setDisciplines] = useState([])
  const [projectTypes, setProjectTypes] = useState([])
  const [commercialModels, setCommercialModels] = useState([])
  const [locations, setLocations] = useState([])
  const [workModes, setWorkModes] = useState([])
  const [projectScales, setProjectScales] = useState([])
  const [softwareTools, setSoftwareTools] = useState([])
  const [codeStandards, setCodeStandards] = useState([])
  const [timelines, setTimelines] = useState([])
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 1 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const selectedTypeSlug = searchParams.get('type')
  const selectedProjectType = projectTypes.find(type => projectTypeSlug(type) === selectedTypeSlug) || 'All'

  useEffect(() => {
    if (!getAuthToken()) return undefined

    let active = true
    authRequest('/me')
      .then(profile => {
        if (active) setAccountType(profile.accountType || 'client')
      })
      .catch(profileError => {
        if (!active) return
        setAccountType('unknown')
        console.error('Unable to check project browsing role:', profileError)
      })
    return () => { active = false }
  }, [])

  function updateSearch(value) {
    const nextParams = new URLSearchParams(searchParams)
    if (value) nextParams.set('q', value)
    else nextParams.delete('q')
    setSearchParams(nextParams, { replace: true })
    setPage(1)
  }

  function selectProjectType(type) {
    const nextParams = new URLSearchParams(searchParams)
    if (selectedProjectType === type) {
      nextParams.delete('type')
    } else {
      nextParams.set('type', projectTypeSlug(type))
    }
    setSearchParams(nextParams)
    setPage(1)
  }

  useEffect(() => {
    let active = true
    const timer = setTimeout(() => {
      const params = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) })
      params.set('sort', sort)
      if (search.trim()) params.set('search', search.trim())
      if (selectedDiscipline !== 'All') params.set('discipline', selectedDiscipline)
      if (selectedProjectType !== 'All') params.set('projectType', selectedProjectType)
      if (selectedCommercialModel !== 'All') params.set('commercialModel', selectedCommercialModel)
      if (minBudget) params.set('minBudget', minBudget)
      if (maxBudget) params.set('maxBudget', maxBudget)
      if (selectedLocation !== 'All') params.set('location', selectedLocation)
      if (selectedWorkMode !== 'All') params.set('workMode', selectedWorkMode)
      if (selectedScale !== 'All') params.set('projectScale', selectedScale)
      if (selectedSoftwareTool !== 'All') params.set('softwareTool', selectedSoftwareTool)
      if (selectedSignOff !== 'All') params.set('professionalSignOff', selectedSignOff)
      if (selectedInsurance !== 'All') params.set('professionalInsurance', selectedInsurance)
      if (selectedInsuranceType !== 'All') params.set('insuranceType', selectedInsuranceType)
      if (selectedCode !== 'All') params.set('codeStandard', selectedCode)
      if (selectedTimeline !== 'All') params.set('timeline', selectedTimeline)
      if (selectedNda !== 'All') params.set('nda', selectedNda)
      setLoading(true)
      setError('')
      apiRequest(`/projects/open?${params}`)
        .then(result => {
          if (!active) return
          if (!Array.isArray(result.data?.projects) || !result.data?.pagination) {
            throw new Error('The server returned an invalid project list.')
          }
          setProjects(result.data.projects)
          setDisciplines(Array.isArray(result.data.disciplines) ? result.data.disciplines : [])
          setProjectTypes(Array.isArray(result.data.projectTypes) ? result.data.projectTypes : [])
          setCommercialModels(Array.isArray(result.data.commercialModels) ? result.data.commercialModels : [])
          setLocations(Array.isArray(result.data.locations) ? result.data.locations : [])
          setWorkModes(Array.isArray(result.data.workModes) ? result.data.workModes : [])
          setProjectScales(Array.isArray(result.data.projectScales) ? result.data.projectScales : [])
          setSoftwareTools(Array.isArray(result.data.softwareTools) ? result.data.softwareTools : [])
          setCodeStandards(Array.isArray(result.data.codeStandards) ? result.data.codeStandards : [])
          setTimelines(Array.isArray(result.data.timelines) ? result.data.timelines : [])
          setPagination(result.data.pagination)
        })
        .catch(requestError => {
          if (active) setError(requestError.message || 'Unable to load open projects.')
        })
        .finally(() => {
          if (active) setLoading(false)
        })
    }, 200)

    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [page, search, selectedDiscipline, selectedProjectType, selectedCommercialModel, minBudget, maxBudget, selectedLocation, selectedWorkMode, selectedScale, selectedSoftwareTool, selectedSignOff, selectedInsurance, selectedInsuranceType, selectedCode, selectedTimeline, selectedNda, sort])

  const firstItem = pagination.total === 0 ? 0 : (pagination.page - 1) * PAGE_SIZE + 1
  const lastItem = Math.min(pagination.page * PAGE_SIZE, pagination.total)
  const activeFilterCount = [
    selectedDiscipline,
    selectedProjectType,
    selectedCommercialModel,
    selectedLocation,
    selectedWorkMode,
    selectedScale,
    selectedSoftwareTool,
    selectedSignOff,
    selectedInsurance,
    selectedInsuranceType,
    selectedCode,
    selectedTimeline,
    selectedNda,
  ].filter(value => value !== 'All').length
    + Number(Boolean(minBudget))
    + Number(Boolean(maxBudget))
    + Number(Boolean(search.trim()))
  const resetFilters = () => {
    setSelectedDiscipline('All')
    setSelectedCommercialModel('All')
    setMinBudget('')
    setMaxBudget('')
    setSelectedLocation('All')
    setSelectedWorkMode('All')
    setSelectedScale('All')
    setSelectedSoftwareTool('All')
    setSelectedSignOff('All')
    setSelectedInsurance('All')
    setSelectedInsuranceType('All')
    setSelectedCode('All')
    setSelectedTimeline('All')
    setSelectedNda('All')
    setSort('newest')
    setPage(1)
    const nextParams = new URLSearchParams(searchParams)
    nextParams.delete('type')
    nextParams.delete('q')
    setSearchParams(nextParams)
  }

  return (
    <div className="emp-page-wrap">
      {/* Hero */}
      <section className="emp-services-hero">
        <div className="container-wide">
          <div className="emp-hero-breadcrumbs">
            <Link to="/">Home</Link>
            <ChevronRight size={14} />
            <span>Open Projects</span>
          </div>

          <div style={{ maxWidth: '850px', marginTop: '1rem' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--red)', display: 'block', marginBottom: '0.5rem' }}>
              OPEN ENGINEERING CONTRACTS
            </span>
            <h1 className="emp-hero-title" style={{ fontSize: '2.5rem', marginBottom: '1rem', lineHeight: 1.2 }}>
              Engineering projects looking for verified specialists
            </h1>
            <p className="emp-hero-sub" style={{ fontSize: '1.15rem', color: '#ffffff', opacity: 0.95, lineHeight: 1.6, marginBottom: '2rem' }}>
              Browse public engineering project posts. Engineers can review briefs and submit proposals after signing in.
            </p>

            {accountType === 'engineer' ? (
              <Link to="/vendor/dashboard#related-projects" className="emp-btn emp-btn-primary emp-btn-lg">
                <span>View related project posts</span>
                <ArrowRight size={16} />
              </Link>
            ) : accountType !== 'loading' && accountType !== 'unknown' && (
              <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                <Link to="/post-project" className="emp-btn emp-btn-primary emp-btn-lg">
                  <span>Post an Engineering Project</span>
                  <ArrowRight size={16} />
                </Link>
                <Link to="/projects/templates" className="emp-btn emp-btn-outline-light emp-btn-lg">
                  <span>Browse Project Templates</span>
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="emp-project-types-section" aria-labelledby="emp-project-types-heading">
        <div className="container-wide">
          <div className="emp-project-types-panel">
            <h2 id="emp-project-types-heading">Project type</h2>
            <div className="emp-project-type-chips">
              {projectTypes.map(type => (
                <button
                  type="button"
                  key={type}
                  className={`emp-project-type-chip ${selectedProjectType === type ? 'is-selected' : ''}`}
                  aria-pressed={selectedProjectType === type}
                  onClick={() => selectProjectType(type)}
                >
                  {type}
                </button>
              ))}
              {projectTypes.length === 0 && (
                <span className="emp-project-types-empty">
                  {loading ? 'Loading project types…' : 'No active project types are available.'}
                </span>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Filter Tabs & Search Bar */}
      <section className="emp-filter-bar-wrap">
        <div className="container-wide">
          <div className="emp-project-toolbar">
            <div className="emp-search-field-box">
              <Search size={16} color="var(--navy)" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }} />
              <input
                type="text"
                placeholder="Search open briefs..."
                value={search}
                maxLength={100}
                aria-label="Search open engineering projects"
                onChange={e => {
                  updateSearch(e.target.value)
                }}
                className="emp-input"
                style={{ paddingLeft: '2.5rem', width: '100%', height: '42px' }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Projects List */}
      <section className="emp-section" style={{ paddingTop: '2.5rem' }}>
        <div className="container-wide">
          <div className="emp-project-layout">
            <aside className="emp-project-filter-rail">
              <div className="emp-project-filter-head">
                <span><SlidersHorizontal size={17} /> Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</span>
                <button type="button" onClick={resetFilters}>Clear</button>
              </div>
              <FilterGroup
                label="Discipline"
                open
                value={selectedDiscipline}
                options={disciplines.map(value => ({ value, label: value }))}
                onChange={value => { setSelectedDiscipline(value); setPage(1) }}
              />
              <FilterGroup
                label="Budget model"
                open
                value={selectedCommercialModel}
                options={commercialModels.map(value => ({ value, label: value }))}
                onChange={value => { setSelectedCommercialModel(value); setPage(1) }}
              />
              <details className="emp-project-filter-group" open>
                <summary>Budget (USD)</summary>
                <div className="emp-project-budget-range">
                  <input
                    type="number"
                    min="0"
                    step="1"
                    placeholder="Min"
                    aria-label="Minimum project budget in US dollars"
                    value={minBudget}
                    onChange={event => { setMinBudget(event.target.value); setPage(1) }}
                  />
                  <span>–</span>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    placeholder="Max"
                    aria-label="Maximum project budget in US dollars"
                    value={maxBudget}
                    onChange={event => { setMaxBudget(event.target.value); setPage(1) }}
                  />
                </div>
              </details>
              <FilterGroup
                label="Project scale"
                value={selectedScale}
                options={(projectScales.length ? projectScales : ['Medium', 'Large', 'Enterprise']).map(value => ({ value, label: value }))}
                onChange={value => { setSelectedScale(value); setPage(1) }}
              />
              <FilterGroup
                label="Work mode"
                open
                value={selectedWorkMode}
                options={(workModes.length ? workModes : ['Remote', 'Hybrid', 'On-site']).map(value => ({ value, label: value }))}
                onChange={value => { setSelectedWorkMode(value); setPage(1) }}
              />
              <FilterGroup
                label="Jurisdiction"
                open
                value={selectedLocation}
                options={locations.map(value => ({ value, label: value }))}
                onChange={value => { setSelectedLocation(value); setPage(1) }}
              />
              <FilterGroup
                label="Standards & codes"
                value={selectedCode}
                options={codeStandards.map(value => ({ value, label: value }))}
                onChange={value => { setSelectedCode(value); setPage(1) }}
              />
              <FilterGroup
                label="Timeline"
                value={selectedTimeline}
                options={timelines.map(value => ({ value, label: value }))}
                onChange={value => { setSelectedTimeline(value); setPage(1) }}
              />
              <FilterGroup
                label="Confidentiality"
                open
                value={selectedNda}
                options={[
                  { value: 'required', label: 'NDA required' },
                  { value: 'not-required', label: 'Other NDA' }
                ]}
                onChange={value => { setSelectedNda(value); setPage(1) }}
              />
              <FilterGroup
                label="Professional sign-off"
                value={selectedSignOff}
                options={[
                  { value: 'required', label: 'Registration required' },
                  { value: 'not-required', label: 'Not required' }
                ]}
                onChange={value => { setSelectedSignOff(value); setPage(1) }}
              />
              <FilterGroup
                label="Professional insurance"
                value={selectedInsurance}
                options={[
                  { value: 'required', label: 'Required' },
                  { value: 'not-required', label: 'Not required' }
                ]}
                onChange={value => { setSelectedInsurance(value); setPage(1) }}
              />
              <FilterGroup
                label="Insurance type"
                value={selectedInsuranceType}
                options={[
                  { value: 'personal', label: 'Personal insurance' },
                  { value: 'professional', label: 'Professional insurance' },
                ]}
                onChange={value => { setSelectedInsuranceType(value); setPage(1) }}
              />
              <FilterGroup
                label="Software & tools"
                value={selectedSoftwareTool}
                options={softwareTools.map(value => ({ value, label: value }))}
                onChange={value => { setSelectedSoftwareTool(value); setPage(1) }}
              />
            </aside>

            <main className="emp-project-results">
              <div className="emp-project-results-toolbar">
                <span><strong>{pagination.total}</strong> projects match your filters</span>
                <label>
                  Sort by
                  <select value={sort} onChange={event => { setSort(event.target.value); setPage(1) }}>
                    <option value="newest">Newest first</option>
                    <option value="oldest">Oldest first</option>
                    <option value="title">Title A-Z</option>
                  </select>
                </label>
              </div>
              <p className="emp-project-browse-note">
                Public project listings are available to browse without signing in. Applications are not available yet.
              </p>
              <div className="emp-project-card-list">
            {error && (
              <div role="alert" className="emp-card" style={{ border: '1px solid var(--red)', color: 'var(--red)', padding: '1rem 1.25rem' }}>
                {error}
              </div>
            )}
            {loading && (
              <div role="status" className="emp-card" style={{ border: '1px solid var(--navy)', color: 'var(--navy)', padding: '1.5rem', textAlign: 'center' }}>
                Loading open projects…
              </div>
            )}
            {!loading && !error && projects.length === 0 && (
              <div className="emp-card" style={{ border: '1px solid var(--navy)', color: 'var(--navy)', padding: '1.5rem', textAlign: 'center' }}>
                No published projects match these filters.
              </div>
            )}
            {!loading && !error && projects.map(project => (
              <div
                key={project.projectId || project._id}
                className="emp-card emp-project-card"
              >
                <div className="emp-project-card-topbar">
                  <span>
                    <small>Project size</small>
                    <strong>{project.projectScale || 'Not specified'}</strong>
                  </span>
                  <time dateTime={project.createdAt || undefined}>Created {formatPostedDate(project.createdAt)}</time>
                </div>

                <div className="emp-project-card-content">
                  <div className="emp-project-card-badges">
                    <span className="emp-project-status">Published project</span>
                    <span className="emp-project-license">Licence required</span>
                    {project.ndaRequired && <span className="emp-project-nda">NDA</span>}
                    {(project.insuranceTypes || []).map(type => (
                      <span key={type} className="emp-project-nda">
                        {type === 'personal' ? 'Personal insurance' : 'Professional insurance'}
                      </span>
                    ))}
                  </div>
                  <span className="emp-project-discipline">{project.discipline || 'Engineering'}</span>
                  <h2><Link to={`/projects/${encodeURIComponent(project.projectId || project._id)}`}>{project.title}</Link></h2>
                  {project.assetIndustry && <p><strong>Asset &amp; industry:</strong> {project.assetIndustry}</p>}
                  {project.inputs && <p><strong>Background &amp; inputs:</strong> {project.inputs}</p>}
                  <div className="emp-project-card-tags">
                  {project.selectedTypes?.length > 0 && (
                    <>
                      {project.selectedTypes.map(type => (
                        <span key={type} className="emp-chip">
                          {type}
                        </span>
                      ))}
                    </>
                  )}
                  {project.codeStandard && (
                    <span className="emp-chip">
                      {project.codeStandard}
                    </span>
                  )}
                  {project.deliverables && (
                    <span className="emp-project-deliverables"><CheckCircle2 size={13} />{project.deliverables}</span>
                  )}
                  </div>
                </div>

                <div className="emp-project-budget">
                  <div>
                    <small>Budget</small>
                    <strong>{project.budget || 'Budget to be discussed'}</strong>
                  </div>
                  <div>
                    <span>{project.commercialModel || 'Commercial model to be agreed'}</span>
                    <strong>{project.timeline || 'Timeline not specified'}</strong>
                  </div>
                </div>

                <div className="emp-project-card-footer">
                  <div className="emp-project-card-meta">
                    <span>
                      <small>Jurisdiction</small>
                      <span>{project.location || 'Not specified'}</span>
                    </span>
                    <span>
                      <small>Work mode</small>
                      <span>{project.workMode || 'Not specified'}</span>
                    </span>
                    <span className="emp-project-card-software-requirements">
                      <small>Software &amp; Professional Requirements</small>
                      <span>
                        {[
                          ...(Array.isArray(project.softwareTools) ? project.softwareTools : []),
                          project.professionalSignOffRequired ? 'Sign-off required' : 'No sign-off required',
                          project.professionalInsuranceRequired ? 'Professional insurance required' : 'No professional insurance required',
                        ].join(' | ')}
                      </span>
                    </span>
                  </div>
                  <div className="emp-project-card-client">
                    <span>
                      <CheckCircle2 size={14} />
                      {project.ndaRequired ? 'Client name shared after NDA' : 'Client identity not listed'}
                    </span>
                    <Link to={`/projects/${encodeURIComponent(project.projectId || project._id)}`} className="emp-project-detail-link">
                      View full details <ArrowRight size={14} />
                    </Link>
                  </div>
                </div>
              </div>
            ))}
              </div>
              {!loading && !error && pagination.totalPages > 1 && (
                <div className="emp-project-pagination">
                  <span>Showing {firstItem}–{lastItem} of {pagination.total} open projects</span>
                  <div>
                    <button type="button" disabled={page <= 1} onClick={() => setPage(current => current - 1)}>Previous</button>
                    <span>Page {page} of {pagination.totalPages}</span>
                    <button type="button" disabled={page >= pagination.totalPages} onClick={() => setPage(current => current + 1)}>Next</button>
                  </div>
                </div>
              )}
            </main>
          </div>
        </div>
      </section>
    </div>
  )
}

