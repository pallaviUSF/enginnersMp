const mongoose = require('mongoose');

const proposalSchema = new mongoose.Schema({
    proposalId: { type: String, required: true, unique: true, immutable: true },
    projectId: { type: String, required: true, index: true },
    vendorId: { type: String, required: true, index: true },
    coverLetter: { type: String, required: true, trim: true, minlength: 20, maxlength: 5000 },
    proposedBudget: { type: String, default: '', trim: true, maxlength: 255 },
    deliveryTimeline: { type: String, default: '', trim: true, maxlength: 255 },
    status: {
        type: String,
        enum: ['submitted', 'shortlisted', 'accepted', 'rejected', 'withdrawn'],
        default: 'submitted',
        index: true,
    },
    reviewedAt: { type: Date, default: null },
}, { timestamps: true, versionKey: false });

proposalSchema.index({ projectId: 1, vendorId: 1 }, { unique: true });

module.exports = mongoose.models.Proposal || mongoose.model('Proposal', proposalSchema);
