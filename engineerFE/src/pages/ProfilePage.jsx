import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, BriefcaseBusiness, User, CheckCircle, AlertCircle, Save, KeyRound, MapPin, ShieldCheck, Wrench, Plus, X, GraduationCap } from 'lucide-react'
import { authRequest, clearAuthToken, getAuthToken, notifyProfileUpdated } from '../auth'
import ProfilePhotoUploader from '../components/ProfilePhotoUploader'
import { validateRequired } from '../utils/validation'
import { getAdultDateLimit, validateAdultDateOfBirth } from '../utils/dateOfBirth'
import './ProfilePage.css'

const EMPTY_ENGINEER_PROFILE = {
  headline: '',
  overview: '',
  roleTitle: '',
  secondaryDisciplines: [],
  yearsExperience: 0,
  languages: [],
  deliveryModes: [],
  teamSize: 1,
  minimumProjectAmount: 0,
  minimumProjectCurrency: 'USD',
  hourlyRate: 0,
  hourlyRateCurrency: 'USD',
  availableProjectSlots: 0,
  availability: 'unavailable',
  specializations: [],
  softwareTools: [],
  standardsAndCodes: [],
  industriesServed: [],
  typicalDeliverables: [],
  credentials: [],
  education: [],
  portfolio: [],
}

const ENGINEER_PROFILE_LIST_FIELDS = [
  ['secondaryDisciplines', 'Secondary disciplines'],
  ['languages', 'Languages'],
  ['specializations', 'Specializations'],
  ['softwareTools', 'Software & tools'],
  ['standardsAndCodes', 'Standards & codes'],
  ['industriesServed', 'Industries served'],
  ['typicalDeliverables', 'Typical deliverables'],
  ['credentials', 'Credentials and licences'],
]

const ENGINEER_WIZARD_STEPS = [
  'Basics & location',
  'Education',
  'Services & skills',
  'Professional overview',
  'Expertise & rates',
  'Portfolio & review',
]

const EMPTY_EDUCATION_DRAFT = {
  degree: '',
  institution: '',
  fieldOfStudy: '',
  grade: '',
  startYear: '',
  endYear: '',
  description: '',
}

const EMPTY_PORTFOLIO_DRAFT = { title: '', description: '', url: '' }

function educationDraftHasValues(draft) {
  return Object.values(draft).some(value => String(value).trim())
}

function portfolioDraftHasValues(draft) {
  return Object.values(draft).some(value => String(value).trim())
}

function validatePortfolioDraft(draft, portfolioCount) {
  if (!portfolioDraftHasValues(draft)) return {}

  const errors = {}
  const title = draft.title.trim()
  const description = draft.description.trim()
  const url = draft.url.trim()
  if (!title) errors.portfolioDraftTitle = 'Add a title for this portfolio item.'
  else if (title.length > 150) errors.portfolioDraftTitle = 'Portfolio titles cannot exceed 150 characters.'
  if (description.length > 2000) errors.portfolioDraftDescription = 'Portfolio descriptions cannot exceed 2,000 characters.'
  if (url.length > 2048) errors.portfolioDraftUrl = 'Portfolio links cannot exceed 2,048 characters.'
  else if (url && !/^https?:\/\/\S+$/i.test(url)) {
    errors.portfolioDraftUrl = 'Portfolio links must start with http:// or https://.'
  }
  if (portfolioCount >= 12) errors.portfolioDraftTitle = 'A profile can include up to 12 portfolio items.'
  return errors
}

function normalizePortfolioDraft(draft) {
  return {
    title: draft.title.trim(),
    description: draft.description.trim(),
    url: draft.url.trim(),
  }
}

function validateEducationDraft(draft, educationCount, editingIndex) {
  const errors = {}
  const fields = [
    ['degree', 'Degree or qualification', 120, true],
    ['institution', 'University or institution', 180, true],
    ['fieldOfStudy', 'Field of study', 120, true],
    ['grade', 'Grade', 100, false],
    ['description', 'Education details', 1000, false],
  ]

  for (const [field, label, maximum, required] of fields) {
    const value = typeof draft[field] === 'string' ? draft[field].trim() : ''
    const errorField = `educationDraft${field[0].toUpperCase()}${field.slice(1)}`
    if (required && !value) errors[errorField] = `${label} is required.`
    else if (value.length > maximum) errors[errorField] = `${label} cannot exceed ${maximum} characters.`
  }

  const currentYear = new Date().getFullYear()
  for (const [field, label] of [['startYear', 'Start year'], ['endYear', 'Graduation year']]) {
    const value = draft[field]
    if (value === '' || value === undefined || value === null) continue
    const year = Number(value)
    if (!Number.isInteger(year) || year < 1950 || year > currentYear) {
      errors[`educationDraft${field[0].toUpperCase()}${field.slice(1)}`] = `${label} must be a whole year from 1950 to ${currentYear}.`
    }
  }
  if (
    draft.startYear && draft.endYear
    && Number(draft.endYear) < Number(draft.startYear)
  ) {
    errors.educationDraftEndYear = 'Graduation year cannot be earlier than the start year.'
  }
  if (editingIndex === null && educationCount >= 10) {
    errors.educationDraftDegree = 'A profile can include up to 10 education entries.'
  }
  return errors
}

function normalizeEducationDraft(draft) {
  return {
    degree: draft.degree.trim(),
    institution: draft.institution.trim(),
    fieldOfStudy: draft.fieldOfStudy.trim(),
    grade: draft.grade.trim(),
    startYear: draft.startYear ? Number(draft.startYear) : undefined,
    endYear: draft.endYear ? Number(draft.endYear) : undefined,
    description: draft.description.trim(),
  }
}

function validateEngineerProfile({
  step,
  complete = false,
  draft = false,
  fullName,
  gender,
  disciplineFamily,
  country,
  dateOfBirth,
  address,
  city,
  state,
  pincode,
  serviceList,
  skillsList,
  newService,
  newSkill,
  engineerProfile,
  portfolioDraft,
  educationDraft,
  editingEducationIndex,
}) {
  const errors = {}
  const checkBase = (complete || step === 0)
  const checkEducation = (complete || step === 1)
  const checkServices = (complete || step === 2)
  const checkOverview = (complete || step === 3)
  const checkRates = (complete || step === 4)
  const checkPortfolio = (complete || step === 5)

  if (checkBase) {
    if (!draft && !fullName.trim()) errors.fullName = 'Full name is required.'
    else if (fullName.trim().length > 120) errors.fullName = 'Full name cannot exceed 120 characters.'
    if (!draft && !['male', 'female', 'transgender', 'other'].includes(gender)) errors.gender = 'Choose a valid gender option.'
    if (!draft || dateOfBirth) {
      const dateOfBirthError = validateAdultDateOfBirth(dateOfBirth)
      if (dateOfBirthError) errors.dateOfBirth = dateOfBirthError
    }
    if (!draft && !disciplineFamily.trim()) errors.disciplineFamily = 'Primary discipline is required.'
    else if (disciplineFamily.trim().length > 200) errors.disciplineFamily = 'Discipline family cannot exceed 200 characters.'
    if (!draft && !country.trim()) errors.country = 'Country is required.'
    else if (country.trim().length > 100) errors.country = 'Country cannot exceed 100 characters.'
    if (address.length > 255) errors.address = 'Address cannot exceed 255 characters.'
    if (city.length > 100) errors.city = 'City cannot exceed 100 characters.'
    if (state.length > 100) errors.state = 'State cannot exceed 100 characters.'
    if (pincode.length > 20) errors.pincode = 'Postal code cannot exceed 20 characters.'
  }

  if (checkEducation) {
    if (educationDraftHasValues(educationDraft) || editingEducationIndex !== null) {
      Object.assign(errors, validateEducationDraft(
        educationDraft,
        engineerProfile.education.length,
        editingEducationIndex,
      ))
    }
    if (!Array.isArray(engineerProfile.education) || engineerProfile.education.length > 10) {
      errors['engineerProfile.education'] = 'Add no more than 10 education entries.'
    } else {
      engineerProfile.education.forEach((item, index) => {
        for (const [field, label, maximum] of [
          ['degree', 'Degree or qualification', 120],
          ['institution', 'University or institution', 180],
          ['fieldOfStudy', 'Field of study', 120],
        ]) {
          if (typeof item[field] !== 'string' || !item[field].trim()) {
            errors[`engineerProfile.education.${index}.${field}`] = `${label} is required.`
          } else if (item[field].length > maximum) {
            errors[`engineerProfile.education.${index}.${field}`] = `${label} cannot exceed ${maximum} characters.`
          }
        }
        if (typeof item.grade !== 'string' || item.grade.length > 100) {
          errors[`engineerProfile.education.${index}.grade`] = 'Grade cannot exceed 100 characters.'
        }
        if (typeof item.description !== 'string' || item.description.length > 1000) {
          errors[`engineerProfile.education.${index}.description`] = 'Education description cannot exceed 1,000 characters.'
        }
        const currentYear = new Date().getUTCFullYear()
        for (const field of ['startYear', 'endYear']) {
          if (item[field] === undefined || item[field] === null || item[field] === '') continue
          const year = Number(item[field])
          if (!Number.isInteger(year) || year < 1950 || year > currentYear) {
            errors[`engineerProfile.education.${index}.${field}`] = `Enter a whole year from 1950 to ${currentYear}.`
          }
        }
        if (
          item.startYear && item.endYear
          && Number(item.endYear) < Number(item.startYear)
        ) {
          errors[`engineerProfile.education.${index}.endYear`] = 'Graduation year cannot be earlier than the start year.'
        }
      })
    }
  }

  if (checkServices) {
    for (const [field, values] of [['serviceList', serviceList], ['skillsList', skillsList]]) {
      if (!Array.isArray(values) || values.length > 40 || values.some(value => typeof value !== 'string' || !value.trim() || value.length > 120)) {
        errors[field] = 'Use up to 40 entries, each 1–120 characters long.'
      }
    }
    for (const [field, value, values, label] of [
      ['serviceList', newService, serviceList, 'Service'],
      ['skillsList', newSkill, skillsList, 'Skill'],
    ]) {
      const trimmed = value.trim()
      if (trimmed.length > 120) errors[field] = `${label} cannot exceed 120 characters.`
      else if (trimmed && !values.includes(trimmed) && values.length >= 40) {
        errors[field] = `Add no more than 40 ${label.toLowerCase()} entries.`
      }
    }
  }

  if (checkOverview) {
    if (!draft && engineerProfile.headline.trim().length < 10) errors['engineerProfile.headline'] = 'Headline must be at least 10 characters.'
    else if (engineerProfile.headline.length > 180) errors['engineerProfile.headline'] = 'Headline cannot exceed 180 characters.'
    if (!draft && engineerProfile.overview.trim().length < 50) errors['engineerProfile.overview'] = 'Overview must be at least 50 characters.'
    else if (engineerProfile.overview.length > 5000) errors['engineerProfile.overview'] = 'Overview cannot exceed 5,000 characters.'
    if (engineerProfile.roleTitle.length > 120) errors['engineerProfile.roleTitle'] = 'Professional title cannot exceed 120 characters.'
    if (!draft && !disciplineFamily.trim()) errors.disciplineFamily = 'Primary discipline is required.'
    if (!draft && !country.trim()) errors.country = 'Country is required.'
    if (!draft && engineerProfile.specializations.length === 0) errors['engineerProfile.specializations'] = 'Add at least one specialization.'
    const listLimits = {
      secondaryDisciplines: 10,
      languages: 20,
      specializations: 30,
      industriesServed: 30,
    }
    for (const [field, maximum] of Object.entries(listLimits)) {
      const values = engineerProfile[field]
      if (values.length > maximum || values.some(value => typeof value !== 'string' || !value.trim() || value.length > 120)) {
        errors[`engineerProfile.${field}`] = `Use up to ${maximum} entries, each 1–120 characters long.`
      }
    }
    const years = Number(engineerProfile.yearsExperience)
    if (
      (!draft || engineerProfile.yearsExperience !== '')
      && (!Number.isInteger(years) || years < 0 || years > 70)
    ) {
      errors['engineerProfile.yearsExperience'] = 'Years of experience must be a whole number from 0 to 70.'
    }
  }

  if (checkRates) {
    const numericRules = [
      ['teamSize', 1, 500, true],
      ['minimumProjectAmount', 0, 9999999, false],
      ['hourlyRate', 0, 9999999, false],
      ['availableProjectSlots', 0, 9999999, true],
    ]
    for (const [field, minimum, maximum, integer] of numericRules) {
      if (draft && engineerProfile[field] === '') continue
      const value = Number(engineerProfile[field])
      if (engineerProfile[field] === '' || !Number.isFinite(value) || value < minimum || value > maximum || (integer && !Number.isInteger(value))) {
        errors[`engineerProfile.${field}`] = `${field === 'availableProjectSlots' ? 'Project openings' : field === 'teamSize' ? 'Team size' : field === 'hourlyRate' ? 'Hourly rate' : 'Minimum project budget'} must be ${integer ? 'a whole number ' : ''}from ${minimum} to ${maximum}.`
      }
    }
    for (const field of ['minimumProjectCurrency', 'hourlyRateCurrency']) {
      if (draft && !engineerProfile[field]) continue
      if (!/^[A-Z]{3}$/.test(engineerProfile[field])) {
        errors[`engineerProfile.${field}`] = 'Enter a valid 3-letter currency code, such as USD.'
      }
    }
    if (!['open', 'limited', 'unavailable'].includes(engineerProfile.availability)) {
      errors['engineerProfile.availability'] = 'Choose a valid availability option.'
    }
    if (engineerProfile.deliveryModes.some(mode => !['Remote', 'Hybrid', 'On-site'].includes(mode))) {
      errors['engineerProfile.deliveryModes'] = 'Choose valid delivery modes.'
    }
    const listLimits = {
      softwareTools: 40,
      standardsAndCodes: 40,
      typicalDeliverables: 40,
      credentials: 30,
    }
    for (const [field, maximum] of Object.entries(listLimits)) {
      const values = engineerProfile[field]
      if (values.length > maximum || values.some(value => typeof value !== 'string' || !value.trim() || value.length > 120)) {
        errors[`engineerProfile.${field}`] = `Use up to ${maximum} entries, each 1–120 characters long.`
      }
    }
  }

  if (checkPortfolio) {
    if (engineerProfile.portfolio.length > 12) errors['engineerProfile.portfolio'] = 'Add no more than 12 portfolio items.'
    Object.assign(errors, validatePortfolioDraft(portfolioDraft, engineerProfile.portfolio.length))
    for (const [index, item] of engineerProfile.portfolio.entries()) {
      if (!item.title.trim() || item.title.length > 150) {
        errors[`engineerProfile.portfolio.${index}`] = 'Each portfolio item needs a title of 1–150 characters.'
      }
      if (item.description.length > 2000) errors[`engineerProfile.portfolio.${index}`] = 'Portfolio descriptions cannot exceed 2,000 characters.'
      if (item.url && !/^https?:\/\/\S+$/i.test(item.url)) {
        errors[`engineerProfile.portfolio.${index}`] = 'Portfolio links must start with http:// or https://.'
      }
    }
  }

  return errors
}

function getEngineerStepForErrors(errors) {
  const fields = Object.keys(errors)
  if (fields.some(field => ['fullName', 'gender', 'dateOfBirth', 'disciplineFamily', 'country', 'address', 'city', 'state', 'pincode'].includes(field))) return 0
  if (fields.some(field => field.startsWith('engineerProfile.education') || field.startsWith('educationDraft'))) return 1
  if (fields.some(field => field.startsWith('serviceList') || field.startsWith('skillsList'))) return 2
  if (fields.some(field => ['engineerProfile.headline', 'engineerProfile.overview', 'engineerProfile.roleTitle', 'engineerProfile.specializations', 'engineerProfile.secondaryDisciplines', 'engineerProfile.languages', 'engineerProfile.industriesServed', 'engineerProfile.yearsExperience'].includes(field))) return 3
  if (fields.some(field => field.startsWith('engineerProfile.portfolio') || field.startsWith('portfolioDraft'))) return 5
  return 4
}

function FieldError({ errors, field }) {
  if (!errors[field]) return null
  return <small className="field-error" role="alert">{errors[field]}</small>
}

export default function ProfilePage() {
  const navigate = useNavigate()
  const location = useLocation()
  
  const [profile, setProfile] = useState(null)
  const [fullName, setFullName] = useState('')
  const [gender, setGender] = useState('')
  const [dateOfBirth, setDateOfBirth] = useState('')
  const [companyName, setCompanyName] = useState('')
  const [disciplineFamily, setDisciplineFamily] = useState('')
  const [country, setCountry] = useState('')
  const [marketingOptIn, setMarketingOptIn] = useState(false)
  const [address, setAddress] = useState('')
  const [city, setCity] = useState('')
  const [state, setState] = useState('')
  const [pincode, setPincode] = useState('')
  const [serviceList, setServiceList] = useState([])
  const [skillsList, setSkillsList] = useState([])
  const [newService, setNewService] = useState('')
  const [newSkill, setNewSkill] = useState('')
  const [engineerProfile, setEngineerProfile] = useState(EMPTY_ENGINEER_PROFILE)
  const [educationDraft, setEducationDraft] = useState(EMPTY_EDUCATION_DRAFT)
  const [editingEducationIndex, setEditingEducationIndex] = useState(null)
  const [portfolioDraft, setPortfolioDraft] = useState(EMPTY_PORTFOLIO_DRAFT)
  const [activeStep, setActiveStep] = useState(0)

  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [notice, setNotice] = useState(location.state?.passwordChanged ? 'Password changed successfully.' : '')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!notice) return undefined
    const timeoutId = window.setTimeout(() => setNotice(''), 4000)
    return () => window.clearTimeout(timeoutId)
  }, [notice])

  useEffect(() => {
    if (!getAuthToken()) {
      navigate('/login', { replace: true })
      return
    }
    let active = true
    authRequest('/me')
      .then(result => {
        if (active) {
          const p = result.profile || result
          setProfile(p)
          setFullName(p.fullName || '')
          setGender(p.gender || 'male')
          setDateOfBirth(p.dateOfBirth || '')
          setCompanyName(p.companyName || '')
          setDisciplineFamily(p.disciplineFamily || '')
          setCountry(p.country || '')
          setMarketingOptIn(Boolean(p.marketingOptIn))
          setAddress(p.address || '')
          setCity(p.city || '')
          setState(p.state || '')
          setPincode(p.pincode || '')
          setServiceList(Array.isArray(p.serviceList) ? p.serviceList : [])
          setSkillsList(Array.isArray(p.skillsList) ? p.skillsList : [])
          setEngineerProfile({
            ...EMPTY_ENGINEER_PROFILE,
            ...(p.engineerProfile || {}),
            secondaryDisciplines: p.engineerProfile?.secondaryDisciplines || [],
            languages: p.engineerProfile?.languages || [],
            deliveryModes: p.engineerProfile?.deliveryModes || [],
            specializations: p.engineerProfile?.specializations || [],
            softwareTools: p.engineerProfile?.softwareTools || [],
            standardsAndCodes: p.engineerProfile?.standardsAndCodes || [],
            industriesServed: p.engineerProfile?.industriesServed || [],
            typicalDeliverables: p.engineerProfile?.typicalDeliverables || [],
            credentials: p.engineerProfile?.credentials || [],
            education: p.engineerProfile?.education || [],
            portfolio: p.engineerProfile?.portfolio || [],
          })
        }
      })
      .catch(loadError => {
        if (active) {
          setError(loadError.message)
          if (!getAuthToken()) navigate('/login', { replace: true })
        }
      })
    return () => { active = false }
  }, [navigate])

  function addService() {
    const trimmed = newService.trim()
    if (trimmed.length > 120 || (trimmed && !serviceList.includes(trimmed) && serviceList.length >= 40)) {
      setFieldErrors(current => ({
        ...current,
        serviceList: trimmed.length > 120
          ? 'Service cannot exceed 120 characters.'
          : 'Add no more than 40 service entries.',
      }))
      return
    }
    if (trimmed && !serviceList.includes(trimmed)) {
      setServiceList([...serviceList, trimmed])
      setNewService('')
      setFieldErrors(current => ({ ...current, serviceList: '' }))
    }
  }

  function removeService(item) {
    setServiceList(serviceList.filter(s => s !== item))
  }

  function addSkill() {
    const trimmed = newSkill.trim()
    if (trimmed.length > 120 || (trimmed && !skillsList.includes(trimmed) && skillsList.length >= 40)) {
      setFieldErrors(current => ({
        ...current,
        skillsList: trimmed.length > 120
          ? 'Skill cannot exceed 120 characters.'
          : 'Add no more than 40 skill entries.',
      }))
      return
    }
    if (trimmed && !skillsList.includes(trimmed)) {
      setSkillsList([...skillsList, trimmed])
      setNewSkill('')
      setFieldErrors(current => ({ ...current, skillsList: '' }))
    }
  }

  function removeSkill(item) {
    setSkillsList(skillsList.filter(s => s !== item))
  }

  function updateEngineerProfile(field, value) {
    setEngineerProfile(current => ({ ...current, [field]: value }))
    setFieldErrors(current => {
      const next = { ...current }
      delete next[`engineerProfile.${field}`]
      return next
    })
  }

  function updateEngineerProfileList(field, value) {
    const items = value.split('\n').map(item => item.trim()).filter(Boolean)
    updateEngineerProfile(field, items)
  }

  function saveEducationItem() {
    const errors = validateEducationDraft(
      educationDraft,
      engineerProfile.education.length,
      editingEducationIndex,
    )
    if (Object.keys(errors).length) {
      setFieldErrors(current => ({ ...current, ...errors }))
      return
    }
    setFieldErrors(current => {
      const next = { ...current }
      Object.keys(next).filter(field => field.startsWith('educationDraft')).forEach(field => delete next[field])
      return next
    })
    const education = [...engineerProfile.education]
    if (editingEducationIndex === null) education.push(normalizeEducationDraft(educationDraft))
    else education[editingEducationIndex] = normalizeEducationDraft(educationDraft)
    updateEngineerProfile('education', education)
    setEducationDraft({ ...EMPTY_EDUCATION_DRAFT })
    setEditingEducationIndex(null)
  }

  function editEducationItem(index) {
    const item = engineerProfile.education[index]
    setEducationDraft({
      ...EMPTY_EDUCATION_DRAFT,
      ...item,
      startYear: item.startYear ?? '',
      endYear: item.endYear ?? '',
    })
    setEditingEducationIndex(index)
    setFieldErrors(current => Object.fromEntries(
      Object.entries(current).filter(([field]) => !field.startsWith('educationDraft')),
    ))
  }

  function cancelEducationEdit() {
    setEducationDraft({ ...EMPTY_EDUCATION_DRAFT })
    setEditingEducationIndex(null)
    setFieldErrors(current => Object.fromEntries(
      Object.entries(current).filter(([field]) => !field.startsWith('educationDraft')),
    ))
  }

  function removeEducationItem(index) {
    updateEngineerProfile('education', engineerProfile.education.filter((_, itemIndex) => itemIndex !== index))
    if (editingEducationIndex === index) cancelEducationEdit()
    else if (editingEducationIndex !== null && editingEducationIndex > index) {
      setEditingEducationIndex(editingEducationIndex - 1)
    }
  }

  function updateEducationDraft(field, value) {
    setEducationDraft(current => ({ ...current, [field]: value }))
    const errorField = {
      degree: 'educationDraftDegree',
      institution: 'educationDraftInstitution',
      fieldOfStudy: 'educationDraftFieldOfStudy',
      startYear: 'educationDraftStartYear',
      endYear: 'educationDraftEndYear',
      grade: 'educationDraftGrade',
      description: 'educationDraftDescription',
    }[field]
    setFieldErrors(current => {
      const next = { ...current }
      if (errorField) delete next[errorField]
      return next
    })
  }

  function addPortfolioItem() {
    const errors = validatePortfolioDraft(portfolioDraft, engineerProfile.portfolio.length)
    if (Object.keys(errors).length) {
      setFieldErrors(current => ({ ...current, ...errors }))
      return
    }
    setFieldErrors(current => {
      const next = { ...current }
      delete next.portfolioDraftTitle
      delete next.portfolioDraftDescription
      delete next.portfolioDraftUrl
      return next
    })
    updateEngineerProfile('portfolio', [
      ...engineerProfile.portfolio,
      normalizePortfolioDraft(portfolioDraft),
    ])
    setPortfolioDraft({ ...EMPTY_PORTFOLIO_DRAFT })
  }

  function removePortfolioItem(index) {
    updateEngineerProfile(
      'portfolio',
      engineerProfile.portfolio.filter((_, itemIndex) => itemIndex !== index),
    )
  }

  async function handleSubmit(event, submitForReview = false, saveDraft = false) {
    event.preventDefault()
    if (!profile) return false
    setError('')
    setNotice('')
    const shouldSaveEducationDraft = profile.accountType === 'engineer'
      && (activeStep === 1 || submitForReview)
      && (educationDraftHasValues(educationDraft) || editingEducationIndex !== null)
    const shouldSavePortfolioDraft = profile.accountType === 'engineer'
      && (activeStep === 5 || submitForReview)
      && portfolioDraftHasValues(portfolioDraft)
    const shouldSaveServiceDraft = profile.accountType === 'engineer'
      && (activeStep === 2 || submitForReview)
    const errors = profile.accountType === 'engineer'
      ? validateEngineerProfile({
        step: activeStep,
        complete: submitForReview,
        draft: saveDraft,
        fullName,
        gender,
        dateOfBirth,
        disciplineFamily,
        country,
        address,
        city,
        state,
        pincode,
        serviceList,
        skillsList,
        newService,
        newSkill,
        engineerProfile,
        portfolioDraft,
        educationDraft,
        editingEducationIndex,
      })
      : {}
    if (profile.accountType !== 'engineer') {
      const nameError = validateRequired(fullName, 'Full name')
      if (nameError) errors.fullName = nameError
      else if (fullName.trim().length > 120) errors.fullName = 'Full name cannot exceed 120 characters.'
      if (companyName.length > 200) errors.companyName = 'Company name cannot exceed 200 characters.'
      if (disciplineFamily.length > 200) errors.disciplineFamily = 'Discipline family cannot exceed 200 characters.'
      if (country.length > 100) errors.country = 'Country cannot exceed 100 characters.'
      if (!['male', 'female', 'transgender', 'other'].includes(gender)) errors.gender = 'Choose a valid gender option.'
      if (address.length > 255) errors.address = 'Address cannot exceed 255 characters.'
      if (city.length > 100) errors.city = 'City cannot exceed 100 characters.'
      if (state.length > 100) errors.state = 'State cannot exceed 100 characters.'
      if (pincode.length > 20) errors.pincode = 'Postal code cannot exceed 20 characters.'
    }
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) {
      const errorStep = profile.accountType === 'engineer' ? getEngineerStepForErrors(errors) : activeStep
      if (profile.accountType === 'engineer' && errorStep !== activeStep) setActiveStep(errorStep)
      return false
    }

    let profileToSave = { ...engineerProfile }
    const serviceListToSave = shouldSaveServiceDraft && newService.trim() && !serviceList.includes(newService.trim())
      ? [...serviceList, newService.trim()]
      : serviceList
    const skillsListToSave = shouldSaveServiceDraft && newSkill.trim() && !skillsList.includes(newSkill.trim())
      ? [...skillsList, newSkill.trim()]
      : skillsList
    if (shouldSaveEducationDraft) {
      const education = [...engineerProfile.education]
      if (editingEducationIndex === null) education.push(normalizeEducationDraft(educationDraft))
      else education[editingEducationIndex] = normalizeEducationDraft(educationDraft)
      profileToSave = { ...engineerProfile, education }
    }
    if (shouldSavePortfolioDraft) {
      profileToSave = {
        ...profileToSave,
        portfolio: [...profileToSave.portfolio, normalizePortfolioDraft(portfolioDraft)],
      }
    }
    if (saveDraft) {
      for (const field of [
        'yearsExperience',
        'teamSize',
        'minimumProjectAmount',
        'hourlyRate',
        'availableProjectSlots',
      ]) {
        if (profileToSave[field] === '') delete profileToSave[field]
      }
      for (const field of ['minimumProjectCurrency', 'hourlyRateCurrency']) {
        if (!profileToSave[field]) delete profileToSave[field]
      }
    }

    setSaving(true)
    try {
      const updatedProfile = await authRequest('/me', {
        method: 'PATCH',
        body: JSON.stringify({
          fullName,
          gender,
          companyName,
          disciplineFamily,
          country,
          marketingOptIn,
          address,
          city,
          state,
          pincode,
          ...(profile.accountType === 'engineer' && dateOfBirth ? { dateOfBirth } : {}),
          serviceList: serviceListToSave,
          skillsList: skillsListToSave,
          ...(profile.accountType === 'engineer'
            ? { engineerProfile: profileToSave, submitEngineerProfile: submitForReview }
            : {}),
        }),
      })
      const p = updatedProfile.profile || updatedProfile
      setProfile(p)
      setServiceList(Array.isArray(p.serviceList) ? p.serviceList : serviceListToSave)
      setSkillsList(Array.isArray(p.skillsList) ? p.skillsList : skillsListToSave)
      setEngineerProfile({
        ...EMPTY_ENGINEER_PROFILE,
        ...(p.engineerProfile || {}),
      })
      if (shouldSaveEducationDraft) {
        setEducationDraft({ ...EMPTY_EDUCATION_DRAFT })
        setEditingEducationIndex(null)
      }
      if (shouldSavePortfolioDraft) setPortfolioDraft({ ...EMPTY_PORTFOLIO_DRAFT })
      if (shouldSaveServiceDraft) {
        setNewService('')
        setNewSkill('')
      }
      notifyProfileUpdated(p)
      setNotice(submitForReview
        ? 'Engineer profile submitted for admin review.'
        : p.engineerProfile?.reviewStatus === 'draft'
          ? 'Profile saved as a draft. Submit it for review before it appears publicly.'
          : 'Profile updated successfully.')
      return true
    } catch (updateError) {
      setError(updateError.message || 'Unable to update your profile.')
      if (Array.isArray(updateError.errors)) {
        const apiFieldErrors = Object.fromEntries(updateError.errors
          .filter(item => item.field && item.message)
          .map(item => [item.field, item.message]))
        setFieldErrors(apiFieldErrors)
        if (profile.accountType === 'engineer' && Object.keys(apiFieldErrors).length > 0) {
          setActiveStep(getEngineerStepForErrors(apiFieldErrors))
        }
      }
      if (!getAuthToken()) navigate('/login', { replace: true })
      return false
    } finally {
      setSaving(false)
    }
  }

  async function signOut() {
    try {
      await authRequest('/logout', { method: 'POST' })
    } catch (logoutError) {
      console.error('Logout error:', logoutError)
    }
    clearAuthToken()
    navigate('/login', { replace: true })
  }

  async function navigateToStep(step, event) {
    if (step === activeStep || saving) return
    const saved = await handleSubmit(event, false, true)
    if (saved) setActiveStep(step)
  }

  const completionItems = [
    Boolean(fullName.trim()),
    Boolean(dateOfBirth),
    Boolean(gender),
    Boolean(disciplineFamily.trim()),
    Boolean(country.trim()),
    engineerProfile.education.length > 0,
    serviceList.length > 0,
    skillsList.length > 0,
    Boolean(engineerProfile.roleTitle.trim()),
    engineerProfile.headline.trim().length >= 10,
    engineerProfile.overview.trim().length >= 50,
    engineerProfile.specializations.length > 0,
    Number(engineerProfile.yearsExperience) > 0,
    engineerProfile.softwareTools.length > 0,
    engineerProfile.standardsAndCodes.length > 0,
    engineerProfile.industriesServed.length > 0,
    Number(engineerProfile.hourlyRate) > 0,
    Number(engineerProfile.minimumProjectAmount) > 0,
    engineerProfile.portfolio.length > 0,
  ]
  const completionPercentage = Math.round(
    (completionItems.filter(Boolean).length / completionItems.length) * 100,
  )
  const completedSteps = [
    Boolean(fullName.trim() && dateOfBirth && disciplineFamily.trim() && country.trim()),
    engineerProfile.education.length > 0,
    serviceList.length > 0 && skillsList.length > 0,
    engineerProfile.headline.trim().length >= 10
      && engineerProfile.overview.trim().length >= 50
      && engineerProfile.specializations.length > 0,
    Number(engineerProfile.yearsExperience) > 0
      && (Number(engineerProfile.hourlyRate) > 0 || Number(engineerProfile.minimumProjectAmount) > 0),
    engineerProfile.portfolio.length > 0,
  ]

  return (
    <div className="account-profile-page">
      {notice && (
        <div className="account-profile-toast" role="status" aria-live="polite">
          <CheckCircle size={18} aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}
      <div className="account-profile-container">
        <header className="account-profile-page-header">
          <div>
            <span className="account-profile-eyebrow">{profile?.accountType === 'engineer' ? 'ENGINEER WORKSPACE' : 'ACCOUNT SETTINGS'}</span>
            <h1 id="profile-title">{profile?.accountType === 'engineer' ? 'Build your engineer profile' : 'Profile & preferences'}</h1>
            <p>{profile?.accountType === 'engineer' ? 'Complete each step to create your public professional profile.' : 'Manage your personal information, location, and professional details.'}</p>
          </div>
          <Link to="/" className="account-profile-back-link">
            <ArrowLeft size={16} aria-hidden="true" />
            Back to marketplace
          </Link>
        </header>
        {error && (
          <div className="account-profile-error" role="alert">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}
        {Object.keys(fieldErrors).length > 0 && (
          <div className="account-profile-error" role="alert">
            <AlertCircle size={18} aria-hidden="true" />
            <ul>
              {Object.entries(fieldErrors).map(([field, message]) => (
                <li key={field}>{message}</li>
              ))}
            </ul>
          </div>
        )}

        {!profile && !error && <p className="account-profile-loading" role="status">Loading your profile…</p>}
        {profile && (
          <div className="account-profile-layout">
            <aside className="account-profile-sidebar" aria-label="Account overview">
              <div className="account-profile-identity">
                <ProfilePhotoUploader
                  currentUrl={profile.profilePhotoUrl}
                  fullName={fullName}
                  onUploaded={updatedProfile => {
                    setProfile(current => current ? { ...current, ...updatedProfile } : current)
                    setNotice('Profile photo updated successfully.')
                  }}
                />
                <h2>{fullName || 'Your account'}</h2>
                <p>{profile.email}</p>
                <span className="account-profile-role">
                  <BriefcaseBusiness size={15} aria-hidden="true" />
                  {profile.role || 'User'}
                </span>
              </div>

              <div className="account-profile-status-list">
                <div>
                  <span>Email verification</span>
                  <strong className={profile.emailVerified ? 'is-verified' : 'is-pending'}>
                    <ShieldCheck size={16} aria-hidden="true" />
                    {profile.emailVerified ? 'Verified' : 'Pending'}
                  </strong>
                </div>
                <div>
                  <span>Account status</span>
                  <strong>
                    {profile.status === 1 || profile.status === 'active' ? 'Active' : 'Pending'}
                  </strong>
                </div>
                <div>
                  <span>Account type</span>
                  <strong>{profile.accountType || 'Client'}</strong>
                </div>
                {profile.accountType === 'engineer' && (
                  <div>
                    <span>Public profile</span>
                    <strong className={profile.engineerProfile?.reviewStatus === 'approved' ? 'is-verified' : 'is-pending'}>
                      {profile.engineerProfile?.reviewStatus === 'approved'
                        ? <><CheckCircle size={16} aria-hidden="true" /> Verified</>
                        : profile.engineerProfile?.reviewStatus === 'pending'
                          ? 'Pending review'
                          : profile.engineerProfile?.reviewStatus === 'rejected'
                            ? 'Changes requested'
                            : 'Draft'}
                    </strong>
                  </div>
                )}
              </div>

              <div className="account-profile-sidebar-actions">
                <Link to="/change-password" className="account-profile-link">
                  <KeyRound size={16} aria-hidden="true" />
                  Change password
                </Link>
                <button type="button" onClick={signOut} className="account-profile-signout">
                  Sign out
                </button>
              </div>
            </aside>

            <div className="account-profile-content">
            {profile.accountType === 'engineer' && (
              <nav className="engineer-profile-wizard" aria-label="Engineer profile setup">
                <p>Engineer profile setup</p>
                <ol>
                  {ENGINEER_WIZARD_STEPS.map((step, index) => (
                    <li
                      key={step}
                      className={index === activeStep ? 'is-current' : index < activeStep ? 'is-complete' : ''}
                    >
                      <button
                        type="button"
                        aria-current={index === activeStep ? 'step' : undefined}
                        aria-label={`${step}${completedSteps[index] ? ', completed' : ''}`}
                        disabled={saving}
                        onClick={event => navigateToStep(index, event)}
                      >
                        <span>{completedSteps[index] ? <CheckCircle size={16} aria-hidden="true" /> : index + 1}</span>
                        <strong>{step}</strong>
                      </button>
                    </li>
                  ))}
                </ol>
                <div className="engineer-profile-completion">
                  <div className="engineer-profile-completion-label">
                    <span>Profile completion</span>
                    <strong>{completionPercentage}%</strong>
                  </div>
                  <div
                    className="engineer-profile-progress-track"
                    role="progressbar"
                    aria-label="Profile completion"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={completionPercentage}
                  >
                    <span style={{ width: `${completionPercentage}%` }} />
                  </div>
                </div>
              </nav>
            )}
            <form className="account-profile-form" onSubmit={handleSubmit} noValidate>
              
              {/* Section 1: Personal Details */}
              {profile.accountType !== 'engineer' || activeStep === 0 ? <section className="account-profile-section">
                <h3 className="account-profile-section-title">
                  <User size={18} color="#0b3161" /> Personal Information
                </h3>
                <div className={`account-profile-personal-grid${profile.accountType === 'engineer' ? ' engineer-profile-personal-grid' : ''}`}>
                  <label className="auth-field">
                    <span>Full Name</span>
                    <input
                      className="form-input"
                      type="text"
                      maxLength={120}
                      placeholder="e.g. Jane Smith"
                      value={fullName}
                      aria-invalid={Boolean(fieldErrors.fullName)}
                      onChange={e => {
                        setFullName(e.target.value)
                        if (fieldErrors.fullName) setFieldErrors(current => ({ ...current, fullName: '' }))
                      }}
                    />
                    <FieldError errors={fieldErrors} field="fullName" />
                  </label>
                  {profile.accountType === 'engineer' && (
                    <label className="auth-field">
                      <span>Date of birth</span>
                      <input
                        className="form-input"
                        type="date"
                        max={getAdultDateLimit()}
                        value={dateOfBirth}
                        aria-invalid={Boolean(fieldErrors.dateOfBirth)}
                        onChange={event => {
                          setDateOfBirth(event.target.value)
                          if (fieldErrors.dateOfBirth) {
                            setFieldErrors(current => {
                              const next = { ...current }
                              delete next.dateOfBirth
                              return next
                            })
                          }
                        }}
                      />
                      <FieldError errors={fieldErrors} field="dateOfBirth" />
                    </label>
                  )}
                  <label className="auth-field">
                    <span>Gender</span>
                    <select
                      className="form-input"
                      value={gender}
                      onChange={e => {
                        setGender(e.target.value)
                        if (fieldErrors.gender) setFieldErrors(current => ({ ...current, gender: '' }))
                      }}
                    >
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="transgender">Transgender</option>
                      <option value="other">Prefer not to say</option>
                    </select>
                    {fieldErrors.gender && <small className="field-error" role="alert">{fieldErrors.gender}</small>}
                  </label>
                  {profile.accountType === 'firm' && (
                    <label className="auth-field">
                      <span>Company name</span>
                      <input
                        className="form-input"
                        type="text"
                        maxLength={200}
                        value={companyName}
                        aria-invalid={Boolean(fieldErrors.companyName)}
                        onChange={event => setCompanyName(event.target.value)}
                      />
                      {fieldErrors.companyName && <small className="field-error" role="alert">{fieldErrors.companyName}</small>}
                    </label>
                  )}
                  {profile.accountType === 'engineer' && (
                    <label className="auth-field">
                      <span>Primary discipline family</span>
                      <input
                        className="form-input"
                        type="text"
                        maxLength={200}
                        placeholder="e.g. Civil & Structural Engineering"
                        value={disciplineFamily}
                        aria-invalid={Boolean(fieldErrors.disciplineFamily)}
                        onChange={event => setDisciplineFamily(event.target.value)}
                      />
                      <FieldError errors={fieldErrors} field="disciplineFamily" />
                    </label>
                  )}
                </div>
              </section> : null}

              {/* Section 2: Address Information */}
              {profile.accountType !== 'engineer' || activeStep === 0 ? <section className="account-profile-section">
                <h3 className="account-profile-section-title">
                  <MapPin size={18} color="#0b3161" /> Address & Location
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <label className="auth-field">
                    <span>Country</span>
                    <input
                      className="form-input"
                      type="text"
                      autoComplete="country-name"
                      placeholder="e.g. India"
                      maxLength={100}
                      value={country}
                      aria-invalid={Boolean(fieldErrors.country)}
                      onChange={event => setCountry(event.target.value)}
                    />
                    <FieldError errors={fieldErrors} field="country" />
                  </label>
                  <label className="auth-field">
                    <span>Street Address</span>
                    <input
                      className="form-input"
                      type="text"
                      placeholder="e.g. 123 Tech Park, Suite 400"
                      maxLength={255}
                      value={address}
                      onChange={e => setAddress(e.target.value)}
                    />
                  </label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem' }}>
                    <label className="auth-field">
                      <span>City</span>
                      <input
                        className="form-input"
                        type="text"
                        placeholder="e.g. San Francisco"
                        maxLength={100}
                        value={city}
                        onChange={e => setCity(e.target.value)}
                      />
                    </label>
                    <label className="auth-field">
                      <span>State / Province</span>
                      <input
                        className="form-input"
                        type="text"
                        placeholder="e.g. CA"
                        maxLength={100}
                        value={state}
                        onChange={e => setState(e.target.value)}
                      />
                    </label>
                    <label className="auth-field">
                      <span>Pincode / Postal Code</span>
                      <input
                        className="form-input"
                        type="text"
                        placeholder="e.g. 94105"
                        maxLength={20}
                        value={pincode}
                        onChange={e => setPincode(e.target.value)}
                      />
                    </label>
                  </div>
                </div>
              </section> : null}

              {profile.accountType === 'engineer' && activeStep === 1 && (
                <section className="account-profile-section engineer-profile-editor">
                  <h3 className="account-profile-section-title">
                    <GraduationCap size={18} color="#0b3161" /> Education
                  </h3>
                  <p className="engineer-profile-review-note">
                    Add your degree, university, field of study, grade, and attendance years. Education details are shown on your public profile after admin approval.
                  </p>
                  {engineerProfile.education.map((item, index) => (
                    <article className="engineer-profile-education-item" key={`${item.degree}-${item.institution}-${index}`}>
                      <div className="engineer-profile-education-details">
                        <dl>
                          <div><dt>Degree</dt><dd>{item.degree}</dd></div>
                          <div><dt>Institution</dt><dd>{item.institution}</dd></div>
                          <div><dt>Field of study</dt><dd>{item.fieldOfStudy}</dd></div>
                          {(item.startYear || item.endYear) && (
                            <div><dt>Attendance</dt><dd>{item.startYear || '—'} – {item.endYear || 'Present'}</dd></div>
                          )}
                          {item.grade && <div><dt>Grade / GPA</dt><dd>{item.grade}</dd></div>}
                          {item.description && <div><dt>Details</dt><dd>{item.description}</dd></div>}
                        </dl>
                      </div>
                      <div className="engineer-profile-education-item-actions">
                        <button type="button" className="account-profile-edit-button" onClick={() => editEducationItem(index)}>
                          Edit
                        </button>
                        <button type="button" className="account-profile-remove-button" onClick={() => removeEducationItem(index)}>
                          Remove
                        </button>
                      </div>
                    </article>
                  ))}
                  <div className="engineer-profile-fields">
                    <label className="auth-field">
                      <span>Degree or qualification</span>
                      <input
                        className="form-input"
                        maxLength={120}
                        value={educationDraft.degree}
                        aria-invalid={Boolean(fieldErrors.educationDraftDegree)}
                        onChange={event => updateEducationDraft('degree', event.target.value)}
                        placeholder="e.g. Bachelor of Civil Engineering"
                      />
                      <FieldError errors={fieldErrors} field="educationDraftDegree" />
                    </label>
                    <label className="auth-field">
                      <span>University or institution</span>
                      <input
                        className="form-input"
                        maxLength={180}
                        value={educationDraft.institution}
                        aria-invalid={Boolean(fieldErrors.educationDraftInstitution)}
                        onChange={event => updateEducationDraft('institution', event.target.value)}
                        placeholder="e.g. University of Toronto"
                      />
                      <FieldError errors={fieldErrors} field="educationDraftInstitution" />
                    </label>
                    <label className="auth-field">
                      <span>Field of study</span>
                      <input
                        className="form-input"
                        maxLength={120}
                        value={educationDraft.fieldOfStudy}
                        aria-invalid={Boolean(fieldErrors.educationDraftFieldOfStudy)}
                        onChange={event => updateEducationDraft('fieldOfStudy', event.target.value)}
                        placeholder="e.g. Structural Engineering"
                      />
                      <FieldError errors={fieldErrors} field="educationDraftFieldOfStudy" />
                    </label>
                    <label className="auth-field">
                      <span>Grade / GPA (optional)</span>
                      <input
                        className="form-input"
                        maxLength={100}
                        value={educationDraft.grade}
                        onChange={event => updateEducationDraft('grade', event.target.value)}
                        placeholder="e.g. 3.8 / 4.0, First Class, 85%"
                      />
                    </label>
                    <label className="auth-field">
                      <span>Start year (optional)</span>
                      <input
                        className="form-input"
                        type="number"
                        min="1950"
                        max={new Date().getFullYear()}
                        value={educationDraft.startYear}
                        aria-invalid={Boolean(fieldErrors.educationDraftStartYear)}
                        onChange={event => updateEducationDraft('startYear', event.target.value)}
                        placeholder="e.g. 2018"
                      />
                      <FieldError errors={fieldErrors} field="educationDraftStartYear" />
                    </label>
                    <label className="auth-field">
                      <span>Graduation year (optional)</span>
                      <input
                        className="form-input"
                        type="number"
                        min="1950"
                        max={new Date().getFullYear()}
                        value={educationDraft.endYear}
                        aria-invalid={Boolean(fieldErrors.educationDraftEndYear)}
                        onChange={event => updateEducationDraft('endYear', event.target.value)}
                        placeholder="e.g. 2022"
                      />
                      <FieldError errors={fieldErrors} field="educationDraftEndYear" />
                    </label>
                    <label className="auth-field engineer-profile-wide">
                      <span>Additional details (optional)</span>
                      <textarea
                        className="form-input"
                        rows={3}
                        maxLength={1000}
                        value={educationDraft.description}
                        aria-invalid={Boolean(fieldErrors.educationDraftDescription)}
                        onChange={event => updateEducationDraft('description', event.target.value)}
                        placeholder="Relevant coursework, honors, thesis, or academic achievements"
                      />
                      <FieldError errors={fieldErrors} field="educationDraftDescription" />
                    </label>
                    <div className="engineer-profile-education-actions">
                      <button type="button" className="btn-secondary account-profile-add-button" onClick={saveEducationItem}>
                        {editingEducationIndex === null
                          ? <><Plus size={16} aria-hidden="true" /> Add education</>
                          : 'Save education changes'}
                      </button>
                      {editingEducationIndex !== null && (
                        <button type="button" className="account-profile-edit-cancel" onClick={cancelEducationEdit}>
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>
                </section>
              )}

              {/* Services & Skills */}
              {profile.accountType !== 'engineer' || activeStep === 2 ? <section className="account-profile-section">
                <h3 className="account-profile-section-title">
                  <Wrench size={18} color="#0b3161" /> Services & Skills
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.5rem' }}>
                  {/* Services */}
                  <div className="account-profile-list-card">
                    <label style={{ fontWeight: 600, fontSize: '0.875rem', color: 'var(--navy)', display: 'block', marginBottom: '0.5rem' }}>
                      Offered Services
                    </label>
                    <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.75rem' }}>
                      <input
                        className="form-input"
                        type="text"
                        placeholder="Add service..."
                        value={newService}
                        aria-invalid={Boolean(fieldErrors.serviceList)}
                        onChange={e => {
                          setNewService(e.target.value)
                          if (fieldErrors.serviceList) setFieldErrors(current => ({ ...current, serviceList: '' }))
                        }}
                        onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addService() } }}
                      />
                      <button type="button" onClick={addService} className="btn-secondary account-profile-add-button" aria-label="Add service">
                        <Plus size={17} aria-hidden="true" />
                      </button>
                    </div>
                    <FieldError errors={fieldErrors} field="serviceList" />
                    <div className="account-profile-chip-list">
                      {serviceList.map(item => (
                        <span key={item} className="account-profile-chip">
                          {item}
                          <button type="button" aria-label={`Remove ${item} service`} onClick={() => removeService(item)}><X size={14} /></button>
                        </span>
                      ))}
                      {serviceList.length === 0 && <span className="account-profile-empty">No services added.</span>}
                    </div>
                  </div>

                  {/* Skills */}
                  <div className="account-profile-list-card">
                    <label style={{ fontWeight: 600, fontSize: '0.875rem', color: 'var(--navy)', display: 'block', marginBottom: '0.5rem' }}>
                      Technical Skills
                    </label>
                    <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.75rem' }}>
                      <input
                        className="form-input"
                        type="text"
                        placeholder="Add skill..."
                        value={newSkill}
                        aria-invalid={Boolean(fieldErrors.skillsList)}
                        onChange={e => {
                          setNewSkill(e.target.value)
                          if (fieldErrors.skillsList) setFieldErrors(current => ({ ...current, skillsList: '' }))
                        }}
                        onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addSkill() } }}
                      />
                      <button type="button" onClick={addSkill} className="btn-secondary account-profile-add-button" aria-label="Add skill">
                        <Plus size={17} aria-hidden="true" />
                      </button>
                    </div>
                    <FieldError errors={fieldErrors} field="skillsList" />
                    <div className="account-profile-chip-list">
                      {skillsList.map(item => (
                        <span key={item} className="account-profile-chip">
                          {item}
                          <button type="button" aria-label={`Remove ${item} skill`} onClick={() => removeSkill(item)}><X size={14} /></button>
                        </span>
                      ))}
                      {skillsList.length === 0 && <span className="account-profile-empty">No skills added.</span>}
                    </div>
                  </div>
                </div>
              </section> : null}

              {profile.accountType === 'engineer' && activeStep >= 3 && (
                <section className="account-profile-section engineer-profile-editor">
                  <h3 className="account-profile-section-title">
                    <BriefcaseBusiness size={18} color="#0b3161" /> {ENGINEER_WIZARD_STEPS[activeStep]}
                  </h3>
                  <p className="engineer-profile-review-note">
                    Your public page appears after admin approval. We’ll email you when your profile is approved or changes are requested. Changes to approved details return the profile to draft until you submit it for review again.
                  </p>
                  {engineerProfile.reviewNote && (
                    <p className="engineer-profile-review-feedback" role="status">
                      Admin feedback: {engineerProfile.reviewNote}
                    </p>
                  )}
                  {engineerProfile.reviewStatus === 'approved' && engineerProfile.slug && (
                    <Link className="engineer-profile-public-link" to={`/engineers/${engineerProfile.slug}`}>
                      View your public profile
                    </Link>
                  )}
                  <div className="engineer-profile-fields">
                    {activeStep === 3 && (
                      <>
                    <label className="auth-field">
                      <span>Professional headline</span>
                      <input
                        className="form-input"
                        value={engineerProfile.headline}
                        maxLength={180}
                        aria-invalid={Boolean(fieldErrors['engineerProfile.headline'])}
                        placeholder="e.g. Structural engineer specialising in seismic retrofit"
                        onChange={event => updateEngineerProfile('headline', event.target.value)}
                      />
                      <FieldError errors={fieldErrors} field="engineerProfile.headline" />
                    </label>
                    <label className="auth-field">
                      <span>Professional role / title</span>
                      <input
                        className="form-input"
                        value={engineerProfile.roleTitle}
                        maxLength={120}
                        placeholder="e.g. Structural Design Engineer"
                        onChange={event => updateEngineerProfile('roleTitle', event.target.value)}
                      />
                    </label>
                    <label className="auth-field engineer-profile-wide">
                      <span>Professional overview</span>
                      <textarea
                        className="form-input"
                        value={engineerProfile.overview}
                        maxLength={5000}
                        rows={5}
                        aria-invalid={Boolean(fieldErrors['engineerProfile.overview'])}
                        placeholder="Describe your experience, engineering approach, and the work you deliver."
                        onChange={event => updateEngineerProfile('overview', event.target.value)}
                      />
                      <FieldError errors={fieldErrors} field="engineerProfile.overview" />
                    </label>
                    {ENGINEER_PROFILE_LIST_FIELDS
                      .filter(([field]) => ['secondaryDisciplines', 'languages', 'specializations', 'industriesServed'].includes(field))
                      .map(([field, label]) => (
                        <label className="auth-field" key={field}>
                          <span>{label}</span>
                          <textarea
                            className="form-input"
                            rows={3}
                            value={engineerProfile[field].join('\n')}
                            placeholder="Add one item per line"
                            aria-invalid={Boolean(fieldErrors[`engineerProfile.${field}`])}
                            onChange={event => updateEngineerProfileList(field, event.target.value)}
                          />
                          <FieldError errors={fieldErrors} field={`engineerProfile.${field}`} />
                        </label>
                      ))}

                      <label className="auth-field">
                        <span>Years of experience</span>
                        <input
                          className="form-input"
                          type="number"
                          min="0"
                          max="70"
                          value={engineerProfile.yearsExperience ?? ''}
                          aria-invalid={Boolean(fieldErrors['engineerProfile.yearsExperience'])}
                          onChange={event => updateEngineerProfile('yearsExperience', event.target.value === '' ? '' : Number(event.target.value))}
                        />
                        <FieldError errors={fieldErrors} field="engineerProfile.yearsExperience" />
                      </label>
                      </>
                    )}
                    {activeStep === 4 && (
                      <>
                    <label className="auth-field">
                      <span>Team size</span>
                      <input
                        className="form-input"
                        type="number"
                        min="1"
                        max="500"
                      value={engineerProfile.teamSize ?? ''}
                      aria-invalid={Boolean(fieldErrors['engineerProfile.teamSize'])}
                      onChange={event => updateEngineerProfile('teamSize', event.target.value === '' ? '' : Number(event.target.value))}
                      />
                      <FieldError errors={fieldErrors} field="engineerProfile.teamSize" />
                    </label>
                    <label className="auth-field">
                      <span>Minimum project budget</span>
                      <input
                        className="form-input"
                        type="number"
                        min="0"
                        max="9999999"
                        placeholder="e.g. 5,000"
                      value={engineerProfile.minimumProjectAmount ?? ''}
                      aria-invalid={Boolean(fieldErrors['engineerProfile.minimumProjectAmount'])}
                      onChange={event => updateEngineerProfile('minimumProjectAmount', event.target.value === '' ? '' : Number(event.target.value))}
                      />
                      <FieldError errors={fieldErrors} field="engineerProfile.minimumProjectAmount" />
                      {/* <small className="account-profile-field-note">
                      ,999</small> */}
                    </label>
                    <label className="auth-field">
                      <span>Minimum project currency</span>
                      <input
                        className="form-input"
                        value={engineerProfile.minimumProjectCurrency}
                        maxLength={3}
                        placeholder="e.g. USD"
                        aria-invalid={Boolean(fieldErrors['engineerProfile.minimumProjectCurrency'])}
                        onChange={event => updateEngineerProfile('minimumProjectCurrency', event.target.value.toUpperCase())}
                      />
                      <FieldError errors={fieldErrors} field="engineerProfile.minimumProjectCurrency" />
                    </label>
                    <label className="auth-field">
                      <span>Hourly rate</span>
                      <input
                        className="form-input"
                        type="number"
                        min="0"
                        max="9999999"
                        placeholder="e.g. 125"
                      value={engineerProfile.hourlyRate ?? ''}
                      aria-invalid={Boolean(fieldErrors['engineerProfile.hourlyRate'])}
                      onChange={event => updateEngineerProfile('hourlyRate', event.target.value === '' ? '' : Number(event.target.value))}
                      />
                      <FieldError errors={fieldErrors} field="engineerProfile.hourlyRate" />
                      {/* <small className="account-profile-field-note">
                      ,999</small> */}
                    </label>
                    <label className="auth-field">
                      <span>Hourly rate currency</span>
                      <input
                        className="form-input"
                        value={engineerProfile.hourlyRateCurrency}
                        maxLength={3}
                        placeholder="e.g. USD"
                        aria-invalid={Boolean(fieldErrors['engineerProfile.hourlyRateCurrency'])}
                        onChange={event => updateEngineerProfile('hourlyRateCurrency', event.target.value.toUpperCase())}
                      />
                      <FieldError errors={fieldErrors} field="engineerProfile.hourlyRateCurrency" />
                    </label>
                    <label className="auth-field">
                      <span>Availability</span>
                      <select
                        className="form-input"
                        value={engineerProfile.availability}
                        onChange={event => updateEngineerProfile('availability', event.target.value)}
                      >
                        <option value="unavailable">Unavailable</option>
                        <option value="open">Open to new projects</option>
                        <option value="limited">Limited capacity</option>
                      </select>
                    </label>
                    <label className="auth-field">
                      <span>New project openings</span>
                      <input
                        className="form-input"
                        type="number"
                        min="0"
                        max="9999999"
                      value={engineerProfile.availableProjectSlots ?? ''}
                        aria-invalid={Boolean(fieldErrors['engineerProfile.availableProjectSlots'])}
                      placeholder="e.g. 3"
                      onChange={event => updateEngineerProfile('availableProjectSlots', event.target.value === '' ? '' : Number(event.target.value))}
                      />
                        <FieldError errors={fieldErrors} field="engineerProfile.availableProjectSlots" />
                      {/* <small className="account-profile-field-note">
                      ,999</small> */}
                    </label>
                    <fieldset className="engineer-profile-delivery engineer-profile-wide">
                      <legend>Delivery mode</legend>
                      {['Remote', 'Hybrid', 'On-site'].map(mode => (
                        <label key={mode}>
                          <input
                            type="checkbox"
                            checked={engineerProfile.deliveryModes.includes(mode)}
                            onChange={event => updateEngineerProfile(
                              'deliveryModes',
                              event.target.checked
                                ? [...engineerProfile.deliveryModes, mode]
                                : engineerProfile.deliveryModes.filter(value => value !== mode),
                            )}
                          />
                          {mode}
                        </label>
                      ))}
                    </fieldset>
                    {ENGINEER_PROFILE_LIST_FIELDS
                      .filter(([field]) => ['softwareTools', 'standardsAndCodes', 'typicalDeliverables', 'credentials'].includes(field))
                      .map(([field, label]) => (
                      <label className="auth-field" key={field}>
                        <span>{label}</span>
                        <textarea
                          className="form-input"
                          rows={3}
                          value={engineerProfile[field].join('\n')}
                          placeholder="Add one item per line"
                          onChange={event => updateEngineerProfileList(field, event.target.value)}
                        />
                      </label>
                    ))}
                      </>
                    )}
                    {activeStep === 5 && (
                    <div className="engineer-profile-wide">
                      <h4>Portfolio</h4>
                      <p>Add work samples you are authorised to share publicly. Do not include confidential client material.</p>
                      {engineerProfile.portfolio.map((item, index) => (
                        <div className="engineer-profile-portfolio-item" key={`${item.title}-${index}`}>
                          <div>
                            <strong>{item.title}</strong>
                            {item.description && <p>{item.description}</p>}
                            {item.url && <a href={item.url} target="_blank" rel="noreferrer">{item.url}</a>}
                          </div>
                          <button type="button" className="account-profile-remove-button" onClick={() => removePortfolioItem(index)}>
                            Remove
                          </button>
                        </div>
                      ))}
                      <div className="engineer-profile-portfolio-form">
                        <label className="auth-field">
                          <span>Project title</span>
                          <input
                            className="form-input"
                            maxLength={150}
                            value={portfolioDraft.title}
                            aria-invalid={Boolean(fieldErrors.portfolioDraftTitle)}
                            onChange={event => setPortfolioDraft(current => ({ ...current, title: event.target.value }))}
                          />
                          <FieldError errors={fieldErrors} field="portfolioDraftTitle" />
                        </label>
                        <label className="auth-field">
                          <span>Public link (optional)</span>
                          <input
                            className="form-input"
                            type="text"
                            maxLength={2048}
                            value={portfolioDraft.url}
                            aria-invalid={Boolean(fieldErrors.portfolioDraftUrl)}
                            onChange={event => setPortfolioDraft(current => ({ ...current, url: event.target.value }))}
                          />
                          <FieldError errors={fieldErrors} field="portfolioDraftUrl" />
                        </label>
                        <label className="auth-field engineer-profile-wide">
                          <span>Description</span>
                          <textarea
                            className="form-input"
                            rows={3}
                            maxLength={2000}
                            value={portfolioDraft.description}
                            aria-invalid={Boolean(fieldErrors.portfolioDraftDescription)}
                            onChange={event => setPortfolioDraft(current => ({ ...current, description: event.target.value }))}
                          />
                          <FieldError errors={fieldErrors} field="portfolioDraftDescription" />
                        </label>
                        <button type="button" className="btn-secondary account-profile-add-button" onClick={addPortfolioItem}>
                          <Plus size={16} aria-hidden="true" /> Add portfolio item
                        </button>
                      </div>
                    </div>
                    )}
                  </div>
                </section>
              )}

              {(profile.accountType !== 'engineer' || activeStep === 0) && <label className="signup-marketing-opt-in">
                <input
                  type="checkbox"
                  checked={marketingOptIn}
                  onChange={event => setMarketingOptIn(event.target.checked)}
                />
                <span>Send me relevant project alerts and product updates</span>
              </label>}

              {profile.accountType === 'engineer' && (
                <div className="engineer-profile-step-actions">
                  {activeStep > 0 && (
                    <button
                      type="button"
                      className="btn-secondary"
                      disabled={saving}
                      onClick={event => navigateToStep(activeStep - 1, event)}
                    >
                      Previous
                    </button>
                  )}
                  {activeStep < ENGINEER_WIZARD_STEPS.length - 1 && (
                    <button
                      type="button"
                      className="btn-primary"
                      disabled={saving}
                      onClick={event => navigateToStep(activeStep + 1, event)}
                    >
                      <Save size={16} aria-hidden="true" />
                      <span>{saving ? 'Saving draft…' : 'Save draft & continue'}</span>
                    </button>
                  )}
                </div>
              )}

              {(profile.accountType !== 'engineer' || activeStep === ENGINEER_WIZARD_STEPS.length - 1) && <div className="account-profile-actions">
                <button
                  type="submit"
                  className="btn-primary"
                  disabled={saving}
                  value="save"
                >
                  <Save size={16} aria-hidden="true" />
                  <span>{saving ? 'Saving changes…' : 'Save Changes'}</span>
                </button>
                {profile.accountType === 'engineer' && (
                  <button
                    type="submit"
                    className="btn-secondary"
                      disabled={saving || profile.engineerProfile?.reviewStatus === 'pending'}
                    value="submit-review"
                    onClick={event => {
                      event.preventDefault()
                      handleSubmit(event, true)
                    }}
                  >
                    {saving
                      ? 'Submitting…'
                      : profile.engineerProfile?.reviewStatus === 'pending'
                        ? 'Awaiting admin review'
                        : 'Submit profile for review'}
                  </button>
                )}
                <span className="account-profile-save-note">Your profile details can be updated at any time.</span>
              </div>}
            </form>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
