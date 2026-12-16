const { successResponse } = require('../utils/apiResponse');
const projectRecommendationService = require('../services/projectRecommendationService');

async function listRecommendedProjects(req, res, next) {
    try {
        const projects = await projectRecommendationService.listRecommendedProjects(
            req.authUser.uid,
            req.query.limit || 6,
        );
        return successResponse(res, {
            message: 'Related engineering projects retrieved successfully.',
            data: { projects },
        });
    } catch (error) {
        return next(error);
    }
}

module.exports = { listRecommendedProjects };
