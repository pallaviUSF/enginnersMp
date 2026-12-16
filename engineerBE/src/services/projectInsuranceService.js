const { Readable } = require('node:stream');
const crypto = require('node:crypto');
const cloudinary = require('cloudinary').v2;
const HttpError = require('../utils/httpError');

async function uploadProjectDocument(file, projectId, category) {
    if (!process.env.CLOUDINARY_URL) {
        throw new HttpError(503, 'Project document uploads are not configured on the server.');
    }

    return new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream({
            folder: `engineersmp/project-documents/${category}`,
            public_id: `${projectId}-${category}-${crypto.randomBytes(12).toString('hex')}`,
            resource_type: 'auto',
            type: 'authenticated',
        }, (error, result) => {
            if (error) {
                console.error('Cloudinary project document upload failed:', error.message);
                reject(new HttpError(502, 'Project document upload failed. Please try again.'));
                return;
            }

            if (!result?.public_id || !result.resource_type || !result.format) {
                reject(new HttpError(502, 'Document storage did not return valid insurance document details.'));
                return;
            }

            resolve({
                documentUrl: cloudinary.url(result.public_id, {
                    secure: true,
                    sign_url: true,
                    type: 'authenticated',
                    resource_type: result.resource_type,
                    format: result.format,
                }),
                documentPublicId: result.public_id,
                documentResourceType: result.resource_type,
            });
        });

        uploadStream.on('error', (error) => {
            console.error('Cloudinary project document stream failed:', error.message);
            reject(new HttpError(502, 'Project document upload failed. Please try again.'));
        });
        Readable.from([file.buffer]).pipe(uploadStream);
    });
}

function uploadInsuranceDocument(file, projectId, insuranceType) {
    return uploadProjectDocument(file, projectId, `insurance-${insuranceType}`);
}

async function deleteInsuranceDocument(document) {
    if (!document?.documentPublicId) return;
    if (!process.env.CLOUDINARY_URL) {
        throw new HttpError(503, 'Insurance document storage is not configured on the server.');
    }

    const result = await cloudinary.uploader.destroy(document.documentPublicId, {
        resource_type: document.documentResourceType || 'raw',
        type: 'authenticated',
    });
    if (!['ok', 'not found'].includes(result.result)) {
        throw new HttpError(502, 'An insurance document could not be removed from storage.');
    }
}

module.exports = { uploadProjectDocument, uploadInsuranceDocument, deleteInsuranceDocument };
