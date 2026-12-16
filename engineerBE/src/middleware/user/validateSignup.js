const { body, validationResult } = require('express-validator');
const { errorResponse } = require('../../utils/apiResponse');
const { getAdultDateOfBirthError } = require('../../utils/dateOfBirth');

const DISCIPLINE_FAMILIES = [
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
];

function normalizeSignupNames(req, res, next) {
    if (!req.body || typeof req.body !== 'object') return next();

    if (!req.body.firstName && !req.body.lastName && typeof req.body.fullName === 'string') {
        const nameParts = req.body.fullName.trim().split(/\s+/).filter(Boolean);
        if (nameParts.length > 1) {
            req.body.firstName = nameParts.shift();
            req.body.lastName = nameParts.join(' ');
        }
    }

    if (typeof req.body.firstName === 'string' && typeof req.body.lastName === 'string') {
        req.body.fullName = `${req.body.firstName.trim()} ${req.body.lastName.trim()}`.trim();
    }

    return next();
}

function validateDateOfBirth(value) {
    const error = getAdultDateOfBirthError(value);
    if (error) throw new Error(error);
    return true;
}

const signupRules = [
    body('accountType')
        .optional()
        .isIn(['client', 'engineer', 'firm', 'contractor']).withMessage('accountType must be client, engineer, firm, or contractor')
        .bail()
        .custom((accountType, { req }) => {
            if (accountType === 'firm' && !String(req.body.companyName || '').trim()) {
                throw new Error('companyName is required for firm accounts');
            }
            if (['engineer', 'firm'].includes(accountType)) {
                const disciplineFamily = String(req.body.disciplineFamily || '').trim();
                if (!disciplineFamily) throw new Error('disciplineFamily is required for this account type');
                if (!DISCIPLINE_FAMILIES.includes(disciplineFamily)) {
                    throw new Error('Choose a valid primary discipline family');
                }
            }
            return true;
        }),
    body('role')
        .optional()
        .isString().withMessage('role must be a string')
        .bail()
        .isIn(['user', 'engineer', 'vendor', 'contractor']).withMessage('role must be user, engineer, vendor, or contractor')
        .bail()
        .custom((role, { req }) => {
            if (role === 'contractor' && !['client', 'contractor'].includes(req.body.accountType)) {
                throw new Error('The project-client account type is required for project-owner permissions');
            }
            return true;
        }),
    body('firstName')
        .isString().withMessage('firstName must be a string')
        .bail()
        .trim()
        .notEmpty().withMessage('firstName is required')
        .isLength({ max: 50 }).withMessage('firstName must be 50 characters or fewer')
        .bail()
        .custom((value) => {
            if (/\d/.test(value)) throw new Error('firstName cannot contain numbers');
            return true;
        }),
    body('lastName')
        .isString().withMessage('lastName must be a string')
        .bail()
        .trim()
        .notEmpty().withMessage('lastName is required')
        .isLength({ max: 50 }).withMessage('lastName must be 50 characters or fewer')
        .bail()
        .custom((value) => {
            if (/\d/.test(value)) throw new Error('lastName cannot contain numbers');
            return true;
        }),
    body('fullName')
        .isString().withMessage('fullName must be a string')
        .bail()
        .trim()
        .notEmpty().withMessage('fullName is required')
        .isLength({ max: 101 }).withMessage('fullName must be 101 characters or fewer'),
    body('companyName')
        .optional()
        .isString().withMessage('companyName must be a string')
        .bail()
        .trim()
        .isLength({ max: 100 }).withMessage('companyName must be 100 characters or fewer')
        .bail()
        .custom((value) => {
            if (/\d/.test(value)) throw new Error('companyName cannot contain numbers');
            return true;
        }),
    body('disciplineFamily')
        .optional()
        .isString().withMessage('disciplineFamily must be a string')
        .bail()
        .trim()
        .isLength({ max: 200 }).withMessage('disciplineFamily must be 200 characters or fewer')
        .bail()
        .custom((value) => {
            if (value && !DISCIPLINE_FAMILIES.includes(value)) {
                throw new Error('Choose a valid primary discipline family');
            }
            return true;
        }),
    body('country')
        .isString().withMessage('country must be a string')
        .bail()
        .trim()
        .notEmpty().withMessage('country is required')
        .isLength({ max: 100 }).withMessage('country must be 100 characters or fewer'),
    body('dateOfBirth')
        .isString().withMessage('dateOfBirth must be a string')
        .bail()
        .custom(validateDateOfBirth),
    body('gender')
        .isString().withMessage('gender must be a string')
        .bail()
        .isIn(['male', 'female', 'transgender', 'other']).withMessage('Choose a valid gender option'),
    body('marketingOptIn')
        .optional()
        .isBoolean().withMessage('marketingOptIn must be a boolean')
        .toBoolean(),
    body('email')
        .isString().withMessage('email must be a string')
        .bail()
        .trim()
        .isEmail({ require_tld: true, allow_utf8_local_part: false })
        .withMessage('email must be a valid email address'),
    body('password')
        .isString().withMessage('password must be a string')
        .bail()
        .isLength({ min: 8, max: 128 }).withMessage('password must be between 8 and 128 characters')
        .matches(/[A-Z]/).withMessage('password must contain at least one uppercase letter')
        .matches(/[a-z]/).withMessage('password must contain at least one lowercase letter')
        .matches(/\d/).withMessage('password must contain at least one number')
        .matches(/[^A-Za-z0-9\s]/).withMessage('password must contain at least one special character')
        .custom((password, { req }) => {
            const nameParts = [req.body.firstName, req.body.lastName]
                .filter((name) => typeof name === 'string')
                .map((name) => name.trim())
                .filter((name) => name.length >= 2);
            const normalizedPassword = password.toLocaleLowerCase();

            if (nameParts.some((name) => normalizedPassword.includes(name.toLocaleLowerCase()))) {
                throw new Error('password must not contain your first or last name');
            }

            return true;
        }),
    body('serviceList')
        .optional()
        .isArray().withMessage('serviceList must be an array')
        .bail()
        .custom((services) => services.every((service) => typeof service === 'string' && service.trim().length > 0))
        .withMessage('each service in serviceList must be a non-empty string'),
    body('skillsList')
        .optional()
        .isArray().withMessage('skillsList must be an array')
        .bail()
        .custom((skills) => skills.every((skill) => typeof skill === 'string' && skill.trim().length > 0))
        .withMessage('each skill in skillsList must be a non-empty string'),
];

function validateSignup(req, res, next) {
    const result = validationResult(req);
    if (!result.isEmpty()) {
        const details = result.array().map(({ path, msg }) => ({ field: path, message: msg }));
        return errorResponse(res, {
            statusCode: 422,
            message: 'Validation failed',
            errors: details,
        });
    }
    return next();
}

module.exports = [normalizeSignupNames, ...signupRules, validateSignup];
