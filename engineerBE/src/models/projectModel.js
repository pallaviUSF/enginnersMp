const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema(
    {
        projectId: {
            type: String,
            required: true,
            unique: true,
            index: true,
        },
        userId: {
            type: String,
            required: true,
            index: true,
        },
        userEmail: {
            type: String,
            required: true,
        },
        // Step 1: Project Type / Work Types
        selectedTypes: {
            type: [String],
            default: ['Fixed-price project'],
            validate: {
                validator: (v) => Array.isArray(v) && v.length > 0,
                message: 'At least one project type must be selected',
            },
        },
        // Step 2: Disciplines & Title
        title: {
            type: String,
            required: [true, 'Project title is required'],
            trim: true,
            minlength: [5, 'Project title must be at least 5 characters'],
            maxlength: [200, 'Project title cannot exceed 200 characters'],
        },
        discipline: {
            type: String,
            required: [true, 'Discipline is required'],
            trim: true,
        },
        disciplines: {
            type: [String],
            default: [],
        },
        // Step 3: Asset & Industry
        assetIndustry: {
            type: String,
            default: 'Industrial & Manufacturing',
            trim: true,
        },
        assetTypes: {
            type: [String],
            default: [],
        },
        industry: {
            type: String,
            default: '',
            trim: true,
        },
        // Step 4: Site & Jurisdiction
        location: {
            type: String,
            default: '',
            trim: true,
        },
        country: { type: String, default: '', trim: true, maxlength: 100 },
        city: { type: String, default: '', trim: true, maxlength: 100 },
        jurisdiction: { type: String, default: '', trim: true, maxlength: 255 },
        codesAndStandards: { type: [String], default: [] },
        workMode: {
            type: String,
            enum: ['', 'Remote', 'Hybrid', 'On-site'],
            default: '',
        },
        siteAttendanceRequired: { type: Boolean, default: false },
        projectScale: {
            type: String,
            enum: ['', 'Micro', 'Small', 'Medium', 'Large', 'Enterprise'],
            default: '',
        },
        softwareTools: {
            type: [String],
            default: [],
        },
        professionalSignOffRequired: {
            type: Boolean,
            default: false,
        },
        professionalInsuranceRequired: {
            type: Boolean,
            default: false,
        },
        insuranceTypes: {
            type: [String],
            enum: ['personal', 'professional'],
            default: [],
        },
        personalInsurance: {
            policyName: { type: String, trim: true, default: '', maxlength: 255 },
            policyNumber: { type: String, trim: true, default: '', maxlength: 100 },
            coverAmount: { type: String, trim: true, default: '', maxlength: 100 },
            documentUrl: { type: String, default: '' },
            documentPublicId: { type: String, default: '' },
            documentResourceType: { type: String, default: '' },
        },
        professionalInsurance: {
            policyName: { type: String, trim: true, default: '', maxlength: 255 },
            policyNumber: { type: String, trim: true, default: '', maxlength: 100 },
            coverAmount: { type: String, trim: true, default: '', maxlength: 100 },
            validity: { type: String, trim: true, default: '', maxlength: 100 },
            documentUrl: { type: String, default: '' },
            documentPublicId: { type: String, default: '' },
            documentResourceType: { type: String, default: '' },
        },
        codeStandard: {
            type: String,
            default: '',
            trim: true,
        },
        inputTypes: { type: [String], default: [] },
        inputDocuments: [{
            fileName: { type: String, required: true },
            documentUrl: { type: String, required: true },
            documentPublicId: { type: String, required: true },
            documentResourceType: { type: String, required: true },
        }],
        // Step 5: Inputs
        inputs: {
            type: String,
            default: '',
            trim: true,
        },
        // Step 6: Deliverables
        deliverables: {
            type: String,
            default: '',
            trim: true,
        },
        deliverableTypes: { type: [String], default: [] },
        // Step 7: Commercial
        commercialModel: {
            type: String,
            default: 'Milestone escrow funding',
            trim: true,
        },
        budget: {
            type: String,
            default: '$5,000 - $10,000',
            trim: true,
        },
        budgetMin: { type: Number, min: 0, default: null },
        budgetMax: { type: Number, min: 0, default: null },
        visibility: {
            type: String,
            enum: ['public', 'invited', 'nda', 'restricted'],
            default: 'public',
        },
        ipOwnership: {
            type: String,
            enum: ['client', 'shared', 'other'],
            default: 'client',
        },
        // Step 8: Confidentiality
        ndaRequired: {
            type: Boolean,
            default: true,
        },
        ndaType: {
            type: String,
            enum: ['platform', 'other'],
            default: 'platform',
        },
        // Step 9: Timeline
        timeline: {
            type: String,
            default: '1-2 months',
            trim: true,
        },
        preferredStart: { type: String, default: '', trim: true },
        completionDate: { type: String, default: '', trim: true },
        problemStatement: { type: String, default: '', trim: true, maxlength: 10000 },
        // Current Step completed (1 to 10)
        currentStep: {
            type: Number,
            default: 1,
            min: 1,
            max: 10,
        },
        status: {
            type: String,
            enum: ['draft', 'published', 'completed', 'archived'],
            default: 'draft',
            index: true,
        },
    },
    {
        timestamps: true,
    }
);

module.exports = mongoose.model('Project', projectSchema);
