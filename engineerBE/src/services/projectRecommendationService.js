const Project = require('../models/projectModel');
const User = require('../models/user/userModel');
const HttpError = require('../utils/httpError');

const PROJECT_FIELDS = [
    'projectId',
    'title',
    'discipline',
    'disciplines',
    'selectedTypes',
    'assetIndustry',
    'assetTypes',
    'industry',
    'country',
    'city',
    'jurisdiction',
    'location',
    'workMode',
    'projectScale',
    'softwareTools',
    'professionalSignOffRequired',
    'professionalInsuranceRequired',
    'insuranceTypes',
    'codeStandard',
    'codesAndStandards',
    'deliverables',
    'deliverableTypes',
    'commercialModel',
    'budget',
    'ndaRequired',
    'ndaType',
    'visibility',
    'timeline',
    'createdAt',
    'status',
].join(' ');

const MATCH_GROUPS = [
    { key: 'disciplines', label: 'Discipline', weight: 5, projectFields: ['discipline', 'disciplines'] },
    { key: 'expertise', label: 'Expertise', weight: 3, projectFields: ['title', 'selectedTypes', 'deliverables', 'deliverableTypes', 'assetIndustry', 'assetTypes', 'industry'] },
    { key: 'softwareTools', label: 'Software', weight: 4, projectFields: ['softwareTools'] },
    { key: 'standardsAndCodes', label: 'Code', weight: 4, projectFields: ['codeStandard', 'codesAndStandards'] },
    { key: 'industries', label: 'Industry', weight: 2, projectFields: ['assetIndustry', 'assetTypes', 'industry'] },
];

const MAX_CANDIDATE_PROJECTS = 500;

function normalize(value) {
    return String(value || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function escapeRegex(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function termsForProfile(profile, key) {
    const data = profile.engineerProfile || {};
    if (key === 'disciplines') {
        return [profile.disciplineFamily, ...(data.secondaryDisciplines || [])].filter(Boolean);
    }
    if (key === 'expertise') {
        return [...(data.specializations || []), ...(profile.serviceList || []), ...(profile.skillsList || [])];
    }
    if (key === 'industries') return data.industriesServed || [];
    return data[key] || [];
}

function projectValues(project, fields) {
    return fields.flatMap((field) => {
        const value = project[field];
        if (Array.isArray(value)) return value;
        return value ? [value] : [];
    }).map(normalize).filter(Boolean);
}

function scoreProject(project, profile) {
    let score = 0;
    const reasons = [];

    MATCH_GROUPS.forEach((group) => {
        const values = projectValues(project, group.projectFields);
        const matched = [...new Set(termsForProfile(profile, group.key)
            .map(normalize)
            .filter((term) => term.length >= 3 && values.some((value) => (
                value === term || value.includes(` ${term} `) || value.startsWith(`${term} `) || value.endsWith(` ${term}`)
            ))))];
        if (matched.length > 0) {
            score += group.weight * Math.min(matched.length, 3);
            reasons.push(`${group.label}: ${matched.slice(0, 2).join(', ')}`);
        }
    });

    return { score, reasons };
}

async function listRecommendedProjects(uid, limit = 6) {
    const profile = await User.findOne({ uid })
        .select('accountType disciplineFamily serviceList skillsList engineerProfile')
        .lean();
    if (!profile) throw new HttpError(404, 'Engineer account not found');
    if (profile.accountType !== 'engineer') {
        throw new HttpError(403, 'Related projects are available to engineer accounts');
    }

    const profileTerms = MATCH_GROUPS.flatMap((group) => termsForProfile(profile, group.key))
        .map(normalize)
        .filter((term) => term.length >= 3);
    if (profileTerms.length === 0) return [];

    const matchingFields = [...new Set(MATCH_GROUPS.flatMap((group) => group.projectFields))];
    const searchConditions = profileTerms.slice(0, 80).flatMap((term) => {
        const pattern = new RegExp(escapeRegex(term), 'i');
        return matchingFields.map((field) => ({ [field]: pattern }));
    });
    const projects = await Project.find({
        status: 'published',
        $and: [
            { $or: [{ visibility: { $in: ['public', 'nda'] } }, { visibility: { $exists: false } }] },
            { $or: searchConditions },
        ],
    })
        .select(PROJECT_FIELDS)
        .sort({ createdAt: -1 })
        .limit(MAX_CANDIDATE_PROJECTS)
        .lean();

    return projects
        .map((project) => ({ project, ...scoreProject(project, profile) }))
        .filter(({ score }) => score > 0)
        .sort((left, right) => right.score - left.score || new Date(right.project.createdAt) - new Date(left.project.createdAt))
        .slice(0, limit)
        .map(({ project, score, reasons }) => ({
            ...project,
            matchScore: score,
            matchReasons: reasons,
        }));
}

module.exports = { listRecommendedProjects, scoreProject };
