const express = require('express');
const { body, validationResult } = require('express-validator');
const projectController = require('../controllers/projectController');
const requireAuth = require('../middleware/user/requireAuth');
const { errorResponse } = require('../utils/apiResponse');

const router = express.Router();
const projectTextFields = [
    'discipline',
    'assetIndustry',
    'location',
    'codeStandard',
    'inputs',
    'deliverables',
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
        .isLength({ max: field === 'inputs' || field === 'deliverables' ? 10000 : 255 })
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

// 1. Dynamic Work Types List (Public/Accessible without auth or with auth)
router.get('/work-types', projectController.getWorkTypes);

// All subsequent project CRUD endpoints require authenticated user
router.use(requireAuth);

// 2. Create Project
router.post(
    '/',
    [
        body('title')
            .optional({ checkFalsy: true })
            .isString()
            .trim()
            .isLength({ min: 5, max: 200 })
            .withMessage('Title must be between 5 and 200 characters'),
        ...projectFieldsRules(),
        selectedTypesRule(),
        body('currentStep').optional().isInt({ min: 1, max: 10 }).toInt(),
        body('ndaRequired').optional().isBoolean().toBoolean(),
        body('status').optional().isIn(['draft', 'published', 'completed', 'archived']),
    ],
    validateRequest,
    projectController.createProject
);

// 3. List User Projects
router.get('/', projectController.listUserProjects);

// 4. Get Project Detail
router.get('/:id', projectController.getProjectDetail);

// 5. Update Project (Step-wise or Full)
router.patch(
    '/:id',
    [
        body('title')
            .optional({ checkFalsy: true })
            .isString()
            .trim()
            .isLength({ min: 5, max: 200 })
            .withMessage('Title must be between 5 and 200 characters'),
        ...projectFieldsRules(),
        selectedTypesRule(),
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
router.delete('/:id', projectController.deleteProject);

module.exports = router;
