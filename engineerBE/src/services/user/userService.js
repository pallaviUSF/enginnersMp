const { createHash, randomBytes, randomUUID } = require('node:crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../../models/user/userModel');
const emailService = require('../emailService');
const profilePhotoService = require('./profilePhotoService');
const HttpError = require('../../utils/httpError');
const { getAdultDateOfBirthError } = require('../../utils/dateOfBirth');

const EMAIL_VERIFICATION_TTL_MS = 24 * 60 * 60 * 1000;
const PASSWORD_RESET_TTL_MS = 60 * 60 * 1000;
const AUTH_TOKEN_TTL = '8h';
const ENGINEER_PROFILE_LIST_LIMITS = {
    secondaryDisciplines: 10,
    languages: 20,
    specializations: 30,
    softwareTools: 40,
    standardsAndCodes: 40,
    industriesServed: 30,
    typicalDeliverables: 40,
    credentials: 30,
};
const ENGINEER_PROFILE_FIELDS = [
    'headline',
    'overview',
    'roleTitle',
    'secondaryDisciplines',
    'yearsExperience',
    'languages',
    'deliveryModes',
    'teamSize',
    'minimumProjectAmount',
    'minimumProjectCurrency',
    'hourlyRate',
    'hourlyRateCurrency',
    'availableProjectSlots',
    'availability',
    'specializations',
    'softwareTools',
    'standardsAndCodes',
    'industriesServed',
    'typicalDeliverables',
    'credentials',
    'education',
    'portfolio',
];

async function signup(signupInput) {
    const rawVerificationToken = randomBytes(32).toString('hex');
    const verificationLink = createVerificationLink(rawVerificationToken);
    const emailVerificationExpiresAt = new Date(Date.now() + EMAIL_VERIFICATION_TTL_MS);
    const firstName = typeof signupInput.firstName === 'string' ? signupInput.firstName.trim() : '';
    const lastName = typeof signupInput.lastName === 'string' ? signupInput.lastName.trim() : '';
    const fullName = firstName && lastName
        ? `${firstName} ${lastName}`
        : (signupInput.fullName || '').trim();

    const existingUser = await User.findOne({ email: signupInput.email.trim().toLowerCase() });

    if (existingUser) {
        throw new HttpError(409, 'An account already exists for this email');
    }

    ensurePasswordDoesNotContainName(signupInput.password, fullName);

    try {
        const passwordHash = await bcrypt.hash(hashPasswordInput(signupInput.password), 12);
        const accountType = signupInput.accountType || (
            signupInput.role === 'contractor'
                ? 'contractor'
                : ['engineer', 'vendor'].includes(signupInput.role) ? 'engineer' : 'client'
        );
        const accountRole = {
            client: 'contractor',
            contractor: 'contractor',
            engineer: 'vendor',
            firm: 'vendor',
        };
        const role = signupInput.accountType
            ? accountRole[accountType]
            : (signupInput.role || 'user');

        const userData = {
            ...signupInput,
            fullName,
            email: signupInput.email.trim().toLowerCase(),
            uid: randomUUID(),
            passwordHash,
            authProvider: 'local',
            role,
            accountType,
            dateOfBirth: new Date(`${signupInput.dateOfBirth}T00:00:00.000Z`),
            status: 'pending',
            emailVerified: false,
            emailVerificationTokenHash: hashToken(rawVerificationToken),
            emailVerificationExpiresAt,
        };

        const user = await User.create(userData);

        try {
            await emailService.sendVerificationEmail(user.email, verificationLink, accountType);
        } catch (mailErr) {
            console.error('Failed to send verification email during signup:', mailErr.message);
            throw new HttpError(
                503,
                'Account was created, but the verification email could not be sent. Please request a new verification email.',
            );
        }

        return {
            profile: toPublicProfile(user),
            verificationExpiresAt: emailVerificationExpiresAt,
        };
    } catch (error) {
        if (error.code === 11000) {
            const duplicateField = Object.keys(error.keyPattern || {})[0];
            if (duplicateField === 'email') {
                throw new HttpError(409, 'Email already registered');
            }
            throw new HttpError(409, 'Duplicate information found');
        }

        throw error;
    }
}

async function login(email, password, { allowAdmin = false } = {}) {
    const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+passwordHash');
    if (!user) {
        throw new HttpError(401, 'Email or password is incorrect');
    }

    if (user.authProvider !== 'local' && !user.passwordHash) {
        throw new HttpError(400, `This account is registered with ${user.authProvider} login. Please sign in with ${user.authProvider}.`);
    }

    if (!(await bcrypt.compare(hashPasswordInput(password), user.passwordHash))) {
        throw new HttpError(401, 'Email or password is incorrect');
    }
    if (user.role === 'admin' && !allowAdmin) {
        throw new HttpError(403, 'Administrator accounts must sign in through the admin portal. Please use the admin login page.');
    }
    if (!user.emailVerified || user.status !== 'active') {
        throw new HttpError(403, 'Verify your email before signing in');
    }

    return {
        token: createAuthToken(user),
        profile: toPublicProfile(user),
    };
}

async function socialLogin({ provider, socialId, email }) {
    if (!['google', 'apple'].includes(provider)) {
        throw new HttpError(400, 'Invalid social provider. Must be google or apple.');
    }

    const cleanEmail = (email || '').trim().toLowerCase();
    if (!cleanEmail || !socialId) {
        throw new HttpError(401, 'A verified social identity is required');
    }

    const user = await User.findOne({
        $or: [
            { email: cleanEmail },
            ...(socialId ? [{ socialId, authProvider: provider }] : []),
        ],
    });

    if (user?.role === 'admin') {
        throw new HttpError(403, 'Administrator accounts must sign in through the admin portal. Please use the admin login page.');
    }

    if (!user) {
        throw new HttpError(404, 'No account matches this verified email. Create an account first, then sign in with your provider.');
    }
    if (!['active', 'pending'].includes(user.status)) {
        throw new HttpError(403, 'This account is not available for sign in. Contact support if you need help.');
    }

    if (!user.socialId) {
        user.socialId = socialId;
        user.authProvider = provider;
    }
    user.emailVerified = true;
    if (user.status === 'pending') {
        user.status = 'active';
    }
    await user.save();

    return {
        token: createAuthToken(user),
        profile: toPublicProfile(user),
    };
}

async function verifyEmail(rawToken) {
    const user = await User.findOneAndUpdate(
        {
            emailVerificationTokenHash: hashToken(rawToken),
            emailVerificationExpiresAt: { $gt: new Date() },
        },
        {
            $set: {
                emailVerified: true,
                status: 'active',
            },
            $unset: {
                emailVerificationTokenHash: 1,
                emailVerificationExpiresAt: 1,
            },
        },
        { new: true, runValidators: true },
    );

    if (!user) {
        throw new HttpError(400, 'The email verification link is invalid or expired');
    }

    return toPublicProfile(user);
}

async function resendVerificationEmail(email) {
    const user = await User.findOne({
        email: email.trim().toLowerCase(),
        emailVerified: false,
        status: { $in: ['pending', 'active'] },
    });
    if (!user) {
        return;
    }

    const rawToken = randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + EMAIL_VERIFICATION_TTL_MS);
    const updatedUser = await User.findOneAndUpdate(
        { uid: user.uid, emailVerified: false, status: { $in: ['pending', 'active'] } },
        {
            $set: {
                emailVerificationTokenHash: hashToken(rawToken),
                emailVerificationExpiresAt: expiresAt,
            },
        },
    );
    if (!updatedUser) {
        return;
    }
    try {
        await emailService.sendVerificationEmail(user.email, createVerificationLink(rawToken), user.accountType);
    } catch (error) {
        console.error('Unable to deliver email verification link:', error);
    }
}

async function requestPasswordReset(email) {
    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user) {
        return;
    }

    const rawToken = randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + PASSWORD_RESET_TTL_MS);
    const updatedUser = await User.findOneAndUpdate(
        { uid: user.uid },
        {
            $set: {
                passwordResetTokenHash: hashToken(rawToken),
                passwordResetExpiresAt: expiresAt,
            },
        },
    );
    if (!updatedUser) {
        return;
    }

    try {
        await emailService.sendPasswordResetEmail(user.email, createFrontendLink('reset-password', rawToken));
    } catch (error) {
        console.error('Unable to deliver password reset email:', error);
    }
}

async function resetPassword(rawToken, password) {
    const user = await User.findOne({
        passwordResetTokenHash: hashToken(rawToken),
        passwordResetExpiresAt: { $gt: new Date() },
    });
    if (!user) {
        throw new HttpError(400, 'The password reset link is invalid or expired');
    }
    ensurePasswordDoesNotContainName(password, user.fullName);

    const updatedUser = await User.findOneAndUpdate(
        {
            uid: user.uid,
            passwordResetTokenHash: hashToken(rawToken),
            passwordResetExpiresAt: { $gt: new Date() },
        },
        {
            $set: { passwordHash: await bcrypt.hash(hashPasswordInput(password), 12) },
            $inc: { authVersion: 1 },
            $unset: { passwordResetTokenHash: 1, passwordResetExpiresAt: 1 },
        },
        { new: true },
    );
    if (!updatedUser) {
        throw new HttpError(400, 'The password reset link is invalid or expired');
    }
    return toPublicProfile(updatedUser);
}

async function getProfile(uid) {
    const user = await User.findOne({ uid }).select('+dateOfBirth');
    if (!user) {
        throw new HttpError(404, 'User not found');
    }
    return toPublicProfile(user);
}

async function updateProfile(uid, profileInput) {
    const user = await User.findOne({ uid }).select('+dateOfBirth');
    if (!user) {
        throw new HttpError(404, 'User not found');
    }

    const updateData = {};
    if (profileInput.fullName !== undefined) updateData.fullName = profileInput.fullName.trim();
    if (profileInput.companyName !== undefined) updateData.companyName = profileInput.companyName.trim();
    if (profileInput.disciplineFamily !== undefined) updateData.disciplineFamily = profileInput.disciplineFamily.trim();
    if (profileInput.country !== undefined) updateData.country = profileInput.country.trim();
    if (profileInput.marketingOptIn !== undefined) updateData.marketingOptIn = profileInput.marketingOptIn;
    if (profileInput.gender !== undefined) updateData.gender = profileInput.gender;
    for (const field of ['serviceList', 'skillsList']) {
        if (profileInput[field] === undefined) continue;
        const values = profileInput[field];
        if (
            !Array.isArray(values) || values.length > 40
            || values.some((value) => typeof value !== 'string' || !value.trim() || value.trim().length > 120)
        ) {
            throw new HttpError(422, `${field} must contain up to 40 entries of 1–120 characters.`, [
                { field, message: `${field} must contain up to 40 entries of 1–120 characters.` },
            ]);
        }
        updateData[field] = values.map((value) => value.trim());
    }
    if (profileInput.address !== undefined) updateData.address = profileInput.address.trim();
    if (profileInput.city !== undefined) updateData.city = profileInput.city.trim();
    if (profileInput.state !== undefined) updateData.state = profileInput.state.trim();
    if (profileInput.pincode !== undefined) updateData.pincode = profileInput.pincode.trim();

    const isEngineer = isEngineerAccount(user);
    if (profileInput.dateOfBirth !== undefined) {
        if (!isEngineer) throw new HttpError(403, 'Date of birth updates are only available to engineer accounts');
        const dateError = getAdultDateOfBirthError(profileInput.dateOfBirth);
        if (dateError) {
            throw new HttpError(422, dateError, [{ field: 'dateOfBirth', message: dateError }]);
        }
        updateData.dateOfBirth = new Date(`${profileInput.dateOfBirth}T00:00:00.000Z`);
    }
    const profileFieldsChanged = ['fullName', 'disciplineFamily', 'country', 'city', 'state']
        .some((field) => updateData[field] !== undefined && updateData[field] !== user[field]);
    let engineerProfileUpdates = null;
    if (profileInput.engineerProfile !== undefined) {
        if (!isEngineer) throw new HttpError(403, 'Engineer profile fields are only available to engineer accounts');
        engineerProfileUpdates = normalizeEngineerProfileInput(profileInput.engineerProfile);
    }
    if (profileInput.submitEngineerProfile && !isEngineer) {
        throw new HttpError(403, 'Only engineer accounts can submit an engineer profile');
    }

    const currentEngineerProfile = user.engineerProfile || {};
    const engineerProfileChanged = engineerProfileUpdates && ENGINEER_PROFILE_FIELDS.some((field) => (
        engineerProfileUpdates[field] !== undefined
        && JSON.stringify(engineerProfileUpdates[field]) !== JSON.stringify(
            currentEngineerProfile[field] === undefined
                ? (Array.isArray(engineerProfileUpdates[field]) ? [] : undefined)
                : currentEngineerProfile[field],
        )
    ));

    Object.assign(user, updateData);
    if (engineerProfileUpdates) {
        Object.assign(user.engineerProfile, engineerProfileUpdates);
        if (!user.engineerProfile.slug) {
            user.engineerProfile.slug = createEngineerSlug(user.fullName, user.uid);
        }
    }

    if (isEngineer && (profileFieldsChanged || engineerProfileChanged)) {
        user.engineerProfile.reviewStatus = 'draft';
        user.engineerProfile.reviewNote = '';
        user.engineerProfile.reviewedAt = null;
    }
    if (profileInput.submitEngineerProfile) {
        validateEngineerProfileForSubmission(user);
        if (!user.engineerProfile.slug) {
            user.engineerProfile.slug = createEngineerSlug(user.fullName, user.uid);
        }
        user.engineerProfile.reviewStatus = 'pending';
        user.engineerProfile.reviewNote = '';
        user.engineerProfile.submittedAt = new Date();
        user.engineerProfile.reviewedAt = null;
    }

    await user.save();
    if (profileInput.submitEngineerProfile) {
        try {
            await notifyAdministratorsOfEngineerSubmission(user);
        } catch (notificationError) {
            console.error('Unable to notify administrators of an engineer profile submission:', notificationError);
            throw new HttpError(502, 'Profile submitted for review, but administrator notification could not be sent.');
        }
    }
    return toPublicProfile(user);
}

async function notifyAdministratorsOfEngineerSubmission(user) {
    const admins = await User.find({ role: 'admin', status: 'active' })
        .select('email')
        .lean();
    const recipients = [...new Set(
        admins.map((admin) => admin.email?.trim().toLowerCase()).filter(Boolean),
    )];
    const fallbackRecipient = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    if (recipients.length === 0 && fallbackRecipient) {
        recipients.push(fallbackRecipient);
    }
    if (recipients.length === 0) {
        throw new Error('No active administrator email address is configured');
    }

    await Promise.all(recipients.map((email) => (
        emailService.sendEngineerProfileSubmittedEmail(email, user.fullName)
    )));
}

async function updateProfilePicture(uid, imageBuffer) {
    const user = await User.findOne({ uid });
    if (!user) {
        throw new HttpError(404, 'User not found');
    }

    const previousProfilePhotoUrl = user.profilePhotoUrl;
    user.profilePhotoUrl = await profilePhotoService.uploadProfilePhoto(imageBuffer, uid);
    if (isEngineerAccount(user) && user.engineerProfile.reviewStatus === 'approved') {
        user.engineerProfile.reviewStatus = 'draft';
        user.engineerProfile.reviewNote = '';
        user.engineerProfile.reviewedAt = null;
    }
    try {
        await user.save();
    } catch (error) {
        await profilePhotoService.removeLocalProfilePhoto(user.profilePhotoUrl);
        throw error;
    }
    await profilePhotoService.removeLocalProfilePhoto(previousProfilePhotoUrl);
    return toPublicProfile(user);
}

function normalizeEngineerProfileInput(input) {
    if (!input || typeof input !== 'object' || Array.isArray(input)) {
        throw new HttpError(422, 'Engineer profile must be an object');
    }

    const updates = {};
    const errors = [];
    const textLimits = { headline: 180, overview: 5000, roleTitle: 120 };
    Object.entries(textLimits).forEach(([field, maximum]) => {
        if (input[field] === undefined) return;
        if (typeof input[field] !== 'string') {
            errors.push({ field: `engineerProfile.${field}`, message: `${field} must be text.` });
            return;
        }
        updates[field] = input[field].trim();
        if (updates[field].length > maximum) {
            errors.push({ field: `engineerProfile.${field}`, message: `${field} must be ${maximum} characters or fewer.` });
        }
    });
    const numericLimits = {
        yearsExperience: { min: 0, max: 70, integer: true },
        teamSize: { min: 1, max: 500, integer: true },
        minimumProjectAmount: { min: 0, max: 9999999 },
        hourlyRate: { min: 0, max: 9999999 },
        availableProjectSlots: { min: 0, max: 9999999, integer: true },
    };
    Object.entries(numericLimits).forEach(([field, limits]) => {
        if (input[field] === undefined) return;
        const value = Number(input[field]);
        if (
            input[field] === '' || input[field] === null || typeof input[field] === 'boolean' || !Number.isFinite(value)
            || value < limits.min || value > limits.max
            || (limits.integer && !Number.isInteger(value))
        ) {
            errors.push({
                field: `engineerProfile.${field}`,
                message: `${field} must be a ${limits.integer ? 'whole ' : ''}number from ${limits.min} to ${limits.max}.`,
            });
            return;
        }
        updates[field] = value;
    });
    ['minimumProjectCurrency', 'hourlyRateCurrency'].forEach((field) => {
        if (input[field] === undefined) return;
        if (typeof input[field] !== 'string' || !/^[A-Za-z]{3}$/.test(input[field].trim())) {
            errors.push({ field: `engineerProfile.${field}`, message: `${field} must be a 3-letter currency code, such as USD.` });
            return;
        }
        updates[field] = input[field].trim().toUpperCase();
    });
    if (input.availability !== undefined) {
        if (!['open', 'limited', 'unavailable'].includes(input.availability)) {
            errors.push({ field: 'engineerProfile.availability', message: 'Choose a valid availability option.' });
        } else {
            updates.availability = input.availability;
        }
    }
    if (input.deliveryModes !== undefined) {
        if (
            !Array.isArray(input.deliveryModes)
            || input.deliveryModes.length > 3
            || input.deliveryModes.some((mode) => !['Remote', 'Hybrid', 'On-site'].includes(mode))
        ) {
            errors.push({ field: 'engineerProfile.deliveryModes', message: 'Choose valid delivery modes.' });
        } else {
            updates.deliveryModes = [...new Set(input.deliveryModes)];
        }
    }

    Object.entries(ENGINEER_PROFILE_LIST_LIMITS).forEach(([field, maximum]) => {
        if (input[field] === undefined) return;
        if (!Array.isArray(input[field]) || input[field].length > maximum) {
            errors.push({ field: `engineerProfile.${field}`, message: `${field} must contain no more than ${maximum} items.` });
            return;
        }
        if (input[field].some((value) => typeof value !== 'string' || !value.trim() || value.trim().length > 120)) {
            errors.push({ field: `engineerProfile.${field}`, message: `${field} items must be 1–120 characters.` });
            return;
        }
        updates[field] = input[field].map((value) => value.trim());
    });

    if (input.education !== undefined) {
        if (!Array.isArray(input.education) || input.education.length > 10) {
            errors.push({ field: 'engineerProfile.education', message: 'Education must contain no more than 10 entries.' });
        } else {
            const currentYear = new Date().getUTCFullYear();
            updates.education = input.education.map((item, index) => {
                if (!item || typeof item !== 'object' || Array.isArray(item)) {
                    errors.push({ field: `engineerProfile.education.${index}`, message: 'Each education entry must be an object.' });
                    return {};
                }

                const normalized = {};
                const textLimits = {
                    degree: { max: 120, required: true },
                    institution: { max: 180, required: true },
                    fieldOfStudy: { max: 120, required: true },
                    grade: { max: 100 },
                    description: { max: 1000 },
                };
                Object.entries(textLimits).forEach(([field, limits]) => {
                    const value = item[field] === undefined ? '' : item[field];
                    if (typeof value !== 'string') {
                        errors.push({
                            field: `engineerProfile.education.${index}.${field}`,
                            message: `${field} must be text.`,
                        });
                        return;
                    }
                    const trimmed = value.trim();
                    if (limits.required && !trimmed) {
                        errors.push({
                            field: `engineerProfile.education.${index}.${field}`,
                            message: `${field} is required.`,
                        });
                    } else if (trimmed.length > limits.max) {
                        errors.push({
                            field: `engineerProfile.education.${index}.${field}`,
                            message: `${field} must be ${limits.max} characters or fewer.`,
                        });
                    } else {
                        normalized[field] = trimmed;
                    }
                });

                for (const field of ['startYear', 'endYear']) {
                    const value = item[field];
                    if (value === undefined || value === null || value === '') continue;
                    const year = Number(value);
                    if (!Number.isInteger(year) || year < 1950 || year > currentYear) {
                        errors.push({
                            field: `engineerProfile.education.${index}.${field}`,
                            message: `${field} must be a whole year from 1950 to ${currentYear}.`,
                        });
                    } else {
                        normalized[field] = year;
                    }
                }
                if (
                    normalized.startYear !== undefined
                    && normalized.endYear !== undefined
                    && normalized.endYear < normalized.startYear
                ) {
                    errors.push({
                        field: `engineerProfile.education.${index}.endYear`,
                        message: 'Graduation year cannot be earlier than the start year.',
                    });
                }
                return normalized;
            });
        }
    }

    if (input.portfolio !== undefined) {
        if (!Array.isArray(input.portfolio) || input.portfolio.length > 12) {
            errors.push({ field: 'engineerProfile.portfolio', message: 'Portfolio must contain no more than 12 items.' });
        } else {
            updates.portfolio = input.portfolio.map((item, index) => {
                const title = typeof item?.title === 'string' ? item.title.trim() : '';
                const description = typeof item?.description === 'string' ? item.description.trim() : '';
                const url = typeof item?.url === 'string' ? item.url.trim() : '';
                if (!title || title.length > 150 || description.length > 2000 || url.length > 2048) {
                    errors.push({
                        field: `engineerProfile.portfolio.${index}`,
                        message: 'Each portfolio item needs a title of 1–150 characters; description and link must be within their limits.',
                    });
                    return { title, description, url };
                }
                if (url) {
                    let parsedUrl;
                    try {
                        parsedUrl = new URL(url);
                    } catch {
                        errors.push({ field: `engineerProfile.portfolio.${index}.url`, message: 'Portfolio links must be valid HTTP or HTTPS URLs.' });
                        return { title, description, url };
                    }
                    if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
                        errors.push({ field: `engineerProfile.portfolio.${index}.url`, message: 'Portfolio links must be valid HTTP or HTTPS URLs.' });
                    }
                }
                return { title, description, url };
            });
        }
    }

    if (errors.length > 0) {
        throw new HttpError(422, 'Check the engineer profile fields and try again.', errors);
    }
    return updates;
}

function validateEngineerProfileForSubmission(user) {
    const profile = user.engineerProfile;
    const errors = [];
    if (typeof profile.headline !== 'string' || profile.headline.trim().length < 10) {
        errors.push({ field: 'engineerProfile.headline', message: 'Add a professional headline of at least 10 characters.' });
    }
    if (typeof profile.overview !== 'string' || profile.overview.trim().length < 50) {
        errors.push({ field: 'engineerProfile.overview', message: 'Add a professional overview of at least 50 characters.' });
    }
    if (typeof user.disciplineFamily !== 'string' || !user.disciplineFamily.trim()) {
        errors.push({ field: 'disciplineFamily', message: 'Add your primary discipline before submitting your profile.' });
    }
    if (typeof user.country !== 'string' || !user.country.trim()) {
        errors.push({ field: 'country', message: 'Add your country before submitting your profile.' });
    }
    if (!Array.isArray(profile.specializations) || profile.specializations.length === 0) {
        errors.push({ field: 'engineerProfile.specializations', message: 'Add at least one specialization.' });
    }
    if (typeof user.fullName !== 'string' || !user.fullName.trim() || user.fullName.trim().length > 120) {
        errors.push({ field: 'fullName', message: 'Enter a full name of 1–120 characters.' });
    }
    const numericLimits = {
        yearsExperience: { min: 0, max: 70, integer: true },
        teamSize: { min: 1, max: 500, integer: true },
        minimumProjectAmount: { min: 0, max: 9999999 },
        hourlyRate: { min: 0, max: 9999999 },
        availableProjectSlots: { min: 0, max: 9999999, integer: true },
    };
    Object.entries(numericLimits).forEach(([field, limits]) => {
        const value = Number(profile[field]);
        if (
            profile[field] === null || profile[field] === undefined
            || !Number.isFinite(value) || value < limits.min || value > limits.max
            || (limits.integer && !Number.isInteger(value))
        ) {
            errors.push({
                field: `engineerProfile.${field}`,
                message: `${field} must be a ${limits.integer ? 'whole ' : ''}number from ${limits.min} to ${limits.max}.`,
            });
        }
    });
    for (const field of ['minimumProjectCurrency', 'hourlyRateCurrency']) {
        if (typeof profile[field] !== 'string' || !/^[A-Z]{3}$/.test(profile[field])) {
            errors.push({
                field: `engineerProfile.${field}`,
                message: `${field} must be a 3-letter currency code, such as USD.`,
            });
        }
    }
    if (!['open', 'limited', 'unavailable'].includes(profile.availability)) {
        errors.push({ field: 'engineerProfile.availability', message: 'Choose a valid availability option.' });
    }
    if (!Array.isArray(profile.deliveryModes) || profile.deliveryModes.some((mode) => !['Remote', 'Hybrid', 'On-site'].includes(mode))) {
        errors.push({ field: 'engineerProfile.deliveryModes', message: 'Choose valid delivery modes.' });
    }
    if (typeof profile.roleTitle !== 'string' || profile.roleTitle.length > 120) {
        errors.push({ field: 'engineerProfile.roleTitle', message: 'Professional title cannot exceed 120 characters.' });
    }
    Object.entries(ENGINEER_PROFILE_LIST_LIMITS).forEach(([field, maximum]) => {
        const values = profile[field];
        if (
            !Array.isArray(values) || values.length > maximum
            || values.some((value) => typeof value !== 'string' || !value.trim() || value.length > 120)
        ) {
            errors.push({ field: `engineerProfile.${field}`, message: `${field} must contain valid entries, up to ${maximum} items.` });
        }
    });
    if (!Array.isArray(profile.portfolio) || profile.portfolio.length > 12) {
        errors.push({ field: 'engineerProfile.portfolio', message: 'Portfolio must contain no more than 12 items.' });
    } else {
        profile.portfolio.forEach((item, index) => {
            if (
                typeof item?.title !== 'string' || !item.title.trim() || item.title.trim().length > 150
                || typeof item.description !== 'string' || item.description.length > 2000
                || typeof item.url !== 'string' || item.url.length > 2048
            ) {
                errors.push({
                    field: `engineerProfile.portfolio.${index}`,
                    message: 'Each portfolio item needs a title of 1–150 characters; description and link must be within their limits.',
                });
                return;
            }
            if (!item.url) return;
            try {
                const url = new URL(item.url);
                if (!['http:', 'https:'].includes(url.protocol)) throw new Error('Unsupported URL protocol');
            } catch {
                errors.push({
                    field: `engineerProfile.portfolio.${index}.url`,
                    message: 'Portfolio links must be valid HTTP or HTTPS URLs.',
                });
            }
        });
    }
    if (errors.length > 0) {
        throw new HttpError(422, 'Complete and correct the engineer profile before submission.', errors);
    }
}

function createEngineerSlug(fullName, uid) {
    const namePart = fullName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'engineer';
    const uniquePart = uid.replace(/[^a-z0-9]/gi, '').toLowerCase();
    return `${namePart}-${uniquePart}`;
}

function isEngineerAccount(user) {
    return user.accountType === 'engineer' || (!user.accountType && user.role === 'vendor');
}

async function changePassword(uid, currentPassword, newPassword) {
    const user = await User.findOne({ uid }).select('+passwordHash');
    if (!user) {
        throw new HttpError(404, 'User not found');
    }
    if (!user.passwordHash) {
        throw new HttpError(400, 'Social login accounts cannot change password here.');
    }
    if (!(await bcrypt.compare(hashPasswordInput(currentPassword), user.passwordHash))) {
        throw new HttpError(400, 'Current password is incorrect');
    }
    ensurePasswordDoesNotContainName(newPassword, user.fullName);

    const updatedUser = await User.findOneAndUpdate(
        { uid },
        {
            $set: { passwordHash: await bcrypt.hash(hashPasswordInput(newPassword), 12) },
            $inc: { authVersion: 1 },
        },
        { new: true },
    );
    if (!updatedUser) {
        throw new HttpError(404, 'User not found');
    }
    return {
        token: createAuthToken(updatedUser),
        profile: toPublicProfile(updatedUser),
    };
}

async function logout(uid) {
    await User.findOneAndUpdate({ uid }, { $inc: { authVersion: 1 } });
}

function createVerificationLink(rawToken) {
    return createFrontendLink('verify-email', rawToken);
}

function createFrontendLink(path, rawToken) {
    const url = new URL(emailService.createFrontendUrl(path));
    if (rawToken) url.searchParams.set('token', rawToken);
    return url.toString();
}

function createAuthToken(user) {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
        throw new Error('JWT_SECRET must be configured to issue authentication tokens');
    }
    return jwt.sign(
        { ver: user.authVersion },
        secret,
        { subject: user.uid, expiresIn: AUTH_TOKEN_TTL },
    );
}

function ensurePasswordDoesNotContainName(password, fullName) {
    if (!fullName || typeof fullName !== 'string') return;
    const nameParts = fullName.trim().split(/\s+/).filter(part => part.length >= 2);
    const normalizedPassword = password.toLocaleLowerCase();
    if (nameParts.some((part) => normalizedPassword.includes(part.toLocaleLowerCase()))) {
        throw new HttpError(400, 'Password must not contain your first or last name');
    }
}

function validateVerificationConfig() {
    createVerificationLink('configuration-check');
}

function toPublicProfile(user) {
    const engineerProfile = user.engineerProfile
        ? (typeof user.engineerProfile.toObject === 'function'
            ? user.engineerProfile.toObject()
            : user.engineerProfile)
        : null;
    return {
        id: user._id ? user._id.toString() : undefined,
        uid: user.uid,
        email: user.email,
        fullName: user.fullName,
        profilePhotoUrl: user.profilePhotoUrl || null,
        accountType: user.accountType || (
            user.role === 'contractor' ? 'contractor' : ['engineer', 'vendor'].includes(user.role) ? 'engineer' : 'client'
        ),
        companyName: user.companyName || '',
        disciplineFamily: user.disciplineFamily || '',
        country: user.country || '',
        marketingOptIn: Boolean(user.marketingOptIn),
        gender: user.gender,
        dateOfBirth: user.dateOfBirth instanceof Date && Number.isFinite(user.dateOfBirth.getTime())
            ? user.dateOfBirth.toISOString().slice(0, 10)
            : '',
        authProvider: user.authProvider || 'local',
        socialId: user.socialId || null,
        serviceList: user.serviceList || [],
        skillsList: user.skillsList || [],
        address: user.address || '',
        city: user.city || '',
        state: user.state || '',
        pincode: user.pincode || '',
        engineerProfile: engineerProfile ? {
            ...engineerProfile,
            verification: engineerProfile.verification?.toObject
                ? engineerProfile.verification.toObject()
                : engineerProfile.verification,
        } : null,
        role: user.role,
        status: user.status,
        emailVerified: user.emailVerified,
        created_at: user.createdAt,
        updated_at: user.updatedAt,
    };
}

function hashPasswordInput(password) {
    return createHash('sha256').update(password, 'utf8').digest('hex');
}

function hashToken(token) {
    return createHash('sha256').update(token, 'utf8').digest('hex');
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
    hashPasswordInput,
    validateVerificationConfig,
};
