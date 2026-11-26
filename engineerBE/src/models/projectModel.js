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
        // Step 3: Asset & Industry
        assetIndustry: {
            type: String,
            default: 'Industrial & Manufacturing',
            trim: true,
        },
        // Step 4: Site & Jurisdiction
        location: {
            type: String,
            default: '',
            trim: true,
        },
        codeStandard: {
            type: String,
            default: '',
            trim: true,
        },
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
        // Step 8: Confidentiality
        ndaRequired: {
            type: Boolean,
            default: true,
        },
        // Step 9: Timeline
        timeline: {
            type: String,
            default: '1-2 months',
            trim: true,
        },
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
