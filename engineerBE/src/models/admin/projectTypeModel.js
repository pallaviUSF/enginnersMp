const mongoose = require('mongoose');

const projectTypeSchema = new mongoose.Schema({
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    category: { type: String, required: true, trim: true, minlength: 2, maxlength: 60 },
    isActive: { type: Boolean, required: true, default: true },
}, { timestamps: true, versionKey: false });

module.exports = mongoose.models.ProjectType || mongoose.model('ProjectType', projectTypeSchema);
