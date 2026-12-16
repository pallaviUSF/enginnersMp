const { successResponse } = require('../utils/apiResponse');
const projectTemplateService = require('../services/admin/projectTemplateService');

async function listProjectTemplates(req, res, next) {
    try {
        const templates = await projectTemplateService.listActive();
        return successResponse(res, {
            message: 'Project templates retrieved successfully.',
            data: { templates },
        });
    } catch (error) {
        return next(error);
    }
}

async function getProjectTemplate(req, res, next) {
    try {
        const template = await projectTemplateService.findActiveById(req.params.id);
        return successResponse(res, {
            message: 'Project template retrieved successfully.',
            data: { template },
        });
    } catch (error) {
        return next(error);
    }
}

module.exports = { listProjectTemplates, getProjectTemplate };
