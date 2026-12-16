const crypto = require('node:crypto');
const Project = require('../models/projectModel');
const Proposal = require('../models/proposalModel');
const User = require('../models/user/userModel');
const HttpError = require('../utils/httpError');
const { sendResponse } = require('../utils/apiResponse');

function projectIdentifiers(id) {
    const identifiers = [{ projectId: id }];
    if (/^[0-9a-fA-F]{24}$/.test(id)) identifiers.push({ _id: id });
    return identifiers;
}

exports.submitProposal = async (req, res, next) => {
    try {
        const project = await Project.findOne({
            $or: projectIdentifiers(req.params.id),
            status: 'published',
        }).select('projectId userId title');

        if (!project) throw new HttpError(404, 'Published project not found');
        if (project.userId === req.authUser.uid) {
            throw new HttpError(403, 'You cannot submit a proposal to your own project');
        }

        const existing = await Proposal.findOne({
            projectId: project.projectId,
            vendorId: req.authUser.uid,
        });
        if (existing && existing.status !== 'withdrawn') {
            throw new HttpError(409, 'You have already submitted a proposal for this project');
        }

        const proposalData = {
            coverLetter: req.body.coverLetter,
            proposedBudget: req.body.proposedBudget || '',
            deliveryTimeline: req.body.deliveryTimeline || '',
            status: 'submitted',
            reviewedAt: null,
        };
        let proposal;

        if (existing) {
            Object.assign(existing, proposalData);
            proposal = await existing.save();
        } else {
            proposal = await Proposal.create({
                proposalId: `PRP-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
                projectId: project.projectId,
                vendorId: req.authUser.uid,
                ...proposalData,
            });
        }

        return sendResponse(res, {
            statusCode: 201,
            message: 'Proposal submitted successfully',
            data: { proposal },
        });
    } catch (error) {
        if (error.code === 11000) {
            return next(new HttpError(409, 'You have already submitted a proposal for this project'));
        }
        return next(error);
    }
};

exports.listMyProposals = async (req, res, next) => {
    try {
        const proposals = await Proposal.find({ vendorId: req.authUser.uid }).sort({ updatedAt: -1 }).lean();
        const projectIds = [...new Set(proposals.map(({ projectId }) => projectId))];
        const projects = projectIds.length
            ? await Project.find({ projectId: { $in: projectIds } }).select('projectId title status').lean()
            : [];
        const projectsById = new Map(projects.map((project) => [project.projectId, project]));

        return sendResponse(res, {
            statusCode: 200,
            message: 'Proposals retrieved successfully',
            data: {
                proposals: proposals.map((proposal) => ({
                    ...proposal,
                    project: projectsById.get(proposal.projectId) || null,
                })),
            },
        });
    } catch (error) {
        return next(error);
    }
};

exports.listProjectProposals = async (req, res, next) => {
    try {
        const project = await Project.findOne({
            $or: projectIdentifiers(req.params.id),
            userId: req.authUser.uid,
        }).select('projectId title status');
        if (!project) throw new HttpError(404, 'Project not found or you do not have permission to view its proposals');

        const proposals = await Proposal.find({ projectId: project.projectId }).sort({ createdAt: -1 }).lean();
        const vendorIds = [...new Set(proposals.map(({ vendorId }) => vendorId))];
        const vendors = vendorIds.length
            ? await User.find({ uid: { $in: vendorIds } })
                .select('uid fullName accountType companyName disciplineFamily profilePhotoUrl serviceList skillsList')
                .lean()
            : [];
        const vendorsById = new Map(vendors.map((vendor) => [vendor.uid, vendor]));

        return sendResponse(res, {
            statusCode: 200,
            message: 'Project proposals retrieved successfully',
            data: {
                project,
                proposals: proposals.map((proposal) => ({
                    ...proposal,
                    vendor: vendorsById.get(proposal.vendorId) || null,
                })),
            },
        });
    } catch (error) {
        return next(error);
    }
};

exports.updateProposalStatus = async (req, res, next) => {
    try {
        const proposal = await Proposal.findOne({ proposalId: req.params.proposalId });
        if (!proposal) throw new HttpError(404, 'Proposal not found');

        const project = await Project.findOne({
            projectId: proposal.projectId,
            userId: req.authUser.uid,
        }).select('projectId');
        if (!project) throw new HttpError(404, 'Proposal not found for a project you own');
        if (!['submitted', 'shortlisted'].includes(proposal.status)) {
            throw new HttpError(409, 'This proposal can no longer be reviewed');
        }

        proposal.status = req.body.status;
        proposal.reviewedAt = new Date();
        await proposal.save();

        return sendResponse(res, {
            statusCode: 200,
            message: 'Proposal status updated successfully',
            data: { proposal },
        });
    } catch (error) {
        return next(error);
    }
};

exports.withdrawProposal = async (req, res, next) => {
    try {
        const proposal = await Proposal.findOne({
            proposalId: req.params.proposalId,
            vendorId: req.authUser.uid,
        });
        if (!proposal) throw new HttpError(404, 'Proposal not found');
        if (!['submitted', 'shortlisted'].includes(proposal.status)) {
            throw new HttpError(409, 'This proposal can no longer be withdrawn');
        }

        proposal.status = 'withdrawn';
        await proposal.save();

        return sendResponse(res, {
            statusCode: 200,
            message: 'Proposal withdrawn successfully',
            data: { proposal },
        });
    } catch (error) {
        return next(error);
    }
};
