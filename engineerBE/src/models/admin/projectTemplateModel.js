const mongoose = require('mongoose');

const PROJECT_TEMPLATE_DISCIPLINES = [
    'Civil',
    'Structural',
    'Mechanical',
    'Electrical',
    'Electronics',
    'Chemical',
];

const projectTemplateSchema = new mongoose.Schema({
    title: { type: String, required: true, trim: true, minlength: 1, maxlength: 200 },
    discipline: { type: String, required: true, enum: PROJECT_TEMPLATE_DISCIPLINES },
    description: { type: String, required: true, trim: true, minlength: 1, maxlength: 5000 },
    isActive: { type: Boolean, required: true, default: true },
}, { timestamps: true, versionKey: false });

module.exports = mongoose.models.ProjectTemplate
    || mongoose.model('ProjectTemplate', projectTemplateSchema);
module.exports.PROJECT_TEMPLATE_DISCIPLINES = PROJECT_TEMPLATE_DISCIPLINES;
