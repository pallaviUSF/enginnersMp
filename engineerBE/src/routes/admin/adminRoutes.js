const express = require('express');
const { body, param, query, validationResult } = require('express-validator');
const requireAuth = require('../../middleware/user/requireAuth');
const requireAdmin = require('../../middleware/admin/requireAdmin');
const userController = require('../../controllers/admin/userController');
const projectController = require('../../controllers/admin/projectController');
const projectFaqController = require('../../controllers/admin/projectFaqController');
const projectTypeController = require('../../controllers/admin/projectTypeController');
const projectTemplateController = require('../../controllers/admin/projectTemplateController');
const { PROJECT_TEMPLATE_DISCIPLINES } = require('../../models/admin/projectTemplateModel');
const { errorResponse } = require('../../utils/apiResponse');

const router = express.Router();

function validateRequest(req, res, next) {
    const result = validationResult(req);
    if (!result.isEmpty()) {
        return errorResponse(res, {
            statusCode: 422,
            message: 'Validation failed',
            errors: result.array().map(({ path, msg }) => ({ field: path, message: msg })),
        });
    }
    return next();
}

router.use(requireAuth, requireAdmin);

router.get(
    '/users',
    query('page').optional().isInt({ min: 1 }).toInt(),
    query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
    query('search').optional().isString().trim().isLength({ max: 100 }),
    query('role').optional().isIn(['all', 'user', 'engineer', 'vendor', 'contractor', 'admin']),
    query('status').optional().isIn(['all', 'active', 'pending']),
    validateRequest,
    userController.listUsers,
);
router.get('/engineer-profiles/pending', userController.listPendingEngineerProfiles);
router.patch(
    '/engineer-profiles/:uid/review',
    param('uid').isUUID(),
    body('reviewStatus').isIn(['approved', 'rejected']),
    body('reviewNote').optional().isString().trim().isLength({ max: 2000 }),
    body('reviewNote').custom((value, { req }) => (
        req.body.reviewStatus !== 'rejected' || (typeof value === 'string' && value.trim().length > 0)
    )).withMessage('A review note is required when rejecting a profile'),
    body('verification').optional().isObject().bail()
        .custom((value) => Object.keys(value).every((field) => (
            ['identity', 'education', 'portfolio', 'references', 'certification', 'licence', 'expertVetted'].includes(field)
        ))).withMessage('Unknown verification badge'),
    ...['identity', 'education', 'portfolio', 'references', 'certification', 'licence', 'expertVetted']
        .map((field) => body(`verification.${field}`).optional().isBoolean().toBoolean()),
    validateRequest,
    userController.reviewEngineerProfile,
);

router.get(
    '/projects',
    query('page').optional({ checkFalsy: true }).isInt({ min: 1 }).toInt(),
    query('limit').optional({ checkFalsy: true }).isInt({ min: 1, max: 100 }).toInt(),
    query('search').optional({ checkFalsy: true }).isString().trim().isLength({ max: 100 }),
    query('status').optional({ checkFalsy: true }).isIn(['all', 'draft', 'published', 'completed', 'archived']),
    validateRequest,
    projectController.listProjects,
);
router.get(
    '/projects/:id',
    param('id').isString().trim().notEmpty().isLength({ max: 64 }),
    validateRequest,
    projectController.getProjectDetail,
);

router.get('/project-types', projectTypeController.listProjectTypes);
router.post(
    '/project-types',
    body('name').isString().trim().isLength({ min: 2, max: 100 }),
    body('category').isString().trim().isLength({ min: 2, max: 60 }),
    body('isActive').optional().isBoolean().toBoolean(),
    validateRequest,
    projectTypeController.createProjectType,
);
router.patch(
    '/project-types/:id',
    param('id').isMongoId(),
    body('name').optional().isString().trim().isLength({ min: 2, max: 100 }),
    body('category').optional().isString().trim().isLength({ min: 2, max: 60 }),
    body('isActive').optional().isBoolean().toBoolean(),
    validateRequest,
    projectTypeController.updateProjectType,
);
router.delete(
    '/project-types/:id',
    param('id').isMongoId(),
    validateRequest,
    projectTypeController.deleteProjectType,
);

router.get('/project-templates', projectTemplateController.listProjectTemplates);
router.post(
    '/project-templates',
    body('title').isString().trim().isLength({ min: 1, max: 200 }),
    body('discipline').isIn(PROJECT_TEMPLATE_DISCIPLINES),
    body('description').isString().trim().isLength({ min: 1, max: 5000 }),
    body('isActive').optional().isBoolean().toBoolean(),
    validateRequest,
    projectTemplateController.createProjectTemplate,
);
router.patch(
    '/project-templates/:id',
    param('id').isMongoId(),
    body('title').optional().isString().trim().isLength({ min: 1, max: 200 }),
    body('discipline').optional().isIn(PROJECT_TEMPLATE_DISCIPLINES),
    body('description').optional().isString().trim().isLength({ min: 1, max: 5000 }),
    body('isActive').optional().isBoolean().toBoolean(),
    validateRequest,
    projectTemplateController.updateProjectTemplate,
);
router.delete(
    '/project-templates/:id',
    param('id').isMongoId(),
    validateRequest,
    projectTemplateController.deleteProjectTemplate,
);

router.get('/project-faqs', projectFaqController.listProjectFaqs);
router.post(
    '/project-faqs',
    body('page').optional().isString().trim().isLength({ min: 2, max: 60 }).matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    body('question').isString().trim().isLength({ min: 5, max: 250 }),
    body('answer').isString().trim().isLength({ min: 1, max: 5000 }),
    body('order').optional().isInt({ min: 0, max: 10000 }).toInt(),
    body('isActive').optional().isBoolean().toBoolean(),
    validateRequest,
    projectFaqController.createProjectFaq,
);
router.patch(
    '/project-faqs/:id',
    param('id').isMongoId(),
    body('page').optional().isString().trim().isLength({ min: 2, max: 60 }).matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    body('question').optional().isString().trim().isLength({ min: 5, max: 250 }),
    body('answer').optional().isString().trim().isLength({ min: 1, max: 5000 }),
    body('order').optional().isInt({ min: 0, max: 10000 }).toInt(),
    body('isActive').optional().isBoolean().toBoolean(),
    validateRequest,
    projectFaqController.updateProjectFaq,
);
router.delete(
    '/project-faqs/:id',
    param('id').isMongoId(),
    validateRequest,
    projectFaqController.deleteProjectFaq,
);

module.exports = router;
