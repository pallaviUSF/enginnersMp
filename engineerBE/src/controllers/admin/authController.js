const userService = require('../../services/user/userService');
const HttpError = require('../../utils/httpError');
const { successResponse } = require('../../utils/apiResponse');
const { formatProfile } = require('../../utils/formatProfile');

async function login(req, res, next) {
    try {
        const result = await userService.login(req.body.email, req.body.password, { allowAdmin: true });
        if (result.profile.role !== 'admin') {
            throw new HttpError(403, 'Admin access required');
        }

        const profile = formatProfile(result.profile);
        return successResponse(res, {
            message: 'Admin login successful.',
            data: { token: result.token, profile },
            extra: { token: result.token, user: profile },
        });
    } catch (error) {
        return next(error);
    }
}

module.exports = { login };
