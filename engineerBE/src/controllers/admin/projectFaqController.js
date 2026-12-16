const { successResponse } = require('../../utils/apiResponse');
const projectFaqService = require('../../services/admin/projectFaqService');

async function listProjectFaqs(req, res, next) {
    try {
        const projectFaqs = await projectFaqService.listAll();
        return successResponse(res, {
            message: 'Project FAQs retrieved successfully.',
            data: { projectFaqs },
        });
    } catch (error) {
        return next(error);
    }
}

async function createProjectFaq(req, res, next) {
    try {
        const projectFaq = await projectFaqService.create(req.body);
        return successResponse(res, {
            statusCode: 201,
            message: 'Project FAQ created successfully.',
            data: { projectFaq },
        });
    } catch (error) {
        return next(error);
    }
}

async function updateProjectFaq(req, res, next) {
    try {
        const projectFaq = await projectFaqService.update(req.params.id, req.body);
        return successResponse(res, {
            message: 'Project FAQ updated successfully.',
            data: { projectFaq },
        });
    } catch (error) {
        return next(error);
    }
}

async function deleteProjectFaq(req, res, next) {
    try {
        const projectFaq = await projectFaqService.remove(req.params.id);
        return successResponse(res, {
            message: 'Project FAQ deleted successfully.',
            data: { id: projectFaq._id },
        });
    } catch (error) {
        return next(error);
    }
}

module.exports = { listProjectFaqs, createProjectFaq, updateProjectFaq, deleteProjectFaq };
