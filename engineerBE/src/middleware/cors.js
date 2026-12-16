const os = require('node:os');

function parseOrigin(value) {
    try {
        return new URL(value.trim()).origin;
    } catch {
        return null;
    }
}

function getAllowedOrigins() {
    const configuredOrigins = [
        process.env.FRONTEND_URL,
        ...(process.env.FRONTEND_ORIGINS || '').split(','),
    ]
        .filter(Boolean)
        .map(parseOrigin)
        .filter(Boolean);

    if (process.env.NODE_ENV === 'production') {
        return new Set(configuredOrigins);
    }

    const developmentHosts = [
        'localhost',
        '127.0.0.1',
        ...Object.values(os.networkInterfaces())
            .flat()
            .filter((address) => address.family === 'IPv4' && !address.internal)
            .map((address) => address.address),
    ];
    const developmentPorts = (process.env.CORS_DEV_PORTS || '5173,5174,5175')
        .split(',')
        .map((port) => port.trim())
        .filter((port) => /^\d+$/.test(port));
    const developmentOrigins = developmentHosts.flatMap((host) => (
        developmentPorts.map((port) => `http://${host}:${port}`)
    ));

    return new Set([...configuredOrigins, ...developmentOrigins]);
}

const allowedOrigins = getAllowedOrigins();
const allowedMethods = process.env.CORS_ALLOWED_METHODS || 'GET, POST, PATCH, DELETE, OPTIONS';
const allowedHeaders = process.env.CORS_ALLOWED_HEADERS || 'Content-Type, Authorization';

function cors(req, res, next) {
    const requestOrigin = req.get('origin');
    if (requestOrigin && allowedOrigins.has(requestOrigin)) {
        res.setHeader('Access-Control-Allow-Origin', requestOrigin);
        res.vary('Origin');
    }
    res.setHeader('Access-Control-Allow-Methods', allowedMethods);
    res.setHeader('Access-Control-Allow-Headers', allowedHeaders);
    if (req.method === 'OPTIONS') {
        return res.sendStatus(204);
    }
    return next();
}

module.exports = cors;
