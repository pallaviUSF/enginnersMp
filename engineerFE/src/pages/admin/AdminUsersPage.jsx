import { useEffect, useState } from 'react'
import { Search } from 'lucide-react'
import { apiRequest } from '../../auth'

const PAGE_SIZE = 5

export default function AdminUsersPage() {
  const [search, setSearch] = useState('')
  const [role, setRole] = useState('all')
  const [status, setStatus] = useState('all')
  const [page, setPage] = useState(1)
  const [users, setUsers] = useState([])
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 1 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    const timer = setTimeout(() => {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(PAGE_SIZE),
        search: search.trim(),
        role,
        status,
      })
      setLoading(true)
      setError('')
      apiRequest(`/admin/users?${params}`)
        .then(result => {
          if (!active) return
          setUsers(result.data.users)
          setPagination(result.data.pagination)
        })
        .catch(requestError => {
          if (active) setError(requestError.message || 'Unable to load users.')
        })
        .finally(() => {
          if (active) setLoading(false)
        })
    }, 250)

    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [search, role, status, page])

  const firstItem = pagination.total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1
  const lastItem = Math.min(page * PAGE_SIZE, pagination.total)

  return (
    <>
      <header className="admin-dashboard-header">
        <div>
          <h1>Users listing</h1>
        </div>
        <span className="admin-secure-badge">Total accounts: {pagination.total}</span>
      </header>

      <section className="admin-panel">
        <div className="admin-toolbar">
          <div>
            <label className="admin-search">
              <Search size={17} aria-hidden="true" />
              <input
                type="search"
                value={search}
                maxLength={100}
                onChange={event => {
                  setSearch(event.target.value)
                  setPage(1)
                }}
                placeholder="Search name or email"
                aria-label="Search users by name or email"
              />
            </label>
          </div>
          <div className="admin-filter-rights">
            <label className="admin-filter">
              <span>Role</span>
              <select value={role} onChange={event => { setRole(event.target.value); setPage(1) }}>
                <option value="all">All roles</option>
                <option value="user">User</option>
                <option value="engineer">Engineer</option>
                <option value="vendor">Vendor</option>
                <option value="contractor">Contractor</option>
                <option value="admin">Admin</option>
              </select>
            </label>
            <label className="admin-filter">
              <span>Status</span>
              <select value={status} onChange={event => { setStatus(event.target.value); setPage(1) }}>
                <option value="all">All statuses</option>
                <option value="active">Active</option>
                <option value="pending">Pending</option>
              </select>
            </label>
          </div>
        </div>

        {error && <p className="admin-error" role="alert">{error}</p>}
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr><th>User</th><th>Role</th><th>Status</th><th>Email verified</th><th>Joined</th></tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan="5" className="admin-table-message">Loading users…</td></tr>}
              {!loading && !error && users.length === 0 && (
                <tr><td colSpan="5" className="admin-table-message">No users match these filters.</td></tr>
              )}
              {!loading && users.map(user => (
                <tr key={user.uid}>
                  <td><strong>{user.fullName}</strong><span className="admin-user-email">{user.email}</span></td>
                  <td><span className="admin-role-tag">{user.role}</span></td>
                  <td><span className={`admin-status-tag ${user.status === 'active' ? 'is-active' : ''}`}>{user.status}</span></td>
                  <td>{user.emailVerified ? 'Yes' : 'No'}</td>
                  <td>{user.createdAt ? new Date(user.createdAt).toLocaleDateString() : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="admin-pagination">
          <span>Showing {firstItem}–{lastItem} of {pagination.total}</span>
          <div>
            <button type="button" className="admin-secondary-button" disabled={page <= 1 || loading} onClick={() => setPage(current => current - 1)}>Previous</button>
            <span>Page {page} of {pagination.totalPages}</span>
            <button type="button" className="admin-secondary-button" disabled={page >= pagination.totalPages || loading} onClick={() => setPage(current => current + 1)}>Next</button>
          </div>
        </div>
      </section>
    </>
  )
}
