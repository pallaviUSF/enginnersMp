import { useState } from 'react'
import { ArrowRight, Eye, EyeOff, Lock } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { AUTH_API_URL } from '../auth'
import { getPasswordChecks } from '../passwordValidation'
import { validatePassword } from '../utils/validation'

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [fieldErrors, setFieldErrors] = useState({})
  const [error, setError] = useState('')
  const [complete, setComplete] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const checks = getPasswordChecks(password)

  function validate() {
    const errors = {}

    const passErr = validatePassword(password)
    if (passErr) errors.password = passErr

    if (!confirmPassword) {
      errors.confirmPassword = 'Confirm password is required.'
    } else if (password !== confirmPassword) {
      errors.confirmPassword = 'Passwords do not match.'
    }

    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    if (!validate()) {
      return
    }

    setSubmitting(true)
    try {
      const response = await fetch(`${AUTH_API_URL}/reset-password`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ token, password }),
      })
      const result = await response.json()
      if (!response.ok) {
        if (result.errors && Array.isArray(result.errors) && result.errors.length > 0) {
          const beErrors = {}
          result.errors.forEach(err => {
            if (err.field) beErrors[err.field] = err.message
          })
          setFieldErrors(beErrors)
          return
        }
        throw new Error(result.message || 'Unable to reset your password.')
      }
      setComplete(true)
    } catch (resetError) {
      setError(resetError.message || 'Unable to reset your password.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="page-wrapper auth-page-wrapper">
      <section className="auth-card" aria-labelledby="reset-password-title" style={{ maxWidth: '480px' }}>
        <div className="auth-header">
          <img src="/logo-hexagon.png" alt="engineers logo" className="login-brand-logo" />
          <h1 id="reset-password-title" className="login-title">Reset your password</h1>
          <p className="login-subtitle">Choose a new strong password for your account.</p>
        </div>
        {complete ? (
          <div className="auth-result" role="status">
            <p>Your password has been reset successfully. Sign in with your new password.</p>
            <Link to="/login" className="btn-primary auth-submit-btn">Go to sign in</Link>
          </div>
        ) : !token ? (
          <div className="auth-result" role="alert">
            <p>This reset link is missing its token or is invalid.</p>
            <Link to="/forgot-password" className="btn-primary auth-submit-btn">Request another link</Link>
          </div>
        ) : (
          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <label className="auth-field">
              <span>New password</span>
              <span className="input-with-icon" style={{ position: 'relative' }}>
                <Lock size={16} className="field-icon" />
                <input
                  className={`form-input ${fieldErrors.password ? 'input-error' : ''}`}
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  style={{ paddingRight: '2.5rem' }}
                  value={password}
                  onChange={event => {
                    setPassword(event.target.value)
                    if (fieldErrors.password) setFieldErrors(errs => ({ ...errs, password: '' }))
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  style={{
                    position: 'absolute',
                    right: '0.75rem',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    color: '#0b3161',
                    display: 'flex',
                    alignItems: 'center',
                    padding: '0.25rem',
                  }}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </span>
              <ul className="password-requirements" aria-label="Password requirements">
                {Object.entries(checks).map(([requirement, passed]) => (
                  <li key={requirement} className={passed ? 'requirement-met' : 'requirement-unmet'}>
                    <span aria-hidden="true">{passed ? '✓' : '○'}</span> {requirement}
                  </li>
                ))}
              </ul>
              {fieldErrors.password && <small className="field-error" style={{ color: 'var(--red)', fontSize: '0.78rem' }}>{fieldErrors.password}</small>}
            </label>

            <label className="auth-field">
              <span>Confirm new password</span>
              <span className="input-with-icon" style={{ position: 'relative' }}>
                <Lock size={16} className="field-icon" />
                <input
                  className={`form-input ${fieldErrors.confirmPassword ? 'input-error' : ''}`}
                  type={showConfirm ? 'text' : 'password'}
                  autoComplete="new-password"
                  style={{ paddingRight: '2.5rem' }}
                  value={confirmPassword}
                  onChange={event => {
                    setConfirmPassword(event.target.value)
                    if (fieldErrors.confirmPassword) setFieldErrors(errs => ({ ...errs, confirmPassword: '' }))
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm(!showConfirm)}
                  aria-label={showConfirm ? 'Hide password' : 'Show password'}
                  style={{
                    position: 'absolute',
                    right: '0.75rem',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    color: '#0b3161',
                    display: 'flex',
                    alignItems: 'center',
                    padding: '0.25rem',
                  }}
                >
                  {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </span>
              {fieldErrors.confirmPassword && (
                <small className="field-error" style={{ color: 'var(--red)', fontSize: '0.78rem' }}>
                  {fieldErrors.confirmPassword}
                </small>
              )}
            </label>

            {error && <p className="auth-notice auth-notice-error" role="alert">{error}</p>}

            <button type="submit" className="btn-primary auth-submit-btn" disabled={submitting}>
              <span>{submitting ? 'Resetting password…' : 'Reset password'}</span>
              {!submitting && <ArrowRight size={16} />}
            </button>
          </form>
        )}
        <p className="auth-switch"><Link to="/login" className="register-link">Back to sign in</Link></p>
      </section>
    </div>
  )
}
