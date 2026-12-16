const { successResponse } = require('../utils/apiResponse');
const engineerProfileService = require('../services/user/engineerProfileService');

async function listPublicEngineerProfiles(req, res, next) {
    try {
        const result = await engineerProfileService.listPublicEngineerProfiles({
            search: req.query.search || '',
            page: Number(req.query.page || 1),
            limit: Number(req.query.limit || 24),
        });
        return successResponse(res, {
            message: 'Public engineer profiles retrieved successfully.',
            data: result,
        });
    } catch (error) {
        return next(error);
    }
}

async function getPublicEngineerProfile(req, res, next) {
    try {
        const engineerProfile = await engineerProfileService.getPublicEngineerProfile(req.params.slug);
        return successResponse(res, {
            message: 'Engineer profile retrieved successfully.',
            data: { engineerProfile },
        });
    } catch (error) {
        return next(error);
    }
}

module.exports = { listPublicEngineerProfiles, getPublicEngineerProfile };
