const HttpError = require('../../utils/httpError');

function requireRole(...allowedRoles) {
    return (req, res, next) => {
        const hasAllowedRole = req.authUser && allowedRoles.includes(req.authUser.role);
        const isEngineerVendor = req.authUser
            && allowedRoles.includes('vendor')
            && req.authUser.accountType === 'engineer';
        if (!hasAllowedRole && !isEngineerVendor) {
            return next(new HttpError(403, 'This account does not have permission to access this resource'));
        }
        return next();
    };
}

module.exports = requireRole;
