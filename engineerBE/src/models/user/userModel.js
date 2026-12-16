const mongoose = require('mongoose');

const engineerPortfolioItemSchema = new mongoose.Schema({
    title: { type: String, trim: true, required: true, maxlength: 150 },
    description: { type: String, trim: true, default: '', maxlength: 2000 },
    url: { type: String, trim: true, default: '', maxlength: 2048 },
}, { _id: false });

const engineerEducationSchema = new mongoose.Schema({
    degree: { type: String, trim: true, required: true, maxlength: 120 },
    institution: { type: String, trim: true, required: true, maxlength: 180 },
    fieldOfStudy: { type: String, trim: true, required: true, maxlength: 120 },
    grade: { type: String, trim: true, default: '', maxlength: 100 },
    startYear: { type: Number, min: 1950, max: new Date().getUTCFullYear() },
    endYear: { type: Number, min: 1950, max: new Date().getUTCFullYear() },
    description: { type: String, trim: true, default: '', maxlength: 1000 },
}, { _id: false });

const engineerProfileSchema = new mongoose.Schema({
    slug: { type: String, trim: true, lowercase: true },
    headline: { type: String, trim: true, default: '', maxlength: 180 },
    overview: { type: String, trim: true, default: '', maxlength: 5000 },
    roleTitle: { type: String, trim: true, default: '', maxlength: 120 },
    secondaryDisciplines: { type: [String], default: [] },
    yearsExperience: { type: Number, min: 0, max: 70, default: 0 },
    languages: { type: [String], default: [] },
    deliveryModes: {
        type: [String],
        enum: ['Remote', 'Hybrid', 'On-site'],
        default: [],
    },
    teamSize: { type: Number, min: 1, max: 500, default: 1 },
    minimumProjectAmount: { type: Number, min: 0, max: 9999999, default: 0 },
    minimumProjectCurrency: { type: String, trim: true, uppercase: true, default: 'USD', maxlength: 3 },
    hourlyRate: { type: Number, min: 0, max: 9999999, default: 0 },
    hourlyRateCurrency: { type: String, trim: true, uppercase: true, default: 'USD', maxlength: 3 },
    availableProjectSlots: { type: Number, min: 0, max: 9999999, default: 0 },
    availability: {
        type: String,
        enum: ['open', 'limited', 'unavailable'],
        default: 'unavailable',
    },
    specializations: { type: [String], default: [] },
    softwareTools: { type: [String], default: [] },
    standardsAndCodes: { type: [String], default: [] },
    industriesServed: { type: [String], default: [] },
    typicalDeliverables: { type: [String], default: [] },
    credentials: { type: [String], default: [] },
    education: { type: [engineerEducationSchema], default: [] },
    portfolio: { type: [engineerPortfolioItemSchema], default: [] },
    reviewStatus: {
        type: String,
        enum: ['draft', 'pending', 'approved', 'rejected'],
        default: 'draft',
    },
    reviewNote: { type: String, trim: true, default: '', maxlength: 2000 },
    submittedAt: { type: Date, default: null },
    reviewedAt: { type: Date, default: null },
    verification: {
        identity: { type: Boolean, default: false },
        education: { type: Boolean, default: false },
        portfolio: { type: Boolean, default: false },
        references: { type: Boolean, default: false },
        certification: { type: Boolean, default: false },
        licence: { type: Boolean, default: false },
        expertVetted: { type: Boolean, default: false },
    },
}, { _id: false });

const userSchema = new mongoose.Schema({
    uid: { type: String, required: true, unique: true, immutable: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, select: false }, // Optional for social login users
    authProvider: { type: String, enum: ['local', 'google', 'apple'], default: 'local' },
    socialId: { type: String, sparse: true },
    fullName: { type: String, required: true, maxlength: 120 },
    profilePhotoUrl: { type: String, default: null, trim: true, maxlength: 2048 },
    accountType: { type: String, enum: ['client', 'contractor', 'engineer', 'firm'] },
    companyName: { type: String, default: '', trim: true, maxlength: 200 },
    disciplineFamily: { type: String, default: '', trim: true, maxlength: 200 },
    country: { type: String, default: '', trim: true, maxlength: 100 },
    marketingOptIn: { type: Boolean, default: false },
    gender: { type: String, enum: ['male', 'female', 'transgender', 'other'], default: 'other' },
    dateOfBirth: { type: Date, select: false },
    serviceList: { type: [String], default: [] },
    skillsList: { type: [String], default: [] },
    engineerProfile: { type: engineerProfileSchema, default: () => ({}) },
    address: { type: String, default: '', maxlength: 255 },
    city: { type: String, default: '', maxlength: 100 },
    state: { type: String, default: '', maxlength: 100 },
    pincode: { type: String, default: '', maxlength: 20 },
    role: { type: String, required: true, default: 'user' },
    status: { type: String, required: true, default: 'pending' },
    emailVerified: { type: Boolean, required: true, default: false },
    emailVerificationTokenHash: { type: String, select: false },
    emailVerificationExpiresAt: { type: Date, select: false },
    passwordResetTokenHash: { type: String, select: false },
    passwordResetExpiresAt: { type: Date, select: false },
    authVersion: { type: Number, required: true, default: 0 },
}, { timestamps: true, versionKey: false });

userSchema.index({ 'engineerProfile.slug': 1 }, { unique: true, sparse: true });

module.exports = mongoose.models.User || mongoose.model('User', userSchema);
