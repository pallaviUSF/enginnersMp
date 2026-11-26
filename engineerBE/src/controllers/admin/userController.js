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

module.exports = { listUsers };
