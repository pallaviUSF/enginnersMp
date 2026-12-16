function getAdultDateOfBirthError(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return 'Date of birth must be a valid date in YYYY-MM-DD format';
    }

    const birthDate = new Date(`${value}T00:00:00.000Z`);
    if (!Number.isFinite(birthDate.getTime()) || birthDate.toISOString().slice(0, 10) !== value) {
        return 'Date of birth must be a valid date';
    }

    const now = new Date();
    const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
    if (birthDate.getTime() > today) return 'Date of birth cannot be in the future';

    const adultDate = Date.UTC(now.getUTCFullYear() - 18, now.getUTCMonth(), now.getUTCDate());
    if (birthDate.getTime() > adultDate) {
        return 'You must be at least 18 years old to create an account';
    }

    return '';
}

module.exports = { getAdultDateOfBirthError };
