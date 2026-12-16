import { useEffect, useState } from 'react'
import { FileText, Pencil, Plus, Search, Trash2, X } from 'lucide-react'
import { apiRequest } from '../../auth'

const DISCIPLINES = ['Civil', 'Structural', 'Mechanical', 'Electrical', 'Electronics', 'Chemical']
const EMPTY_FORM = { title: '', discipline: 'Civil', description: '', isActive: true }

export default function AdminProjectTemplatesPage() {
  const [templates, setTemplates] = useState([])
  const [form, setForm] = useState(EMPTY_FORM)
  const [editingId, setEditingId] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [fieldErrors, setFieldErrors] = useState({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [search, setSearch] = useState('')
  const [disciplineFilter, setDisciplineFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [error, setError] = useState('')
  const [formError, setFormError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    let active = true
    apiRequest('/admin/project-templates')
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

  useEffect(() => {
    if (!dialogOpen && !deleteTarget) return undefined

    function handleKeyDown(event) {
      if (event.key === 'Escape' && !saving && !deleting) {
        setDialogOpen(false)
        setDeleteTarget(null)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [dialogOpen, deleteTarget, saving, deleting])

  const filteredTemplates = templates.filter(template => {
    const matchesSearch = `${template.title} ${template.description} ${template.discipline}`
      .toLowerCase().includes(search.trim().toLowerCase())
    const matchesDiscipline = disciplineFilter === 'all' || template.discipline === disciplineFilter
    const matchesStatus = statusFilter === 'all' || (statusFilter === 'active' ? template.isActive : !template.isActive)
    return matchesSearch && matchesDiscipline && matchesStatus
  })

  function openCreateDialog() {
    setEditingId('')
    setForm(EMPTY_FORM)
    setFieldErrors({})
    setFormError('')
    setError('')
    setSuccess('')
    setDialogOpen(true)
  }

  function openEditDialog(template) {
    setEditingId(template._id)
    setForm({
      title: template.title,
      discipline: template.discipline,
      description: template.description,
      isActive: template.isActive,
    })
    setFieldErrors({})
    setFormError('')
    setError('')
    setSuccess('')
    setDialogOpen(true)
  }

  function validateForm() {
    const errors = {}
    if (!form.title.trim() || form.title.trim().length > 200) {
      errors.title = 'Enter a title of 1–200 characters.'
    }
    if (!DISCIPLINES.includes(form.discipline)) errors.discipline = 'Select a supported discipline.'
    if (!form.description.trim() || form.description.trim().length > 5000) {
      errors.description = 'Description is required and must be 5,000 characters or fewer.'
    }
    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setFormError('')
    setSuccess('')
    if (!validateForm()) return

    setSaving(true)
    try {
      const payload = {
        ...form,
        title: form.title.trim(),
        description: form.description.trim(),
      }
      const result = await apiRequest(
        editingId ? `/admin/project-templates/${editingId}` : '/admin/project-templates',
        { method: editingId ? 'PATCH' : 'POST', body: JSON.stringify(payload) },
      )
      const savedTemplate = result.data?.template
      if (!savedTemplate?._id) throw new Error('The server did not return the saved template.')
      setTemplates(current => editingId
        ? current.map(template => template._id === editingId ? savedTemplate : template)
        : [...current, savedTemplate])
      setSuccess(editingId ? 'Project template updated.' : 'Project template created.')
      setDialogOpen(false)
    } catch (requestError) {
      const backendFieldErrors = {}
      requestError.errors?.forEach(({ field, message }) => {
        if (['title', 'discipline', 'description', 'isActive'].includes(field)) {
          backendFieldErrors[field] = message
        }
      })
      setFieldErrors(current => ({ ...current, ...backendFieldErrors }))
      if (Object.keys(backendFieldErrors).length === 0) {
        setFormError(requestError.message || 'Unable to save the project template.')
      }
    } finally {
      setSaving(false)
    }
  }

  async function deleteTemplate() {
    if (!deleteTarget) return
    const target = deleteTarget
    setError('')
    setSuccess('')
    setDeleting(true)
    try {
      await apiRequest(`/admin/project-templates/${target._id}`, { method: 'DELETE' })
      setTemplates(current => current.filter(template => template._id !== target._id))
      setSuccess('Project template deleted.')
      setDeleteTarget(null)
    } catch (requestError) {
      setError(requestError.message || 'Unable to delete the project template.')
      setDeleteTarget(null)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <>
      <header className="admin-dashboard-header">
        <div>
          <h1>Project templates</h1>
          <p className="admin-page-description">Manage templates shown to clients when they start a project brief.</p>
        </div>
        <button type="button" className="admin-primary-button" onClick={openCreateDialog}>
          <Plus size={17} aria-hidden="true" />
          Add template
        </button>
      </header>

      {success && <p className="admin-success" role="status">{success}</p>}
      {error && <p className="admin-error" role="alert">{error}</p>}

      <section className="admin-panel">
        <div className="admin-section-heading">
          <h2>Available templates <span className="admin-result-count">{filteredTemplates.length}</span></h2>
        </div>
        <div className="admin-toolbar admin-type-toolbar">
          <label className="admin-search">
            <Search size={18} aria-hidden="true" />
            <input
              type="search"
              value={search}
              maxLength={200}
              aria-label="Search project templates"
              placeholder="Search title or description"
              onChange={event => setSearch(event.target.value)}
            />
          </label>
          <div className="admin-filter-rights">
            <label className="admin-filter">
              <span>Discipline</span>
              <select value={disciplineFilter} onChange={event => setDisciplineFilter(event.target.value)}>
                <option value="all">All disciplines</option>
                {DISCIPLINES.map(discipline => <option key={discipline} value={discipline}>{discipline}</option>)}
              </select>
            </label>
            <label className="admin-filter">
              <span>Status</span>
              <select value={statusFilter} onChange={event => setStatusFilter(event.target.value)}>
                <option value="all">All statuses</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </label>
          </div>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr><th>Title and description</th><th>Discipline</th><th>Status</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan="4" className="admin-table-message">Loading project templates…</td></tr>}
              {!loading && filteredTemplates.length === 0 && (
                <tr><td colSpan="4" className="admin-table-message">No project templates match these filters.</td></tr>
              )}
              {!loading && filteredTemplates.map(template => (
                <tr key={template._id}>
                  <td>
                    <strong>{template.title}</strong>
                    <p className="admin-template-description">{template.description}</p>
                  </td>
                  <td>{template.discipline}</td>
                  <td><span className={`admin-status-tag ${template.isActive ? 'is-active' : ''}`}>{template.isActive ? 'Active' : 'Inactive'}</span></td>
                  <td>
                    <div className="admin-type-actions">
                      <button type="button" className="admin-icon-button" aria-label={`Edit ${template.title}`} onClick={() => openEditDialog(template)}><Pencil size={18} /></button>
                      <button type="button" className="admin-icon-button" aria-label={`Delete ${template.title}`} onClick={() => setDeleteTarget(template)}><Trash2 size={18} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {dialogOpen && (
        <div className="admin-dialog-backdrop" onMouseDown={event => {
          if (event.target === event.currentTarget && !saving) setDialogOpen(false)
        }}>
          <section className="admin-dialog admin-type-dialog admin-template-dialog" role="dialog" aria-modal="true" aria-labelledby="admin-template-dialog-title">
            <header className="admin-type-dialog-header">
              <div>
                <p className="admin-eyebrow">PROJECT TEMPLATE</p>
                <h2 id="admin-template-dialog-title">{editingId ? 'Edit template' : 'Add template'}</h2>
              </div>
              <button type="button" className="admin-icon-button" aria-label="Close dialog" disabled={saving} onClick={() => setDialogOpen(false)}>
                <X size={19} aria-hidden="true" />
              </button>
            </header>
            <form className="admin-type-form" onSubmit={handleSubmit} noValidate>
              <label>
                <span>Title</span>
                <input
                  autoFocus
                  value={form.title}
                  maxLength={200}
                  aria-required="true"
                  aria-invalid={Boolean(fieldErrors.title)}
                  aria-describedby={fieldErrors.title ? 'project-template-title-error' : undefined}
                  onChange={event => {
                    setForm(current => ({ ...current, title: event.target.value }))
                    setFieldErrors(current => ({ ...current, title: '' }))
                    setFormError('')
                  }}
                  placeholder="e.g. Structural building design"
                />
                {fieldErrors.title && <small id="project-template-title-error" className="admin-field-error">{fieldErrors.title}</small>}
              </label>
              <label>
                <span>Discipline</span>
                <select
                  value={form.discipline}
                  aria-required="true"
                  aria-invalid={Boolean(fieldErrors.discipline)}
                  aria-describedby={fieldErrors.discipline ? 'project-template-discipline-error' : undefined}
                  onChange={event => {
                    setForm(current => ({ ...current, discipline: event.target.value }))
                    setFieldErrors(current => ({ ...current, discipline: '' }))
                    setFormError('')
                  }}
                >
                  {DISCIPLINES.map(discipline => <option key={discipline} value={discipline}>{discipline}</option>)}
                </select>
                {fieldErrors.discipline && <small id="project-template-discipline-error" className="admin-field-error">{fieldErrors.discipline}</small>}
              </label>
              <label>
                <span>Description</span>
                <textarea
                  rows={5}
                  maxLength={5000}
                  value={form.description}
                  aria-required="true"
                  aria-invalid={Boolean(fieldErrors.description)}
                  aria-describedby={fieldErrors.description ? 'project-template-description-error' : undefined}
                  onChange={event => {
                    setForm(current => ({ ...current, description: event.target.value }))
                    setFieldErrors(current => ({ ...current, description: '' }))
                    setFormError('')
                  }}
                  placeholder="Describe the scope and typical work for this template."
                />
                {fieldErrors.description && <small id="project-template-description-error" className="admin-field-error">{fieldErrors.description}</small>}
              </label>
              {editingId && (
                <label className="admin-checkbox-label">
                  <input type="checkbox" checked={form.isActive} onChange={event => setForm(current => ({ ...current, isActive: event.target.checked }))} />
                  Active (shown on the templates page)
                </label>
              )}
              {formError && <p className="admin-error" role="alert">{formError}</p>}
              <div className="admin-form-actions">
                <button type="submit" className="admin-primary-button" disabled={saving}>
                  {saving ? 'Saving…' : editingId ? 'Save changes' : 'Add template'}
                </button>
                <button type="button" className="admin-secondary-button" disabled={saving} onClick={() => setDialogOpen(false)}>Cancel</button>
              </div>
            </form>
          </section>
        </div>
      )}

      {deleteTarget && (
        <div className="admin-dialog-backdrop" onMouseDown={event => {
          if (event.target === event.currentTarget && !deleting) setDeleteTarget(null)
        }}>
          <section className="admin-dialog" role="dialog" aria-modal="true" aria-labelledby="admin-delete-template-title">
            <div className="admin-dialog-icon"><FileText size={23} aria-hidden="true" /></div>
            <h2 id="admin-delete-template-title">Delete project template?</h2>
            <p>“{deleteTarget.title}” will be permanently removed.</p>
            <div className="admin-dialog-actions">
              <button type="button" className="admin-btn-secondary" disabled={deleting} onClick={() => setDeleteTarget(null)}>Cancel</button>
              <button type="button" className="admin-btn-primary" disabled={deleting} onClick={deleteTemplate}>{deleting ? 'Deleting…' : 'Delete template'}</button>
            </div>
          </section>
        </div>
      )}
    </>
  )
}
