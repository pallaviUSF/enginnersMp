function formatProfile(user) {
    if (!user) return null;
    const dateOfBirth = user.dateOfBirth instanceof Date
        ? user.dateOfBirth.toISOString().slice(0, 10)
        : (typeof user.dateOfBirth === 'string' ? user.dateOfBirth.slice(0, 10) : '');
    return {
        id: user._id ? user._id.toString() : (user.id || user.uid),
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
        dateOfBirth,
        authProvider: user.authProvider || 'local',
        socialId: user.socialId || null,
        serviceList: user.serviceList || [],
        skillsList: user.skillsList || [],
        engineerProfile: user.engineerProfile || null,
        address: user.address || '',
        city: user.city || '',
        state: user.state || '',
        pincode: user.pincode || '',
        role: user.role,
        status: user.status === 'active' ? 1 : 0,
        raw_status: user.status,
        emailVerified: user.emailVerified,
        created_at: user.createdAt || user.created_at,
        updated_at: user.updatedAt || user.updated_at,
    };
}

module.exports = { formatProfile };
