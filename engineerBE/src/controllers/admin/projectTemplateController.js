const { successResponse } = require('../../utils/apiResponse');
const projectTemplateService = require('../../services/admin/projectTemplateService');

async function listProjectTemplates(req, res, next) {
    try {
        const templates = await projectTemplateService.listAll();
        return successResponse(res, {
            message: 'Project templates retrieved successfully.',
            data: { templates },
        });
    } catch (error) {
        return next(error);
    }
}

async function createProjectTemplate(req, res, next) {
    try {
        const template = await projectTemplateService.create(req.body);
        return successResponse(res, {
            statusCode: 201,
            message: 'Project template created successfully.',
            data: { template },
        });
    } catch (error) {
        return next(error);
    }
}

async function updateProjectTemplate(req, res, next) {
    try {
        const template = await projectTemplateService.update(req.params.id, req.body);
        return successResponse(res, {
            message: 'Project template updated successfully.',
            data: { template },
        });
    } catch (error) {
        return next(error);
    }
}

async function deleteProjectTemplate(req, res, next) {
    try {
        const template = await projectTemplateService.remove(req.params.id);
        return successResponse(res, {
            message: 'Project template deleted successfully.',
            data: { id: template._id },
        });
    } catch (error) {
        return next(error);
    }
}

module.exports = {
    listProjectTemplates,
    createProjectTemplate,
    updateProjectTemplate,
    deleteProjectTemplate,
};
