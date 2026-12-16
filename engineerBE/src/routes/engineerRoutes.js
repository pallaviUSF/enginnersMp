const express = require('express');
const { param, query, validationResult } = require('express-validator');
const engineerProfileController = require('../controllers/engineerProfileController');
const { errorResponse } = require('../utils/apiResponse');

const router = express.Router();

router.get(
    '/',
    query('search').optional().isString().trim().isLength({ max: 100 }),
    query('page').optional().isInt({ min: 1 }).toInt(),
    query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
    (req, res, next) => {
        const result = validationResult(req);
        if (!result.isEmpty()) {
            return errorResponse(res, {
                statusCode: 422,
                message: 'Invalid engineer profile search.',
                errors: result.array().map(({ path, msg }) => ({ field: path, message: msg })),
            });
        }
        return next();
    },
    engineerProfileController.listPublicEngineerProfiles,
);

router.get(
    '/:slug',
    param('slug').isString().trim().matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    (req, res, next) => {
        const result = validationResult(req);
        if (!result.isEmpty()) {
            return errorResponse(res, {
                statusCode: 422,
                message: 'Invalid engineer profile URL.',
                errors: result.array().map(({ path, msg }) => ({ field: path, message: msg })),
            });
        }
        return next();
    },
    engineerProfileController.getPublicEngineerProfile,
);

module.exports = router;
