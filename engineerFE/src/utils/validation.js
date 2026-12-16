/**
 * Client-side validation utilities (replaces browser default HTML5 tooltip validation)
 */

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEmail(email) {
  if (!email || !email.trim()) {
    return 'Email address is required.';
  }
  if (!EMAIL_REGEX.test(email.trim())) {
    return 'Please enter a valid email address (e.g. name@company.com).';
  }
  return '';
}

export function validatePassword(password, fullName = '', minLength = 8) {
  if (!password) {
    return 'Password is required.';
  }
  if (password.length < minLength) {
    return `Password must be at least ${minLength} characters long.`;
  }
  if (password.length > 128) {
    return 'Password cannot exceed 128 characters.';
  }
  if (!/[A-Z]/.test(password)) {
    return 'Password must contain at least one uppercase letter (A-Z).';
  }
  if (!/[a-z]/.test(password)) {
    return 'Password must contain at least one lowercase letter (a-z).';
  }
  if (!/\d/.test(password)) {
    return 'Password must contain at least one number (0-9).';
  }
  if (!/[^A-Za-z0-9\s]/.test(password)) {
    return 'Password must contain at least one special character (!@#$%^&*).';
  }
  if (fullName && typeof fullName === 'string') {
    const parts = fullName.trim().toLowerCase().split(/\s+/).filter(part => part.length >= 2)
    const passLower = password.toLowerCase();
    for (const part of parts) {
      if (part.length >= 3 && passLower.includes(part)) {
        return 'Password must not contain parts of your name.';
      }
    }
  }
  return '';
}

export function validateRequired(value, fieldLabel = 'This field') {
  if (value === undefined || value === null || (typeof value === 'string' && !value.trim())) {
    return `${fieldLabel} is required.`;
  }
  return '';
}
