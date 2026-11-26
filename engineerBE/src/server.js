require('dotenv').config({ path: require('node:path').resolve(__dirname, '..', '.env') });

const app = require('./app');
const { connectToDatabase } = require('./config/database');
const { validateVerificationConfig } = require('./services/user/userService');
const emailService = require('./services/emailService');
const os = require('node:os');

const port = Number(process.env.PORT) || 3000;
const host = process.env.HOST || '0.0.0.0';

function getAdvertisedHost() {
    if (host !== '0.0.0.0') return host;

    const addresses = Object.values(os.networkInterfaces())
        .flat()
        .filter((address) => address.family === 'IPv4' && !address.internal);
    return addresses[0]?.address || '127.0.0.1';
}

async function startServer() {
    validateVerificationConfig();
    if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
        throw new Error('JWT_SECRET must be configured with at least 32 characters');
    }
    emailService.validateSmtpConfig();
    await connectToDatabase();
    app.listen(port, host, () => {
        console.log(`Backend server running at http://${getAdvertisedHost()}:${port}`);
    });
}

startServer().catch((error) => {
    console.error('Failed to start the server:', error);
    process.exitCode = 1;
});
