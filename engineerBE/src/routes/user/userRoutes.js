const express = require('express');
const { body, validationResult } = require('express-validator');
const multer = require('multer');
const authController = require('../../controllers/user/authController');
const adminController = require('../../controllers/admin/authController');
const validateSignup = require('../../middleware/user/validateSignup');
const requireAuth = require('../../middleware/user/requireAuth');
const requireAdmin = require('../../middleware/admin/requireAdmin');
const { errorResponse } = require('../../utils/apiResponse');
const HttpError = require('../../utils/httpError');
const { getAdultDateOfBirthError } = require('../../utils/dateOfBirth');

const router = express.Router();
const profilePhotoUpload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024, files: 1 },
    fileFilter(req, file, callback) {
        if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) {
            callback(new HttpError(415, 'Profile photo must be a JPEG, PNG, or WebP image.'));
            return;
        }
        callback(null, true);
    },
});

function handleProfilePhotoUpload(req, res, next) {
    profilePhotoUpload.single('profilePicture')(req, res, (error) => {
        if (error) {
            if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
                return next(new HttpError(413, 'Profile photo must be 5 MB or smaller.'));
            }
            if (error instanceof multer.MulterError) {
                return next(new HttpError(400, 'A single profile photo file is required.'));
            }
            return next(error);
        }

        if (!req.file || req.file.size === 0) {
            return next(new HttpError(400, 'Select a profile photo to upload.'));
        }
        return next();
    });
}

function validateRequest(req, res, next) {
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

const passwordRules = (field) => body(field)
    .isString().withMessage(`${field} must be a string`)
    .bail()
    .isLength({ min: 8, max: 128 }).withMessage(`${field} must be between 8 and 128 characters`)
    .matches(/[A-Z]/).withMessage(`${field} must contain at least one uppercase letter`)
    .matches(/[a-z]/).withMessage(`${field} must contain at least one lowercase letter`)
    .matches(/\d/).withMessage(`${field} must contain at least one number`)
    .matches(/[^A-Za-z0-9\s]/).withMessage(`${field} must contain at least one special character`);

function engineerProfileRules() {
    const listLimits = {
        secondaryDisciplines: 10,
        languages: 20,
        specializations: 30,
        softwareTools: 40,
        standardsAndCodes: 40,
        industriesServed: 30,
        typicalDeliverables: 40,
        credentials: 30,
    };
    const rules = [
        body('engineerProfile').optional().isObject().withMessage('engineerProfile must be an object'),
        body('engineerProfile.headline').optional().isString().trim().isLength({ max: 180 }),
        body('engineerProfile.overview').optional().isString().trim().isLength({ max: 5000 }),
        body('engineerProfile.roleTitle').optional().isString().trim().isLength({ max: 120 }),
        body('engineerProfile.yearsExperience').optional().isInt({ min: 0, max: 70 }).toInt(),
        body('engineerProfile.teamSize').optional().isInt({ min: 1, max: 500 }).toInt(),
        body('engineerProfile.minimumProjectAmount').optional().isFloat({ min: 0, max: 9999999 }).toFloat(),
        body('engineerProfile.hourlyRate').optional().isFloat({ min: 0, max: 9999999 }).toFloat(),
        body('engineerProfile.availableProjectSlots').optional().isInt({ min: 0, max: 9999999 }).toInt(),
        body('engineerProfile.minimumProjectCurrency').optional().isString().trim().isLength({ min: 3, max: 3 }).isAlpha().toUpperCase(),
        body('engineerProfile.hourlyRateCurrency').optional().isString().trim().isLength({ min: 3, max: 3 }).isAlpha().toUpperCase(),
        body('engineerProfile.availability').optional().isIn(['open', 'limited', 'unavailable']),
        body('engineerProfile.deliveryModes').optional().isArray({ max: 3 })
            .bail().custom((values) => values.every((value) => ['Remote', 'Hybrid', 'On-site'].includes(value))),
        body('engineerProfile.portfolio').optional().isArray({ max: 12 })
            .bail().custom((items) => items.every((item) => {
                if (!item || typeof item !== 'object' || Array.isArray(item)) return false;
                if (typeof item.title !== 'string' || item.title.trim().length < 1 || item.title.length > 150) return false;
                if (item.description !== undefined && (typeof item.description !== 'string' || item.description.length > 2000)) return false;
                if (item.url === undefined || item.url === '') return true;
                if (typeof item.url !== 'string' || item.url.length > 2048) return false;
                try {
                    return ['http:', 'https:'].includes(new URL(item.url).protocol);
                } catch {
                    return false;
                }
            })),
        body('engineerProfile.education').optional().isArray({ max: 10 })
            .bail().custom((items) => items.every((item) => item && typeof item === 'object' && !Array.isArray(item))),
        body('submitEngineerProfile').optional().isBoolean().toBoolean(),
    ];

    Object.entries(listLimits).forEach(([field, maximum]) => {
        rules.push(body(`engineerProfile.${field}`)
            .optional()
            .isArray({ max: maximum })
            .bail()
            .custom((values) => values.every((value) => typeof value === 'string' && value.trim().length > 0 && value.length <= 120)));
    });
    return rules;
}

router.post('/signup', validateSignup, authController.signup);

router.post(
    '/login',
    body('email').isEmail().withMessage('email must be a valid email address'),
    body('password').isString().notEmpty().withMessage('password is required'),
    validateRequest,
    authController.login,
);

router.post(
    '/admin/login',
    body('email').isEmail().withMessage('email must be a valid email address'),
    body('password').isString().notEmpty().withMessage('password is required'),
    validateRequest,
    adminController.login,
);

router.get('/admin/me', requireAuth, requireAdmin, authController.getProfile);

router.post(
    '/social-login',
    body('provider').isIn(['google', 'apple']).withMessage('provider must be google or apple'),
    body('idToken').isString().withMessage('idToken must be a string')
        .bail().isLength({ min: 20, max: 8192 }).withMessage('idToken must be between 20 and 8192 characters'),
    body('nonce').isString().withMessage('nonce must be a string')
        .bail().isLength({ min: 16, max: 256 }).withMessage('nonce must be between 16 and 256 characters'),
    validateRequest,
    authController.socialLogin,
);

router.post(
    '/verify-email',
    body('token').isString().withMessage('token must be a string').bail().notEmpty().withMessage('token is required'),
    validateRequest,
    authController.verifyEmail,
);

router.get(
    '/verify-email',
    authController.verifyEmail,
);

router.post(
    '/resend-verification',
    body('email').isEmail().withMessage('email must be a valid email address'),
    validateRequest,
    authController.resendVerificationEmail,
);

router.post(
    '/forgot-password',
    body('email').isEmail().withMessage('email must be a valid email address'),
    validateRequest,
    authController.requestPasswordReset,
);

router.post(
    '/reset-password',
    body('token').isString().notEmpty().withMessage('token is required'),
    passwordRules('password'),
    validateRequest,
    authController.resetPassword,
);

router.get('/me', requireAuth, authController.getProfile);
router.post('/me/profile-picture', requireAuth, handleProfilePhotoUpload, authController.updateProfilePicture);

router.patch(
    '/me',
    requireAuth,
    body('fullName').optional().isString().trim().notEmpty().isLength({ max: 120 })
        .withMessage('fullName must be between 1 and 120 characters'),
    body('companyName').optional().isString().trim().isLength({ max: 200 })
        .withMessage('companyName must be 200 characters or fewer'),
    body('disciplineFamily').optional().isString().trim().isLength({ max: 200 })
        .withMessage('disciplineFamily must be 200 characters or fewer'),
    body('country').optional().isString().trim().isLength({ max: 100 })
        .withMessage('country must be 100 characters or fewer'),
    body('marketingOptIn').optional().isBoolean().toBoolean()
        .withMessage('marketingOptIn must be a boolean'),
    body('gender').optional().isIn(['male', 'female', 'transgender', 'other'])
        .withMessage('gender must be male, female, transgender, or other'),
    body('dateOfBirth').optional().isString()
        .bail().custom((value) => {
            const error = getAdultDateOfBirthError(value);
            if (error) throw new Error(error);
            return true;
        }),
    body('serviceList').optional().isArray({ max: 40 })
        .bail().custom((values) => values.every((value) => typeof value === 'string' && value.trim().length > 0 && value.trim().length <= 120))
        .withMessage('serviceList must contain up to 40 entries of 1–120 characters'),
    body('skillsList').optional().isArray({ max: 40 })
        .bail().custom((values) => values.every((value) => typeof value === 'string' && value.trim().length > 0 && value.trim().length <= 120))
        .withMessage('skillsList must contain up to 40 entries of 1–120 characters'),
    body('address').optional().isString().trim().isLength({ max: 255 })
        .withMessage('address must be 255 characters or fewer'),
    body('city').optional().isString().trim().isLength({ max: 100 })
        .withMessage('city must be 100 characters or fewer'),
    body('state').optional().isString().trim().isLength({ max: 100 })
        .withMessage('state must be 100 characters or fewer'),
    body('pincode').optional().isString().trim().isLength({ max: 20 })
        .withMessage('pincode must be 20 characters or fewer'),
    ...engineerProfileRules(),
    validateRequest,
    authController.updateProfile,
);

router.post(
    '/change-password',
    requireAuth,
    body('currentPassword').isString().notEmpty().withMessage('currentPassword is required'),
    passwordRules('newPassword')
        .custom((value, { req }) => value !== req.body.currentPassword)
        .withMessage('newPassword must be different from currentPassword'),
    validateRequest,
    authController.changePassword,
);

router.post('/logout', requireAuth, authController.logout);

module.exports = router;
