import { useState, useEffect } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  Check,
  ArrowRight,
  ArrowLeft,
  Save,
  AlertCircle,
  Loader2,
  Lock,
} from 'lucide-react'
import { apiRequest, authRequest, getAuthToken, publicApiRequest } from '../auth'
import { validateRequired } from '../utils/validation'

const PROJECT_DRAFT_STORAGE_KEY = 'engineersmp-pending-project-draft'
const INSURANCE_TYPES = [
  { value: 'personal', label: 'Personal insurance' },
  { value: 'professional', label: 'Professional insurance' },
]
const DISCIPLINES = [
  'Civil Engineering', 'Structural Engineering', 'Construction Engineering', 'Building Engineering',
  'Architectural Engineering', 'Geotechnical Engineering', 'Foundation Engineering',
  'Earthquake / Seismic Engineering', 'Wind Engineering', 'Transportation Engineering',
  'Highway Engineering', 'Traffic Engineering', 'Pavement Engineering', 'Railway Engineering',
  'Bridge Engineering', 'Tunnel Engineering', 'Airport / Aviation Infrastructure Engineering',
  'Port & Harbor Engineering', 'Coastal Engineering', 'Ocean Engineering', 'Water Resources Engineering',
  'Hydraulic Engineering', 'Hydrology Engineering', 'River Engineering', 'Irrigation Engineering',
  'Dam Engineering', 'Flood / Stormwater Engineering', 'Drainage Engineering',
  'Wastewater Engineering', 'Water Supply Engineering', 'Sanitary Engineering', 'Municipal Engineering',
  'Mechanical Engineering', 'Electrical Engineering', 'Electronics Engineering', 'Chemical Engineering', 'Process Engineering',
  'Manufacturing Engineering', 'Aerospace Engineering', 'Biomedical Engineering',
]
const ASSET_TYPES = [
  'Building', 'Bridge', 'Road', 'Plant', 'Machine', 'Product', 'Vehicle', 'PCB',
  'Battery system', 'Solar plant', 'HVAC system', 'Pipeline', 'Factory line', 'Medical device',
  'Industrial process', 'Software/hardware system', 'Ship or offshore structure',
  'Water or wastewater system', 'Mine or quarry', 'Other',
]
const INDUSTRIES = [
  'Buildings', 'Infrastructure', 'Construction', 'Manufacturing', 'Automotive', 'Aerospace',
  'Defense', 'Marine', 'Oil & Gas', 'Chemicals', 'Petrochemicals', 'Energy', 'Power utilities',
  'Renewable energy', 'Battery / EV', 'Electronics', 'Semiconductor', 'Consumer products',
  'Medical devices', 'Mining', 'Water & wastewater', 'Agriculture', 'Other',
]
const PROJECT_SCALES = ['Micro', 'Small', 'Medium', 'Large', 'Enterprise']
const ENGINEERING_STANDARDS = [
  'ISO', 'IEC', 'IEEE', 'ASME', 'ASTM', 'API', 'NFPA', 'ACI', 'AISC', 'AWS', 'SAE', 'IPC',
  'UL', 'NEC', 'EN', 'Eurocodes', 'BS', 'IS', 'India / IS / BIS / NBC and applicable local regulations',
  'United States / IBC / IRC / NEC / ASCE / local authority requirements',
  'United Kingdom / BS / Eurocodes and applicable UK regulations',
  'European Union / EN standards / Eurocodes and applicable directives',
  'Canada / CSA / NBCC and provincial requirements',
  'Australia / AS/NZS and applicable state requirements',
  'Middle East / project-specific authority requirements and adopted standards',
  'Local building codes', 'Local electrical codes', 'Client engineering standards',
]
const INPUT_TYPES = [
  'PDF', 'DWG / DXF', 'RVT', 'IFC', 'STEP / STP', 'IGES', 'SLDPRT / SLDASM', 'IPT / IAM',
  'CATPart / CATProduct', 'SKP', 'STL / OBJ / 3MF', 'CSV / XLSX', 'TXT / JSON / XML',
  'Word documents (DOC / DOCX)', 'KeyShot (BIP / KSP)', 'Illustrator (AI)', 'Photoshop (PSD / PSB)',
  'PCB design files', 'Simulation / analysis files', 'Images', 'Point clouds', 'Test data',
  'Written specification', 'Nothing yet — starting from scratch',
]
const INPUT_FILE_ACCEPT = [
  '.pdf', '.doc', '.docx', '.odt', '.rtf', '.txt', '.log', '.json', '.xml', '.yaml', '.yml',
  '.csv', '.xls', '.xlsx', '.ppt', '.pptx',
  '.dwg', '.dxf', '.dwt', '.dws', '.dgn', '.step', '.stp', '.iges', '.igs', '.stl', '.obj', '.3mf',
  '.sat', '.sab', '.ipt', '.iam', '.idw', '.ipn', '.rvt', '.rfa', '.ifc', '.nwd', '.nwc',
  '.3dm', '.skp', '.prt', '.asm', '.sldprt', '.sldasm', '.slddrw', '.catpart', '.catproduct',
  '.catdrawing', '.jt', '.x_t', '.x_b', '.3dxml', '.f3d', '.f3z', '.par', '.dft', '.slddrt',
  '.eprt', '.easm', '.edrw', '.neu', '.xas', '.xpr', '.bip', '.ksp',
  '.ai', '.psd', '.psb', '.pcbdoc', '.schdoc', '.brd', '.sch', '.kicad_pcb', '.kicad_sch',
  '.gbr', '.ger', '.gbl', '.gto', '.gtl', '.gko', '.cas', '.msh', '.inp', '.cae', '.odb', '.op2',
  '.bdf', '.nas', '.unv', '.cdb', '.las', '.laz', '.e57', '.pcd', '.pts', '.xyz', '.ply',
  '.dae', '.gltf', '.glb', '.3ds', '.fbx', '.blend', '.wrl', '.vrml',
  '.png', '.gif', '.jpg', '.jpeg', '.webp', '.tif', '.tiff',
  '.bmp', '.svg', '.zip',
].join(',')
const DELIVERABLE_TYPES = [
  'Design basis memorandum', 'Design criteria', 'Engineering report', 'Specification', 'Datasheet',
  'Calculation package', 'Compliance matrix', 'Design verification record', 'Validation report',
  'Test procedure', 'Test report', 'FAT/SAT documentation', 'Commissioning report',
  'Inspection report', 'NCR / corrective action documentation', 'Method statement', 'ITP',
  'QA/QC dossier', 'O&M manual', 'As-built dossier', 'BOM', 'EBOM', 'MBOM', 'Gerber',
  'ODB++', 'Pick-and-place files', 'PCB stack-up', 'Assembly drawing', 'CNC files', 'Toolpaths',
  'STEP', 'IGES', 'STL', 'DXF', 'DWG', 'IFC', 'RVT', 'SLDPRT / native CAD files',
  'Source code', 'Firmware image', 'PLC project', 'HMI project', 'SCADA project',
  'Simulation model', 'API', 'Data pipeline', 'ML model', 'Digital twin model', 'Dashboard',
  'Automation script',
]
const SOFTWARE_TOOLS = [
  'AutoCAD', 'Civil 3D', 'Revit', 'Tekla', 'Navisworks', 'SolidWorks', 'CATIA', 'Creo',
  'Siemens NX', 'Inventor', 'Fusion', 'Rhino', 'Plant 3D', 'MicroStation', 'ETABS', 'SAFE',
  'STAAD.Pro', 'SAP2000', 'Robot Structural Analysis', 'RAM', 'Tekla Structural Designer',
  'ANSYS', 'Abaqus', 'COMSOL', 'OpenFOAM', 'MATLAB', 'Simulink', 'Altium Designer',
  'KiCad', 'Eagle', 'EasyEDA', 'OrCAD', 'PSpice', 'LTspice', 'Proteus', 'ETAP', 'SKM',
  'PSCAD', 'DIgSILENT PowerFactory', 'PSS/E', 'Aspen Plus', 'Aspen HYSYS', 'AVEVA',
  'AutoPIPE', 'ArcGIS', 'QGIS', 'Python', 'C', 'C++', 'C#', 'Java', 'LabVIEW', 'Rust',
]
const COMMERCIAL_MODELS = [
  { value: 'Fixed price', title: 'Fixed price', description: 'One price, one delivery, clear scope.' },
  { value: 'Milestone escrow funding', title: 'Milestone project', description: 'Funded and released stage by stage.' },
  { value: 'Hourly', title: 'Hourly', description: 'Time-tracked, for open-ended support.' },
  { value: 'Retainer', title: 'Retainer', description: 'Ongoing monthly engineering capacity.' },
  { value: 'Request a quote', title: 'Request a quote', description: 'Let engineers propose the commercial model.' },
]
const PREFERRED_START_OPTIONS = [
  'Immediately', 'Within 1 week', 'Within 2 weeks', 'Within a month',
  'Start of next quarter', 'Flexible — by agreement',
]
const EMPTY_INSURANCE_DETAILS = {
  personalInsurance: { policyName: '', policyNumber: '', coverAmount: '', documentUrl: '' },
  professionalInsurance: { policyName: '', policyNumber: '', coverAmount: '', validity: '', documentUrl: '' },
}
const INITIAL_FORM_DATA = {
  title: '',
  discipline: 'Structural Engineering',
  disciplines: ['Structural Engineering'],
  assetIndustry: '',
  assetTypes: [],
  industry: '',
  location: '',
  country: '',
  city: '',
  jurisdiction: '',
  workMode: '',
  projectScale: '',
  softwareTools: [],
  professionalSignOffRequired: false,
  professionalInsuranceRequired: false,
  siteAttendanceRequired: false,
  codeStandard: '',
  codesAndStandards: [],
  inputs: '',
  inputTypes: [],
  deliverables: '',
  deliverableTypes: [],
  commercialModel: 'Request a quote',
  budget: '',
  budgetMin: '',
  budgetMax: '',
  visibility: 'public',
  ipOwnership: 'client',
  ndaRequired: false,
  ndaType: 'platform',
  timeline: '',
  preferredStart: '',
  completionDate: '',
  problemStatement: '',
}

const PROJECT_FIELD_RULES = {
  title: { label: 'Project title', minLength: 5, maxLength: 200, step: 9 },
  discipline: { label: 'Engineering discipline', maxLength: 255, step: 2 },
  country: { label: 'Country', maxLength: 100, step: 4 },
}

const VALIDATED_STEPS = [1, 2, 4, 6, 9]

function ChoiceChips({ label, options, value, onToggle, scrollable = false }) {
  return (
    <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
      <legend style={{ color: 'var(--navy)', fontSize: '0.92rem', fontWeight: 700, marginBottom: '0.65rem' }}>
        {label}
      </legend>
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: '0.5rem',
        maxHeight: scrollable ? '230px' : 'none',
        overflowY: scrollable ? 'auto' : 'visible',
        padding: scrollable ? '0.25rem' : 0,
      }}>
        {options.map(option => {
          const selected = value.includes(option)
          return (
            <button
              key={option}
              type="button"
              aria-pressed={selected}
              onClick={() => onToggle(option)}
              style={{
                border: `1px solid ${selected ? 'var(--navy)' : 'var(--border-light)'}`,
                borderRadius: '999px',
                background: selected ? 'var(--bg-alt)' : '#fff',
                color: 'var(--navy)',
                padding: '0.45rem 0.8rem',
                fontSize: '0.8rem',
                fontWeight: selected ? 700 : 500,
                cursor: 'pointer',
              }}
            >
              {option}
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}

function validateProjectField(field, value) {
  const rules = PROJECT_FIELD_RULES[field]
  const requiredError = validateRequired(value, rules.label)
  if (requiredError) return requiredError

  const length = value.trim().length
  if (rules.minLength && length < rules.minLength) {
    return `${rules.label} must be at least ${rules.minLength} characters.`
  }
  if (length > rules.maxLength) {
    return `${rules.label} must be ${rules.maxLength} characters or fewer.`
  }
  return ''
}

function getMinimumCompletionDate() {
  const date = new Date()
  date.setHours(0, 0, 0, 0)
  date.setDate(date.getDate() + 1)
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

function formatProjectBudget(formData) {
  const range = [formData.budgetMin, formData.budgetMax]
    .filter(value => value !== '' && value !== null && value !== undefined)
    .join(' - ')
  return range ? `USD ${range}` : formData.budget
}

function readProjectDraft(shouldRestore) {
  if (!shouldRestore) return { draft: null, error: '' }

  try {
    const storedDraft = sessionStorage.getItem(PROJECT_DRAFT_STORAGE_KEY)
    if (!storedDraft) return { draft: null, error: '' }
    const draft = JSON.parse(storedDraft)
    if (!draft || typeof draft !== 'object') throw new Error('Invalid project draft')
    return { draft, error: '' }
  } catch {
    return {
      draft: null,
      error: 'Your saved project progress could not be restored. Please review the form and continue.',
    }
  }
}

function normalizeProjectFormData(savedData) {
  const formData = {
    ...INITIAL_FORM_DATA,
    ...(savedData && typeof savedData === 'object' ? savedData : {}),
  }
  if (typeof formData.softwareTools === 'string') {
    formData.softwareTools = formData.softwareTools.split(',').map(value => value.trim()).filter(Boolean)
  }
  if (!Array.isArray(formData.disciplines)) {
    formData.disciplines = formData.discipline ? [formData.discipline] : []
  }
  ;['assetTypes', 'codesAndStandards', 'inputTypes', 'deliverableTypes'].forEach(field => {
    if (!Array.isArray(formData[field])) formData[field] = []
  })
  return formData
}

export default function PostProjectPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const projectIdToEdit = new URLSearchParams(location.search).get('edit')
  const templateId = new URLSearchParams(location.search).get('template')
  const [projectAccess, setProjectAccess] = useState(() => getAuthToken() ? 'checking' : 'guest')
  const [accountRole, setAccountRole] = useState('')
  const [draftResult] = useState(() => readProjectDraft(location.state?.restoreProjectDraft))
  const restoredDraft = draftResult.draft
  const [currentStep, setCurrentStep] = useState(() => Math.min(10, Math.max(1, Number(restoredDraft?.currentStep) || 1)))
  const [maxCompletedStep, setMaxCompletedStep] = useState(() => Math.min(10, Math.max(1, Number(restoredDraft?.maxCompletedStep) || 1)))
  const [workTypesList, setWorkTypesList] = useState([])
  const [isLoadingTypes, setIsLoadingTypes] = useState(true)
  const [projectFaqs, setProjectFaqs] = useState([])
  const [isLoadingFaqs, setIsLoadingFaqs] = useState(true)
  const [faqError, setFaqError] = useState('')
  const [selectedTypes, setSelectedTypes] = useState(() => Array.isArray(restoredDraft?.selectedTypes) ? restoredDraft.selectedTypes : [])
  const [insuranceTypes, setInsuranceTypes] = useState(() => Array.isArray(restoredDraft?.insuranceTypes) ? restoredDraft.insuranceTypes : [])
  const [insuranceDetails, setInsuranceDetails] = useState(() => ({
    ...EMPTY_INSURANCE_DETAILS,
    ...(restoredDraft?.insuranceDetails && typeof restoredDraft.insuranceDetails === 'object' ? restoredDraft.insuranceDetails : {}),
  }))
  const [insuranceFiles, setInsuranceFiles] = useState({})
  const [inputDocuments, setInputDocuments] = useState([])
  const [inputDocumentFiles, setInputDocumentFiles] = useState([])
  const [inputDocumentRemovals, setInputDocumentRemovals] = useState([])
  const [projectId, setProjectId] = useState(() => restoredDraft?.projectId || null)
  const [projectStatus, setProjectStatus] = useState(() => restoredDraft?.projectStatus || 'draft')
  const [loadedProjectId, setLoadedProjectId] = useState('')
  const [projectLoadError, setProjectLoadError] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [isSaved, setIsSaved] = useState(false)
  const [errorMessage, setErrorMessage] = useState(draftResult.error)
  const [successMessage, setSuccessMessage] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})

  const [formData, setFormData] = useState(() => normalizeProjectFormData(restoredDraft?.formData))
  const isEditingProject = Boolean(projectIdToEdit)
  const isLoadingProject = isEditingProject && loadedProjectId !== projectIdToEdit

  useEffect(() => {
    if (!templateId || projectIdToEdit) return undefined

    let active = true
    const disciplineLabels = {
      Civil: 'Civil Engineering',
      Structural: 'Structural Engineering',
      Mechanical: 'Mechanical Engineering',
      Electrical: 'Electrical Engineering',
      Electronics: 'Electronics Engineering',
      Chemical: 'Chemical Engineering',
    }

    publicApiRequest(`/projects/templates/${encodeURIComponent(templateId)}`)
      .then(result => {
        const template = result.data?.template
        if (!template?.title || !template?.description || !disciplineLabels[template.discipline]) {
          throw new Error('The server returned an invalid project template.')
        }
        if (!active) return
        const discipline = disciplineLabels[template.discipline]
        setFormData(current => ({
          ...current,
          title: template.title.trim().length >= 5 ? template.title : `${template.title} project`,
          problemStatement: template.description,
          discipline,
          disciplines: [discipline],
        }))
      })
      .catch(requestError => {
        if (active) setErrorMessage(requestError.message || 'Unable to load this project template.')
      })

    return () => { active = false }
  }, [templateId, projectIdToEdit])

  useEffect(() => {
    let active = true
    publicApiRequest('/projects/faqs?page=post-project')
      .then(result => {
        if (!Array.isArray(result.data.projectFaqs)) {
          throw new Error('The project FAQ response is invalid.')
        }
        if (active) setProjectFaqs(result.data.projectFaqs)
      })
      .catch(requestError => {
        if (active) setFaqError(requestError.message || 'Unable to load project FAQs.')
      })
      .finally(() => {
        if (active) setIsLoadingFaqs(false)
      })

    return () => { active = false }
  }, [])

  const steps = [
    { num: 1, label: 'Project type', hint: 'What kind of work' },
    { num: 2, label: 'Disciplines', hint: 'Who you need' },
    { num: 3, label: 'Asset & industry', hint: 'What it is' },
    { num: 4, label: 'Site & jurisdiction', hint: 'Where and which code' },
    { num: 5, label: 'Inputs', hint: 'What you can provide' },
    { num: 6, label: 'Deliverables', hint: 'What you need back' },
    { num: 7, label: 'Commercial', hint: 'Budget and model' },
    { num: 8, label: 'Confidentiality', hint: 'NDA and IP' },
    { num: 9, label: 'Timeline', hint: 'When' },
    { num: 10, label: 'Review', hint: 'Your statement of work' },
  ]

  useEffect(() => {
    if (!getAuthToken()) return undefined

    let active = true
    authRequest('/me')
      .then(profile => {
        if (!active) return
        setAccountRole(profile.role || '')
        setProjectAccess(profile.role === 'contractor' ? 'allowed' : 'denied')
      })
      .catch(accessError => {
        if (!active) return
        if (!getAuthToken()) {
          setProjectAccess('guest')
          return
        }
        setProjectAccess('error')
        setErrorMessage(accessError.message || 'Unable to verify your project permissions.')
      })

    return () => { active = false }
  }, [])

  // 1. Load dynamic engineer work types from API on 1st step
  useEffect(() => {
    let isMounted = true
    async function loadWorkTypes() {
      try {
        setIsLoadingTypes(true)
        const res = await apiRequest('/projects/work-types')
        if (res && res.data && Array.isArray(res.data.workTypes)) {
          const workTypes = res.data.workTypes
            .map(workType => typeof workType === 'string' ? workType : workType?.label)
            .filter(Boolean)
          if (isMounted) {
            setWorkTypesList(workTypes)
            setSelectedTypes(current => {
              const stillAvailable = current.filter(type => workTypes.includes(type))
              if (stillAvailable.length > 0) return stillAvailable
              return workTypes.includes('Fixed-price project')
                ? ['Fixed-price project']
                : workTypes.slice(0, 1)
            })
          }
        } else {
          throw new Error('The server returned an invalid project type list.')
        }
      } catch (err) {
        if (isMounted) setErrorMessage(err.message || 'Unable to load project types.')
      } finally {
        if (isMounted) setIsLoadingTypes(false)
      }
    }

    loadWorkTypes()
    return () => { isMounted = false }
  }, [])

  useEffect(() => {
    if (!projectIdToEdit) return undefined
    if (!getAuthToken()) {
      const redirect = `/post-project?edit=${encodeURIComponent(projectIdToEdit)}`
      navigate(`/login?redirect=${encodeURIComponent(redirect)}`, { replace: true })
      return undefined
    }
    if (projectAccess !== 'allowed') return undefined

    let active = true
    apiRequest(`/projects/${encodeURIComponent(projectIdToEdit)}`)
      .then(result => {
        if (!active) return
        const project = result.data?.project
        if (!project) throw new Error('The server returned no project details.')

        const nextFormData = {
          ...INITIAL_FORM_DATA,
          ...Object.fromEntries(
            Object.keys(INITIAL_FORM_DATA)
              .filter(field => project[field] !== undefined && project[field] !== null)
              .map(field => [field, project[field]]),
          ),
        }
        if (Array.isArray(project.disciplines) && project.disciplines.length > 0) {
          nextFormData.disciplines = project.disciplines
          nextFormData.discipline = project.discipline || project.disciplines[0]
        } else if (project.discipline) {
          nextFormData.disciplines = [project.discipline]
        }
        if (Array.isArray(project.codesAndStandards)) nextFormData.codesAndStandards = project.codesAndStandards
        else if (project.codeStandard) nextFormData.codesAndStandards = project.codeStandard.split(',').map(value => value.trim()).filter(Boolean)
        if (Array.isArray(project.softwareTools)) nextFormData.softwareTools = project.softwareTools
        if (Array.isArray(project.inputTypes)) nextFormData.inputTypes = project.inputTypes
        if (Array.isArray(project.deliverableTypes)) nextFormData.deliverableTypes = project.deliverableTypes
        setInsuranceTypes(Array.isArray(project.insuranceTypes) ? project.insuranceTypes : [])
        setInsuranceDetails({
          ...EMPTY_INSURANCE_DETAILS,
          ...(project.personalInsurance ? { personalInsurance: { ...EMPTY_INSURANCE_DETAILS.personalInsurance, ...project.personalInsurance } } : {}),
          ...(project.professionalInsurance ? { professionalInsurance: { ...EMPTY_INSURANCE_DETAILS.professionalInsurance, ...project.professionalInsurance } } : {}),
        })
        setInsuranceFiles({})
        setInputDocuments(Array.isArray(project.inputDocuments) ? project.inputDocuments : [])
        setInputDocumentFiles([])
        setInputDocumentRemovals([])
        setProjectId(project.projectId || projectIdToEdit)
        setProjectStatus(project.status || 'draft')
        setSelectedTypes(Array.isArray(project.selectedTypes) ? project.selectedTypes : [])
        setFormData(nextFormData)
        setCurrentStep(Math.min(10, Math.max(1, Number(project.currentStep) || 1)))
        setMaxCompletedStep(10)
        setFieldErrors({})
        setProjectLoadError('')
        setLoadedProjectId(projectIdToEdit)
      })
      .catch(requestError => {
        if (!active) return
        setProjectLoadError(requestError.message || 'Unable to load this project for editing.')
        setLoadedProjectId(projectIdToEdit)
      })

    return () => { active = false }
  }, [projectIdToEdit, navigate, projectAccess])

  function clearFieldError(field) {
    setFieldErrors(current => {
      if (!current[field]) return current
      const next = { ...current }
      delete next[field]
      return next
    })
  }

  function updateFormField(field, value) {
    setFormData(current => ({ ...current, [field]: value }))
    clearFieldError(field)
  }

  function toggleFormChoice(field, value) {
    const currentValues = field === 'industry'
      ? formData.industry.split(', ').filter(Boolean)
      : formData[field]
    const updated = currentValues.includes(value)
      ? currentValues.filter(item => item !== value)
      : [...currentValues, value]
    if (field === 'industry') {
      updateFormField('industry', updated.join(', '))
      updateFormField('assetIndustry', updated.join(', '))
    } else {
      updateFormField(field, updated)
    }
    if (field === 'disciplines' && updated.length > 0) {
      updateFormField('discipline', updated[0])
    } else if (field === 'codesAndStandards') {
      updateFormField('codeStandard', updated.join(', '))
    } else if (field === 'inputTypes') {
      const scratchOption = 'Nothing yet — starting from scratch'
      const next = value === scratchOption && !formData.inputTypes.includes(value)
        ? [scratchOption]
        : updated.filter(item => item !== scratchOption)
      updateFormField(field, next)
    } else if (field === 'deliverableTypes') {
      updateFormField('deliverables', updated.join(', '))
    }
  }

  // Allow unchecking, but require one selected work type before continuing.
  const toggleType = type => {
    if (selectedTypes.includes(type)) {
      const updated = selectedTypes.filter(t => t !== type)
      setSelectedTypes(updated)
      if (updated.length > 0) clearFieldError('selectedTypes')
    } else {
      setSelectedTypes([...selectedTypes, type])
      clearFieldError('selectedTypes')
    }
  }

  function updateInsuranceField(type, field, value) {
    const key = `${type}Insurance`
    setInsuranceDetails(current => ({
      ...current,
      [key]: { ...current[key], [field]: value },
    }))
    clearFieldError(`${key}.${field}`)
  }

  function toggleInsuranceType(type) {
    if (insuranceTypes.includes(type)) {
      setInsuranceTypes(current => current.filter(value => value !== type))
      setInsuranceFiles(files => ({ ...files, [type]: null }))
      setInsuranceDetails(details => ({
        ...details,
        [`${type}Insurance`]: { ...EMPTY_INSURANCE_DETAILS[`${type}Insurance`] },
      }))
      setFieldErrors(errors => {
        const next = { ...errors }
        Object.keys(next).filter(field => field.startsWith(`${type}Insurance.`)).forEach(field => delete next[field])
        return next
      })
      return
    }
    setInsuranceTypes(current => [...current, type])
  }

  function getInsuranceErrors() {
    const errors = {}
    insuranceTypes.forEach(type => {
      const key = `${type}Insurance`
      const details = insuranceDetails[key] || {}
      const label = type === 'personal' ? 'Personal' : 'Professional'
      ;['policyName', 'policyNumber', 'coverAmount', ...(type === 'professional' ? ['validity'] : [])].forEach(field => {
        if (!String(details[field] || '').trim()) errors[`${key}.${field}`] = `${label} insurance ${field === 'validity' ? 'validity' : field.replace(/([A-Z])/g, ' $1').toLowerCase()} is required.`
      })
      if (!insuranceFiles[type] && !details.documentUrl) {
        errors[`${key}.document`] = `${label} insurance document is required.`
      }
    })
    return errors
  }

  function getStepErrors(step) {
    const errors = {}
    if (step === 1 && selectedTypes.length === 0) {
      errors.selectedTypes = 'Select at least one engineering work type.'
    }
    if (step === 2 && formData.disciplines.length === 0) {
      errors.disciplines = 'Select at least one engineering discipline.'
    }
    if (step === 6) Object.assign(errors, getInsuranceErrors())
    if (step === 7 && formData.budgetMin !== '' && formData.budgetMax !== ''
      && Number(formData.budgetMin) > Number(formData.budgetMax)) {
      errors.budgetMax = 'Maximum budget must be greater than or equal to the minimum budget.'
    }
    if (step === 9 && formData.completionDate && formData.completionDate < getMinimumCompletionDate()) {
      errors.completionDate = 'Target completion date must be in the future.'
    }
    Object.entries(PROJECT_FIELD_RULES).forEach(([field, rules]) => {
      if (rules.step !== step) return
      const fieldError = validateProjectField(field, formData[field])
      if (fieldError) errors[field] = fieldError
    })
    return errors
  }

  function validateStep(step) {
    setErrorMessage('')
    const errors = getStepErrors(step)
    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  function validateAllSteps() {
    const errors = {}
    let firstInvalidStep = null
    VALIDATED_STEPS.forEach(step => {
      const stepErrors = getStepErrors(step)
      if (Object.keys(stepErrors).length > 0 && firstInvalidStep === null) {
        firstInvalidStep = step
      }
      Object.assign(errors, stepErrors)
    })
    setErrorMessage('')
    setFieldErrors(errors)
    if (firstInvalidStep !== null) setCurrentStep(firstInvalidStep)
    return firstInvalidStep === null
  }

  function applyServerValidationErrors(serverErrors) {
    const mappedErrors = {}
    const unmappedMessages = []
    ;(serverErrors || []).forEach(({ field, message }) => {
      if (field === 'selectedTypes') {
        mappedErrors.selectedTypes = message
      } else if (field === 'disciplines') {
        mappedErrors.disciplines = message
      } else if (field === 'budgetMax') {
        mappedErrors.budgetMax = message
      } else if (Object.prototype.hasOwnProperty.call(PROJECT_FIELD_RULES, field)) {
        mappedErrors[field] = message
      } else if (/^(personal|professional)Insurance\./.test(field)) {
        mappedErrors[field] = message
      } else if (message) {
        unmappedMessages.push(message)
      }
    })

    if (Object.keys(mappedErrors).length > 0) {
      setFieldErrors(mappedErrors)
      const firstInvalidStep = Object.keys(mappedErrors)
        .map(field => field === 'selectedTypes' ? 1
          : field === 'disciplines' ? 2
            : /^(personal|professional)Insurance\./.test(field) ? 6
              : field === 'budgetMax' ? 7
              : PROJECT_FIELD_RULES[field].step)
        .sort((a, b) => a - b)[0]
      setCurrentStep(firstInvalidStep)
    }
    setErrorMessage(unmappedMessages.join('\n'))
    return Object.keys(mappedErrors).length > 0 || unmappedMessages.length > 0
  }

  // Save / Sync project step-wise with backend API
  const saveProjectStep = async (nextStep = currentStep, status = 'draft') => {
    setErrorMessage('')
    const token = getAuthToken()
    if (!token) {
      try {
        sessionStorage.setItem(PROJECT_DRAFT_STORAGE_KEY, JSON.stringify({
          currentStep,
          maxCompletedStep,
          selectedTypes,
          insuranceTypes,
          insuranceDetails,
          projectId,
          projectStatus,
          formData,
        }))
      } catch {
        setErrorMessage('Unable to save your project progress in this browser. Please sign in and try again.')
        return false
      }
      navigate('/login?redirect=%2Fpost-project')
      return false
    }

    try {
      setIsSaving(true)
      const saveStatus = status === 'published' || projectStatus === 'draft'
        ? status
        : projectStatus
      const payload = {
        ...formData,
        budget: formatProjectBudget(formData),
        discipline: formData.disciplines[0] || formData.discipline,
        disciplines: formData.disciplines,
        codeStandard: formData.codesAndStandards.join(', '),
        deliverables: formData.deliverableTypes.join(', ') || formData.deliverables,
        softwareTools: formData.softwareTools,
        selectedTypes,
        insuranceTypes,
        personalInsurance: insuranceDetails.personalInsurance,
        professionalInsurance: insuranceDetails.professionalInsurance,
        inputDocumentRemovals,
        currentStep: nextStep,
        status: saveStatus,
      }

      let res
      const filesToUpload = insuranceTypes
        .map(type => [type, insuranceFiles[type]])
        .filter(([, file]) => file)
      const documentsToUpload = inputDocumentFiles
      let requestBody = JSON.stringify(payload)
      if (filesToUpload.length > 0 || documentsToUpload.length > 0 || inputDocumentRemovals.length > 0) {
        requestBody = new FormData()
        Object.entries(payload).forEach(([field, value]) => {
          requestBody.append(field, typeof value === 'string' ? value : JSON.stringify(value))
        })
        filesToUpload.forEach(([type, file]) => requestBody.append(`${type}InsuranceDocument`, file))
        documentsToUpload.forEach(file => requestBody.append('inputDocuments', file))
      }
      if (projectId) {
        res = await apiRequest(`/projects/${projectId}`, {
          method: 'PATCH',
          body: requestBody,
        })
      } else {
        res = await apiRequest('/projects', {
          method: 'POST',
          body: requestBody,
        })
      }

      const savedProject = res?.data?.project
      if (savedProject?.projectId) setProjectId(savedProject.projectId)
      setProjectStatus(savedProject?.status || saveStatus)
      if (savedProject) {
        setInsuranceDetails({
          ...EMPTY_INSURANCE_DETAILS,
          ...(savedProject.personalInsurance ? { personalInsurance: { ...EMPTY_INSURANCE_DETAILS.personalInsurance, ...savedProject.personalInsurance } } : {}),
          ...(savedProject.professionalInsurance ? { professionalInsurance: { ...EMPTY_INSURANCE_DETAILS.professionalInsurance, ...savedProject.professionalInsurance } } : {}),
        })
        setInsuranceFiles({})
        setInputDocuments(Array.isArray(savedProject.inputDocuments) ? savedProject.inputDocuments : inputDocuments)
        setInputDocumentFiles([])
        setInputDocumentRemovals([])
      }
      setIsSaved(true)
      setTimeout(() => setIsSaved(false), 3000)
      sessionStorage.removeItem(PROJECT_DRAFT_STORAGE_KEY)
      return true
    } catch (err) {
      const hasFieldErrors = applyServerValidationErrors(err.errors)
      if (!hasFieldErrors) {
        setErrorMessage(err.message || 'Failed to save project. Please verify inputs.')
      }
      return false
    } finally {
      setIsSaving(false)
    }
  }

  const handleContinue = async () => {
    if (!validateStep(currentStep)) return
    const next = currentStep + 1
    if (getAuthToken()) {
      const saved = await saveProjectStep(next, 'draft')
      if (!saved) return
    }
    setMaxCompletedStep(prev => Math.max(prev, next))
    setCurrentStep(next)
  }

  const handlePublish = async () => {
    if (!validateAllSteps()) return
    const success = await saveProjectStep(10, 'published')
    if (success) {
      setSuccessMessage('Your Statement of Work (SOW) has been published successfully!')
      setTimeout(() => {
        navigate(isEditingProject ? '/dashboard' : '/projects')
      }, 2000)
    }
  }

  const progressPercent = Math.round((currentStep / 10) * 100)
  const displayWorkTypes = workTypesList

  if (projectAccess === 'checking' || projectAccess === 'denied' || projectAccess === 'error') {
    return (
      <div className="page-wrapper auth-page-wrapper">
        <section className="auth-card" aria-labelledby="project-access-title">
          <h1 id="project-access-title">
            {projectAccess === 'checking'
              ? 'Checking project access…'
              : projectAccess === 'denied' ? 'Contractor account required' : 'Unable to verify project access'}
          </h1>
          {projectAccess === 'checking' ? (
            <p role="status">Please wait while we verify your account.</p>
          ) : projectAccess === 'denied' ? (
            <p role="alert">
              Only contractor accounts can create or manage projects.
              {accountRole === 'vendor'
                ? ' Engineer and firm accounts can browse projects and submit proposals.'
                : ' Client accounts can browse projects and engineering services.'}
            </p>
          ) : (
            <p className="auth-notice auth-notice-error" role="alert">{errorMessage}</p>
          )}
          <Link to="/projects" className="btn-primary auth-submit-btn">Browse projects</Link>
        </section>
      </div>
    )
  }

  return (
    <div className="post-project-page" style={{ backgroundColor: 'var(--bg-page)', minHeight: '100vh', paddingBottom: '5rem' }}>
      {/* Top Breadcrumb Header Bar */}
      <div style={{
        background: 'var(--navy)',
        borderBottom: '3px solid var(--red)',
        padding: '2.5rem 0 2rem 0',
        color: 'var(--white)',
      }}>
        <div className="container-wide">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <span style={{
                fontSize: '0.75rem',
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                fontWeight: 700,
                color: 'var(--white)',
                display: 'block',
                marginBottom: '0.35rem',
              }}>
                Scoped Technical Intake
              </span>
              <h1 style={{ fontSize: '2.1rem', fontWeight: 800, margin: 0, letterSpacing: '-0.02em', color: 'var(--white)' }}>
                {isEditingProject ? 'Edit an Engineering Project' : 'Post an Engineering Project'}
              </h1>
            </div>

            <div style={{ display: 'flex', gap: '2rem', alignItems: 'center' }}>
              <div style={{ borderLeft: '2px solid var(--red)', paddingLeft: '0.75rem' }}>
                <span style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--white)', display: 'block', lineHeight: 1 }}>SOW</span>
                <span style={{ fontSize: '0.72rem', color: '#ffffff' }}>Structured technical brief</span>
              </div>
              <div style={{ borderLeft: '2px solid var(--red)', paddingLeft: '0.75rem' }}>
                <span style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--white)', display: 'block', lineHeight: 1 }}>Escrow</span>
                <span style={{ fontSize: '0.72rem', color: '#ffffff' }}>Milestone-funded payment</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Wizard Layout */}
      <div className="container-wide" style={{ marginTop: '2.5rem' }}>
        {isLoadingProject && (
          <div className="post-project-field-error" role="status">Loading your project…</div>
        )}
        {(projectLoadError || errorMessage) && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.65rem',
            background: '#ffffff',
            border: '1px solid #0b3161',
            color: 'var(--red)',
            padding: '0.85rem 1.25rem',
            borderRadius: 'var(--radius)',
            marginBottom: '1.5rem',
            fontWeight: 600,
            fontSize: '0.9rem',
            whiteSpace: 'pre-line',
            overflowWrap: 'anywhere',
          }} role="alert">
            <AlertCircle size={18} />
            <span>{projectLoadError || errorMessage}</span>
          </div>
        )}

        {successMessage && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.65rem',
            background: '#ffffff',
            border: '1px solid #ffffff',
            color: '#0b3161',
            padding: '0.85rem 1.25rem',
            borderRadius: 'var(--radius)',
            marginBottom: '1.5rem',
            fontWeight: 600,
            fontSize: '0.9rem'
          }}>
            <Check size={18} />
            <span>{successMessage}</span>
          </div>
        )}

        <div className="post-project-layout" style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(240px, 280px) 1fr',
          gap: '2.5rem',
          alignItems: 'start',
        }}>
          {/* LEFT: 10-Step Sidebar with Disabled States for Future Steps */}
          <aside style={{
            background: 'var(--brand-white)',
            border: '1px solid var(--border-light)',
            borderRadius: 'var(--radius)',
            padding: '1rem 0.75rem',
          }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
              {steps.map(s => {
                const isActive = s.num === currentStep
                const isCompleted = s.num < currentStep
                // Disable step if it is greater than the max reached step, or if current step is invalid
                const isDisabled = s.num > maxCompletedStep

                return (
                  <button
                    key={s.num}
                    type="button"
                    disabled={isDisabled}
                    onClick={() => {
                      if (isDisabled) return
                      if (s.num <= currentStep || validateStep(currentStep)) {
                        setCurrentStep(s.num)
                      }
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.75rem',
                      width: '100%',
                      padding: '0.65rem 0.85rem',
                      borderRadius: 'var(--radius)',
                      border: 'none',
                      background: isActive ? 'var(--bg-alt)' : 'transparent',
                      textAlign: 'left',
                      cursor: isDisabled ? 'not-allowed' : 'pointer',
                      opacity: isDisabled ? 0.45 : 1,
                      transition: 'all 0.15s ease',
                    }}
                  >
                    {/* Circle Icon Indicator */}
                    <div style={{
                      width: '28px',
                      height: '28px',
                      borderRadius: '50%',
                      backgroundColor: isActive
                        ? 'var(--red)'
                        : isCompleted
                          ? 'var(--navy)'
                          : '#ffffff',
                      border: isActive || isCompleted ? 'none' : '1px solid var(--border-light)',
                      color: isActive || isCompleted ? 'var(--white)' : 'var(--text-muted)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '0.8rem',
                      fontWeight: 700,
                      flexShrink: 0,
                    }}>
                      {isCompleted ? (
                        <Check size={14} />
                      ) : isDisabled ? (
                        <Lock size={12} />
                      ) : (
                        s.num
                      )}
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      <span style={{
                        fontSize: '0.88rem',
                        fontWeight: isActive ? 700 : 600,
                        color: isDisabled ? 'var(--text-muted)' : 'var(--navy)',
                        lineHeight: 1.2,
                      }}>
                        {s.label}
                      </span>
                      <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                        {isDisabled ? 'Complete previous steps' : s.hint}
                      </span>
                    </div>
                  </button>
                )
              })}
            </div>
          </aside>

          {/* RIGHT: Wizard Content Card */}
          <div className="post-project-form-card" style={{
            background: 'var(--brand-white)',
            border: '1px solid var(--border-light)',
            borderRadius: 'var(--radius)',
            padding: '2rem 2.5rem 2.5rem',
          }}>
            {/* Step & Progress Counter Bar */}
            <div style={{ marginBottom: '2rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.6rem' }}>
                <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--navy)' }}>
                  Step {currentStep} of 10 — {steps[currentStep - 1].label}
                </span>
                <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                  {progressPercent}% complete
                </span>
              </div>
              <div style={{ width: '100%', height: '4px', backgroundColor: 'var(--border-light)', borderRadius: '2px', overflow: 'hidden' }}>
                <div style={{ width: `${progressPercent}%`, height: '100%', backgroundColor: 'var(--red)', transition: 'width 0.25s ease' }} />
              </div>
            </div>

            {/* STEP 1: PROJECT TYPE */}
            {currentStep === 1 && (
              <div>
                <h2 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--navy)', marginBottom: '0.5rem', letterSpacing: '-0.02em' }}>
                  What kind of engineering work is this?
                </h2>
                <p style={{ fontSize: '0.92rem', color: 'var(--text-muted)', lineHeight: 1.5, marginBottom: '1.75rem' }}>
                  This sets the shape of everything that follows. A design job, a review and an inspection need very different briefs — and very different engineers.
                </p>

                {fieldErrors.selectedTypes && (
                  <div className="post-project-field-error" role="alert">
                    <AlertCircle size={16} />
                    <span>{fieldErrors.selectedTypes}</span>
                  </div>
                )}

                {isLoadingTypes ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', padding: '2rem 0', color: 'var(--navy)' }}>
                    <Loader2 size={20} className="animate-spin" />
                    <span>Loading dynamic engineering work types...</span>
                  </div>
                ) : displayWorkTypes.length === 0 ? (
                  <p role="alert" style={{ color: 'var(--red)' }}>
                    No active project types are available. Please contact the marketplace administrator.
                  </p>
                ) : (
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))',
                    gap: '0.85rem',
                    marginBottom: '2.5rem',
                  }}>
                    {displayWorkTypes.map(t => {
                      const isChecked = selectedTypes.includes(t)
                      return (
                        <button
                          key={t}
                          type="button"
                          onClick={() => toggleType(t)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.75rem',
                            padding: '0.85rem 1rem',
                            borderRadius: 'var(--radius)',
                            border: isChecked ? '1px solid var(--red)' : '1px solid var(--border-light)',
                            backgroundColor: isChecked ? 'var(--bg-alt)' : 'var(--brand-white)',
                            textAlign: 'left',
                            cursor: 'pointer',
                            transition: 'all 0.15s ease',
                            minHeight: '62px',
                          }}
                        >
                          {/* Checkbox Box */}
                          <div style={{
                            width: '18px',
                            height: '18px',
                            borderRadius: '4px',
                            border: isChecked ? 'none' : '1px solid var(--navy)',
                            backgroundColor: isChecked ? 'var(--red)' : 'transparent',
                            color: 'var(--white)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}>
                            {isChecked && <Check size={12} strokeWidth={3} />}
                          </div>
                          <span style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--navy)', lineHeight: 1.3 }}>
                            {t}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                )}
                {currentStep === 99 && <section style={{ marginTop: '1.5rem', padding: '1rem', border: '1px solid var(--border-light)', borderRadius: 'var(--radius)', background: 'var(--bg-alt)' }}>
                  <h3 style={{ margin: '0 0 0.35rem', color: 'var(--navy)', fontSize: '1rem' }}>Professional requirements</h3>
                  <p style={{ margin: '0 0 0.85rem', color: 'var(--text-muted)', fontSize: '0.82rem', lineHeight: 1.5 }}>
                    Specify whether the engineer must carry professional indemnity insurance for this project.
                  </p>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', cursor: 'pointer', color: 'var(--navy)', fontSize: '0.9rem', fontWeight: 600 }}>
                    <input
                      type="checkbox"
                      checked={formData.professionalInsuranceRequired}
                      onChange={event => updateFormField('professionalInsuranceRequired', event.target.checked)}
                      style={{ width: '18px', height: '18px', accentColor: 'var(--red)' }}
                    />
                    Require professional indemnity insurance
                  </label>
                </section>}
                {currentStep === 99 && <section style={{ marginTop: '1rem', padding: '1rem', border: '1px solid var(--border-light)', borderRadius: 'var(--radius)' }}>
                  <h3 style={{ margin: '0 0 0.35rem', color: 'var(--navy)', fontSize: '1rem' }}>Insurance information</h3>
                  <p style={{ margin: '0 0 0.85rem', color: 'var(--text-muted)', fontSize: '0.82rem', lineHeight: 1.5 }}>
                    Select each policy type to include its required policy details and certificate.
                  </p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem' }}>
                    {INSURANCE_TYPES.map(type => (
                      <label key={type.value} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--navy)', fontWeight: 600, cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={insuranceTypes.includes(type.value)}
                          onChange={() => toggleInsuranceType(type.value)}
                          style={{ width: '18px', height: '18px', accentColor: 'var(--red)' }}
                        />
                        {type.label}
                      </label>
                    ))}
                  </div>
                  {insuranceTypes.map(type => {
                    const key = `${type}Insurance`
                    const details = insuranceDetails[key] || {}
                    const label = type === 'personal' ? 'Personal' : 'Professional'
                    const fields = [
                      ['policyName', 'Policy name'],
                      ['policyNumber', 'Policy number'],
                      ['coverAmount', 'Cover amount'],
                      ...(type === 'professional' ? [['validity', 'Valid until']] : []),
                    ]
                    return (
                      <div key={type} style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid var(--border-light)' }}>
                        <h4 style={{ margin: '0 0 0.75rem', color: 'var(--navy)' }}>{label} insurance details</h4>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.85rem' }}>
                          {fields.map(([field, fieldLabel]) => {
                            const errorKey = `${key}.${field}`
                            return (
                              <label key={field} style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', color: 'var(--navy)', fontSize: '0.88rem', fontWeight: 600 }}>
                                {fieldLabel} *
                                <input
                                  type={field === 'validity' ? 'date' : 'text'}
                                  required
                                  value={details[field] || ''}
                                  maxLength={field === 'policyName' ? 255 : 100}
                                  aria-invalid={Boolean(fieldErrors[errorKey])}
                                  onChange={event => updateInsuranceField(type, field, event.target.value)}
                                  className={`form-input ${fieldErrors[errorKey] ? 'input-error' : ''}`}
                                  style={{ padding: '0.7rem', borderRadius: 'var(--radius)', border: '1px solid var(--border-light)', color: 'var(--navy)' }}
                                />
                                {fieldErrors[errorKey] && <span className="post-project-input-error">{fieldErrors[errorKey]}</span>}
                              </label>
                            )
                          })}
                          <label style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', color: 'var(--navy)', fontSize: '0.88rem', fontWeight: 600 }}>
                            Policy document *
                            <input
                              type="file"
                              accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
                              required={!insuranceFiles[type] && !details.documentUrl}
                              aria-invalid={Boolean(fieldErrors[`${key}.document`])}
                              onChange={event => {
                                setInsuranceFiles(current => ({ ...current, [type]: event.target.files?.[0] || null }))
                                clearFieldError(`${key}.document`)
                              }}
                              className="form-input"
                              style={{ padding: '0.55rem', borderRadius: 'var(--radius)', border: '1px solid var(--border-light)', color: 'var(--navy)' }}
                            />
                            {insuranceFiles[type] && <span style={{ fontSize: '0.78rem', fontWeight: 400 }}>{insuranceFiles[type].name}</span>}
                            {!insuranceFiles[type] && details.documentUrl && (
                              <a href={details.documentUrl} target="_blank" rel="noreferrer" style={{ fontSize: '0.78rem' }}>View uploaded policy document</a>
                            )}
                            {fieldErrors[`${key}.document`] && <span className="post-project-input-error">{fieldErrors[`${key}.document`]}</span>}
                          </label>
                        </div>
                      </div>
                    )
                  })}
                </section>}
              </div>
            )}

            {currentStep === 2 && (
              <section>
                <h2 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--navy)', marginBottom: '0.5rem' }}>
                  Which engineering disciplines do you need?
                </h2>
                <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
                  Choose every specialty relevant to the project. You can refine the scope later.
                </p>
                <ChoiceChips
                  label="Engineering disciplines *"
                  options={DISCIPLINES}
                  value={formData.disciplines}
                  onToggle={value => toggleFormChoice('disciplines', value)}
                  scrollable
                />
                {fieldErrors.disciplines && <p className="post-project-input-error" role="alert">{fieldErrors.disciplines}</p>}
              </section>
            )}

            {currentStep === 3 && (
              <section style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                <div>
                  <h2 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--navy)', marginBottom: '0.5rem' }}>What are you engineering?</h2>
                  <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>Identify the asset, industry, and scale to help match the right expertise.</p>
                </div>
                <ChoiceChips label="Asset types" options={ASSET_TYPES} value={formData.assetTypes} onToggle={value => toggleFormChoice('assetTypes', value)} scrollable />
                <div className="post-project-fields-grid post-project-industry-grid">
                  <label className="post-project-form-field">
                    Industry
                    <select
                      className="form-input"
                      value={formData.industry}
                      onChange={event => {
                        updateFormField('industry', event.target.value)
                        updateFormField('assetIndustry', event.target.value)
                      }}
                    >
                      <option value="">Select an industry</option>
                      {INDUSTRIES.map(industry => <option key={industry} value={industry}>{industry}</option>)}
                    </select>
                  </label>
                  <label className="post-project-form-field">
                    Project scale
                    <select className="form-input" value={formData.projectScale} onChange={event => updateFormField('projectScale', event.target.value)}>
                      <option value="">Select a scale</option>
                      {PROJECT_SCALES.map(scale => <option key={scale} value={scale}>{scale}</option>)}
                    </select>
                  </label>
                </div>
              </section>
            )}

            {currentStep === 4 && (
              <section style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <div>
                  <h2 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--navy)', marginBottom: '0.5rem' }}>Where will the work apply?</h2>
                  <p style={{ color: 'var(--text-muted)', marginBottom: 0 }}>Provide the site and jurisdiction that govern the engineering work.</p>
                </div>
                <div className="post-project-fields-grid">
                  {[
                    ['country', 'Country *'],
                    ['city', 'City / region'],
                    ['jurisdiction', 'Jurisdiction / authority'],
                  ].map(([field, label]) => (
                    <label key={field} style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', color: 'var(--navy)', fontWeight: 600 }}>
                      {label}
                      <input
                        className={`form-input ${fieldErrors[field] ? 'input-error' : ''}`}
                        value={formData[field]}
                        maxLength={field === 'country' ? 100 : 255}
                        onChange={event => {
                          const value = event.target.value
                          updateFormField(field, value)
                          updateFormField('location', [field === 'country' ? value : formData.country, field === 'city' ? value : formData.city].filter(Boolean).join(', '))
                          if (field === 'jurisdiction') updateFormField('jurisdiction', value)
                        }}
                      />
                      {fieldErrors[field] && <span className="post-project-input-error">{fieldErrors[field]}</span>}
                    </label>
                  ))}
                </div>
                <label style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', color: 'var(--navy)', fontWeight: 600 }}>
                  Work mode
                  <select className="form-input" value={formData.workMode} onChange={event => updateFormField('workMode', event.target.value)}>
                    <option value="">Select if known</option>
                    <option value="Remote">Remote</option>
                    <option value="Hybrid">Hybrid</option>
                    <option value="On-site">On-site</option>
                  </select>
                </label>
                <ChoiceChips label="Applicable codes and standards" options={ENGINEERING_STANDARDS} value={formData.codesAndStandards} onToggle={value => toggleFormChoice('codesAndStandards', value)} scrollable />
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', color: 'var(--navy)', fontWeight: 600 }}>
                  <input type="checkbox" checked={formData.professionalSignOffRequired} onChange={event => updateFormField('professionalSignOffRequired', event.target.checked)} />
                  Professional registration or sign-off is required
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', color: 'var(--navy)', fontWeight: 600 }}>
                  <input type="checkbox" checked={formData.siteAttendanceRequired} onChange={event => updateFormField('siteAttendanceRequired', event.target.checked)} />
                  Site attendance is required
                </label>
              </section>
            )}

            {currentStep === 5 && (
              <section style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <div>
                  <h2 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--navy)', marginBottom: '0.5rem' }}>What inputs can you provide?</h2>
                  <p style={{ color: 'var(--text-muted)', marginBottom: 0 }}>Select the file formats you have and attach source material if available.</p>
                </div>
                <ChoiceChips label="Input formats" options={INPUT_TYPES} value={formData.inputTypes} onToggle={value => toggleFormChoice('inputTypes', value)} scrollable />
                <label style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', color: 'var(--navy)', fontWeight: 600 }}>
                  Notes about inputs
                  <textarea rows={4} maxLength={10000} className="form-input" value={formData.inputs} onChange={event => updateFormField('inputs', event.target.value)} />
                </label>
                <label className="post-project-upload-field">
                  Upload engineering files (CAD, SolidWorks, KeyShot, Adobe, PDF/Word, images, spreadsheets, and ZIP; up to 10 MB each)
                  <input
                    type="file"
                    multiple
                    className="post-project-file-input"
                    accept={INPUT_FILE_ACCEPT}
                    onChange={event => setInputDocumentFiles(current => [...current, ...Array.from(event.target.files || [])])}
                  />
                </label>
                {inputDocuments.filter(document => !inputDocumentRemovals.includes(document.documentPublicId)).map(document => (
                  <div key={document.documentPublicId} className="post-project-upload-list-item">
                    <a href={document.documentUrl} target="_blank" rel="noreferrer">{document.fileName}</a>
                    <button className="post-project-remove-file" type="button" onClick={() => setInputDocumentRemovals(current => [...current, document.documentPublicId])}>Remove</button>
                  </div>
                ))}
                {inputDocumentFiles.map((file, index) => (
                  <div key={`${file.name}-${file.lastModified}-${index}`} className="post-project-upload-list-item">
                    <span>{file.name}</span>
                    <button className="post-project-remove-file" type="button" onClick={() => setInputDocumentFiles(current => current.filter((_, fileIndex) => fileIndex !== index))}>Remove</button>
                  </div>
                ))}
              </section>
            )}

            {currentStep === 6 && (
              <section style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                <div>
                  <h2 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--navy)', marginBottom: '0.5rem' }}>What do you need delivered?</h2>
                  <p style={{ color: 'var(--text-muted)', marginBottom: 0 }}>Select expected outputs and list any required software or insurance policies.</p>
                </div>
                <ChoiceChips label="Deliverables" options={DELIVERABLE_TYPES} value={formData.deliverableTypes} onToggle={value => toggleFormChoice('deliverableTypes', value)} scrollable />
                <ChoiceChips label="Software and tools" options={SOFTWARE_TOOLS} value={formData.softwareTools} onToggle={value => toggleFormChoice('softwareTools', value)} scrollable />
                <section className="post-project-insurance-card">
                  <h3 style={{ margin: '0 0 0.35rem', color: 'var(--navy)' }}>Insurance information</h3>
                  <p style={{ margin: '0 0 0.85rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                    Add a policy only when it applies. Each selected policy requires the details and a certificate.
                  </p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem' }}>
                    {INSURANCE_TYPES.map(type => (
                      <label key={type.value} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--navy)', fontWeight: 600 }}>
                        <input type="checkbox" checked={insuranceTypes.includes(type.value)} onChange={() => toggleInsuranceType(type.value)} />
                        {type.label}
                      </label>
                    ))}
                  </div>
                  {insuranceTypes.map(type => {
                    const key = `${type}Insurance`
                    const details = insuranceDetails[key] || {}
                    const label = type === 'personal' ? 'Personal' : 'Professional'
                    const fields = [
                      ['policyName', 'Policy name'],
                      ['policyNumber', 'Policy number'],
                      ['coverAmount', 'Cover amount'],
                      ...(type === 'professional' ? [['validity', 'Valid until']] : []),
                    ]
                    return (
                      <div key={type} style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid var(--border-light)' }}>
                        <h4 style={{ color: 'var(--navy)' }}>{label} insurance details</h4>
                        <div className="post-project-insurance-fields">
                          {fields.map(([field, fieldLabel]) => {
                            const errorKey = `${key}.${field}`
                            return (
                              <label key={field} style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', color: 'var(--navy)', fontWeight: 600 }}>
                                {fieldLabel} *
                                <input
                                  type={field === 'validity' ? 'date' : 'text'}
                                  required
                                  value={details[field] || ''}
                                  maxLength={field === 'policyName' ? 255 : 100}
                                  aria-invalid={Boolean(fieldErrors[errorKey])}
                                  onChange={event => updateInsuranceField(type, field, event.target.value)}
                                  className="form-input"
                                />
                                {fieldErrors[errorKey] && <span className="post-project-input-error">{fieldErrors[errorKey]}</span>}
                              </label>
                            )
                          })}
                          <label className="post-project-upload-field">
                            Policy document *
                            <input
                              type="file"
                              className="post-project-file-input"
                              accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
                              required={!insuranceFiles[type] && !details.documentUrl}
                              onChange={event => {
                                setInsuranceFiles(current => ({ ...current, [type]: event.target.files?.[0] || null }))
                                clearFieldError(`${key}.document`)
                              }}
                            />
                            {insuranceFiles[type] && <span>{insuranceFiles[type].name}</span>}
                            {!insuranceFiles[type] && details.documentUrl && <a href={details.documentUrl} target="_blank" rel="noreferrer">View uploaded policy document</a>}
                            {fieldErrors[`${key}.document`] && <span className="post-project-input-error">{fieldErrors[`${key}.document`]}</span>}
                          </label>
                        </div>
                      </div>
                    )
                  })}
                </section>
              </section>
            )}

            {currentStep === 7 && (
              <section style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <div>
                  <h2 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--navy)', marginBottom: '0.5rem' }}>How should the project be priced?</h2>
                  <p style={{ color: 'var(--text-muted)', marginBottom: 0 }}>Choose a commercial model and provide a budget range if you have one.</p>
                </div>
                <ChoiceChips label="Commercial model" options={COMMERCIAL_MODELS.map(model => model.value)} value={[formData.commercialModel]} onToggle={value => updateFormField('commercialModel', value)} />
                <p className="post-project-budget-note">All budget amounts are in USD.</p>
                <div className="post-project-fields-grid">
                  {[
                    ['budgetMin', 'Minimum budget'],
                    ['budgetMax', 'Maximum budget'],
                  ].map(([field, label]) => (
                    <label key={field} className="post-project-form-field">
                      {label}
                      <span className="post-project-currency-input">
                        <span aria-hidden="true">USD</span>
                        <input
                          type="number"
                          min="0"
                          className="form-input"
                          value={formData[field]}
                          onChange={event => {
                            const value = event.target.value
                            const nextMin = field === 'budgetMin' ? value : formData.budgetMin
                            const nextMax = field === 'budgetMax' ? value : formData.budgetMax
                            updateFormField(field, value)
                            updateFormField('budget', [nextMin, nextMax].filter(item => item !== '' && item !== null && item !== undefined).join(' - '))
                          }}
                        />
                      </span>
                      {field === 'budgetMax' && fieldErrors.budgetMax && <span className="post-project-input-error">{fieldErrors.budgetMax}</span>}
                    </label>
                  ))}
                </div>
              </section>
            )}

            {currentStep === 8 && (
              <section style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <div>
                  <h2 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--navy)', marginBottom: '0.5rem' }}>Set confidentiality and IP terms</h2>
                  <p style={{ color: 'var(--text-muted)', marginBottom: 0 }}>Choose who can discover the project and how intellectual property will be handled.</p>
                </div>
                <div className="post-project-fields-grid">
                  <label className="post-project-form-field">
                    Project visibility
                    <select className="form-input" value={formData.visibility} onChange={event => {
                      updateFormField('visibility', event.target.value)
                      if (event.target.value === 'nda') updateFormField('ndaRequired', true)
                    }}>
                      <option value="public">Public</option>
                      <option value="invited">Invited engineers only</option>
                      <option value="nda">NDA-gated</option>
                      <option value="restricted">Restricted</option>
                    </select>
                  </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', color: 'var(--navy)', fontWeight: 600 }}>
                  <input type="checkbox" checked={formData.ndaRequired} onChange={event => updateFormField('ndaRequired', event.target.checked)} />
                  Require an NDA before sharing protected information
                </label>
                {formData.ndaRequired && (
                  <label className="post-project-form-field">
                    NDA type
                    <select className="form-input" value={formData.ndaType} onChange={event => updateFormField('ndaType', event.target.value)}>
                      <option value="platform">Platform NDA</option>
                      <option value="other">I will provide my own NDA</option>
                    </select>
                  </label>
                )}
                  <label className="post-project-form-field">
                    IP ownership
                    <select className="form-input" value={formData.ipOwnership} onChange={event => updateFormField('ipOwnership', event.target.value)}>
                      <option value="client">Client owns the deliverables</option>
                      <option value="shared">Shared ownership</option>
                      <option value="other">Other / to be agreed</option>
                    </select>
                  </label>
                </div>
              </section>
            )}

            {currentStep === 9 && (
              <section style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <div>
                  <h2 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--navy)', marginBottom: '0.5rem' }}>When do you need the work?</h2>
                  <p style={{ color: 'var(--text-muted)', marginBottom: 0 }}>Add a title, start preference, and a concise description of the engineering problem.</p>
                </div>
                <label className="post-project-form-field">
                  Project title *
                  <input className={`form-input ${fieldErrors.title ? 'input-error' : ''}`} value={formData.title} maxLength={200} onChange={event => updateFormField('title', event.target.value)} />
                  {fieldErrors.title && <span className="post-project-input-error">{fieldErrors.title}</span>}
                </label>
                <div className="post-project-fields-grid">
                  <label className="post-project-form-field">
                    Preferred start
                    <select className="form-input" value={formData.preferredStart} onChange={event => updateFormField('preferredStart', event.target.value)}>
                      <option value="">Select if known</option>
                      {PREFERRED_START_OPTIONS.map(option => <option key={option} value={option}>{option}</option>)}
                    </select>
                  </label>
                  <label className="post-project-form-field">
                    Target completion date
                    <input
                      type="date"
                      min={getMinimumCompletionDate()}
                      className={`form-input ${fieldErrors.completionDate ? 'input-error' : ''}`}
                      value={formData.completionDate}
                      aria-invalid={Boolean(fieldErrors.completionDate)}
                      onChange={event => {
                        const { value } = event.target
                        updateFormField('completionDate', value)
                        if (value && value < getMinimumCompletionDate()) {
                          setFieldErrors(current => ({ ...current, completionDate: 'Target completion date must be in the future.' }))
                        }
                      }}
                    />
                    {fieldErrors.completionDate && <span className="post-project-input-error">{fieldErrors.completionDate}</span>}
                  </label>
                  <label className="post-project-form-field">
                    Project duration
                    <input className="form-input" maxLength={255} value={formData.timeline} placeholder="e.g. 3-4 weeks" onChange={event => updateFormField('timeline', event.target.value)} />
                  </label>
                </div>
                <label className="post-project-form-field">
                  Engineering problem / scope
                  <textarea rows={6} maxLength={10000} className="form-input" value={formData.problemStatement} onChange={event => updateFormField('problemStatement', event.target.value)} />
                </label>
              </section>
            )}

            {/* STEP 2: DISCIPLINES & TITLE */}
            {currentStep === 12 && (
              <div>
                <h2 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--navy)', marginBottom: '0.5rem' }}>
                  Which engineering disciplines do you need?
                </h2>
                <p style={{ fontSize: '0.92rem', color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
                  Select the primary technical expertise and software requirements needed for this scope.
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', marginBottom: '2rem' }}>
                  <label style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', fontWeight: 600, color: 'var(--navy)', fontSize: '0.9rem' }}>
                    Primary Discipline *
                    <select
                      id="project-discipline"
                      className={`form-input ${fieldErrors.discipline ? 'input-error' : ''}`}
                      value={formData.discipline}
                      aria-invalid={Boolean(fieldErrors.discipline)}
                      aria-required="true"
                      aria-describedby={fieldErrors.discipline ? 'project-discipline-error' : undefined}
                      onChange={e => updateFormField('discipline', e.target.value)}
                      style={{ padding: '0.75rem', borderRadius: 'var(--radius)', border: '1px solid var(--border-light)', color: 'var(--navy)' }}
                    >
                      <option>Structural Engineering</option>
                      <option>Mechanical &amp; Machine Design</option>
                      <option>Electrical &amp; Power Systems</option>
                      <option>Civil &amp; Infrastructure</option>
                      <option>Chemical &amp; Process Piping</option>
                      <option>Aerospace &amp; Propulsion</option>
                      <option>Biomedical Engineering</option>
                    </select>
                    {fieldErrors.discipline && (
                      <span id="project-discipline-error" className="post-project-input-error">{fieldErrors.discipline}</span>
                    )}
                  </label>

                  <label style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', fontWeight: 600, color: 'var(--navy)', fontSize: '0.9rem' }}>
                    Project Title *
                    <input
                      id="project-title"
                      type="text"
                      className={`form-input ${fieldErrors.title ? 'input-error' : ''}`}
                      placeholder="e.g. 5-Storey Commercial Steel Frame Structural Calculation Package"
                      value={formData.title}
                      maxLength={PROJECT_FIELD_RULES.title.maxLength}
                      aria-invalid={Boolean(fieldErrors.title)}
                      aria-required="true"
                      aria-describedby={fieldErrors.title ? 'project-title-error' : undefined}
                      onChange={e => updateFormField('title', e.target.value)}
                      style={{ padding: '0.75rem', borderRadius: 'var(--radius)', border: '1px solid var(--border-light)', color: 'var(--navy)' }}
                    />
                    {fieldErrors.title && (
                      <span id="project-title-error" className="post-project-input-error">{fieldErrors.title}</span>
                    )}
                  </label>
                </div>
              </div>
            )}

            {/* STEP 3 - 9 (Form Stages) */}
            {currentStep >= 13 && currentStep <= 19 && (
              <div>
                <h2 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--navy)', marginBottom: '0.5rem' }}>
                  {steps[currentStep - 1].label}
                </h2>
                <p style={{ fontSize: '0.92rem', color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
                  Specify the governing standards, jurisdiction codes, inputs and milestone deliverables.
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', marginBottom: '2rem' }}>
                  {currentStep === 3 && (
                    <label style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', fontWeight: 600, color: 'var(--navy)', fontSize: '0.9rem' }}>
                      Asset &amp; Industry Classification *
                      <input
                        id="project-asset-industry"
                        type="text"
                        className={`form-input ${fieldErrors.assetIndustry ? 'input-error' : ''}`}
                        placeholder="e.g. Industrial &amp; Manufacturing, Offshore Wind, Subsea Pipeline"
                        value={formData.assetIndustry}
                        maxLength={PROJECT_FIELD_RULES.assetIndustry.maxLength}
                        aria-invalid={Boolean(fieldErrors.assetIndustry)}
                        aria-required="true"
                        aria-describedby={fieldErrors.assetIndustry ? 'project-asset-industry-error' : undefined}
                        onChange={e => updateFormField('assetIndustry', e.target.value)}
                        style={{ padding: '0.75rem', borderRadius: 'var(--radius)', border: '1px solid var(--border-light)', color: 'var(--navy)' }}
                      />
                      {fieldErrors.assetIndustry && (
                        <span id="project-asset-industry-error" className="post-project-input-error">{fieldErrors.assetIndustry}</span>
                      )}
                    </label>
                  )}

                  {currentStep === 4 && (
                    <>
                      <label style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', fontWeight: 600, color: 'var(--navy)', fontSize: '0.9rem' }}>
                        Project Site / Jurisdiction Location *
                        <input
                          id="project-location"
                          type="text"
                          className={`form-input ${fieldErrors.location ? 'input-error' : ''}`}
                          placeholder="e.g. London, UK (Remote review) or Houston, TX, USA"
                          value={formData.location}
                          maxLength={PROJECT_FIELD_RULES.location.maxLength}
                          aria-invalid={Boolean(fieldErrors.location)}
                          aria-required="true"
                          aria-describedby={fieldErrors.location ? 'project-location-error' : undefined}
                          onChange={e => updateFormField('location', e.target.value)}
                          style={{ padding: '0.75rem', borderRadius: 'var(--radius)', border: '1px solid var(--border-light)', color: 'var(--navy)' }}
                        />
                        {fieldErrors.location && (
                          <span id="project-location-error" className="post-project-input-error">{fieldErrors.location}</span>
                        )}
                      </label>
                      <label style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', fontWeight: 600, color: 'var(--navy)', fontSize: '0.9rem' }}>
                        Work Mode *
                        <select
                          id="project-work-mode"
                          className={`form-input ${fieldErrors.workMode ? 'input-error' : ''}`}
                          value={formData.workMode}
                          required
                          aria-invalid={Boolean(fieldErrors.workMode)}
                          aria-required="true"
                          aria-describedby={fieldErrors.workMode ? 'project-work-mode-error' : undefined}
                          onChange={e => updateFormField('workMode', e.target.value)}
                          style={{ padding: '0.75rem', borderRadius: 'var(--radius)', border: '1px solid var(--border-light)', color: 'var(--navy)' }}
                        >
                          <option value="">Select a work mode</option>
                          <option value="Remote">Remote</option>
                          <option value="Hybrid">Hybrid</option>
                          <option value="On-site">On-site</option>
                        </select>
                        {fieldErrors.workMode && <span id="project-work-mode-error" className="post-project-input-error">{fieldErrors.workMode}</span>}
                      </label>
                      <label style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', fontWeight: 600, color: 'var(--navy)', fontSize: '0.9rem' }}>
                        Governing Design Codes &amp; Standards *
                        <input
                          id="project-code-standard"
                          type="text"
                          className={`form-input ${fieldErrors.codeStandard ? 'input-error' : ''}`}
                          placeholder="e.g. Eurocode 3 (BS EN 1993) / AISC 360-16 / ASME Sec VIII"
                          value={formData.codeStandard}
                          maxLength={PROJECT_FIELD_RULES.codeStandard.maxLength}
                          aria-invalid={Boolean(fieldErrors.codeStandard)}
                          aria-required="true"
                          aria-describedby={fieldErrors.codeStandard ? 'project-code-standard-error' : undefined}
                          onChange={e => updateFormField('codeStandard', e.target.value)}
                          style={{ padding: '0.75rem', borderRadius: 'var(--radius)', border: '1px solid var(--border-light)', color: 'var(--navy)' }}
                        />
                        {fieldErrors.codeStandard && (
                          <span id="project-code-standard-error" className="post-project-input-error">{fieldErrors.codeStandard}</span>
                        )}
                      </label>
                    </>
                  )}

                  {currentStep === 5 && (
                    <label style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', fontWeight: 600, color: 'var(--navy)', fontSize: '0.9rem' }}>
                      Inputs &amp; Source Files Provided to Engineer *
                      <textarea
                        id="project-inputs"
                        rows={4}
                        className={`form-input ${fieldErrors.inputs ? 'input-error' : ''}`}
                        placeholder="e.g. Architectural Revit BIM model, geotechnical borehole soil report, 2D general arrangement CAD..."
                        value={formData.inputs}
                        maxLength={PROJECT_FIELD_RULES.inputs.maxLength}
                        aria-invalid={Boolean(fieldErrors.inputs)}
                        aria-required="true"
                        aria-describedby={fieldErrors.inputs ? 'project-inputs-error' : undefined}
                        onChange={e => updateFormField('inputs', e.target.value)}
                        style={{ padding: '0.75rem', borderRadius: 'var(--radius)', border: '1px solid var(--border-light)', color: 'var(--navy)' }}
                      />
                      {fieldErrors.inputs && (
                        <span id="project-inputs-error" className="post-project-input-error">{fieldErrors.inputs}</span>
                      )}
                    </label>
                  )}

                  {currentStep === 6 && (
                    <>
                      <label style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', fontWeight: 600, color: 'var(--navy)', fontSize: '0.9rem' }}>
                        Deliverables Expected *
                        <textarea
                          id="project-deliverables"
                          rows={4}
                          className={`form-input ${fieldErrors.deliverables ? 'input-error' : ''}`}
                          placeholder="e.g. MathCAD calculation report, 3D Tekla model, PE signed and stamped drawing set..."
                          value={formData.deliverables}
                          maxLength={PROJECT_FIELD_RULES.deliverables.maxLength}
                          aria-invalid={Boolean(fieldErrors.deliverables)}
                          aria-required="true"
                          aria-describedby={fieldErrors.deliverables ? 'project-deliverables-error' : undefined}
                          onChange={e => updateFormField('deliverables', e.target.value)}
                          style={{ padding: '0.75rem', borderRadius: 'var(--radius)', border: '1px solid var(--border-light)', color: 'var(--navy)' }}
                        />
                        {fieldErrors.deliverables && (
                          <span id="project-deliverables-error" className="post-project-input-error">{fieldErrors.deliverables}</span>
                        )}
                      </label>
                      <label style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', fontWeight: 600, color: 'var(--navy)', fontSize: '0.9rem' }}>
                        Software &amp; Tools
                        <input
                          id="project-software-tools"
                          type="text"
                          className="form-input"
                          placeholder="e.g. AutoCAD, SolidWorks, MATLAB"
                          value={formData.softwareTools}
                          maxLength={2000}
                          onChange={e => updateFormField('softwareTools', e.target.value)}
                          style={{ padding: '0.75rem', borderRadius: 'var(--radius)', border: '1px solid var(--border-light)', color: 'var(--navy)' }}
                        />
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Separate tools with commas.</span>
                      </label>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', cursor: 'pointer', padding: '1rem', background: 'var(--bg-alt)', borderRadius: 'var(--radius)' }}>
                        <input
                          type="checkbox"
                          checked={formData.professionalSignOffRequired}
                          onChange={e => updateFormField('professionalSignOffRequired', e.target.checked)}
                          style={{ width: '18px', height: '18px', accentColor: 'var(--red)' }}
                        />
                        <span style={{ color: 'var(--navy)', fontSize: '0.9rem' }}>Professional registration / sign-off required / Professional insurance required</span>
                      </label>
                    </>
                  )}

                  {currentStep === 7 && (
                    <>
                      <label style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', fontWeight: 600, color: 'var(--navy)', fontSize: '0.9rem' }}>
                        Budget Range *
                        <input
                          id="project-budget"
                          type="text"
                          className={`form-input ${fieldErrors.budget ? 'input-error' : ''}`}
                          placeholder="e.g. $4,500 – $6,000"
                          value={formData.budget}
                          maxLength={PROJECT_FIELD_RULES.budget.maxLength}
                          aria-invalid={Boolean(fieldErrors.budget)}
                          aria-required="true"
                          aria-describedby={fieldErrors.budget ? 'project-budget-error' : undefined}
                          onChange={e => updateFormField('budget', e.target.value)}
                          style={{ padding: '0.75rem', borderRadius: 'var(--radius)', border: '1px solid var(--border-light)', color: 'var(--navy)' }}
                        />
                        {fieldErrors.budget && (
                          <span id="project-budget-error" className="post-project-input-error">{fieldErrors.budget}</span>
                        )}
                      </label>
                      <label style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', fontWeight: 600, color: 'var(--navy)', fontSize: '0.9rem' }}>
                        Commercial Payment Model *
                        <select
                          id="project-commercial-model"
                          className={`form-input ${fieldErrors.commercialModel ? 'input-error' : ''}`}
                          value={formData.commercialModel}
                          aria-invalid={Boolean(fieldErrors.commercialModel)}
                          aria-required="true"
                          aria-describedby={fieldErrors.commercialModel ? 'project-commercial-model-error' : undefined}
                          onChange={e => updateFormField('commercialModel', e.target.value)}
                          style={{ padding: '0.75rem', borderRadius: 'var(--radius)', border: '1px solid var(--border-light)', color: 'var(--navy)' }}
                        >
                          <option>Milestone escrow funding</option>
                          <option>Fixed price upon completion</option>
                          <option>Time and materials / hourly</option>
                        </select>
                        {fieldErrors.commercialModel && (
                          <span id="project-commercial-model-error" className="post-project-input-error">{fieldErrors.commercialModel}</span>
                        )}
                      </label>
                      <label style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', fontWeight: 600, color: 'var(--navy)', fontSize: '0.9rem' }}>
                        Project Size *
                        <select
                          id="project-scale"
                          className={`form-input ${fieldErrors.projectScale ? 'input-error' : ''}`}
                          value={formData.projectScale}
                          required
                          aria-invalid={Boolean(fieldErrors.projectScale)}
                          aria-required="true"
                          aria-describedby={fieldErrors.projectScale ? 'project-scale-error' : undefined}
                          onChange={e => updateFormField('projectScale', e.target.value)}
                          style={{ padding: '0.75rem', borderRadius: 'var(--radius)', border: '1px solid var(--border-light)', color: 'var(--navy)' }}
                        >
                          <option value="">Select project scale</option>
                          <option value="Medium">Medium</option>
                          <option value="Large">Large</option>
                          <option value="Enterprise">Enterprise</option>
                        </select>
                        {fieldErrors.projectScale && <span id="project-scale-error" className="post-project-input-error">{fieldErrors.projectScale}</span>}
                      </label>
                    </>
                  )}

                  {currentStep === 8 && (
                    <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
                      <legend style={{ color: 'var(--navy)', fontSize: '0.95rem', fontWeight: 700, marginBottom: '0.75rem' }}>Confidentiality requirement</legend>
                      <label style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem', cursor: 'pointer', padding: '1rem', background: 'var(--bg-alt)', borderRadius: 'var(--radius)', marginBottom: '0.75rem' }}>
                        <input
                          type="checkbox"
                          checked={formData.ndaRequired}
                          onChange={e => updateFormField('ndaRequired', e.target.checked)}
                          style={{ width: '18px', height: '18px', accentColor: 'var(--red)', marginTop: '0.1rem' }}
                        />
                        <span>
                          <strong style={{ display: 'block', color: 'var(--navy)', fontSize: '0.92rem' }}>NDA required</strong>
                          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Require engineers to accept confidentiality terms before accessing protected project information.</span>
                        </span>
                      </label>
                      {formData.ndaRequired && (
                        <div className="post-project-nda-options" role="radiogroup" aria-label="NDA type">
                          <label>
                            <input
                              type="radio"
                              name="ndaType"
                              value="platform"
                              checked={formData.ndaType === 'platform'}
                              onChange={() => updateFormField('ndaType', 'platform')}
                            />
                            <span><strong>Platform NDA</strong><small>Use the platform mutual NDA.</small></span>
                          </label>
                          <label>
                            <input
                              type="radio"
                              name="ndaType"
                              value="other"
                              checked={formData.ndaType === 'other'}
                              onChange={() => updateFormField('ndaType', 'other')}
                            />
                            <span><strong>Other NDA</strong><small>The client will provide their own NDA.</small></span>
                          </label>
                        </div>
                      )}
                    </fieldset>
                  )}

                  {currentStep === 9 && (
                    <label style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', fontWeight: 600, color: 'var(--navy)', fontSize: '0.9rem' }}>
                      Target Project Duration / Timeline *
                      <input
                        id="project-timeline"
                        type="text"
                        className={`form-input ${fieldErrors.timeline ? 'input-error' : ''}`}
                        placeholder="e.g. 3-4 weeks, or immediate delivery required"
                        value={formData.timeline}
                        maxLength={PROJECT_FIELD_RULES.timeline.maxLength}
                        aria-invalid={Boolean(fieldErrors.timeline)}
                        aria-required="true"
                        aria-describedby={fieldErrors.timeline ? 'project-timeline-error' : undefined}
                        onChange={e => updateFormField('timeline', e.target.value)}
                        style={{ padding: '0.75rem', borderRadius: 'var(--radius)', border: '1px solid var(--border-light)', color: 'var(--navy)' }}
                      />
                      {fieldErrors.timeline && (
                        <span id="project-timeline-error" className="post-project-input-error">{fieldErrors.timeline}</span>
                      )}
                    </label>
                  )}
                </div>
              </div>
            )}

            {/* STEP 10: STATEMENT OF WORK REVIEW */}
            {currentStep === 10 && (
              <div>
                <h2 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--navy)', marginBottom: '0.5rem' }}>
                  Review your Statement of Work (SOW)
                </h2>
                <p style={{ fontSize: '0.92rem', color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
                  Confirm your project brief before publishing to verified engineers.
                </p>
                <div style={{ background: 'var(--bg-alt)', border: '1px solid var(--border-light)', borderRadius: 'var(--radius)', padding: '1.75rem', marginBottom: '2rem' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1.5rem' }}>
                    <div>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>Project Title</span>
                      <p style={{ margin: '0.2rem 0', fontWeight: 700, color: 'var(--navy)', fontSize: '1.05rem' }}>{formData.title || 'Untitled Project'}</p>
                    </div>
                    <div>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>Primary Discipline</span>
                      <p style={{ margin: '0.2rem 0', fontWeight: 700, color: 'var(--navy)', fontSize: '1.05rem' }}>{formData.disciplines.join(', ') || formData.discipline}</p>
                    </div>
                    <div>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>Asset &amp; Industry</span>
                      <p style={{ margin: '0.2rem 0', fontWeight: 600, color: 'var(--navy)' }}>{formData.assetIndustry}</p>
                    </div>
                    <div>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>Jurisdiction &amp; Work Mode</span>
                      <p style={{ margin: '0.2rem 0', fontWeight: 600, color: 'var(--navy)' }}>
                        {[formData.location, formData.workMode].filter(Boolean).join(' | ') || 'Not specified'}
                      </p>
                    </div>
                    <div>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>Selected Work Types</span>
                      <p style={{ margin: '0.2rem 0', fontWeight: 600, color: 'var(--navy)' }}>{selectedTypes.join(', ')}</p>
                    </div>
                    <div>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>Standards &amp; Codes</span>
                      <p style={{ margin: '0.2rem 0', fontWeight: 600, color: 'var(--navy)' }}>{formData.codeStandard || 'Not specified'}</p>
                    </div>
                    <div>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>Estimated Budget</span>
                      <p style={{ margin: '0.2rem 0', fontWeight: 700, color: 'var(--navy)' }}>{formatProjectBudget(formData) || 'Not specified'}</p>
                    </div>
                    <div>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>Escrow Funding</span>
                      <p style={{ margin: '0.2rem 0', fontWeight: 600, color: 'var(--navy)' }}>{formData.commercialModel}</p>
                    </div>
                    <div>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>Confidentiality</span>
                      <p style={{ margin: '0.2rem 0', fontWeight: 600, color: 'var(--navy)' }}>
                        {formData.ndaRequired ? `${formData.ndaType === 'other' ? 'Other NDA' : 'Platform NDA'} required` : 'Other NDA'}
                      </p>
                    </div>
                    <div>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>Project Scale &amp; Timeline</span>
                      <p style={{ margin: '0.2rem 0', fontWeight: 600, color: 'var(--navy)' }}>
                        {[formData.projectScale, formData.timeline].filter(Boolean).join(' | ') || 'Not specified'}
                      </p>
                    </div>
                    <div>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>Software &amp; Professional Requirements</span>
                      <p style={{ margin: '0.2rem 0', fontWeight: 600, color: 'var(--navy)' }}>
                        {[
                          formData.softwareTools.join(', '),
                          formData.professionalSignOffRequired ? 'Sign-off required' : 'No sign-off required',
                          formData.professionalInsuranceRequired ? 'Professional insurance required' : 'No professional insurance required',
                        ].filter(Boolean).join(' | ')}
                      </p>
                    </div>
                    {insuranceTypes.length > 0 && (
                      <div style={{ gridColumn: '1 / -1' }}>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>Insurance policies</span>
                        {insuranceTypes.map(type => {
                          const key = `${type}Insurance`
                          const details = insuranceDetails[key]
                          return (
                            <p key={type} style={{ margin: '0.35rem 0', fontWeight: 600, color: 'var(--navy)' }}>
                              {type === 'personal' ? 'Personal' : 'Professional'}: {details.policyName} · {details.policyNumber} · Cover {details.coverAmount}
                              {type === 'professional' ? ` · Valid until ${details.validity}` : ''}
                            </p>
                          )
                        })}
                      </div>
                    )}
                    <div>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>Deliverables</span>
                      <p style={{ margin: '0.2rem 0', fontWeight: 600, color: 'var(--navy)' }}>{formData.deliverableTypes.join(', ') || formData.deliverables || 'Not specified'}</p>
                    </div>
                    <div>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>Inputs</span>
                      <p style={{ margin: '0.2rem 0', fontWeight: 600, color: 'var(--navy)' }}>
                        {formData.inputTypes.join(', ') || formData.inputs || 'Not specified'}
                        {inputDocuments.filter(document => !inputDocumentRemovals.includes(document.documentPublicId)).length + inputDocumentFiles.length > 0
                          ? ` · ${inputDocuments.filter(document => !inputDocumentRemovals.includes(document.documentPublicId)).length + inputDocumentFiles.length} file(s)`
                          : ''}
                      </p>
                    </div>
                    <div>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>Start and completion</span>
                      <p style={{ margin: '0.2rem 0', fontWeight: 600, color: 'var(--navy)' }}>
                        {[formData.preferredStart, formData.completionDate].filter(Boolean).join(' · ') || 'Not specified'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Wizard Navigation Footer Actions */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              borderTop: '1px solid var(--border-light)',
              paddingTop: '1.5rem',
              marginTop: '1.5rem',
            }}>
              <div>
                {currentStep > 1 && (
                  <button
                    type="button"
                    onClick={() => setCurrentStep(currentStep - 1)}
                    className="emp-btn emp-btn-outline-navy emp-btn-md"
                  >
                    <ArrowLeft size={16} />
                    <span>Back</span>
                  </button>
                )}
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                <button
                  type="button"
                  onClick={() => saveProjectStep(currentStep, 'draft')}
                  disabled={isSaving || isLoadingProject || Boolean(projectLoadError)}
                  className="emp-btn emp-btn-outline-navy emp-btn-md"
                >
                  {isSaving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                  <span>{isSaved ? 'Saved ✓' : isEditingProject ? 'Save changes' : 'Save draft'}</span>
                </button>

                {currentStep < 10 ? (
                  <button
                    type="button"
                    onClick={handleContinue}
                    disabled={isSaving || isLoadingProject || Boolean(projectLoadError) || (currentStep === 1 && isLoadingTypes)}
                    className="emp-btn emp-btn-primary emp-btn-md"
                  >
                    <span>Continue</span>
                    <ArrowRight size={16} />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handlePublish}
                    disabled={isSaving || isLoadingProject || Boolean(projectLoadError)}
                    className="emp-btn emp-btn-primary emp-btn-md"
                  >
                    {isSaving && <Loader2 size={16} className="animate-spin" />}
                    <span>{isEditingProject ? 'Save and publish changes' : 'Publish Statement of Work'}</span>
                    <ArrowRight size={16} />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
              <section aria-labelledby="project-faq-title" className="post-project-faq">
                <h2 id="project-faq-title">Frequently asked questions</h2>
                {faqError && <p className="post-project-faq-message is-error" role="alert">{faqError}</p>}
                {isLoadingFaqs && <p className="post-project-faq-message" role="status">Loading FAQs…</p>}
                {!isLoadingFaqs && !faqError && projectFaqs.length === 0 && (
                  <p className="post-project-faq-message">FAQs will be added here soon.</p>
                )}
                {!isLoadingFaqs && projectFaqs.length > 0 && (
                  <div className="post-project-faq-list">
                    {projectFaqs.map(({ _id, question, answer }) => (
                      <details key={_id || question}>
                        <summary>{question}</summary>
                        <p>{answer}</p>
                      </details>
                    ))}
                  </div>
                )}
                <div className="post-project-consult-cta">
                  <div className="post-project-consult-copy">
                    <p className="post-project-consult-eyebrow">NEED A HAND?</p>
                    <h3>Not ready to post? Start with a consultation.</h3>
                    <p>Talk through your challenge with an engineering specialist and leave with a clearer scope and practical next steps.</p>
                    <div className="post-project-consult-actions">
                      <Link to="/consultations" className="post-project-consult-primary">Browse consultations <ArrowRight size={17} aria-hidden="true" /></Link>
                      <Link to="/find-engineers" className="post-project-consult-secondary">Find an engineer</Link>
                    </div>
                  </div>
                  <ul className="post-project-consult-benefits">
                    <li><Check size={18} aria-hidden="true" /><span>Find the right engineering expertise</span></li>
                    <li><Check size={18} aria-hidden="true" /><span>Get help defining scope and deliverables</span></li>
                    <li><Check size={18} aria-hidden="true" /><span>Leave with clear, actionable next steps</span></li>
                  </ul>
                </div>
              </section>
      </div>
    </div>
  )
}
