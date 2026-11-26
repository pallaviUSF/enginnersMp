/**
 * Centralized standard response handler for the entire application.
 * If you ever need to change response format (e.g. key names, meta, wrapper),
 * modify ONLY this file and all API responses will automatically update.
 */

function successResponse(res, { statusCode = 200, message = 'Success', data = {}, extra = {} } = {}) {
    return res.status(statusCode).json({
        status: true,
        statusCode,
        message,
        data: (data && typeof data === 'object') ? data : {},
        ...extra,
    });
}

function errorResponse(res, { statusCode = 400, message = 'Failed', errors = [] } = {}) {
    return res.status(statusCode).json({
        status: false,
        statusCode,
        message,
        errors: Array.isArray(errors) ? errors : (errors ? [errors] : []),
        data: {},
    });
}

/**
 * Universal sender function to standardize any response
 */
function sendResponse(res, { status = true, statusCode = 200, message = 'Success', data = {}, errors = [], extra = {} } = {}) {
    if (status) {
        return successResponse(res, { statusCode, message, data, extra });
    }
    return errorResponse(res, { statusCode, message, errors });
}

module.exports = {
    successResponse,
    errorResponse,
    sendResponse,
};
