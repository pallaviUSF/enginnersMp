const userService = require('../../services/user/userService');
const socialIdentityService = require('../../services/user/socialIdentityService');
const { sendResponse, successResponse } = require('../../utils/apiResponse');
const { formatProfile } = require('../../utils/formatProfile');

/**
 * Standard Envelope produced by sendResponse:
 * {
 *   "status": true/false,
 *   "statusCode": 200/201/400/...,
 *   "message": "...",
 *   "data": { ... },
 *   "errors": [ ... ]
 * }
 */

async function signup(req, res, next) {
    try {
        const signupResult = await userService.signup(req.body);
        const profile = formatProfile(signupResult.profile);

        return sendResponse(res, {
            statusCode: 201,
            message: 'User registered successfully. Verification email has been sent.',
            data: {
                profile,
                verificationExpiresAt: signupResult.verificationExpiresAt,
            },
            extra: {
                user: profile,
                verificationExpiresAt: signupResult.verificationExpiresAt,
            },
        });
    } catch (error) {
        next(error);
    }
}

async function verifyEmail(req, res, next) {
    try {
        const token = req.body?.token || req.query?.token;
        if (!token) {
            return sendResponse(res, {
                status: false,
                statusCode: 400,
                message: 'Verification token is required',
                errors: [{ field: 'token', message: 'token is required' }],
            });
        }
        const user = await userService.verifyEmail(token);
        const profile = formatProfile(user);

        return sendResponse(res, {
            statusCode: 200,
            message: 'Email verified successfully.',
            data: { profile },
            extra: { user: profile },
        });
    } catch (error) {
        next(error);
    }
}

async function resendVerificationEmail(req, res, next) {
    try {
        await userService.resendVerificationEmail(req.body.email);
        return sendResponse(res, {
            statusCode: 200,
            message: 'If that account needs email verification, a verification link has been sent.',
            data: {},
        });
    } catch (error) {
        next(error);
    }
}

async function login(req, res, next) {
    try {
        const result = await userService.login(req.body.email, req.body.password);
        const profile = formatProfile(result.profile);

        return sendResponse(res, {
            statusCode: 200,
            message: 'Login successful.',
            data: {
                token: result.token,
                profile,
            },
            extra: {
                token: result.token,
                user: profile,
            },
        });
    } catch (error) {
        next(error);
    }
}

async function socialLogin(req, res, next) {
    try {
        const { provider, idToken, nonce } = req.body;
        const identity = await socialIdentityService.verifySocialIdentity(provider, idToken, nonce);
        const result = await userService.socialLogin(identity);
        const profile = formatProfile(result.profile);

        return sendResponse(res, {
            statusCode: 200,
            message: `${provider.charAt(0).toUpperCase() + provider.slice(1)} login successful.`,
            data: {
                token: result.token,
                profile,
            },
            extra: {
                token: result.token,
                user: profile,
            },
        });
    } catch (error) {
        next(error);
    }
}

async function requestPasswordReset(req, res, next) {
    try {
        await userService.requestPasswordReset(req.body.email);
        return sendResponse(res, {
            statusCode: 200,
            message: 'If an account exists for that email, a password reset link has been sent.',
            data: {},
        });
    } catch (error) {
        next(error);
    }
}

async function resetPassword(req, res, next) {
    try {
        const user = await userService.resetPassword(req.body.token, req.body.password);
        const profile = formatProfile(user);

        return sendResponse(res, {
            statusCode: 200,
            message: 'Password has been reset. Please sign in.',
            data: { profile },
            extra: { user: profile },
        });
    } catch (error) {
        next(error);
    }
}

async function getProfile(req, res, next) {
    try {
        const user = await userService.getProfile(req.authUser.uid);
        const profile = formatProfile(user);

        return sendResponse(res, {
            statusCode: 200,
            message: 'Profile detail get successfully.',
            data: { profile },
            extra: { ...profile },
        });
    } catch (error) {
        next(error);
    }
}

async function updateProfile(req, res, next) {
    try {
        const user = await userService.updateProfile(req.authUser.uid, req.body);
        const profile = formatProfile(user);

        return sendResponse(res, {
            statusCode: 200,
            message: 'Profile updated successfully.',
            data: { profile },
            extra: { ...profile },
        });
    } catch (error) {
        next(error);
    }
}

async function updateProfilePicture(req, res, next) {
    try {
        const user = await userService.updateProfilePicture(req.authUser.uid, req.file.buffer);
        const profile = formatProfile(user);

        return sendResponse(res, {
            statusCode: 200,
            message: 'Profile photo updated successfully.',
            data: { profile },
            extra: { ...profile },
        });
    } catch (error) {
        next(error);
    }
}

async function changePassword(req, res, next) {
    try {
        const result = await userService.changePassword(
            req.authUser.uid,
            req.body.currentPassword,
            req.body.newPassword,
        );
        const profile = formatProfile(result.profile);

        return sendResponse(res, {
            statusCode: 200,
            message: 'Password changed successfully.',
            data: {
                token: result.token,
                profile,
            },
            extra: {
                token: result.token,
                user: profile,
            },
        });
    } catch (error) {
        next(error);
    }
}

async function logout(req, res, next) {
    try {
        await userService.logout(req.authUser.uid);
        return sendResponse(res, {
            statusCode: 200,
            message: 'Signed out successfully.',
            data: {},
        });
    } catch (error) {
        next(error);
    }
}

module.exports = {
    signup,
    login,
    socialLogin,
    verifyEmail,
    resendVerificationEmail,
    requestPasswordReset,
    resetPassword,
    getProfile,
    updateProfile,
    updateProfilePicture,
    changePassword,
    logout,
};
