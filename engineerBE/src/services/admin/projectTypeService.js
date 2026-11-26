const { randomUUID } = require('node:crypto');
const ProjectType = require('../../models/admin/projectTypeModel');
const HttpError = require('../../utils/httpError');

const DEFAULT_PROJECT_TYPES = [
    { name: 'Fixed-price micro task', category: 'Fixed Scope' },
    { name: 'Fixed-price project', category: 'Fixed Scope' },
    { name: 'Milestone engineering project', category: 'Milestones' },
    { name: 'Hourly / time-based consulting', category: 'Time & Materials' },
    { name: 'Retainer engineering support', category: 'Retainer' },
    { name: 'On-demand expert call', category: 'Consultation' },
    { name: 'Technical review', category: 'Audit & Review' },
    { name: 'Site visit', category: 'Field Service' },
    { name: 'Inspection assignment', category: 'Quality & Inspection' },
    { name: 'Engineering staffing', category: 'Resource Augmentation' },
    { name: 'Dedicated engineer', category: 'Dedicated Resource' },
    { name: 'Part-time engineer', category: 'Dedicated Resource' },
    { name: 'Long-term outsourced engineering team', category: 'Team Managed' },
    { name: 'Multidisciplinary project', category: 'Complex Project' },
    { name: 'Design competition / challenge', category: 'Innovation' },
    { name: 'RFQ / tender request', category: 'Tender & Procurement' },
    { name: 'Supplier / vendor engineering support', category: 'Supply Chain' },
    { name: 'Engineering procurement support', category: 'Supply Chain' },
    { name: 'Commissioning assignment', category: 'Field Service' },
    { name: 'Emergency troubleshooting request', category: 'Urgent' },
    { name: 'Confidential / NDA project', category: 'Security' },
    { name: 'Enterprise managed project', category: 'Enterprise' },
    { name: 'Research collaboration', category: 'R&D' },
    { name: 'Prototype / product development project', category: 'Product Design' },
    { name: 'Field service engineering project', category: 'Field Service' },
];

const LEGACY_TYPE_RENAMES = [
    { oldName: 'Procurement support', newName: 'Engineering procurement support', category: 'Supply Chain' },
    { oldName: 'Commissioning', newName: 'Commissioning assignment', category: 'Field Service' },
    { oldName: 'Emergency troubleshooting', newName: 'Emergency troubleshooting request', category: 'Urgent' },
    { oldName: 'Prototype development', newName: 'Prototype / product development project', category: 'Product Design' },
];

function makeSlug(name) {
    return name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || randomUUID();
}

async function listAll() {
    return ProjectType.find({}).sort({ category: 1, name: 1 }).lean();
}

async function listActive() {
    const types = await ProjectType.find({ isActive: true }).sort({ category: 1, name: 1 }).lean();
    return types.map(({ slug, name, category }) => ({ id: slug, label: name, category }));
}

async function create({ name, category, isActive = true }) {
    const slug = makeSlug(name);
    if (await ProjectType.exists({ slug })) {
        throw new HttpError(409, 'A project type with this name already exists');
    }

    try {
        return await ProjectType.create({ name, category, isActive, slug });
    } catch (error) {
        if (error.code === 11000) throw new HttpError(409, 'A project type with this name already exists');
        throw error;
    }
}

async function update(id, updates) {
    const projectType = await ProjectType.findById(id);
    if (!projectType) throw new HttpError(404, 'Project type not found');

    if (updates.name !== undefined) {
        projectType.name = updates.name;
        projectType.slug = makeSlug(updates.name);
        const duplicate = await ProjectType.exists({ slug: projectType.slug, _id: { $ne: projectType._id } });
        if (duplicate) throw new HttpError(409, 'A project type with this name already exists');
    }
    if (updates.category !== undefined) projectType.category = updates.category;
    if (updates.isActive !== undefined) projectType.isActive = updates.isActive;

    try {
        return await projectType.save();
    } catch (error) {
        if (error.code === 11000) throw new HttpError(409, 'A project type with this name already exists');
        throw error;
    }
}

async function remove(id) {
    const deleted = await ProjectType.findByIdAndDelete(id);
    if (!deleted) throw new HttpError(404, 'Project type not found');
    return deleted;
}

async function seedDefaults() {
    for (const { oldName, newName, category } of LEGACY_TYPE_RENAMES) {
        const oldType = await ProjectType.findOne({ slug: makeSlug(oldName), name: oldName });
        if (!oldType) continue;

        const replacement = await ProjectType.findOne({ slug: makeSlug(newName) });
        if (replacement) {
            await oldType.deleteOne();
        } else {
            oldType.name = newName;
            oldType.slug = makeSlug(newName);
            oldType.category = category;
            await oldType.save();
        }
    }

    await ProjectType.bulkWrite(
        DEFAULT_PROJECT_TYPES.map(({ name, category }) => ({
            updateOne: {
                filter: { slug: makeSlug(name) },
                update: { $setOnInsert: { slug: makeSlug(name), name, category, isActive: true } },
                upsert: true,
            },
        })),
    );
}

module.exports = { DEFAULT_PROJECT_TYPES, listAll, listActive, create, update, remove, seedDefaults };
