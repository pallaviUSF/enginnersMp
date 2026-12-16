const crypto = require('node:crypto');
const Project = require('../models/projectModel');
const projectTypeService = require('../services/admin/projectTypeService');
const projectInsuranceService = require('../services/projectInsuranceService');
const { sendResponse } = require('../utils/apiResponse');
const HttpError = require('../utils/httpError');

const INSURANCE_TYPES = ['personal', 'professional'];
const INSURANCE_FIELD_MAX_LENGTHS = {
    policyName: 255,
    policyNumber: 100,
    coverAmount: 100,
    validity: 100,
};
const EMPTY_INSURANCE = {
    policyName: '',
    policyNumber: '',
    coverAmount: '',
    validity: '',
    documentUrl: '',
    documentPublicId: '',
    documentResourceType: '',
};

function insuranceValidationError(errors) {
    return new HttpError(422, 'Insurance information is incomplete', errors);
}

function insuranceValue(value) {
    return typeof value === 'string' ? value.trim() : '';
}

function validateBudgetRange(minimum, maximum) {
    if (
        minimum !== undefined
        && minimum !== null
        && minimum !== ''
        && maximum !== undefined
        && maximum !== null
        && maximum !== ''
        && Number(maximum) < Number(minimum)
    ) {
        throw new HttpError(422, 'Invalid budget range', [
            { field: 'budgetMax', message: 'Maximum budget must be greater than or equal to the minimum budget.' },
        ]);
    }
}

async function prepareInsuranceData(req, existingProject = null, newProjectId = 'new-project') {
    if (!existingProject && req.body.insuranceTypes === undefined) {
        return null;
    }
    if (existingProject && req.body.insuranceTypes === undefined) {
        return null;
    }

    const insuranceTypes = req.body.insuranceTypes;
    if (!Array.isArray(insuranceTypes) || insuranceTypes.some((type) => !INSURANCE_TYPES.includes(type))) {
        throw insuranceValidationError([
            { field: 'insuranceTypes', message: 'Select valid insurance types.' },
        ]);
    }

    const errors = [];
    const nextDetails = {};
    for (const type of INSURANCE_TYPES) {
        if (!insuranceTypes.includes(type)) {
            nextDetails[`${type}Insurance`] = { ...EMPTY_INSURANCE };
            continue;
        }

        const existingDetails = existingProject?.[`${type}Insurance`];
        const inputDetails = req.body[`${type}Insurance`] || existingDetails || {};
        const fields = {
            policyName: insuranceValue(inputDetails.policyName),
            policyNumber: insuranceValue(inputDetails.policyNumber),
            coverAmount: insuranceValue(inputDetails.coverAmount),
        };
        if (type === 'professional') fields.validity = insuranceValue(inputDetails.validity);

        Object.entries(fields).forEach(([field, value]) => {
            if (!value) {
                errors.push({
                    field: `${type}Insurance.${field}`,
                    message: `${type === 'personal' ? 'Personal' : 'Professional'} insurance ${field} is required.`,
                });
            } else if (value.length > INSURANCE_FIELD_MAX_LENGTHS[field]) {
                errors.push({
                    field: `${type}Insurance.${field}`,
                    message: `${type === 'personal' ? 'Personal' : 'Professional'} insurance ${field} is too long.`,
                });
            }
        });
        if (type === 'professional' && fields.validity) {
            const parsedValidity = new Date(`${fields.validity}T00:00:00Z`);
            if (
                !/^\d{4}-\d{2}-\d{2}$/.test(fields.validity)
                || !Number.isFinite(parsedValidity.getTime())
                || parsedValidity.toISOString().slice(0, 10) !== fields.validity
            ) {
                errors.push({
                    field: 'professionalInsurance.validity',
                    message: 'Professional insurance validity must be a valid date.',
                });
            }
        }
        if (!req.files?.[`${type}InsuranceDocument`]?.[0] && !existingDetails?.documentPublicId) {
            errors.push({
                field: `${type}Insurance.document`,
                message: `${type === 'personal' ? 'Personal' : 'Professional'} insurance document is required.`,
            });
        }

        nextDetails[`${type}Insurance`] = {
            ...EMPTY_INSURANCE,
            ...fields,
            documentUrl: existingDetails?.documentUrl || '',
            documentPublicId: existingDetails?.documentPublicId || '',
            documentResourceType: existingDetails?.documentResourceType || '',
        };
    }

    if (errors.length > 0) throw insuranceValidationError(errors);

    const uploadedDocuments = [];
    try {
        for (const type of insuranceTypes) {
            const file = req.files?.[`${type}InsuranceDocument`]?.[0];
            if (file) {
                const document = await projectInsuranceService.uploadInsuranceDocument(file, existingProject?.projectId || newProjectId, type);
                uploadedDocuments.push(document);
                Object.assign(nextDetails[`${type}Insurance`], document);
            }
        }
        if (errors.length > 0) throw insuranceValidationError(errors);
    } catch (error) {
        await Promise.all(uploadedDocuments.map((document) => projectInsuranceService.deleteInsuranceDocument(document)));
        throw error;
    }

    return { insuranceTypes, ...nextDetails };
}

function getInsuranceDocuments(project) {
    return ['personalInsurance', 'professionalInsurance']
        .map((field) => project[field])
        .filter((document) => document?.documentPublicId);
}

function getInputDocuments(project) {
    return Array.isArray(project?.inputDocuments) ? project.inputDocuments : [];
}

async function prepareInputDocuments(req, existingProject = null, projectId = 'new-project') {
    const existingDocuments = getInputDocuments(existingProject);
    const removalIds = req.body.inputDocumentRemovals || [];
    const existingIds = new Set(existingDocuments.map(({ documentPublicId }) => documentPublicId));
    if (removalIds.some((id) => !existingIds.has(id))) {
        throw new HttpError(422, 'One or more input documents cannot be removed from this project');
    }

    const retainedDocuments = existingDocuments.filter(({ documentPublicId }) => !removalIds.includes(documentPublicId));
    const uploadedDocuments = [];
    try {
        for (const file of req.files?.inputDocuments || []) {
            const document = await projectInsuranceService.uploadProjectDocument(
                file,
                existingProject?.projectId || projectId,
                'project-input',
            );
            uploadedDocuments.push({
                ...document,
                fileName: file.originalname.slice(0, 255),
            });
        }
        return [...retainedDocuments, ...uploadedDocuments];
    } catch (error) {
        await Promise.all(uploadedDocuments.map((document) => projectInsuranceService.deleteInsuranceDocument(document)));
        throw error;
    }
}

async function removeReplacedInputDocuments(previousDocuments, nextDocuments) {
    const nextPublicIds = new Set(nextDocuments.map(({ documentPublicId }) => documentPublicId));
    const removed = previousDocuments.filter(({ documentPublicId }) => !nextPublicIds.has(documentPublicId));
    await Promise.all(removed.map((document) => projectInsuranceService.deleteInsuranceDocument(document)));
}

async function removeReplacedInsuranceDocuments(previousProject, nextDetails) {
    if (!previousProject || !nextDetails) return;
    const nextPublicIds = new Set(
        ['personalInsurance', 'professionalInsurance']
            .map((field) => nextDetails[field]?.documentPublicId)
            .filter(Boolean),
    );
    const removed = getInsuranceDocuments(previousProject).filter((document) => !nextPublicIds.has(document.documentPublicId));
    await Promise.all(removed.map((document) => projectInsuranceService.deleteInsuranceDocument(document)));
}

async function validateActiveProjectTypes(selectedTypes) {
    if (!Array.isArray(selectedTypes) || selectedTypes.length === 0) {
        throw new HttpError(422, 'At least one project type must be selected');
    }

    const activeTypes = await projectTypeService.listActive();
    const activeLabels = new Set(activeTypes.map(({ label }) => label));
    if (selectedTypes.some((type) => !activeLabels.has(type))) {
        throw new HttpError(422, 'One or more selected project types are inactive or invalid');
    }
}

/**
 * GET /api/v1/projects/work-types
 */
exports.getWorkTypes = async (req, res, next) => {
    try {
        const workTypes = await projectTypeService.listActive();
        return sendResponse(res, {
            statusCode: 200,
            message: 'Engineering work types retrieved successfully',
            data: { workTypes },
        });
    } catch (error) {
        return next(error);
    }
};

/**
 * GET /api/v1/projects/open
 * Public listing is restricted to published projects and omits owner/source-file data.
 */
exports.listOpenProjects = async (req, res, next) => {
    try {
        const page = Number(req.query.page) || 1;
        const limit = Number(req.query.limit) || 6;
        const filter = { status: 'published' };
        const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
        const discipline = typeof req.query.discipline === 'string' ? req.query.discipline.trim() : '';
        const projectType = typeof req.query.projectType === 'string' ? req.query.projectType.trim() : '';
        const commercialModel = typeof req.query.commercialModel === 'string' ? req.query.commercialModel.trim() : '';
        const location = typeof req.query.location === 'string' ? req.query.location.trim() : '';
        const workMode = typeof req.query.workMode === 'string' ? req.query.workMode.trim() : '';
        const projectScale = typeof req.query.projectScale === 'string' ? req.query.projectScale.trim() : '';
        const softwareTool = typeof req.query.softwareTool === 'string' ? req.query.softwareTool.trim() : '';
        const professionalSignOff = typeof req.query.professionalSignOff === 'string' ? req.query.professionalSignOff.trim() : '';
        const professionalInsurance = typeof req.query.professionalInsurance === 'string' ? req.query.professionalInsurance.trim() : '';
        const insuranceType = typeof req.query.insuranceType === 'string' ? req.query.insuranceType.trim() : '';
        const minBudget = Number.isFinite(Number(req.query.minBudget)) && req.query.minBudget !== '' ? Number(req.query.minBudget) : null;
        const maxBudget = Number.isFinite(Number(req.query.maxBudget)) && req.query.maxBudget !== '' ? Number(req.query.maxBudget) : null;
        const codeStandard = typeof req.query.codeStandard === 'string' ? req.query.codeStandard.trim() : '';
        const timeline = typeof req.query.timeline === 'string' ? req.query.timeline.trim() : '';
        const nda = typeof req.query.nda === 'string' ? req.query.nda.trim() : '';
        const sort = typeof req.query.sort === 'string' ? req.query.sort : 'newest';
        const searchConditions = [{
            $or: [
                { visibility: { $in: ['public', 'nda'] } },
                { visibility: { $exists: false } },
            ],
        }];

        if (discipline) {
            searchConditions.push({
                $or: [{ discipline }, { disciplines: discipline }],
            });
        }
        if (projectType) filter.selectedTypes = projectType;
        if (commercialModel) filter.commercialModel = commercialModel;
        if (location) filter.location = location;
        if (workMode) filter.workMode = workMode;
        if (projectScale) filter.projectScale = projectScale;
        if (softwareTool) filter.softwareTools = softwareTool;
        if (professionalSignOff === 'required') filter.professionalSignOffRequired = true;
        if (professionalSignOff === 'not-required') filter.professionalSignOffRequired = { $ne: true };
        if (professionalInsurance === 'required') filter.professionalInsuranceRequired = true;
        if (professionalInsurance === 'not-required') filter.professionalInsuranceRequired = { $ne: true };
        if (insuranceType) filter.insuranceTypes = insuranceType;
        if (minBudget !== null || maxBudget !== null) {
            const budgetValues = {
                $map: {
                    input: {
                        $regexFindAll: {
                            input: { $ifNull: ['$budget', ''] },
                            regex: '[0-9][0-9,]*',
                        },
                    },
                    as: 'match',
                    in: {
                        $convert: {
                            input: { $replaceAll: { input: '$$match.match', find: ',', replacement: '' } },
                            to: 'double',
                            onError: null,
                            onNull: null,
                        },
                    },
                },
            };
            const budgetMin = { $arrayElemAt: [budgetValues, 0] };
            const budgetMax = { $ifNull: [{ $arrayElemAt: [budgetValues, 1] }, budgetMin] };
            const budgetConditions = [];
            if (minBudget !== null) budgetConditions.push({ $gte: [budgetMax, minBudget] });
            if (maxBudget !== null) budgetConditions.push({ $lte: [budgetMin, maxBudget] });
            filter.$expr = { $and: budgetConditions };
        }
        if (codeStandard) filter.codeStandard = codeStandard;
        if (timeline) filter.timeline = timeline;
        if (nda === 'required') filter.ndaRequired = true;
        if (nda === 'not-required') filter.ndaRequired = false;
        if (search) {
            const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const searchPattern = new RegExp(escapedSearch, 'i');
            searchConditions.push({ $or: [
                'title',
                'discipline',
                'selectedTypes',
                'assetIndustry',
                'location',
                'workMode',
                'projectScale',
                'codeStandard',
                'softwareTools',
                'deliverables',
                'commercialModel',
                'budget',
                'timeline',
            ]
                .map((field) => ({ [field]: searchPattern })) });
        }
        if (searchConditions.length > 0) filter.$and = searchConditions;

        const sortOptions = {
            newest: { createdAt: -1 },
            oldest: { createdAt: 1 },
            title: { title: 1 },
        };
        const [projects, total, disciplines, primaryDisciplines, activeProjectTypes, commercialModels, locations, workModes, projectScales, softwareTools, codeStandards, timelines] = await Promise.all([
            Project.find(filter)
                .select('projectId title discipline disciplines selectedTypes assetIndustry assetTypes industry country city jurisdiction location workMode siteAttendanceRequired projectScale softwareTools professionalSignOffRequired professionalInsuranceRequired insuranceTypes codeStandard codesAndStandards inputTypes deliverables deliverableTypes commercialModel budget ndaRequired ndaType visibility ipOwnership timeline preferredStart completionDate createdAt updatedAt status')
                .sort(sortOptions[sort] || sortOptions.newest)
                .skip((page - 1) * limit)
                .limit(limit)
                .lean(),
            Project.countDocuments(filter),
            Project.distinct('disciplines', { status: 'published' }),
            Project.distinct('discipline', { status: 'published' }),
            projectTypeService.listActive(),
            Project.distinct('commercialModel', { status: 'published' }),
            Project.distinct('location', { status: 'published' }),
            Project.distinct('workMode', { status: 'published' }),
            Project.distinct('projectScale', { status: 'published' }),
            Project.distinct('softwareTools', { status: 'published' }),
            Project.distinct('codeStandard', { status: 'published' }),
            Project.distinct('timeline', { status: 'published' }),
        ]);

        return sendResponse(res, {
            statusCode: 200,
            message: 'Open projects retrieved successfully',
            data: {
                projects,
                disciplines: [...new Set([...disciplines, ...primaryDisciplines].filter(Boolean))].sort((a, b) => a.localeCompare(b)),
                projectTypes: activeProjectTypes.map(({ label }) => label),
                commercialModels: commercialModels.filter(Boolean).sort((a, b) => a.localeCompare(b)),
                locations: locations.filter(Boolean).sort((a, b) => a.localeCompare(b)),
                workModes: workModes.filter(Boolean).sort((a, b) => a.localeCompare(b)),
                projectScales: projectScales.filter(Boolean).sort((a, b) => a.localeCompare(b)),
                softwareTools: softwareTools.filter(Boolean).sort((a, b) => a.localeCompare(b)),
                codeStandards: codeStandards.filter(Boolean).sort((a, b) => a.localeCompare(b)),
                timelines: timelines.filter(Boolean).sort((a, b) => a.localeCompare(b)),
                insuranceTypeOptions: INSURANCE_TYPES,
                pagination: {
                    page,
                    limit,
                    total,
                    totalPages: Math.max(1, Math.ceil(total / limit)),
                },
            },
        });
    } catch (error) {
        return next(error);
    }
};

/**
 * GET /api/v1/projects/open/:id
 * Public detail is limited to published projects and excludes owner identity.
 */
exports.getOpenProjectDetail = async (req, res, next) => {
    try {
        const { id } = req.params;
        const identifiers = [{ projectId: id }];
        if (/^[0-9a-fA-F]{24}$/.test(id)) identifiers.push({ _id: id });
        const project = await Project.findOne({
            $or: identifiers,
            status: 'published',
            $and: [{
                $or: [
                    { visibility: { $in: ['public', 'nda'] } },
                    { visibility: { $exists: false } },
                ],
            }],
        })
            .select('projectId title discipline disciplines selectedTypes assetIndustry assetTypes industry country city jurisdiction location workMode siteAttendanceRequired projectScale softwareTools professionalSignOffRequired professionalInsuranceRequired insuranceTypes codeStandard codesAndStandards inputTypes inputs deliverables deliverableTypes commercialModel budget ndaRequired ndaType visibility ipOwnership timeline preferredStart completionDate problemStatement createdAt updatedAt status')
            .lean();

        if (!project) {
            return sendResponse(res, {
                status: false,
                statusCode: 404,
                message: 'Published project not found',
            });
        }

        if (project.ndaRequired || project.visibility === 'nda') {
            delete project.inputs;
            delete project.inputTypes;
            delete project.problemStatement;
        }

        return sendResponse(res, {
            statusCode: 200,
            message: 'Project details retrieved successfully',
            data: { project },
        });
    } catch (error) {
        return next(error);
    }
};

/**
 * POST /api/v1/projects
 */
exports.createProject = async (req, res, next) => {
    try {
        const {
            title,
            discipline,
            disciplines,
            selectedTypes,
            assetIndustry,
            assetTypes,
            industry,
            location,
            country,
            city,
            jurisdiction,
            workMode,
            siteAttendanceRequired,
            projectScale,
            softwareTools,
            professionalSignOffRequired,
            professionalInsuranceRequired,
            codeStandard,
            codesAndStandards,
            inputs,
            inputTypes,
            deliverables,
            deliverableTypes,
            commercialModel,
            budget,
            budgetMin,
            budgetMax,
            ndaRequired,
            ndaType,
            visibility,
            ipOwnership,
            timeline,
            preferredStart,
            completionDate,
            problemStatement,
            currentStep = 1,
            status = 'draft',
        } = req.body;

        validateBudgetRange(budgetMin, budgetMax);
        const typesToSave = selectedTypes || ['Fixed-price project'];
        await validateActiveProjectTypes(typesToSave);
        const projectId = `PRJ-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
        const insuranceDetails = await prepareInsuranceData(req, null, projectId);
        let inputDocuments;
        try {
            inputDocuments = await prepareInputDocuments(req, null, projectId);
        } catch (error) {
            if (insuranceDetails) {
                await Promise.all(getInsuranceDocuments(insuranceDetails).map((document) => projectInsuranceService.deleteInsuranceDocument(document)));
            }
            throw error;
        }

        const projectValues = {
            projectId,
            userId: req.authUser.uid,
            userEmail: req.authUser.email,
            title: title || 'Untitled Engineering Project',
            discipline: discipline || disciplines?.[0] || 'Structural Engineering',
            disciplines: Array.isArray(disciplines) && disciplines.length > 0
                ? disciplines
                : [discipline || 'Structural Engineering'],
            selectedTypes: typesToSave,
            assetIndustry: assetIndustry || 'Industrial & Manufacturing',
            assetTypes: Array.isArray(assetTypes) ? assetTypes : [],
            industry: industry || '',
            location: location || '',
            country: country || '',
            city: city || '',
            jurisdiction: jurisdiction || '',
            workMode: workMode || '',
            projectScale: projectScale || '',
            softwareTools: Array.isArray(softwareTools) ? softwareTools : [],
            professionalSignOffRequired: Boolean(professionalSignOffRequired),
            professionalInsuranceRequired: Boolean(professionalInsuranceRequired),
            siteAttendanceRequired: Boolean(siteAttendanceRequired),
            codeStandard: codeStandard || (Array.isArray(codesAndStandards) ? codesAndStandards.join(', ') : ''),
            codesAndStandards: Array.isArray(codesAndStandards) ? codesAndStandards : [],
            inputs: inputs || '',
            inputTypes: Array.isArray(inputTypes) ? inputTypes : [],
            inputDocuments,
            deliverables: deliverables || '',
            deliverableTypes: Array.isArray(deliverableTypes) ? deliverableTypes : [],
            commercialModel: commercialModel || 'Milestone escrow funding',
            budget: budget || '$5,000 - $10,000',
            budgetMin: budgetMin === undefined || budgetMin === '' ? null : Number(budgetMin),
            budgetMax: budgetMax === undefined || budgetMax === '' ? null : Number(budgetMax),
            ndaRequired: ndaRequired !== undefined ? Boolean(ndaRequired) : true,
            ndaType: ndaType || 'platform',
            visibility: visibility || 'public',
            ipOwnership: ipOwnership || 'client',
            timeline: timeline || '1-2 months',
            preferredStart: preferredStart || '',
            completionDate: completionDate || '',
            problemStatement: problemStatement || '',
            currentStep: Number(currentStep) || 1,
            status: status || 'draft',
        };
        if (insuranceDetails) {
            projectValues.insuranceTypes = insuranceDetails.insuranceTypes;
            projectValues.personalInsurance = insuranceDetails.personalInsurance;
            projectValues.professionalInsurance = insuranceDetails.professionalInsurance;
        }
        let project;
        try {
            project = await Project.create(projectValues);
        } catch (error) {
            if (insuranceDetails) {
                await Promise.all(getInsuranceDocuments(insuranceDetails).map((document) => projectInsuranceService.deleteInsuranceDocument(document)));
            }
            await Promise.all(inputDocuments.map((document) => projectInsuranceService.deleteInsuranceDocument(document)));
            throw error;
        }

        return sendResponse(res, {
            statusCode: 201,
            message: 'Project created successfully',
            data: { project },
        });
    } catch (error) {
        return next(error);
    }
};

/**
 * GET /api/v1/projects
 */
exports.listUserProjects = async (req, res) => {
    try {
        const projects = await Project.find({ userId: req.authUser.uid }).sort({ updatedAt: -1 });
        return sendResponse(res, {
            statusCode: 200,
            message: 'Projects retrieved successfully',
            data: { projects },
        });
    } catch (error) {
        return sendResponse(res, {
            status: false,
            statusCode: 500,
            message: error.message || 'Failed to fetch projects',
        });
    }
};

/**
 * GET /api/v1/projects/:id
 */
exports.getProjectDetail = async (req, res) => {
    try {
        const { id } = req.params;
        const project = await Project.findOne({
            $or: [{ projectId: id }, { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }].filter(Boolean),
        });

        if (!project) {
            return sendResponse(res, {
                status: false,
                statusCode: 404,
                message: 'Project not found',
            });
        }

        if (project.userId !== req.authUser.uid) {
            return sendResponse(res, {
                status: false,
                statusCode: 403,
                message: 'Access denied to this project',
            });
        }

        return sendResponse(res, {
            statusCode: 200,
            message: 'Project detail retrieved successfully',
            data: { project },
        });
    } catch (error) {
        return sendResponse(res, {
            status: false,
            statusCode: 500,
            message: error.message || 'Failed to fetch project details',
        });
    }
};

/**
 * PATCH /api/v1/projects/:id
 */
exports.updateProject = async (req, res, next) => {
    try {
        const { id } = req.params;
        const project = await Project.findOne({
            $or: [{ projectId: id }, { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }].filter(Boolean),
            userId: req.authUser.uid,
        });

        if (!project) {
            return sendResponse(res, {
                status: false,
                statusCode: 404,
                message: 'Project not found or you do not have permission to edit it',
            });
        }

        validateBudgetRange(
            req.body.budgetMin === undefined ? project.budgetMin : req.body.budgetMin,
            req.body.budgetMax === undefined ? project.budgetMax : req.body.budgetMax,
        );

        if (req.body.selectedTypes !== undefined) {
            await validateActiveProjectTypes(req.body.selectedTypes);
        }

        const allowedUpdates = [
            'selectedTypes',
            'title',
            'discipline',
            'disciplines',
            'assetIndustry',
            'assetTypes',
            'industry',
            'location',
            'country',
            'city',
            'jurisdiction',
            'workMode',
            'siteAttendanceRequired',
            'projectScale',
            'softwareTools',
            'professionalSignOffRequired',
            'professionalInsuranceRequired',
            'codeStandard',
            'codesAndStandards',
            'inputs',
            'inputTypes',
            'deliverables',
            'deliverableTypes',
            'commercialModel',
            'budget',
            'budgetMin',
            'budgetMax',
            'ndaRequired',
            'ndaType',
            'visibility',
            'ipOwnership',
            'timeline',
            'preferredStart',
            'completionDate',
            'problemStatement',
            'currentStep',
            'status',
        ];

        const previousInsurance = {
            personalInsurance: project.personalInsurance,
            professionalInsurance: project.professionalInsurance,
        };
        const previousInputDocuments = getInputDocuments(project);
        const insuranceDetails = await prepareInsuranceData(req, project);
        let inputDocuments;
        try {
            inputDocuments = await prepareInputDocuments(req, project, project.projectId);
        } catch (error) {
            if (insuranceDetails) {
                const oldIds = new Set(getInsuranceDocuments(previousInsurance).map((document) => document.documentPublicId));
                const newInsuranceDocuments = getInsuranceDocuments(insuranceDetails)
                    .filter((document) => !oldIds.has(document.documentPublicId));
                await Promise.all(newInsuranceDocuments.map((document) => projectInsuranceService.deleteInsuranceDocument(document)));
            }
            throw error;
        }
        for (const field of allowedUpdates) {
            if (req.body[field] !== undefined) {
                project[field] = req.body[field];
            }
        }
        if (insuranceDetails) {
            project.insuranceTypes = insuranceDetails.insuranceTypes;
            project.personalInsurance = insuranceDetails.personalInsurance;
            project.professionalInsurance = insuranceDetails.professionalInsurance;
        }
        project.inputDocuments = inputDocuments;

        try {
            await project.save();
        } catch (error) {
            if (insuranceDetails) {
                const previousPublicIds = new Set(getInsuranceDocuments(previousInsurance).map((document) => document.documentPublicId));
                const newlyUploaded = getInsuranceDocuments(insuranceDetails)
                    .filter((document) => !previousPublicIds.has(document.documentPublicId));
                await Promise.all(newlyUploaded.map((document) => projectInsuranceService.deleteInsuranceDocument(document)));
            }
            const previousInputIds = new Set(previousInputDocuments.map((document) => document.documentPublicId));
            const newInputDocuments = inputDocuments.filter((document) => !previousInputIds.has(document.documentPublicId));
            await Promise.all(newInputDocuments.map((document) => projectInsuranceService.deleteInsuranceDocument(document)));
            throw error;
        }
        await removeReplacedInsuranceDocuments(previousInsurance, insuranceDetails);
        await removeReplacedInputDocuments(previousInputDocuments, inputDocuments);

        return sendResponse(res, {
            statusCode: 200,
            message: 'Project updated successfully',
            data: { project },
        });
    } catch (error) {
        return next(error);
    }
};

/**
 * DELETE /api/v1/projects/:id
 */
exports.deleteProject = async (req, res) => {
    try {
        const { id } = req.params;
        const project = await Project.findOne({
            $or: [{ projectId: id }, { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }].filter(Boolean),
            userId: req.authUser.uid,
        });

        if (!project) {
            return sendResponse(res, {
                status: false,
                statusCode: 404,
                message: 'Project not found or you do not have permission to delete it',
            });
        }

        await Promise.all(getInsuranceDocuments(project).map((document) => projectInsuranceService.deleteInsuranceDocument(document)));
        await Promise.all(getInputDocuments(project).map((document) => projectInsuranceService.deleteInsuranceDocument(document)));
        await project.deleteOne();

        return sendResponse(res, {
            statusCode: 200,
            message: 'Project deleted successfully',
            data: { projectId: project.projectId },
        });
    } catch (error) {
        return sendResponse(res, {
            status: false,
            statusCode: 500,
            message: error.message || 'Failed to delete project',
        });
    }
};
