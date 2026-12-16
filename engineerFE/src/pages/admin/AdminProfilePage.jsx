import { useEffect, useState } from 'react'
import { Save } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { authRequest, getAuthToken, notifyProfileUpdated } from '../../auth'
import ProfilePhotoUploader from '../../components/ProfilePhotoUploader'

export default function AdminProfilePage() {
  const navigate = useNavigate()
  const [profile, setProfile] = useState(null)
  const [fullName, setFullName] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [fieldError, setFieldError] = useState('')

  useEffect(() => {
    let active = true
    authRequest('/admin/me')
      .then(result => {
        if (!active) return
        const adminProfile = result.profile || result
        setProfile(adminProfile)
        setFullName(adminProfile.fullName || '')
      })
      .catch(requestError => {
        if (!active) return
        setError(requestError.message || 'Unable to load your admin profile.')
        if (!getAuthToken()) navigate('/admin', { replace: true })
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => { active = false }
  }, [navigate])

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    const trimmedName = fullName.trim()
    if (!trimmedName) {
      setFieldError('Enter your name.')
      return
    }
    if (trimmedName.length > 120) {
      setFieldError('Name cannot exceed 120 characters.')
      return
    }

    setFieldError('')
    setSaving(true)
    try {
      const result = await authRequest('/me', {
        method: 'PATCH',
        body: JSON.stringify({ fullName: trimmedName }),
      })
      const updatedProfile = result.profile || result
      setProfile(updatedProfile)
      setFullName(updatedProfile.fullName)
      notifyProfileUpdated(updatedProfile)
      navigate('/admin/profile', {
        replace: true,
        state: { adminToast: 'Profile updated successfully.' },
      })
    } catch (requestError) {
      setError(requestError.message || 'Unable to update your profile.')
      if (!getAuthToken()) navigate('/admin', { replace: true })
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <header className="admin-dashboard-header">
        <div>
          <h1>My profile</h1>
          <p className="admin-page-description">Update your administrator details and profile photo.</p>
        </div>
      </header>

      {error && <p className="admin-error" role="alert">{error}</p>}

      <section className="admin-panel admin-profile-panel" aria-label="Administrator profile">
        {loading ? (
          <p className="admin-loading" role="status">Loading your profile…</p>
        ) : profile && (
          <>
            <ProfilePhotoUploader
              currentUrl={profile.profilePhotoUrl}
              fullName={fullName}
              onUploaded={updatedProfile => {
                setProfile(current => current ? { ...current, ...updatedProfile } : current)
                navigate('/admin/profile', {
                  replace: true,
                  state: { adminToast: 'Profile photo updated successfully.' },
                })
              }}
            />
            <form className="admin-profile-form" onSubmit={handleSubmit} noValidate>
              <label>
                <span>Full name</span>
                <input
                  type="text"
                  value={fullName}
                  aria-invalid={Boolean(fieldError)}
                  aria-describedby={fieldError ? 'admin-profile-name-error' : undefined}
                  onChange={event => {
                    setFullName(event.target.value)
                    setFieldError('')
                  }}
                  placeholder="Your name"
                />
                {fieldError && <small id="admin-profile-name-error" className="admin-field-error">{fieldError}</small>}
              </label>
              <label>
                <span>Administrator email</span>
                <input type="email" value={profile.email || ''} readOnly />
              </label>
              <div>
                <button type="submit" className="admin-primary-button" disabled={saving}>
                  <Save size={16} aria-hidden="true" />
                  {saving ? 'Saving…' : 'Save profile'}
                </button>
              </div>
            </form>
          </>
        )}
      </section>
    </>
  )
}
