import { useState } from 'react'
import {
  ArrowRight,
  BriefcaseBusiness,
  Building2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  UserRound,
} from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { apiRequest } from '../auth'
import { getPasswordChecks } from '../passwordValidation'
import { validateEmail, validatePassword, validateRequired } from '../utils/validation'
import { getAdultDateLimit, validateAdultDateOfBirth } from '../utils/dateOfBirth'

const accountTypes = [
  {
    id: 'client',
    title: 'Vendor / Contractor',
    description: 'Post projects, buy scoped services, hire firms and teams.',
    icon: UserRound,
  },
  {
    id: 'engineer',
    title: 'Engineer',
    description: 'Build a verified profile, list services, propose on projects.',
    icon: BriefcaseBusiness,
  },
  {
    id: 'firm',
    title: 'Company',
    description: 'Company profile, team roster, enterprise procurement.',
    icon: Building2,
  },
]

const disciplineFamilies = [
  'Built Environment, Civil & Infrastructure',
  'Mechanical, Thermal, Manufacturing & Product',
  'Electrical, Electronic, Power & Instrumentation',
  'Computing, Software, Digital & AI',
  'Chemical, Process, Biochemical & Industrial Process',
  'Materials, Metallurgy, Nano & Surface',
  'Aerospace, Aviation, Space, Defense & Autonomous Systems',
  'Marine, Naval & Ocean',
  'Energy, Nuclear, Power & Decarbonization',
  'Environmental, Water, Climate, Ecological & Sustainability',
  'Biomedical, Biological, Pharmaceutical & Human-Centered',
  'Agricultural, Food, Textile & Biological Production',
  'Mining, Geological, Earth & Resource',
  'Industrial, Systems, Operations, Quality, Reliability & Safety',
  'Acoustic, Optical, Photonic, Quantum & Advanced Physics',
  'Cross-Disciplinary "Engineer of the Future" Specializations',
]

function initialAccountType(searchParams) {
  if (searchParams.get('type') === 'firm') return 'firm'
  if (searchParams.get('type') === 'engineer' || searchParams.get('role') === 'vendor') return 'engineer'
  return 'client'
}

function validateName(value, label) {
  const requiredError = validateRequired(value, label)
  if (requiredError) return requiredError
  if (value.trim().length > 50) return `${label} must be 50 characters or fewer.`
  if (/\d/.test(value)) return `${label} cannot contain numbers.`
  return ''
}

export default function SignupPage() {
  const [searchParams] = useSearchParams()
  const [form, setForm] = useState(() => ({
    accountType: initialAccountType(searchParams),
    firstName: '',
    lastName: '',
    companyName: '',
    email: '',
    password: '',
    country: '',
    disciplineFamily: '',
    gender: '',
    dateOfBirth: '',
    marketingOptIn: false,
  }))
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [verificationEmailFailed, setVerificationEmailFailed] = useState(false)
  const [fieldErrors, setFieldErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  const fullName = `${form.firstName} ${form.lastName}`.trim()
  const passwordChecks = getPasswordChecks(form.password, fullName, 8)

  function updateField(event) {
    const { name, value, checked, type } = event.target
    setForm(current => ({ ...current, [name]: type === 'checkbox' ? checked : value }))
    setFieldErrors(current => ({ ...current, [name]: '' }))
    setError('')
    setVerificationEmailFailed(false)
  }

  function selectAccountType(accountType) {
    setForm(current => ({ ...current, accountType }))
    setFieldErrors(current => ({ ...current, accountType: '', companyName: '', disciplineFamily: '' }))
    setError('')
    setVerificationEmailFailed(false)
  }

  function validate() {
    const errors = {}
    const firstNameError = validateName(form.firstName, 'First name')
    if (firstNameError) errors.firstName = firstNameError

    const lastNameError = validateName(form.lastName, 'Last name')
    if (lastNameError) errors.lastName = lastNameError

    if (form.accountType === 'firm') {
      const companyError = validateRequired(form.companyName, 'Company name')
      if (companyError) errors.companyName = companyError
      else if (form.companyName.trim().length > 100) errors.companyName = 'Company name must be 100 characters or fewer.'
      else if (/\d/.test(form.companyName)) errors.companyName = 'Company name cannot contain numbers.'
    }

    const emailError = validateEmail(form.email)
    if (emailError) errors.email = emailError

    const passwordError = validatePassword(form.password, fullName, 8)
    if (passwordError) errors.password = passwordError

    const countryError = validateRequired(form.country, 'Country')
    if (countryError) errors.country = countryError

    if (form.accountType === 'engineer' || form.accountType === 'firm') {
      const disciplineError = validateRequired(form.disciplineFamily, 'Primary discipline family')
      if (disciplineError) errors.disciplineFamily = disciplineError
    }

    const genderError = validateRequired(form.gender, 'Gender')
    if (genderError) errors.gender = genderError
    else if (!['male', 'female', 'transgender', 'other'].includes(form.gender)) errors.gender = 'Choose a valid gender option.'

    const dateOfBirthError = validateAdultDateOfBirth(form.dateOfBirth)
    if (dateOfBirthError) errors.dateOfBirth = dateOfBirthError

    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    if (!validate()) return

    const role = form.accountType === 'client' ? 'contractor' : 'vendor'
    setSubmitting(true)
    try {
      await apiRequest('/auth/signup', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          fullName,
          role,
          ...(form.accountType !== 'firm' ? { companyName: '' } : {}),
          ...(form.accountType === 'client' ? { disciplineFamily: '' } : {}),
        }),
      })
      setSubmitted(true)
    } catch (signupError) {
      const emailDeliveryFailed = /verification email could not be sent/i.test(signupError.message)
      setVerificationEmailFailed(emailDeliveryFailed)
      const serverFieldErrors = {}
      if (Array.isArray(signupError.errors)) {
        signupError.errors.forEach(({ field, message }) => {
          if (field) serverFieldErrors[field] = message
        })
      }

      if (Object.keys(serverFieldErrors).length > 0) {
        setFieldErrors(current => ({ ...current, ...serverFieldErrors }))
      } else {
        setError(signupError.message || 'Unable to create your account. Please try again.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="page-wrapper auth-page-wrapper signup-page-wrapper">
      <section className="auth-card signup-card" aria-labelledby="signup-title">
        <header className="signup-header">
          <span className="signup-eyebrow">Get started</span>
          <h1 id="signup-title">Create your account</h1>
          <p>Already have an account? <Link to="/login">Log in instead</Link>.</p>
        </header>

        {submitted ? (
          <div className="auth-result signup-success" role="status">
            <h2>Check your email</h2>
            <p>
              We sent an activation link to <strong>{form.email}</strong>. Your account will become active after you verify your email.
            </p>
            <Link to="/login" className="btn-primary auth-submit-btn">Go to sign in</Link>
          </div>
        ) : (
          <>
            <div className="signup-account-types" aria-label="Choose your account type">
              {accountTypes.map(({ id, title, description, icon: Icon }) => (
                <button
                  type="button"
                  key={id}
                  className={`signup-account-type${form.accountType === id ? ' is-selected' : ''}`}
                  aria-pressed={form.accountType === id}
                  onClick={() => selectAccountType(id)}
                >
                  <Icon size={21} aria-hidden="true" />
                  <span>
                    <strong>{title}</strong>
                    <small>{description}</small>
                  </span>
                </button>
              ))}
            </div>
            {fieldErrors.accountType && <small className="field-error" role="alert">{fieldErrors.accountType}</small>}

            <form className="auth-form signup-form" onSubmit={handleSubmit} noValidate>
              <div className="signup-name-fields">
                <label className="auth-field" htmlFor="signup-first-name">
                  <span>First name <b aria-hidden="true">*</b></span>
                  <input
                    id="signup-first-name"
                    name="firstName"
                    type="text"
                    autoComplete="given-name"
                    maxLength={50}
                    value={form.firstName}
                    onChange={updateField}
                    aria-invalid={Boolean(fieldErrors.firstName)}
                    aria-describedby={fieldErrors.firstName ? 'signup-first-name-error' : undefined}
                    className={`form-input${fieldErrors.firstName ? ' input-error' : ''}`}
                    placeholder="First name"
                    required
                  />
                  {fieldErrors.firstName && <small id="signup-first-name-error" className="field-error" role="alert">{fieldErrors.firstName}</small>}
                </label>

                <label className="auth-field" htmlFor="signup-last-name">
                  <span>Last name <b aria-hidden="true">*</b></span>
                  <input
                    id="signup-last-name"
                    name="lastName"
                    type="text"
                    autoComplete="family-name"
                    maxLength={50}
                    value={form.lastName}
                    onChange={updateField}
                    aria-invalid={Boolean(fieldErrors.lastName)}
                    aria-describedby={fieldErrors.lastName ? 'signup-last-name-error' : undefined}
                    className={`form-input${fieldErrors.lastName ? ' input-error' : ''}`}
                    placeholder="Last name"
                    required
                  />
                  {fieldErrors.lastName && <small id="signup-last-name-error" className="field-error" role="alert">{fieldErrors.lastName}</small>}
                </label>
              </div>

              {form.accountType === 'firm' && (
                <label className="auth-field" htmlFor="signup-company-name">
                  <span>Company name <b aria-hidden="true">*</b></span>
                  <input
                    id="signup-company-name"
                    name="companyName"
                    type="text"
                    autoComplete="organization"
                    maxLength={100}
                    value={form.companyName}
                    onChange={updateField}
                    aria-invalid={Boolean(fieldErrors.companyName)}
                    aria-describedby={fieldErrors.companyName ? 'signup-company-name-error' : undefined}
                    className={`form-input${fieldErrors.companyName ? ' input-error' : ''}`}
                    placeholder="Your engineering firm"
                    required
                  />
                  {fieldErrors.companyName && <small id="signup-company-name-error" className="field-error" role="alert">{fieldErrors.companyName}</small>}
                  <small>Use your company name without numbers.</small>
                </label>
              )}

              <label className="auth-field" htmlFor="signup-email">
                <span>Work email <b aria-hidden="true">*</b></span>
                <span className="input-with-icon">
                  <Mail size={16} className="field-icon" aria-hidden="true" />
                  <input
                    id="signup-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    maxLength={254}
                    value={form.email}
                    onChange={updateField}
                    aria-invalid={Boolean(fieldErrors.email)}
                    aria-describedby={fieldErrors.email ? 'signup-email-error' : undefined}
                    className={`form-input${fieldErrors.email ? ' input-error' : ''}`}
                    placeholder="you@company.com"
                    required
                  />
                </span>
                {fieldErrors.email && <small id="signup-email-error" className="field-error" role="alert">{fieldErrors.email}</small>}
              </label>

              <label className="auth-field" htmlFor="signup-password">
                <span>Password <b aria-hidden="true">*</b></span>
                <span className="input-with-icon signup-password-field">
                  <Lock size={16} className="field-icon" aria-hidden="true" />
                  <input
                    id="signup-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    maxLength={128}
                    value={form.password}
                    onChange={updateField}
                    aria-invalid={Boolean(fieldErrors.password)}
                    aria-describedby="signup-password-help"
                    className={`form-input password-input${fieldErrors.password ? ' input-error' : ''}`}
                    placeholder="Create a password"
                    required
                  />
                  <button
                    type="button"
                    className="password-visibility-button"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword(visible => !visible)}
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </span>
                <small id="signup-password-help">Use at least 8 characters with uppercase and lowercase letters, a number, and a special character. Do not include your first or last name.</small>
                <ul className="password-requirements" aria-label="Password requirements">
                  {Object.entries(passwordChecks).map(([requirement, passed]) => (
                    <li key={requirement} className={passed ? 'requirement-met' : 'requirement-unmet'}>
                      <span aria-hidden="true">{passed ? '✓' : '○'}</span> {requirement}
                    </li>
                  ))}
                </ul>
                {fieldErrors.password && <small className="field-error" role="alert">{fieldErrors.password}</small>}
              </label>

              {(form.accountType === 'engineer' || form.accountType === 'firm') && (
                <label className="auth-field" htmlFor="signup-discipline">
                  <span>Primary discipline family <b aria-hidden="true">*</b></span>
                  <select
                    id="signup-discipline"
                    name="disciplineFamily"
                    value={form.disciplineFamily}
                    onChange={updateField}
                    aria-invalid={Boolean(fieldErrors.disciplineFamily)}
                    className={`form-input${fieldErrors.disciplineFamily ? ' input-error' : ''}`}
                    required
                  >
                    <option value="">Select a discipline family</option>
                    {disciplineFamilies.map(discipline => <option key={discipline} value={discipline}>{discipline}</option>)}
                  </select>
                  {fieldErrors.disciplineFamily && <small className="field-error" role="alert">{fieldErrors.disciplineFamily}</small>}
                  <small>You can add specialties and services to your profile after signing up.</small>
                </label>
              )}

              <fieldset className="signup-gender-fieldset" aria-describedby={fieldErrors.gender ? 'signup-gender-error' : undefined}>
                <legend>Gender <b aria-hidden="true">*</b></legend>
                <div className="signup-gender-options">
                  {[
                    ['female', 'Female'],
                    ['male', 'Male'],
                    ['transgender', 'Transgender'],
                    ['other', 'Other'],
                  ].map(([value, label]) => (
                    <label key={value}>
                      <input
                        type="radio"
                        name="gender"
                        value={value}
                        checked={form.gender === value}
                        onChange={updateField}
                        aria-invalid={Boolean(fieldErrors.gender)}
                      />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>
                {fieldErrors.gender && <small id="signup-gender-error" className="field-error" role="alert">{fieldErrors.gender}</small>}
              </fieldset>

              <label className="auth-field" htmlFor="signup-date-of-birth">
                <span>Date of birth <b aria-hidden="true">*</b></span>
                <input
                  id="signup-date-of-birth"
                  name="dateOfBirth"
                  type="date"
                  autoComplete="bday"
                  max={getAdultDateLimit()}
                  value={form.dateOfBirth}
                  onChange={updateField}
                  aria-invalid={Boolean(fieldErrors.dateOfBirth)}
                  aria-describedby={fieldErrors.dateOfBirth ? 'signup-date-of-birth-error' : 'signup-date-of-birth-help'}
                  className={`form-input${fieldErrors.dateOfBirth ? ' input-error' : ''}`}
                  required
                />
                <small id="signup-date-of-birth-help">You must be at least 18 years old to create an account. Your birth date is not shown on your public profile.</small>
                {fieldErrors.dateOfBirth && <small id="signup-date-of-birth-error" className="field-error" role="alert">{fieldErrors.dateOfBirth}</small>}
              </label>

              <label className="auth-field" htmlFor="signup-country">
                <span>Country <b aria-hidden="true">*</b></span>
                <input
                  id="signup-country"
                  name="country"
                  type="text"
                  autoComplete="country-name"
                  maxLength={100}
                  value={form.country}
                  onChange={updateField}
                  aria-invalid={Boolean(fieldErrors.country)}
                  className={`form-input${fieldErrors.country ? ' input-error' : ''}`}
                  placeholder="Country"
                  required
                />
                {fieldErrors.country && <small className="field-error" role="alert">{fieldErrors.country}</small>}
              </label>

              <label className="signup-marketing-opt-in">
                <input
                  name="marketingOptIn"
                  type="checkbox"
                  checked={form.marketingOptIn}
                  onChange={updateField}
                />
                <span>Send me relevant project alerts and product updates</span>
              </label>

              {error && <p className="auth-notice auth-notice-error" role="alert">{error}</p>}
              {verificationEmailFailed && (
                <p className="auth-notice auth-notice-error">
                  <Link to="/resend-verification" state={{ email: form.email }}>Request a new verification email</Link>
                </p>
              )}

              <button type="submit" className="btn-primary auth-submit-btn" disabled={submitting}>
                <span>{submitting ? 'Creating account…' : 'Create account'}</span>
                {!submitting && <ArrowRight size={16} aria-hidden="true" />}
              </button>
            </form>

            <p className="signup-legal">
              By creating an account, you agree to our <Link to="/legal/terms">terms of service</Link> and{' '}
              <Link to="/legal/privacy">privacy policy</Link>.
              {form.accountType !== 'client' && (
                <> Engineers should also read our <Link to="/legal/professional-disclaimer">professional disclaimer</Link>.</>
              )}
            </p>
          </>
        )}

        <p className="auth-switch">
          Already have an account? <Link to="/login" className="register-link">Log in instead</Link>
        </p>
      </section>
    </div>
  )
}
