const Project = require('../../models/projectModel');
const { successResponse, errorResponse } = require('../../utils/apiResponse');

async function listProjects(req, res, next) {
    try {
        const page = Number(req.query.page) || 1;
        const limit = Number(req.query.limit) || 10;
        const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
        const status = req.query.status || 'all';
        const filter = {};

        if (status !== 'all') filter.status = status;
        if (search) {
            const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const searchPattern = new RegExp(escapedSearch, 'i');
            filter.$or = ['projectId', 'title', 'userEmail', 'discipline']
                .map((field) => ({ [field]: searchPattern }));
        }

        const [projects, total] = await Promise.all([
            Project.find(filter)
                .sort({ updatedAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit)
                .lean(),
            Project.countDocuments(filter),
        ]);

        return successResponse(res, {
            message: 'Projects retrieved successfully.',
            data: {
                projects,
                pagination: {
                    page,
                    limit,
                    total,
                    totalPages: Math.max(1, Math.ceil(total / limit)),
                },
            },
        });
    } catch (error) {
        return next(error);
    }
}

async function getProjectDetail(req, res, next) {
    try {
        const { id } = req.params;
        const identifiers = [{ projectId: id }];
        if (/^[0-9a-fA-F]{24}$/.test(id)) identifiers.push({ _id: id });
        const project = await Project.findOne({ $or: identifiers }).lean();

        if (!project) {
            return errorResponse(res, {
                statusCode: 404,
                message: 'Project not found.',
            });
        }

        return successResponse(res, {
            message: 'Project details retrieved successfully.',
            data: { project },
        });
    } catch (error) {
        return next(error);
    }
}

module.exports = { listProjects, getProjectDetail };
