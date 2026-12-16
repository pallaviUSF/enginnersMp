import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Lock, Mail, ArrowRight, Eye, EyeOff } from 'lucide-react'
import { GoogleLogin, GoogleOAuthProvider } from '@react-oauth/google'
import { AUTH_API_URL, saveAuthToken } from '../auth'
import { validateEmail, validateRequired } from '../utils/validation'

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || ''
const APPLE_CLIENT_ID = import.meta.env.VITE_APPLE_CLIENT_ID || ''
const APPLE_REDIRECT_URI = import.meta.env.VITE_APPLE_REDIRECT_URI || ''

function createSocialNonce() {
  const bytes = new Uint8Array(32)
  window.crypto.getRandomValues(bytes)
  return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('')
}

export default function LoginPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [fieldErrors, setFieldErrors] = useState({})
  const [error, setError] = useState('')
  const [showAdminPortalLink, setShowAdminPortalLink] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [socialLoading, setSocialLoading] = useState('')
  const [googleNonce, setGoogleNonce] = useState(createSocialNonce)
  const [appleScriptReady, setAppleScriptReady] = useState(() => Boolean(window.AppleID?.auth))
  const [showSignupLink, setShowSignupLink] = useState(false)

  useEffect(() => {
    if (!APPLE_CLIENT_ID || !APPLE_REDIRECT_URI) return undefined
    if (window.AppleID?.auth) return undefined

    const script = document.createElement('script')
    script.src = 'https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js'
    script.async = true
    script.onload = () => setAppleScriptReady(true)
    script.onerror = () => setError('Unable to load Apple sign-in. Please try again later.')
    document.head.appendChild(script)

    return () => {
      script.onload = null
      script.onerror = null
    }
  }, [])

  function getPostLoginPath(profile) {
    const defaultPath = '/'
    const redirect = new URLSearchParams(location.search).get('redirect')
    const from = location.state?.from
    const statePath = typeof from === 'string'
      ? from
      : from?.pathname
        ? `${from.pathname}${from.search || ''}${from.hash || ''}`
        : ''
    const candidate = redirect || statePath
    if (!candidate || !candidate.startsWith('/') || candidate.startsWith('//')) return defaultPath

    try {
      const destination = new URL(candidate, window.location.origin)
      if (destination.origin !== window.location.origin) return defaultPath
      if (destination.pathname === '/login' || destination.pathname === '/signup' || destination.pathname.startsWith('/admin')) {
        return defaultPath
      }
      if (destination.pathname === '/dashboard' || destination.pathname === '/profile') {
        return defaultPath
      }
      if (destination.pathname === '/post-project' && profile?.role !== 'contractor') {
        return defaultPath
      }
      if (destination.pathname.startsWith('/dashboard/') && profile?.role !== 'contractor') {
        return defaultPath
      }
      return `${destination.pathname}${destination.search}${destination.hash}`
    } catch {
      return defaultPath
    }
  }

  function completeLogin(profile) {
    const destination = getPostLoginPath(profile)
    const destinationPath = destination.split(/[?#]/, 1)[0]
    navigate(destination, {
      replace: true,
      state: destinationPath === '/post-project' ? { restoreProjectDraft: true } : undefined,
    })
  }

  function validate() {
    const errors = {}
    const emailErr = validateEmail(email)
    if (emailErr) errors.email = emailErr

    const passErr = validateRequired(password, 'Password')
    if (passErr) errors.password = passErr

    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  async function handleLogin(event) {
    event.preventDefault()
    setError('')
    setShowAdminPortalLink(false)

    if (!validate()) {
      return
    }

    setSubmitting(true)
    try {
      const response = await fetch(`${AUTH_API_URL}/login`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      })
      const result = await response.json()
      if (!response.ok) {
        if (result.message?.toLowerCase().includes('admin portal')) setShowAdminPortalLink(true)
        // Backend express-validator errors array
        if (result.errors && Array.isArray(result.errors) && result.errors.length > 0) {
          const beErrors = {}
          const otherErrors = []
          result.errors.forEach(err => {
            if (['email', 'password'].includes(err.field)) {
              beErrors[err.field] = err.message
            } else if (err.message) {
              otherErrors.push(err.message)
            }
          })
          setFieldErrors(beErrors)
          if (otherErrors.length > 0) setError(otherErrors.join('\n'))
          return
        }
        throw new Error(result.message || 'Unable to sign in.')
      }

      const profile = result.data?.profile || result.user || result.profile
      if (profile?.role === 'admin') {
        setShowAdminPortalLink(true)
        throw new Error('Administrator accounts must sign in through the admin portal. Please use the admin login page.')
      }

      const token = result.data?.token || result.token
      if (!token) {
        throw new Error('The server did not return a user session.')
      }
      saveAuthToken(token)
      completeLogin(profile)
    } catch (loginError) {
      setError(loginError.message || 'Unable to sign in. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleSocialIdentity(provider, idToken, nonce) {
    setError('')
    setShowAdminPortalLink(false)
    setShowSignupLink(false)
    setSocialLoading(provider)
    try {
      const response = await fetch(`${AUTH_API_URL}/social-login`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ provider, idToken, nonce }),
      })

      const result = await response.json()
      if (!response.ok) {
        if (result.message?.toLowerCase().includes('admin portal')) setShowAdminPortalLink(true)
        if (result.statusCode === 404) setShowSignupLink(true)
        throw new Error(result.message || `${provider} login failed.`)
      }

      const profile = result.data?.profile || result.user || result.profile
      if (profile?.role === 'admin') {
        setShowAdminPortalLink(true)
        throw new Error('Administrator accounts must sign in through the admin portal. Please use the admin login page.')
      }

      const token = result.data?.token || result.token
      if (!token) {
        throw new Error('The server did not return a user session.')
      }
      saveAuthToken(token)
      completeLogin(profile)
    } catch (socialError) {
      setError(socialError.message || `Unable to complete ${provider} login.`)
    } finally {
      setSocialLoading('')
    }
  }

  function handleGoogleSuccess(credentialResponse) {
    const nonce = googleNonce
    setGoogleNonce(createSocialNonce())
    if (!credentialResponse.credential) {
      setError('Google did not return a sign-in credential. Please try again.')
      return
    }
    void handleSocialIdentity('google', credentialResponse.credential, nonce)
  }

  async function handleAppleLogin() {
    setError('')
    setShowAdminPortalLink(false)
    setShowSignupLink(false)
    if (!window.AppleID?.auth || !APPLE_CLIENT_ID || !APPLE_REDIRECT_URI) {
      setError('Apple sign-in is not configured yet.')
      return
    }

    const nonce = createSocialNonce()
    const state = createSocialNonce()
    setSocialLoading('apple')
    try {
      window.AppleID.auth.init({
        clientId: APPLE_CLIENT_ID,
        scope: 'name email',
        redirectURI: APPLE_REDIRECT_URI,
        usePopup: true,
        nonce,
        state,
      })
      const appleResponse = await window.AppleID.auth.signIn()
      if (appleResponse.authorization?.state !== state) {
        throw new Error('Apple sign-in state did not match. Please try again.')
      }
      if (!appleResponse.authorization?.id_token) {
        throw new Error('Apple did not return a sign-in credential. Please try again.')
      }
      await handleSocialIdentity('apple', appleResponse.authorization.id_token, nonce)
    } catch (appleError) {
      setError(appleError.message || 'Unable to complete Apple sign-in.')
    } finally {
      setSocialLoading('')
    }
  }
  return (
    <div className="page-wrapper login-page-wrapper">
      <div className="login-card-container">
        <div className="login-card">
          <div className="login-header">
            <img src="/logo-hexagon.png" alt="engineers logo" className="login-brand-logo" />
            <h1 className="login-title">Sign in to your account</h1>
            <p className="login-subtitle">Access your engineering projects, workspaces and profile.</p>
          </div>

          <div className="login-social-buttons" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1.25rem' }}>
            <div style={{ pointerEvents: socialLoading ? 'none' : 'auto', opacity: socialLoading ? 0.6 : 1 }}>
              {GOOGLE_CLIENT_ID ? (
                <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
                  <GoogleLogin
                    onSuccess={handleGoogleSuccess}
                    onError={() => setError('Google sign-in failed. Please try again.')}
                    nonce={googleNonce}
                    theme="outline"
                    size="large"
                    text="continue_with"
                    width="400"
                  />
                </GoogleOAuthProvider>
              ) : (
                <button type="button" className="social-btn google-btn" disabled style={{ width: '100%', height: '42px' }}>
                  Google sign-in setup required
                </button>
              )}
            </div>

            <button
              type="button"
              className="social-btn apple-btn"
              onClick={handleAppleLogin}
              disabled={Boolean(socialLoading) || !APPLE_CLIENT_ID || !APPLE_REDIRECT_URI || !appleScriptReady}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.75rem',
                width: '100%',
                height: '42px',
                borderRadius: '6px',
                border: '1px solid #0b3161',
                background: '#0b3161',
                color: '#ffffff',
                fontWeight: 600,
                fontSize: '0.88rem',
                cursor: 'pointer',
                transition: 'opacity 0.15s ease',
                opacity: Boolean(socialLoading) || !APPLE_CLIENT_ID || !APPLE_REDIRECT_URI || !appleScriptReady ? 0.6 : 1,
              }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.37c.62-.75 1.04-1.8 0.93-2.85-.9.04-1.99.6-2.61 1.34-.55.63-.99 1.66-.88 2.69 1.01.08 2.02-.51 2.56-1.18z" />
              </svg>
              <span>
                {socialLoading === 'apple'
                  ? 'Signing in with Apple…'
                  : appleScriptReady && APPLE_CLIENT_ID && APPLE_REDIRECT_URI
                    ? 'Continue with Apple'
                    : APPLE_CLIENT_ID && APPLE_REDIRECT_URI
                      ? 'Loading Apple sign-in…'
                      : 'Apple sign-in setup required'}
              </span>
            </button>
          </div>

          <div className="login-divider" style={{ margin: '1rem 0' }}>
            <span>or sign in with email</span>
          </div>

          <form className="login-form" onSubmit={handleLogin} noValidate>
            <div className="form-group">
              <label className="form-label" htmlFor="login-email">Work Email</label>
              <div className="input-with-icon">
                <Mail size={16} className="field-icon" />
                <input
                  id="login-email"
                  type="email"
                  placeholder="name@company.com"
                  autoComplete="email"
                  className={`form-input ${fieldErrors.email ? 'input-error' : ''}`}
                  aria-invalid={Boolean(fieldErrors.email)}
                  aria-describedby={fieldErrors.email ? 'login-email-error' : undefined}
                  value={email}
                  onChange={e => {
                    setEmail(e.target.value)
                    if (fieldErrors.email) setFieldErrors(errs => ({ ...errs, email: '' }))
                    setError('')
                    setShowAdminPortalLink(false)
                  }}
                />
              </div>
              {fieldErrors.email && (
                <span id="login-email-error" className="login-field-error">
                  {fieldErrors.email}
                </span>
              )}
            </div>

            <div className="form-group">
              <div className="form-label-row">
                <label className="form-label" htmlFor="login-password">Password</label>
              </div>
              <div className="input-with-icon" style={{ position: 'relative' }}>
                <Lock size={16} className="field-icon" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••••••"
                  autoComplete="current-password"
                  className={`form-input ${fieldErrors.password ? 'input-error' : ''}`}
                  aria-invalid={Boolean(fieldErrors.password)}
                  aria-describedby={fieldErrors.password ? 'login-password-error' : undefined}
                  style={{ paddingRight: '2.5rem' }}
                  value={password}
                  onChange={e => {
                    setPassword(e.target.value)
                    if (fieldErrors.password) setFieldErrors(errs => ({ ...errs, password: '' }))
                    setError('')
                    setShowAdminPortalLink(false)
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
              </div>
              {fieldErrors.password && (
                <span id="login-password-error" className="login-field-error">
                  {fieldErrors.password}
                </span>
              )}
              <Link to="/forgot-password" className="forgot-password-link">Forgot password?</Link>
            </div>

            {error && (
              <div className="auth-notice auth-notice-error login-error-notice" role="alert">
                <span>{error}</span>
                {showAdminPortalLink && <Link to="/admin" className="register-link">Open the admin portal</Link>}
                {showSignupLink && <Link to="/signup" className="register-link">Create an account first</Link>}
              </div>
            )}

            <button type="submit" className="btn-primary login-submit-btn" disabled={submitting}>
              <span>{submitting ? 'Signing in…' : 'Sign in'}</span>
              {!submitting && <ArrowRight size={16} />}
            </button>
          </form>

          <p className="login-footer-text">
            Don't have an account?{' '}
            <Link to="/signup" className="register-link">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
