export function validateAdultDateOfBirth(value) {
  if (!value) return 'Date of birth is required.'
  const birthDate = new Date(`${value}T00:00:00.000Z`)
  if (!Number.isFinite(birthDate.getTime()) || birthDate.toISOString().slice(0, 10) !== value) {
    return 'Enter a valid date of birth.'
  }

  const now = new Date()
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  if (birthDate.getTime() > today) return 'Date of birth cannot be in the future.'

  const adultDate = Date.UTC(now.getUTCFullYear() - 18, now.getUTCMonth(), now.getUTCDate())
  if (birthDate.getTime() > adultDate) return 'You must be at least 18 years old to create an account.'
  return ''
}

export function getAdultDateLimit() {
  const date = new Date()
  const year = date.getUTCFullYear() - 18
  const month = String(date.getUTCMonth() + 1).padStart(2, '0')
  const day = String(date.getUTCDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}
