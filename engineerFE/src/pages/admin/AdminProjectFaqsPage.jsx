import { useEffect, useState } from 'react'
import { CircleHelp, Pencil, Plus, Search, Trash2, X } from 'lucide-react'
import { apiRequest } from '../../auth'

const EMPTY_FORM = { page: 'post-project', question: '', answer: '', order: 0, isActive: true }

export default function AdminProjectFaqsPage() {
  const [faqs, setFaqs] = useState([])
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
  const [statusFilter, setStatusFilter] = useState('all')
  const [pageFilter, setPageFilter] = useState('all')

  useEffect(() => {
    let active = true
    apiRequest('/admin/project-faqs')
      .then(result => {
        if (!Array.isArray(result.data.projectFaqs)) {
          throw new Error('The project FAQ response is invalid.')
        }
        if (active) setFaqs(result.data.projectFaqs)
      })
      .catch(requestError => {
        if (active) setError(requestError.message || 'Unable to load project FAQs.')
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

  const filteredFaqs = faqs.filter(faq => {
    const faqPage = faq.page || 'post-project'
    const matchesSearch = `${faqPage} ${faq.question} ${faq.answer}`.toLowerCase().includes(search.trim().toLowerCase())
    const matchesStatus = statusFilter === 'all' || (statusFilter === 'active' ? faq.isActive : !faq.isActive)
    const matchesPage = pageFilter === 'all' || faqPage === pageFilter
    return matchesSearch && matchesStatus && matchesPage
  })
  const faqPages = [...new Set(faqs.map(faq => faq.page || 'post-project'))].sort()

  function openCreateDialog() {
    const nextOrder = faqs.reduce((highest, faq) => Math.max(highest, faq.order), -1) + 1
    setEditingId('')
    setForm({ ...EMPTY_FORM, order: nextOrder })
    setFieldErrors({})
    setFormError('')
    setError('')
    setSuccess('')
    setDialogOpen(true)
  }

  function openEditDialog(faq) {
    setEditingId(faq._id)
    setForm({
      page: faq.page || 'post-project',
      question: faq.question,
      answer: faq.answer,
      order: faq.order,
      isActive: faq.isActive,
    })
    setFieldErrors({})
    setFormError('')
    setError('')
    setSuccess('')
    setDialogOpen(true)
  }

  function validateForm() {
    const errors = {}
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(form.page.trim())) {
      errors.page = 'Use a lowercase page key, such as payment-protection.'
    }
    if (form.question.trim().length < 5 || form.question.trim().length > 250) {
      errors.question = 'Question must be 5–250 characters.'
    }
    if (form.answer.trim().length < 1 || form.answer.trim().length > 5000) {
      errors.answer = 'Answer must be 1–5000 characters.'
    }
    if (form.order === '' || !Number.isInteger(Number(form.order)) || Number(form.order) < 0 || Number(form.order) > 10000) {
      errors.order = 'Display order must be a whole number from 0 to 10,000.'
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
        page: form.page.trim().toLowerCase(),
        question: form.question.trim(),
        answer: form.answer.trim(),
        order: Number(form.order),
      }
      const result = await apiRequest(
        editingId ? `/admin/project-faqs/${editingId}` : '/admin/project-faqs',
        {
          method: editingId ? 'PATCH' : 'POST',
          body: JSON.stringify(payload),
        },
      )
      const savedFaq = result.data.projectFaq
      setFaqs(current => editingId
        ? current.map(faq => faq._id === editingId ? savedFaq : faq).sort((a, b) => a.order - b.order)
        : [...current, savedFaq].sort((a, b) => a.order - b.order))
      setSuccess(editingId ? 'FAQ updated.' : 'FAQ created.')
      setDialogOpen(false)
    } catch (requestError) {
      const backendFieldErrors = {}
      requestError.errors?.forEach(({ field, message }) => {
        if (['page', 'question', 'answer', 'order', 'isActive'].includes(field)) {
          backendFieldErrors[field] = message
        }
      })
      setFieldErrors(current => ({ ...current, ...backendFieldErrors }))
      if (Object.keys(backendFieldErrors).length === 0) {
        setFormError(requestError.message || 'Unable to save the FAQ.')
      }
    } finally {
      setSaving(false)
    }
  }

  async function deleteFaq() {
    if (!deleteTarget) return
    const target = deleteTarget
    setError('')
    setSuccess('')
    setDeleting(true)
    try {
      await apiRequest(`/admin/project-faqs/${target._id}`, { method: 'DELETE' })
      setFaqs(current => current.filter(faq => faq._id !== target._id))
      setSuccess('FAQ deleted.')
      setDeleteTarget(null)
    } catch (requestError) {
      setError(requestError.message || 'Unable to delete the FAQ.')
      setDeleteTarget(null)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <>
      <header className="admin-dashboard-header">
        <div>
          <h1>Project FAQs</h1>
          <p className="admin-page-description">Manage FAQs by page. Public pages display only published FAQs assigned to their page key.</p>
        </div>
        <button type="button" className="admin-primary-button" onClick={openCreateDialog}>
          <Plus size={17} aria-hidden="true" />
          Add FAQ
        </button>
      </header>

      {success && <p className="admin-success" role="status">{success}</p>}
      {error && <p className="admin-error" role="alert">{error}</p>}

      <section className="admin-panel">
        <div className="admin-section-heading">
          <h2>Frequently asked questions <span className="admin-result-count">{filteredFaqs.length}</span></h2>
        </div>
        <div className="admin-toolbar">
          <label className="admin-search">
            <Search size={18} aria-hidden="true" />
            <input
              type="search"
              value={search}
              maxLength={250}
              aria-label="Search FAQs"
              placeholder="Search page, question or answer"
              onChange={event => setSearch(event.target.value)}
            />
          </label>
          <div className="admin-filters">
            <label className="admin-filter">
              <span>Type</span>
              <select value={pageFilter} onChange={event => setPageFilter(event.target.value)}>
                <option value="all">All types</option>
                {faqPages.map(page => <option value={page} key={page}>{page}</option>)}
              </select>
            </label>
            <label className="admin-filter">
              <span>Status</span>
              <select value={statusFilter} onChange={event => setStatusFilter(event.target.value)}>
                <option value="all">All statuses</option>
                <option value="active">Published</option>
                <option value="inactive">Hidden</option>
              </select>
            </label>
          </div>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table admin-faq-table">
            <thead>
              <tr><th>Question and answer</th><th>Type</th><th>Order</th><th>Status</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan="5" className="admin-table-message">Loading FAQs…</td></tr>}
              {!loading && filteredFaqs.length === 0 && (
              <tr><td colSpan="5" className="admin-table-message">No FAQs match these filters. Add an FAQ and assign it to a page.</td></tr>
              )}
              {!loading && filteredFaqs.map(faq => (
                <tr key={faq._id}>
                  <td className="admin-faq-content">
                    <strong>{faq.question}</strong>
                    <span>{faq.answer}</span>
                  </td>
                  <td>{faq.page || 'post-project'}</td>
                  <td>{faq.order}</td>
                  <td><span className={`admin-status-tag ${faq.isActive ? 'is-active' : ''}`}>{faq.isActive ? 'Published' : 'Hidden'}</span></td>
                  <td>
                    <div className="admin-type-actions">
                      <button type="button" className="admin-icon-button" aria-label={`Edit ${faq.question}`} onClick={() => openEditDialog(faq)}><Pencil size={18} /></button>
                      <button type="button" className="admin-icon-button" aria-label={`Delete ${faq.question}`} onClick={() => setDeleteTarget(faq)}><Trash2 size={18} /></button>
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
          <section className="admin-dialog admin-type-dialog admin-faq-dialog" role="dialog" aria-modal="true" aria-labelledby="admin-faq-dialog-title">
            <header className="admin-type-dialog-header">
              <div>
                <p className="admin-eyebrow">SITE FAQ</p>
                <h2 id="admin-faq-dialog-title">{editingId ? 'Edit FAQ' : 'Add FAQ'}</h2>
              </div>
              <button type="button" className="admin-icon-button" aria-label="Close dialog" disabled={saving} onClick={() => setDialogOpen(false)}>
                <X size={19} aria-hidden="true" />
              </button>
            </header>
            <form className="admin-type-form admin-faq-form" onSubmit={handleSubmit} noValidate>
              <label>
                <span>Page key</span>
                <input
                  autoFocus
                  value={form.page}
                  maxLength={60}
                  aria-required="true"
                  aria-invalid={Boolean(fieldErrors.page)}
                  aria-describedby={fieldErrors.page ? 'project-faq-page-error' : undefined}
                  onChange={event => {
                    setForm(current => ({ ...current, page: event.target.value }))
                    setFieldErrors(current => ({ ...current, page: '' }))
                    setFormError('')
                  }}
                  placeholder="e.g. payment-protection"
                />
                {fieldErrors.page && <small id="project-faq-page-error" className="admin-field-error">{fieldErrors.page}</small>}
              </label>
              <label>
                <span>Question</span>
                <input
                  value={form.question}
                  maxLength={250}
                  aria-required="true"
                  aria-invalid={Boolean(fieldErrors.question)}
                  aria-describedby={fieldErrors.question ? 'project-faq-question-error' : undefined}
                  onChange={event => {
                    setForm(current => ({ ...current, question: event.target.value }))
                    setFieldErrors(current => ({ ...current, question: '' }))
                    setFormError('')
                  }}
                  placeholder="Enter the question"
                />
                {fieldErrors.question && <small id="project-faq-question-error" className="admin-field-error">{fieldErrors.question}</small>}
              </label>
              <label>
                <span>Answer</span>
                <textarea
                  value={form.answer}
                  maxLength={5000}
                  rows={6}
                  aria-required="true"
                  aria-invalid={Boolean(fieldErrors.answer)}
                  aria-describedby={fieldErrors.answer ? 'project-faq-answer-error' : undefined}
                  onChange={event => {
                    setForm(current => ({ ...current, answer: event.target.value }))
                    setFieldErrors(current => ({ ...current, answer: '' }))
                    setFormError('')
                  }}
                  placeholder="Write a clear answer"
                />
                {fieldErrors.answer && <small id="project-faq-answer-error" className="admin-field-error">{fieldErrors.answer}</small>}
              </label>
              <div className="admin-faq-form-row">
                <label>
                  <span>Display order</span>
                  <input
                    type="number"
                    min="0"
                    max="10000"
                    step="1"
                    value={form.order}
                    aria-invalid={Boolean(fieldErrors.order)}
                    aria-describedby={fieldErrors.order ? 'project-faq-order-error' : undefined}
                    onChange={event => {
                      setForm(current => ({ ...current, order: event.target.value }))
                      setFieldErrors(current => ({ ...current, order: '' }))
                      setFormError('')
                    }}
                  />
                  {fieldErrors.order && <small id="project-faq-order-error" className="admin-field-error">{fieldErrors.order}</small>}
                </label>
                <label className="admin-checkbox-label">
                  <input type="checkbox" checked={form.isActive} onChange={event => setForm(current => ({ ...current, isActive: event.target.checked }))} />
                  Published on the selected page
                </label>
              </div>
              {formError && <p className="admin-error" role="alert">{formError}</p>}
              <div className="admin-form-actions">
                <button type="submit" className="admin-primary-button" disabled={saving}>
                  {saving ? 'Saving…' : editingId ? 'Save changes' : 'Add FAQ'}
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
          <section className="admin-dialog" role="dialog" aria-modal="true" aria-labelledby="admin-delete-faq-title">
            <div className="admin-dialog-icon"><CircleHelp size={23} aria-hidden="true" /></div>
            <h2 id="admin-delete-faq-title">Delete this FAQ?</h2>
            <p>“{deleteTarget.question}” will be permanently removed.</p>
            <div className="admin-dialog-actions">
              <button type="button" className="admin-btn-secondary" disabled={deleting} onClick={() => setDeleteTarget(null)}>Cancel</button>
              <button type="button" className="admin-btn-primary" disabled={deleting} onClick={deleteFaq}>{deleting ? 'Deleting…' : 'Delete FAQ'}</button>
            </div>
          </section>
        </div>
      )}
    </>
  )
}
