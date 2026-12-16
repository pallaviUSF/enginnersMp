import { useEffect, useState } from 'react'
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react'
import { apiRequest } from '../../auth'

const EMPTY_FORM = { name: '', category: '', isActive: true }
const PAGE_SIZE = 10

export default function AdminProjectTypesPage() {
  const [types, setTypes] = useState([])
  const [form, setForm] = useState(EMPTY_FORM)
  const [editingId, setEditingId] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [dialogOpen, setDialogOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState('')
  const [formError, setFormError] = useState('')
  const [success, setSuccess] = useState('')
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [page, setPage] = useState(1)

  useEffect(() => {
    let active = true
    apiRequest('/admin/project-types')
      .then(result => {
        if (active) setTypes(result.data.projectTypes)
      })
      .catch(requestError => {
        if (active) setError(requestError.message || 'Unable to load project types.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => { active = false }
  }, [])

  const categories = [...new Set(types.map(type => type.category))].sort((a, b) => a.localeCompare(b))
  const filteredTypes = types.filter(type => {
    const matchesSearch = `${type.name} ${type.category}`.toLowerCase().includes(search.trim().toLowerCase())
    const matchesCategory = categoryFilter === 'all' || type.category === categoryFilter
    const matchesStatus = statusFilter === 'all' || (statusFilter === 'active' ? type.isActive : !type.isActive)
    return matchesSearch && matchesCategory && matchesStatus
  })
  const totalPages = Math.max(1, Math.ceil(filteredTypes.length / PAGE_SIZE))
  const visibleTypes = filteredTypes.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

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

  function validateForm() {
    const errors = {}
    if (!form.name.trim()) errors.name = 'Project type name is required.'
    else if (form.name.trim().length < 2 || form.name.trim().length > 100) errors.name = 'Name must be 2–100 characters.'
    if (!form.category.trim()) errors.category = 'Category is required.'
    else if (form.category.trim().length < 2 || form.category.trim().length > 60) errors.category = 'Category must be 2–60 characters.'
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
      const result = await apiRequest(editingId ? `/admin/project-types/${editingId}` : '/admin/project-types', {
        method: editingId ? 'PATCH' : 'POST',
        body: JSON.stringify({ ...form, name: form.name.trim(), category: form.category.trim() }),
      })
      const savedType = result.data.projectType
      setTypes(current => editingId
        ? current.map(type => type._id === editingId ? savedType : type)
        : [...current, savedType])
      setSuccess(editingId ? 'Project type updated.' : 'Project type created.')
      setForm(EMPTY_FORM)
      setEditingId('')
      setDialogOpen(false)
      setPage(1)
    } catch (requestError) {
      const backendFieldErrors = {}
      requestError.errors?.forEach(({ field, message }) => {
        if (field === 'name' || field === 'category' || field === 'isActive') {
          backendFieldErrors[field] = message
        }
      })
      setFieldErrors(current => ({ ...current, ...backendFieldErrors }))
      if (Object.keys(backendFieldErrors).length === 0) {
        setFormError(requestError.message || 'Unable to save the project type.')
      }
    } finally {
      setSaving(false)
    }
  }

  function addType() {
    setEditingId('')
    setForm(EMPTY_FORM)
    setFieldErrors({})
    setFormError('')
    setError('')
    setSuccess('')
    setDialogOpen(true)
  }

  function editType(type) {
    setEditingId(type._id)
    setForm({ name: type.name, category: type.category, isActive: type.isActive })
    setFieldErrors({})
    setFormError('')
    setError('')
    setSuccess('')
    setDialogOpen(true)
  }

  async function deleteType() {
    if (!deleteTarget) return
    const target = deleteTarget
    setError('')
    setSuccess('')
    setDeleting(true)
    try {
      await apiRequest(`/admin/project-types/${target._id}`, { method: 'DELETE' })
      setTypes(current => current.filter(type => type._id !== target._id))
      setSuccess('Project type deleted.')
      setPage(1)
      setDeleteTarget(null)
    } catch (requestError) {
      setError(requestError.message || 'Unable to delete the project type.')
      setDeleteTarget(null)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <>
      <header className="admin-dashboard-header">
        <div>
          <h1>Project types</h1>
        </div>
        <button type="button" className="admin-primary-button" onClick={addType}>
          <Plus size={17} aria-hidden="true" />
          Add project type
        </button>
      </header>

      {success && <p className="admin-success" role="status">{success}</p>}
      {error && <p className="admin-error" role="alert">{error}</p>}

      <section className="admin-panel">
          <div className="admin-section-heading">
            <h2>Available project types <span className="admin-result-count">{filteredTypes.length}</span></h2>
          </div>
          <div className="admin-toolbar admin-type-toolbar">
            <div>
              <label className="admin-search">
                <Search size={18} aria-hidden="true" />
                <input
                  type="search"
                  value={search}
                  maxLength={100}
                  aria-label="Search project types"
                  placeholder="Search name or category"
                  onChange={event => { setSearch(event.target.value); setPage(1) }}
                />
              </label>
            </div>
            <div className="admin-filter-rights">
              <label className="admin-filter">
                <span>Category</span>
                <select value={categoryFilter} onChange={event => { setCategoryFilter(event.target.value); setPage(1) }}>
                  <option value="all">All categories</option>
                  {categories.map(category => <option value={category} key={category}>{category}</option>)}
                </select>
              </label>
              <label className="admin-filter">
                <span>Status</span>
                <select value={statusFilter} onChange={event => { setStatusFilter(event.target.value); setPage(1) }}>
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
                <tr><th>Project type</th><th>Category</th><th>Status</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {loading && <tr><td colSpan="4" className="admin-table-message">Loading project types…</td></tr>}
                {!loading && visibleTypes.length === 0 && (
                  <tr><td colSpan="4" className="admin-table-message">No project types match these filters.</td></tr>
                )}
                {!loading && visibleTypes.map(type => (
                  <tr key={type._id}>
                    <td><strong>{type.name}</strong></td>
                    <td>{type.category}</td>
                    <td><span className={`admin-status-tag ${type.isActive ? 'is-active' : ''}`}>{type.isActive ? 'Active' : 'Inactive'}</span></td>
                    <td>
                      <div className="admin-type-actions">
                        <button type="button" className="admin-icon-button" aria-label={`Edit ${type.name}`} onClick={() => editType(type)}><Pencil size={18} /></button>
                        <button type="button" className="admin-icon-button" aria-label={`Delete ${type.name}`} onClick={() => setDeleteTarget(type)}><Trash2 size={18} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="admin-pagination">
            <span>Showing {filteredTypes.length ? (page - 1) * PAGE_SIZE + 1 : 0}–{Math.min(page * PAGE_SIZE, filteredTypes.length)} of {filteredTypes.length}</span>
            <div>
              <button type="button" className="admin-secondary-button" disabled={page <= 1 || loading} onClick={() => setPage(current => current - 1)}>Previous</button>
              <span>Page {page} of {totalPages}</span>
              <button type="button" className="admin-secondary-button" disabled={page >= totalPages || loading} onClick={() => setPage(current => current + 1)}>Next</button>
            </div>
          </div>
      </section>

      {dialogOpen && (
        <div className="admin-dialog-backdrop" onMouseDown={event => {
          if (event.target === event.currentTarget && !saving) setDialogOpen(false)
        }}>
          <section className="admin-dialog admin-type-dialog" role="dialog" aria-modal="true" aria-labelledby="admin-type-dialog-title">
            <header className="admin-type-dialog-header">
              <div>
                <p className="admin-eyebrow">PROJECT TYPE</p>
                <h2 id="admin-type-dialog-title">{editingId ? 'Edit project type' : 'Add project type'}</h2>
              </div>
              <button type="button" className="admin-icon-button" aria-label="Close dialog" disabled={saving} onClick={() => setDialogOpen(false)}>
                <X size={19} aria-hidden="true" />
              </button>
            </header>
            <form className="admin-type-form" onSubmit={handleSubmit} noValidate>
              <label>
                <span>Name</span>
                <input
                  autoFocus
                  value={form.name}
                  aria-required="true"
                  aria-invalid={Boolean(fieldErrors.name)}
                  aria-describedby={fieldErrors.name ? 'project-type-name-error' : undefined}
                  onChange={event => {
                    setForm(current => ({ ...current, name: event.target.value }))
                    setFieldErrors(current => ({ ...current, name: '' }))
                    setFormError('')
                  }}
                  placeholder="e.g. Structural design"
                />
                {fieldErrors.name && <small id="project-type-name-error" className="admin-field-error">{fieldErrors.name}</small>}
              </label>
              <label>
                <span>Category</span>
                <input
                  value={form.category}
                  aria-required="true"
                  aria-invalid={Boolean(fieldErrors.category)}
                  aria-describedby={fieldErrors.category ? 'project-type-category-error' : undefined}
                  onChange={event => {
                    setForm(current => ({ ...current, category: event.target.value }))
                    setFieldErrors(current => ({ ...current, category: '' }))
                    setFormError('')
                  }}
                  placeholder="e.g. Design"
                />
                {fieldErrors.category && <small id="project-type-category-error" className="admin-field-error">{fieldErrors.category}</small>}
              </label>
              {editingId && (
                <label className="admin-checkbox-label">
                  <input type="checkbox" checked={form.isActive} onChange={event => setForm(current => ({ ...current, isActive: event.target.checked }))} />
                  Active (shown in the project form)
                </label>
              )}
              {formError && <p className="admin-error" role="alert">{formError}</p>}
              <div className="admin-form-actions">
                <button type="submit" className="admin-primary-button" disabled={saving}>
                  {saving ? 'Saving…' : editingId ? 'Save changes' : 'Add project type'}
                </button>
                <button type="button" className="admin-secondary-button" disabled={saving} onClick={() => setDialogOpen(false)}>
                  Cancel
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {deleteTarget && (
        <div className="admin-dialog-backdrop" onMouseDown={event => {
          if (event.target === event.currentTarget && !deleting) setDeleteTarget(null)
        }}>
          <section className="admin-dialog" role="dialog" aria-modal="true" aria-labelledby="admin-delete-type-title">
            <div className="admin-dialog-icon"><Trash2 size={23} aria-hidden="true" /></div>
            <h2 id="admin-delete-type-title">Delete project type?</h2>
            <p>“{deleteTarget.name}” will be permanently removed.</p>
            <div className="admin-dialog-actions">
              <button type="button" className="admin-btn-secondary" disabled={deleting} onClick={() => setDeleteTarget(null)}>Cancel</button>
              <button type="button" className="admin-btn-primary" disabled={deleting} onClick={deleteType}>{deleting ? 'Deleting…' : 'Delete type'}</button>
            </div>
          </section>
        </div>
      )}
    </>
  )
}
