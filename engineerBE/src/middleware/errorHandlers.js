const HttpError = require('../utils/httpError');

function notFoundHandler(req, res, next) {
    next(new HttpError(404, 'Route not found'));
}

function errorHandler(error, req, res, next) {
    const statusCode = Number.isInteger(error.statusCode)
        ? error.statusCode
        : Number.isInteger(error.status)
            ? error.status
            : 500;

    if (statusCode >= 500) {
        console.error(error);
    }

    const message = statusCode >= 500 && !(error instanceof HttpError)
        ? 'An unexpected error occurred'
        : error.message;

    res.status(statusCode).json({
        status: false,
        statusCode,
        message,
        errors: Array.isArray(error.errors) ? error.errors : (error.errors ? [error.errors] : []),
        data: {},
    });
}

module.exports = { notFoundHandler, errorHandler };
