const mongoose = require('mongoose');

const projectFaqSchema = new mongoose.Schema({
    page: {
        type: String,
        required: true,
        trim: true,
        lowercase: true,
        match: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
        maxlength: 60,
        default: 'post-project',
    },
    question: { type: String, required: true, trim: true, minlength: 5, maxlength: 250 },
    answer: { type: String, required: true, trim: true, minlength: 1, maxlength: 5000 },
    order: { type: Number, required: true, min: 0, max: 10000, default: 0 },
    isActive: { type: Boolean, required: true, default: true },
}, { timestamps: true, versionKey: false });

projectFaqSchema.index({ page: 1, isActive: 1, order: 1, createdAt: 1 });

module.exports = mongoose.models.ProjectFaq || mongoose.model('ProjectFaq', projectFaqSchema);
