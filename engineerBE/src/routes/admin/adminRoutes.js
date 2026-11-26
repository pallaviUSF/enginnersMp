const express = require('express');
const { body, param, query, validationResult } = require('express-validator');
const requireAuth = require('../../middleware/user/requireAuth');
const requireAdmin = require('../../middleware/admin/requireAdmin');
const userController = require('../../controllers/admin/userController');
const projectTypeController = require('../../controllers/admin/projectTypeController');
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
    query('role').optional().isIn(['all', 'user', 'engineer', 'admin']),
    query('status').optional().isIn(['all', 'active', 'pending']),
    validateRequest,
    userController.listUsers,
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

module.exports = router;
