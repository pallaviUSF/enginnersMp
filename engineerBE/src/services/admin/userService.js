const User = require('../../models/user/userModel');
const emailService = require('../emailService');
const HttpError = require('../../utils/httpError');

function escapeRegex(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function listUsers({ page = 1, limit = 10, search = '', role = 'all', status = 'all' }) {
    const filter = {};
    if (role !== 'all') filter.role = role;
    if (status !== 'all') filter.status = status;
    if (search) {
        const searchExpression = new RegExp(escapeRegex(search), 'i');
        filter.$or = [{ fullName: searchExpression }, { email: searchExpression }];
    }

    const [total, users] = await Promise.all([
        User.countDocuments(filter),
        User.find(filter)
            .select('uid email fullName role status emailVerified createdAt')
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit)
            .lean(),
    ]);

    return {
        users,
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.max(1, Math.ceil(total / limit)),
        },
    };
}

async function listPendingEngineerProfiles() {
    return User.find({
        accountType: 'engineer',
        role: 'vendor',
        status: 'active',
        emailVerified: true,
        'engineerProfile.reviewStatus': 'pending',
    })
        .select('uid email fullName profilePhotoUrl disciplineFamily city state country engineerProfile')
        .sort({ 'engineerProfile.submittedAt': 1 })
        .lean();
}

async function reviewEngineerProfile(uid, { reviewStatus, reviewNote = '', verification = {} }) {
    const user = await User.findOne({
        uid,
        accountType: 'engineer',
        role: 'vendor',
        'engineerProfile.reviewStatus': 'pending',
    });
    if (!user) {
        const existingEngineer = await User.exists({ uid, accountType: 'engineer', role: 'vendor' });
        if (!existingEngineer) throw new HttpError(404, 'Engineer profile not found');
        throw new HttpError(409, 'This engineer profile is no longer awaiting review');
    }

    user.engineerProfile.reviewStatus = reviewStatus;
    user.engineerProfile.reviewNote = reviewNote.trim();
    user.engineerProfile.reviewedAt = new Date();
    ['identity', 'education', 'portfolio', 'references', 'certification', 'licence', 'expertVetted']
        .forEach((field) => {
            if (verification[field] !== undefined) user.engineerProfile.verification[field] = verification[field];
        });
    await user.save();
        try {
            await emailService.sendEngineerProfileReviewEmail(
                user.email,
                user.fullName,
                user.engineerProfile.reviewStatus,
                user.engineerProfile.reviewNote,
                user.engineerProfile.slug,
            );
        } catch (notificationError) {
            console.error('Unable to notify engineer about the profile review:', notificationError);
            throw new HttpError(502, `Profile ${reviewStatus}, but the engineer notification could not be sent.`);
        }

    return {
        uid: user.uid,
        fullName: user.fullName,
        reviewStatus: user.engineerProfile.reviewStatus,
        reviewNote: user.engineerProfile.reviewNote,
        reviewedAt: user.engineerProfile.reviewedAt,
        verification: user.engineerProfile.verification,
    };
}

module.exports = { listUsers, listPendingEngineerProfiles, reviewEngineerProfile };
