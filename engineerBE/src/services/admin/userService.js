const User = require('../../models/user/userModel');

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

module.exports = { listUsers };
