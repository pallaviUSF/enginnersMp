const { successResponse } = require('../../utils/apiResponse');
const userService = require('../../services/admin/userService');

async function listUsers(req, res, next) {
    try {
        const result = await userService.listUsers(req.query);
        return successResponse(res, {
            message: 'Users retrieved successfully.',
            data: result,
        });
    } catch (error) {
        return next(error);
    }
}

async function listPendingEngineerProfiles(req, res, next) {
    try {
        const engineerProfiles = await userService.listPendingEngineerProfiles();
        return successResponse(res, {
            message: 'Engineer profiles awaiting review retrieved successfully.',
            data: { engineerProfiles },
        });
    } catch (error) {
        return next(error);
    }
}

async function reviewEngineerProfile(req, res, next) {
    try {
        const engineerProfile = await userService.reviewEngineerProfile(req.params.uid, req.body);
        return successResponse(res, {
            message: `Engineer profile ${engineerProfile.reviewStatus}.`,
            data: { engineerProfile },
        });
    } catch (error) {
        return next(error);
    }
}

module.exports = { listUsers, listPendingEngineerProfiles, reviewEngineerProfile };
