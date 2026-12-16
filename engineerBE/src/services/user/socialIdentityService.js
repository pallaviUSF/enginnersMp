const { OAuth2Client } = require('google-auth-library');
const HttpError = require('../../utils/httpError');

const googleClient = new OAuth2Client();
const APPLE_ISSUER = 'https://appleid.apple.com';
const APPLE_JWKS_URL = 'https://appleid.apple.com/auth/keys';
let appleJwks;

async function verifySocialIdentity(provider, idToken, nonce) {
    if (!['google', 'apple'].includes(provider)) {
        throw new HttpError(400, 'Unsupported social sign-in provider');
    }

    const clientId = provider === 'google'
        ? process.env.GOOGLE_CLIENT_ID
        : process.env.APPLE_CLIENT_ID;
    if (!clientId) {
        throw new HttpError(503, `${provider} sign-in is not configured on the server`);
    }

    if (typeof idToken !== 'string' || !idToken.trim() || typeof nonce !== 'string' || !nonce.trim()) {
        throw new HttpError(400, 'A provider identity token and nonce are required');
    }

    let payload;
    try {
        payload = provider === 'google'
            ? await verifyGoogleIdentity(idToken, clientId)
            : await verifyAppleIdentity(idToken, clientId);
    } catch (error) {
        if (error instanceof HttpError) throw error;
        throw new HttpError(401, `The ${provider} identity token is invalid or expired`);
    }

    if (payload.nonce !== nonce) {
        throw new HttpError(401, `The ${provider} identity token nonce is invalid`);
    }

    if (
        typeof payload.sub !== 'string' ||
        !payload.sub ||
        typeof payload.email !== 'string' ||
        !payload.email ||
        !isEmailVerified(payload.email_verified)
    ) {
        throw new HttpError(401, `The ${provider} account does not provide a verified email address`);
    }

    return {
        provider,
        socialId: payload.sub,
        email: payload.email,
        fullName: typeof payload.name === 'string' ? payload.name : '',
    };
}

async function verifyGoogleIdentity(idToken, clientId) {
    const ticket = await googleClient.verifyIdToken({ idToken, audience: clientId });
    const payload = ticket.getPayload();
    if (!payload) throw new HttpError(401, 'The Google identity token is invalid');
    return payload;
}

async function verifyAppleIdentity(idToken, clientId) {
    const { createRemoteJWKSet, jwtVerify } = await import('jose');
    if (!appleJwks) {
        appleJwks = createRemoteJWKSet(new URL(APPLE_JWKS_URL));
    }

    const { payload } = await jwtVerify(idToken, appleJwks, {
        algorithms: ['RS256'],
        issuer: APPLE_ISSUER,
        audience: clientId,
    });
    return payload;
}

function isEmailVerified(value) {
    return value === true || value === 'true';
}

module.exports = { verifySocialIdentity };
