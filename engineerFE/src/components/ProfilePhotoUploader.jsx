import { useEffect, useId, useState } from 'react'
import { AlertCircle, Camera, LoaderCircle, Upload } from 'lucide-react'
import { authRequest, notifyProfileUpdated, resolveApiAssetUrl } from '../auth'
import './ProfilePhotoUploader.css'

const MAX_FILE_SIZE = 5 * 1024 * 1024
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp']

export default function ProfilePhotoUploader({ currentUrl, fullName, onUploaded }) {
  const inputId = useId()
  const [file, setFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl)
  }, [previewUrl])

  function handleFileChange(event) {
    const selectedFile = event.target.files?.[0]
    event.target.value = ''
    if (!selectedFile) return

    if (!ACCEPTED_TYPES.includes(selectedFile.type)) {
      setFile(null)
      setPreviewUrl('')
      setError('Choose a JPEG, PNG, or WebP image.')
      return
    }
    if (selectedFile.size > MAX_FILE_SIZE) {
      setFile(null)
      setPreviewUrl('')
      setError('The profile photo must be 5 MB or smaller.')
      return
    }

    setError('')
    setFile(selectedFile)
    setPreviewUrl(URL.createObjectURL(selectedFile))
  }

  async function uploadPhoto() {
    if (!file || uploading) return

    setUploading(true)
    setError('')
    const formData = new FormData()
    formData.append('profilePicture', file)

    try {
      const result = await authRequest('/me/profile-picture', {
        method: 'POST',
        body: formData,
      })
      const updatedProfile = result.profile || result
      if (!updatedProfile.profilePhotoUrl) {
        throw new Error('The server did not return the updated profile photo.')
      }

      onUploaded(updatedProfile)
      notifyProfileUpdated(updatedProfile)
      setFile(null)
      setPreviewUrl('')
    } catch (uploadError) {
      setError(uploadError.message || 'Unable to upload the profile photo.')
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="profile-photo-uploader">
      <div className="profile-photo-preview" aria-label="Profile photo preview">
        {(previewUrl || currentUrl) ? (
          <img src={previewUrl || resolveApiAssetUrl(currentUrl)} alt={`${fullName || 'Profile'} photo`} />
        ) : (
          <span>{fullName?.trim().charAt(0).toUpperCase() || <Camera size={28} aria-hidden="true" />}</span>
        )}
      </div>
      <div className="profile-photo-controls">
        <div className="profile-photo-actions">
          <label className="profile-photo-choose" htmlFor={inputId}>
            <Camera size={16} aria-hidden="true" />
            Choose photo
          </label>
          <input
            id={inputId}
            className="profile-photo-input"
            type="file"
            accept={ACCEPTED_TYPES.join(',')}
            aria-describedby={error ? `${inputId}-error` : `${inputId}-help`}
            disabled={uploading}
            onChange={handleFileChange}
          />
          {file && (
            <button type="button" className="profile-photo-upload" disabled={uploading} onClick={uploadPhoto}>
              {uploading ? <LoaderCircle size={16} className="profile-photo-spinner" /> : <Upload size={16} />}
              {uploading ? 'Uploading…' : 'Upload'}
            </button>
          )}
        </div>
        <small id={`${inputId}-help`}>JPEG, PNG, or WebP · up to 5 MB</small>
        {error && (
          <div id={`${inputId}-error`} className="profile-photo-error" role="alert">
            <AlertCircle size={16} aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}
      </div>
    </div>
  )
}
