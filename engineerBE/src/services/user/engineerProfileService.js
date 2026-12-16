const User = require('../../models/user/userModel');
const HttpError = require('../../utils/httpError');

function publicEngineerSummary(user) {
    const profile = user.engineerProfile;
    return {
        slug: profile.slug,
        fullName: user.fullName,
        profilePhotoUrl: user.profilePhotoUrl || null,
        headline: profile.headline,
        roleTitle: profile.roleTitle,
        primaryDiscipline: user.disciplineFamily,
        location: [user.city, user.state, user.country].filter(Boolean).join(', '),
        yearsExperience: profile.yearsExperience,
        availability: profile.availability,
        specializations: profile.specializations,
        verification: profile.verification,
    };
}

async function listPublicEngineerProfiles({ search = '', page = 1, limit = 24 } = {}) {
    const filter = {
        accountType: 'engineer',
        role: 'vendor',
        status: 'active',
        emailVerified: true,
        'engineerProfile.reviewStatus': 'approved',
    };
    if (search.trim()) {
        const searchExpression = new RegExp(
            search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
            'i',
        );
        filter.$or = [
            { fullName: searchExpression },
            { disciplineFamily: searchExpression },
            { 'engineerProfile.headline': searchExpression },
            { 'engineerProfile.roleTitle': searchExpression },
            { 'engineerProfile.specializations': searchExpression },
        ];
    }

    const [total, users] = await Promise.all([
        User.countDocuments(filter),
        User.find(filter)
            .select('fullName profilePhotoUrl disciplineFamily city state country engineerProfile')
            .sort({ 'engineerProfile.reviewedAt': -1, fullName: 1 })
            .skip((page - 1) * limit)
            .limit(limit)
            .lean(),
    ]);

    return {
        engineers: users.map(publicEngineerSummary),
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.max(1, Math.ceil(total / limit)),
        },
    };
}

async function getPublicEngineerProfile(slug) {
    const user = await User.findOne({
        accountType: 'engineer',
        role: 'vendor',
        status: 'active',
        emailVerified: true,
        'engineerProfile.slug': slug,
        'engineerProfile.reviewStatus': 'approved',
    })
        .select('fullName profilePhotoUrl disciplineFamily city state country engineerProfile')
        .lean();

    if (!user) throw new HttpError(404, 'Engineer profile not found');

    const profile = user.engineerProfile;
    return {
        slug: profile.slug,
        fullName: user.fullName,
        profilePhotoUrl: user.profilePhotoUrl || null,
        headline: profile.headline,
        overview: profile.overview,
        roleTitle: profile.roleTitle,
        primaryDiscipline: user.disciplineFamily,
        secondaryDisciplines: profile.secondaryDisciplines,
        location: [user.city, user.state, user.country].filter(Boolean).join(', '),
        country: user.country,
        yearsExperience: profile.yearsExperience,
        languages: profile.languages,
        deliveryModes: profile.deliveryModes,
        teamSize: profile.teamSize,
        minimumProjectAmount: profile.minimumProjectAmount,
        minimumProjectCurrency: profile.minimumProjectCurrency,
        hourlyRate: profile.hourlyRate,
        hourlyRateCurrency: profile.hourlyRateCurrency,
        availableProjectSlots: profile.availableProjectSlots,
        availability: profile.availability,
        specializations: profile.specializations,
        softwareTools: profile.softwareTools,
        standardsAndCodes: profile.standardsAndCodes,
        industriesServed: profile.industriesServed,
        typicalDeliverables: profile.typicalDeliverables,
        credentials: profile.credentials,
        education: profile.education,
        portfolio: profile.portfolio,
        verification: profile.verification,
    };
}

module.exports = { listPublicEngineerProfiles, getPublicEngineerProfile };
