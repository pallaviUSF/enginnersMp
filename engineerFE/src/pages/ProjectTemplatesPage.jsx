import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ChevronRight, Search } from 'lucide-react'
import { publicApiRequest } from '../auth'

const DISCIPLINES = ['Civil', 'Structural', 'Mechanical', 'Electrical', 'Electronics', 'Chemical']

export default function ProjectTemplatesPage() {
  const [templates, setTemplates] = useState([])
  const [selectedDiscipline, setSelectedDiscipline] = useState('All')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    publicApiRequest('/projects/templates')
      .then(result => {
        if (!Array.isArray(result.data?.templates)) {
          throw new Error('The server returned an invalid project template list.')
        }
        if (active) setTemplates(result.data.templates)
      })
      .catch(requestError => {
        if (active) setError(requestError.message || 'Unable to load project templates.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => { active = false }
  }, [])

  const filteredGroups = useMemo(() => {
    const query = search.trim().toLowerCase()
    return DISCIPLINES
      .filter(discipline => selectedDiscipline === 'All' || discipline === selectedDiscipline)
      .map(discipline => ({
        discipline,
        templates: templates.filter(template => {
          if (template.discipline !== discipline) return false
          return !query || `${template.title} ${template.description}`.toLowerCase().includes(query)
        }),
      }))
      .filter(group => group.templates.length > 0)
  }, [templates, search, selectedDiscipline])

  const disciplineCount = new Set(templates.map(template => template.discipline)).size
  const clearFilters = () => {
    setSelectedDiscipline('All')
    setSearch('')
  }

  return (
    <div className="emp-page-wrap">
      <section className="emp-services-hero">
        <div className="container-wide">
          <div className="emp-hero-breadcrumbs">
            <Link to="/">Home</Link>
            <ChevronRight size={14} />
            <Link to="/projects">Projects</Link>
            <ChevronRight size={14} />
            <span>Templates</span>
          </div>

          <div style={{ maxWidth: '850px', marginTop: '1rem' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--red)', display: 'block', marginBottom: '0.5rem' }}>
              PROJECT TEMPLATES
            </span>
            <h1 className="emp-hero-title" style={{ fontSize: '2.5rem', marginBottom: '1rem', lineHeight: 1.2 }}>
              Start from a brief that already knows what to ask
            </h1>
            <p className="emp-hero-sub" style={{ fontSize: '1.15rem', color: '#ffffff', opacity: 0.95, lineHeight: 1.6, marginBottom: '2rem' }}>
              Start with an engineering brief for your discipline, then edit the details to fit your project.
            </p>
            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginBottom: '2.5rem' }}>
              <Link to="/post-project" className="emp-btn emp-btn-primary emp-btn-lg">
                <span>Start from scratch instead</span>
                <ArrowRight size={16} />
              </Link>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '1.5rem', borderTop: '1px solid #ffffff', paddingTop: '1.5rem' }}>
              <div>
                <div style={{ fontSize: '2rem', fontWeight: 800, color: '#ffffff' }}>{loading ? '…' : templates.length}</div>
                <div style={{ fontSize: '0.8rem', color: '#ffffff', opacity: 0.8 }}>Templates available</div>
              </div>
              <div>
                <div style={{ fontSize: '2rem', fontWeight: 800, color: '#ffffff' }}>{loading ? '…' : disciplineCount}</div>
                <div style={{ fontSize: '0.8rem', color: '#ffffff', opacity: 0.8 }}>Disciplines covered</div>
              </div>
              <div>
                <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#ffffff' }}>Pre-filled</div>
                <div style={{ fontSize: '0.8rem', color: '#ffffff', opacity: 0.8 }}>Project title and brief</div>
              </div>
              <div>
                <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#ffffff' }}>Editable</div>
                <div style={{ fontSize: '0.8rem', color: '#ffffff', opacity: 0.8 }}>Every field</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="emp-filter-bar-wrap">
        <div className="container-wide">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
            <div className="emp-filter-pills-row">
              {['All', ...DISCIPLINES].map(discipline => (
                <button
                  key={discipline}
                  type="button"
                  onClick={() => setSelectedDiscipline(discipline)}
                  className={`emp-chip ${selectedDiscipline === discipline ? 'active' : ''}`}
                >
                  {discipline}
                </button>
              ))}
            </div>
            <label className="emp-search-field-box">
              <Search size={16} color="var(--navy)" style={{ position: 'absolute', left: '12px', top: '10px' }} />
              <input
                type="search"
                placeholder="Filter templates..."
                value={search}
                onChange={event => setSearch(event.target.value)}
                className="emp-input"
                aria-label="Filter project templates"
              />
            </label>
          </div>
        </div>
      </section>

      <section className="emp-section">
        <div className="container-wide">
          {error && <p className="auth-notice auth-notice-error" role="alert">{error}</p>}
          {loading && <p role="status">Loading project templates…</p>}
          {!loading && !error && filteredGroups.length === 0 && (
            <div className="emp-template-empty" role="status" aria-live="polite">
              <span className="emp-template-empty-icon" aria-hidden="true">
                <Search size={20} />
              </span>
              <div>
                <h2>{templates.length ? 'No matching templates' : 'No templates published yet'}</h2>
                <p>
                  {templates.length
                    ? 'Try another search or discipline, or clear your filters to browse all templates.'
                    : 'You can still describe your engineering project and post it without a template.'}
                </p>
                <div className="emp-template-empty-actions">
                  {templates.length > 0 && (
                    <button type="button" className="emp-btn emp-btn-secondary emp-btn-md" onClick={clearFilters}>
                      Clear filters
                    </button>
                  )}
                  <Link to="/post-project" className="emp-btn emp-btn-primary emp-btn-md">
                    Start from scratch
                  </Link>
                </div>
              </div>
            </div>
          )}
          {filteredGroups.map(group => (
            <div key={group.discipline} style={{ marginBottom: '3.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid var(--navy)', paddingBottom: '0.75rem', marginBottom: '1.5rem' }}>
                <h2 style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--navy)', margin: 0 }}>
                  {group.discipline}
                </h2>
                <Link
                  to="/services"
                  style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--navy)', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '0.25rem' }}
                >
                  <span>Browse {group.discipline.toLowerCase()} engineers</span>
                  <ArrowRight size={14} color="var(--red)" />
                </Link>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(270px, 1fr))', gap: '1.25rem' }}>
                {group.templates.map(template => (
                  <article
                    key={template._id}
                    className="emp-card"
                    style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', border: '1px solid #0b3161', padding: '1.25rem', background: '#ffffff' }}
                  >
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.6rem' }}>
                        <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--navy)', margin: 0 }}>{template.title}</h3>
                      </div>
                      <p style={{ fontSize: '0.82rem', color: 'var(--navy)', opacity: 0.85, lineHeight: 1.5, marginBottom: '1.25rem' }}>
                        {template.description}
                      </p>
                    </div>
                    <Link
                      to={`/post-project?template=${encodeURIComponent(template._id)}`}
                      className="emp-template-use-link"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.82rem', fontWeight: 700, color: 'var(--red)', textDecoration: 'none', borderTop: '1px solid #ffffff', paddingTop: '0.75rem' }}
                    >
                      <span>Use this template</span>
                      <ArrowRight size={13} />
                    </Link>
                  </article>
                ))}
              </div>
            </div>
          ))}
          <div className="emp-card" style={{ background: 'var(--navy)', color: '#ffffff', border: 'none', padding: '2.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1.5rem' }}>
            <div style={{ maxWidth: '650px' }}>
              <h3 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '0.5rem', color: '#ffffff' }}>
                A template is a starting point, not a specification
              </h3>
              <p style={{ fontSize: '0.95rem', opacity: 0.9, margin: 0, lineHeight: 1.6 }}>
                Customise the scope, constraints, and deliverables to match your engineering project.
              </p>
            </div>
            <Link to="/post-project" className="emp-btn emp-btn-primary emp-btn-lg">
              <span>Post a Project</span>
              <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
