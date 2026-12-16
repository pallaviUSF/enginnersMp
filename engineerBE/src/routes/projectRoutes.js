const express = require('express');
const { body, param, query, validationResult } = require('express-validator');
const multer = require('multer');
const projectController = require('../controllers/projectController');
const projectTemplateController = require('../controllers/projectTemplateController');
const projectFaqController = require('../controllers/projectFaqController');
const proposalController = require('../controllers/proposalController');
const projectRecommendationController = require('../controllers/projectRecommendationController');
const requireAuth = require('../middleware/user/requireAuth');
const requireRole = require('../middleware/user/requireRole');
const { errorResponse } = require('../utils/apiResponse');
const HttpError = require('../utils/httpError');
const { getProjectDocumentUploadError } = require('../utils/projectDocumentUploadValidation');

const router = express.Router();
const insuranceUpload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024, files: 12 },
    fileFilter(req, file, callback) {
        const validationMessage = getProjectDocumentUploadError(file);
        if (validationMessage) {
            callback(new HttpError(415, validationMessage));
            return;
        }
        callback(null, true);
    },
});
const projectTextFields = [
    'discipline',
    'assetIndustry',
    'industry',
    'location',
    'country',
    'city',
    'jurisdiction',
    'codeStandard',
    'inputs',
    'deliverables',
    'problemStatement',
    'commercialModel',
    'budget',
    'timeline',
];

function projectFieldsRules() {
    return projectTextFields.map((field) => body(field)
        .optional({ checkFalsy: true })
        .isString().withMessage(`${field} must be a string`)
        .bail()
        .trim()
        .isLength({ max: ['inputs', 'deliverables', 'problemStatement'].includes(field) ? 10000 : 255 })
        .withMessage(`${field} is too long`));
}

function selectedTypesRule() {
    return body('selectedTypes')
        .optional()
        .isArray({ min: 1 }).withMessage('selectedTypes must contain at least one project type')
        .bail()
        .custom((types) => types.every((type) => typeof type === 'string' && type.trim().length > 0))
        .withMessage('selectedTypes must contain non-empty strings');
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

function getLocalDateString() {
    const date = new Date();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${date.getFullYear()}-${month}-${day}`;
}

function completionDateRule() {
    return body('completionDate')
        .optional({ checkFalsy: true })
        .isISO8601().withMessage('completionDate must be a valid date')
        .bail()
        .custom((value) => value > getLocalDateString())
        .withMessage('completionDate must be a future date');
}

function handleInsuranceUploads(req, res, next) {
    insuranceUpload.fields([
        { name: 'personalInsuranceDocument', maxCount: 1 },
        { name: 'professionalInsuranceDocument', maxCount: 1 },
        { name: 'inputDocuments', maxCount: 10 },
    ])(req, res, (error) => {
        if (!error) return next();
        if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
            return next(new HttpError(413, 'Project documents must be 10 MB or smaller.'));
        }
        if (error instanceof multer.MulterError) {
            return next(new HttpError(400, 'Upload no more than one document per insurance type and ten input files.'));
        }
        return next(error);
    });
}

function parseMultipartProjectFields(req, res, next) {
    if (!req.is('multipart/form-data')) return next();

    try {
        [
            'selectedTypes',
            'disciplines',
            'assetTypes',
            'codesAndStandards',
            'inputTypes',
            'deliverableTypes',
            'softwareTools',
            'insuranceTypes',
            'personalInsurance',
            'professionalInsurance',
            'inputDocumentRemovals',
        ].forEach((field) => {
            if (req.body[field] !== undefined) req.body[field] = JSON.parse(req.body[field]);
        });
        [
            'professionalSignOffRequired',
            'professionalInsuranceRequired',
            'siteAttendanceRequired',
            'ndaRequired',
        ].forEach((field) => {
            if (req.body[field] !== undefined) {
                if (!['true', 'false'].includes(req.body[field])) {
                    throw new HttpError(400, `${field} must be a boolean.`);
                }
                req.body[field] = req.body[field] === 'true';
            }
        });
        ['currentStep', 'budgetMin', 'budgetMax'].forEach((field) => {
            if (req.body[field] !== undefined && req.body[field] !== '') req.body[field] = Number(req.body[field]);
        });
        return next();
    } catch (error) {
        if (error instanceof SyntaxError) {
            return next(new HttpError(400, 'Project form data is invalid.'));
        }
        return next(error);
    }
}

// 1. Dynamic Work Types List (Public/Accessible without auth or with auth)
router.get('/work-types', projectController.getWorkTypes);
router.get('/templates', projectTemplateController.listProjectTemplates);
router.get(
    '/templates/:id',
    param('id').isMongoId(),
    validateRequest,
    projectTemplateController.getProjectTemplate,
);
router.get(
    '/faqs',
    query('page')
        .optional({ checkFalsy: true })
        .isString().withMessage('page must be a string')
        .bail()
        .trim()
        .isLength({ min: 2, max: 60 })
        .matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
        .withMessage('page must be a lowercase page key'),
    validateRequest,
    projectFaqController.listPublicProjectFaqs,
);
router.get(
    '/open',
    [
        query('page').optional({ checkFalsy: true }).isInt({ min: 1 }).toInt(),
        query('limit').optional({ checkFalsy: true }).isInt({ min: 1, max: 100 }).toInt(),
        query('search').optional({ checkFalsy: true }).isString().trim().isLength({ max: 100 }),
        query('discipline').optional({ checkFalsy: true }).isString().trim().isLength({ max: 255 }),
        query('projectType').optional({ checkFalsy: true }).isString().trim().isLength({ max: 255 }),
        query('commercialModel').optional({ checkFalsy: true }).isString().trim().isLength({ max: 255 }),
        query('location').optional({ checkFalsy: true }).isString().trim().isLength({ max: 255 }),
        query('workMode').optional({ checkFalsy: true }).isIn(['Remote', 'Hybrid', 'On-site']),
        query('projectScale').optional({ checkFalsy: true }).isIn(['Micro', 'Small', 'Medium', 'Large', 'Enterprise']),
        query('softwareTool').optional({ checkFalsy: true }).isString().trim().isLength({ max: 100 }),
        query('professionalSignOff').optional({ checkFalsy: true }).isIn(['required', 'not-required']),
        query('professionalInsurance').optional({ checkFalsy: true }).isIn(['required', 'not-required']),
        query('insuranceType').optional({ checkFalsy: true }).isIn(['personal', 'professional']),
        query('minBudget').optional({ checkFalsy: true }).isFloat({ min: 0, max: 1000000000 }).toFloat(),
        query('maxBudget').optional({ checkFalsy: true }).isFloat({ min: 0, max: 1000000000 }).toFloat(),
        query('codeStandard').optional({ checkFalsy: true }).isString().trim().isLength({ max: 255 }),
        query('timeline').optional({ checkFalsy: true }).isString().trim().isLength({ max: 255 }),
        query('nda').optional({ checkFalsy: true }).isIn(['required', 'not-required']),
        query('sort').optional({ checkFalsy: true }).isIn(['newest', 'oldest', 'title']),
    ],
    validateRequest,
    projectController.listOpenProjects,
);
router.get('/open/:id', projectController.getOpenProjectDetail);

// All subsequent project CRUD endpoints require authenticated user
router.use(requireAuth);
const requireProjectOwner = requireRole('contractor');
const requireVendor = requireRole('vendor');

router.get(
    '/recommended',
    requireVendor,
    query('limit').optional().isInt({ min: 1, max: 12 }).toInt(),
    validateRequest,
    projectRecommendationController.listRecommendedProjects,
);

router.post(
    '/:id/proposals',
    requireVendor,
    [
        body('coverLetter')
            .isString().withMessage('coverLetter must be a string')
            .bail()
            .trim()
            .isLength({ min: 20, max: 5000 }).withMessage('coverLetter must be between 20 and 5000 characters'),
        body('proposedBudget')
            .optional({ checkFalsy: true })
            .isString().withMessage('proposedBudget must be a string')
            .bail()
            .trim()
            .isLength({ max: 255 }).withMessage('proposedBudget is too long'),
        body('deliveryTimeline')
            .optional({ checkFalsy: true })
            .isString().withMessage('deliveryTimeline must be a string')
            .bail()
            .trim()
            .isLength({ max: 255 }).withMessage('deliveryTimeline is too long'),
    ],
    validateRequest,
    proposalController.submitProposal,
);
router.get('/proposals/mine', requireVendor, proposalController.listMyProposals);
router.get('/:id/proposals', requireProjectOwner, proposalController.listProjectProposals);
router.patch(
    '/proposals/:proposalId/status',
    requireProjectOwner,
    body('status').isIn(['shortlisted', 'accepted', 'rejected']),
    validateRequest,
    proposalController.updateProposalStatus,
);
router.patch('/proposals/:proposalId/withdraw', requireVendor, proposalController.withdrawProposal);

// 2. Create Project
router.post(
    '/',
    requireProjectOwner,
    [
        handleInsuranceUploads,
        parseMultipartProjectFields,
        body('title')
            .optional({ checkFalsy: true })
            .isString()
            .trim()
            .isLength({ min: 5, max: 200 })
            .withMessage('Title must be between 5 and 200 characters'),
        ...projectFieldsRules(),
        selectedTypesRule(),
        body('workMode').optional({ checkFalsy: true }).isIn(['Remote', 'Hybrid', 'On-site']),
        body('projectScale').optional({ checkFalsy: true }).isIn(['Micro', 'Small', 'Medium', 'Large', 'Enterprise']),
        body('softwareTools').optional().isArray({ max: 50 }).bail().custom((tools) => tools.every((tool) => typeof tool === 'string' && tool.trim().length > 0 && tool.length <= 100)),
        body('disciplines').optional().isArray({ min: 1, max: 30 }).bail().custom((values) => values.every((value) => typeof value === 'string' && value.trim().length > 0 && value.length <= 100)),
        body('assetTypes').optional().isArray({ max: 30 }).bail().custom((values) => values.every((value) => typeof value === 'string' && value.trim().length > 0 && value.length <= 100)),
        body('codesAndStandards').optional().isArray({ max: 40 }).bail().custom((values) => values.every((value) => typeof value === 'string' && value.trim().length > 0 && value.length <= 255)),
        body('inputTypes').optional().isArray({ max: 40 }).bail().custom((values) => values.every((value) => typeof value === 'string' && value.trim().length > 0 && value.length <= 100)),
        body('deliverableTypes').optional().isArray({ max: 60 }).bail().custom((values) => values.every((value) => typeof value === 'string' && value.trim().length > 0 && value.length <= 120)),
        body('professionalSignOffRequired').optional().isBoolean().toBoolean(),
        body('professionalInsuranceRequired').optional().isBoolean().toBoolean(),
        body('siteAttendanceRequired').optional().isBoolean().toBoolean(),
        body('ndaType').optional().isIn(['platform', 'other']),
        body('visibility').optional().isIn(['public', 'invited', 'nda', 'restricted']),
        body('ipOwnership').optional().isIn(['client', 'shared', 'other']),
        body('preferredStart').optional({ checkFalsy: true }).isString().isLength({ max: 100 }),
        completionDateRule(),
        body('problemStatement').optional({ checkFalsy: true }).isString().isLength({ max: 10000 }),
        body('budgetMin').optional({ checkFalsy: true }).isFloat({ min: 0, max: 1000000000 }).toFloat(),
        body('budgetMax').optional({ checkFalsy: true }).isFloat({ min: 0, max: 1000000000 }).toFloat(),
        body('inputDocumentRemovals').optional().isArray({ max: 10 }).bail().custom((ids) => ids.every((id) => typeof id === 'string')),
        body('currentStep').optional().isInt({ min: 1, max: 10 }).toInt(),
        body('ndaRequired').optional().isBoolean().toBoolean(),
        body('status').optional().isIn(['draft', 'published', 'completed', 'archived']),
    ],
    validateRequest,
    projectController.createProject
);

// 3. List User Projects
router.get('/', requireProjectOwner, projectController.listUserProjects);

// 4. Get Project Detail
router.get('/:id', requireProjectOwner, projectController.getProjectDetail);

// 5. Update Project (Step-wise or Full)
router.patch(
    '/:id',
    requireProjectOwner,
    [
        handleInsuranceUploads,
        parseMultipartProjectFields,
        body('title')
            .optional({ checkFalsy: true })
            .isString()
            .trim()
            .isLength({ min: 5, max: 200 })
            .withMessage('Title must be between 5 and 200 characters'),
        ...projectFieldsRules(),
        selectedTypesRule(),
        body('workMode').optional({ checkFalsy: true }).isIn(['Remote', 'Hybrid', 'On-site']),
        body('projectScale').optional({ checkFalsy: true }).isIn(['Micro', 'Small', 'Medium', 'Large', 'Enterprise']),
        body('softwareTools').optional().isArray({ max: 50 }).bail().custom((tools) => tools.every((tool) => typeof tool === 'string' && tool.trim().length > 0 && tool.length <= 100)),
        body('disciplines').optional().isArray({ min: 1, max: 30 }).bail().custom((values) => values.every((value) => typeof value === 'string' && value.trim().length > 0 && value.length <= 100)),
        body('assetTypes').optional().isArray({ max: 30 }).bail().custom((values) => values.every((value) => typeof value === 'string' && value.trim().length > 0 && value.length <= 100)),
        body('codesAndStandards').optional().isArray({ max: 40 }).bail().custom((values) => values.every((value) => typeof value === 'string' && value.trim().length > 0 && value.length <= 255)),
        body('inputTypes').optional().isArray({ max: 40 }).bail().custom((values) => values.every((value) => typeof value === 'string' && value.trim().length > 0 && value.length <= 100)),
        body('deliverableTypes').optional().isArray({ max: 60 }).bail().custom((values) => values.every((value) => typeof value === 'string' && value.trim().length > 0 && value.length <= 120)),
        body('professionalSignOffRequired').optional().isBoolean().toBoolean(),
        body('professionalInsuranceRequired').optional().isBoolean().toBoolean(),
        body('siteAttendanceRequired').optional().isBoolean().toBoolean(),
        body('ndaType').optional().isIn(['platform', 'other']),
        body('visibility').optional().isIn(['public', 'invited', 'nda', 'restricted']),
        body('ipOwnership').optional().isIn(['client', 'shared', 'other']),
        body('preferredStart').optional({ checkFalsy: true }).isString().isLength({ max: 100 }),
        completionDateRule(),
        body('problemStatement').optional({ checkFalsy: true }).isString().isLength({ max: 10000 }),
        body('budgetMin').optional({ checkFalsy: true }).isFloat({ min: 0, max: 1000000000 }).toFloat(),
        body('budgetMax').optional({ checkFalsy: true }).isFloat({ min: 0, max: 1000000000 }).toFloat(),
        body('inputDocumentRemovals').optional().isArray({ max: 10 }).bail().custom((ids) => ids.every((id) => typeof id === 'string')),
        body('currentStep').optional().isInt({ min: 1, max: 10 }).toInt(),
        body('ndaRequired').optional().isBoolean().toBoolean(),
        body('status')
            .optional()
            .isIn(['draft', 'published', 'completed', 'archived'])
            .withMessage('Invalid status value'),
    ],
    validateRequest,
    projectController.updateProject
);

// 6. Delete Project
router.delete('/:id', requireProjectOwner, projectController.deleteProject);

module.exports = router;
