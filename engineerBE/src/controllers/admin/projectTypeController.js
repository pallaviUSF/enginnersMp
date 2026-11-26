const { successResponse } = require('../../utils/apiResponse');
const projectTypeService = require('../../services/admin/projectTypeService');

async function listProjectTypes(req, res, next) {
    try {
        const projectTypes = await projectTypeService.listAll();
        return successResponse(res, {
            message: 'Project types retrieved successfully.',
            data: { projectTypes },
        });
    } catch (error) {
        return next(error);
    }
}

async function createProjectType(req, res, next) {
    try {
        const projectType = await projectTypeService.create(req.body);
        return successResponse(res, {
            statusCode: 201,
            message: 'Project type created successfully.',
            data: { projectType },
        });
    } catch (error) {
        return next(error);
    }
}

async function updateProjectType(req, res, next) {
    try {
        const projectType = await projectTypeService.update(req.params.id, req.body);
        return successResponse(res, {
            message: 'Project type updated successfully.',
            data: { projectType },
        });
    } catch (error) {
        return next(error);
    }
}

async function deleteProjectType(req, res, next) {
    try {
        const projectType = await projectTypeService.remove(req.params.id);
        return successResponse(res, {
            message: 'Project type deleted successfully.',
            data: { id: projectType._id },
        });
    } catch (error) {
        return next(error);
    }
}

module.exports = { listProjectTypes, createProjectType, updateProjectType, deleteProjectType };
