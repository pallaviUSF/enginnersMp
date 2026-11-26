const crypto = require('node:crypto');
const Project = require('../models/projectModel');
const projectTypeService = require('../services/admin/projectTypeService');
const { sendResponse } = require('../utils/apiResponse');
const HttpError = require('../utils/httpError');

async function validateActiveProjectTypes(selectedTypes) {
    if (!Array.isArray(selectedTypes) || selectedTypes.length === 0) {
        throw new HttpError(422, 'At least one project type must be selected');
    }

    const activeTypes = await projectTypeService.listActive();
    const activeLabels = new Set(activeTypes.map(({ label }) => label));
    if (selectedTypes.some((type) => !activeLabels.has(type))) {
        throw new HttpError(422, 'One or more selected project types are inactive or invalid');
    }
}

/**
 * GET /api/v1/projects/work-types
 */
exports.getWorkTypes = async (req, res, next) => {
    try {
        const workTypes = await projectTypeService.listActive();
        return sendResponse(res, {
            statusCode: 200,
            message: 'Engineering work types retrieved successfully',
            data: { workTypes },
        });
    } catch (error) {
        return next(error);
    }
};

/**
 * POST /api/v1/projects
 */
exports.createProject = async (req, res, next) => {
    try {
        const {
            title,
            discipline,
            selectedTypes,
            assetIndustry,
            location,
            codeStandard,
            inputs,
            deliverables,
            commercialModel,
            budget,
            ndaRequired,
            timeline,
            currentStep = 1,
            status = 'draft',
        } = req.body;

        const typesToSave = selectedTypes || ['Fixed-price project'];
        await validateActiveProjectTypes(typesToSave);
        const projectId = `PRJ-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

        const project = await Project.create({
            projectId,
            userId: req.authUser.uid,
            userEmail: req.authUser.email,
            title: title || 'Untitled Engineering Project',
            discipline: discipline || 'Structural Engineering',
            selectedTypes: typesToSave,
            assetIndustry: assetIndustry || 'Industrial & Manufacturing',
            location: location || '',
            codeStandard: codeStandard || '',
            inputs: inputs || '',
            deliverables: deliverables || '',
            commercialModel: commercialModel || 'Milestone escrow funding',
            budget: budget || '$5,000 - $10,000',
            ndaRequired: ndaRequired !== undefined ? Boolean(ndaRequired) : true,
            timeline: timeline || '1-2 months',
            currentStep: Number(currentStep) || 1,
            status: status || 'draft',
        });

        return sendResponse(res, {
            statusCode: 201,
            message: 'Project created successfully',
            data: { project },
        });
    } catch (error) {
        return next(error);
    }
};

/**
 * GET /api/v1/projects
 */
exports.listUserProjects = async (req, res) => {
    try {
        const projects = await Project.find({ userId: req.authUser.uid }).sort({ updatedAt: -1 });
        return sendResponse(res, {
            statusCode: 200,
            message: 'Projects retrieved successfully',
            data: { projects },
        });
    } catch (error) {
        return sendResponse(res, {
            status: false,
            statusCode: 500,
            message: error.message || 'Failed to fetch projects',
        });
    }
};

/**
 * GET /api/v1/projects/:id
 */
exports.getProjectDetail = async (req, res) => {
    try {
        const { id } = req.params;
        const project = await Project.findOne({
            $or: [{ projectId: id }, { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }].filter(Boolean),
        });

        if (!project) {
            return sendResponse(res, {
                status: false,
                statusCode: 404,
                message: 'Project not found',
            });
        }

        if (project.userId !== req.authUser.uid && project.status === 'draft') {
            return sendResponse(res, {
                status: false,
                statusCode: 403,
                message: 'Access denied to this project draft',
            });
        }

        return sendResponse(res, {
            statusCode: 200,
            message: 'Project detail retrieved successfully',
            data: { project },
        });
    } catch (error) {
        return sendResponse(res, {
            status: false,
            statusCode: 500,
            message: error.message || 'Failed to fetch project details',
        });
    }
};

/**
 * PATCH /api/v1/projects/:id
 */
exports.updateProject = async (req, res, next) => {
    try {
        const { id } = req.params;
        const project = await Project.findOne({
            $or: [{ projectId: id }, { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }].filter(Boolean),
            userId: req.authUser.uid,
        });

        if (!project) {
            return sendResponse(res, {
                status: false,
                statusCode: 404,
                message: 'Project not found or you do not have permission to edit it',
            });
        }

        if (req.body.selectedTypes !== undefined) {
            await validateActiveProjectTypes(req.body.selectedTypes);
        }

        const allowedUpdates = [
            'selectedTypes',
            'title',
            'discipline',
            'assetIndustry',
            'location',
            'codeStandard',
            'inputs',
            'deliverables',
            'commercialModel',
            'budget',
            'ndaRequired',
            'timeline',
            'currentStep',
            'status',
        ];

        for (const field of allowedUpdates) {
            if (req.body[field] !== undefined) {
                project[field] = req.body[field];
            }
        }

        await project.save();

        return sendResponse(res, {
            statusCode: 200,
            message: 'Project updated successfully',
            data: { project },
        });
    } catch (error) {
        return next(error);
    }
};

/**
 * DELETE /api/v1/projects/:id
 */
exports.deleteProject = async (req, res) => {
    try {
        const { id } = req.params;
        const project = await Project.findOneAndDelete({
            $or: [{ projectId: id }, { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }].filter(Boolean),
            userId: req.authUser.uid,
        });

        if (!project) {
            return sendResponse(res, {
                status: false,
                statusCode: 404,
                message: 'Project not found or you do not have permission to delete it',
            });
        }

        return sendResponse(res, {
            statusCode: 200,
            message: 'Project deleted successfully',
            data: { projectId: project.projectId },
        });
    } catch (error) {
        return sendResponse(res, {
            status: false,
            statusCode: 500,
            message: error.message || 'Failed to delete project',
        });
    }
};
