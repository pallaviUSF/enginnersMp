import { useState } from 'react'
import { ArrowRight, Eye, EyeOff, KeyRound, Mail, ShieldCheck } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { AUTH_API_URL, parseApiResponse, saveAuthToken } from '../../auth'
import { validateEmail, validateRequired } from '../../utils/validation'
import './admin.css'

export default function AdminLoginPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [passwordVisible, setPasswordVisible] = useState(false)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  function validate() {
    const errors = {}
    const emailError = validateEmail(email)
    const passwordError = validateRequired(password, 'Password')

    if (emailError) errors.email = emailError
    if (passwordError) errors.password = passwordError
    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    if (!validate()) return

    setSubmitting(true)

    try {
      const response = await fetch(`${AUTH_API_URL}/admin/login`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      })
      const result = await parseApiResponse(response)

      if (!response.ok) {
        const backendErrors = {}
        if (Array.isArray(result.errors)) {
          result.errors.forEach(({ field, message }) => {
            if (field === 'email' || field === 'password') backendErrors[field] = message
          })
        }
        if (Object.keys(backendErrors).length > 0) {
          setFieldErrors(backendErrors)
          return
        }
        const fallback = response.statusText || `The request failed (HTTP ${response.status}).`
        throw new Error(result.message || result.error || fallback)
      }

      const token = result.data?.token || result.token
      if (!token) {
        throw new Error('The server did not return an admin session.')
      }

      saveAuthToken(token)
      navigate('/admin/dashboard', {
        replace: true,
        state: { adminToast: 'Login successful. Welcome to the admin panel.' },
      })
    } catch (loginError) {
      const message = loginError instanceof TypeError && loginError.message === 'Failed to fetch'
        ? 'Unable to reach the API. Check that the backend is running and VITE_API_BASE_URL is correct.'
        : loginError.message
      setError(message || 'Unable to sign in. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="admin-login-page">
      <section className="admin-login-card" aria-labelledby="admin-login-title">
        <div className="admin-brand">
          <img src="/logo.png" alt="Engineers Marketplace" className="admin-login-logo" />
          <span>ADMINISTRATION</span>
        </div>
        <div className="admin-login-heading">
          <p className="admin-eyebrow">SECURE ADMIN PORTAL</p>
          <h1 id="admin-login-title">Welcome back</h1>
          <p>Sign in with your administrator account to continue.</p>
        </div>
        <form className="admin-login-form" onSubmit={handleSubmit} noValidate>
          <label>
            <span>Administrator email</span>
            <span className={`admin-input-wrap ${fieldErrors.email ? 'invalid' : ''}`}>
              <Mail size={17} aria-hidden="true" />
              <input
                type="email"
                autoComplete="username"
                value={email}
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={fieldErrors.email ? 'admin-email-error' : undefined}
                onChange={event => {
                  setEmail(event.target.value)
                  if (fieldErrors.email) setFieldErrors(current => ({ ...current, email: '' }))
                }}
                placeholder="admin@company.com"
              />
            </span>
            {fieldErrors.email && <span id="admin-email-error" className="admin-field-error">{fieldErrors.email}</span>}
          </label>
          <label>
            <span>Password</span>
            <span className={`admin-input-wrap ${fieldErrors.password ? 'invalid' : ''}`}>
              <KeyRound size={17} aria-hidden="true" />
              <input
                type={passwordVisible ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={fieldErrors.password ? 'admin-password-error' : undefined}
                onChange={event => {
                  setPassword(event.target.value)
                  if (fieldErrors.password) setFieldErrors(current => ({ ...current, password: '' }))
                }}
                placeholder="Enter your password"
              />
              <button
                type="button"
                className="admin-password-toggle"
                aria-label={passwordVisible ? 'Hide password' : 'Show password'}
                aria-pressed={passwordVisible}
                title={passwordVisible ? 'Hide password' : 'Show password'}
                onClick={() => setPasswordVisible(visible => !visible)}
              >
                {passwordVisible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
              </button>
            </span>
            {fieldErrors.password && <span id="admin-password-error" className="admin-field-error">{fieldErrors.password}</span>}
          </label>
          {error && <p className="admin-error" role="alert">{error}</p>}
          <button type="submit" className="admin-primary-button" disabled={submitting}>
            {submitting ? 'Signing in…' : 'Sign in to admin'}
            {!submitting && <ArrowRight size={17} />}
          </button>
        </form>
        <p className="admin-login-note"><ShieldCheck size={15} /> Protected administrator access</p>
      </section>
      <p className="admin-copyright">Engineers Marketplace · Administration</p>
    </div>
  )
}
