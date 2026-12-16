const { successResponse } = require('../utils/apiResponse');
const projectFaqService = require('../services/admin/projectFaqService');

async function listPublicProjectFaqs(req, res, next) {
    try {
        const projectFaqs = await projectFaqService.listActive(req.query.page);
        return successResponse(res, {
            message: 'Project FAQs retrieved successfully.',
            data: { projectFaqs },
        });
    } catch (error) {
        return next(error);
    }
}

module.exports = { listPublicProjectFaqs };
